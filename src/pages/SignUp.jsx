
import React, { useState } from "react";
import "../styles/SignUp.css";

function Signup({ onLoginClick, onHomeClick }) {
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    const form = event.currentTarget;
    const formData = new FormData(form);

    const name = formData.get("name").trim();
    const email = formData.get("email").trim().toLowerCase();
    const password = formData.get("password");
    const termsAccepted = formData.get("terms");

    if (!name) {
      setError("Please enter your full name.");
      return;
    }

    if (password.length < 8 || password.length > 72) {
      setError("Password must be between 8 and 72 characters.");
      return;
    }

    if (!termsAccepted) {
      setError("Please accept the Terms of Service and Privacy Policy.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        "http://localhost:5000/api/auth/signup",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({
            name,
            email,
            password,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        if (response.status === 409) {
          setError("This email is already registered. Please log in.");
        } else {
          setError(data.message || "Unable to create your account.");
        }

        return;
      }

      // Save basic display information only.
      // Authentication is managed by the backend session cookie.
      localStorage.setItem(
        "shopkartLoggedInUser",
        JSON.stringify({
          id: data.user.id,
          name: data.user.name,
          email: data.user.email,
          role: data.user.role,
        })
      );

      alert("Account created successfully!");

      if (onHomeClick) {
        onHomeClick();
      } else if (onLoginClick) {
        onLoginClick();
      }
    } catch (err) {
      console.error("Signup request failed:", err);

      setError(
        "Backend se connect nahi ho pa raha. Please check the server."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="signup-page">
      {/* LEFT: BRAND AND SHOPPING VISUAL */}
      <section className="signup-visual">
        <button
          type="button"
          className="signup-brand"
          onClick={onHomeClick}
        >
          <span className="signup-brand-icon">S</span>
          <span>
            Shop<span className="signup-brand-accent">Kart</span>.
          </span>
        </button>

        <div className="signup-visual-content">
          <p className="signup-eyebrow">
            YOUR SHOPPING JOURNEY STARTS HERE
          </p>

          <h1>
            Join us and
            <br />
            discover <span>more.</span>
          </h1>

          <p className="signup-description">
            Create your account to explore amazing products,
            save your favourites and enjoy a smoother shopping
            experience.
          </p>

          <div className="signup-illustration">
            <div className="signup-illustration-circle" />

            <div className="signup-shopping-bag" aria-hidden="true">
              🛍️
            </div>

            <div className="signup-floating-card signup-card-one">
              <span aria-hidden="true">✨</span> Great deals
            </div>

            <div className="signup-floating-card signup-card-two">
              <span aria-hidden="true">♥</span> Your wishlist
            </div>
          </div>
        </div>

        <p className="signup-footer">
          © 2026 ShopKart. All rights reserved.
        </p>
      </section>

      {/* RIGHT: SIGNUP FORM */}
      <section className="signup-form-section">
        <div className="signup-form-wrapper">
          <button
            type="button"
            className="signup-mobile-brand"
            onClick={onHomeClick}
          >
            <span className="signup-brand-icon">S</span>
            <span>
              Shop<span className="signup-brand-accent">Kart</span>.
            </span>
          </button>

          <div className="signup-heading">
            <p className="signup-heading-eyebrow">JOIN SHOPKART</p>
            <h2>Create your account</h2>
            <p>Fill in your details to get started.</p>
          </div>

          <form className="signup-form" onSubmit={handleSubmit}>
            {/* FULL NAME */}
            <div className="signup-field">
              <label htmlFor="fullName">Full name</label>

              <div className="signup-input-wrapper">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="12" cy="8" r="4" />
                  <path d="M4 21v-2a8 8 0 0 1 16 0v2" />
                </svg>

                <input
                  id="fullName"
                  name="name"
                  type="text"
                  placeholder="Enter your full name"
                  autoComplete="name"
                  maxLength={100}
                  required
                />
              </div>
            </div>

            {/* EMAIL */}
            <div className="signup-field">
              <label htmlFor="signupEmail">Email address</label>

              <div className="signup-input-wrapper">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <rect x="3" y="5" width="18" height="14" rx="3" />
                  <path d="m4 7 8 6 8-6" />
                </svg>

                <input
                  id="signupEmail"
                  name="email"
                  type="email"
                  placeholder="you@example.com"
                  autoComplete="email"
                  maxLength={255}
                  required
                />
              </div>
            </div>

            {/* PASSWORD */}
            <div className="signup-field">
              <label htmlFor="signupPassword">Password</label>

              <div className="signup-input-wrapper signup-password-wrapper">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <rect x="4" y="10" width="16" height="11" rx="2" />
                  <path d="M8 10V7a4 4 0 0 1 8 0v3" />
                </svg>

                <input
                  id="signupPassword"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Create a password"
                  autoComplete="new-password"
                  minLength={8}
                  maxLength={72}
                  required
                />

                <button
                  type="button"
                  className="signup-password-toggle"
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

              <span className="signup-password-hint">
                Use at least 8 characters.
              </span>
            </div>

            {/* TERMS */}
            <label className="signup-terms">
              <input type="checkbox" name="terms" required />

              <span>
                I agree to the{" "}
                <a href="#terms">Terms of Service</a> and{" "}
                <a href="#privacy">Privacy Policy</a>.
              </span>
            </label>

            {/* ERROR */}
            {error && (
              <p className="signup-error" role="alert">
                {error}
              </p>
            )}

            {/* SUBMIT */}
            <button
              type="submit"
              className="signup-submit"
              disabled={loading}
            >
              <span>
                {loading ? "Creating account..." : "Create account"}
              </span>

              {!loading && (
                <span className="signup-submit-arrow" aria-hidden="true">
                  →
                </span>
              )}
            </button>
          </form>

          <div className="signup-divider">
            <span>ALREADY A MEMBER?</span>
          </div>

          <p className="signup-switch-text">
            Already have an account?{" "}
            <button
              type="button"
              className="signup-login-link"
              onClick={onLoginClick}
            >
              Sign in instead
            </button>
          </p>

          <p className="signup-legal">
            Your shopping journey starts with a single step.
          </p>
        </div>
      </section>
    </main>
  );
}

export default Signup;
