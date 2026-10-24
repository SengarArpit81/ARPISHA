
import { useState } from "react";
import "../styles/Checkout.css";

function Checkout({
  cart,
  onPlaceOrder,
  setCurrentPage,
  loggedInUser,
  onLoginRequired,
}) {
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const subtotal = cart.reduce(
    (total, item) =>
      total + Number(item.price) * Number(item.quantity),
    0
  );

  async function updatePaymentStatus(endpoint, razorpayOrderId) {
    if (!razorpayOrderId) return;

    try {
      const response = await fetch(
        `http://localhost:5000/api/payments/${endpoint}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({
            razorpay_order_id: razorpayOrderId,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        console.error(
          `Could not update payment status (${endpoint}):`,
          data.message
        );
      }
    } catch (error) {
      console.error(
        `Payment status update failed (${endpoint}):`,
        error
      );
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!loggedInUser) {
      onLoginRequired?.();
      return;
    }

    if (cart.length === 0) {
      setCurrentPage("cart");
      return;
    }

    if (isPlacingOrder) return;

    setIsPlacingOrder(true);
    setErrorMessage("");

    try {
      const formData = new FormData(event.currentTarget);

      const customer = {
        name: String(formData.get("name") || "").trim(),
        phone: String(formData.get("phone") || "").trim(),
        address: String(formData.get("address") || "").trim(),
        city: String(formData.get("city") || "").trim(),
        state: String(formData.get("state") || "").trim(),
        pincode: String(formData.get("pincode") || "").trim(),
      };

      const items = cart.map((item) => ({
        id: item.id,
        quantity: Number(item.quantity),
      }));

      const paymentMethod = formData.get("payment");

      // Existing Cash on Delivery flow.
      if (paymentMethod === "COD") {
        const response = await fetch(
          "http://localhost:5000/api/orders",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            credentials: "include",
            body: JSON.stringify({ customer, items }),
          }
        );

        const data = await response.json();

        if (response.status === 401) {
          onLoginRequired?.();
          return;
        }

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Unable to place your order."
          );
        }

        onPlaceOrder(customer, data.order);
        return;
      }

      if (paymentMethod !== "RAZORPAY") {
        throw new Error("Please select a payment method.");
      }

      if (typeof window.Razorpay !== "function") {
        throw new Error(
          "Razorpay Checkout is not loaded. Please refresh the page."
        );
      }

      // Step 1: Create payment order on backend.
      const createResponse = await fetch(
        "http://localhost:5000/api/payments/create-order",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({ customer, items }),
        }
      );

      const createData = await createResponse.json();

      if (createResponse.status === 401) {
        onLoginRequired?.();
        return;
      }

      if (!createResponse.ok || !createData.success) {
        throw new Error(
          createData.message || "Unable to start payment."
        );
      }

      const payment = createData.payment;

      // Track failures without blocking retries inside the popup.
      let paymentFailureObserved = false;
      let paymentVerificationStarted = false;
      let popupDismissed = false;

      // Step 2: Configure Razorpay Checkout.
      const options = {
        key: payment.key,
        amount: payment.amount,
        currency: payment.currency,
        name: "ShopKart",
        description: "ShopKart order payment",
        order_id: payment.id,

        prefill: {
          name: customer.name,
          contact: customer.phone,
        },

        notes: {
          city: customer.city,
        },

        theme: {
          color: "#2563eb",
        },

        // Step 3: Verify payment on the backend.
        handler: async function (razorpayResponse) {
          if (paymentVerificationStarted) return;

          paymentVerificationStarted = true;

          try {
            const verifyResponse = await fetch(
              "http://localhost:5000/api/payments/verify",
              {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                },
                credentials: "include",
                body: JSON.stringify({
                  razorpay_order_id:
                    razorpayResponse.razorpay_order_id,
                  razorpay_payment_id:
                    razorpayResponse.razorpay_payment_id,
                  razorpay_signature:
                    razorpayResponse.razorpay_signature,
                }),
              }
            );

            const verifyData = await verifyResponse.json();

            if (!verifyResponse.ok || !verifyData.success) {
              throw new Error(
                verifyData.message ||
                  "Payment verification failed."
              );
            }

            onPlaceOrder(customer, verifyData.order);
          } catch (error) {
            setErrorMessage(
              `${error.message} If money was deducted, contact support before retrying.`
            );
          } finally {
            setIsPlacingOrder(false);
          }
        },

        // Set the final attempt status when checkout closes.
        modal: {
          ondismiss: async function () {
            popupDismissed = true;

            // A successful payment handler may already be verifying.
            if (paymentVerificationStarted) return;

            const endpoint = paymentFailureObserved
              ? "failed"
              : "cancel";

            await updatePaymentStatus(endpoint, payment.id);

            if (paymentFailureObserved) {
              setErrorMessage(
                "Payment failed. You can try placing the order again."
              );
            }

            setIsPlacingOrder(false);
          },
        },
      };

      const razorpayCheckout = new window.Razorpay(options);

      // Do not mark failed immediately: Razorpay may allow a retry.
      razorpayCheckout.on("payment.failed", function (response) {
        paymentFailureObserved = true;

        setErrorMessage(
          response.error?.description ||
            "Payment failed. You can retry or close the payment window."
        );

        // Keep isPlacingOrder true while the popup remains open.
        // The final status will be saved when the popup closes.
      });

      razorpayCheckout.open();
    } catch (error) {
      setErrorMessage(
        error.message || "Something went wrong. Please try again."
      );

      setIsPlacingOrder(false);
    }
  }

  if (!loggedInUser) {
    return (
      <main className="checkout-page">
        <div className="checkout-empty">
          <h2>Please log in first</h2>
          <p>
            You need to log in to continue to checkout
            and place your order.
          </p>

          <button
            type="button"
            onClick={() => {
              if (onLoginRequired) {
                onLoginRequired();
              } else {
                setCurrentPage("login");
              }
            }}
          >
            Login to Continue
          </button>

          <button
            type="button"
            className="checkout-back-button"
            onClick={() => setCurrentPage("cart")}
          >
            Back to Cart
          </button>
        </div>
      </main>
    );
  }

  if (cart.length === 0) {
    return (
      <main className="checkout-page">
        <div className="checkout-empty">
          <h2>Your cart is empty</h2>
          <p>
            Add some products before proceeding to checkout.
          </p>

          <button
            type="button"
            onClick={() => setCurrentPage("home")}
          >
            Explore Products
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="checkout-page">
      <header className="checkout-header">
        <span>SHOPKART CHECKOUT</span>
        <h1>Complete Your Order</h1>
        <p>
          Enter your delivery details to place your order.
        </p>
      </header>

      <div className="checkout-layout">
        <form
          className="checkout-form"
          onSubmit={handleSubmit}
        >
          <section className="checkout-section">
            <h2>Delivery Information</h2>

            <label htmlFor="name">Full Name</label>
            <input
              id="name"
              name="name"
              type="text"
              placeholder="Enter your full name"
              minLength={2}
              maxLength={100}
              autoComplete="name"
              required
            />

            <label htmlFor="phone">Mobile Number</label>
            <input
              id="phone"
              name="phone"
              type="tel"
              placeholder="10-digit mobile number"
              pattern="[6-9][0-9]{9}"
              title="Enter a valid 10-digit Indian mobile number"
              autoComplete="tel"
              required
            />

            <label htmlFor="address">Full Address</label>
            <textarea
              id="address"
              name="address"
              placeholder="House number, street, area"
              rows={3}
              minLength={5}
              maxLength={250}
              autoComplete="street-address"
              required
            />

            <div className="checkout-field-row">
              <div>
                <label htmlFor="city">City</label>
                <input
                  id="city"
                  name="city"
                  type="text"
                  placeholder="City"
                  maxLength={100}
                  autoComplete="address-level2"
                  required
                />
              </div>

              <div>
                <label htmlFor="state">State</label>
                <input
                  id="state"
                  name="state"
                  type="text"
                  placeholder="State"
                  maxLength={100}
                  autoComplete="address-level1"
                  required
                />
              </div>
            </div>

            <label htmlFor="pincode">PIN Code</label>
            <input
              id="pincode"
              name="pincode"
              type="text"
              inputMode="numeric"
              placeholder="6-digit PIN code"
              pattern="[1-9][0-9]{5}"
              title="Enter a valid 6-digit PIN code"
              autoComplete="postal-code"
              required
            />
          </section>

          <section className="checkout-section payment-section">
            <h2>Payment Method</h2>

            <label className="payment-option">
              <input
                type="radio"
                name="payment"
                value="COD"
                defaultChecked
              />

              <span>
                <strong>Cash on Delivery</strong>
                <small>Pay when your order arrives.</small>
              </span>
            </label>

            <label className="payment-option">
              <input
                type="radio"
                name="payment"
                value="RAZORPAY"
              />

              <span>
                <strong>Pay Online</strong>
                <small>
                  UPI, cards and other methods supported by Razorpay.
                </small>
              </span>
            </label>
          </section>

          {errorMessage && (
            <p role="alert" className="checkout-error">
              {errorMessage}
            </p>
          )}

          <button
            type="submit"
            className="place-order-button"
            disabled={isPlacingOrder}
          >
            {isPlacingOrder
              ? "Processing..."
              : `Place Order · ₹${subtotal.toLocaleString("en-IN")}`}
          </button>

          <button
            type="button"
            className="checkout-back-button"
            disabled={isPlacingOrder}
            onClick={() => setCurrentPage("cart")}
          >
            ← Back to Cart
          </button>
        </form>

        <aside className="checkout-order-summary">
          <h2>Your Order</h2>

          {cart.map((item) => (
            <div
              className="checkout-product"
              key={item.id}
            >
              <img
                src={item.image}
                alt={item.name || item.title || "Product"}
              />

              <div className="checkout-product-info">
                <strong>{item.name || item.title}</strong>
                <span>Quantity: {item.quantity}</span>
              </div>

              <strong>
                ₹
                {(
                  Number(item.price) * Number(item.quantity)
                ).toLocaleString("en-IN")}
              </strong>
            </div>
          ))}

          <div className="checkout-summary-row">
            <span>Subtotal</span>
            <span>
              ₹{subtotal.toLocaleString("en-IN")}
            </span>
          </div>

          <div className="checkout-summary-row">
            <span>Shipping</span>
            <span className="checkout-free">FREE</span>
          </div>

          <div className="checkout-grand-total">
            <span>Total</span>
            <strong>
              ₹{subtotal.toLocaleString("en-IN")}
            </strong>
          </div>
        </aside>
      </div>
    </main>
  );
}

export default Checkout;
