import { Outlet, useNavigate, useLocation } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import AppLogo from "./AppLogo";
import ChatbotDrawer from "../components/ChatbotDrawer";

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
    if (searchQuery.trim().length < 1) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    if (searchTimeout.current) clearTimeout(searchTimeout.current);

    searchTimeout.current = setTimeout(async () => {
      setIsSearching(true);
      try {
        const mockResults = [
          { symbol: "AAPL", name: "Apple Inc." },
          { symbol: "MSFT", name: "Microsoft Corporation" },
          { symbol: "GOOGL", name: "Alphabet Inc." },
          { symbol: "AMZN", name: "Amazon.com Inc." },
          { symbol: "NVDA", name: "NVIDIA Corporation" },
          { symbol: "TSLA", name: "Tesla Inc." },
          { symbol: "META", name: "Meta Platforms Inc." },
          { symbol: "BRK.B", name: "Berkshire Hathaway Inc." },
          { symbol: "JPM", name: "JPMorgan Chase & Co." },
          { symbol: "V", name: "Visa Inc." },
        ].filter(
          (stock) =>
            stock.symbol.toLowerCase().includes(searchQuery.toLowerCase()) ||
            stock.name.toLowerCase().includes(searchQuery.toLowerCase())
        );

        setSearchResults(mockResults);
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
                  onClick={() => handleSelectStock(stock.symbol)}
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