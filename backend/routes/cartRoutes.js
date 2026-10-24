
const express = require("express");
const router = express.Router();

const {
  getCart,
  addToCart,
  updateCartQuantity,
  removeFromCart,
} = require("../controllers/cartController");

const requireAuth = require("../middleware/requireAuth");

// All cart routes require login
router.use(requireAuth);

// Get logged-in user's cart
router.get("/", getCart);

// Add a product to cart
router.post("/", addToCart);

// Update product quantity
router.patch("/:productId", updateCartQuantity);

// Remove a product from cart
router.delete("/:productId", removeFromCart);

module.exports = router;
