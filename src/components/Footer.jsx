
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

        {/* Brand Section */}
        <div className="footer-brand">
          <h2>
            ARPI<span>SHA</span>
          </h2>

          <div className="footer-brand-line"></div>

          <p>
            Discover the art of fragrance.
            Elegant scents crafted to leave
            a lasting impression.
          </p>

          <div className="footer-socials">
            <a
              href="https://instagram.com"
              target="_blank"
              rel="noreferrer"
              aria-label="Instagram"
            >
              Instagram
            </a>

            <a
              href="https://facebook.com"
              target="_blank"
              rel="noreferrer"
              aria-label="Facebook"
            >
              Facebook
            </a>
          </div>
        </div>

        {/* Quick Links */}
        <div className="footer-links">
          <h3>EXPLORE</h3>

          <button onClick={handleHomeClick}>
            Home
          </button>

          <button onClick={handleProductsClick}>
            Our Collection
          </button>

          <button onClick={() => setCurrentPage("cart")}>
            My Bag
          </button>
        </div>

        {/* Customer Support */}
        <div className="footer-links">
          <h3>CLIENT CARE</h3>

          <a href="mailto:support@shopkart.example">
            Contact Us
          </a>

          <a href="mailto:support@shopkart.example?subject=Order%20Help">
            Order Assistance
          </a>

          <a href="mailto:support@shopkart.example?subject=Returns">
            Returns & Refunds
          </a>
        </div>

        {/* Collection Section */}
        <div className="footer-newsletter">
          <span className="footer-small-label">
            THE ARPISHA EXPERIENCE
          </span>

          <h3>
            Find your signature scent.
          </h3>

          <p>
            Explore fragrances that express
            your personality and make every
            moment unforgettable.
          </p>

          <button onClick={handleProductsClick}>
            EXPLORE COLLECTION
            <span>→</span>
          </button>
        </div>

      </div>

      {/* Decorative Divider */}
      <div className="footer-divider">
        <span>ARPISHA</span>
      </div>

      {/* Bottom Section */}
      <div className="footer-bottom">
        <p>
          © {new Date().getFullYear()} ARPISHA. All rights reserved.
        </p>

        <p>
          Crafted with elegance. Worn with confidence.
        </p>
      </div>
    </footer>
  );
}

export default Footer;
