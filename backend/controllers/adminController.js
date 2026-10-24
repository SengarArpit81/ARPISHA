
const pool = require("../db");

async function getCustomers(req, res) {
  try {
    const [customers] = await pool.execute(`
      SELECT
        id,
        name,
        email,
        role,
        created_at
      FROM users
      WHERE role = 'customer'
      ORDER BY created_at DESC
    `);

    return res.status(200).json({
      success: true,
      count: customers.length,
      customers,
    });
  } catch (error) {
    console.error("Get customers error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch customers.",
    });
  }
}

module.exports = {
  getCustomers,
};
