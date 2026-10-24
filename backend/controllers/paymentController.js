
const razorpay = require("../config/razorpay");
const pool = require("../db");
const crypto = require("crypto");

// Validate delivery details.
function validateCustomer(customer) {
  const fields = [
    "name",
    "phone",
    "address",
    "city",
    "state",
    "pincode",
  ];

  for (const field of fields) {
    if (
      typeof customer?.[field] !== "string" ||
      !customer[field].trim()
    ) {
      const error = new Error(
        `Please provide a valid ${field}.`
      );
      error.status = 400;
      throw error;
    }
  }
}

// Calculate prices from database values, never frontend prices.
async function calculateOrder(cartItems) {
  if (!Array.isArray(cartItems) || cartItems.length === 0) {
    const error = new Error("Your cart is empty.");
    error.status = 400;
    throw error;
  }

  const quantities = new Map();

  for (const item of cartItems) {
    const id = Number(item.id);
    const quantity = Number(item.quantity);

    if (
      !Number.isSafeInteger(id) ||
      id <= 0 ||
      !Number.isSafeInteger(quantity) ||
      quantity <= 0 ||
      quantity > 100
    ) {
      const error = new Error("Invalid cart item.");
      error.status = 400;
      throw error;
    }

    const combined = (quantities.get(id) || 0) + quantity;

    if (combined > 100) {
      const error = new Error(
        "Maximum quantity per product is 100."
      );
      error.status = 400;
      throw error;
    }

    quantities.set(id, combined);
  }

  const ids = [...quantities.keys()];
  const placeholders = ids.map(() => "?").join(",");

  const [products] = await pool.execute(
    `SELECT id, price FROM products
     WHERE id IN (${placeholders})`,
    ids
  );

  if (products.length !== ids.length) {
    const error = new Error(
      "One or more products are unavailable."
    );
    error.status = 400;
    throw error;
  }

  let amountPaise = 0;

  for (const product of products) {
    const pricePaise = Math.round(Number(product.price) * 100);

    if (
      !Number.isSafeInteger(pricePaise) ||
      pricePaise <= 0
    ) {
      const error = new Error("Invalid product price.");
      error.status = 500;
      throw error;
    }

    amountPaise += pricePaise * quantities.get(product.id);
  }

  if (
    !Number.isSafeInteger(amountPaise) ||
    amountPaise <= 0
  ) {
    const error = new Error("Invalid order amount.");
    error.status = 400;
    throw error;
  }

  return { amountPaise, quantities };
}

// Create a Razorpay order.
async function createPaymentOrder(req, res) {
  try {
    const { customer, items } = req.body;

    validateCustomer(customer);

    const { amountPaise, quantities } =
      await calculateOrder(items);

    const razorpayOrder = await razorpay.orders.create({
      amount: amountPaise,
      currency: "INR",
      receipt: `sk_${Date.now()}_${req.session.user.id}`,
    });

    await pool.execute(
      `INSERT INTO payment_attempts
       (user_id, razorpay_order_id, amount_paise,
        customer_json, items_json, status)
       VALUES (?, ?, ?, ?, ?, 'created')`,
      [
        req.session.user.id,
        razorpayOrder.id,
        amountPaise,
        JSON.stringify(customer),
        JSON.stringify(
          [...quantities.entries()].map(([id, quantity]) => ({
            id,
            quantity,
          }))
        ),
      ]
    );

    return res.status(201).json({
      success: true,
      payment: {
        id: razorpayOrder.id,
        amount: razorpayOrder.amount,
        currency: razorpayOrder.currency,
        key: process.env.RAZORPAY_KEY_ID,
      },
    });
  } catch (error) {
    console.error("Create payment order error:", error.message);

    return res.status(error.status || 500).json({
      success: false,
      message:
        error.status && error.status < 500
          ? error.message
          : "Unable to start online payment. Please try again.",
    });
  }
}

// Verify Razorpay payment and create one ShopKart order.
async function verifyPayment(req, res) {
  let connection;
  let transactionStarted = false;

  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = req.body;

    if (
      typeof razorpay_order_id !== "string" ||
      typeof razorpay_payment_id !== "string" ||
      typeof razorpay_signature !== "string" ||
      !/^[a-f0-9]{64}$/i.test(razorpay_signature)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment verification details.",
      });
    }

    const [attempts] = await pool.execute(
      `SELECT * FROM payment_attempts
       WHERE razorpay_order_id = ? AND user_id = ?`,
      [razorpay_order_id, req.session.user.id]
    );

    if (attempts.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Payment order not found.",
      });
    }

    const attempt = attempts[0];

    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(
        `${attempt.razorpay_order_id}|${razorpay_payment_id}`
      )
      .digest("hex");

    const signatureMatches = crypto.timingSafeEqual(
      Buffer.from(expectedSignature, "hex"),
      Buffer.from(razorpay_signature, "hex")
    );

    if (!signatureMatches) {
      return res.status(400).json({
        success: false,
        message: "Payment signature verification failed.",
      });
    }

    // Confirm the actual payment directly with Razorpay.
    const payment = await razorpay.payments.fetch(
      razorpay_payment_id
    );

    if (
      payment.order_id !== attempt.razorpay_order_id ||
      Number(payment.amount) !== Number(attempt.amount_paise) ||
      payment.currency !== "INR" ||
      payment.status !== "captured"
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Payment is not captured or payment details do not match.",
      });
    }

    connection = await pool.getConnection();
    await connection.beginTransaction();
    transactionStarted = true;

    const [lockedAttempts] = await connection.execute(
      `SELECT * FROM payment_attempts
       WHERE id = ? FOR UPDATE`,
      [attempt.id]
    );

    const lockedAttempt = lockedAttempts[0];

    if (!lockedAttempt) {
      const error = new Error("Payment attempt not found.");
      error.status = 404;
      throw error;
    }

    // Idempotency: don't create a second order for the same payment.
    if (lockedAttempt.status === "paid") {
      await connection.commit();
      transactionStarted = false;

      if (
        lockedAttempt.razorpay_payment_id === razorpay_payment_id &&
        lockedAttempt.shopkart_order_id
      ) {
        return res.status(200).json({
          success: true,
          message: "Payment already verified.",
          order: {
            id: lockedAttempt.shopkart_order_id,
          },
        });
      }

      return res.status(409).json({
        success: false,
        message: "This payment order has already been used.",
      });
    }

    if (lockedAttempt.status !== "created") {
      const error = new Error(
        "This payment attempt cannot be verified."
      );
      error.status = 409;
      throw error;
    }

    const customer = JSON.parse(lockedAttempt.customer_json);
    const savedItems = JSON.parse(lockedAttempt.items_json);

    validateCustomer(customer);

    const { amountPaise, quantities } =
      await calculateOrder(savedItems);

    if (amountPaise !== Number(lockedAttempt.amount_paise)) {
      const error = new Error(
        "Product prices changed. Please contact support."
      );
      error.status = 409;
      throw error;
    }

    const productIds = [...quantities.keys()];
    const placeholders = productIds.map(() => "?").join(",");

    const [products] = await connection.execute(
      `SELECT id, title, price FROM products
       WHERE id IN (${placeholders})`,
      productIds
    );

    if (products.length !== productIds.length) {
      const error = new Error(
        "One or more products are unavailable."
      );
      error.status = 409;
      throw error;
    }

    let totalPaise = 0;

    const orderItems = products.map((product) => {
      const quantity = quantities.get(product.id);
      const pricePaise = Math.round(Number(product.price) * 100);

      if (
        !Number.isSafeInteger(pricePaise) ||
        pricePaise <= 0
      ) {
        const error = new Error(
          "Invalid product price in database."
        );
        error.status = 500;
        throw error;
      }

      totalPaise += pricePaise * quantity;

      return {
        productId: product.id,
        title: product.title,
        price: pricePaise / 100,
        quantity,
      };
    });

    if (
      !Number.isSafeInteger(totalPaise) ||
      totalPaise !== Number(lockedAttempt.amount_paise)
    ) {
      const error = new Error("Order amount validation failed.");
      error.status = 409;
      throw error;
    }

    const [orderResult] = await connection.execute(
      `INSERT INTO orders
       (user_id, total_amount, payment_method, status,
        customer_name, customer_phone, delivery_address,
        delivery_city, delivery_state, delivery_pincode)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        lockedAttempt.user_id,
        totalPaise / 100,
        "Razorpay",
        "Placed",
        customer.name.trim(),
        customer.phone.trim(),
        customer.address.trim(),
        customer.city.trim(),
        customer.state.trim(),
        customer.pincode.trim(),
      ]
    );

    const shopkartOrderId = orderResult.insertId;

    for (const item of orderItems) {
      await connection.execute(
        `INSERT INTO order_items
         (order_id, product_id, product_title,
          product_price, quantity)
         VALUES (?, ?, ?, ?, ?)`,
        [
          shopkartOrderId,
          item.productId,
          item.title,
          item.price,
          item.quantity,
        ]
      );
    }

    const [updateResult] = await connection.execute(
      `UPDATE payment_attempts
       SET status = 'paid',
           razorpay_payment_id = ?,
           shopkart_order_id = ?
       WHERE id = ? AND status = 'created'`,
      [
        razorpay_payment_id,
        shopkartOrderId,
        lockedAttempt.id,
      ]
    );

    if (updateResult.affectedRows !== 1) {
      const error = new Error("Unable to finalize this payment.");
      error.status = 409;
      throw error;
    }

    await connection.commit();
    transactionStarted = false;

    return res.status(200).json({
      success: true,
      message: "Payment verified and order placed!",
      order: {
        id: shopkartOrderId,
        totalAmount: totalPaise / 100,
        paymentMethod: "Razorpay",
        status: "Placed",
        items: orderItems,
      },
    });
  } catch (error) {
    if (connection && transactionStarted) {
      await connection.rollback();
      transactionStarted = false;
    }

    console.error("Verify payment error:", error.message);

    return res.status(error.status || 500).json({
      success: false,
      message:
        error.status && error.status < 500
          ? error.message
          : "Unable to verify payment. Please contact support if money was deducted.",
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
}

// Mark a dismissed checkout as cancelled.
async function cancelPaymentOrder(req, res) {
  try {
    const { razorpay_order_id } = req.body;

    if (
      typeof razorpay_order_id !== "string" ||
      !razorpay_order_id.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid Razorpay order ID is required.",
      });
    }

    const [result] = await pool.execute(
      `UPDATE payment_attempts
       SET status = 'cancelled'
       WHERE razorpay_order_id = ?
         AND user_id = ?
         AND status = 'created'`,
      [razorpay_order_id, req.session.user.id]
    );

    return res.json({
      success: true,
      updated: result.affectedRows === 1,
    });
  } catch (error) {
    console.error("Cancel payment error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to update payment status.",
    });
  }
}

// Mark a payment as failed after checkout has ended.
// Do not call this immediately on payment.failed if the user can retry.
async function failPaymentOrder(req, res) {
  try {
    const { razorpay_order_id } = req.body;

    if (
      typeof razorpay_order_id !== "string" ||
      !razorpay_order_id.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid Razorpay order ID is required.",
      });
    }

    const [result] = await pool.execute(
      `UPDATE payment_attempts
       SET status = 'failed'
       WHERE razorpay_order_id = ?
         AND user_id = ?
         AND status = 'created'`,
      [razorpay_order_id, req.session.user.id]
    );

    return res.json({
      success: true,
      updated: result.affectedRows === 1,
    });
  } catch (error) {
    console.error("Failed payment status error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to update payment status.",
    });
  }
}

module.exports = {
  createPaymentOrder,
  verifyPayment,
  cancelPaymentOrder,
  failPaymentOrder,
};
