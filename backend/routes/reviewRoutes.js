
const express = require("express");
const router = express.Router();

const requireAuth = require("../middleware/requireAuth");
const uploadReviewMedia = require("../middleware/uploadReviewMedia");

const {
    getProductReviews,
    createProductReview
} = require("../controllers/reviewController");

// Get all reviews for a product
router.get("/:productId", getProductReviews);

// Create a review with optional photos/videos
router.post(
    "/:productId",
    requireAuth,
    uploadReviewMedia.array("media", 4),
    createProductReview
);

module.exports = router;
