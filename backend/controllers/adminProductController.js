
const pool = require("../db");

async function getAdminProducts(req, res) {
  try {
    const [products] = await pool.execute(`
      SELECT id, title, price, category, image_url
      FROM products
      ORDER BY id DESC
    `);

    return res.status(200).json({
      success: true,
      count: products.length,
      products,
    });
  } catch (error) {
    console.error("Get admin products error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch products.",
    });
  }
}

async function createProduct(req, res) {
  try {
    const { title, price, category, image_url } = req.body || {};

    if (
      typeof title !== "string" ||
      !title.trim() ||
      typeof category !== "string" ||
      !category.trim() ||
      price === "" ||
      price === null ||
      price === undefined ||
      !Number.isFinite(Number(price)) ||
      Number(price) < 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid title, price and category are required.",
      });
    }

    if (
      image_url != null &&
      (typeof image_url !== "string" || image_url.length > 500)
    ) {
      return res.status(400).json({
        success: false,
        message: "Image URL must be a string of at most 500 characters.",
      });
    }

    const [result] = await pool.execute(
      `INSERT INTO products (title, price, category, image_url)
       VALUES (?, ?, ?, ?)`,
      [
        title.trim(),
        Number(price),
        category.trim(),
        image_url?.trim() || null,
      ]
    );

    const [rows] = await pool.execute(
      `SELECT id, title, price, category, image_url
       FROM products WHERE id = ?`,
      [result.insertId]
    );

    return res.status(201).json({
      success: true,
      message: "Product created successfully.",
      product: rows[0],
    });
  } catch (error) {
    console.error("Create product error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to create product.",
    });
  }
}

async function updateProduct(req, res) {
  try {
    const productId = Number(req.params.id);
    const { title, price, category, image_url } = req.body || {};

    if (!Number.isSafeInteger(productId) || productId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID.",
      });
    }

    if (
      typeof title !== "string" ||
      !title.trim() ||
      typeof category !== "string" ||
      !category.trim() ||
      price === "" ||
      price === null ||
      price === undefined ||
      !Number.isFinite(Number(price)) ||
      Number(price) < 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid title, price and category are required.",
      });
    }

    if (
      image_url != null &&
      (typeof image_url !== "string" || image_url.length > 500)
    ) {
      return res.status(400).json({
        success: false,
        message: "Image URL must be a string of at most 500 characters.",
      });
    }

    const [result] = await pool.execute(
      `UPDATE products
       SET title = ?, price = ?, category = ?, image_url = ?
       WHERE id = ?`,
      [
        title.trim(),
        Number(price),
        category.trim(),
        image_url?.trim() || null,
        productId,
      ]
    );

    if (result.affectedRows === 0) {
      const [existing] = await pool.execute(
        "SELECT id FROM products WHERE id = ?",
        [productId]
      );

      if (existing.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Product not found.",
        });
      }
    }

    const [rows] = await pool.execute(
      `SELECT id, title, price, category, image_url
       FROM products WHERE id = ?`,
      [productId]
    );

    return res.status(200).json({
      success: true,
      message: "Product updated successfully.",
      product: rows[0],
    });
  } catch (error) {
    console.error("Update product error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to update product.",
    });
  }
}

async function deleteProduct(req, res) {
  try {
    const productId = Number(req.params.id);

    if (!Number.isSafeInteger(productId) || productId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID.",
      });
    }

    const [result] = await pool.execute(
      "DELETE FROM products WHERE id = ?",
      [productId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Product not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Product deleted successfully.",
    });
  } catch (error) {
    console.error("Delete product error:", error.message);

    return res.status(500).json({
      success: false,
      message:
        error.code === "ER_ROW_IS_REFERENCED_2"
          ? "This product is referenced by an order and cannot be deleted."
          : "Unable to delete product.",
    });
  }
}

module.exports = {
  getAdminProducts,
  createProduct,
  updateProduct,
  deleteProduct,
};
