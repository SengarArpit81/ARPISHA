
const path = require("path");
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const session = require("express-session");
const MySQLStoreFactory = require("express-mysql-session");

const pool = require("./db");

const productRoutes = require("./routes/productRoutes");
const authRoutes = require("./routes/authRoutes");
const orderRoutes = require("./routes/orderRoutes");
const reviewRoutes = require("./routes/reviewRoutes");
const cartRoutes = require("./routes/cartRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const adminRoutes = require("./routes/adminRoutes");

const app = express();
const PORT = process.env.PORT || 5000;

// MySQL session store
const MySQLStore = MySQLStoreFactory(session);

const sessionStore = new MySQLStore({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME || "shopkart_db",
  createDatabaseTable: true,
});

// Middleware
app.use(
  cors({
    origin: [
      "http://localhost:5173"
    ],
    credentials: true,
  })
);

app.use(express.json());

// Serve uploaded review photos and videos
app.use(
  "/uploads/reviews",
  express.static(path.join(process.cwd(), "uploads", "reviews"))
);

// Session configuration
app.use(
  session({
    name: "shopkart.sid",
    secret: process.env.SESSION_SECRET,
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 24 * 60 * 60 * 1000,
    },
  })
);

// Backend health check
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "ShopKart backend is running!",
  });
});

// API routes
app.use("/api/products", productRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/admin", adminRoutes);

// 404 handler — keep this after all routes
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});

// Start server after checking database connection
async function startServer() {
  try {
    const connection = await pool.getConnection();

    console.log("MySQL database connected successfully!");

    connection.release();

    app.listen(PORT, () => {
      console.log(
        `ShopKart backend running on http://localhost:${PORT}`
      );
    });

    // app.listen(PORT, "0.0.0.0", () => {
  // console.log(
    // `ShopKart backend running on http://0.0.0.0:${PORT}`
  // );
// });
  } catch (error) {
    console.error(
      "MySQL connection failed:",
      error.message
    );

    process.exit(1);
  }
}

startServer();
