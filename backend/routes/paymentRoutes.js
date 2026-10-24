
const express = require("express");
const router = express.Router();

const requireAuth = require("../middleware/requireAuth");

const {
  createPaymentOrder,
  verifyPayment,
  cancelPaymentOrder,
  failPaymentOrder,
} = require("../controllers/paymentController");

router.post(
  "/create-order",
  requireAuth,
  createPaymentOrder
);

router.post(
  "/verify",
  requireAuth,
  verifyPayment
);

router.post(
  "/cancel",
  requireAuth,
  cancelPaymentOrder
);

router.post(
  "/failed",
  requireAuth,
  failPaymentOrder
);

module.exports = router;
