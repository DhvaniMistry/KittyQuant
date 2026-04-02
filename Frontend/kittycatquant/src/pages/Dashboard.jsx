import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { useOutletContext } from "react-router-dom";
import LearnHint from "../components/LearnHint";import "../styles/dashboard.css";
import PriceChart from "../components/PriceChart2";

const API_BASE = process.env.REACT_APP_API_BASE_URL || "";

const money = (n) =>
  typeof n === "number" && Number.isFinite(n)
    ? n.toLocaleString(undefined, { style: "currency", currency: "USD" })
    : "—";

function pctText(n) {
  if (typeof n !== "number" || !Number.isFinite(n)) return "—";
  const sign = n >= 0 ? "+" : "";
  return `${sign}${n.toFixed(2)}%`;
}

function safeTime(d) {
  return d ? d.toLocaleTimeString() : "loading…";
}

function makeAuthHeaders(token) {
  const h = { "Content-Type": "application/json" };
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}

async function apiGet(path, token) {
  return fetch(`${API_BASE}${path}`, { headers: makeAuthHeaders(token) });
}

async function fetch2Bars(symbol, token) {
  const res = await apiGet(
    `/api/market/bars?symbol=${encodeURIComponent(symbol)}&tf=1d&limit=2`,
    token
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

  const change =
    prevPrice != null && Number.isFinite(prevPrice) ? price - prevPrice : 0;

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

export default function Dashboard() {
  const userId = localStorage.getItem("kcq_userId");
  const token = localStorage.getItem("kcq_token");
  const { learnMode } = useOutletContext();
  
  const [tab, setTab] = useState("portfolio");

  // Backend portfolio state
  const [cash, setCash] = useState(null);
  const [holdings, setHoldings] = useState([]);
  const [holdingValue, setHoldingValue] = useState(0);

  // Quotes & chart state
  const [quotes, setQuotes] = useState([]);
  const [chartData, setChartData] = useState([]);
  const [quotesLoading, setQuotesLoading] = useState(true);
  const [chartLoading, setChartLoading] = useState(true);
  const [portfolioLoading, setPortfolioLoading] = useState(true);

  const [error, setError] = useState(null);
  const [lastUpdatedQuotes, setLastUpdatedQuotes] = useState(null);
  const [lastUpdatedChart, setLastUpdatedChart] = useState(null);
  const [lastUpdatedPortfolio, setLastUpdatedPortfolio] = useState(null);

  const [portfolioId, setPortfolioId] = useState(
    localStorage.getItem("kcq_portfolioId")
  );

  const quotesTimer = useRef(null);
  const chartTimer = useRef(null);
  const portfolioTimer = useRef(null);

  const WATCHLIST = useMemo(() => { //HAVE THEIR WATCHLIST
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

  const refreshPortfolio = useCallback(async () => {
    try {
      setPortfolioLoading(true);
      setError(null);

      if (!userId) {
        setError(
          "Missing userId. Store res.data.userId from /auth/login into localStorage as kcq_userId."
        );
        return;
      }

      const res = await apiGet(`/portfolio/${encodeURIComponent(userId)}`, token);

      if (res.status === 404) {
        setCash(0);
        setHoldingValue(0);
        setHoldings([]);
        setLastUpdatedPortfolio(new Date());
        setError(
          "No portfolio found for this user yet (404). Backend must create one on register, or add a create-portfolio endpoint."
        );
        return;
      }

      if (!res.ok) {
        const txt = await res.text();
        throw new Error(`Portfolio fetch failed (${res.status}): ${txt || "no body"}`);
      }

      const dto = await res.json();
      if (dto?.portfolioId) {
      localStorage.setItem("kcq_portfolioId", dto.portfolioId);
      setPortfolioId(dto.portfolioId);
    }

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
  }, [token, userId]);

  const refreshQuotes = useCallback(async () => {
    try {
      setQuotesLoading(true);
      setError(null);

      const results = await Promise.allSettled(
        WATCHLIST.map((s) => fetch2Bars(s, token))
      );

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
  }, [WATCHLIST, token]);

  const refreshChart = useCallback(async () => {
    try {
      setChartLoading(true);
      setError(null);

      if (!portfolioId) {
        setChartData([]);
        setLastUpdatedChart(new Date());
        return;
      }

      const res = await apiGet(
        `/api/portfolio/snapshot/${encodeURIComponent(portfolioId)}`,
        token
      );

      if (!res.ok) {
        const txt = await res.text();
        throw new Error(
          `Portfolio snapshot fetch failed (${res.status}): ${txt || "no body"}`
        );
      }

      const body = await res.json();
      const points = Array.isArray(body?.data) ? body.data : [];

      const sorted = [...points].sort(
        (a, b) => new Date(a.date) - new Date(b.date)
      );

      const enriched = sorted.map((p, i) => {
        const snapshotValue = Number(p?.totalValue);
        const totalSnapshotValue = Number.isFinite(snapshotValue) ? snapshotValue : 0;

        const pctFromApi = Number(p?.portfolioChangePercent);
        const portfolioChangePercent = Number.isFinite(pctFromApi) ? pctFromApi : 0;

        let dayChange = 0;

        if (Number.isFinite(snapshotValue) && Number.isFinite(pctFromApi)) {
          const pctDecimal = portfolioChangePercent / 100;
          const estimatedPrevValue =
            pctDecimal !== -1 ? totalSnapshotValue / (1 + pctDecimal) : totalSnapshotValue;
          dayChange = totalSnapshotValue - estimatedPrevValue;
        } else if (i > 0) {
          const prevValue = Number(sorted[i - 1]?.totalValue);
          dayChange = Number.isFinite(prevValue)
            ? totalSnapshotValue - prevValue
            : 0;
        }

        return {
          date: p?.date || "",
          totalValue: totalSnapshotValue,
          dayChange: Number.isFinite(dayChange) ? dayChange : 0,
          dayChangePct: portfolioChangePercent,
          holdings: Array.isArray(p?.holdings) ? p.holdings : [],
          isLive: false,
        };
      });

      const todayStr = new Date().toISOString().slice(0, 10);
      const lastPoint = enriched[enriched.length - 1];
      const lastDate = lastPoint?.date || "";

      if (lastDate !== todayStr) {
        const lastValue = Number.isFinite(lastPoint?.totalValue)
          ? lastPoint.totalValue
          : 0;

        const currentValue = Number.isFinite(totalValue) ? totalValue : lastValue;
        const liveDayChange = currentValue - lastValue;
        const liveDayChangePct =
          lastValue !== 0 ? (liveDayChange / lastValue) * 100 : 0;

        enriched.push({
          date: todayStr,
          totalValue: currentValue,
          dayChange: Number.isFinite(liveDayChange) ? liveDayChange : 0,
          dayChangePct: Number.isFinite(liveDayChangePct) ? liveDayChangePct : 0,
          holdings: [],
          isLive: true,
        });
      }

      setChartData(enriched);
      setLastUpdatedChart(new Date());
    } catch (e) {
      console.error(e);
      setError(e?.message || String(e));
      setChartData([]);
    } finally {
      setChartLoading(false);
    }
  }, [portfolioId, token, totalValue]);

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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (portfolioId) {
      refreshChart();
    } else {
      setChartData([]);
    }
  }, [portfolioId, refreshChart]);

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
    <div className="main">
        <p className="topNote">
          {error ? (
            <span className="errorText">Data error: {String(error)}</span>
          ) : (
            <>
              Portfolio: {safeTime(lastUpdatedPortfolio)}
              {" · "}
              Quotes: {safeTime(lastUpdatedQuotes)}
              {" · "}
              Chart: {safeTime(lastUpdatedChart)}
            </>
          )}
        </p>

        <div className="btnRow">
          <button className="btn" onClick={refreshPortfolio} disabled={portfolioLoading}>
            {portfolioLoading ? "Refreshing portfolio…" : "Refresh portfolio"}
          </button>
          <button className="btn" onClick={refreshQuotes} disabled={quotesLoading}>
            {quotesLoading ? "Refreshing quotes…" : "Refresh quotes"}
          </button>
          <button className="btn" onClick={refreshChart} disabled={chartLoading}>
            {chartLoading ? "Refreshing chart…" : `Refresh portfolio chart`}
          </button>
        </div>

        <LearnHint
          enabled={learnMode}
          text="This chart shows how the total value of your portfolio has changed over time using daily portfolio snapshots."
          width={300}>
          <div className="chartCard">
            <PriceChart data={chartData} />
            <div style={{ padding: "6px 2px 2px", color: "rgba(231,238,252,.55)", fontSize: 12 }}>
              Portfolio value history · daily snapshots
            </div>
          </div>
        </LearnHint>

        <div className="kpiRow">
          <LearnHint
            enabled={learnMode}
            text="Total value is the combined value of your cash plus the current market value of all stocks you hold.">
            <div className="kpiCard">
              <div className="kpiLabel">Total value</div>
              <div className="kpiValue">{money(totalValue)}</div>
              <div className="kpiSub">Cash + holdings market value</div>
            </div>
          </LearnHint>

          <LearnHint
            enabled={learnMode}
            text="Cash is your available buying power. This is how much money is currently ready to invest.">
            <div className="kpiCard">
              <div className="kpiLabel">Cash</div>
              <div className="kpiValue">{money(cash)}</div>
              <div className="kpiSub">Available buying power</div>
            </div>
          </LearnHint>

          <LearnHint
            enabled={learnMode}
            text="Holdings value is the current market value of the stocks you own, based on either live quotes or backend calculations.">
            <div className="kpiCard">
              <div className="kpiLabel">Holdings value</div>
              <div className="kpiValue">{money(quotes.length ? holdingsValueLive : holdingValue)}</div>
              <div className="kpiSub">{quotes.length ? "Based on latest quotes" : "Backend computed"}</div>
            </div>
          </LearnHint>
        </div>

        <div className="tabs">
          <LearnHint
            enabled={learnMode}
            text="Portfolio shows the stocks you currently own, including shares, value, daily change, and overall return."
            width={280}>
            <div className={`tab ${tab === "portfolio" ? "active" : ""}`} onClick={() => setTab("portfolio")}>
              Portfolio
            </div>
          </LearnHint>

          <LearnHint
            enabled={learnMode}
            text="Watchlist shows stocks you are monitoring but may not own yet."
            width={240}>
            <div className={`tab ${tab === "watchlist" ? "active" : ""}`} onClick={() => setTab("watchlist")}>
              Watchlist
            </div>
          </LearnHint>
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
                </tr>
              </thead>
              <tbody>
                {portfolioLoading ? (
                  <tr>
                    <td colSpan="6">Loading portfolio…</td>
                  </tr>
                ) : portfolioRows.length === 0 ? (
                  <tr>
                    <td colSpan="6">No holdings yet.</td>
                  </tr>
                ) : (
                  portfolioRows.map((r) => (
                    <tr key={r.symbol}>
                      <td>
                        <strong>{r.symbol}</strong>
                      </td>
                      <td>{r.shares}</td>
                      <td>{money(r.value)}</td>
                      <td className={typeof r.today === "number" && r.today >= 0 ? "pos" : "neg"}>
                        {money(r.today)} ({pctText(r.todayPct)})
                      </td>
                      <td className={typeof r.ret === "number" && r.ret >= 0 ? "pos" : "neg"}>
                        {money(r.ret)} ({pctText(r.retPct)})
                      </td>
                      <td>{money(r.price)}</td>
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
                </tr>
              </thead>
              <tbody>
                {quotesLoading ? (
                  <tr>
                    <td colSpan="4">Loading quotes…</td>
                  </tr>
                ) : quotes.length === 0 ? (
                  <tr>
                    <td colSpan="4">No data (check API_BASE / CORS / endpoint routing).</td>
                  </tr>
                ) : (
                  quotes.map((q) => (
                    <tr key={q.symbol}>
                      <td>
                        <strong>{q.symbol}</strong>
                      </td>
                      <td>{money(q.price)}</td>
                      <td className={typeof q.change === "number" && q.change >= 0 ? "pos" : "neg"}>
                        {money(q.change)} ({pctText(q.changePct)})
                      </td>
                      <td className="mutedCell">
                        {q.updatedAt ? String(q.updatedAt).slice(11, 19) : "—"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>

        <div className="footerNote">
          Auto-refresh: portfolio every 2 min · quotes every 90s · chart every 10 min.
        </div>
    </div>
  );
}