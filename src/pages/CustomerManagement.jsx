
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import "../styles/CustomerManagement.css";
import { API_URL } from "../config/api";
// const API_URL = "http://localhost:5000/api";

function CustomerManagement() {
  const [customers, setCustomers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [error, setError] = useState("");
  const [ordersError, setOrdersError] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState(null);

  const fetchCustomers = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_URL}/admin/customers`, {
        credentials: "include",
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load customers.");
      }

      setCustomers(data.customers || []);
    } catch (err) {
      setError(err.message || "Unable to load customers.");
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchOrders = useCallback(async () => {
    setOrdersLoading(true);
    setOrdersError("");

    try {
      const response = await fetch(`${API_URL}/admin/orders`, {
        credentials: "include",
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load orders.");
      }

      setOrders(data.orders || []);
    } catch (err) {
      setOrdersError(err.message || "Unable to load orders.");
    } finally {
      setOrdersLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCustomers();
    fetchOrders();
  }, [fetchCustomers, fetchOrders]);

  const filteredCustomers = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return customers;

    return customers.filter((customer) =>
      [
        customer.name,
        customer.email,
        String(customer.id),
        customer.role,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query))
    );
  }, [customers, search]);

  const getInitials = (name) =>
    name
      ?.trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "CU";

  const formatDate = (date) => {
    if (!date) return "—";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return "—";

    return parsedDate.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const formatCurrency = (amount) =>
    `₹${Number(amount || 0).toLocaleString("en-IN")}`;

  // Match orders by customer ID whenever the API supplies it.
  // Email is the fallback. Names alone are not reliable identifiers.
  const getCustomerOrders = (customer) => {
    const customerEmail = (customer.email || "").toLowerCase();

    return orders.filter((order) => {
      const orderCustomerId =
        order.userId ??
        order.user_id ??
        order.customerId ??
        order.customer_id;

      if (
        orderCustomerId !== undefined &&
        orderCustomerId !== null &&
        String(orderCustomerId) !== ""
      ) {
        return String(orderCustomerId) === String(customer.id);
      }

      const orderEmail = (
        order.userEmail ||
        order.user_email ||
        order.customerEmail ||
        order.customer_email ||
        order.email ||
        ""
      ).toLowerCase();

      return customerEmail !== "" && orderEmail === customerEmail;
    });
  };

  const openCustomer = (customer) => {
    setSelectedCustomer(customer);
  };

  const selectedOrders = selectedCustomer
    ? getCustomerOrders(selectedCustomer).slice().sort((a, b) => {
        const dateA = new Date(a.createdAt || a.created_at || 0).getTime();
        const dateB = new Date(b.createdAt || b.created_at || 0).getTime();

        return dateB - dateA;
      })
    : [];

  const totalSpent = selectedOrders.reduce((total, order) => {
    if (String(order.status || "").toLowerCase() === "cancelled") {
      return total;
    }

    return total + Number(order.totalAmount ?? order.total_amount ?? 0);
  }, 0);

  const getOrderId = (order) =>
    order.id ?? order.orderId ?? order.order_id ?? "—";

  const getOrderAmount = (order) =>
    order.totalAmount ?? order.total_amount ?? 0;

  const getOrderDate = (order) =>
    order.createdAt ?? order.created_at ?? order.orderDate ?? order.order_date;

  const getOrderStatus = (order) => order.status || "Placed";

  return (
    <main className="customers-page">
      <header className="customers-header">
        <div>
          <p className="customers-eyebrow">SHOPKART CONTROL CENTER</p>
          <h1>Customer Management</h1>
          <p>Manage customer accounts and view their order history.</p>
        </div>

        <Link to="/admin" className="customers-back-button">
          ← Admin Dashboard
        </Link>
      </header>

      <section className="customers-summary">
        <article className="customers-summary-card">
          <div className="customers-summary-icon">👥</div>
          <div>
            <span>Total Customers</span>
            <strong>{customers.length}</strong>
            <small>Registered customer accounts</small>
          </div>
        </article>

        <article className="customers-summary-card">
          <div className="customers-summary-icon customers-icon-blue">
            🔎
          </div>
          <div>
            <span>Search Results</span>
            <strong>{filteredCustomers.length}</strong>
            <small>Customers matching your search</small>
          </div>
        </article>

        <article className="customers-summary-card">
          <div className="customers-summary-icon">📦</div>
          <div>
            <span>Total Orders</span>
            <strong>{orders.length}</strong>
            <small>Orders across the store</small>
          </div>
        </article>
      </section>

      <section className="customers-content">
        <div className="customers-toolbar">
          <div>
            <h2>All Customers</h2>
            <p>View registered customer information.</p>
          </div>

          <button
            type="button"
            className="customers-refresh-button"
            onClick={() => {
              fetchCustomers();
              fetchOrders();
            }}
            disabled={loading || ordersLoading}
          >
            {loading || ordersLoading ? "Loading..." : "↻ Refresh"}
          </button>
        </div>

        <div className="customers-search">
          <span aria-hidden="true">⌕</span>

          <input
            type="search"
            placeholder="Search by name, email or customer ID..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search customers"
          />

          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear search"
            >
              Clear
            </button>
          )}
        </div>

        {error && (
          <div className="customers-error" role="alert">
            <p>{error}</p>
            <button type="button" onClick={fetchCustomers}>
              Try Again
            </button>
          </div>
        )}

        {loading ? (
          <div className="customers-state">
            <div className="customers-loader" />
            <p>Loading customer directory...</p>
          </div>
        ) : !error && filteredCustomers.length === 0 ? (
          <div className="customers-state">
            <div className="customers-empty-icon">👤</div>
            <h3>
              {search ? "No matching customers" : "No customers found"}
            </h3>
            <p>
              {search
                ? "Try a different name, email or customer ID."
                : "Registered customer accounts will appear here."}
            </p>

            {search && (
              <button
                type="button"
                className="customers-clear-button"
                onClick={() => setSearch("")}
              >
                Clear Search
              </button>
            )}
          </div>
        ) : !error ? (
          <div className="customers-table-wrapper">
            <table className="customers-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Customer ID</th>
                  <th>Email Address</th>
                  <th>Account Role</th>
                  <th>Registered On</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredCustomers.map((customer) => (
                  <tr key={customer.id}>
                    <td>
                      <div className="customers-person">
                        <div className="customers-avatar">
                          {getInitials(customer.name)}
                        </div>

                        <div>
                          <strong>
                            {customer.name || "Unnamed Customer"}
                          </strong>
                          <small>ShopKart member</small>
                        </div>
                      </div>
                    </td>

                    <td>
                      <span className="customers-id">#{customer.id}</span>
                    </td>

                    <td className="customers-email">
                      {customer.email || "—"}
                    </td>

                    <td>
                      <span
                        className={`customers-role customers-role-${String(
                          customer.role || "customer"
                        ).toLowerCase()}`}
                      >
                        {customer.role || "customer"}
                      </span>
                    </td>

                    <td className="customers-date">
                      {formatDate(customer.created_at)}
                    </td>

                    <td>
                      <button
                        type="button"
                        className="customers-view-button"
                        onClick={() => openCustomer(customer)}
                      >
                        View Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}

        {!loading && !error && filteredCustomers.length > 0 && (
          <footer className="customers-table-footer">
            <span>
              Showing <strong>{filteredCustomers.length}</strong> of{" "}
              <strong>{customers.length}</strong> customers
            </span>
          </footer>
        )}
      </section>

      {selectedCustomer && (
        <div
          className="customer-modal-overlay"
          onClick={() => setSelectedCustomer(null)}
        >
          <section
            className="customer-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="customer-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="customer-modal-header">
              <div className="customer-modal-identity">
                <div className="customers-avatar customer-modal-avatar">
                  {getInitials(selectedCustomer.name)}
                </div>

                <div>
                  <p className="customers-eyebrow">CUSTOMER PROFILE</p>
                  <h2 id="customer-modal-title">
                    {selectedCustomer.name || "Unnamed Customer"}
                  </h2>
                  <p>{selectedCustomer.email || "No email available"}</p>
                </div>
              </div>

              <button
                type="button"
                className="customer-modal-close"
                onClick={() => setSelectedCustomer(null)}
                aria-label="Close customer details"
              >
                ×
              </button>
            </header>

            <div className="customer-details-grid">
              <article>
                <span>Customer ID</span>
                <strong>#{selectedCustomer.id}</strong>
              </article>

              <article>
                <span>Account Role</span>
                <strong>{selectedCustomer.role || "customer"}</strong>
              </article>

              <article>
                <span>Registration Date</span>
                <strong>{formatDate(selectedCustomer.created_at)}</strong>
              </article>

              <article>
                <span>Total Orders</span>
                <strong>
                  {ordersLoading ? "…" : selectedOrders.length}
                </strong>
              </article>

              <article className="customer-details-wide">
                <span>Non-cancelled Order Value</span>
                <strong>
                  {ordersLoading ? "…" : formatCurrency(totalSpent)}
                </strong>
              </article>
            </div>

            <div className="customer-history-heading">
              <div>
                <h3>Order History</h3>
                <p>Orders associated with this customer.</p>
              </div>

              <span className="customer-history-count">
                {ordersLoading ? "…" : selectedOrders.length}
              </span>
            </div>

            {ordersLoading ? (
              <div className="customer-history-state">
                Loading order history...
              </div>
            ) : ordersError ? (
              <div className="customers-error" role="alert">
                <p>{ordersError}</p>
                <button type="button" onClick={fetchOrders}>
                  Retry Orders
                </button>
              </div>
            ) : selectedOrders.length === 0 ? (
              <div className="customer-history-state">
                <span>📦</span>
                <strong>No matching orders found</strong>
                <p>
                  If this customer has placed orders, confirm that the orders
                  API includes their user ID or email.
                </p>
              </div>
            ) : (
              <div className="customer-history-list">
                {selectedOrders.map((order) => {
                  const status = getOrderStatus(order);
                  const statusClass = status
                    .toLowerCase()
                    .replace(/\s+/g, "-");

                  return (
                    <article
                      className="customer-history-item"
                      key={getOrderId(order)}
                    >
                      <div className="customer-history-order-info">
                        <strong>Order #{getOrderId(order)}</strong>
                        <span>{formatDate(getOrderDate(order))}</span>
                      </div>

                      <div className="customer-history-order-total">
                        <strong>{formatCurrency(getOrderAmount(order))}</strong>
                        <span
                          className={`customer-order-status status-${statusClass}`}
                        >
                          {status}
                        </span>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            <footer className="customer-modal-footer">
              <button
                type="button"
                onClick={() => setSelectedCustomer(null)}
              >
                Close
              </button>
            </footer>
          </section>
        </div>
      )}
    </main>
  );
}

export default CustomerManagement;
