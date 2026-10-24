
const {
  createOrder,
  getOrdersByUser,
  cancelOrder,
  getAllOrders,
  updateOrderStatus,
} = require("../services/orderService");

// Place a new order.
async function placeOrder(req, res) {
  try {
    const { customer, items } = req.body;

    const order = await createOrder(
      req.session.user.id,
      customer || {},
      items
    );

    return res.status(201).json({
      success: true,
      message: "Order placed successfully!",
      order,
    });
  } catch (error) {
    console.error("Place order error:", error.message);

    return res.status(error.status || 500).json({
      success: false,
      message:
        error.status && error.status < 500
          ? error.message
          : "Unable to place order. Please try again.",
    });
  }
}

// Get orders belonging to the logged-in customer.
async function getMyOrders(req, res) {
  try {
    const orders = await getOrdersByUser(
      req.session.user.id
    );

    return res.status(200).json({
      success: true,
      orders,
    });
  } catch (error) {
    console.error("Get orders error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch your orders.",
    });
  }
}

// Cancel an order belonging to the logged-in customer.
async function cancelMyOrder(req, res) {
  try {
    const orderId = Number(req.params.id);

    if (!Number.isSafeInteger(orderId) || orderId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID.",
      });
    }

    const order = await cancelOrder(
      req.session.user.id,
      orderId
    );

    return res.status(200).json({
      success: true,
      message: "Order cancelled successfully.",
      order,
    });
  } catch (error) {
    console.error("Cancel order error:", error.message);

    return res.status(error.status || 500).json({
      success: false,
      message:
        error.status && error.status < 500
          ? error.message
          : "Unable to cancel order. Please try again.",
    });
  }
}

// ADMIN: Get all customer orders.
async function getAdminOrders(req, res) {
  try {
    const orders = await getAllOrders();

    return res.status(200).json({
      success: true,
      orders,
    });
  } catch (error) {
    console.error("Admin get orders error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch all orders.",
    });
  }
}

// ADMIN: Update an order's status.
async function updateAdminOrderStatus(req, res) {
  try {
    const orderId = Number(req.params.id);
    const status  = req.body?.status;
    
console.log("Controller req.body:", req.body);
console.log("Controller status:", status);

    if (!Number.isSafeInteger(orderId) || orderId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID.",
      });
    }

    const order = await updateOrderStatus(orderId, status);

    return res.status(200).json({
      success: true,
      message: "Order status updated successfully.",
      order,
    });
  } catch (error) {
    console.error(
      "Admin update order status error:",
      error.message
    );

    return res.status(error.status || 500).json({
      success: false,
      message:
        error.status && error.status < 500
          ? error.message
          : "Unable to update order status.",
    });
  }
}

module.exports = {
  placeOrder,
  getMyOrders,
  cancelMyOrder,
  getAdminOrders,
  updateAdminOrderStatus,
};
