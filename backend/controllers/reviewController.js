
const pool = require("../db");
const fs = require("fs");
const path = require("path");

async function getProductReviews(req, res) {
  try {
    const productId = Number(req.params.productId);

    if (!Number.isSafeInteger(productId) || productId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID.",
      });
    }

    const [reviews] = await pool.execute(
      `SELECT
          pr.id,
          pr.product_id,
          pr.user_id,
          u.name AS customer_name,
          pr.rating,
          pr.review_text,
          pr.created_at
       FROM product_reviews pr
       JOIN users u ON u.id = pr.user_id
       WHERE pr.product_id = ?
       ORDER BY pr.created_at DESC`,
      [productId]
    );

    // Fetch photos/videos for these reviews.
    if (reviews.length > 0) {
      const reviewIds = reviews.map((review) => review.id);
      const placeholders = reviewIds.map(() => "?").join(",");

      const [media] = await pool.execute(
        `SELECT id, review_id, media_url, media_type
         FROM product_review_media
         WHERE review_id IN (${placeholders})
         ORDER BY id ASC`,
        reviewIds
      );

      for (const review of reviews) {
        review.media = media.filter(
          (item) => item.review_id === review.id
        );
      }
    } else {
      reviews.forEach((review) => {
        review.media = [];
      });
    }

    const averageRating = reviews.length
      ? reviews.reduce((sum, review) => sum + review.rating, 0) /
        reviews.length
      : 0;

    return res.status(200).json({
      success: true,
      reviews,
      averageRating: Number(averageRating.toFixed(1)),
      totalReviews: reviews.length,
    });
  } catch (error) {
    console.error("Get product reviews error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch product reviews.",
    });
  }
}

async function createProductReview(req, res) {
  const files = req.files || [];
  let connection;
  let transactionStarted = false;

  try {
    const productId = Number(req.params.productId);
    const userId = req.session?.user?.id;
    const rating = Number(req.body.rating);

    const reviewText =
      typeof req.body.reviewText === "string"
        ? req.body.reviewText.trim()
        : "";

    if (!Number.isSafeInteger(productId) || productId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID.",
      });
    }

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Please log in to submit a review.",
      });
    }

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({
        success: false,
        message: "Rating must be between 1 and 5.",
      });
    }

    if (!reviewText || reviewText.length > 1000) {
      return res.status(400).json({
        success: false,
        message: "Review must contain 1–1000 characters.",
      });
    }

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

    connection = await pool.getConnection();
    await connection.beginTransaction();
    transactionStarted = true;

    const [result] = await connection.execute(
      `INSERT INTO product_reviews
       (product_id, user_id, rating, review_text)
       VALUES (?, ?, ?, ?)`,
      [productId, userId, rating, reviewText]
    );

    // Save uploaded media records.
    for (const file of files) {
      const mediaType = file.mimetype.startsWith("image/")
        ? "image"
        : "video";

      const mediaUrl = `/uploads/reviews/${file.filename}`;

      await connection.execute(
        `INSERT INTO product_review_media
         (review_id, media_url, media_type)
         VALUES (?, ?, ?)`,
        [result.insertId, mediaUrl, mediaType]
      );
    }

    const [rows] = await connection.execute(
      `SELECT
          pr.id,
          pr.product_id,
          pr.user_id,
          u.name AS customer_name,
          pr.rating,
          pr.review_text,
          pr.created_at
       FROM product_reviews pr
       JOIN users u ON u.id = pr.user_id
       WHERE pr.id = ?`,
      [result.insertId]
    );

    await connection.commit();
    transactionStarted = false;

    return res.status(201).json({
      success: true,
      message: "Review submitted successfully!",
      review: {
        ...rows[0],
        media: files.map((file, index) => ({
          id: index + 1,
          media_url: `/uploads/reviews/${file.filename}`,
          media_type: file.mimetype.startsWith("image/")
            ? "image"
            : "video",
        })),
      },
    });
  } catch (error) {
    if (connection && transactionStarted) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error("Review rollback error:", rollbackError.message);
      }
    }

    // Remove uploaded files if review creation fails.
    for (const file of files) {
      try {
        fs.unlinkSync(file.path);
      } catch (fileError) {
        console.error("Uploaded file cleanup error:", fileError.message);
      }
    }

    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        success: false,
        message: "You have already reviewed this product.",
      });
    }

    console.error("Create product review error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to submit your review.",
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
}

module.exports = {
  getProductReviews,
  createProductReview,
};
