import "./App.css";
import { BrowserRouter, Routes, Route, Navigate, Link, useNavigate } from "react-router-dom";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Dashboard from "./pages/Dashboard";
import { useState } from "react";
import ProtectedRoute from "./components/ProtectedRoute";


function NavBar() {
  const nav = useNavigate();
  const loggedIn = localStorage.getItem("kcq_logged_in") === "true";
  const email = localStorage.getItem("kcq_email");

  const [openSidebar, setOpenSidebar] = useState(false);
  const [openAccount, setOpenAccount] = useState(false);

  function logout() {
    localStorage.removeItem("kcq_logged_in");
    localStorage.removeItem("kcq_email");
    nav("/login");
  }

  return (
    <>
      {/* Sidebar */}
      {openSidebar && (
        <>
          <div className="sidebarOverlay" onClick={() => setOpenSidebar(false)} />
          <div className="sidebar">
            <div>
              <h3>KittyCatQuant</h3>
              <p className="sub">
                A stock market simulation platform for learning and experimentation.
              </p>
            </div>

            <ul>
              <li>📈 Simulated market prices</li>
              <li>💰 Virtual starting cash</li>
              <li>🧪 Risk-free trading</li>
              <li>📊 Portfolio tracking</li>
              <li>⏱ Real-time feel (mock)</li>
            </ul>

            <button className="btn" onClick={() => setOpenSidebar(false)}>
              Close
            </button>
          </div>
        </>
      )}

      {/* // Static bar for searching individual stocks
      // Page will then reflect the searched company, debating on whether to suggest names based on input for now  */}
        <>
          <div className="sidebar">
            <div>
              <h3>KittyCatQuant</h3>
              <p className="sub">
                A stock market simulation platform for learning and experimentation.
              </p>
            </div>

            <ul>
              <li>📈 Simulated market prices</li>
              <li>💰 Virtual starting cash</li>
              <li>🧪 Risk-free trading</li>
              <li>📊 Portfolio tracking</li>
              <li>⏱ Real-time feel (mock)</li>
            </ul>
          </div>
        </>

      {/* Top Nav */}
      <div className="nav">
        <div className="container navInner">
          <div className="row" style={{ gap: 10 }}>
            {loggedIn && (
              <div
                className="iconBtn"
                title="Menu"
                onClick={() => setOpenSidebar(true)}
              >
                ☰
              </div>
            )}
            <div className="brand">
              <span>KittyCatQuant</span>
              {/* <span className="badge">Stock Sim</span> */}
            </div>
          </div>

          <div style={{ position: "relative" }}>
            {loggedIn ? (
              <>
                <div
                  className="iconBtn"
                  title="Account"
                  onClick={() => setOpenAccount((o) => !o)}
                >
                  😻
                </div>

                {openAccount && (
                  <div className="accountMenu">
                    <p>Signed in as</p>
                    <strong>{email}</strong>
                    <div style={{ marginTop: 12 }}>
                      <button className="btn btnPrimary" type="submit" onClick={logout}>
                        Logout
                      </button>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="row" style={{ gap: 10 }}>
                <Link className="btn" to="/login">Login</Link>
                <Link className="btn btnPrimary" to="/signup">Sign up</Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <NavBar />
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>}/>
      </Routes>
    </BrowserRouter>
  );
}
