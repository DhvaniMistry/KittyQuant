import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";

const API_BASE = process.env.REACT_APP_API_BASE_URL || "";

export default function Login() {
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();

    if (!identifier || !password) {
      alert("Enter username/email and password");
      return;
    }

    try {
      setLoading(true);

      const payload = identifier.includes("@")
        ? { email: identifier, password }
        : { username: identifier, password };

      const { data } = await axios.post(
        `${API_BASE}/auth/login`,
        payload,
        { headers: { "Content-Type": "application/json" } }
      );

      const uid =
        data?.userId ??
        data?.id ??
        data?.user?.userId ??
        data?.user?.id;

      if (!uid) {
        alert("Login succeeded but no userId returned.");
        return;
      }

      localStorage.setItem("kcq_logged_in", "true");
      localStorage.setItem("kcq_identifier", identifier);
      localStorage.setItem("kcq_userId", String(uid));

      if (data?.token) {
        localStorage.setItem("kcq_token", data.token);
      }

      navigate("/dashboard");
    } catch (err) {
      const message =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        "Login failed. Check credentials and try again.";
      alert(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="authWrap">
      <div className="card authCard">
        <h2>Welcome back</h2>
        <p className="sub">
          Log in to continue your KittyCatQuant simulation.
        </p>

        <form onSubmit={onSubmit}>
          <div className="field">
            <label>Username or Email</label>
            <input
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="username or email"
              autoComplete="username"
            />
          </div>

          <div className="field">
            <label>Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete="current-password"
            />
          </div>

          <div className="row" style={{ marginTop: 14 }}>
            <button
              className="btn btnPrimary"
              type="submit"
              disabled={loading}
            >
              {loading ? "Logging in..." : "Login"}
            </button>

            <span className="sub" style={{ margin: 0 }}>
              New here? <Link to="/signup">Create an account</Link>
            </span>
          </div>
        </form>
      </div>
    </div>
  );
}
