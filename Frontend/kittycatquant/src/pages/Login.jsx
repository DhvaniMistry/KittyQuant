import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

export default function Login() {
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  function onSubmit(e) {
    e.preventDefault();
    if (!email || !password) return alert("Please enter email and password.");

    localStorage.setItem("kcq_logged_in", "true");
    localStorage.setItem("kcq_email", email);
    nav("/dashboard");
  }

  return (
    <div className="authWrap">
      <div className="card authCard">
        <h2>Welcome back</h2>
        <p className="sub">Log in to continue your KittyCatQuant simulation.</p>

        <form onSubmit={onSubmit}>
          <div className="field">
            <label>Email</label>
            <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@school.edu" />
          </div>
          <div className="field">
            <label>Password</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
          </div>

          <div className="row" style={{ marginTop: 14 }}>
            <button className="btn btnPrimary" type="submit">Login</button>
            <span className="sub" style={{ margin: 0 }}>
              New here? <Link to="/signup">Create an account</Link>
            </span>
          </div>
        </form>
      </div>
    </div>
  );
}
