
import { useState } from "react";
import "../styles/Cart.css";

function Cart({
  cart = [],
  setCurrentPage,
  loggedInUser,
  onLoginRequired,
  onUpdateQuantity,
  onRemoveItem,
  cartLoading = false,
}) {
  const [updatingItems, setUpdatingItems] = useState([]);

  const isItemUpdating = (productId) =>
    updatingItems.some(
      (id) => Number(id) === Number(productId)
    );

  const startUpdating = (productId) => {
    setUpdatingItems((previous) =>
      previous.some(
        (id) => Number(id) === Number(productId)
      )
        ? previous
        : [...previous, productId]
    );
  };

  const stopUpdating = (productId) => {
    setUpdatingItems((previous) =>
      previous.filter(
        (id) => Number(id) !== Number(productId)
      )
    );
  };

  const updateQuantity = async (productId, change) => {
    if (!loggedInUser) {
      onLoginRequired?.();
      return;
    }

    const item = cart.find(
      (product) => Number(product.id) === Number(productId)
    );

    if (!item || isItemUpdating(productId) || cartLoading) {
      return;
    }

    const currentQuantity = Number(item.quantity);
    const newQuantity = currentQuantity + change;

    if (!Number.isFinite(newQuantity)) {
      alert("Invalid product quantity.");
      return;
    }

    if (newQuantity < 1) {
      await removeItem(productId);
      return;
    }

    if (newQuantity > 100) {
      alert("Maximum quantity is 100.");
      return;
    }

    if (typeof onUpdateQuantity !== "function") {
      alert("Cart service is not connected.");
      return;
    }

    startUpdating(productId);

    try {
      await onUpdateQuantity(productId, newQuantity);
    } catch (error) {
      console.error("Unable to update quantity:", error);
      alert(error.message || "Unable to update quantity.");
    } finally {
      stopUpdating(productId);
    }
  };

  const removeItem = async (productId) => {
    if (!loggedInUser) {
      onLoginRequired?.();
      return;
    }

    if (isItemUpdating(productId) || cartLoading) {
      return;
    }

    if (typeof onRemoveItem !== "function") {
      alert("Cart service is not connected.");
      return;
    }

    startUpdating(productId);

    try {
      await onRemoveItem(productId);
    } catch (error) {
      console.error("Unable to remove item:", error);
      alert(error.message || "Unable to remove item.");
    } finally {
      stopUpdating(productId);
    }
  };

  const handleCheckout = () => {
    if (!loggedInUser) {
      onLoginRequired?.();
      return;
    }

    if (cart.length === 0 || cartLoading) {
      return;
    }

    if (typeof setCurrentPage === "function") {
      setCurrentPage("checkout");
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleContinueShopping = () => {
    if (typeof setCurrentPage === "function") {
      setCurrentPage("home");
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const safeCart = Array.isArray(cart) ? cart : [];

  const totalItems = safeCart.reduce((total, item) => {
    const quantity = Number(item.quantity);
    return total + (
      Number.isFinite(quantity) && quantity > 0 ? quantity : 0
    );
  }, 0);

  const totalPrice = safeCart.reduce((total, item) => {
    const price = Number(item.price);
    const quantity = Number(item.quantity);

    if (
      !Number.isFinite(price) ||
      !Number.isFinite(quantity) ||
      price < 0 ||
      quantity < 1
    ) {
      return total;
    }

    return total + price * quantity;
  }, 0);

  if (cartLoading && safeCart.length === 0) {
    return (
      <main className="cart-page">
        <div className="cart-header">
          <h1>Shopping Cart</h1>
        </div>

        <p>Loading your cart...</p>
      </main>
    );
  }

  return (
    <main className="cart-page">
      <div className="cart-header">
        <h1>Shopping Cart</h1>

        <p>
          {totalItems} {totalItems === 1 ? "item" : "items"} in your cart
        </p>
      </div>

      {safeCart.length === 0 ? (
        <div className="empty-cart">
          <div className="empty-cart-icon">🛒</div>

          <h2>Your cart is empty</h2>

          <p>Looks like you haven't added anything yet.</p>

          <button
            type="button"
            className="continue-shopping"
            onClick={handleContinueShopping}
          >
            Continue Shopping
          </button>
        </div>
      ) : (
        <div className="cart-layout">
          <section className="cart-items">
            {safeCart.map((item) => {
              const isUpdating = isItemUpdating(item.id);
              const price = Number(item.price);
              const quantity = Number(item.quantity);

              const safePrice =
                Number.isFinite(price) && price >= 0 ? price : 0;

              const safeQuantity =
                Number.isFinite(quantity) && quantity > 0
                  ? quantity
                  : 1;

              const productName =
                item.name || item.title || "Product";

              const productImage =
                item.image || item.image_url || "";

              return (
                <article className="cart-item" key={item.id}>
                  {productImage ? (
                    <img
                      src={productImage}
                      alt={productName}
                    />
                  ) : (
                    <div className="cart-item-image-placeholder">
                      No image
                    </div>
                  )}

                  <div className="cart-item-details">
                    {item.category && (
                      <p className="cart-category">
                        {item.category}
                      </p>
                    )}

                    <h3>{productName}</h3>

                    <p className="cart-item-price">
                      ₹{safePrice.toLocaleString("en-IN")}
                    </p>

                    <div className="cart-item-actions">
                      <div className="quantity-control">
                        <button
                          type="button"
                          disabled={isUpdating || cartLoading}
                          onClick={() =>
                            updateQuantity(item.id, -1)
                          }
                          aria-label={`Decrease ${productName} quantity`}
                        >
                          −
                        </button>

                        <span>{safeQuantity}</span>

                        <button
                          type="button"
                          disabled={
                            isUpdating ||
                            cartLoading ||
                            safeQuantity >= 100
                          }
                          onClick={() =>
                            updateQuantity(item.id, 1)
                          }
                          aria-label={`Increase ${productName} quantity`}
                        >
                          +
                        </button>
                      </div>

                      <button
                        type="button"
                        className="remove-button"
                        disabled={isUpdating || cartLoading}
                        onClick={() => removeItem(item.id)}
                      >
                        {isUpdating ? "Updating..." : "Remove"}
                      </button>
                    </div>
                  </div>

                  <strong className="cart-line-total">
                    ₹
                    {(safePrice * safeQuantity).toLocaleString("en-IN")}
                  </strong>
                </article>
              );
            })}
          </section>

          <aside className="cart-summary">
            <h2>Order Summary</h2>

            <div className="summary-row">
              <span>Subtotal ({totalItems} items)</span>
              <span>₹{totalPrice.toLocaleString("en-IN")}</span>
            </div>

            <div className="summary-row">
              <span>Shipping</span>
              <span className="free-shipping">FREE</span>
            </div>

            <div className="summary-total">
              <span>Total</span>
              <strong>
                ₹{totalPrice.toLocaleString("en-IN")}
              </strong>
            </div>

            <button
              type="button"
              className="checkout-button"
              disabled={
                cartLoading || updatingItems.length > 0
              }
              onClick={handleCheckout}
            >
              Proceed to Checkout →
            </button>

            <button
              type="button"
              className="back-to-shopping"
              onClick={handleContinueShopping}
            >
              ← Continue Shopping
            </button>
          </aside>
        </div>
      )}
    </main>
  );
}

export default Cart;
