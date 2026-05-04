import { useState, useEffect, useCallback } from "react";
import { useOutletContext } from "react-router-dom";
import "../styles/dashboard.css";

const API_BASE = process.env.REACT_APP_API_BASE_URL || "";

// ── formatters ────────────────────────────────────────────────────────────────

const money = (n) =>
  typeof n === "number" && Number.isFinite(n)
    ? n.toLocaleString(undefined, { style: "currency", currency: "USD" })
    : "—";

const pct = (n) =>
  typeof n === "number" && Number.isFinite(n)
    ? `${n >= 0 ? "+" : ""}${n.toFixed(2)}%`
    : "—";

// ── sub-components ────────────────────────────────────────────────────────────

/** Animated loading spinner that matches the BuySell style. */
function Spinner() {
  return (
    <div
      style={{
        display: "inline-block",
        width: 28,
        height: 28,
        border: "3px solid rgba(255,255,255,.12)",
        borderTopColor: "rgba(99,179,237,.9)",
        borderRadius: "50%",
        animation: "spin 0.8s linear infinite",
      }}
    />
  );
}

/**
 * Horizontal confidence-interval bar with a marker for the predicted price.
 * Renders low → predicted → high on a gradient track.
 */
function ConfidenceBar({ low, predicted, high, current }) {
  const rangeMin = Math.min(low, current) * 0.999;
  const rangeMax = Math.max(high, current) * 1.001;
  const span = rangeMax - rangeMin || 1;

  const pos = (v) => `${(((v - rangeMin) / span) * 100).toFixed(1)}%`;

  const isUp = predicted >= current;
  const accent = isUp ? "rgba(53,208,127,.95)" : "rgba(255,107,107,.95)";
  const accentFaint = isUp ? "rgba(53,208,127,.18)" : "rgba(255,107,107,.18)";

  return (
    <div style={{ padding: "8px 0 4px" }}>
      {/* Track */}
      <div
        style={{
          position: "relative",
          height: 8,
          borderRadius: 4,
          background: "rgba(255,255,255,.08)",
          margin: "24px 0 20px",
        }}
      >
        {/* Confidence range fill */}
        <div
          style={{
            position: "absolute",
            left: pos(low),
            width: `calc(${pos(high)} - ${pos(low)})`,
            height: "100%",
            borderRadius: 4,
            background: accentFaint,
            border: `1px solid ${accent}`,
            opacity: 0.8,
          }}
        />

        {/* Current price marker */}
        <div
          style={{
            position: "absolute",
            left: pos(current),
            transform: "translateX(-50%)",
            top: -6,
            width: 20,
            height: 20,
            borderRadius: "50%",
            background: "rgba(231,238,252,.18)",
            border: "2px solid rgba(231,238,252,.55)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        />

        {/* Predicted price marker */}
        <div
          style={{
            position: "absolute",
            left: pos(predicted),
            transform: "translateX(-50%)",
            top: -8,
            width: 24,
            height: 24,
            borderRadius: "50%",
            background: accent,
            boxShadow: `0 0 10px ${accent}`,
          }}
        />

        {/* Labels */}
        <span
          style={{
            position: "absolute",
            left: pos(low),
            transform: "translateX(-50%)",
            top: 16,
            fontSize: 11,
            color: "rgba(231,238,252,.5)",
            whiteSpace: "nowrap",
          }}
        >
          {money(low)}
        </span>
        <span
          style={{
            position: "absolute",
            left: pos(predicted),
            transform: "translateX(-50%)",
            top: 16,
            fontSize: 12,
            fontWeight: 700,
            color: accent,
            whiteSpace: "nowrap",
          }}
        >
          {money(predicted)}
        </span>
        <span
          style={{
            position: "absolute",
            left: pos(high),
            transform: "translateX(-50%)",
            top: 16,
            fontSize: 11,
            color: "rgba(231,238,252,.5)",
            whiteSpace: "nowrap",
          }}
        >
          {money(high)}
        </span>
      </div>

      {/* Legend */}
      <div
        style={{
          display: "flex",
          gap: 20,
          marginTop: 28,
          fontSize: 12,
          color: "rgba(231,238,252,.5)",
        }}
      >
        <span>
          <span
            style={{
              display: "inline-block",
              width: 10,
              height: 10,
              borderRadius: "50%",
              background: "rgba(231,238,252,.35)",
              border: "1.5px solid rgba(231,238,252,.55)",
              marginRight: 5,
              verticalAlign: "middle",
            }}
          />
          Current price
        </span>
        <span>
          <span
            style={{
              display: "inline-block",
              width: 10,
              height: 10,
              borderRadius: "50%",
              background: accent,
              marginRight: 5,
              verticalAlign: "middle",
            }}
          />
          Predicted price
        </span>
        <span>
          <span
            style={{
              display: "inline-block",
              width: 22,
              height: 10,
              borderRadius: 3,
              background: accentFaint,
              border: `1px solid ${accent}`,
              marginRight: 5,
              verticalAlign: "middle",
            }}
          />
          Confidence range
        </span>
      </div>
    </div>
  );
}

/** One row of the model-info metadata table. */
function MetaRow({ label, value, highlight }) {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "10px 0",
        borderBottom: "1px solid rgba(255,255,255,.06)",
        fontSize: 14,
      }}
    >
      <span style={{ color: "rgba(231,238,252,.6)" }}>{label}</span>
      <span
        style={{
          fontWeight: 600,
          color: highlight || "rgba(231,238,252,.95)",
        }}
      >
        {value}
      </span>
    </div>
  );
}

// ── main page ─────────────────────────────────────────────────────────────────

export default function MLModel() {
  const { learnMode, searchQuery } = useOutletContext?.() ?? {};

  const [ticker, setTicker]               = useState("");
  const [inputValue, setInputValue]       = useState("");
  const [prediction, setPrediction]       = useState(null);
  const [loading, setLoading]             = useState(false);
  const [error, setError]                 = useState(null);
  const [popularStocks, setPopularStocks] = useState([]);
  const [popularLoading, setPopularLoading] = useState(false);

  // Respond to global search bar (same pattern as BuySell.jsx)
  useEffect(() => {
    if (!searchQuery?.trim()) return;
    const sym = searchQuery.trim().toUpperCase();
    if (sym !== ticker) runPrediction(sym);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery]);

  // Fetch popular stocks for the landing grid
  useEffect(() => {
    setPopularLoading(true);
    fetch(`${API_BASE}/api/symbols`)
      .then((r) => r.json())
      .then((data) =>
        setPopularStocks((data || []).map((s) => ({ symbol: s.ticker, name: s.name })))
      )
      .catch(() => setPopularStocks([]))
      .finally(() => setPopularLoading(false));
  }, []);

  const runPrediction = useCallback(async (sym) => {
    if (!sym) return;
    sym = sym.trim().toUpperCase();
    setTicker(sym);
    setInputValue(sym);
    setLoading(true);
    setError(null);
    setPrediction(null);

    try {
      const res = await fetch(`${API_BASE}/api/ml/predict/${encodeURIComponent(sym)}`);
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body?.message || body?.title || `HTTP ${res.status}`);
      }
      const data = await res.json();
      setPrediction(data);
    } catch (err) {
      setError(err.message || "Unknown error");
    } finally {
      setLoading(false);
    }
  }, []);

  function handleSearch(e) {
    e.preventDefault();
    runPrediction(inputValue);
  }

  // ── derived display values ─────────────────────────────────────────────────

  const priceChange = prediction
    ? prediction.predictedPrice - prediction.currentPrice
    : null;

  const priceChangePct = prediction?.currentPrice
    ? ((priceChange / prediction.currentPrice) * 100)
    : null;

  const isUp = typeof priceChange === "number" && priceChange >= 0;

  const modelLabel =
    prediction?.model === "xgboost"
      ? "XGBoost Regressor"
      : prediction?.model === "random_forest"
      ? "Random Forest Regressor"
      : prediction?.model ?? "—";

  // ── render ─────────────────────────────────────────────────────────────────

  return (
    <div>
      {/* ── Page header ── */}
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 28, fontWeight: 800, margin: 0, marginBottom: 8 }}>
          ML Price Prediction
        </h1>
        <p style={{ margin: 0, color: "rgba(231,238,252,.55)", fontSize: 14 }}>
          Next-day closing price forecast powered by a machine-learning model
          trained on historical OHLCV data.
        </p>
      </div>

      {/* ── Search bar ── */}
      <form
        onSubmit={handleSearch}
        style={{ display: "flex", gap: 10, marginBottom: 32 }}
      >
        <input
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value.toUpperCase())}
          placeholder="Enter ticker symbol (e.g. AAPL)"
          style={{
            flex: 1,
            padding: "13px 16px",
            borderRadius: 10,
            border: "1px solid rgba(255,255,255,.10)",
            background: "rgba(0,0,0,.18)",
            color: "rgba(231,238,252,1)",
            fontSize: 16,
            fontWeight: 600,
            outline: "none",
          }}
        />
        <button
          type="submit"
          disabled={!inputValue.trim() || loading}
          className="btn"
          style={{
            padding: "13px 28px",
            fontSize: 15,
            fontWeight: 700,
            background: "rgba(99,179,237,.85)",
            border: "none",
            borderRadius: 10,
            color: "#0a0f1e",
            cursor: !inputValue.trim() || loading ? "not-allowed" : "pointer",
            opacity: !inputValue.trim() || loading ? 0.55 : 1,
          }}
        >
          {loading ? "Predicting…" : "Predict"}
        </button>
      </form>

      {/* ── Loading state ── */}
      {loading && (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 16,
            padding: "60px 0",
            color: "rgba(231,238,252,.65)",
          }}
        >
          <Spinner />
          <p style={{ margin: 0, fontSize: 14 }}>
            Training model on {ticker} price history…
          </p>
        </div>
      )}

      {/* ── Error state ── */}
      {!loading && error && (
        <div
          className="kpiCard"
          style={{
            borderLeft: "3px solid rgba(255,107,107,.8)",
            padding: "20px 24px",
          }}
        >
          <div style={{ fontWeight: 700, color: "rgba(255,107,107,.9)", marginBottom: 6 }}>
            Prediction failed for {ticker}
          </div>
          <div style={{ fontSize: 14, color: "rgba(231,238,252,.65)" }}>{error}</div>
        </div>
      )}

      {/* ── Prediction result ── */}
      {!loading && prediction && (
        <>
          {/* Header row */}
          <div
            style={{
              display: "flex",
              alignItems: "baseline",
              gap: 14,
              marginBottom: 24,
              flexWrap: "wrap",
            }}
          >
            <h2 style={{ margin: 0, fontSize: 26, fontWeight: 800 }}>
              {prediction.ticker}
            </h2>
            <span style={{ fontSize: 16, color: "rgba(231,238,252,.5)", fontWeight: 500 }}>
              Next-day prediction
            </span>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "minmax(0,1.4fr) minmax(0,1fr)",
              gap: 20,
              alignItems: "start",
            }}
          >
            {/* ── Left column: main prediction card ── */}
            <div>
              {/* Predicted price hero */}
              <div className="kpiCard" style={{ marginBottom: 20 }}>
                <div
                  style={{
                    fontSize: 13,
                    fontWeight: 600,
                    color: "rgba(231,238,252,.5)",
                    letterSpacing: "0.06em",
                    textTransform: "uppercase",
                    marginBottom: 10,
                  }}
                >
                  Predicted Close (Next Day)
                </div>

                <div
                  style={{
                    fontSize: 44,
                    fontWeight: 800,
                    lineHeight: 1.05,
                    color: isUp ? "rgba(53,208,127,.95)" : "rgba(255,107,107,.95)",
                    marginBottom: 8,
                  }}
                >
                  {money(prediction.predictedPrice)}
                </div>

                <div
                  className={isUp ? "pos" : "neg"}
                  style={{ fontSize: 16, fontWeight: 700, marginBottom: 6 }}
                >
                  {isUp ? "▲" : "▼"}&nbsp;
                  {money(Math.abs(priceChange))}&nbsp;
                  ({pct(priceChangePct)})
                  &nbsp;vs current price
                </div>

                <div
                  style={{
                    fontSize: 14,
                    color: "rgba(231,238,252,.5)",
                    marginTop: 2,
                  }}
                >
                  Current:&nbsp;
                  <span style={{ color: "rgba(231,238,252,.9)", fontWeight: 600 }}>
                    {money(prediction.currentPrice)}
                  </span>
                </div>
              </div>

              {/* Confidence interval visualisation */}
              <div className="kpiCard" style={{ marginBottom: 20 }}>
                <div
                  style={{
                    fontSize: 13,
                    fontWeight: 600,
                    color: "rgba(231,238,252,.5)",
                    letterSpacing: "0.06em",
                    textTransform: "uppercase",
                    marginBottom: 4,
                  }}
                >
                  Confidence Interval
                </div>
                <ConfidenceBar
                  low={prediction.confidenceLow}
                  predicted={prediction.predictedPrice}
                  high={prediction.confidenceHigh}
                  current={prediction.currentPrice}
                />
              </div>

              {/* Educational disclaimer */}
              <div
                style={{
                  marginTop: 4,
                  textAlign: "center",
                  fontSize: 12,
                  color: "rgba(231,238,252,.40)",
                  fontStyle: "italic",
                }}
              >
                This is an educational platform. ML predictions are not financial
                advice and carry significant uncertainty.
              </div>
            </div>

            {/* ── Right column: model metadata ── */}
            <div>
              <div className="kpiCard" style={{ marginBottom: 20 }}>
                <div
                  style={{
                    fontSize: 13,
                    fontWeight: 600,
                    color: "rgba(231,238,252,.5)",
                    letterSpacing: "0.06em",
                    textTransform: "uppercase",
                    marginBottom: 12,
                  }}
                >
                  Model Details
                </div>

                <MetaRow label="Algorithm"     value={modelLabel} />
                <MetaRow label="Training Bars" value={`${prediction.trainingBars.toLocaleString()} days`} />
                <MetaRow
                  label="Validation MAE"
                  value={`${money(prediction.mae)} (${prediction.maePct?.toFixed(2)}%)`}
                  highlight={
                    prediction.maePct < 1.5
                      ? "rgba(53,208,127,.9)"
                      : prediction.maePct < 3
                      ? "rgba(250,196,72,.9)"
                      : "rgba(255,107,107,.9)"
                  }
                />
                <MetaRow
                  label="Confidence Low"
                  value={money(prediction.confidenceLow)}
                  highlight="rgba(231,238,252,.65)"
                />
                <MetaRow
                  label="Confidence High"
                  value={money(prediction.confidenceHigh)}
                  highlight="rgba(231,238,252,.65)"
                />
                <MetaRow
                  label="Generated At"
                  value={new Date(prediction.generatedAt).toLocaleTimeString()}
                />
              </div>

              {/* Feature groups explainer */}
              <div className="kpiCard">
                <div
                  style={{
                    fontSize: 13,
                    fontWeight: 600,
                    color: "rgba(231,238,252,.5)",
                    letterSpacing: "0.06em",
                    textTransform: "uppercase",
                    marginBottom: 12,
                  }}
                >
                  Features Used
                </div>

                {[
                  { icon: "📈", label: "Price lags", desc: "1, 2, 3, 5, 10, 20 days" },
                  { icon: "〽️", label: "Moving averages", desc: "SMA 5/10/20/50, EMA 12/26" },
                  { icon: "📊", label: "MACD & signal line", desc: "12-26-9 configuration" },
                  { icon: "⚡", label: "RSI (14-period)", desc: "Momentum oscillator" },
                  { icon: "🎯", label: "Bollinger Bands", desc: "%B position in the band" },
                  { icon: "🌀", label: "Volatility", desc: "5- and 20-day rolling σ" },
                  { icon: "📦", label: "Volume ratio", desc: "vs 10-day moving average" },
                ].map(({ icon, label, desc }) => (
                  <div
                    key={label}
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      gap: 10,
                      padding: "8px 0",
                      borderBottom: "1px solid rgba(255,255,255,.05)",
                      fontSize: 13,
                    }}
                  >
                    <span style={{ fontSize: 16 }}>{icon}</span>
                    <div>
                      <div style={{ fontWeight: 600, color: "rgba(231,238,252,.85)" }}>
                        {label}
                      </div>
                      <div style={{ color: "rgba(231,238,252,.45)", fontSize: 12 }}>
                        {desc}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      {/* ── Landing: popular stocks grid (when nothing is selected) ── */}
      {!loading && !prediction && !error && (
        <div>
          <h2 style={{ fontSize: 22, fontWeight: 700, marginBottom: 16 }}>
            Popular Stocks
          </h2>
          <p style={{ color: "rgba(231,238,252,.45)", fontSize: 14, marginBottom: 20 }}>
            Click a stock to generate an ML prediction for its next-day closing price.
          </p>

          {popularLoading ? (
            <div style={{ color: "rgba(231,238,252,.55)" }}>Loading stocks…</div>
          ) : popularStocks.length === 0 ? (
            <div style={{ color: "rgba(231,238,252,.45)" }}>No symbols available.</div>
          ) : (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
                gap: 14,
              }}
            >
              {popularStocks.map((stock) => (
                <div
                  key={stock.symbol}
                  className="kpiCard"
                  style={{ cursor: "pointer" }}
                  onClick={() => runPrediction(stock.symbol)}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = "rgba(255,255,255,.06)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = "rgba(255,255,255,.03)";
                  }}
                >
                  <div className="kpiLabel">{stock.symbol}</div>
                  <div style={{ fontSize: 16, fontWeight: 700, marginTop: 4 }}>
                    {stock.name}
                  </div>
                  <div
                    style={{
                      fontSize: 12,
                      color: "rgba(99,179,237,.75)",
                      marginTop: 8,
                      fontWeight: 600,
                    }}
                  >
                    Predict →
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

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
        .btn:hover { background: rgba(255,255,255,.10); }
        .btn:disabled { opacity: 0.5; cursor: not-allowed; }
        .pos { color: rgba(53,208,127,.95); }
        .neg { color: rgba(255,107,107,.95); }
      `}</style>
    </div>
  );
}