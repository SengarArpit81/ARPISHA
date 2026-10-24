
const pool = require("../db");

// GET all products
async function getAllProducts(req, res) {
  try {
    const { category } = req.query;

    let sql = `
      SELECT id, title, price, category, image_url
      FROM products
    `;

    const values = [];

    if (category) {
      sql += " WHERE LOWER(category) = LOWER(?)";
      values.push(category);
    }

    sql += " ORDER BY id";

    const [products] = await pool.execute(sql, values);

    res.json({
      success: true,
      count: products.length,
      products,
    });
  } catch (error) {
    console.error("Fetch products error:", error.message);

    res.status(500).json({
      success: false,
      message: "Failed to fetch products",
    });
  }
}

// GET product by ID
async function getProductById(req, res) {
  try {
    const productId = Number(req.params.id);

    if (!Number.isInteger(productId) || productId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
    }

    const [products] = await pool.execute(
      `SELECT id, title, price, category, image_url
       FROM products
       WHERE id = ?`,
      [productId]
    );

    if (products.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    res.json({
      success: true,
      product: products[0],
    });
  } catch (error) {
    console.error("Fetch product error:", error.message);

    res.status(500).json({
      success: false,
      message: "Failed to fetch product",
    });
  }
}

module.exports = {
  getAllProducts,
  getProductById,
};
