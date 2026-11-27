
import { useState } from "react";
import "../styles/Login.css";
import { API_URL } from "../config/api";

function Login({ onSignupClick, onHomeClick }) {
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    const formData = new FormData(event.currentTarget);
    const email = formData.get("email").trim().toLowerCase();
    const password = formData.get("password");

    setLoading(true);

    try {
      const response = await fetch(
        `${API_URL}/auth/login`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({ email, password }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        setError(
          data.message === "Invalid email or password"
            ? "Email ya password galat hai."
            : data.message || "Login failed. Please try again."
        );
        return;
      }

      // Keep existing storage key for app compatibility.
      // Authentication is handled by the backend session cookie.
      localStorage.setItem(
        "shopkartLoggedInUser",
        JSON.stringify({
          id: data.user.id,
          name: data.user.name,
          email: data.user.email,
          role: data.user.role,
        })
      );

      if (onHomeClick) {
        onHomeClick();
      }
    } catch (err) {
      console.error("Login request failed:", err);

      setError(
        "Backend se connect nahi ho pa raha. Check karo ki server running hai."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">

      {/* LEFT: LIFESTYLE BANNER */}

      <section className="auth-visual-section">
        <img
          className="auth-lifestyle-image"
          src="/login.png"
          alt="ARPISHA fragrance collection"
        />

        <div className="auth-image-overlay">
          <p className="auth-image-eyebrow">
            THE ART OF FINE FRAGRANCE
          </p>

          <h2>
            A fragrance
            <br />
            that speaks <span>you.</span>
          </h2>

          <p>
            Discover timeless scents crafted to leave
            a lasting impression.
          </p>
        </div>
      </section>

      {/* RIGHT: LOGIN FORM */}

      <section className="auth-form-section">
        <div className="auth-form-wrapper">

          <button
            type="button"
            className="auth-brand"
            onClick={onHomeClick}
          >
            <span className="auth-brand-icon">A</span>
            <span>ARPISHA</span>
          </button>

          <div className="auth-heading">
            <p className="auth-eyebrow">WELCOME BACK</p>

            <h1>Login to your account</h1>

            <p>
              Your favourite fragrances are waiting for you.
              Sign in to continue your journey.
            </p>
          </div>

          <form className="auth-form" onSubmit={handleSubmit}>

            {/* EMAIL FIELD */}

            <div className="auth-field">
              <label htmlFor="login-email">
                Email address
              </label>

              <div className="auth-input-icon">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <rect
                    x="3"
                    y="5"
                    width="18"
                    height="14"
                    rx="3"
                  />
                  <path d="m4 7 8 6 8-6" />
                </svg>

                <input
                  id="login-email"
                  name="email"
                  type="email"
                  placeholder="Enter your email"
                  autoComplete="email"
                  required
                />
              </div>
            </div>

            {/* PASSWORD FIELD */}

            <div className="auth-field">
              <div className="auth-label-row">
                <label htmlFor="login-password">
                  Password
                </label>

                <button
                  type="button"
                  className="auth-text-button"
                  onClick={() =>
                    alert("Forgot password will be added later.")
                  }
                >
                  Forgot password?
                </button>
              </div>

              <div className="auth-password-wrapper">
                <svg
                  className="auth-input-icon-svg"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <rect
                    x="4"
                    y="10"
                    width="16"
                    height="11"
                    rx="2"
                  />
                  <path d="M8 10V7a4 4 0 0 1 8 0v3" />
                </svg>

                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                />

                <button
                  type="button"
                  className="auth-show-password"
                  onClick={() =>
                    setShowPassword((previous) => !previous)
                  }
                  aria-label={
                    showPassword ? "Hide password" : "Show password"
                  }
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            {/* ERROR MESSAGE */}

            {error && (
              <p className="auth-error" role="alert">
                {error}
              </p>
            )}

            {/* LOGIN BUTTON */}

            <button
              type="submit"
              className="auth-submit-button"
              disabled={loading}
            >
              {loading ? "Logging in..." : "Login"}
              {!loading && <span aria-hidden="true">→</span>}
            </button>
          </form>

          <div className="auth-divider">
            <span>NEW TO ARPISHA?</span>
          </div>

          <p className="auth-switch-text">
            Don't have an account?{" "}
            <button
              type="button"
              className="auth-text-button auth-signup-link"
              onClick={onSignupClick}
            >
              Create an account
            </button>
          </p>

          <p className="auth-terms">
            By continuing, you agree to our Terms of Service
            and Privacy Policy.
          </p>

        </div>
      </section>
    </main>
  );
}

export default Login;
