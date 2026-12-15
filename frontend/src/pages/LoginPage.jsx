import { useState } from "react";
import { apiRequest } from "../api";

export default function LoginPage({ onLoginSuccess, onGoRegister, notice }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      setError("Please enter both email and password.");
      return;
    }

    setLoading(true);
    try {
      const data = await apiRequest("/login", {
        method: "POST",
        body: { email: email.trim(), password },
      });
      if (!data?.jwtToken) {
        throw new Error("Invalid login response from server.");
      }
      onLoginSuccess(data.jwtToken);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <div className="auth-brand">
          <span className="brand-badge">LG4</span>
          <div>
            <h1>Mentor Allocation Portal</h1>
            <p>College Backend Fundamentals — Brief 10</p>
          </div>
        </div>

        <h2 className="auth-heading">Sign in to your account</h2>

        {notice && <div className="alert alert-info">{notice}</div>}
        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit} className="stack-form" noValidate>
          <div className="field">
            <label htmlFor="login-email">Email Address</label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              placeholder="name@college.edu"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={loading}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="login-password">Password</label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              placeholder="Minimum 8 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
            {loading ? "Signing in..." : "Login"}
          </button>
        </form>

        <div className="auth-footer">
          <span>New student or user?</span>
          <button type="button" className="link-btn" onClick={onGoRegister}>
            Create an account
          </button>
        </div>
      </div>
    </div>
  );
}
