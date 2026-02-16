import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/dashboard.css";
import PriceChart from "../components/PriceChart";

const API_BASE = process.env.REACT_APP_API_BASE_URL;

const money = (n) =>
  typeof n === "number" && Number.isFinite(n)
    ? n.toLocaleString(undefined, { style: "currency", currency: "USD" })
    : "—";

function pctText(n) {
  if (typeof n !== "number" || !Number.isFinite(n)) return "—";
  const sign = n >= 0 ? "+" : "";
  return `${sign}${n.toFixed(2)}%`;
}

export default function Dashboard() {
  const nav = useNavigate();

  const identifier = localStorage.getItem("kcq_identifier") || "demo";
  const userId = localStorage.getItem("kcq_userId");
  const token = localStorage.getItem("kcq_token");

  const [tab, setTab] = useState("portfolio");

  // Backend portfolio state
  const [portfolioId, setPortfolioId] = useState(null);
  const [cash, setCash] = useState(null);
  const [holdings, setHoldings] = useState([]);
  const [holdingValue, setHoldingValue] = useState(0);

  // Quotes & chart state
  const [quotes, setQuotes] = useState([]); 
  const [chartCloses, setChartCloses] = useState([]);
  const [quotesLoading, setQuotesLoading] = useState(true);
  const [chartLoading, setChartLoading] = useState(true);
  const [portfolioLoading, setPortfolioLoading] = useState(true);

  const [error, setError] = useState(null);
  const [lastUpdatedQuotes, setLastUpdatedQuotes] = useState(null);
  const [lastUpdatedChart, setLastUpdatedChart] = useState(null);
  const [lastUpdatedPortfolio, setLastUpdatedPortfolio] = useState(null);
  const quotesTimer = useRef(null);
  const chartTimer = useRef(null);
  const portfolioTimer = useRef(null);
  const CHART_SYMBOL = useMemo(() => {
    const first = holdings?.[0]?.ticker;
    return first || "AAPL";
  }, [holdings]);
  const WATCHLIST = useMemo(() => {
    const defaults = ["AAPL", "MSFT", "NVDA", "AMZN", "GOOGL", "TSLA"];
    const fromHoldings = (holdings || []).map((h) => h.ticker).filter(Boolean);
    const all = [...new Set([...fromHoldings, ...defaults])];
    return all.slice(0, 8);
  }, [holdings]);

  const priceMap = useMemo(() => {
    const m = new Map();
    (quotes || []).forEach((q) => m.set(q.symbol, q));
    return m;
  }, [quotes]);

  const holdingsValueLive = useMemo(() => {
    return (holdings || []).reduce((sum, h) => {
      const q = priceMap.get(h.ticker);
      const px = q?.price;
      if (typeof px !== "number") return sum;
      return sum + px * (Number(h.quantity) || 0);
    }, 0);
  }, [holdings, priceMap]);

  const totalValue = useMemo(() => {
    const c = typeof cash === "number" ? cash : 0;
    const hv = quotes.length ? holdingsValueLive : holdingValue;
    return c + (typeof hv === "number" ? hv : 0);
  }, [cash, holdingValue, holdingsValueLive, quotes.length]);

  function authHeaders() {
    const h = { "Content-Type": "application/json" };
    if (token) h.Authorization = `Bearer ${token}`;
    return h;
  }

  async function apiGet(path) {
    const res = await fetch(`${API_BASE}${path}`, { headers: authHeaders() });
    return res;
  }

  async function apiPost(path, body) {
    const res = await fetch(`${API_BASE}${path}`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify(body),
    });
    return res;
  }

  async function refreshPortfolio() {
    try {
      setPortfolioLoading(true);
      setError(null);

      if (!userId) {
        setError("Missing userId. Store res.data.userId from /auth/login into localStorage as kcq_userId.");
        return;
      }

      const res = await apiGet(`/portfolio/${encodeURIComponent(userId)}`);
      if (!res.ok) {
        const txt = await res.text();
        throw new Error(`Portfolio fetch failed (${res.status}): ${txt || "no body"}`);
      }

      const dto = await res.json();
      setPortfolioId(dto?.portfolioId || null);
      setCash(typeof dto?.cashBalance === "number" ? dto.cashBalance : 0);
      setHoldingValue(typeof dto?.holdingValue === "number" ? dto.holdingValue : 0);

      const hs = Array.isArray(dto?.holdings) ? dto.holdings : [];
      setHoldings(
        hs.map((h) => ({
          ticker: h.ticker,
          quantity: Number(h.quantity) || 0,
          avgBuyPrice: Number(h.avgBuyPrice) || 0,
        }))
      );

      setLastUpdatedPortfolio(new Date());
    } catch (e) {
      console.error(e);
      setError(e?.message || String(e));
    } finally {
      setPortfolioLoading(false);
    }
  }

  async function fetch2Bars(symbol) {
    const res = await apiGet(
      `/api/market/bars?symbol=${encodeURIComponent(symbol)}&tf=1d&limit=2`
    );
    if (!res.ok) {
      const txt = await res.text();
      throw new Error(`Bars(2) ${symbol} failed (${res.status}): ${txt || "no body"}`);
    }
    const body = await res.json();
    const bars = Array.isArray(body?.data) ? body.data : [];
    const sorted = [...bars].sort((a, b) => new Date(a.t) - new Date(b.t));
    const latest = sorted[sorted.length - 1];
    const prev = sorted.length > 1 ? sorted[sorted.length - 2] : null;

    const price = Number(latest?.c);
    const prevPrice = prev ? Number(prev?.c) : null;
    const change = prevPrice != null && Number.isFinite(prevPrice) ? price - prevPrice : 0;
    const changePct =
      prevPrice != null && Number.isFinite(prevPrice) && prevPrice !== 0
        ? (change / prevPrice) * 100
        : 0;

    return {
      symbol,
      price: Number.isFinite(price) ? price : null,
      change: Number.isFinite(change) ? change : null,
      changePct: Number.isFinite(changePct) ? changePct : null,
      updatedAt: new Date().toISOString(),
    };
  }

  async function refreshQuotes() {
    try {
      setQuotesLoading(true);
      setError(null);
      const results = await Promise.allSettled(WATCHLIST.map((s) => fetch2Bars(s)));

      const ok = results
        .filter((r) => r.status === "fulfilled")
        .map((r) => r.value)
        .filter((q) => q && typeof q.symbol === "string");

      setQuotes(ok);
      setLastUpdatedQuotes(new Date());
    } catch (e) {
      console.error(e);
      setError(e?.message || String(e));
    } finally {
      setQuotesLoading(false);
    }
  }

  async function refreshChart() {
    try {
      setChartLoading(true);
      setError(null);

      const res = await apiGet(
        `/api/market/bars?symbol=${encodeURIComponent(CHART_SYMBOL)}&tf=1d&limit=365`
      );
      if (!res.ok) {
        const txt = await res.text();
        throw new Error(`Chart bars ${CHART_SYMBOL} failed (${res.status}): ${txt || "no body"}`);
      }

      const body = await res.json();
      const bars = Array.isArray(body?.data) ? body.data : [];
      const sorted = [...bars].sort((a, b) => new Date(a.t) - new Date(b.t));
      const closes = sorted.map((b) => Number(b.c)).filter((n) => Number.isFinite(n));

      setChartCloses(closes);
      setLastUpdatedChart(new Date());
    } catch (e) {
      console.error(e);
      setError(e?.message || String(e));
      setChartCloses([]);
    } finally {
      setChartLoading(false);
    }
  }

  async function executeTrade(symbol, tradeType) {
    try {
      setError(null);

      if (!portfolioId) {
        alert("No portfolio loaded yet.");
        return;
      }
      if (!symbol) {
        alert("Missing ticker.");
        return;
      }

      const payload = {
        portfolioId,
        ticker: symbol,
        quantity: 1,
        tradeType, // "BUY" | "SELL"
      };

      const res = await apiPost("/trade", payload);
      if (!res.ok) {
        const txt = await res.text();
        alert(`Trade failed (${res.status})\n\n${txt || "no body"}`);
        return;
      }
      await refreshPortfolio();
      await refreshQuotes();
    } catch (e) {
      console.error(e);
      alert(e?.message || String(e));
    }
  }

  function logout() {
    localStorage.removeItem("kcq_logged_in");
    localStorage.removeItem("kcq_identifier");
    localStorage.removeItem("kcq_token");
    localStorage.removeItem("kcq_userId");
    nav("/login");
  }

  useEffect(() => {
    refreshPortfolio();
    refreshQuotes();
    refreshChart();

    quotesTimer.current = setInterval(refreshQuotes, 90_000);
    chartTimer.current = setInterval(refreshChart, 600_000);
    portfolioTimer.current = setInterval(refreshPortfolio, 120_000);

    return () => {
      if (quotesTimer.current) clearInterval(quotesTimer.current);
      if (chartTimer.current) clearInterval(chartTimer.current);
      if (portfolioTimer.current) clearInterval(portfolioTimer.current);
    };
  }, []);

  useEffect(() => {
    if (CHART_SYMBOL) refreshChart();
  }, [CHART_SYMBOL]);

  const portfolioRows = useMemo(() => {
    return (holdings || []).map((h) => {
      const q = priceMap.get(h.ticker);
      const price = q?.price;
      const value = typeof price === "number" ? price * h.quantity : null;

      const costBasis = (Number(h.avgBuyPrice) || 0) * (Number(h.quantity) || 0);
      const ret = typeof value === "number" ? value - costBasis : null;
      const retPct = typeof value === "number" && costBasis !== 0 ? (ret / costBasis) * 100 : null;

      return {
        symbol: h.ticker,
        shares: h.quantity,
        avgCost: h.avgBuyPrice,
        value,
        price,
        today: q?.change ?? null,
        todayPct: q?.changePct ?? null,
        ret,
        retPct,
      };
    });
  }, [holdings, priceMap]);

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
            Powered by backend · daily bars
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
          <div className="sideItem" onClick={() => nav("/setting")}>
            Settings
          </div>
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
            <span style={{ color: "salmon" }}>Data error: {String(error)}</span>
          ) : (
            <>
              Portfolio: {lastUpdatedPortfolio ? lastUpdatedPortfolio.toLocaleTimeString() : "loading…"}
              {" · "}
              Quotes: {lastUpdatedQuotes ? lastUpdatedQuotes.toLocaleTimeString() : "loading…"}
              {" · "}
              Chart: {lastUpdatedChart ? lastUpdatedChart.toLocaleTimeString() : "loading…"}
            </>
          )}
        </p>

        <div style={{ display: "flex", gap: 10, marginBottom: 10, flexWrap: "wrap" }}>
          <button className="btn" onClick={refreshPortfolio} disabled={portfolioLoading}>
            {portfolioLoading ? "Refreshing portfolio…" : "Refresh portfolio"}
          </button>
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
            {CHART_SYMBOL} · daily closes · backend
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
            <div className="kpiValue">{money(quotes.length ? holdingsValueLive : holdingValue)}</div>
            <div className="kpiSub">{quotes.length ? "Based on latest quotes" : "Backend computed"}</div>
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
                {portfolioLoading ? (
                  <tr><td colSpan="7">Loading portfolio…</td></tr>
                ) : portfolioRows.length === 0 ? (
                  <tr><td colSpan="7">No holdings yet.</td></tr>
                ) : (
                  portfolioRows.map((r) => (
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
                      {/* <td style={{ display: "flex", gap: 8 }}>
                        <button className="btn" onClick={() => executeTrade(r.symbol, "BUY")}>
                          Buy
                        </button>
                        <button className="btn" onClick={() => executeTrade(r.symbol, "SELL")}>
                          Sell
                        </button>
                      </td> */}
                    </tr>
                  ))
                )}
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
                  <tr><td colSpan="5">No data (check API_BASE / CORS / endpoint routing).</td></tr>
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
                      {/* <td style={{ display: "flex", gap: 8 }}>
                        <button className="btn" onClick={() => executeTrade(q.symbol, "BUY")}>
                          Buy
                        </button>
                        <button className="btn" onClick={() => executeTrade(q.symbol, "SELL")}>
                          Sell
                        </button>
                      </td> */}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>

        <div style={{ marginTop: 12, color: "rgba(231,238,252,.55)", fontSize: 12 }}>
          Auto-refresh: portfolio every 2 min · quotes every 90s · chart every 10 min.
        </div>
      </main>
    </div>
  );
}
