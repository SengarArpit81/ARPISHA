
import { useState, useEffect, useCallback } from "react";
import {
  Routes,
  Route,
  Navigate,
  useNavigate,
  useLocation,
  useParams,
} from "react-router-dom";

import Home from "./pages/Home";
import Cart from "./pages/Cart";
import ProductDetails from "./pages/ProductDetails";
import Wishlist from "./pages/Wishlist";
import Checkout from "./pages/CheckOut";
import MyOrders from "./pages/MyOrders";
import OrderDetails from "./pages/OrderDetails";
import Login from "./pages/Login";
import Signup from "./pages/SignUp";
import MainLayout from "./layouts/MainLayout";
import AdminDashboard from "./pages/AdminDashboard";
import CustomerManagement from "./pages/CustomerManagement";
import ProductManagement from "./pages/ProductManagement";
import OrdersManagement from "./pages/OrdersManagement";
import { API_URL } from "./config/api";

// const API_URL = "http://localhost:5000/api";
// const API_URL = "http://localhost:5000/api";

function readStorage(key, fallback = null) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch (error) {
    console.error(`Unable to read ${key}:`, error);
    return fallback;
  }
}

function getUserStorageKey(type, email) {
  const normalizedEmail = email?.trim().toLowerCase();

  if (!normalizedEmail) return null;

  return `shopkart-${type}-${encodeURIComponent(normalizedEmail)}`;
}

function getCurrentPage(pathname) {
  if (pathname === "/") return "home";
  if (pathname === "/login") return "login";
  if (pathname === "/signup") return "signup";
  if (pathname.startsWith("/product/")) return "details";
  if (pathname === "/wishlist") return "wishlist";
  if (pathname === "/my-orders") return "my-orders";
  if (pathname.startsWith("/order-details/")) return "my-orders";
  if (pathname === "/checkout") return "checkout";
  if (pathname === "/cart") return "cart";
  if (pathname === "/business-dashboard") return "business-dashboard";
  if (pathname === "/order-success") return "success";

  return "";
}

async function fetchMyCart() {
  const response = await fetch(`${API_URL}/cart`, {
    method: "GET",
    credentials: "include",
  });

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Unable to load cart.");
  }

  return (data.cart || []).map((item) => ({
    ...item,
    id: Number(item.id),
    price: Number(item.price),
    quantity: Number(item.quantity),
    name: item.name || item.title || "Product",
    image: item.image || item.image_url || "",
  }));
}

async function addProductToMyCart(productId, quantity = 1) {
  const response = await fetch(`${API_URL}/cart`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ productId, quantity }),
  });

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Unable to add product to cart.");
  }

  return fetchMyCart();
}

async function setMyCartQuantity(productId, quantity) {
  const response = await fetch(`${API_URL}/cart/${productId}`, {
    method: "PATCH",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ quantity }),
  });

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Unable to update cart quantity.");
  }

  return fetchMyCart();
}

async function removeMyCartItem(productId) {
  const response = await fetch(`${API_URL}/cart/${productId}`, {
    method: "DELETE",
    credentials: "include",
  });

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Unable to remove cart item.");
  }

  return fetchMyCart();
}

function formatBackendOrder(order, userEmail) {
  return {
    id: order.id,
    userEmail,
    customer: {
      name: order.customerName || "",
      phone: order.customerPhone || "",
      address: order.deliveryAddress || "",
      city: order.deliveryCity || "",
      state: order.deliveryState || "",
      pincode: order.deliveryPincode || "",
    },

    items: (order.items || []).map((item) => ({
      id: item.productId ?? item.id,
      name: item.title || item.product_title || "Product",
      title: item.title || item.product_title || "Product",
      price: Number(item.price ?? item.product_price ?? 0),
      quantity: Number(item.quantity || 1),
      image:
        item.image ||
        item.image_url ||
        item.product_image ||
        item.productImage ||
        "",
    })),

    total: Number(order.totalAmount ?? order.total ?? 0),
    paymentMethod: order.paymentMethod || "Cash on Delivery",
    status: order.status || "Placed",
    date: order.createdAt
      ? new Date(order.createdAt).toLocaleString("en-IN")
      : new Date().toLocaleString("en-IN"),
  };
}

function ProductDetailsRoute({
  selectedProduct,
  cart,
  setCart,
  onAddToCart,
  wishlist,
  setWishlist,
  loggedInUser,
  onLoginRequired,
  onBack,
}) {
  const { id } = useParams();
  const location = useLocation();

  const productFromNavigation = location.state?.product;

  const product =
    productFromNavigation &&
      String(productFromNavigation.id) === String(id)
      ? productFromNavigation
      : selectedProduct &&
        String(selectedProduct.id) === String(id)
        ? selectedProduct
        : null;

  if (!product) {
    return <Navigate to="/" replace />;
  }

  return (
    <ProductDetails
      product={product}
      cart={cart}
      setCart={setCart}
      onAddToCart={onAddToCart}
      onBack={onBack}
      wishlist={wishlist}
      setWishlist={setWishlist}
      loggedInUser={loggedInUser}
      onLoginRequired={onLoginRequired}
    />
  );
}

function App() {
  const navigate = useNavigate();
  const location = useLocation();

  const [loggedInUser, setLoggedInUser] = useState(() =>
    readStorage("shopkartLoggedInUser", null)
  );

  const [authChecking, setAuthChecking] = useState(true);

  const userEmail =
    loggedInUser?.email?.trim().toLowerCase() || "";

  const [cart, setCart] = useState([]);
  const [cartLoading, setCartLoading] = useState(false);

  const [wishlist, setWishlist] = useState(() =>
    readStorage(
      getUserStorageKey(
        "wishlist",
        readStorage("shopkartLoggedInUser", null)?.email
      ) || "shopkart-wishlist",
      []
    )
  );

  const [orders, setOrders] = useState(() =>
    readStorage(
      getUserStorageKey(
        "orders",
        readStorage("shopkartLoggedInUser", null)?.email
      ) || "shopkart-orders",
      []
    )
  );

  const [selectedProduct, setSelectedProduct] = useState(null);
  const [lastOrder, setLastOrder] = useState(null);
  const [scrollToProducts, setScrollToProducts] = useState(false);

  const currentPage = getCurrentPage(location.pathname);

  function loadUserData(email) {
    setWishlist(readStorage(getUserStorageKey("wishlist", email), []));
    setOrders(readStorage(getUserStorageKey("orders", email), []));
  }

  const refreshCart = useCallback(async () => {
    if (!loggedInUser?.email) {
      setCart([]);
      return [];
    }

    setCartLoading(true);

    try {
      const databaseCart = await fetchMyCart();
      setCart(databaseCart);
      return databaseCart;
    } catch (error) {
      console.error("Unable to load database cart:", error);
      throw error;
    } finally {
      setCartLoading(false);
    }
  }, [loggedInUser?.email]);

  const handleAddToCart = useCallback(
    async (product, quantity = 1) => {
      if (!loggedInUser) {
        navigate("/login");
        return;
      }

      try {
        const updatedCart = await addProductToMyCart(
          Number(product.id),
          quantity
        );

        setCart(updatedCart);
      } catch (error) {
        console.error("Add to cart failed:", error);
        alert(error.message || "Unable to add product to cart.");
      }
    },
    [loggedInUser, navigate]
  );

  const handleUpdateCartQuantity = useCallback(
    async (productId, quantity) => {
      if (!loggedInUser) {
        navigate("/login");
        return;
      }

      if (quantity < 1) {
        try {
          const updatedCart = await removeMyCartItem(productId);
          setCart(updatedCart);
        } catch (error) {
          console.error("Remove cart item failed:", error);
          alert(error.message || "Unable to remove cart item.");
        }

        return;
      }

      try {
        const updatedCart = await setMyCartQuantity(
          productId,
          quantity
        );

        setCart(updatedCart);
      } catch (error) {
        console.error("Quantity update failed:", error);
        alert(error.message || "Unable to update quantity.");
      }
    },
    [loggedInUser, navigate]
  );

  const handleRemoveCartItem = useCallback(
    async (productId) => {
      if (!loggedInUser) {
        navigate("/login");
        return;
      }

      try {
        const updatedCart = await removeMyCartItem(productId);
        setCart(updatedCart);
      } catch (error) {
        console.error("Remove cart item failed:", error);
        alert(error.message || "Unable to remove cart item.");
      }
    },
    [loggedInUser, navigate]
  );

  async function fetchMyOrders(email) {
    const response = await fetch(`${API_URL}/orders/my-orders`, {
      method: "GET",
      credentials: "include",
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Unable to load orders.");
    }

    const formattedOrders = (data.orders || []).map((order) =>
      formatBackendOrder(order, email)
    );

    setOrders(formattedOrders);
    return formattedOrders;
  }
  const refreshMyOrders = useCallback(async () => {
    if (!loggedInUser?.email) return [];
    return fetchMyOrders(loggedInUser.email);
  }, [loggedInUser?.email]);

  useEffect(() => {
    let isActive = true;

    async function restoreSession() {
      try {
        const response = await fetch(`${API_URL}/auth/me`, {
          method: "GET",
          credentials: "include",
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error("Unable to verify login session.");
        }

        if (!isActive) return;

        const user = data.user;

        if (user?.email) {
          const safeUser = {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
          };

          setLoggedInUser(safeUser);

          localStorage.setItem(
            "shopkartLoggedInUser",
            JSON.stringify(safeUser)
          );

          loadUserData(safeUser.email);

          try {
            const databaseCart = await fetchMyCart();

            if (isActive) {
              setCart(databaseCart);
            }
          } catch (error) {
            console.error("Unable to restore database cart:", error);
          }

          try {
            await fetchMyOrders(safeUser.email);
          } catch (error) {
            console.error("Unable to restore database orders:", error);
          }
        } else {
          setLoggedInUser(null);
          localStorage.removeItem("shopkartLoggedInUser");
          setCart([]);
          setWishlist([]);
          setOrders([]);
        }
      } catch (error) {
        console.error("Session restore failed:", error);

        if (isActive) {
          setLoggedInUser(null);
          localStorage.removeItem("shopkartLoggedInUser");
          setCart([]);
          setWishlist([]);
          setOrders([]);
        }
      } finally {
        if (isActive) {
          setAuthChecking(false);
        }
      }
    }

    restoreSession();

    return () => {
      isActive = false;
    };
  }, []);

  useEffect(() => {
    if (!authChecking && loggedInUser?.email) {
      refreshCart().catch(() => { });
    }

    if (!loggedInUser) {
      setCart([]);
    }
  }, [authChecking, loggedInUser?.email, refreshCart]);

  useEffect(() => {
    const key = getUserStorageKey("wishlist", userEmail);
    if (!key) return;

    try {
      localStorage.setItem(key, JSON.stringify(wishlist));
    } catch (error) {
      console.error("Unable to save wishlist:", error);
    }
  }, [wishlist, userEmail]);

  useEffect(() => {
    const key = getUserStorageKey("orders", userEmail);
    if (!key) return;

    try {
      localStorage.setItem(key, JSON.stringify(orders));
    } catch (error) {
      console.error("Unable to save orders:", error);
    }
  }, [orders, userEmail]);

  function handleNavigate(page) {
    const protectedPages = [
      "wishlist",
      "my-orders",
      "checkout",
      "success",
    ];

    if (protectedPages.includes(page) && !loggedInUser) {
      navigate("/login");
      return;
    }

    // NEW: Open the selected order's details page.
    if (page.startsWith("order-details/")) {
      if (!loggedInUser) {
        navigate("/login");
        return;
      }

      const orderId = page.split("/")[1];

      navigate(`/order-details/${encodeURIComponent(orderId)}`);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    const routes = {
      home: "/",
      login: "/login",
      signup: "/signup",
      details: selectedProduct
        ? `/product/${selectedProduct.id}`
        : "/",
      wishlist: "/wishlist",
      "my-orders": "/my-orders",
      cart: "/cart",
      checkout: "/checkout",
      success: "/order-success",
    };

    navigate(routes[page] || "/");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  useEffect(() => {
    if (location.pathname === "/" && scrollToProducts) {
      const timer = window.setTimeout(() => {
        document.getElementById("featured")?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });

        setScrollToProducts(false);
      }, 100);

      return () => window.clearTimeout(timer);
    }
  }, [location.pathname, scrollToProducts]);

  function handleProductsClick() {
    if (location.pathname === "/") {
      document.getElementById("featured")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    } else {
      setScrollToProducts(true);
      navigate("/");
    }
  }

  function handleProductClick(product) {
    setSelectedProduct(product);

    navigate(`/product/${product.id}`, {
      state: { product },
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleBackToProducts() {
    setSelectedProduct(null);
    setScrollToProducts(true);
    navigate("/");
  }

  function handleLoginSuccess() {
    const user = readStorage("shopkartLoggedInUser", null);

    if (!user?.email) {
      navigate("/login");
      return;
    }

    setLoggedInUser(user);
    loadUserData(user.email);

    fetchMyCart()
      .then(setCart)
      .catch((error) => {
        console.error("Unable to load cart after login:", error);
      });

    fetchMyOrders(user.email).catch((error) => {
      console.error("Unable to load orders after login:", error);
    });

 if (user.role?.toLowerCase() === "admin") {
  navigate("/admin");
} else {
  navigate("/");
}

window.scrollTo({ top: 0, behavior: "smooth" });
 if (user.role?.toLowerCase() === "admin") {
  navigate("/admin");
} else {
  navigate("/");
}

window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleLogout() {
    try {
      const response = await fetch(`${API_URL}/auth/logout`, {
        method: "POST",
        credentials: "include",
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Logout failed.");
      }

      localStorage.removeItem("shopkartLoggedInUser");

      setLoggedInUser(null);
      setCart([]);
      setWishlist([]);
      setOrders([]);
      setLastOrder(null);
      setSelectedProduct(null);

      navigate("/");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      console.error("Logout failed:", error);
      alert("Logout failed. Please check that the backend is running.");
    }
  }

  async function handleCancelOrder(orderId) {
    try {
      const response = await fetch(
        `${API_URL}/orders/${orderId}/cancel`,
        {
          method: "PATCH",
          credentials: "include",
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Order cancel nahi hua.");
      }

      setOrders((previousOrders) =>
        previousOrders.map((order) =>
          String(order.id) === String(orderId)
            ? { ...order, status: data.order?.status || "Cancelled" }
            : order
        )
      );

      return data.order;
    } catch (error) {
      console.error("Cancel order failed:", error);
      throw error;
    }
  }

  async function handlePlaceOrder(customer, savedOrder) {
    if (!loggedInUser?.email) {
      navigate("/login");
      return;
    }

    if (!savedOrder?.id) {
      alert("Order confirmation missing. Please check My Orders.");
      return;
    }

    const order = {
      ...formatBackendOrder(savedOrder, userEmail),
      customer: {
        name: customer.name,
        phone: customer.phone,
        address: customer.address,
        city: customer.city,
        state: customer.state,
        pincode: customer.pincode,
      },
    };

    setLastOrder(order);

    setOrders((previousOrders) => [
      order,
      ...previousOrders.filter(
        (existingOrder) => existingOrder.id !== order.id
      ),
    ]);

    try {
      const currentCart = await fetchMyCart();

      for (const item of currentCart) {
        await removeMyCartItem(item.id);
      }

      setCart([]);
    } catch (error) {
      console.error("Order placed, but cart cleanup failed:", error);

      try {
        await refreshCart();
      } catch {
        // Keep the existing cart visible if refresh also fails.
      }
    }

    navigate("/order-success");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (authChecking) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          fontFamily: "Arial, sans-serif",
          color: "#333",
        }}
      >
        Checking your session...
      </div>
    );
  }

  if (location.pathname === "/login") {
    return (
      <Login
        onSignupClick={() => navigate("/signup")}
        onHomeClick={handleLoginSuccess}
      />
    );
  }

  if (location.pathname === "/signup") {
    return (
      <Signup
        onLoginClick={() => navigate("/login")}
        onHomeClick={() => navigate("/")}
      />
    );
  }

  return (
    <MainLayout
      cart={cart}
      wishlist={wishlist}
      currentPage={currentPage}
      setCurrentPage={handleNavigate}
      onProductsClick={handleProductsClick}
      loggedInUser={loggedInUser}
      onLogout={handleLogout}
    >
      <Routes>
        <Route
          path="/"
          element={
            <Home
              cart={cart}
              setCart={setCart}
              onAddToCart={handleAddToCart}
              onProductClick={handleProductClick}
              wishlist={wishlist}
              setWishlist={setWishlist}
              loggedInUser={loggedInUser}
              onLoginRequired={() => navigate("/login")}
            />
          }
        />

        <Route
          path="/product/:id"
          element={
            <ProductDetailsRoute
              selectedProduct={selectedProduct}
              cart={cart}
              setCart={setCart}
              onAddToCart={handleAddToCart}
              wishlist={wishlist}
              setWishlist={setWishlist}
              loggedInUser={loggedInUser}
              onLoginRequired={() => navigate("/login")}
              onBack={handleBackToProducts}
            />
          }
        />

        <Route
          path="/cart"
          element={
            <Cart
              cart={cart}
              setCart={setCart}
              onUpdateQuantity={handleUpdateCartQuantity}
              onRemoveItem={handleRemoveCartItem}
              cartLoading={cartLoading}
              setCurrentPage={handleNavigate}
              loggedInUser={loggedInUser}
              onLoginRequired={() => navigate("/login")}
            />
          }
        />

        <Route
          path="/wishlist"
          element={
            loggedInUser ? (
              <Wishlist
                wishlist={wishlist}
                setWishlist={setWishlist}
                cart={cart}
                setCart={setCart}
                onAddToCart={handleAddToCart}
                onProductClick={handleProductClick}
                setCurrentPage={handleNavigate}
                loggedInUser={loggedInUser}
                onLoginRequired={() => navigate("/login")}
              />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />

        <Route
          path="/checkout"
          element={
            loggedInUser ? (
              <Checkout
                cart={cart}
                setCurrentPage={handleNavigate}
                onPlaceOrder={handlePlaceOrder}
                loggedInUser={loggedInUser}
                onLoginRequired={() => navigate("/login")}
              />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />

        <Route
          path="/my-orders"
          element={
            loggedInUser ? (
              <MyOrders
                orders={orders.filter(
                  (order) =>
                    order.userEmail?.toLowerCase() === userEmail
                )}
                setCurrentPage={handleNavigate}
                onProductClick={handleProductClick}
                loggedInUser={loggedInUser}
                cart={cart}
                setCart={setCart}
                onAddToCart={handleAddToCart}
                onCancelOrder={handleCancelOrder}
                onRefreshOrders={refreshMyOrders}
              />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />

        {/* NEW: Order Details page */}
        <Route
          path="/order-details/:id"
          element={
            loggedInUser ? (
              <OrderDetails
                orders={orders.filter(
                  (order) =>
                    order.userEmail?.toLowerCase() === userEmail
                )}
              />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />

        <Route
          path="/order-success"
          element={
            loggedInUser && lastOrder ? (
              <main className="checkout-page">
                <div className="checkout-empty">
                  <div
                    style={{
                      width: "76px",
                      height: "76px",
                      margin: "0 auto 20px",
                      borderRadius: "50%",
                      background: "#e8f7ed",
                      color: "#21834a",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: "42px",
                    }}
                  >
                    ✓
                  </div>

                  <h1>Order Placed Successfully!</h1>
                  <p>Thank you, {lastOrder.customer.name}.</p>

                  <p>
                    Order ID: <strong>{lastOrder.id}</strong>
                  </p>

                  <p>Order date: {lastOrder.date}</p>

                  <p>
                    Total:{" "}
                    <strong>
                      ₹{lastOrder.total.toLocaleString("en-IN")}
                    </strong>
                  </p>

                  <p>
                    Payment method: {lastOrder.paymentMethod}
                  </p>

                  <p>
                    Delivery address: {lastOrder.customer.address},{" "}
                    {lastOrder.customer.city},{" "}
                    {lastOrder.customer.state} -{" "}
                    {lastOrder.customer.pincode}
                  </p>

                  <p>Mobile: {lastOrder.customer.phone}</p>

                  <button
                    type="button"
                    onClick={() => handleNavigate("my-orders")}
                  >
                    View My Orders
                  </button>

                  <button
                    type="button"
                    onClick={() => handleNavigate("home")}
                  >
                    Continue Shopping
                  </button>
                </div>
              </main>
            ) : (
              <Navigate to="/" replace />
            )
          }
        />



        <Route
          path="/admin"
          element={
            loggedInUser?.role?.toLowerCase() === "admin" ? (
              <AdminDashboard />
            ) : (
              <Navigate to="/" replace />
            )
          }
        />

        <Route
          path="/admin/customers"
          element={
            loggedInUser?.role?.toLowerCase() === "admin" ? (
              <CustomerManagement />
            ) : (
              <Navigate to="/" replace />
            )
          }
        />

        <Route
          path="/admin/products"
          element={
            loggedInUser?.role?.toLowerCase() === "admin" ? (
              <ProductManagement />
            ) : (
              <Navigate to="/" replace />
            )
          }
        />

        <Route
          path="/admin/orders"
          element={
            loggedInUser?.role?.toLowerCase() === "admin" ? (
              <OrdersManagement />
            ) : (
              <Navigate to="/" replace />
            )
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />

      </Routes>

    </MainLayout>
  );
}

export default App;
