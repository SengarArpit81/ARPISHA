
const pool = require("../db");

// GET: Fetch logged-in user's cart
async function getCart(req, res) {
  try {
    const userId = req.session.user.id;

    const [items] = await pool.execute(
      `SELECT
         ci.product_id AS id,
         ci.quantity,
         p.title AS name,
         p.price,
         p.image_url AS image,
         p.category
       FROM cart_items ci
       INNER JOIN products p ON p.id = ci.product_id
       WHERE ci.user_id = ?
       ORDER BY ci.created_at DESC`,
      [userId]
    );

    return res.status(200).json({
      success: true,
      cart: items.map((item) => ({
        ...item,
        price: Number(item.price),
        quantity: Number(item.quantity),
      })),
    });
  } catch (error) {
    console.error("Get cart error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch cart.",
    });
  }
}

// POST: Add product or increase its quantity
async function addToCart(req, res) {
  try {
    const userId = req.session.user.id;
    const productId = Number(req.body.productId);
    const quantity = Number(req.body.quantity ?? 1);

    if (
      !Number.isSafeInteger(productId) ||
      productId <= 0 ||
      !Number.isSafeInteger(quantity) ||
      quantity < 1 ||
      quantity > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID or quantity.",
      });
    }

    // Confirm that the product exists
    const [products] = await pool.execute(
      "SELECT id FROM products WHERE id = ?",
      [productId]
    );

    if (products.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Product not found.",
      });
    }

    // Insert new item, or increase existing quantity
    await pool.execute(
      `INSERT INTO cart_items (user_id, product_id, quantity)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE
       quantity = quantity + VALUES(quantity)`,
      [userId, productId, quantity]
    );

    return res.status(200).json({
      success: true,
      message: "Product added to cart.",
    });
  } catch (error) {
    console.error("Add to cart error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to add product to cart.",
    });
  }
}

// PATCH: Set the exact quantity of a cart item
async function updateCartQuantity(req, res) {
  try {
    const userId = req.session.user.id;
    const productId = Number(req.params.productId);
    const quantity = Number(req.body.quantity);

    if (
      !Number.isSafeInteger(productId) ||
      productId <= 0 ||
      !Number.isSafeInteger(quantity) ||
      quantity < 1 ||
      quantity > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID or quantity.",
      });
    }

    const [result] = await pool.execute(
      `UPDATE cart_items
       SET quantity = ?
       WHERE user_id = ? AND product_id = ?`,
      [quantity, userId, productId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Product not found in your cart.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Cart quantity updated.",
    });
  } catch (error) {
    console.error("Update cart error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to update cart quantity.",
    });
  }
}

// DELETE: Remove one product from the cart
async function removeFromCart(req, res) {
  try {
    const userId = req.session.user.id;
    const productId = Number(req.params.productId);

    if (!Number.isSafeInteger(productId) || productId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID.",
      });
    }

    const [result] = await pool.execute(
      `DELETE FROM cart_items
       WHERE user_id = ? AND product_id = ?`,
      [userId, productId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Product not found in your cart.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Product removed from cart.",
    });
  } catch (error) {
    console.error("Remove cart error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to remove product from cart.",
    });
  }
}

module.exports = {
  getCart,
  addToCart,
  updateCartQuantity,
  removeFromCart,
};
