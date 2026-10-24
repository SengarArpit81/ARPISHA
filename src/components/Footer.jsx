
function Footer({ onProductsClick, setCurrentPage }) {
  const handleHomeClick = () => {
    setCurrentPage("home");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleProductsClick = () => {
    onProductsClick();
  };

  return (
    <footer className="shopkart-footer">
      <div className="footer-container">
        <div className="footer-brand">
          <h2>
            Shop<span>Kart</span>
          </h2>
          <p>
            Find your next favorite thing.
            Quality products for your everyday life.
          </p>

          <div className="footer-socials">
            <a href="https://instagram.com" target="_blank" rel="noreferrer">
              Instagram
            </a>
            <a href="https://facebook.com" target="_blank" rel="noreferrer">
              Facebook
            </a>
          </div>
        </div>

        <div className="footer-links">
          <h3>Quick Links</h3>
          <button onClick={handleHomeClick}>Home</button>
          <button onClick={handleProductsClick}>Products</button>
          <button onClick={() => setCurrentPage("cart")}>My Cart</button>
        </div>

        <div className="footer-links">
          <h3>Customer Support</h3>
          <a href="mailto:support@shopkart.example">Contact Us</a>
          <a href="mailto:support@shopkart.example?subject=Order%20Help">
            Order Help
          </a>
          <a href="mailto:support@shopkart.example?subject=Returns">
            Returns & Refunds
          </a>
        </div>

        <div className="footer-newsletter">
          <h3>Shopping made simple.</h3>
          <p>Discover something you will love, every day.</p>
          <button onClick={handleProductsClick}>
            Explore Products →
          </button>
        </div>
      </div>

      <div className="footer-bottom">
        <p>© {new Date().getFullYear()} ShopKart. All rights reserved.</p>
        <p>Made with care for your everyday shopping.</p>
      </div>
    </footer>
  );
}

export default Footer;
