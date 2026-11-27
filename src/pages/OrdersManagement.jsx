
import { useCallback, useEffect, useMemo, useState } from "react";
import "../styles/OrdersManagement.css";
import { API_URL } from "../config/api";

const ORDER_STATUSES = [
  "Placed",
  "Pending",
  "Processing",
  "Shipped",
  "Delivered",
  "Cancelled",
];

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleString("en-IN");
}

function formatCurrency(value) {
  return `₹${Number(value || 0).toLocaleString("en-IN")}`;
}

function getCustomerName(order) {
  return (
    order.customerName ||
    order.customer_name ||
    order.name ||
    "Customer"
  );
}

function getOrderTotal(order) {
  return Number(order.totalAmount ?? order.total_amount ?? order.total ?? 0);
}

export default function OrdersManagement() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [updatingId, setUpdatingId] = useState(null);
  const [notice, setNotice] = useState("");

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_URL}/admin/orders`, {
        method: "GET",
        credentials: "include",
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load orders.");
      }

      setOrders(Array.isArray(data.orders) ? data.orders : []);
    } catch (err) {
      setError(
        err.message ||
          "Orders load nahi hue. Login aur backend check karo."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLowerCase();

    return orders.filter((order) => {
      const id = String(order.id ?? order.orderId ?? "");
      const customer = getCustomerName(order).toLowerCase();
      const email = String(
        order.customerEmail ?? order.email ?? ""
      ).toLowerCase();
      const status = String(order.status || "Placed");

      const matchesSearch =
        !query ||
        id.toLowerCase().includes(query) ||
        customer.includes(query) ||
        email.includes(query);

      const matchesStatus =
        statusFilter === "All" || status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [orders, search, statusFilter]);

  const stats = useMemo(
    () => ({
      total: orders.length,
      pending: orders.filter((order) =>
        ["Placed", "Pending"].includes(order.status || "Placed")
      ).length,
      processing: orders.filter(
        (order) => order.status === "Processing"
      ).length,
      delivered: orders.filter(
        (order) => order.status === "Delivered"
      ).length,
    }),
    [orders]
  );

  async function handleStatusChange(order, status) {
    const orderId = order.id ?? order.orderId;

    if (!orderId || status === order.status) return;

    setUpdatingId(orderId);
    setError("");
    setNotice("");

    try {
      const response = await fetch(
        `${API_URL}/admin/orders/${encodeURIComponent(orderId)}/status`,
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

      setOrders((previous) =>
        previous.map((item) =>
          String(item.id ?? item.orderId) === String(orderId)
            ? { ...item, ...data.order, status }
            : item
        )
      );

      setNotice(`Order #${orderId} updated to ${status}.`);
    } catch (err) {
      setError(err.message || "Unable to update order status.");
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <main className="om-page">
      <section className="om-header">
        <div>
          <span className="om-eyebrow">SHOPKART ADMINISTRATION</span>
          <h1>Orders Management</h1>
          <p>View customer orders and manage their delivery status.</p>
        </div>

        <button
          className="om-refresh-button"
          type="button"
          onClick={fetchOrders}
          disabled={loading}
        >
          {loading ? "Loading..." : "↻ Refresh Orders"}
        </button>
      </section>

      <section className="om-stats">
        <article className="om-stat-card">
          <span>Total Orders</span>
          <strong>{stats.total}</strong>
          <small>All customer orders</small>
        </article>

        <article className="om-stat-card">
          <span>Pending</span>
          <strong>{stats.pending}</strong>
          <small>Awaiting progress</small>
        </article>

        <article className="om-stat-card">
          <span>Processing</span>
          <strong>{stats.processing}</strong>
          <small>Being prepared</small>
        </article>

        <article className="om-stat-card">
          <span>Delivered</span>
          <strong>{stats.delivered}</strong>
          <small>Successfully delivered</small>
        </article>
      </section>

      <section className="om-panel">
        <div className="om-panel-heading">
          <div>
            <h2>All Orders</h2>
            <p>Search, review and update order status.</p>
          </div>

          <span className="om-result-count">
            {filteredOrders.length} orders
          </span>
        </div>

        <div className="om-toolbar">
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search order ID, customer or email..."
            aria-label="Search orders"
          />

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Filter orders by status"
          >
            <option value="All">All statuses</option>
            {ORDER_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>

        {notice && <div className="om-notice">{notice}</div>}

        {error && (
          <div className="om-error">
            {error}
            <button type="button" onClick={fetchOrders}>
              Try again
            </button>
          </div>
        )}

        {loading ? (
          <div className="om-state">Loading orders...</div>
        ) : filteredOrders.length === 0 ? (
          <div className="om-state">
            <span className="om-empty-icon">▤</span>
            <h3>No orders found</h3>
            <p>
              {orders.length === 0
                ? "Orders placed by customers will appear here."
                : "Try changing your search or status filter."}
            </p>
          </div>
        ) : (
          <div className="om-table-wrapper">
            <table className="om-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Date</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Update Status</th>
                </tr>
              </thead>

              <tbody>
                {filteredOrders.map((order, index) => {
                  const orderId = order.id ?? order.orderId;
                  const status = order.status || "Placed";
                  const statusClass = status
                    .toLowerCase()
                    .replace(/\s+/g, "-");

                  return (
                    <tr key={orderId ?? index}>
                      <td>
                        <strong>#{orderId ?? "—"}</strong>
                      </td>

                      <td>
                        <div className="om-customer">
                          <span className="om-avatar">
                            {getCustomerName(order)
                              .charAt(0)
                              .toUpperCase()}
                          </span>

                          <div>
                            <strong>{getCustomerName(order)}</strong>
                            <small>
                              {order.userEmail ||
                                order.customerEmail ||
                                order.email ||
                                "Email unavailable"}
                            </small>
                          </div>
                        </div>
                      </td>

                      <td>
                        {formatDate(
                          order.createdAt ??
                            order.created_at ??
                            order.orderDate
                        )}
                      </td>

                      <td className="om-amount">
                        {formatCurrency(getOrderTotal(order))}
                      </td>

                      <td>
                        <span
                          className={`om-status om-status-${statusClass}`}
                        >
                          {status}
                        </span>
                      </td>

                      <td>
                        <select
                          className="om-status-select"
                          value={status}
                          disabled={updatingId === orderId}
                          onChange={(event) =>
                            handleStatusChange(order, event.target.value)
                          }
                          aria-label={`Update status for order ${orderId}`}
                        >
                          {!ORDER_STATUSES.includes(status) && (
                            <option value={status}>{status}</option>
                          )}

                          {ORDER_STATUSES.map((option) => (
                            <option key={option} value={option}>
                              {option}
                            </option>
                          ))}
                        </select>

                        {updatingId === orderId && (
                          <small className="om-updating">
                            Updating...
                          </small>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
