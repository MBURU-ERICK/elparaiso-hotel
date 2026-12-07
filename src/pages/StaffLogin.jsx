
import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { staffApi } from "../services/staffApi";
import "../styles/staff.css";
import "../styles/staff-refresh.css";
import "../styles/staff-workspace.css";

export default function StaffLogin() {
  const navigate = useNavigate();
  const { state } = useLocation();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (loading) return;
    setError("");
    setLoading(true);

    try {
      await staffApi.login(username, password);
      navigate(/^\/staff\/(?!login(?:[/?]|$))/.test(state?.returnTo || "") ? state.returnTo : "/staff/dashboard", { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="staff-sign-in">
      <form onSubmit={handleSubmit} className="staff-login-card">
        <img className="staff-sign-in-logo" src="/images/editorial/logo-320.webp" alt="Elparaiso Hospitality" width="64" height="64" />
        <h1>Staff sign-in</h1>
        <p>Access the Elparaiso Hotel and Caanan Resort workspace.</p>

        {state?.expired && <p role="status">Your staff session expired. Sign in to continue.</p>}
        {error && <div role="alert">{error}</div>}

        <label htmlFor="staff-username">Username</label>
        <input
          id="staff-username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          autoComplete="username"
          required
        />

        <label htmlFor="staff-password">Password</label>
        <input
          id="staff-password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          required
        />

        <button type="submit" disabled={loading}>
          {loading ? "Signing in..." : "Sign in"}
        </button>
        <Link to="/">Back to the guest website</Link>
      </form>
    </main>
  );
}
