
import { useState } from "react";
import "../styles/MyOrders.css";

function MyOrders({
  orders = [],
  setCurrentPage,
  onProductClick,
  cart = [],
  setCart,
  onCancelOrder,
}) {
  const [cancellingOrderId, setCancellingOrderId] = useState(null);
  const [cancelError, setCancelError] = useState("");

  function getProductImage(item) {
    return (
      item.image ||
      item.image_url ||
      item.product_image ||
      item.productImage ||
      item.imageUrl ||
      ""
    );
  }

  function handleBuyAgain(order) {
    if (!setCart || !order.items?.length) {
      return;
    }

    setCart((previousCart) => {
      const updatedCart = [...previousCart];

      order.items.forEach((orderedItem) => {
        const productId = orderedItem.id ?? orderedItem.productId;

        const existingIndex = updatedCart.findIndex(
          (item) => String(item.id) === String(productId)
        );

        if (existingIndex !== -1) {
          updatedCart[existingIndex] = {
            ...updatedCart[existingIndex],
            quantity:
              Number(updatedCart[existingIndex].quantity || 0) +
              Number(orderedItem.quantity || 1),
          };
        } else {
          updatedCart.push({
            ...orderedItem,
            id: productId,
            name: orderedItem.name || orderedItem.title || "Product",
            image: getProductImage(orderedItem),
            quantity: Number(orderedItem.quantity || 1),
          });
        }
      });

      return updatedCart;
    });

    setCurrentPage("cart");
  }

  async function handleCancelOrder(order) {
    if (!onCancelOrder || !order?.id) {
      setCancelError(
        "Order cancellation is not connected to the backend yet."
      );
      return;
    }

    const confirmed = window.confirm(`Cancel order #${order.id}?`);

    if (!confirmed) return;

    setCancellingOrderId(order.id);
    setCancelError("");

    try {
      await onCancelOrder(order.id);
    } catch (error) {
      setCancelError(error.message || "Unable to cancel this order.");
    } finally {
      setCancellingOrderId(null);
    }
  }

  return (
    <main className="my-orders-page">
      <div className="my-orders-header">
        <div>
          <p className="my-orders-label">ARPISHA ACCOUNT</p>
          <h1>My Orders</h1>
          <p>View your order history and purchase details.</p>
        </div>

        <button
          type="button"
          className="orders-shop-button"
          onClick={() => setCurrentPage("home")}
        >
          Continue Shopping
        </button>
      </div>

      {cancelError && (
        <p role="alert" className="orders-error">
          {cancelError}
        </p>
      )}

      {orders.length === 0 ? (
        <div className="orders-empty">
          <div className="orders-empty-icon">✧</div>
          <h2>No orders yet</h2>
          <p>Your placed orders will appear here.</p>

          <button
            type="button"
            onClick={() => setCurrentPage("home")}
          >
            Start Shopping
          </button>
        </div>
      ) : (
        <div className="orders-list">
          {orders.map((order) => {
            const canCancel = [
              "Placed",
              "Processing",
            ].includes(order.status || "Placed");

            return (
              <article className="order-card" key={order.id}>
                <div className="order-card-header">
                  <div>
                    <span className="order-muted">ORDER ID</span>
                    <h3>#{order.id}</h3>
                  </div>

                  <span
                    className={`order-status order-status-${String(
                      order.status || "Placed"
                    ).toLowerCase().replace(/\s+/g, "-")}`}
                  >
                    {order.status || "Placed"}
                  </span>
                </div>

                <div className="order-meta">
                  <div>
                    <span className="order-muted">Order date</span>
                    <p>{order.date || "Date unavailable"}</p>
                  </div>

                  <div>
                    <span className="order-muted">Payment</span>
                    <p>{order.paymentMethod || "Cash on Delivery"}</p>
                  </div>

                  <div>
                    <span className="order-muted">Total amount</span>
                    <p className="order-total">
                      ₹{Number(order.total || 0).toLocaleString("en-IN")}
                    </p>
                  </div>
                </div>

                <div className="order-items">
                  {(order.items || []).map((item, index) => {
                    const productId = item.id ?? item.productId;
                    const itemName = item.name || item.title || "Product";
                    const price = Number(item.price || 0);
                    const quantity = Number(item.quantity || 1);
                    const image = getProductImage(item);

                    return (
                      <div
                        className="order-item"
                        key={`${order.id}-${productId}-${index}`}
                      >
                        <div className="order-item-image">
                          {image ? (
                            <img
                              src={image}
                              alt={itemName}
                              onError={(event) => {
                                event.currentTarget.style.display = "none";
                              }}
                            />
                          ) : (
                            <span
                              aria-label="Product image unavailable"
                              title="Product image unavailable"
                            >
                              ✧
                            </span>
                          )}
                        </div>

                        <div className="order-item-info">
                          <h4>{itemName}</h4>
                          <p>Quantity: {quantity}</p>
                          <p>₹{price.toLocaleString("en-IN")} each</p>
                        </div>

                        <strong>
                          ₹{(price * quantity).toLocaleString("en-IN")}
                        </strong>

                        <button
                          type="button"
                          className="order-details-button"
                          onClick={() =>
                            setCurrentPage(`order-details/${order.id}`)
                          }
                        >
                          View Details
                        </button>
                      </div>
                    );
                  })}
                </div>

                <div className="order-card-footer">
                  <span>
                    Deliver to: {order.customer?.name || "Customer"}
                  </span>

                  <div className="order-footer-actions">
                    {canCancel && (
                      <button
                        type="button"
                        className="cancel-order-button"
                        disabled={
                          cancellingOrderId === order.id || !onCancelOrder
                        }
                        onClick={() => handleCancelOrder(order)}
                      >
                        {cancellingOrderId === order.id
                          ? "Cancelling..."
                          : "Cancel Order"}
                      </button>
                    )}

                    <button
                      type="button"
                      className="buy-again-button"
                      onClick={() => handleBuyAgain(order)}
                    >
                      Buy Again
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}

export default MyOrders;
