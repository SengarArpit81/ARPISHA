
import "../styles/ProductCard.css";

function ProductCard({
  product,
  cart = [],
  onAddToCart,
  onProductClick,
  wishlist = [],
  setWishlist,
  loggedInUser,
  onLoginRequired,
}) {
  async function handleAddToCart() {
    if (!loggedInUser) {
      onLoginRequired?.();
      return;
    }

    if (!onAddToCart) {
      console.error("onAddToCart callback is missing.");
      alert("Cart service is not connected yet.");
      return;
    }

    await onAddToCart(product, 1);
  }

  function handleWishlistToggle() {
    if (!loggedInUser) {
      onLoginRequired?.();
      return;
    }

    if (!setWishlist) return;

    setWishlist((previousWishlist) => {
      const alreadyExists = previousWishlist.some(
        (item) => Number(item.id) === Number(product.id)
      );

      if (alreadyExists) {
        return previousWishlist.filter(
          (item) => Number(item.id) !== Number(product.id)
        );
      }

      return [...previousWishlist, product];
    });
  }

  const cartItem = cart.find(
    (item) => Number(item.id) === Number(product.id)
  );

  const isWishlisted = wishlist.some(
    (item) => Number(item.id) === Number(product.id)
  );

  function handleProductClick() {
    onProductClick?.(product);
  }

  return (
    <article className="product-card">

      {/* Product Image */}
      <div
        className="product-image"
        onClick={handleProductClick}
        role="button"
        tabIndex={0}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            handleProductClick();
          }
        }}
        aria-label={`View ${product.name} details`}
      >
        <img
          src={product.image}
          alt={product.name}
          loading="lazy"
        />

        <span className="product-badge">
          THE ARPISHA EDIT
        </span>

        {/* Wishlist */}
        <button
          type="button"
          className={`wishlist-button ${
            isWishlisted ? "wishlisted" : ""
          }`}
          onClick={(event) => {
            event.stopPropagation();
            handleWishlistToggle();
          }}
          aria-label={
            isWishlisted
              ? `Remove ${product.name} from wishlist`
              : `Add ${product.name} to wishlist`
          }
          aria-pressed={isWishlisted}
          title={
            isWishlisted
              ? "Remove from Wishlist"
              : "Add to Wishlist"
          }
        >
          {isWishlisted ? "♥" : "♡"}
        </button>

        {/* Quick View */}
        <button
          type="button"
          className="quick-view-button"
          onClick={(event) => {
            event.stopPropagation();
            handleProductClick();
          }}
        >
          QUICK VIEW <span>↗</span>
        </button>
      </div>

      {/* Product Information */}
      <div className="product-info">

        <p className="product-category">
          {product.category} FRAGRANCE
        </p>

        <h3
          onClick={handleProductClick}
          role="button"
          tabIndex={0}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              handleProductClick();
            }
          }}
        >
          {product.name}
        </h3>

        <div className="product-bottom">

          <div className="product-price">
            <span className="price-label">PRICE</span>
            <span className="price-value">
              ₹{Number(product.price).toLocaleString("en-IN")}
            </span>
          </div>

          <button
            type="button"
            className="add-cart-button"
            onClick={handleAddToCart}
            aria-label={`Add ${product.name} to cart`}
          >
            <span className="cart-button-text">
              {cartItem ? "ADD MORE" : "ADD TO BAG"}
            </span>
            <span className="cart-button-icon">+</span>
            {cartItem && (
              <span className="cart-quantity">
                {cartItem.quantity}
              </span>
            )}
          </button>

        </div>
      </div>

    </article>
  );
}

export default ProductCard;
