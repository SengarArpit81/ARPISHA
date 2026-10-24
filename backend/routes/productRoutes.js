
const express = require("express");
const router = express.Router();

const {
  getAllProducts,
  getProductById,
} = require("../controllers/productController");

// GET all products, optional category filter
router.get("/", getAllProducts);

// GET one product by ID
router.get("/:id", getProductById);

module.exports = router;
