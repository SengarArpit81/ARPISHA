
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "../styles/AdminDashboard.css";
import { API_URL } from "../config/api";

// const API_URL = "http://localhost:5000/api";
const PAGE_SIZE = 10;

const STATUSES = [
  "Placed",
  "Processing",
  "Shipped",
  "Delivered",
  "Cancelled",
];

function AdminDashboard() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState(null);
  const [notice, setNotice] = useState("");

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [sortBy, setSortBy] = useState("newest");
  const [currentPage, setCurrentPage] = useState(1);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_URL}/admin/orders`, {
        credentials: "include",
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to fetch orders.");
      }

      setOrders(data.orders || []);
    } catch (err) {
      setError(err.message || "Unable to fetch orders.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  async function handleStatusChange(orderId, status) {
    setUpdatingId(orderId);
    setNotice("");
    setError("");

    try {
      const response = await fetch(
        `${API_URL}/admin/orders/${orderId}/status`,
        {
          method: "PATCH",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ status }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Status update failed.");
      }

      setOrders((currentOrders) =>
        currentOrders.map((order) =>
          order.id === orderId
            ? { ...order, status: data.order.status }
            : order
        )
      );


      setNotice(`Order #${orderId} updated to ${status}.`);
    } catch (err) {
      console.error("Status update error:", err);
      setError(err.message || "Status update failed.");
    } finally {
      setUpdatingId(null);
    }
  }

  // Dashboard statistics always use all orders.
  const totalRevenue = orders
    .filter((order) => order.status !== "Cancelled")
    .reduce(
      (sum, order) => sum + Number(order.totalAmount || 0),
      0
    );

  const activeOrders = orders.filter(
    (order) =>
      !["Delivered", "Cancelled"].includes(order.status)
  ).length;

  const deliveredOrders = orders.filter(
    (order) => order.status === "Delivered"
  ).length;

  // Search and status filter.
  const filteredOrders = orders.filter((order) => {
    const search = searchTerm.trim().toLowerCase();

    const orderId = String(order.id ?? "").toLowerCase();

    const customerName = String(
      order.customerName || order.userName || ""
    ).toLowerCase();

    const customerEmail = String(
      order.userEmail || ""
    ).toLowerCase();

    const matchesSearch =
      orderId.includes(search) ||
      customerName.includes(search) ||
      customerEmail.includes(search);

    const matchesStatus =
      statusFilter === "All" ||
      order.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  // Sort filtered orders without mutating the original orders array.
  const sortedOrders = [...filteredOrders].sort((a, b) => {
    if (sortBy === "oldest" || sortBy === "newest") {
      const dateA = new Date(a.createdAt || 0).getTime() || 0;
      const dateB = new Date(b.createdAt || 0).getTime() || 0;

      return sortBy === "newest"
        ? dateB - dateA
        : dateA - dateB;
    }

    const amountA = Number(a.totalAmount || 0);
    const amountB = Number(b.totalAmount || 0);

    return sortBy === "highest"
      ? amountB - amountA
      : amountA - amountB;
  });

  // Pagination.
  const totalPages = Math.max(
    1,
    Math.ceil(sortedOrders.length / PAGE_SIZE)
  );

  const safePage = Math.min(currentPage, totalPages);

  const startIndex = (safePage - 1) * PAGE_SIZE;

  const paginatedOrders = sortedOrders.slice(
    startIndex,
    startIndex + PAGE_SIZE
  );

  const firstOrderNumber =
    sortedOrders.length === 0 ? 0 : startIndex + 1;

  const lastOrderNumber = Math.min(
    startIndex + PAGE_SIZE,
    sortedOrders.length
  );

  function resetFilters() {
    setSearchTerm("");
    setStatusFilter("All");
    setSortBy("newest");
    setCurrentPage(1);
  }

  function handleSearchChange(value) {
    setSearchTerm(value);
    setCurrentPage(1);
  }

  function handleStatusFilterChange(value) {
    setStatusFilter(value);
    setCurrentPage(1);
  }

  function handleSortChange(value) {
    setSortBy(value);
    setCurrentPage(1);
  }

  if (loading) {
    return (
      <main className="admin-page">
        <p>Loading admin dashboard...</p>
      </main>
    );
  }

  return (
    <main className="admin-page">
      {/* Header */}
      <header className="admin-header">
        <div>
          <p className="admin-eyebrow">
            SHOPKART CONTROL CENTER
          </p>
          <h1>Admin Dashboard</h1>
          <p>Manage customer orders and track deliveries.</p>
        </div>

        <div className="admin-header-actions">
          <Link
            to="/admin/customers"
            className="admin-home-link"
          >
            Manage Customers
          </Link>

          <Link
            to="/admin/products"
            className="admin-home-link"
          >
            Manage Products
          </Link>

          <Link to="/" className="admin-home-link">
            Back to Store
          </Link>
        </div>
      </header>

      {/* Notifications */}
      {error && (
        <div className="admin-message admin-error" role="alert">
          {error}
        </div>
      )}

      {notice && (
        <div className="admin-message admin-success" role="status">
          {notice}
        </div>
      )}

      {/* Stats */}
      <section className="admin-stats">
        <article className="admin-stat-card">
          <span>Total Orders</span>
          <strong>{orders.length}</strong>
        </article>

        <article className="admin-stat-card">
          <span>Active Orders</span>
          <strong>{activeOrders}</strong>
        </article>

        <article className="admin-stat-card">
          <span>Delivered</span>
          <strong>{deliveredOrders}</strong>
        </article>

        <article className="admin-stat-card">
          <span>Order Value (excluding cancelled)</span>
          <strong>
            ₹{totalRevenue.toLocaleString("en-IN")}
          </strong>
        </article>
      </section>

      {/* Orders */}
      <section className="admin-orders-section">
        <div className="admin-section-heading">
          <div>
            <h2>Customer Orders</h2>
            <p>Search, sort and manage customer orders.</p>
          </div>

          <button
            type="button"
            className="admin-refresh-button"
            onClick={fetchOrders}
          >
            Refresh Orders
          </button>
        </div>

        {/* Search */}
        <div className="admin-order-filters">
          <div className="admin-search-box">
            <span aria-hidden="true">⌕</span>

            <input
              type="search"
              value={searchTerm}
              onChange={(event) =>
                handleSearchChange(event.target.value)
              }
              placeholder="Search order ID, customer or email..."
              aria-label="Search customer orders"
            />
          </div>

          {/* Status filter */}
          <select
            className="admin-status-filter"
            value={statusFilter}
            onChange={(event) =>
              handleStatusFilterChange(event.target.value)
            }
            aria-label="Filter orders by status"
          >
            <option value="All">All Statuses</option>

            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>

          {/* Sorting */}
          <select
            className="admin-sort-filter"
            value={sortBy}
            onChange={(event) =>
              handleSortChange(event.target.value)
            }
            aria-label="Sort orders"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="highest">Highest Amount</option>
            <option value="lowest">Lowest Amount</option>
          </select>

          <button
            type="button"
            className="admin-reset-button"
            onClick={resetFilters}
          >
            Reset
          </button>
        </div>

        <p className="admin-filter-count" aria-live="polite">
          Showing {firstOrderNumber}–{lastOrderNumber} of{" "}
          {sortedOrders.length} matching orders
          {" · "}
          {orders.length} total
        </p>

        {/* Empty states */}
        {orders.length === 0 ? (
          <div className="admin-empty">
            <h3>No orders found</h3>
            <p>Customer orders will appear here.</p>
          </div>
        ) : sortedOrders.length === 0 ? (
          <div className="admin-empty">
            <h3>No matching orders</h3>
            <p>Try another search or reset the filters.</p>

            <button
              type="button"
              className="admin-reset-button"
              onClick={resetFilters}
            >
              Clear Filters
            </button>
          </div>
        ) : (
          <>
            <div className="admin-table-wrapper">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Customer</th>
                    <th>Delivery Address</th>
                    <th>Items</th>
                    <th>Total</th>
                    <th>Payment</th>
                    <th>Status</th>
                    <th>Update Status</th>
                  </tr>
                </thead>

                <tbody>
                  {paginatedOrders.map((order) => (
                    <tr key={order.id}>
                      <td>
                        <strong>#{order.id}</strong>
                        <small>
                          {order.createdAt
                            ? new Date(
                                order.createdAt
                              ).toLocaleDateString("en-IN")
                            : "—"}
                        </small>
                      </td>

                      <td>
                        <strong>
                          {order.customerName ||
                            order.userName ||
                            "Customer"}
                        </strong>
                        <small>{order.userEmail || ""}</small>
                        <small>{order.customerPhone || ""}</small>
                      </td>

                      <td>
                        {[
                          order.deliveryAddress,
                          order.deliveryCity,
                          order.deliveryState,
                          order.deliveryPincode,
                        ]
                          .filter(Boolean)
                          .join(", ") || "—"}
                      </td>

                      <td>
                        {order.items?.map((item, index) => (
                          <div
                            key={`${item.productId}-${index}`}
                            className="admin-item"
                          >
                            {item.title} × {item.quantity}
                          </div>
                        ))}
                      </td>

                      <td className="admin-amount">
                        ₹
                        {Number(
                          order.totalAmount || 0
                        ).toLocaleString("en-IN")}
                      </td>

                      <td>{order.paymentMethod || "—"}</td>

                      <td>
                        <span
                          className={`admin-status admin-status-${String(
                            order.status || ""
                          ).toLowerCase()}`}
                        >
                          {order.status || "—"}
                        </span>
                      </td>

                      <td>
                        <select
                          aria-label={`Update status for order ${order.id}`}
                          value={order.status}
                          disabled={updatingId === order.id}
                          onChange={(event) =>
                            handleStatusChange(
                              order.id,
                              event.target.value
                            )
                          }
                        >
                          {STATUSES.map((status) => (
                            <option key={status} value={status}>
                              {status}
                            </option>
                          ))}
                        </select>

                        {updatingId === order.id && (
                          <small>Updating...</small>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="admin-pagination">
              <span className="admin-pagination-info">
                Page {safePage} of {totalPages}
              </span>

              <div className="admin-pagination-actions">
                <button
                  type="button"
                  className="admin-page-button"
                  disabled={safePage <= 1}
                  onClick={() =>
                    setCurrentPage((page) => Math.max(1, page - 1))
                  }
                >
                  ← Previous
                </button>

                <button
                  type="button"
                  className="admin-page-button"
                  disabled={safePage >= totalPages}
                  onClick={() =>
                    setCurrentPage((page) =>
                      Math.min(totalPages, page + 1)
                    )
                  }
                >
                  Next →
                </button>
              </div>
            </div>
          </>
        )}
      </section>
    </main>
  );
}

export default AdminDashboard;
