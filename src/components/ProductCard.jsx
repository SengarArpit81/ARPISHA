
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
  // Add product through the MySQL-backed App handler.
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

  // Keep existing Wishlist behavior.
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

  return (
    <article className="product-card">
      <div
        className="product-image"
        onClick={() => onProductClick?.(product)}
        style={{ cursor: "pointer" }}
      >
        <img src={product.image} alt={product.name} />

        <span className="product-badge">Featured</span>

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
      </div>

      <div className="product-info">
        <p className="product-category">{product.category}</p>

        <h3
          onClick={() => onProductClick?.(product)}
          style={{ cursor: "pointer" }}
        >
          {product.name}
        </h3>

        <div className="product-bottom">
          <span className="product-price">
            ₹{Number(product.price).toLocaleString("en-IN")}
          </span>

          <button
            type="button"
            className="add-cart-button"
            onClick={handleAddToCart}
            aria-label={`Add ${product.name} to cart`}
          >
            <span>+</span> Add
            {cartItem ? ` (${cartItem.quantity})` : ""}
          </button>
        </div>
      </div>
    </article>
  );
}

export default ProductCard;
