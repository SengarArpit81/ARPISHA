
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "../styles/ProductManagement.css";
import { API_URL } from "../config/api";

const EMPTY_FORM = {
  title: "",
  price: "",
  category: "",
  image_url: "",
};

function formatPrice(price) {
  return `₹${Number(price || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;
}

function ProductManagement() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [deleteProduct, setDeleteProduct] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_URL}/admin/products`, {
        credentials: "include",
      });

      const data = await response.json();

      if (!response.ok || !Array.isArray(data.products)) {
        throw new Error(data.message || "Unable to load products.");
      }

      setProducts(data.products);
    } catch (err) {
      setError(
        err.message ||
          "Products load nahi hue. Backend aur login check karo."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const filteredProducts = products.filter((product) => {
    const searchText = search.trim().toLowerCase();

    return (
      String(product.title || "").toLowerCase().includes(searchText) ||
      String(product.category || "").toLowerCase().includes(searchText) ||
      String(product.id || "").includes(searchText)
    );
  });

  function openAddModal() {
    setEditingProduct(null);
    setForm(EMPTY_FORM);
    setError("");
    setNotice("");
    setModalOpen(true);
  }

  function openEditModal(product) {
    setEditingProduct(product);
    setForm({
      title: product.title || "",
      price: String(product.price ?? ""),
      category: product.category || "",
      image_url: product.image_url || "",
    });
    setError("");
    setNotice("");
    setModalOpen(true);
  }

  function closeModal() {
    if (saving) return;

    setModalOpen(false);
    setEditingProduct(null);
    setForm(EMPTY_FORM);
  }

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setNotice("");

    const title = form.title.trim();
    const category = form.category.trim();
    const price = Number(form.price);
    const imageUrl = form.image_url.trim();

    if (!title || !category || form.price.trim() === "") {
      setError("Product name, price aur category required hain.");
      return;
    }

    if (!Number.isFinite(price) || price < 0) {
      setError("Valid, non-negative price enter karo.");
      return;
    }

    if (imageUrl) {
      try {
        const parsedUrl = new URL(imageUrl);

        if (!["http:", "https:"].includes(parsedUrl.protocol)) {
          throw new Error("Invalid URL");
        }
      } catch {
        setError("Image URL valid HTTP/HTTPS URL honi chahiye.");
        return;
      }
    }

    const payload = {
      title,
      price,
      category,
      image_url: imageUrl || null,
    };

    setSaving(true);

    try {
      const response = await fetch(
        editingProduct
          ? `${API_URL}/admin/products/${editingProduct.id}`
          : `${API_URL}/admin/products`,
        {
          method: editingProduct ? "PUT" : "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        }
      );

      const data = await response.json();

      if (!response.ok || data.success === false) {
        throw new Error(data.message || "Unable to save product.");
      }

      setModalOpen(false);
      setEditingProduct(null);
      setForm(EMPTY_FORM);
      setNotice(
        editingProduct
          ? "Product updated successfully."
          : "Product added successfully."
      );

      await fetchProducts();
    } catch (err) {
      setError(err.message || "Product save nahi hua.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteProduct) return;

    setDeleting(true);
    setError("");
    setNotice("");

    try {
      const response = await fetch(
        `${API_URL}/admin/products/${deleteProduct.id}`,
        {
          method: "DELETE",
          credentials: "include",
        }
      );

      const data = await response.json();

      if (!response.ok || data.success === false) {
        throw new Error(data.message || "Unable to delete product.");
      }

      setProducts((previous) =>
        previous.filter(
          (product) => Number(product.id) !== Number(deleteProduct.id)
        )
      );

      setNotice(`"${deleteProduct.title}" deleted successfully.`);
      setDeleteProduct(null);
    } catch (err) {
      setError(err.message || "Product delete nahi hua.");
      setDeleteProduct(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <main className="pm-page">
      <header className="pm-header">
        <div className="pm-brand">
          <div className="pm-brand-icon">S</div>
          <div>
            <span className="pm-eyebrow">SHOPKART ADMIN</span>
            <h1>Product Management</h1>
            <p>Manage your store inventory in one place.</p>
          </div>
        </div>

        <div className="pm-header-actions">
          <Link to="/admin" className="pm-secondary-button">
            ← Dashboard
          </Link>
          <Link to="/" className="pm-secondary-button">
            View Store ↗
          </Link>
        </div>
      </header>

      {notice && (
        <div className="pm-alert pm-alert-success" role="status">
          <span>✓</span>
          {notice}
          <button
            type="button"
            onClick={() => setNotice("")}
            aria-label="Dismiss message"
          >
            ×
          </button>
        </div>
      )}

      {error && !modalOpen && (
        <div className="pm-alert pm-alert-error" role="alert">
          <span>!</span>
          {error}
          <button
            type="button"
            onClick={() => setError("")}
            aria-label="Dismiss error"
          >
            ×
          </button>
        </div>
      )}

      <section className="pm-stats">
        <article className="pm-stat-card">
          <div className="pm-stat-icon pm-icon-blue">▦</div>
          <div>
            <span>Total Products</span>
            <strong>{products.length}</strong>
            <small>Products in your catalog</small>
          </div>
        </article>

        <article className="pm-stat-card">
          <div className="pm-stat-icon pm-icon-purple">⌕</div>
          <div>
            <span>Categories</span>
            <strong>
              {new Set(
                products.map((product) =>
                  String(product.category || "").trim().toLowerCase()
                ).filter(Boolean)
              ).size}
            </strong>
            <small>Unique product categories</small>
          </div>
        </article>

        <article className="pm-stat-card">
          <div className="pm-stat-icon pm-icon-green">₹</div>
          <div>
            <span>Average Price</span>
            <strong>
              {formatPrice(
                products.length
                  ? products.reduce(
                      (total, product) => total + Number(product.price || 0),
                      0
                    ) / products.length
                  : 0
              )}
            </strong>
            <small>Across all products</small>
          </div>
        </article>
      </section>

      <section className="pm-catalog">
        <div className="pm-catalog-heading">
          <div>
            <span className="pm-eyebrow">YOUR INVENTORY</span>
            <h2>All Products</h2>
            <p>View, search and update your product catalog.</p>
          </div>

          <button
            type="button"
            className="pm-primary-button"
            onClick={openAddModal}
          >
            <span>＋</span> Add Product
          </button>
        </div>

        <div className="pm-toolbar">
          <label className="pm-search">
            <span aria-hidden="true">⌕</span>
            <input
              type="search"
              placeholder="Search by product, category or ID..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search products"
            />
          </label>

          <button
            type="button"
            className="pm-refresh-button"
            onClick={fetchProducts}
            disabled={loading}
          >
            ↻ Refresh
          </button>
        </div>

        {loading ? (
          <div className="pm-state">
            <span className="pm-spinner" />
            <strong>Loading products...</strong>
            <p>Fetching your catalog.</p>
          </div>
        ) : error && products.length === 0 ? (
          <div className="pm-state">
            <div className="pm-state-icon">!</div>
            <strong>Couldn't load products</strong>
            <p>{error}</p>
            <button
              type="button"
              className="pm-primary-button"
              onClick={fetchProducts}
            >
              Try Again
            </button>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="pm-state">
            <div className="pm-state-icon">▦</div>
            <strong>
              {search ? "No matching products" : "No products yet"}
            </strong>
            <p>
              {search
                ? "Try another product name, category or ID."
                : "Add your first product to get started."}
            </p>
            {!search && (
              <button
                type="button"
                className="pm-primary-button"
                onClick={openAddModal}
              >
                ＋ Add First Product
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="pm-table-summary">
              Showing <strong>{filteredProducts.length}</strong> of{" "}
              <strong>{products.length}</strong> products
            </div>

            <div className="pm-table-wrap">
              <table className="pm-table">
                <thead>
                  <tr>
                    <th>PRODUCT</th>
                    <th>PRODUCT ID</th>
                    <th>CATEGORY</th>
                    <th>PRICE</th>
                    <th className="pm-actions-heading">ACTIONS</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredProducts.map((product) => (
                    <tr key={product.id}>
                      <td>
                        <div className="pm-product-cell">
                          <div className="pm-product-image">
                            {product.image_url ? (
                              <img
                                src={product.image_url}
                                alt={product.title}
                                loading="lazy"
                                onError={(event) => {
                                  event.currentTarget.style.display = "none";
                                }}
                              />
                            ) : null}
                            {!product.image_url && (
                              <span aria-hidden="true">▧</span>
                            )}
                          </div>

                          <div className="pm-product-title">
                            <strong>{product.title}</strong>
                            <span>
                              {product.image_url
                                ? "Image added"
                                : "No image URL"}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td>
                        <span className="pm-id">#{product.id}</span>
                      </td>

                      <td>
                        <span className="pm-category">
                          {product.category}
                        </span>
                      </td>

                      <td>
                        <strong className="pm-price">
                          {formatPrice(product.price)}
                        </strong>
                      </td>

                      <td>
                        <div className="pm-row-actions">
                          <button
                            type="button"
                            className="pm-edit-button"
                            onClick={() => openEditModal(product)}
                          >
                            ✎ Edit
                          </button>

                          <button
                            type="button"
                            className="pm-delete-button"
                            onClick={() => setDeleteProduct(product)}
                            aria-label={`Delete ${product.title}`}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      {modalOpen && (
        <div
          className="pm-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
        >
          <section
            className="pm-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="pm-modal-title"
          >
            <div className="pm-modal-heading">
              <div>
                <span className="pm-eyebrow">
                  {editingProduct ? "UPDATE CATALOG" : "NEW INVENTORY"}
                </span>
                <h2 id="pm-modal-title">
                  {editingProduct ? "Edit Product" : "Add New Product"}
                </h2>
                <p>
                  {editingProduct
                    ? "Update the details below."
                    : "Enter the details for your new product."}
                </p>
              </div>

              <button
                type="button"
                className="pm-close-button"
                onClick={closeModal}
                disabled={saving}
                aria-label="Close form"
              >
                ×
              </button>
            </div>

            {error && (
              <div className="pm-alert pm-alert-error" role="alert">
                {error}
              </div>
            )}

            <form className="pm-form" onSubmit={handleSubmit}>
              <label className="pm-field">
                <span>Product Name <b>*</b></span>
                <input
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  placeholder="e.g. Wireless Headphones"
                  maxLength={255}
                  required
                />
              </label>

              <div className="pm-form-row">
                <label className="pm-field">
                  <span>Price (₹) <b>*</b></span>
                  <input
                    type="number"
                    name="price"
                    value={form.price}
                    onChange={handleChange}
                    placeholder="2499"
                    min="0"
                    step="0.01"
                    required
                  />
                </label>

                <label className="pm-field">
                  <span>Category <b>*</b></span>
                  <input
                    name="category"
                    value={form.category}
                    onChange={handleChange}
                    placeholder="Electronics"
                    maxLength={100}
                    required
                  />
                </label>
              </div>

              <label className="pm-field">
                <span>Image URL</span>
                <input
                  type="url"
                  name="image_url"
                  value={form.image_url}
                  onChange={handleChange}
                  placeholder="https://example.com/product.jpg"
                  maxLength={500}
                />
                <small>
                  Paste a direct HTTP/HTTPS image link. This field is optional.
                </small>
              </label>

              {form.image_url.trim() && (
                <div className="pm-preview">
                  <span>IMAGE PREVIEW</span>
                  <img
                    src={form.image_url}
                    alt="Product preview"
                    onError={(event) => {
                      event.currentTarget.style.display = "none";
                    }}
                    onLoad={(event) => {
                      event.currentTarget.style.display = "block";
                    }}
                  />
                </div>
              )}

              <div className="pm-form-actions">
                <button
                  type="button"
                  className="pm-cancel-button"
                  onClick={closeModal}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="pm-primary-button"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingProduct
                      ? "Save Changes"
                      : "Add Product"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {deleteProduct && (
        <div
          className="pm-modal-overlay"
          onMouseDown={(event) => {
            if (
              event.target === event.currentTarget &&
              !deleting
            ) {
              setDeleteProduct(null);
            }
          }}
        >
          <section
            className="pm-confirm-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="pm-delete-title"
          >
            <div className="pm-delete-icon">!</div>
            <h2 id="pm-delete-title">Delete this product?</h2>
            <p>
              You're about to delete <strong>{deleteProduct.title}</strong>.
              This action cannot be undone.
            </p>

            <div className="pm-form-actions">
              <button
                type="button"
                className="pm-cancel-button"
                onClick={() => setDeleteProduct(null)}
                disabled={deleting}
              >
                Keep Product
              </button>

              <button
                type="button"
                className="pm-confirm-delete-button"
                onClick={handleDelete}
                disabled={deleting}
              >
                {deleting ? "Deleting..." : "Yes, Delete"}
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}

export default ProductManagement;
