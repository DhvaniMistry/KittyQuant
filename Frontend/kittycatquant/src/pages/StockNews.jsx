// src/pages/StockNews.jsx
import { useEffect, useMemo, useState, useRef } from "react";
import "../styles/dashboard.css";

const LS_KEY = "kcq_saved_news_ids";
const API_BASE = process.env.REACT_APP_API_BASE_URL || "";
const userId = localStorage.getItem("kcq_userId") || ""; 

function HeartIcon({ filled = false, size = 18 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill={filled ? "currentColor" : "none"}
      xmlns="http://www.w3.org/2000/svg"
      style={{ display: "block" }}
    >
      <path
        d="M12 21s-7-4.35-9.33-8.28C.6 9.2 2.18 6 5.55 6c1.74 0 3.04.86 3.86 1.86C10.23 6.86 11.53 6 13.27 6c3.37 0 4.95 3.2 2.88 6.72C19 16.65 12 21 12 21z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function SearchIcon({ size = 16 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 26 26"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ display: "block", flexShrink: 0 }}
    >
      <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.8" />
      <path d="M16.5 16.5L21 21" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function normalizeArticle(a, idx) {
  const id = a?.id || `article_${idx}`;
  const source = a?.sourceName || "Unknown";
  const title = a?.title || "Untitled";
  const image = a?.image || "";
  const url = a?.url || "";
  const publishedAt = a?.publishedAt ? new Date(a.publishedAt) : null;

  return {
    id,
    source,
    title,
    image,
    url,
    time: publishedAt ? publishedAt.toLocaleString() : "",
    content: a?.content || a?.description || "",
    description: a?.description || "",
    favorited: a?.favorited || false,
  };
}

export default function StockNews() {
  const [expandedId, setExpandedId] = useState(null);
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchInput, setSearchInput] = useState("");

  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [err, setErr] = useState(null);
  const [articlesRaw, setArticlesRaw] = useState([]);

  // const [savedIds, setSavedIds] = useState([]);
  const pendingFavorites = useRef(new Set());
  
  const searchTimeoutRef = useRef(null);

  // saved ids persisted
  const [savedIds, setSavedIds] = useState(() => {
    try {
      const raw = localStorage.getItem(LS_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(LS_KEY, JSON.stringify(savedIds));
  }, [savedIds]);

  const savedSet = useMemo(() => new Set(savedIds), [savedIds]);

  const articles = useMemo(() => {
    const normalized = (articlesRaw || []).map(normalizeArticle);
    if (!showSavedOnly) return normalized;
    return normalized.filter((a) => savedSet.has(a.id));
  }, [articlesRaw, showSavedOnly, savedSet]);

  function toggleArticle(id) {
    setExpandedId((prev) => (prev === id ? null : id));
  }

  function toggleSave(id) {
    setSavedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      return [id, ...prev];
    });
  }

  async function fetchHeadlines() {
    try {
      setLoading(true);
      setErr(null);

      const url = `${API_BASE}/api/articles/headlines?lang=en&country=us&page=1&max=10`;
      const res = await fetch(url);
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data?.message || `Request failed (${res.status})`);
      }

      const arr = Array.isArray(data) ? data : [];
      setArticlesRaw(arr);
    } catch (e) {
      console.error(e);
      setErr(e?.message || String(e));
      setArticlesRaw([]);
    } finally {
      setLoading(false);
    }
  }

  async function fetchFavorites() {
    try {
      setLoading(true);
      setErr(null);

      const url = `${API_BASE}/api/articles/favorites`;
      const res = await fetch(url);
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data?.message || `Request failed (${res.status})`);
      }

      const arr = Array.isArray(data) ? data : [];
      setArticlesRaw(arr);
    } catch (e) {
      console.error(e);
      setErr(e?.message || String(e));
      setArticlesRaw([]);
    } finally {
      setLoading(false);
    }
  }

  // async function makeFavorite() {
  //   try {
  //     setLoading(true);
  //     setErr(null);

  //     await axios.post(
  //       `${API_BASE}/api/articles/favorites/${a.id}`
  //     );

  //     // const url = `${API_BASE}/api/articles/favorites`;
  //     // const res = await fetch(url);
  //     // const data = await res.json();

  //     if (!res.ok) {
  //       throw new Error(data?.message || `Request failed (${res.status})`);
  //     }

  //     const arr = Array.isArray(data) ? data : [];
  //     setArticlesRaw(arr);
  //   } catch (e) {
  //     console.error(e);
  //     setErr(e?.message || String(e));
  //     setArticlesRaw([]);
  //   } finally {
  //     setLoading(false);
  //   }
  // }

  async function fetchSearch(query) {
    try {
      setSearching(true);
      setErr(null);

      const url = `${API_BASE}/api/articles/search?q=${encodeURIComponent(query)}&lang=en&country=us&page=1&max=10`;
      const res = await fetch(url);
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data?.message || `Request failed (${res.status})`);
      }

      const arr = Array.isArray(data) ? data : [];
      setArticlesRaw(arr);
    } catch (e) {
      console.error(e);
      setErr(e?.message || String(e));
      setArticlesRaw([]);
    } finally {
      setSearching(false);
    }
  }

  function handleSearchChange(e) {
    const val = e.target.value;
    setSearchInput(val);

    clearTimeout(searchTimeoutRef.current);

    if (val.trim() === "") {
      // Empty query → go back to headlines
      setSearchQuery("");
      fetchHeadlines();
      return;
    }

    searchTimeoutRef.current = setTimeout(() => {
      setSearchQuery(val.trim());
      fetchSearch(val.trim());
    }, 400);
  }

  function clearSearch() {
    setSearchInput("");
    setSearchQuery("");
    fetchHeadlines();
  }

  useEffect(() => {
    fetchHeadlines();
    return () => clearTimeout(searchTimeoutRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const savedCount = savedIds.length;
  const isLoadingAny = loading || searching;

  return (
    <div className="main">
      {/* Header row */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          marginBottom: 12,
          flexWrap: "wrap",
        }}
      >
        <div>
          <div style={{ fontSize: 22, fontWeight: 900, letterSpacing: ".2px" }}>
            Stock News
          </div>
          <div style={{ color: "rgba(231,238,252,.55)", fontSize: 13, marginTop: 4 }}>
            Latest Headlines{searchQuery ? ` for "${searchQuery}"` : ""}
          </div>
        </div>

        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <button className="btn" onClick={fetchHeadlines} disabled={isLoadingAny}>
            {isLoadingAny ? "Loading…" : "Refresh"}
          </button>

          <button
            className="btn"
            onClick={fetchFavorites}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              borderRadius: 12,
              background: showSavedOnly ? "rgba(255,107,107,.16)" : "rgba(255,255,255,.04)",
              borderColor: showSavedOnly ? "rgba(255,107,107,.35)" : "rgba(255,255,255,.10)",
              color: showSavedOnly ? "rgba(255,107,107,.95)" : "rgba(231,238,252,.85)",
            }}
            title={showSavedOnly ? "Showing saved" : "Show saved"}
          >
            <HeartIcon filled={showSavedOnly} size={18} />
            Saved ({savedCount})
          </button>
        </div>
      </div>

      {/* Search bar */}
      <div
        style={{
          position: "relative",
          marginBottom: 14,
        }}
      >
        <div
          style={{
            position: "absolute",
            left: 14,
            top: "50%",
            transform: "translateY(-50%)",
            color: "rgba(231,238,252,.4)",
            pointerEvents: "none",
            display: "flex",
            alignItems: "center",
          }}
        >
          <SearchIcon size={16} />
        </div>

        <input
          type="text"
          value={searchInput}
          onChange={handleSearchChange}
          placeholder="Search articles by headline"
          style={{
            width: "100%",
            boxSizing: "border-box",
            padding: "10px 40px 10px 40px",
            borderRadius: 14,
            border: "1px solid rgba(255,255,255,.10)",
            background: "rgba(255,255,255,.04)",
            color: "rgba(231,238,252,.9)",
            fontSize: 14,
            outline: "none",
            transition: "border-color .2s ease, background .2s ease",
          }}
          onFocus={(e) => {
            e.target.style.borderColor = "rgba(255,255,255,.22)";
            e.target.style.background = "rgba(255,255,255,.07)";
          }}
          onBlur={(e) => {
            e.target.style.borderColor = "rgba(255,255,255,.10)";
            e.target.style.background = "rgba(255,255,255,.04)";
          }}
        />

        {/* Clear button — shown only when there's input */}
        {searchInput && (
          <button
            onClick={clearSearch}
            style={{
              position: "absolute",
              right: 10,
              top: "50%",
              transform: "translateY(-50%)",
              background: "none",
              border: "none",
              cursor: "pointer",
              color: "rgba(231,238,252,.45)",
              padding: "4px 6px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: 6,
              fontSize: 16,
              lineHeight: 1,
            }}
            title="Clear search"
          >
            ×
          </button>
        )}
      </div>

      {/* Error */}
      {err && (
        <div
          style={{
            border: "1px solid rgba(255,107,107,.35)",
            background: "rgba(255,107,107,.10)",
            borderRadius: 14,
            padding: 12,
            color: "rgba(231,238,252,.9)",
            marginBottom: 14,
          }}
        >
          <strong style={{ color: "salmon" }}>News error:</strong> {err}
        </div>
      )}

      {/* List container */}
      <div
        style={{
          marginTop: 10,
          border: "1px solid rgba(255,255,255,.08)",
          borderRadius: 22,
          background: "rgba(255,255,255,.03)",
          overflow: "hidden",
        }}
      >
        {isLoadingAny ? (
          <div style={{ padding: 22, color: "rgba(231,238,252,.65)" }}>
            {searching ? "Searching…" : "Loading articles…"}
          </div>
        ) : articles.length === 0 ? (
          <div style={{ padding: 22, color: "rgba(231,238,252,.65)" }}>
            {showSavedOnly
              ? "No saved articles yet. Tap the heart on an article to save it."
              : searchQuery
              ? `No articles found for "${searchQuery}".`
              : "No articles to show."}
          </div>
        ) : (
          articles.map((a, idx) => {
            const isOpen = expandedId === a.id;
            const isSaved = savedSet.has(a.id);

            return (
              <div
                key={a.id}
                style={{
                  padding: 18,
                  borderBottom:
                    idx === articles.length - 1
                      ? "none"
                      : "1px solid rgba(255,255,255,.06)",
                }}
              >
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 112px",
                    gap: 14,
                    alignItems: "center",
                  }}
                >
                  <div>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 10,
                        flexWrap: "wrap",
                      }}
                    >
                      <div
                        style={{
                          color: "rgba(231,238,252,.55)",
                          fontSize: 13,
                          fontWeight: 700,
                        }}
                      >
                        {a.source}
                        {a.time ? ` · ${a.time}` : ""}
                      </div>

                      <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                        {/* Open original */}
                        {a.url ? (
                          <a
                            className="btn"
                            href={a.url}
                            target="_blank"
                            rel="noreferrer"
                            style={{
                              padding: "8px 10px",
                              borderRadius: 12,
                              display: "inline-flex",
                              alignItems: "center",
                              justifyContent: "center",
                            }}
                            title="Open original"
                          >
                            Open
                          </a>
                        ) : null}

                        {/* Heart save button */}
                        <button
                          onClick={() => toggleSave(a.id)}
                          className="btn"
                          title={isSaved ? "Unsave" : "Save"}
                          style={{
                            padding: "8px 10px",
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            borderRadius: 12,
                            background: isSaved
                              ? "rgba(255,107,107,.16)"
                              : "rgba(255,255,255,.04)",
                            borderColor: isSaved
                              ? "rgba(255,107,107,.35)"
                              : "rgba(255,255,255,.10)",
                            color: isSaved
                              ? "rgba(255,107,107,.95)"
                              : "rgba(231,238,252,.85)",
                          }}
                        >
                          <HeartIcon filled={isSaved} />
                        </button>
                      </div>
                    </div>

                    <div
                      style={{
                        marginTop: 10,
                        fontSize: 22,
                        fontWeight: 900,
                        lineHeight: 1.15,
                      }}
                    >
                      {a.title}
                    </div>

                    <button
                      className="btn"
                      style={{ marginTop: 12 }}
                      onClick={() => toggleArticle(a.id)}
                    >
                      {isOpen ? "Close" : "Read More"}
                    </button>
                  </div>

                  <div
                    style={{
                      width: 112,
                      height: 112,
                      borderRadius: 20,
                      overflow: "hidden",
                      border: "1px solid rgba(255,255,255,.10)",
                      background: "rgba(0,0,0,.18)",
                    }}
                  >
                    {a.image ? (
                      <img
                        src={a.image}
                        alt=""
                        style={{ width: "100%", height: "100%", objectFit: "cover" }}
                      />
                    ) : null}
                  </div>
                </div>

                {/* Expanded content */}
                <div
                  style={{
                    marginTop: isOpen ? 18 : 0,
                    maxHeight: isOpen ? 520 : 0,
                    opacity: isOpen ? 1 : 0,
                    overflow: "hidden",
                    transition: "all .35s ease",
                  }}
                >
                  <div
                    style={{
                      padding: isOpen ? "12px 0 6px" : 0,
                      color: "rgba(231,238,252,.85)",
                      lineHeight: 1.55,
                      fontSize: 15,
                    }}
                  >
                    {a.content || a.description || "No preview available."}
                    {a.url ? (
                      <div style={{ marginTop: 12 }}>
                        <a href={a.url} target="_blank" rel="noreferrer">
                          Read full article →
                        </a>
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}