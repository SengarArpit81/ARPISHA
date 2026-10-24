
import { useNavigate, useParams } from "react-router-dom";
import "../styles/OrderDetails.css";

const trackingSteps = [
  {
    key: "placed",
    title: "Order Placed",
    description: "We've received your order.",
  },
  {
    key: "processing",
    title: "Processing",
    description: "Your order is being prepared.",
  },
  {
    key: "shipped",
    title: "Shipped",
    description: "Your order is on its way.",
  },
  {
    key: "delivered",
    title: "Delivered",
    description: "Your order has been delivered.",
  },
];

const statusOrder = {
  placed: 0,
  processing: 1,
  shipped: 2,
  delivered: 3,
};

function normalizeStatus(status) {
  const value = String(status || "Placed")
    .trim()
    .toLowerCase();

  if (value === "cancelled" || value === "canceled") {
    return "cancelled";
  }

  if (value === "pending") return "placed";

  if (valueOrderExists(value)) return value;

  return "placed";
}

function valueOrderExists(value) {
  return Object.prototype.hasOwnProperty.call(statusOrder, value);
}

function OrderDetails({ orders = [] }) {
  const { id } = useParams();
  const navigate = useNavigate();

  const order = orders.find(
    (item) => String(item.id) === String(id)
  );

  if (!order) {
    return (
      <main className="order-details-page">
        <div className="order-details-card">
          <h2>Order details not found</h2>
          <p>Please open this order from My Orders.</p>
          <button onClick={() => navigate("/my-orders")}>
            Back to My Orders
          </button>
        </div>
      </main>
    );
  }

  const customer = order.customer || {};
  const items = order.items || [];
  const status = normalizeStatus(order.status);
  const currentStep = statusOrder[status] ?? 0;
  const isCancelled = status === "cancelled";

  return (
    <main className="order-details-page">
      <button
        className="order-back-button"
        onClick={() => navigate("/my-orders")}
      >
        ← Back to My Orders
      </button>

      <section className="order-details-card">
        <div className="order-details-heading">
          <div>
            <p className="order-details-label">ORDER DETAILS</p>
            <h1>Order #{order.id}</h1>
            <p className="order-details-date">{order.date}</p>
          </div>

          <span
            className={`order-status status-${status}`}
          >
            {isCancelled
              ? "Cancelled"
              : trackingSteps[currentStep].title}
          </span>
        </div>

        <hr />

        {/* Order tracking */}
        <section className="order-tracking">
          <h2>Track Your Order</h2>
          <p className="tracking-subtitle">
            Follow your order's progress below.
          </p>

          {isCancelled ? (
            <div className="tracking-cancelled">
              <span className="tracking-cancelled-icon">×</span>
              <div>
                <h3>Order Cancelled</h3>
                <p>This order has been cancelled.</p>
              </div>
            </div>
          ) : (
            <div className="tracking-timeline">
              {trackingSteps.map((step, index) => {
                const isComplete = index < currentStep;
                const isCurrent = index === currentStep;

                return (
                  <div
                    className={`tracking-step ${
                      isComplete ? "completed" : ""
                    } ${isCurrent ? "current" : ""}`}
                    key={step.key}
                  >
                    <div className="tracking-marker-column">
                      <div className="tracking-marker">
                        {isComplete ? "✓" : index + 1}
                      </div>

                      {index < trackingSteps.length - 1 && (
                        <div className="tracking-connector" />
                      )}
                    </div>

                    <div className="tracking-step-content">
                      <h3>{step.title}</h3>
                      <p>{step.description}</p>

                      {isCurrent && (
                        <span className="tracking-current-label">
                          Current status
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <hr />

        <h2>Items Ordered</h2>

        {items.length === 0 ? (
          <p>No items found for this order.</p>
        ) : (
          <div className="order-details-items">
            {items.map((item, index) => {
              const name = item.name || item.title || "Product";
              const price = Number(item.price || 0);
              const quantity = Number(item.quantity || 1);

              return (
                <div
                  className="order-details-item"
                  key={`${item.id || item.productId || name}-${index}`}
                >
                  <div>
                    <h3>{name}</h3>
                    <p>Price: ₹{price.toLocaleString("en-IN")}</p>
                    <p>Quantity: {quantity}</p>
                  </div>

                  <strong>
                    ₹{(price * quantity).toLocaleString("en-IN")}
                  </strong>
                </div>
              );
            })}
          </div>
        )}

        <div className="order-details-total">
          <span>Total Amount</span>
          <strong>
            ₹{Number(order.total || 0).toLocaleString("en-IN")}
          </strong>
        </div>

        <hr />

        <h2>Payment Information</h2>

        <div className="order-info-row">
          <span>Payment Method</span>
          <strong>{order.paymentMethod || "Cash on Delivery"}</strong>
        </div>

        <div className="order-info-row">
          <span>Order Status</span>
          <strong>
            {isCancelled
              ? "Cancelled"
              : trackingSteps[currentStep].title}
          </strong>
        </div>

        <hr />

        <h2>Delivery Information</h2>

        <div className="order-delivery-info">
          <p>
            <strong>Name:</strong> {customer.name || "Not available"}
          </p>
          <p>
            <strong>Mobile:</strong> {customer.phone || "Not available"}
          </p>
          <p>
            <strong>Address:</strong>{" "}
            {[
              customer.address,
              customer.city,
              customer.state,
              customer.pincode,
            ]
              .filter(Boolean)
              .join(", ") || "Not available"}
          </p>
        </div>

        <button
          className="order-details-continue"
          onClick={() => navigate("/")}
        >
          Continue Shopping
        </button>
      </section>
    </main>
  );
}

export default OrderDetails;
