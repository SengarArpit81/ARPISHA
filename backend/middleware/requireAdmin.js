
const pool = require("../db");

async function requireAdmin(req, res, next) {
  // Check whether the user is logged in.
  if (!req.session?.user?.id) {
    return res.status(401).json({
      success: false,
      message: "Please log in first.",
    });
  }

  try {
    // Fetch the current role directly from the database.
    const [rows] = await pool.execute(
      "SELECT role FROM users WHERE id = ?",
      [req.session.user.id]
    );

    if (rows.length === 0 || rows[0].role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Admin access only.",
      });
    }

    next();
  } catch (error) {
    console.error("Admin authorization error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to verify admin permissions.",
    });
  }
}

module.exports = requireAdmin;
