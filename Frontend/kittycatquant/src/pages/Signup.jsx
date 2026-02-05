import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

export default function Signup() {
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");

  function onSubmit(e) {
    e.preventDefault();

    if (!email || !password) return alert("Please enter email and password");
    if (password !== confirm) return alert("Passwords do not match");

    // Mock signup: store credentials locally (for demo only)
    localStorage.setItem("kcq_user_email", email);
    localStorage.setItem("kcq_user_password", password);

    alert("Signup successful! Please login.");
    nav("/login");
  }

  return (
    <div className="authWrap">
      <div className="card authCard">
      <h2>Sign Up</h2>
      <form onSubmit={onSubmit} style={{ display: "grid", gap: 12 }}>
        <input
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <input
          placeholder="Password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <input
          placeholder="Confirm password"
          type="password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
        />
        <button className="btn btnPrimary" type="submit">Create Account</button>
      </form>

      {/* <p style={{ marginTop: 12 }}>
        Have an account? <Link to="/login">Login</Link>
      </p> */}
    </div>
    </div>
  );
}
