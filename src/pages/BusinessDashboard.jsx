
import { useCallback, useEffect, useState } from "react";
import { API_URL } from "../config/api";

// const API_URL = "http://localhost:5000/api";

const emptyForm = {
  title: "",
  price: "",
  category: "",
  image_url: "",
};

export default function BusinessDashboard({ onBackToStore }) {
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const request = async (path, options = {}) => {
    const response = await fetch(`${API_URL}${path}`, {
      ...options,
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.message || `Request failed (${response.status})`);
    }

    return data;
  };

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await request("/business/products");
      setProducts(data.products || []);
    } catch (err) {
      setError(err.message || "Unable to load products.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  };
  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    const price = Number(form.price);

    if (!form.title.trim() || !form.category.trim()) {
      setError("Please enter the product name and category.");
      return;
    }

    if (!Number.isFinite(price) || price <= 0) {
      setError("Please enter a valid price greater than zero.");
      return;
    }

    setSaving(true);

    try {
      const payload = {
        title: form.title.trim(),
        price,
        category: form.category.trim(),
        image_url: form.image_url.trim(),
      };

      if (editingId !== null) {
        await request(`/business/products/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        setSuccess("Product updated successfully.");
      } else {
        await request("/business/products", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setSuccess("Product added successfully.");
      }

      resetForm();
      await loadProducts();
    } catch (err) {
      setError(err.message || "Unable to save product.");
    } finally {
      setSaving(false);
    }
  };

  const startEditing = (product) => {
    setEditingId(product.id);
    setForm({
      title: product.title || "",
      price: String(product.price ?? ""),
      category: product.category || "",
      image_url: product.image_url || "",
    });

    setError("");
    setSuccess("");

    document
      .getElementById("business-product-form")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const deleteProduct = async (product) => {
    const confirmed = window.confirm(
      `Delete "${product.title}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      await request(`/business/products/${product.id}`, {
        method: "DELETE",
      });

      setProducts((current) =>
        current.filter((item) => item.id !== product.id)
      );

      if (editingId === product.id) resetForm();

      setSuccess("Product deleted successfully.");
    } catch (err) {
      setError(err.message || "Unable to delete product.");
    }
  };

  const formatPrice = (price) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(Number(price) || 0);

  return (
    <div className="bd-page">
      <style>{`
        .bd-page {
          min-height: 100vh;
          background: #f5f7fb;
          color: #172033;
          padding: 28px;
          font-family: Inter, Arial, sans-serif;
        }
        .bd-container { max-width: 1200px; margin: auto; }
        .bd-top {
          display: flex; justify-content: space-between;
          align-items: center; gap: 16px; flex-wrap: wrap;
          margin-bottom: 28px;
        }
        .bd-top h1 { margin: 0 0 8px; font-size: 30px; }
        .bd-muted { color: #697386; font-size: 14px; }
        .bd-btn {
          border: 0; border-radius: 9px; padding: 11px 16px;
          font-weight: 600; cursor: pointer; font-size: 14px;
        }
        .bd-primary { background: #3157d5; color: white; }
        .bd-secondary { background: #e9edf5; color: #26334a; }
        .bd-danger { background: #fee7e7; color: #b42318; }
        .bd-btn:disabled { opacity: .6; cursor: not-allowed; }
        .bd-stats {
          display: grid; grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 16px; margin-bottom: 24px;
        }
        .bd-card {
          background: white; border: 1px solid #e7eaf1;
          border-radius: 14px; padding: 22px;
          box-shadow: 0 3px 12px #17203308;
        }
        .bd-stat-value { font-size: 28px; font-weight: 750; margin-top: 10px; }
        .bd-layout {
          display: grid; grid-template-columns: minmax(0, 1fr) 350px;
          gap: 20px; align-items: start;
        }
        .bd-card h2 { font-size: 19px; margin: 0 0 18px; }
        .bd-table-wrap { overflow-x: auto; }
        .bd-table { width: 100%; border-collapse: collapse; min-width: 530px; }
        .bd-table th, .bd-table td {
          padding: 13px 10px; border-bottom: 1px solid #edf0f5;
          text-align: left; font-size: 13px;
        }
        .bd-table th { color: #697386; font-weight: 600; }
        .bd-product { display: flex; align-items: center; gap: 10px; }
        .bd-thumb {
          width: 46px; height: 46px; object-fit: cover;
          border-radius: 8px; background: #f1f3f8;
        }
        .bd-actions { display: flex; gap: 7px; }
        .bd-small { padding: 8px 10px; }
        .bd-form { display: grid; gap: 14px; }
        .bd-field { display: grid; gap: 7px; }
        .bd-field label { font-size: 13px; font-weight: 600; }
        .bd-field input {
          width: 100%; box-sizing: border-box; border: 1px solid #dce1eb;
          padding: 11px; border-radius: 8px; font: inherit; font-size: 14px;
          outline-color: #3157d5;
        }
        .bd-alert { padding: 12px 14px; border-radius: 9px; margin-bottom: 16px; font-size: 14px; }
        .bd-error { background: #fff0f0; color: #b42318; }
        .bd-success { background: #eaf8ef; color: #176b37; }
        .bd-empty { text-align: center; color: #697386; padding: 30px 10px; }
        @media (max-width: 900px) {
          .bd-layout { grid-template-columns: 1fr; }
        }
        @media (max-width: 600px) {
          .bd-page { padding: 16px; }
          .bd-stats { grid-template-columns: 1fr; }
          .bd-top h1 { font-size: 25px; }
        }
      `}</style>

      <div className="bd-container">
        <header className="bd-top">
          <div>
            <h1>Business Dashboard</h1>
            <div className="bd-muted">
              Manage your store and product catalogue.
            </div>
          </div>

          {onBackToStore && (
            <button className="bd-btn bd-secondary" onClick={onBackToStore}>
              Back to Store
            </button>
          )}
        </header>

        {error && (
          <div className="bd-alert bd-error" role="alert">
            {error}
          </div>
        )}

        {success && (
          <div className="bd-alert bd-success" role="status">
            {success}
          </div>
        )}

        <section className="bd-stats">
          <div className="bd-card">
            <div className="bd-muted">Total Products</div>
            <div className="bd-stat-value">{products.length}</div>
          </div>

          <div className="bd-card">
            <div className="bd-muted">Catalogue Value</div>
            <div className="bd-stat-value">
              {formatPrice(
                products.reduce(
                  (sum, product) => sum + (Number(product.price) || 0),
                  0
                )
              )}
            </div>
          </div>

          <div className="bd-card">
            <div className="bd-muted">Store Status</div>
            <div className="bd-stat-value" style={{ color: "#16834a" }}>
              Active
            </div>
          </div>
        </section>

        <div className="bd-layout">
          <section className="bd-card">
            <h2>Your Products</h2>

            {loading ? (
              <div className="bd-empty">Loading products...</div>
            ) : products.length === 0 ? (
              <div className="bd-empty">
                No products yet. Add your first product using the form.
              </div>
            ) : (
              <div className="bd-table-wrap">
                <table className="bd-table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Category</th>
                      <th>Price</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.map((product) => (
                      <tr key={product.id}>
                        <td>
                          <div className="bd-product">
                            {product.image_url && (
                              <img
                                className="bd-thumb"
                                src={product.image_url}
                                alt=""
                                onError={(event) => {
                                  event.currentTarget.style.visibility = "hidden";
                                }}
                              />
                            )}
                            <div>
                              <div style={{ fontWeight: 600 }}>
                                {product.title}
                              </div>
                              <div className="bd-muted">ID: {product.id}</div>
                            </div>
                          </div>
                        </td>
                        <td>{product.category}</td>
                        <td>{formatPrice(product.price)}</td>
                        <td>
                          <div className="bd-actions">
                            <button
                              className="bd-btn bd-secondary bd-small"
                              onClick={() => startEditing(product)}
                            >
                              Edit
                            </button>
                            <button
                              className="bd-btn bd-danger bd-small"
                              onClick={() => deleteProduct(product)}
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
            )}

            <button
              className="bd-btn bd-secondary"
              style={{ marginTop: 18 }}
              onClick={loadProducts}
              disabled={loading}
            >
              Refresh Products
            </button>
          </section>

          <section className="bd-card" id="business-product-form">
            <h2>{editingId !== null ? "Edit Product" : "Add Product"}</h2>

            <form className="bd-form" onSubmit={handleSubmit}>
              <div className="bd-field">
                <label htmlFor="bd-title">Product Name *</label>
                <input
                  id="bd-title"
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  placeholder="e.g. Wireless Headphones"
                  maxLength={200}
                  required
                />
              </div>

              <div className="bd-field">
                <label htmlFor="bd-price">Price (₹) *</label>
                <input
                  id="bd-price"
                  name="price"
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={form.price}
                  onChange={handleChange}
                  placeholder="2499"
                  required
                />
              </div>

              <div className="bd-field">
                <label htmlFor="bd-category">Category *</label>
                <input
                  id="bd-category"
                  name="category"
                  value={form.category}
                  onChange={handleChange}
                  placeholder="Electronics"
                  maxLength={100}
                  required
                />
              </div>

              <div className="bd-field">
                <label htmlFor="bd-image">Image URL</label>
                <input
                  id="bd-image"
                  name="image_url"
                  type="url"
                  value={form.image_url}
                  onChange={handleChange}
                  placeholder="https://example.com/product.jpg"
                />
              </div>

              <button className="bd-btn bd-primary" type="submit" disabled={saving}>
                {saving
                  ? "Saving..."
                  : editingId !== null
                    ? "Update Product"
                    : "Add Product"}
              </button>

              {editingId !== null && (
                <button
                  className="bd-btn bd-secondary"
                  type="button"
                  onClick={resetForm}
                >
                  Cancel Editing
                </button>
              )}
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
