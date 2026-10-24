
import { useState, useEffect } from "react";
import "../styles/Home.css";
import ProductCard from "../components/ProductCard";

const API_URL = "http://localhost:5000/api/products";

// Provide a fallback image because the current database
// does not contain an image column.

function getProductImage(product) {
  const name = String(product.title || product.name || "").toLowerCase();
  const category = String(product.category || "").toLowerCase();

  if (name.includes("headphone")) {
    return "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&auto=format&fit=crop&q=80";
  }

  if (name.includes("watch")) {
    return "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop&q=80";
  }

  if (name.includes("t-shirt") || name.includes("shirt")) {
    return "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=600&auto=format&fit=crop&q=80";
  }

  if (category.includes("electronic")) {
    return "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&auto=format&fit=crop&q=80";
  }

  return "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop&q=80";
}


function Home({
  cart,
  setCart,
  onAddToCart, // Add this line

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

  // Fetch products from the Express API backed by MySQL.
  async function fetchProducts() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(API_URL);

      if (!response.ok) {
        throw new Error(`Server returned error ${response.status}`);
      }

      const data = await response.json();

console.log("API response:", data);

const productsData = data.products;

if (!Array.isArray(productsData)) {
  throw new Error("Invalid products data received from API.");
}

      // Convert database fields into the format ProductCard expects.
     const formattedProducts = productsData.map((item) => ({
        ...item,
        id: Number(item.id),
        name: item.name ?? item.title ?? "Unnamed Product",
        price: Number(item.price),
        category: String(item.category || "Other")
          .replace(/\b\w/g, (letter) => letter.toUpperCase()),
        image: item.image_url || item.image || "",
      }));

      setProducts(formattedProducts);
    } catch (err) {
      console.error("Unable to fetch products:", err);
      setError(
        "Unable to load products. Please check that the backend server is running."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchProducts();
  }, []);

  // Get unique categories from the database products.
  const categories = [
    "All",
    ...new Set(products.map((product) => product.category)),
  ];

  // Search products and apply the category filter.
  const filteredProducts = products.filter((product) => {
    const matchesSearch = product.name
      .toLowerCase()
      .includes(search.trim().toLowerCase());

    const matchesCategory =
      selectedCategory === "All" ||
      product.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  // Sort the filtered products.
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

  // Reset search, category, and sorting.
  function handleClearFilters() {
    setSearch("");
    setSelectedCategory("All");
    setSortBy("default");
  }

  return (
    <main className="home-page">
      {/* Hero Section */}
      <section className="hero-section">
        <div className="hero-content">
          <span className="hero-tag">
            YOUR EVERYDAY SHOPPING DESTINATION
          </span>

          <h1>
            Find Your Next
            <span> Favorite Thing.</span>
          </h1>

          <p className="hero-description">
            Explore quality products, discover new favorites,
            and enjoy a better shopping experience with ShopKart.
          </p>

          <a href="#featured" className="primary-button">
            Explore Products <span>→</span>
          </a>

          <div className="hero-note">
            Discover products you'll love.
          </div>
        </div>

        {/* Hero Image */}
        <div className="hero-visual">
          <img
            src="/ppp.png"
            alt="ShopKart shopping collection"
            className="hero-image"
          />

          <div className="floating-card">
            <span>✦</span>
            Your next favorite is here
          </div>
        </div>
      </section>

      {/* Featured Products */}
      <section className="featured-section" id="featured">
        <span className="section-label">
          HANDPICKED FOR YOU
        </span>

        <h2>Featured Products</h2>

        <p>Discover some of our popular picks.</p>

        {/* Search, Category Filter, and Sorting */}
        <div className="product-controls">
          <input
            type="text"
            className="product-search"
            placeholder="Search products..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search products"
          />

          <select
            className="category-filter"
            value={selectedCategory}
            onChange={(event) =>
              setSelectedCategory(event.target.value)
            }
            aria-label="Filter products by category"
          >
            {categories.map((category) => (
              <option key={category} value={category}>
                {category === "All"
                  ? "All Categories"
                  : category}
              </option>
            ))}
          </select>

          <select
            className="sort-filter"
            value={sortBy}
            onChange={(event) => setSortBy(event.target.value)}
            aria-label="Sort products"
          >
            <option value="default">Default Order</option>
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

        {/* Product Grid */}
        <div className="product-grid">
          {loading ? (
            <p className="no-products">Loading products...</p>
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
              No products found. Try another search.
            </p>
          )}
        </div>
      </section>
    </main>
  );
}

export default Home;
