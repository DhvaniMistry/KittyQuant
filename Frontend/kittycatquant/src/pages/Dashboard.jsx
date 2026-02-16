import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/dashboard.css";
import PriceChart from "../components/PriceChart";
import axios from "axios";
import { getSnapshots, getChartCandles } from "../api/massive";

// API
const API_BASE = process.env.REACT_APP_API_BASE_URL;
const SYMBOLS = ["AAPL", "GOOGL", "NVDA", "TSLA", "MSFT", "AMZN"];

const money = (n) =>
  typeof n === "number"
    ? n.toLocaleString(undefined, { style: "currency", currency: "USD" })
    : "—";

export default function Dashboard() {
  const nav = useNavigate();
  const identifier = localStorage.getItem("kcq_identifier") || "demo";

  // Keep these small because Massive Basic is rate-limited
  const WATCHLIST = useMemo(() => SYMBOLS, []);
  const CHART_SYMBOL = "SPY";

  const [tab, setTab] = useState("portfolio"); // "portfolio" | "watchlist"

  // Market data state
  const [quotes, setQuotes] = useState([]); // [{symbol, price, change, changePct, updatedAt}]
  const [chartCloses, setChartCloses] = useState([]); // [number, number, ...]
  const [quotesLoading, setQuotesLoading] = useState(true);
  const [chartLoading, setChartLoading] = useState(true);
  const [error, setError] = useState(null);

  const [lastUpdatedQuotes, setLastUpdatedQuotes] = useState(null);
  const [lastUpdatedChart, setLastUpdatedChart] = useState(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);


  const [cash, setCash] = useState(100000);
  const [holdings, setHoldings] = useState([]);

  // Timers (so we can stop refreshing when leaving dashboard)
  const quotesTimer = useRef(null);
  const chartTimer = useRef(null);

  // --- Helpers ---
  const priceMap = useMemo(() => {
    const m = new Map();
    quotes.forEach((q) => m.set(q.symbol, q));
    return m;
  }, [quotes]);

  const holdingsValue = useMemo(() => {
    return holdings.reduce((sum, h) => {
      const q = priceMap.get(h.symbol);
      const price = q?.price;
      if (typeof price !== "number") return sum;
      return sum + price * h.shares;
    }, 0);
  }, [holdings, priceMap]);

  const totalValue = cash + holdingsValue;

  async function searchCompanies(term) {
  setSearchTerm(term);
  if (!term) {
    setSearchResults([]);
    return;
  }
  try {
    setSearchLoading(true);
    const res = await axios.get(
      `${API_BASE}/api/market/bars?symbol=${term}&timeframe=1D`
    );
    setSearchResults(res.data || []);
    } catch (err) {
      console.error(err);
      setSearchResults([]);
    } finally {
      setSearchLoading(false);
    }
  }

  async function refreshQuotes() {
    try {
      setQuotesLoading(true);
      setError(null);

      const results = await Promise.all(
        WATCHLIST.map(async (symbol) => {
          const res = await axios.get(
            `${API_BASE}/api/market/bars?symbol=${symbol}&timeframe=1D`
          );
          const latest = res.data?.data?.slice(-1)[0];
          return {
            symbol,
            price: latest?.c ?? null,
            change: latest ? latest.c - latest.o : null,
            changePct: latest ? ((latest.c - latest.o) / latest.o) * 100 : null,
            updatedAt: latest?.t ?? null
          };
        })
      );
      setQuotes(results);
      setLastUpdatedQuotes(new Date());
    }

    catch (err) {
      console.error(err);
      setError(err);
    }
    finally {
      setQuotesLoading(false);
    }
  }

  async function refreshChart() {
    try {
      setChartLoading(true);
      setError(null);
      const closes = await getChartCandles(CHART_SYMBOL);
      setChartCloses(Array.isArray(closes) ? closes : []);
      setLastUpdatedChart(new Date());
    } catch (e) {
      console.error(e);
      setError(e);
    } finally {
      setChartLoading(false);
    }
  }

  async function fetchPortfolio() {
    try {
      const res = await axios.get(
        `${API_BASE}/portfolio/${identifier}`
      );
      const backendHoldings = res.data?.holdings ?? [];
      const formatted = backendHoldings.map(h => ({
        symbol: h.ticker,
        shares: h.quantity,
        avgCost: h.avgBuyPrice

      }));
      setHoldings(formatted);
      setCash(res.data?.cashBalance ?? 0);
    }

    catch (err) {
      console.error(err);
    }
  }

  useEffect(() => {
    // initial load
    refreshQuotes();
    refreshChart();
    fetchPortfolio(); 

    // Quotes: every 90 seconds (safe for rate limits if watchlist is small)
    quotesTimer.current = setInterval(refreshQuotes, 90_000);

    // Chart: every 10 minutes
    chartTimer.current = setInterval(refreshChart, 600_000);

    // cleanup when leaving dashboard
    return () => {
      if (quotesTimer.current) clearInterval(quotesTimer.current);
      if (chartTimer.current) clearInterval(chartTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function logout() {
    localStorage.removeItem("kcq_logged_in");
    localStorage.removeItem("kcq_identifier");
    localStorage.removeItem("kcq_token");
    nav("/login");
  }

  // --- UI helpers ---
  function pctText(n) {
    if (typeof n !== "number") return "—";
    const sign = n >= 0 ? "+" : "";
    return `${sign}${n.toFixed(2)}%`;
  }

  // Build a portfolio table view using live-ish quotes
  const portfolioRows = useMemo(() => {
    return holdings.map((h) => {
      const q = priceMap.get(h.symbol);
      const price = q?.price;
      const value = typeof price === "number" ? price * h.shares : null;

      const costBasis = h.avgCost * h.shares;
      const ret = typeof value === "number" ? value - costBasis : null;
      const retPct = typeof value === "number" ? (ret / costBasis) * 100 : null;

      return {
        symbol: h.symbol,
        shares: h.shares,
        value,
        price,
        today: q?.change ?? null,
        todayPct: q?.changePct ?? null,
        ret,
        retPct,
      };
    });
  }, [holdings, priceMap]);

  // Mock buy/sell (no backend)
  function buy(symbol) {
    const q = priceMap.get(symbol);
    const price = q?.price;
    if (typeof price !== "number") return alert("No price available yet.");
    if (cash < price) return alert("Not enough cash.");

    setCash((c) => c - price);
    setHoldings((prev) => {
      const existing = prev.find((h) => h.symbol === symbol);
      if (!existing) return [...prev, { symbol, shares: 1, avgCost: price }];
      // naive avg cost update
      const newShares = existing.shares + 1;
      const newAvg =
        (existing.avgCost * existing.shares + price) / newShares;
      return prev.map((h) =>
        h.symbol === symbol ? { ...h, shares: newShares, avgCost: newAvg } : h
      );
    });
  }

  function sell(symbol) {
    const q = priceMap.get(symbol);
    const price = q?.price;
    if (typeof price !== "number") return alert("No price available yet.");

    setHoldings((prev) => {
      const existing = prev.find((h) => h.symbol === symbol);
      if (!existing) return prev;
      if (existing.shares <= 0) return prev;

      setCash((c) => c + price);

      const updated = prev
        .map((h) =>
          h.symbol === symbol ? { ...h, shares: h.shares - 1 } : h
        )
        .filter((h) => h.shares > 0);

      return updated;
    });
  }

  return (
    <div className="dashShell">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebarTop">
          <div className="logo">KittyCatQuant</div>
        </div>

        <div className="sideSearch">
          <input
            placeholder="Search for stock"
            value={searchTerm}
            onChange={(e) => searchCompanies(e.target.value)}
          />
          {searchLoading && (
            <div style={{ fontSize: 12 }}>Searching...</div>
          )}

          {searchResults.length > 0 && (
            <div className="searchResults">
              {searchResults.map((symbol, index) => (
                <div
                  key={index}
                  className="searchResultItem"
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
          <div style={{ marginTop: 8, fontSize: 12, color: "rgba(231,238,252,.55)" }}>
          </div>
        </div>

        <div className="sideNav">
        <div className={`sideItem ${tab === "portfolio" ? "active" : ""}`} onClick={() => setTab("portfolio")}>
          Portfolio
        </div>
        <div className={`sideItem ${tab === "watchlist" ? "active" : ""}`} onClick={() => setTab("watchlist")}>
          Watchlist
        </div>
        <div className="sideItem" onClick={() => nav("/buysell")}>
          Buy and Sell
        </div>
        <div className="sideItem">Orders (soon)</div>
        <div className="sideItem">Predictions (soon)</div>
        <div className="sideItem">Settings (soon)</div>
      </div>

        <div className="sideBottom">
          <div className="sideItem" onClick={logout}>Log out</div>
          <div style={{ padding: "10px 12px", color: "rgba(231,238,252,.55)", fontSize: 12 }}>
            Signed in as <strong>{identifier}</strong>
          </div>
        </div>
      </aside>

      {/* Main */}
      <main className="main">
        <p className="topNote">
          {error ? (
            <span style={{ color: "salmon" }}>
              Data error: {String(error?.message || error)}
            </span>
          ) : (
            <>
              Quotes updated:{" "}
              {lastUpdatedQuotes ? lastUpdatedQuotes.toLocaleTimeString() : "loading…"}
              {" · "}
              Chart updated:{" "}
              {lastUpdatedChart ? lastUpdatedChart.toLocaleTimeString() : "loading…"}
            </>
          )}
        </p>

        <div style={{ display: "flex", gap: 10, marginBottom: 10, flexWrap: "wrap" }}>
          <button className="btn" onClick={refreshQuotes} disabled={quotesLoading}>
            {quotesLoading ? "Refreshing quotes…" : "Refresh quotes"}
          </button>
          <button className="btn" onClick={refreshChart} disabled={chartLoading}>
            {chartLoading ? "Refreshing chart…" : `Refresh ${CHART_SYMBOL} chart`}
          </button>
        </div>

        <div className="chartCard">
          <PriceChart data={chartCloses.length ? chartCloses : [1, 2, 3, 2, 4]} />
          <div style={{ padding: "6px 2px 2px", color: "rgba(231,238,252,.55)", fontSize: 12 }}>
            {CHART_SYMBOL} · minute aggregates (delayed)
          </div>
        </div>

        <div className="kpiRow">
          <div className="kpiCard">
            <div className="kpiLabel">Total value</div>
            <div className="kpiValue">{money(totalValue)}</div>
            <div className="kpiSub">Cash + holdings market value</div>
          </div>

          <div className="kpiCard">
            <div className="kpiLabel">Cash</div>
            <div className="kpiValue">{money(cash)}</div>
            <div className="kpiSub">Available buying power</div>
          </div>

          <div className="kpiCard">
            <div className="kpiLabel">Holdings value</div>
            <div className="kpiValue">{money(holdingsValue)}</div>
            <div className="kpiSub">Based on latest quotes</div>
          </div>
        </div>

        <div className="tabs">
          <div className={`tab ${tab === "portfolio" ? "active" : ""}`} onClick={() => setTab("portfolio")}>
            Portfolio
          </div>
          <div className={`tab ${tab === "watchlist" ? "active" : ""}`} onClick={() => setTab("watchlist")}>
            Watchlist
          </div>
        </div>

        <div className="tableWrap">
          {tab === "portfolio" ? (
            <table className="table2">
              <thead>
                <tr>
                  <th>Symbol</th>
                  <th>Shares</th>
                  <th>Value</th>
                  <th>Today</th>
                  <th>Return</th>
                  <th>Price/Share</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {portfolioRows.map((r) => (
                  <tr key={r.symbol}>
                    <td><strong>{r.symbol}</strong></td>
                    <td>{r.shares}</td>
                    <td>{money(r.value)}</td>
                    <td className={typeof r.today === "number" && r.today >= 0 ? "pos" : "neg"}>
                      {money(r.today)} ({pctText(r.todayPct)})
                    </td>
                    <td className={typeof r.ret === "number" && r.ret >= 0 ? "pos" : "neg"}>
                      {money(r.ret)} ({pctText(r.retPct)})
                    </td>
                    <td>{money(r.price)}</td>
                    <td style={{ display: "flex", gap: 8 }}>
                      <button className="btn" onClick={() => buy(r.symbol)}>Buy</button>
                      <button className="btn" onClick={() => sell(r.symbol)}>Sell</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table className="table2">
              <thead>
                <tr>
                  <th>Symbol</th>
                  <th>Price</th>
                  <th>Change</th>
                  <th>Updated</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {quotesLoading ? (
                  <tr><td colSpan="5">Loading quotes…</td></tr>
                ) : quotes.length === 0 ? (
                  <tr><td colSpan="5">No data (check API key / CORS / endpoint access).</td></tr>
                ) : (
                  quotes.map((q) => (
                    <tr key={q.symbol}>
                      <td><strong>{q.symbol}</strong></td>
                      <td>{money(q.price)}</td>
                      <td className={typeof q.change === "number" && q.change >= 0 ? "pos" : "neg"}>
                        {money(q.change)} ({pctText(q.changePct)})
                      </td>
                      <td style={{ color: "rgba(231,238,252,.6)" }}>
                        {q.updatedAt ? String(q.updatedAt).slice(11, 19) : "—"}
                      </td>
                      <td style={{ display: "flex", gap: 8 }}>
                        <button className="btn" onClick={() => buy(q.symbol)}>Buy</button>
                        <button className="btn" onClick={() => sell(q.symbol)}>Sell</button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>

        <div style={{ marginTop: 12, color: "rgba(231,238,252,.55)", fontSize: 12 }}>
          Auto-refresh: quotes every 90s · chart every 10 min. Adjust intervals to stay within Massive limits.
        </div>
      </main>
    </div>
  );
}
