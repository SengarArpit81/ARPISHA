
const express = require("express");
const router = express.Router();

const requireAuth = require("../middleware/requireAuth");
const requireAdmin = require("../middleware/requireAdmin");
const { getCustomers } = require("../controllers/adminController");
const {
  getAdminProducts,
  createProduct,
  updateProduct,
  deleteProduct,
} = require("../controllers/adminProductController");

const {
  getAdminOrders,
  updateAdminOrderStatus,
} = require("../controllers/orderController");

// All routes below require login and admin permission.
router.use(requireAuth, requireAdmin);

// GET /api/admin/orders
router.get("/orders", getAdminOrders);

// PATCH /api/admin/orders/:id/status
router.patch(
  "/orders/:id/status",
  updateAdminOrderStatus
);
router.get("/customers", getCustomers);

router.get("/products", getAdminProducts);
router.post("/products", createProduct);
router.put("/products/:id", updateProduct);
router.delete("/products/:id", deleteProduct);



module.exports = router;
