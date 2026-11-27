
import { useState, useEffect } from "react";
import "../styles/Home.css";
import ProductCard from "../components/ProductCard";

import { API_URL } from "../config/api";

// const API_URL = "http://localhost:5000/api/products";
// const response = await fetch(`${API_URL}/products`);

function Home({
  cart,
  setCart,
  onAddToCart,
  onProductClick,
  wishlist,
  setWishlist,
  loggedInUser,
  onLoginRequired,
}) {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [sortBy, setSortBy] = useState("default");

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function fetchProducts() {
    try {
      setLoading(true);
      setError("");

const response = await fetch(`${API_URL}/products`);
      if (!response.ok) {
        throw new Error(`Server returned error ${response.status}`);
      }

      const data = await response.json();
      const productsData = data.products;

      if (!Array.isArray(productsData)) {
        throw new Error("Invalid products data received from API.");
      }

      const formattedProducts = productsData.map((item) => ({
        ...item,
        id: Number(item.id),
        name: item.name ?? item.title ?? "Unnamed Product",
        price: Number(item.price),
        category: String(item.category || "Other").replace(
          /\b\w/g,
          (letter) => letter.toUpperCase()
        ),
        image: item.image_url || item.image || "",
      }));

      setProducts(formattedProducts);
    } catch (err) {
      console.error("Unable to fetch products:", err);
      setError("Unable to load fragrances. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchProducts();
  }, []);

  const categories = [
    "All",
    ...new Set(products.map((product) => product.category)),
  ];

  const filteredProducts = products.filter((product) => {
    const matchesSearch = product.name
      .toLowerCase()
      .includes(search.trim().toLowerCase());

    const matchesCategory =
      selectedCategory === "All" ||
      product.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  const sortedProducts = [...filteredProducts].sort((a, b) => {
    switch (sortBy) {
      case "price-low":
        return a.price - b.price;

      case "price-high":
        return b.price - a.price;

      case "name-az":
        return a.name.localeCompare(b.name);

      default:
        return a.id - b.id;
    }
  });

  function handleClearFilters() {
    setSearch("");
    setSelectedCategory("All");
    setSortBy("default");
  }

  return (
    <main className="home-page">
      {/* HERO SECTION */}
      <section className="hero-section">
        <div className="hero-overlay"></div>

        <div className="hero-content">
          <span className="hero-tag">
            ARPISHA — LUXURY FRAGRANCES
          </span>

          <h1>
            A Scent That
            <span> Defines You.</span>
          </h1>

          <p className="hero-description">
            Discover extraordinary fragrances crafted
            to express your personality, create memories
            and leave a lasting impression.
          </p>

          <a href="#featured" className="primary-button">
            DISCOVER COLLECTION <span>→</span>
          </a>

          <div className="hero-note">
            The Art of Fragrance.
          </div>
        </div>
      </section>

      {/* FEATURED COLLECTION */}
      <section className="featured-section" id="featured">
        <span className="section-label">
          THE ARPISHA COLLECTION
        </span>

        <h2>Discover Your Signature Scent</h2>

        <p>
          Explore fragrances that make every moment unforgettable.
        </p>

        {/* PRODUCT CONTROLS */}
        <div className="product-controls">
          <input
            type="text"
            className="product-search"
            placeholder="Search fragrances..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search fragrances"
          />

          <select
            className="category-filter"
            value={selectedCategory}
            onChange={(event) =>
              setSelectedCategory(event.target.value)
            }
            aria-label="Filter fragrances by category"
          >
            {categories.map((category) => (
              <option key={category} value={category}>
                {category === "All" ? "All Fragrances" : category}
              </option>
            ))}
          </select>

          <select
            className="sort-filter"
            value={sortBy}
            onChange={(event) => setSortBy(event.target.value)}
            aria-label="Sort fragrances"
          >
            <option value="default">Featured</option>
            <option value="price-low">Price: Low to High</option>
            <option value="price-high">Price: High to Low</option>
            <option value="name-az">Name: A–Z</option>
          </select>

          {(search ||
            selectedCategory !== "All" ||
            sortBy !== "default") && (
            <button
              type="button"
              className="clear-filter-button"
              onClick={handleClearFilters}
            >
              Clear
            </button>
          )}
        </div>

        {/* PRODUCT GRID */}
        <div className="product-grid">
          {loading ? (
            Array.from({ length: 6 }).map((_, index) => (
              <div
                className="product-skeleton"
                key={`skeleton-${index}`}
                aria-hidden="true"
              >
                <div className="skeleton-image skeleton-shimmer"></div>

                <div className="skeleton-content">
                  <div className="skeleton-line skeleton-category skeleton-shimmer"></div>
                  <div className="skeleton-line skeleton-title skeleton-shimmer"></div>
                  <div className="skeleton-line skeleton-price skeleton-shimmer"></div>
                  <div className="skeleton-button skeleton-shimmer"></div>
                </div>
              </div>
            ))
          ) : error ? (
            <div className="no-products" role="alert">
              <p>{error}</p>

              <button type="button" onClick={fetchProducts}>
                Try Again
              </button>
            </div>
          ) : sortedProducts.length > 0 ? (
            sortedProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                cart={cart}
                setCart={setCart}
                onProductClick={onProductClick}
                wishlist={wishlist}
                setWishlist={setWishlist}
                loggedInUser={loggedInUser}
                onLoginRequired={onLoginRequired}
                onAddToCart={onAddToCart}
              />
            ))
          ) : (
            <p className="no-products">
              No fragrances found. Try another search.
            </p>
          )}
        </div>
      </section>

      <div className="footer-wave" aria-hidden="true"></div>
    </main>
  );
}

export default Home;
