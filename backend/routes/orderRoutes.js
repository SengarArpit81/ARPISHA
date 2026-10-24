
const express = require("express");
const router = express.Router();

const requireAuth = require("../middleware/requireAuth");

const {
  placeOrder,
  getMyOrders,
  cancelMyOrder,
} = require("../controllers/orderController");

// Place a new order
router.post("/", requireAuth, placeOrder);

// Get logged-in user's orders
router.get("/my-orders", requireAuth, getMyOrders);

// Cancel an order
router.patch("/:id/cancel", requireAuth, cancelMyOrder);

module.exports = router;
