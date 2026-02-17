import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/dashboard.css";  

const API_BASE = process.env.REACT_APP_API_BASE_URL || ""; // set this in your .env (e.g. http://coms-4020-031.class.las.iastate.edu:8080)


const money = (n) =>
  typeof n === "number"
    ? n.toLocaleString(undefined, { style: "currency", currency: "USD" })
    : "—";

function DetailedChart({ data, symbol, timePeriod, onTimePeriodChange }) {
  const [hoverIdx, setHoverIdx] = useState(null);

  if (!data || data.length < 2) {
    return (
      <div style={{ padding: "40px", textAlign: "center", color: "rgba(231,238,252,.55)" }}>
        <p>Chart data loading...</p>
      </div>
    );
  }

  const width = 700;
  const height = 280;
  const padding = { top: 20, right: 20, bottom: 46, left: 60 };
  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;

  const closes = data.map(d => Number(d.c)).filter(n => Number.isFinite(n));
  const min = Math.min(...closes);
  const max = Math.max(...closes);
  const range = max - min || 1;

  const coords = data.map((d, i) => {
    const x = padding.left + (i / (data.length - 1)) * chartWidth;
    const y = padding.top + chartHeight - ((Number(d.c) - min) / range) * chartHeight;
    return { i, x, y, t: d.t, c: Number(d.c) };
  });

  const points = coords.map(p => `${p.x},${p.y}`).join(" ");

  function onMove(e) {
    const rect = e.currentTarget.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;

    const clampedX = Math.max(padding.left, Math.min(width - padding.right, mouseX));
    const ratio = (clampedX - padding.left) / chartWidth;
    const idx = Math.round(ratio * (data.length - 1));

    setHoverIdx(Math.max(0, Math.min(data.length - 1, idx)));
  }

  function onLeave() {
    setHoverIdx(null);
  }

  const hover = hoverIdx != null ? coords[hoverIdx] : null;

  const firstPrice = coords[0].c;
  const lastPrice = coords[coords.length - 1].c;
  const priceChange = lastPrice - firstPrice;
  const isPositive = priceChange >= 0;

  const timePeriods = [
    { label: "1W", value: "1week" },
    { label: "1M", value: "1month" },
    { label: "1Y", value: "1year" },
    { label: "ALL", value: "all" }
  ];

  // x-axis ticks (5 ticks)
  const tickCount = 5;
  const xTicks = Array.from({ length: tickCount }, (_, k) => {
    const idx = Math.round((k / (tickCount - 1)) * (coords.length - 1));
    return coords[idx];
  });

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>{symbol}</h3>
        <div style={{ display: "flex", gap: 8 }}>
          {timePeriods.map((period) => (
            <button
              key={period.value}
              onClick={() => onTimePeriodChange(period.value)}
              className={timePeriod === period.value ? "tab active" : "tab"}
              style={{ padding: "6px 14px", fontSize: 13, margin: 0, minWidth: "auto" }}
            >
              {period.label}
            </button>
          ))}
        </div>
      </div>

      <div className={isPositive ? "pos" : "neg"} style={{ fontSize: 15, fontWeight: 600, marginBottom: 16 }}>
        {isPositive ? "+" : ""}
        {money(priceChange)} ({((priceChange / firstPrice) * 100).toFixed(2)}%)
      </div>

      <svg
        width={width}
        height={height}
        style={{ display: "block", margin: "0 auto" }}
        onMouseMove={onMove}
        onMouseLeave={onLeave}
      >
        {/* Y grid lines + labels */}
        {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
          const y = padding.top + chartHeight * (1 - ratio);
          return (
            <g key={ratio}>
              <line
                x1={padding.left}
                y1={y}
                x2={width - padding.right}
                y2={y}
                stroke="rgba(255,255,255,0.08)"
                strokeWidth="1"
              />
              <text
                x={padding.left - 10}
                y={y + 4}
                textAnchor="end"
                fill="rgba(231,238,252,0.5)"
                fontSize="11"
              >
                {money(min + range * ratio)}
              </text>
            </g>
          );
        })}

        {/* X axis ticks + labels */}
        {xTicks.map((p, idx) => {
          const label = new Date(p.t).toLocaleDateString(undefined, { month: "short", day: "numeric" });
          const yAxis = padding.top + chartHeight;
          return (
            <g key={idx}>
              <line
                x1={p.x}
                y1={yAxis}
                x2={p.x}
                y2={yAxis + 6}
                stroke="rgba(255,255,255,0.14)"
                strokeWidth="1"
              />
              <text
                x={p.x}
                y={yAxis + 20}
                textAnchor="middle"
                fill="rgba(231,238,252,0.45)"
                fontSize="11"
              >
                {label}
              </text>
            </g>
          );
        })}

        <defs>
          <linearGradient id="chartGradient" x1="0" x2="0" y1="0" y2="1">
            <stop
              offset="0%"
              stopColor={isPositive ? "rgba(53,208,127,.95)" : "rgba(255,107,107,.95)"}
              stopOpacity="0.3"
            />
            <stop
              offset="100%"
              stopColor={isPositive ? "rgba(53,208,127,.95)" : "rgba(255,107,107,.95)"}
              stopOpacity="0"
            />
          </linearGradient>
        </defs>

        <polygon
          points={`${padding.left},${padding.top + chartHeight} ${points} ${width - padding.right},${padding.top + chartHeight}`}
          fill="url(#chartGradient)"
        />

        <polyline
          points={points}
          fill="none"
          stroke={isPositive ? "rgba(53,208,127,.95)" : "rgba(255,107,107,.95)"}
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Hover crosshair */}
        {hover && (
          <>
            <line
              x1={hover.x}
              y1={padding.top}
              x2={hover.x}
              y2={padding.top + chartHeight}
              stroke="rgba(231,238,252,0.25)"
              strokeWidth="1"
            />
            <circle cx={hover.x} cy={hover.y} r="5" fill="rgba(231,238,252,0.9)" />
            <circle cx={hover.x} cy={hover.y} r="10" fill="rgba(231,238,252,0.12)" />
          </>
        )}
      </svg>

      {/* Tooltip (simple, below chart) */}
      {hover && (
        <div style={{ marginTop: 8, textAlign: "center", fontSize: 12, color: "rgba(231,238,252,.75)" }}>
          <span style={{ marginRight: 12 }}>
            {new Date(hover.t).toLocaleDateString()}
          </span>
          <span style={{ fontWeight: 700 }}>
            {money(hover.c)}
          </span>
        </div>
      )}
    </div>
  );
}


export default function BuySell() {
  const nav = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedStock, setSelectedStock] = useState(null);
  const [stockData, setStockData] = useState(null);
  const [chartData, setChartData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [orderType, setOrderType] = useState("buy"); 
  const [shares, setShares] = useState(1);
  const [orderMode, setOrderMode] = useState("shares"); 
  const [timePeriod, setTimePeriod] = useState("1month"); 
  const searchTimeout = useRef(null);

  // Auto-search as user types
  useEffect(() => {
    if (searchQuery.length < 1) {
      setSearchResults([]);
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

  // Fetch stock data when selected
  async function selectStock(symbol) {
    setSelectedStock(symbol);
    setSearchQuery("");
    setSearchResults([]);
    setLoading(true);
    setTimePeriod("1month"); // Reset to default time period

    try {
      // Fetch current snapshot & small history (use backend)
      await fetchSnapshotAndSetStockData(symbol);

      // Fetch chart data (from backend)
      await fetchChartData(symbol, "1month");
    } catch (error) {
      console.error("Error fetching stock data:", error);
    } finally {
      setLoading(false);
    }
  }

  // helper: map period to a numeric limit for backend
  function mapPeriodToLimit(period) {
    return period === "1week" ? 7
        : period === "1month" ? 30
        : period === "1year" ? 365
        : period === "all" ? 2000
        : 30;
  }

  /**
   * Fetch snapshot (latest price + change + volume) using backend bars endpoint.
   * We request 2 bars so we can compute today's change vs previous close.
   */
  async function fetchSnapshotAndSetStockData(symbol) {
    
    try {
      if (!symbol) return;

      const url = `${API_BASE}/api/market/bars?symbol=${encodeURIComponent(symbol)}&tf=1d&limit=2`;
      const res = await fetch(url);

      if (!res.ok) {
        console.warn("snapshot fetch failed", res.status, await res.text());
        setStockData(null);
        return;
      }
      const body = await res.json();
      const bars = Array.isArray(body?.data) ? body.data : [];

      if (!bars || bars.length === 0) {
        setStockData(null);
        return;
      }
      const sorted = [...bars].slice().sort((a, b) => new Date(a.t) - new Date(b.t));
      const latest = sorted[sorted.length - 1];
      const prev = sorted.length > 1 ? sorted[sorted.length - 2] : null;

      const price = Number(latest.c ?? latest.close ?? latest.Close);
      const prevPrice = prev ? Number(prev.c ?? prev.close ?? prev.Close) : null;
      const change = (prevPrice != null && Number.isFinite(prevPrice)) ? price - prevPrice : 0;
      const changePct = (prevPrice != null && Number.isFinite(prevPrice) && prevPrice !== 0) ? (change / prevPrice) * 100 : 0;
      const volume = Number(latest.v ?? latest.volume ?? latest.Volume) || null;

      setStockData({
        price,
        change,
        changePct,
        volume
      });
    } catch (err) {
      console.error("Error fetching snapshot:", err);
      setStockData(null);
    }
  }


  async function fetchChartData(symbol, period) {
    try {
      if (!symbol) return setChartData([]);

      const limit = mapPeriodToLimit(period);
      const url = `${API_BASE}/api/market/bars?symbol=${encodeURIComponent(symbol)}&tf=1d&limit=${limit}`;

      const res = await fetch(url);
      if (!res.ok) {
        console.error("Failed to fetch bars", res.status, await res.text());
        return setChartData([]);
      }

      const body = await res.json();
      const bars = Array.isArray(body?.data) ? body.data : [];

      // ensure ascending by date
      const sorted = [...bars].sort((a, b) => new Date(a.t) - new Date(b.t));

      setChartData(sorted); // ✅ keep date + close
    } catch (err) {
      console.error("Error fetching chart data:", err);
      setChartData([]);
    }
  }


  // Handle time period change
  function handleTimePeriodChange(period) {
    setTimePeriod(period);
    if (selectedStock) {
      fetchChartData(selectedStock, period);
    }
  }


  async function executeOrder() {
    if (!selectedStock || !stockData) {
      alert("Please select a stock first");
      return;
    }

    const qty = Number(shares);
    if (!Number.isFinite(qty) || qty <= 0) {
      alert("Enter a valid number of shares / amount.");
      return;
    }

    // ✅ Always use the same portfolio as Dashboard (by userId)
    const userId = localStorage.getItem("kcq_userId");
    if (!userId) {
      alert("Missing userId. Please log in again.");
      return;
    }

    const token = localStorage.getItem("kcq_token");
    const headers = {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };

    let portfolioId = localStorage.getItem("kcq_portfolioId");

    try {
      // If we don't already have a portfolioId cached, fetch THIS user's portfolio
      if (!portfolioId) {
        const pRes = await fetch(`${API_BASE}/portfolio/${encodeURIComponent(userId)}`, { headers });

        if (!pRes.ok) {
          const txt = await pRes.text();
          alert(`Could not load your portfolio (${pRes.status}): ${txt || "no body"}`);
          return;
        }

        const pDto = await pRes.json();
        portfolioId = pDto?.portfolioId;

        if (!portfolioId) {
          alert("No portfolioId returned for this user.");
          return;
        }

        localStorage.setItem("kcq_portfolioId", portfolioId);
      }
    } catch (err) {
      console.error("Error loading user portfolio:", err);
      alert("Error loading portfolio. See console.");
      return;
    }


    if (!portfolioId) {
      alert(
        "No portfolio found. Create a portfolio on the backend (or set kcq_portfolioId in localStorage) before executing trades."
      );
      return;
    }

    const payload = {
      portfolioId,
      ticker: selectedStock,
      quantity: qty,
      tradeType: orderType === "buy" ? "BUY" : "SELL",
    };


    try {
      const token = localStorage.getItem("kcq_token");
      const headers = {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      };

      const res = await fetch(`${API_BASE}/trade`, {
        method: "POST",
        headers,
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        let msg = `Server returned ${res.status}`;
        try {
          const body = await res.json();
          msg = body?.message || body?.detail || JSON.stringify(body);
        } catch (e) {
          const txt = await res.text();
          if (txt) msg = txt;
        }
        console.error("Trade failed:", res.status, msg);
        alert("Trade failed: " + msg);
        return;
      }

      let result = null;
      try { result = await res.json(); } catch (e) { /* maybe empty body */ }

      alert(`${orderType === "buy" ? "Buy" : "Sell"} order executed successfully!`);
      console.log("Trade response:", result);


    await fetchSnapshotAndSetStockData(selectedStock);
    await fetchChartData(selectedStock, timePeriod);
  } catch (err) {
    console.error("Error executing trade:", err);
    alert("Error executing trade. See console for details.");
  }
}

  const estimatedCost = stockData && orderMode === "shares" 
    ? stockData.price * shares 
    : shares;

  return (
    <div className="dashShell">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebarTop">
          <div className="logo">KittyCatQuant</div>
        </div>

        <div className="sideSearch">
          <input placeholder="Search stock or name" disabled />
          <div style={{ marginTop: 8, fontSize: 12, color: "rgba(231,238,252,.55)" }}>
            Historical data from backend · Delayed quotes
          </div>
        </div>

        <div className="sideNav">
          <div className="sideItem" onClick={() => nav("/dashboard")}>
            Portfolio
          </div>
          <div className="sideItem" onClick={() => nav("/dashboard")}>
            Watchlist
          </div>
          <div className="sideItem active">Buy and Sell</div>
          <div className="sideItem">Orders (soon)</div>
          <div className="sideItem">Predictions (soon)</div>
          <div className="sideItem">Settings (soon)</div>
        </div>

        <div className="sideBottom">
          <div className="sideItem" onClick={() => nav("/dashboard")}>
            Back to Dashboard
          </div>
        </div>
      </aside>

      <main className="main">
        <div style={{ marginBottom: 24, position: "relative" }}>
          <div style={{ position: "relative", maxWidth: 600 }}>
            <input
              type="text"
              style={{
                width: "100%",
                padding: "14px 16px",
                borderRadius: 12,
                border: "1px solid rgba(255,255,255,.10)",
                background: "rgba(0,0,0,.16)",
                color: "rgba(231,238,252,1)",
                fontSize: 15,
                outline: "none"
              }}
              placeholder="Search stocks by symbol or company name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={(e) => e.target.style.borderColor = "rgba(110,168,254,.55)"}
              onBlur={(e) => e.target.style.borderColor = "rgba(255,255,255,.10)"}
            />
            {isSearching && (
              <div style={{ position: "absolute", right: 16, top: "50%", transform: "translateY(-50%)", color: "rgba(231,238,252,.55)", fontSize: 13 }}>
                Searching...
              </div>
            )}
          </div>

          {searchResults.length > 0 && (
            <div 
              className="search-results-dropdown"
              style={{
                position: "absolute",
                top: "calc(100% + 8px)",
                left: 0,
                right: 0,
                maxWidth: 600,
                background: "#131729",
                border: "1px solid rgba(255,255,255,.08)",
                borderRadius: 12,
                maxHeight: 300,
                overflowY: "auto",
                zIndex: 100,
                boxShadow: "0 8px 24px rgba(0,0,0,.4)"
              }}
            >
              {searchResults.map((result) => (
                <div
                  key={result.symbol}
                  style={{
                    padding: "12px 16px",
                    cursor: "pointer",
                    borderBottom: "1px solid rgba(255,255,255,.04)",
                    background: "#131729"
                  }}
                  onClick={() => selectStock(result.symbol)}
                  onMouseEnter={(e) => e.currentTarget.style.background = "rgba(255,255,255,.06)"}
                  onMouseLeave={(e) => e.currentTarget.style.background = "#131729"}
                >
                  <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 2 }}>{result.symbol}</div>
                  <div style={{ fontSize: 13, color: "rgba(231,238,252,.65)" }}>{result.name}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        {selectedStock && (
          <div>
            {loading ? (
              <div style={{ textAlign: "center", padding: "60px 20px" }}>
                <div style={{ 
                  width: 40, 
                  height: 40, 
                  border: "3px solid rgba(255,255,255,.1)", 
                  borderTop: "3px solid rgba(53,208,127,.95)",
                  borderRadius: "50%",
                  margin: "0 auto 16px",
                  animation: "spin 1s linear infinite"
                }}></div>
                <p style={{ color: "rgba(231,238,252,.65)" }}>Loading {selectedStock} data...</p>
              </div>
            ) : (
              <>
                <div className="kpiRow" style={{ marginBottom: 20 }}>
                  <div className="kpiCard">
                    <div className="kpiLabel">Symbol</div>
                    <div style={{ fontSize: 32, fontWeight: 900, letterSpacing: ".2px" }}>{selectedStock}</div>
                  </div>

                  {stockData && (
                    <>
                      <div className="kpiCard">
                        <div className="kpiLabel">Current Price</div>
                        <div className="kpiValue">{money(stockData.price)}</div>
                      </div>

                      <div className="kpiCard">
                        <div className="kpiLabel">Today's Change</div>
                        <div className={`kpiValue ${stockData.change >= 0 ? "pos" : "neg"}`}>
                          {stockData.change >= 0 ? "+" : ""}{money(stockData.change)}
                        </div>
                        <div className="kpiSub">
                          {stockData.changePct?.toFixed(2)}% change
                        </div>
                      </div>
                    </>
                  )}
                </div>

                {stockData && (
                  <div className="kpiRow" style={{ marginBottom: 20 }}>
                    <div className="kpiCard">
                      <div className="kpiLabel">Today's High</div>
                      <div className="kpiValue" style={{ fontSize: 28 }}>
                        {stockData.price ? money(stockData.price * 1.02) : "—"}
                      </div>
                    </div>
                    <div className="kpiCard">
                      <div className="kpiLabel">Today's Low</div>
                      <div className="kpiValue" style={{ fontSize: 28 }}>
                        {stockData.price ? money(stockData.price * 0.98) : "—"}
                      </div>
                    </div>
                    <div className="kpiCard">
                      <div className="kpiLabel">Volume</div>
                      <div className="kpiValue" style={{ fontSize: 28 }}>
                        {stockData.volume ? stockData.volume.toLocaleString() : "—"}
                      </div>
                    </div>
                  </div>
                )}

                <div className="chartCard" style={{ marginBottom: 20 }}>
                  <DetailedChart 
                    data={chartData} 
                    symbol={selectedStock} 
                    timePeriod={timePeriod}
                    onTimePeriodChange={handleTimePeriodChange}
                  />
                  <div style={{ padding: "6px 2px 2px", color: "rgba(231,238,252,.55)", fontSize: 12, textAlign: "center" }}>
                    Historical data · Delayed quotes · Powered by backend
                  </div>
                </div>

                <div style={{
                  border: "1px solid rgba(255,255,255,.08)",
                  borderRadius: 16,
                  background: "rgba(255,255,255,.03)",
                  padding: "20px 24px",
                  marginBottom: 20
                }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20, paddingBottom: 16, borderBottom: "1px solid rgba(255,255,255,.08)" }}>
                    <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>
                      {orderType === "buy" ? "Buy" : "Sell"} {selectedStock}
                    </h2>
                    <div className="tabs" style={{ margin: 0 }}>
                      <div 
                        className={`tab ${orderType === "buy" ? "active" : ""}`}
                        onClick={() => setOrderType("buy")}
                      >
                        Buy
                      </div>
                      <div 
                        className={`tab ${orderType === "sell" ? "active" : ""}`}
                        onClick={() => setOrderType("sell")}
                      >
                        Sell
                      </div>
                    </div>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginBottom: 20 }}>
                    <div>
                      <div style={{ marginBottom: 12, fontSize: 13, color: "rgba(231,238,252,.65)", fontWeight: 600, textTransform: "uppercase", letterSpacing: ".05em" }}>
                        Order Type
                      </div>
                      <div className="tabs" style={{ margin: 0 }}>
                        <div 
                          className={`tab ${orderMode === "shares" ? "active" : ""}`}
                          onClick={() => setOrderMode("shares")}
                          style={{ flex: 1, textAlign: "center" }}
                        >
                          Shares
                        </div>
                        <div 
                          className={`tab ${orderMode === "dollars" ? "active" : ""}`}
                          onClick={() => setOrderMode("dollars")}
                          style={{ flex: 1, textAlign: "center" }}
                        >
                          Dollars
                        </div>
                      </div>
                    </div>

                    <div>
                      <div style={{ marginBottom: 12, fontSize: 13, color: "rgba(231,238,252,.65)", fontWeight: 600, textTransform: "uppercase", letterSpacing: ".05em" }}>
                        {orderMode === "shares" ? "Number of Shares" : "Amount in Dollars"}
                      </div>
                      <div style={{ display: "flex", gap: 8 }}>
                        <input
                          type="number"
                          value={shares}
                          onChange={(e) => setShares(Math.max(0, parseFloat(e.target.value) || 0))}
                          min="0"
                          step={orderMode === "shares" ? "1" : "0.01"}
                          style={{
                            flex: 1,
                            padding: "12px 14px",
                            borderRadius: 10,
                            border: "1px solid rgba(255,255,255,.10)",
                            background: "rgba(0,0,0,.16)",
                            color: "rgba(231,238,252,1)",
                            fontSize: 16,
                            fontWeight: 600,
                            outline: "none"
                          }}
                        />
                        <button 
                          className="btn"
                          onClick={() => setShares(s => Math.max(0, s - 1))}
                          style={{ padding: "12px 16px", minWidth: 40 }}
                        >
                          −
                        </button>
                        <button 
                          className="btn"
                          onClick={() => setShares(s => s + 1)}
                          style={{ padding: "12px 16px", minWidth: 40 }}
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>

                  <div style={{
                    background: "rgba(0,0,0,.16)",
                    borderRadius: 12,
                    padding: 16,
                    marginBottom: 20
                  }}>
                    <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", fontSize: 14, color: "rgba(231,238,252,.7)" }}>
                      <span>Market Price</span>
                      <span style={{ fontWeight: 600, color: "rgba(231,238,252,1)" }}>
                        {stockData ? money(stockData.price) : "—"}
                      </span>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", fontSize: 14, color: "rgba(231,238,252,.7)" }}>
                      <span>{orderMode === "shares" ? "Shares" : "Estimated Shares"}</span>
                      <span style={{ fontWeight: 600, color: "rgba(231,238,252,1)" }}>
                        {orderMode === "shares" 
                          ? shares 
                          : stockData ? (shares / stockData.price).toFixed(4) : "—"}
                      </span>
                    </div>
                    <div style={{ 
                      display: "flex", 
                      justifyContent: "space-between", 
                      padding: "12px 0 4px", 
                      fontSize: 15, 
                      fontWeight: 600,
                      borderTop: "1px solid rgba(255,255,255,.08)",
                      marginTop: 8
                    }}>
                      <span>Estimated {orderType === "buy" ? "Cost" : "Credit"}</span>
                      <span style={{ fontSize: 18 }}>{money(estimatedCost)}</span>
                    </div>
                  </div>

                  <button 
                    className="btn"
                    onClick={executeOrder}
                    disabled={shares <= 0}
                    style={{
                      width: "100%",
                      padding: "14px",
                      fontSize: 16,
                      fontWeight: 700,
                      background: orderType === "buy" ? "rgba(53,208,127,.95)" : "rgba(255,107,107,.95)",
                      border: "none",
                      borderRadius: 10,
                      cursor: shares <= 0 ? "not-allowed" : "pointer",
                      opacity: shares <= 0 ? 0.5 : 1
                    }}
                  >
                    Review {orderType === "buy" ? "Buy" : "Sell"} Order
                  </button>

                  <div style={{ marginTop: 12, textAlign: "center", fontSize: 12, color: "rgba(231,238,252,.55)", fontStyle: "italic" }}>
                    This is an educational platform. No real buy or sell transactions are executed.
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* Curent popular options but can change later */}
        {!selectedStock && (
          <div>
            <h2 style={{ fontSize: 24, fontWeight: 700, marginBottom: 16 }}>Popular Stocks</h2>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: 16 }}>
              {[
                { symbol: "AAPL", name: "Apple" },
                { symbol: "MSFT", name: "Microsoft" },
                { symbol: "GOOGL", name: "Alphabet" },
                { symbol: "AMZN", name: "Amazon" },
                { symbol: "NVDA", name: "NVIDIA" },
                { symbol: "TSLA", name: "Tesla" },
              ].map((stock) => (
                <div
                  key={stock.symbol}
                  className="kpiCard"
                  style={{ cursor: "pointer" }}
                  onClick={() => selectStock(stock.symbol)}
                  onMouseEnter={(e) => e.currentTarget.style.background = "rgba(255,255,255,.06)"}
                  onMouseLeave={(e) => e.currentTarget.style.background = "rgba(255,255,255,.03)"}
                >
                  <div className="kpiLabel">{stock.symbol}</div>
                  <div style={{ fontSize: 18, fontWeight: 700, marginTop: 4 }}>{stock.name}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        .btn {
          padding: 8px 14px;
          border-radius: 10px;
          border: 1px solid rgba(255,255,255,.10);
          background: rgba(255,255,255,.06);
          color: rgba(231,238,252,.9);
          cursor: pointer;
          font-size: 14px;
          font-weight: 600;
        }
        .btn:hover {
          background: rgba(255,255,255,.10);
        }
        .btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }
        
        /* Custom scrollbar for search results dropdown */
        .search-results-dropdown::-webkit-scrollbar {
          width: 8px;
        }
        .search-results-dropdown::-webkit-scrollbar-track {
          background: rgba(0,0,0,.2);
          border-radius: 0 12px 12px 0;
        }
        .search-results-dropdown::-webkit-scrollbar-thumb {
          background: rgba(255,255,255,.15);
          border-radius: 4px;
        }
        .search-results-dropdown::-webkit-scrollbar-thumb:hover {
          background: rgba(255,255,255,.25);
        }
      `}</style>
    </div>
  );
}
