import { Outlet, useNavigate, useLocation } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import AppLogo from "./AppLogo";
import ChatbotDrawer from "../components/ChatbotDrawer";

const API_BASE = process.env.REACT_APP_API_BASE_URL

export default function DashboardLayout({ logout, identifier }) {
  const nav = useNavigate();
  const location = useLocation();

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [learnMode, setLearnMode] = useState(false);
  const searchTimeout = useRef(null);

  const path = location.pathname.toLowerCase();
  const hideChatFab = path.startsWith("/chat");

  const isActive = (p) => path === p.toLowerCase();

  useEffect(() => {
    const query = searchQuery.trim().toLowerCase();

    if (!query) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    if (searchTimeout.current) clearTimeout(searchTimeout.current);

    searchTimeout.current = setTimeout(async () => {
      setIsSearching(true);
      try {
        const response = await fetch(`${API_BASE}/api/symbols`);
        if (!response.ok) throw new Error("Failed to fetch stocks");

        const data = await response.json();

        const filteredResults = (Array.isArray(data) ? data : [])
          .filter(
            (stock) =>
              stock.ticker.toLowerCase().includes(query) ||
              stock.name.toLowerCase().includes(query)
          )
          .map((stock) => ({
            symbol: stock.ticker,
            name: stock.name,
          }))
          .slice(0, 10);

        setSearchResults(filteredResults);
      } catch (error) {
        console.error("Search error:", error);
        setSearchResults([]);
      } finally {
        setIsSearching(false);
      }
    }, 300);

    return () => {
      if (searchTimeout.current) clearTimeout(searchTimeout.current);
    };
  }, [searchQuery]);

  const handleSelectStock = (symbol) => {
    setSearchQuery(symbol);
    setSearchResults([]);
    nav("/buysell");
  };

  return (
    <div className="dashShell">
      <aside className="sidebar">
        <div className="sidebarTop">
          <AppLogo />
        </div>

        <div className="sideSearch" style={{ position: "relative" }}>
          <input
            placeholder="Search stock or name"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && searchResults.length > 0) {
                handleSelectStock(searchResults[0].symbol);
              }
            }}
          />

          {isSearching && (
            <div style={{ marginTop: 8, fontSize: 12, color: "rgba(231,238,252,.55)" }}>
              Searching...
            </div>
          )}

          {!isSearching && searchQuery.trim().length > 0 && searchResults.length > 0 && (
            <div
              style={{
                marginTop: 8,
                background: "#172235",
                border: "1px solid rgba(255,255,255,.08)",
                borderRadius: 12,
                overflow: "hidden",
              }}
            >
              {searchResults.map((stock) => (
                <div
                  key={stock.symbol}
                  onMouseDown={() => handleSelectStock(stock.symbol)}
                  style={{
                    padding: "10px 12px",
                    cursor: "pointer",
                    borderBottom: "1px solid rgba(255,255,255,.06)",
                  }}
                >
                  <div style={{ fontWeight: 700, color: "#e7eefc" }}>{stock.symbol}</div>
                  <div style={{ fontSize: 12, color: "rgba(231,238,252,.7)" }}>{stock.name}</div>
                </div>
              ))}
            </div>
          )}

          {!isSearching && searchQuery.trim().length > 0 && searchResults.length === 0 && (
            <div style={{ marginTop: 8, fontSize: 12, color: "rgba(231,238,252,.55)" }}>
              No matches found
            </div>
          )}

          <div style={{ marginTop: 8, fontSize: 12, color: "rgba(231,238,252,.55)" }}>
            Massive plan: delayed + rate-limited updates
          </div>
        </div>

        <div className="sideNav">
          <div className={`sideItem ${isActive("/dashboard") ? "active" : ""}`} onClick={() => nav("/dashboard")}>
            Portfolio
          </div>

          <div className={`sideItem ${isActive("/watchlist") ? "active" : ""}`} onClick={() => nav("/watchlist")}>
            Watchlist
          </div>

          <div className={`sideItem ${isActive("/buysell") ? "active" : ""}`} onClick={() => nav("/BuySell")}>
            Buy and Sell
          </div>

          <div className={`sideItem ${isActive("/stocknews") ? "active" : ""}`} onClick={() => nav("/stocknews")}>
            Stock News
          </div>

          <div className={`sideItem ${isActive("/chat") ? "active" : ""}`} onClick={() => nav("/chat")}>
            KittySayYouDo
          </div>

          <div className={`sideItem ${isActive("/settings") ? "active" : ""}`} onClick={() => nav("/settings")}>
            Settings
          </div>
        </div>

        <div className="sideUtility">
          <button
            type="button"
            className={`learnModePill ${learnMode ? "on" : ""}`}
            onClick={() => setLearnMode((v) => !v)}
          >
            <span className="learnModeDot" />
            <span className="learnModeLabel">Learn Mode</span>
            <span className="learnModeState">{learnMode ? "On" : "Off"}</span>
          </button>
        </div>

        <div className="sideBottom">
          <div className="sideItem" onClick={logout}>Log out</div>
          <div style={{ padding: "10px 12px", color: "rgba(231,238,252,.55)", fontSize: 12 }}>
            Signed in as <strong>{identifier}</strong>
          </div>
        </div>
      </aside>

      <main className={`dashContent ${hideChatFab ? "noScroll noGutter" : ""}`}>
        <Outlet context={{ searchQuery, setSearchQuery, learnMode, setLearnMode }} />
      </main>

      {!hideChatFab && <ChatbotDrawer />}
    </div>
  );
}