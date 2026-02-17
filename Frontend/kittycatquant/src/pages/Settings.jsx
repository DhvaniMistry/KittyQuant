import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/dashboard.css";

const API_BASE = process.env.REACT_APP_API_BASE_URL || "";

export default function Settings() {
  const nav = useNavigate();

  const identifier = localStorage.getItem("kcq_identifier") || "demo";
  const userId = localStorage.getItem("kcq_userId") || ""; // optional: store this after login if you have it
  const token = localStorage.getItem("kcq_token") || "";

  // Watchlist stored locally (comma-separated tickers)
  const initialWatchlist = useMemo(() => {
    const raw = localStorage.getItem("kcq_watchlist");
    if (!raw) return "AAPL,MSFT,NVDA";
    return raw;
  }, []);

  const [watchlistText, setWatchlistText] = useState(initialWatchlist);
  const [status, setStatus] = useState(null); // { ok: boolean, label: string, details?: string }
  const [loading, setLoading] = useState(false);

  function normalizeWatchlist(input) {
    return input
      .split(",")
      .map((s) => s.trim().toUpperCase())
      .filter(Boolean)
      .filter((v, i, arr) => arr.indexOf(v) === i)
      .join(",");
  }

  function saveWatchlist() {
    const norm = normalizeWatchlist(watchlistText);
    setWatchlistText(norm);
    localStorage.setItem("kcq_watchlist", norm);
    setStatus({ ok: true, label: "Saved watchlist", details: norm });
  }

  function logout() {
    localStorage.removeItem("kcq_logged_in");
    localStorage.removeItem("kcq_identifier");
    localStorage.removeItem("kcq_token");
    localStorage.removeItem("kcq_userId");
    nav("/login");
  }

  function clearLocalData() {
    const keep = ["kcq_logged_in", "kcq_identifier", "kcq_token", "kcq_userId"];
    const snapshot = {};
    keep.forEach((k) => (snapshot[k] = localStorage.getItem(k)));

    localStorage.clear();

    keep.forEach((k) => {
      if (snapshot[k] != null) localStorage.setItem(k, snapshot[k]);
    });

    setStatus({ ok: true, label: "Cleared local app data", details: "Kept login keys only." });
  }

  async function testEndpoint(path, opts) {
    if (!API_BASE) {
      setStatus({
        ok: false,
        label: "API base URL is not set",
        details: "Set REACT_APP_API_BASE_URL in your .env (and restart frontend).",
      });
      return;
    }

    setLoading(true);
    setStatus(null);
    try {
      const res = await fetch(`${API_BASE}${path}`, {
        method: "GET",
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...(opts?.headers || {}),
        },
      });

      const text = await res.text(); // show raw body even if not JSON
      setStatus({
        ok: res.ok,
        label: `${path} → ${res.status}`,
        details: text || "(empty body)",
      });
    } catch (e) {
      setStatus({
        ok: false,
        label: `${path} → network error`,
        details: String(e?.message || e),
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="dashShell">
      {/* Sidebar (matches your other pages) */}
      <aside className="sidebar">
        <div className="sidebarTop">
          <div className="logo">KittyCatQuant</div>
        </div>

        <div className="sideNav">
          <div className="sideItem" onClick={() => nav("/dashboard")}>Portfolio</div>
          <div className="sideItem" onClick={() => nav("/dashboard")}>Watchlist</div>
          <div className="sideItem" onClick={() => nav("/buysell")}>Buy and Sell</div>
          <div className="sideItem">Orders (soon)</div>
          <div className="sideItem">Predictions (soon)</div>
          {/* <div className="sideItem active">Settings</div> */}
          <div className="sideItem" onClick={() => nav("/setting")}>Settings</div>
        </div>

        <div className="sideBottom">
          <div className="sideItem" onClick={() => nav("/dashboard")}>Back to Dashboard</div>
        </div>
      </aside>

      <main className="main">
        <h2 style={{ marginTop: 0 }}>Settings</h2>

        <div className="kpiRow" style={{ marginBottom: 20 }}>
          <div className="kpiCard">
            <div className="kpiLabel">Signed in as</div>
            <div className="kpiValue" style={{ fontSize: 22 }}>{identifier}</div>
            <div className="kpiSub">localStorage: kcq_identifier</div>
          </div>

          <div className="kpiCard">
            <div className="kpiLabel">API Base URL</div>
            <div className="kpiValue" style={{ fontSize: 14, wordBreak: "break-all" }}>
              {API_BASE || "— (not set)"}
            </div>
            <div className="kpiSub">REACT_APP_API_BASE_URL</div>
          </div>

          <div className="kpiCard">
            <div className="kpiLabel">User ID</div>
            <div className="kpiValue" style={{ fontSize: 14, wordBreak: "break-all" }}>
              {userId || "— (not stored)"}
            </div>
            <div className="kpiSub">Optional: store after login</div>
          </div>
        </div>

        <div className="chartCard" style={{ padding: 16, marginBottom: 16 }}>
          <div style={{ fontWeight: 800, marginBottom: 8 }}>Watchlist defaults</div>
          <div style={{ color: "rgba(231,238,252,.65)", fontSize: 12, marginBottom: 10 }}>
            Comma-separated tickers (saved locally). Example: AAPL,MSFT,NVDA
          </div>
          <input
            value={watchlistText}
            onChange={(e) => setWatchlistText(e.target.value)}
            style={{
              width: "100%",
              padding: "12px 14px",
              borderRadius: 10,
              border: "1px solid rgba(255,255,255,.10)",
              background: "rgba(0,0,0,.16)",
              color: "rgba(231,238,252,1)",
              fontSize: 14,
              outline: "none",
              marginBottom: 10,
            }}
          />
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button className="btn" onClick={saveWatchlist}>Save watchlist</button>
            <button className="btn" onClick={() => setWatchlistText("AAPL,MSFT,NVDA")}>Reset to default</button>
          </div>
        </div>

        <div className="chartCard" style={{ padding: 16, marginBottom: 16 }}>
          <div style={{ fontWeight: 800, marginBottom: 8 }}>Backend checks</div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button className="btn" disabled={loading} onClick={() => testEndpoint("/users")}>
              {loading ? "Testing…" : "Test GET /users"}
            </button>
            <button className="btn" disabled={loading} onClick={() => testEndpoint("/portfolio")}>
              {loading ? "Testing…" : "Test GET /portfolio"}
            </button>
            <button
              className="btn"
              disabled={loading || !userId}
              onClick={() => testEndpoint(`/portfolio/${userId}`)}
              title={!userId ? "Store kcq_userId to enable" : ""}
            >
              {loading ? "Testing…" : "Test GET /portfolio/{userId}"}
            </button>
          </div>

          {status && (
            <div style={{ marginTop: 12 }}>
              <div
                style={{
                  fontWeight: 800,
                  color: status.ok ? "rgba(53,208,127,.95)" : "salmon",
                  marginBottom: 6,
                }}
              >
                {status.label}
              </div>
              <pre
                style={{
                  whiteSpace: "pre-wrap",
                  wordBreak: "break-word",
                  background: "rgba(0,0,0,.18)",
                  border: "1px solid rgba(255,255,255,.10)",
                  borderRadius: 10,
                  padding: 12,
                  color: "rgba(231,238,252,.85)",
                  fontSize: 12,
                  margin: 0,
                  maxHeight: 260,
                  overflow: "auto",
                }}
              >
                {status.details}
              </pre>
            </div>
          )}
        </div>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button className="btn" onClick={clearLocalData}>Clear local data</button>
          <button className="btn" onClick={logout}>Log out</button>
        </div>
      </main>
    </div>
  );
}
