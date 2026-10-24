
import { useNavigate, useLocation } from "react-router-dom";
import "../styles/Navbar.css";

function Navbar({
  cart = [],
  wishlist = [],
  loggedInUser,
  onLogout,
  onProductsClick,
}) {
  const navigate = useNavigate();
  const location = useLocation();

  const cartCount = cart.reduce(
    (total, item) => total + item.quantity,
    0
  );

  const wishlistCount = wishlist.length;

  // Show admin features only to admin-role users.
  const isAdmin =
    loggedInUser?.role?.toLowerCase() === "admin";

  const currentPage =
    location.pathname === "/"
      ? "home"
      : location.pathname === "/login"
      ? "login"
      : location.pathname === "/signup"
      ? "signup"
      : location.pathname === "/wishlist"
      ? "wishlist"
      : location.pathname === "/my-orders"
      ? "my-orders"
      : location.pathname === "/cart"
      ? "cart"
      : location.pathname === "/checkout"
      ? "checkout"
      : location.pathname.startsWith("/product/")
      ? "details"
      : "";

  const goTo = (path) => {
    navigate(path);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <nav className="navbar">
      {/* Logo */}
      <div
        className="navbar-logo"
        onClick={() => goTo("/")}
        role="button"
        tabIndex={0}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            goTo("/");
          }
        }}
      >
        ShopKart<span>.</span>
      </div>

      {/* Navigation Links */}
      <div className="navbar-links">
        <button
          type="button"
          className={currentPage === "home" ? "active" : ""}
          onClick={() => goTo("/")}
        >
          Home
        </button>

        <button
          type="button"
          onClick={() => {
            if (onProductsClick) {
              onProductsClick();
            } else {
              goTo("/");
            }
          }}
        >
          Products
        </button>

        <button
          type="button"
          className={currentPage === "wishlist" ? "active" : ""}
          onClick={() => goTo("/wishlist")}
        >
          <span className="navbar-heart">♥</span> Wishlist
          {wishlistCount > 0 && ` (${wishlistCount})`}
        </button>

        <button
          type="button"
          className={currentPage === "my-orders" ? "active" : ""}
          onClick={() => goTo("/my-orders")}
        >
          My Orders
        </button>

        <button
          type="button"
          className={currentPage === "cart" ? "active" : ""}
          onClick={() => goTo("/cart")}
        >
          Cart {cartCount > 0 && `(${cartCount})`}
        </button>

        {/* Admin Dashboard: admin only */}
        {isAdmin && (
          <button
            type="button"
            className={
              location.pathname.startsWith("/admin")
                ? "active"
                : ""
            }
            onClick={() => goTo("/admin")}
          >
            Admin Dashboard
          </button>
        )}
      </div>

      {/* User Actions */}
      <div className="navbar-actions">
        {loggedInUser ? (
          <>
            <span className="navbar-user">
              Hi, {loggedInUser.name}

              {/* Premium verified-style admin badge */}
              {isAdmin && (
                <span
                  className="admin-badge"
                  title="ShopKart Admin"
                  aria-label="Verified ShopKart Admin"
                >
                  <svg
                    className="admin-badge-icon"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      d="M12 1.5 15 3l3.4-.1 1.3 3.1 2.8 2-1 3.3 1 3.3-2.8 2-1.3 3.1L15 19.5l-3 3-3-3-3.4.1-1.3-3.1-2.8-2 1-3.3-1-3.3 2.8-2 1.3-3.1L9 4.5z"
                      fill="currentColor"
                    />
                    <path
                      d="m7.8 12.1 2.7 2.6 5.7-5.8"
                      fill="none"
                      stroke="#ffffff"
                      strokeWidth="2.1"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>

                  <span>ADMIN</span>
                </span>
              )}
            </span>

            <button
              type="button"
              className="login-button"
              onClick={onLogout}
            >
              Logout
            </button>
          </>
        ) : (
          <button
            type="button"
            className="login-button"
            onClick={() => goTo("/login")}
          >
            Login
          </button>
        )}
      </div>
    </nav>
  );
}

export default Navbar;
