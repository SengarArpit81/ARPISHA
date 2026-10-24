import "../styles/Wishlist.css";

function Wishlist({
  wishlist,
  setWishlist,
  cart,
  setCart,
  onProductClick,
  setCurrentPage,
}) {
  function handleRemove(productId) {
    setWishlist((previousWishlist) =>
      previousWishlist.filter((product) => product.id !== productId)
    );
  }

  function handleAddToCart(product) {
    setCart((previousCart) => {
      const existingProduct = previousCart.find(
        (item) => item.id === product.id
      );

      if (existingProduct) {
        return previousCart.map((item) =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [...previousCart, { ...product, quantity: 1 }];
    });
  }

  return (
    <main className="wishlist-page">
      <div className="wishlist-header">
        <span className="wishlist-label">YOUR FAVOURITES</span>
        <h1>My Wishlist <span>♥</span></h1>
        <p>Your favourite products, all in one place.</p>
      </div>

      {wishlist.length === 0 ? (
        <div className="wishlist-empty">
          <div className="empty-heart">♡</div>
          <h2>Your wishlist is empty</h2>
          <p>Tap the heart on a product to save it here.</p>
          <button
            type="button"
            onClick={() => setCurrentPage("home")}
          >
            Explore Products →
          </button>
        </div>
      ) : (
        <>
          <p className="wishlist-count">
            {wishlist.length} {wishlist.length === 1 ? "product" : "products"} saved
          </p>

          <div className="wishlist-grid">
            {wishlist.map((product) => (
              <article className="wishlist-card" key={product.id}>
                <div
                  className="wishlist-image"
                  onClick={() => onProductClick(product)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") onProductClick(product);
                  }}
                >
                  <img src={product.image} alt={product.name} />
                </div>

                <div className="wishlist-card-info">
                  <p className="wishlist-category">{product.category}</p>
                  <h3>{product.name}</h3>
                  <p className="wishlist-price">
                    ₹{product.price.toLocaleString("en-IN")}
                  </p>

                  <div className="wishlist-actions">
                    <button
                      type="button"
                      className="wishlist-cart-btn"
                      onClick={() => handleAddToCart(product)}
                    >
                      Add to Cart
                    </button>

                    <button
                      type="button"
                      className="wishlist-remove-btn"
                      onClick={() => handleRemove(product.id)}
                      aria-label={`Remove ${product.name} from wishlist`}
                    >
                      ♥ Remove
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </>
      )}
    </main>
  );
}

export default Wishlist;