// src/api/massive.js
// Massive REST client (temporary: direct-from-frontend).
// NOTE: This exposes your API key in the browser. For production, proxy via backend.

const KEY = process.env.REACT_APP_MASSIVE_API_KEY;

// Some Massive docs/examples use api.massive.com; if yours differs, change BASE.
// If you're getting 401, BASE might still be correct (401 means reached server).
const BASE = "https://api.massive.com";

function requireKey() {
  if (!KEY) {
    throw new Error(
      "Missing REACT_APP_MASSIVE_API_KEY. Add it to Frontend/kittycatquant/.env and restart npm start."
    );
  }
}

/**
 * Core request helper that tries common auth patterns.
 * Many APIs accept apiKey query param; some require X-API-Key or Authorization header.
 */
async function massiveFetch(path, { method = "GET" } = {}) {
  requireKey();

  // Try with apiKey as query param first (matches many Massive doc examples)
  const urlWithQuery =
    `${BASE}${path}` + (path.includes("?") ? "&" : "?") + `apiKey=${encodeURIComponent(KEY)}`;

  const attempts = [
    // 1) apiKey query param
    { url: urlWithQuery, init: { method } },

    // 2) X-API-Key header (common vendor pattern)
    { url: `${BASE}${path}`, init: { method, headers: { "X-API-Key": KEY } } },

    // 3) Authorization Bearer header (also common)
    { url: `${BASE}${path}`, init: { method, headers: { Authorization: `Bearer ${KEY}` } } },
  ];

  let lastErr = null;

  for (const a of attempts) {
    try {
      const res = await fetch(a.url, a.init);

      if (res.ok) {
        return res.json();
      }

      // Try to pull error body for better debugging
      let bodyText = "";
      try {
        bodyText = await res.text();
      } catch {
        bodyText = "";
      }

      const msg = `Massive request failed ${res.status} on ${a.url}\n${bodyText}`;
      lastErr = new Error(msg);

      // If 401/403, try next auth style; otherwise break
      if (res.status !== 401 && res.status !== 403) break;
    } catch (e) {
      lastErr = e;
    }
  }

  throw lastErr || new Error("Massive request failed (unknown error)");
}


/**
 * Fetch snapshot for ONE ticker.
 * Adjust the endpoint path if your Massive docs specify a different one.
 */
export async function getTickerSnapshot(symbol) {
    const sym = String(symbol || "").toUpperCase().trim();
    if (!sym) throw new Error("Symbol is required");
  
    // last 2 days (gives you enough to compute change)
    const to = new Date();
    const from = new Date(Date.now() - 1000 * 60 * 60 * 24 * 2);
  
    const fromISO = from.toISOString().slice(0, 10);
    const toISO = to.toISOString().slice(0, 10);
  
    // 1-minute aggregates (should be allowed under your "Minute aggregates" plan)
    const path = `/v2/aggs/ticker/${encodeURIComponent(sym)}/range/1/minute/${fromISO}/${toISO}`;
  
    const json = await massiveFetch(path);
    const results = json?.results || [];
  
    if (!Array.isArray(results) || results.length < 2) {
      return { symbol: sym, price: null, change: null, changePct: null, updatedAt: null };
    }
  
    const first = results[0];
    const last = results[results.length - 1];
  
    const price = last.c;                 // last close
    const baseline = first.o ?? first.c;  // first open/close as baseline
    const change = price - baseline;
    const changePct = baseline ? (change / baseline) * 100 : null;
  
    return {
      symbol: sym,
      price,
      change,
      changePct,
      updatedAt: new Date(last.t).toISOString(), // last candle time (ms)
    };
}
  

/**
 * Fetch snapshots for multiple symbols.
 * NOTE: This will do 1 request per symbol (rate limits!).
 * Keep watchlist small (3–5) or proxy via backend for batching/caching.
 */
export async function getSnapshots(symbols = []) {
  const uniq = Array.from(new Set(symbols.map((s) => String(s).toUpperCase().trim()))).filter(Boolean);
  const out = await Promise.all(uniq.map(getTickerSnapshot));
  return out;
}

/**
 * Fetch minute candles for a chart and return close prices (array of numbers).
 * Uses an aggregates-style endpoint.
 * If your Massive plan expects a different URL, change `path`.
 */
export async function getChartCandles(symbol = "SPY") {
  const sym = String(symbol || "").toUpperCase().trim();
  if (!sym) throw new Error("Chart symbol is required");

  // Get last 1 trading day-ish window using dates (simple, works for most agg APIs)
  // If Massive expects YYYY-MM-DD, use that. If it expects timestamps, adjust.
  const to = new Date();
  const from = new Date(Date.now() - 1000 * 60 * 60 * 24); // last 24h

  const fromISO = from.toISOString().slice(0, 10);
  const toISO = to.toISOString().slice(0, 10);

  // Aggregates endpoint pattern (commonly used by market data APIs)
  const path = `/v2/aggs/ticker/${encodeURIComponent(sym)}/range/1/minute/${fromISO}/${toISO}`;

  const json = await massiveFetch(path);

  // Normalize array of candle objects into close prices
  const results = json?.results || json?.data || [];
  const closes = Array.isArray(results) ? results.map((r) => r.c ?? r.close).filter((x) => x != null) : [];

  // Ensure numbers
  return closes.map((x) => (typeof x === "number" ? x : Number(x))).filter((n) => Number.isFinite(n));
}
