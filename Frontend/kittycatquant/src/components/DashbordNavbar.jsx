import { Outlet, useNavigate } from "react-router-dom";
import { useState } from "react";
import axios from "axios";

// API
const API_BASE = process.env.REACT_APP_API_BASE_URL;

export default function DashboardLayout({ logout, identifier }) {
  const nav = useNavigate();

  const [searchTerm, setSearchTerm] = useState("");
  const [results, setResults] = useState([]);
  const [showResults, setShowResults] = useState(false);

  const handleSearch = async (value) => {
    setSearchTerm(value); // Value needs to be eact, EX: "APPL" 

    if (!value) {
      setResults([]);
      setShowResults(false);
      return;
    }
    try {
      const res = await axios.get(
        `${API_BASE}/api/market/bars?symbol=${value}&timeframe=1D`
      );
      if (res.data?.symbol) {
        setResults([res.data.symbol]);
      } else {
        setResults([]);
      }

      setShowResults(true);

    } catch (err) {
      console.error("Search failed:", err);
      setResults([]);
    }
  };

  const handleSelect = (symbol) => {
    console.log("Selected:", symbol);

    setShowResults(false);
    setSearchTerm(symbol);
  };

  return (
    <div className="dashShell">
      <aside className="sidebar">
        <div className="sidebarTop">
          <div className="logo">KittyCatQuant</div>
        </div>

        <div className="sideSearch">

          {/* SEARCH INPUT */}
          <input
            placeholder="Search stock or name"
            value={searchTerm}
            onChange={(e) => handleSearch(e.target.value)}
          />

          {/* RESULTS DROPDOWN */}
          {showResults && results.length > 0 && (
            <div className="searchResults">
              {results.map((symbol, index) => (
                <div
                  key={index}
                  className="searchResultItem"
                  onClick={() => handleSelect(symbol)}
                  style={{
                    padding: "6px",
                    cursor: "pointer",
                    background: "rgba(255,255,255,0.05)",
                    marginTop: "4px"
                  }}
                >
                  {symbol}
                </div>
              ))}
            </div>
          )}

          <div
            style={{
              marginTop: 8,
              fontSize: 12,
              color: "rgba(231,238,252,.55)"
            }}
          >
          </div>

        </div>

        <div className="sideNav">
          <div className="sideItem" onClick={() => nav("/")}>
            Portfolio
          </div>

          <div className="sideItem" onClick={() => nav("/watchlist")}>
            Watchlist
          </div>

          <div className="sideItem" onClick={() => nav("/BuySell")}>
            Buy and Sell
          </div>

          <div className="sideItem">Orders (soon)</div>
          <div className="sideItem">Predictions (soon)</div>
          <div className="sideItem">Settings (soon)</div>
        </div>

        <div className="sideBottom">
          <div className="sideItem" onClick={logout}>
            Log out
          </div>

          <div
            style={{
              padding: "10px 12px",
              color: "rgba(231,238,252,.55)",
              fontSize: 12
            }}
          >
            Signed in as <strong>{identifier}</strong>
          </div>
        </div>

      </aside>

      <main className="dashContent">
        <Outlet />
      </main>
    </div>
  );
}
