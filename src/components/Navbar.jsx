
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

  const isHome = location.pathname === "/";

  const cartCount = cart.reduce(
    (total, item) => total + Number(item.quantity || 0),
    0
  );

  const wishlistCount = wishlist.length;

  const isAdmin =
    loggedInUser?.role?.toLowerCase() === "admin";

  const goTo = (path) => {
    navigate(path);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const goToCollection = () => {
    if (isHome && onProductsClick) {
      onProductsClick();
    } else {
      navigate("/");
      setTimeout(() => {
        document.getElementById("featured")?.scrollIntoView({
          behavior: "smooth",
        });
      }, 100);
    }
  };

  return (
    <nav className={`navbar ${isHome ? "navbar-home" : "navbar-inner"}`}>

      {/* Brand */}
      <button
        type="button"
        className="navbar-logo"
        onClick={() => goTo("/")}
        aria-label="ARPISHA Home"
      >
        <span className="brand-mark">✧</span>

        <span className="brand-text">
          <strong>ARPISHA</strong>
          <small>THE ART OF FRAGRANCE</small>
        </span>
      </button>

      {/* Main Navigation */}
      <div className="navbar-links">
        <button
          type="button"
          className={isHome ? "active" : ""}
          onClick={() => goTo("/")}
        >
          Home
        </button>

        <button type="button" onClick={goToCollection}>
          Collection
        </button>

        <button
          type="button"
          onClick={() => goTo("/wishlist")}
        >
          Wishlist
          {wishlistCount > 0 && (
            <span className="nav-count">{wishlistCount}</span>
          )}
        </button>

        <button
          type="button"
          onClick={() => goTo("/my-orders")}
        >
          My Orders
        </button>

        {isAdmin && (
          <button
            type="button"
            onClick={() => goTo("/admin")}
          >
            Dashboard
          </button>
        )}
      </div>

      {/* User Actions */}
      <div className="navbar-actions">

        <button
          type="button"
          className="nav-icon-button"
          onClick={() => goTo("/wishlist")}
          aria-label={`Wishlist, ${wishlistCount} items`}
          title="Wishlist"
        >
          ♡
          {wishlistCount > 0 && (
            <span className="nav-icon-count">{wishlistCount}</span>
          )}
        </button>

        <span className="nav-separator" />

        <button
          type="button"
          className="nav-icon-button"
          onClick={() => goTo("/cart")}
          aria-label={`Shopping bag, ${cartCount} items`}
          title="Shopping bag"
        >
          ♧
          {cartCount > 0 && (
            <span className="nav-icon-count">{cartCount}</span>
          )}
        </button>

        <span className="nav-separator" />

        {loggedInUser ? (
          <div className="navbar-account">
            <button
              type="button"
              className="account-button"
              onClick={() =>
                isAdmin ? goTo("/admin") : goTo("/my-orders")
              }
              title={loggedInUser.name}
            >
              <span className="account-icon">♙</span>
              <span className="account-name">
                {loggedInUser.name?.split(" ")[0]}
              </span>
            </button>

            <button
              type="button"
              className="navbar-login-button"
              onClick={onLogout}
            >
              Logout
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="account-button"
            onClick={() => goTo("/login")}
          >
            <span className="account-icon">♙</span>
            <span className="account-name">Login</span>
          </button>
        )}

      </div>
    </nav>
  );
}

export default Navbar;
