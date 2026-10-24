
const pool = require("../db");

async function createOrder(userId, customer, cartItems) {
  if (!Array.isArray(cartItems) || cartItems.length === 0) {
    const error = new Error("Your cart is empty.");
    error.status = 400;
    throw error;
  }

  const requiredFields = [
    "name",
    "phone",
    "address",
    "city",
    "state",
    "pincode",
  ];

  for (const field of requiredFields) {
    if (
      typeof customer[field] !== "string" ||
      !customer[field].trim()
    ) {
      const error = new Error(`Please provide a valid ${field}.`);
      error.status = 400;
      throw error;
    }
  }

  // Validate cart and combine duplicate product IDs.
  const quantities = new Map();

  for (const item of cartItems) {
    const productId = Number(item.id);
    const quantity = Number(item.quantity);

    if (
      !Number.isSafeInteger(productId) ||
      productId <= 0 ||
      !Number.isSafeInteger(quantity) ||
      quantity <= 0 ||
      quantity > 100
    ) {
      const error = new Error("Invalid cart item.");
      error.status = 400;
      throw error;
    }

    const newQuantity =
      (quantities.get(productId) || 0) + quantity;

    if (newQuantity > 100) {
      const error = new Error(
        "Maximum quantity per product is 100."
      );
      error.status = 400;
      throw error;
    }

    quantities.set(productId, newQuantity);
  }

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const productIds = [...quantities.keys()];
    const placeholders = productIds.map(() => "?").join(",");

    // Always use prices stored in our database.
    const [products] = await connection.execute(
      `SELECT id, title, price
       FROM products
       WHERE id IN (${placeholders})`,
      productIds
    );

    if (products.length !== productIds.length) {
      const error = new Error(
        "One or more products are unavailable."
      );
      error.status = 400;
      throw error;
    }

    let totalAmount = 0;

    const orderItems = products.map((product) => {
      const quantity = quantities.get(product.id);
      const priceInPaise = Math.round(
        Number(product.price) * 100
      );

      if (
        !Number.isSafeInteger(priceInPaise) ||
        priceInPaise < 0
      ) {
        const error = new Error(
          "Invalid product price in database."
        );
        error.status = 500;
        throw error;
      }

      totalAmount += priceInPaise * quantity;

      return {
        productId: product.id,
        title: product.title,
        price: priceInPaise / 100,
        quantity,
      };
    });

    const [orderResult] = await connection.execute(
      `INSERT INTO orders (
        user_id,
        total_amount,
        payment_method,
        customer_name,
        customer_phone,
        delivery_address,
        delivery_city,
        delivery_state,
        delivery_pincode
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        totalAmount / 100,
        "Cash on Delivery",
        customer.name.trim(),
        customer.phone.trim(),
        customer.address.trim(),
        customer.city.trim(),
        customer.state.trim(),
        customer.pincode.trim(),
      ]
    );

    const orderId = orderResult.insertId;

    for (const item of orderItems) {
      await connection.execute(
        `INSERT INTO order_items (
          order_id,
          product_id,
          product_title,
          product_price,
          quantity
        ) VALUES (?, ?, ?, ?, ?)`,
        [
          orderId,
          item.productId,
          item.title,
          item.price,
          item.quantity,
        ]
      );
    }

    await connection.commit();

    return {
      id: orderId,
      totalAmount: totalAmount / 100,
      paymentMethod: "Cash on Delivery",
      status: "Placed",
      items: orderItems,
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

// Get orders belonging to one customer.
async function getOrdersByUser(userId) {
  const [orders] = await pool.execute(
    `SELECT
      id,
      total_amount AS totalAmount,
      payment_method AS paymentMethod,
      status,
      customer_name AS customerName,
      customer_phone AS customerPhone,
      delivery_address AS deliveryAddress,
      delivery_city AS deliveryCity,
      delivery_state AS deliveryState,
      delivery_pincode AS deliveryPincode,
      created_at AS createdAt
     FROM orders
     WHERE user_id = ?
     ORDER BY created_at DESC`,
    [userId]
  );

  if (orders.length === 0) {
    return [];
  }

  const orderIds = orders.map((order) => order.id);
  const placeholders = orderIds.map(() => "?").join(",");

  const [items] = await pool.execute(
    `SELECT
      oi.order_id AS orderId,
      oi.product_id AS productId,
      oi.product_title AS title,
      oi.product_price AS price,
      oi.quantity,
      p.image_url AS image
     FROM order_items oi
     LEFT JOIN products p ON p.id = oi.product_id
     WHERE oi.order_id IN (${placeholders})`,
    orderIds
  );

  return orders.map((order) => ({
    ...order,
    items: items
      .filter((item) => item.orderId === order.id)
      .map((item) => ({
        ...item,
        image: item.image || "",
      })),
  }));
}

// Cancel an order belonging to the logged-in customer.
async function cancelOrder(userId, orderId) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [orders] = await connection.execute(
      `SELECT id, status
       FROM orders
       WHERE id = ? AND user_id = ?
       FOR UPDATE`,
      [orderId, userId]
    );

    if (orders.length === 0) {
      const error = new Error("Order not found.");
      error.status = 404;
      throw error;
    }

    if (!["Placed", "Processing"].includes(orders[0].status)) {
      const error = new Error(
        "This order can no longer be cancelled."
      );
      error.status = 409;
      throw error;
    }

    await connection.execute(
      `UPDATE orders
       SET status = 'Cancelled'
       WHERE id = ? AND user_id = ?`,
      [orderId, userId]
    );

    await connection.commit();

    return {
      id: orders[0].id,
      status: "Cancelled",
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

// ADMIN: Get all customers' orders.
async function getAllOrders() {
  const [orders] = await pool.execute(
    `SELECT
      o.id,
      o.user_id AS userId,
      u.name AS userName,
      u.email AS userEmail,
      o.total_amount AS totalAmount,
      o.payment_method AS paymentMethod,
      o.status,
      o.customer_name AS customerName,
      o.customer_phone AS customerPhone,
      o.delivery_address AS deliveryAddress,
      o.delivery_city AS deliveryCity,
      o.delivery_state AS deliveryState,
      o.delivery_pincode AS deliveryPincode,
      o.created_at AS createdAt
     FROM orders o
     LEFT JOIN users u ON u.id = o.user_id
     ORDER BY o.created_at DESC`
  );

  if (orders.length === 0) {
    return [];
  }

  const orderIds = orders.map((order) => order.id);
  const placeholders = orderIds.map(() => "?").join(",");

  const [items] = await pool.execute(
    `SELECT
      oi.order_id AS orderId,
      oi.product_id AS productId,
      oi.product_title AS title,
      oi.product_price AS price,
      oi.quantity,
      p.image_url AS image
     FROM order_items oi
     LEFT JOIN products p ON p.id = oi.product_id
     WHERE oi.order_id IN (${placeholders})`,
    orderIds
  );

  return orders.map((order) => ({
    ...order,
    items: items
      .filter((item) => item.orderId === order.id)
      .map((item) => ({
        ...item,
        image: item.image || "",
      })),
  }));
}

// ADMIN: Update an order's status.
async function updateOrderStatus(orderId, status) {
  console.log("Status received by backend:", JSON.stringify(status));
  const allowedStatuses = [
    "Placed",
    "Pending",
    "Processing",
    "Shipped",
    "Delivered",
    "Cancelled",
  ];
   console.log("STATUS:", JSON.stringify(status));
  console.log("ALLOWED:", JSON.stringify(allowedStatuses));

  if (!allowedStatuses.includes(status)) {
    const error = new Error("Invalid order status.");
    error.status = 400;
    throw error;
  }

  const [result] = await pool.execute(
    `UPDATE orders
     SET status = ?
     WHERE id = ?`,
    [status, orderId]
  );

  if (result.affectedRows === 0) {
    const error = new Error("Order not found.");
    error.status = 404;
    throw error;
  }

  return {
    id: orderId,
    status,
  };
}

module.exports = {
  createOrder,
  getOrdersByUser,
  cancelOrder,
  getAllOrders,
  updateOrderStatus,
};
