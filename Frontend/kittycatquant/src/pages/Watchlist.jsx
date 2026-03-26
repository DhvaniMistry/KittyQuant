import { useCallback, useEffect, useMemo, useState } from "react";
import "../styles/watchlist.css";

const API_BASE = process.env.REACT_APP_API_BASE_URL || "";
const POST_BASE = process.env.REACT_APP_POSTMAN_BASE_URL || "";

export default function Watchlist() {
  const [watchlists, setWatchlists] = useState([]);
  const [selectedWatchlistId, setSelectedWatchlistId] = useState(null);
  const [watchlistStocks, setWatchlistStocks] = useState([]);
  const [newWatchlistName, setNewWatchlistName] = useState("");
  const [loadingLists, setLoadingLists] = useState(false);
  const [loadingStocks, setLoadingStocks] = useState(false);
  const [creatingList, setCreatingList] = useState(false);
  const [addingStock, setAddingStock] = useState(false);
  const [error, setError] = useState("");
  const [stockSearchQuery, setStockSearchQuery] = useState("");
  const [stockSearchResults, setStockSearchResults] = useState([]);
  const [isSearchingStocks, setIsSearchingStocks] = useState(false);

  const userId = useMemo(() => {
    const storedUserId = localStorage.getItem("kcq_userId");
    if (storedUserId) return storedUserId;

    try {
      const user = JSON.parse(localStorage.getItem("kcq_user") || "{}");
      return user.userId || "";
    } catch {
      return "";
    }
  }, []);

  const selectedWatchlist = useMemo(
    () =>
      watchlists.find(
        (w) => String(w.id ?? w.watchlistId) === String(selectedWatchlistId)
      ) || null,
    [watchlists, selectedWatchlistId]
  );

  const fetchWatchlists = useCallback(async () => {
    setLoadingLists(true);
    setError("");

    try {
      if (!userId) throw new Error("No logged-in user found.");

      const res = await fetch(
        `${API_BASE}/api/watchlists?userId=${encodeURIComponent(userId)}`
      );

      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(
          `Failed to fetch watchlists: ${res.status} - ${errorText}`
        );
      }

      const data = await res.json();
      const lists = Array.isArray(data) ? data : [];
      setWatchlists(lists);

      if (lists.length > 0) {
        setSelectedWatchlistId((prev) => prev ?? (lists[0].id ?? lists[0].watchlistId));
      } else {
        setSelectedWatchlistId(null);
      }
    } catch (err) {
      console.error(err);
      setError(err.message || "Could not load watchlists.");
    } finally {
      setLoadingLists(false);
    }
  }, [userId]);

  const fetchWatchlistStocks = useCallback(async (watchlistId) => {
    setLoadingStocks(true);
    setError("");

    try {
      const res = await fetch(
        `${API_BASE}/api/watchlists/${watchlistId}/stocks`
      );

      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(`Failed to fetch stocks: ${res.status} - ${errorText}`);
      }

      const data = await res.json();
      setWatchlistStocks(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(err);
      setError(err.message || "Could not load watchlist stocks.");
      setWatchlistStocks([]);
    } finally {
      setLoadingStocks(false);
    }
  }, []);

  useEffect(() => {
    fetchWatchlists();
  }, [fetchWatchlists]);

  useEffect(() => {
    if (selectedWatchlistId) {
      fetchWatchlistStocks(selectedWatchlistId);
    } else {
      setWatchlistStocks([]);
    }

    setStockSearchQuery("");
    setStockSearchResults([]);
  }, [selectedWatchlistId, fetchWatchlistStocks]);

  useEffect(() => {
    if (!stockSearchQuery.trim()) {
      setStockSearchResults([]);
      setIsSearchingStocks(false);
      return;
    }

    if (!POST_BASE) {
      setStockSearchResults([]);
      setIsSearchingStocks(false);
      setError("Stock search endpoint is not configured.");
      return;
    }

    const timeout = setTimeout(async () => {
      setIsSearchingStocks(true);

      try {
        const res = await fetch(`${POST_BASE}/stocks`);
        if (!res.ok) throw new Error("Failed to fetch stocks");

        const data = await res.json();
        const query = stockSearchQuery.toLowerCase();

        const filtered = (data.stocks || []).filter((stock) => {
          const ticker = (stock.ticker || "").toLowerCase();
          const name = (stock.name || "").toLowerCase();
          return ticker.includes(query) || name.includes(query);
        });

        setStockSearchResults(filtered);
      } catch (err) {
        console.error("Stock search error:", err);
        setStockSearchResults([]);
      } finally {
        setIsSearchingStocks(false);
      }
    }, 250);

    return () => clearTimeout(timeout);
  }, [stockSearchQuery]);

  async function createWatchlist() {
    const name = newWatchlistName.trim();
    if (!name) return;

    setCreatingList(true);
    setError("");

    try {
      if (!userId) throw new Error("No logged-in user found.");

      const res = await fetch(`${API_BASE}/api/watchlists`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userId,
          name,
        }),
      });

      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(
          `Failed to create watchlist: ${res.status} - ${errorText}`
        );
      }

      const created = await res.json();
      const newWatchlistId = created.id ?? created.watchlistId;

      setNewWatchlistName("");
      await fetchWatchlists();

      if (newWatchlistId) {
        setSelectedWatchlistId(newWatchlistId);
        await fetchWatchlistStocks(newWatchlistId);
      }
    } catch (err) {
      console.error(err);
      setError(err.message || "Could not create watchlist.");
    } finally {
      setCreatingList(false);
    }
  }

  async function deleteWatchlist(watchlistId) {
    setError("");

    try {
      const res = await fetch(`${API_BASE}/api/watchlists/${watchlistId}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(
          `Failed to delete watchlist: ${res.status} - ${errorText}`
        );
      }

      const remaining = watchlists.filter(
        (w) => String(w.id ?? w.watchlistId) !== String(watchlistId)
      );

      setWatchlists(remaining);

      if (String(selectedWatchlistId) === String(watchlistId)) {
        setSelectedWatchlistId(
          remaining[0]?.id ?? remaining[0]?.watchlistId ?? null
        );
      }
    } catch (err) {
      console.error(err);
      setError(err.message || "Could not delete watchlist.");
    }
  }

  async function addSelectedStockToWatchlist(stock) {
    if (!selectedWatchlistId) {
      setError("No watchlist selected.");
      return;
    }

    setAddingStock(true);
    setError("");

    try {
      const res = await fetch(
        `${API_BASE}/api/watchlists/${selectedWatchlistId}/stocks`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ ticker: stock.ticker }),
        }
      );

      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(`Failed to add stock: ${res.status} - ${errorText}`);
      }

      setStockSearchQuery("");
      setStockSearchResults([]);
      await fetchWatchlistStocks(selectedWatchlistId);
    } catch (err) {
      console.error(err);
      setError(err.message || "Could not add stock to watchlist.");
    } finally {
      setAddingStock(false);
    }
  }

  async function removeStockFromWatchlist(symbolId) {
    if (!selectedWatchlistId) return;

    setError("");

    try {
      const res = await fetch(
        `${API_BASE}/api/watchlists/${selectedWatchlistId}/stocks/${symbolId}`,
        {
          method: "DELETE",
        }
      );

      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(`Failed to remove stock: ${res.status} - ${errorText}`);
      }

      setWatchlistStocks((prev) =>
        prev.filter(
          (stock) =>
            String(stock.symbolId ?? stock.id ?? stock.ticker) !== String(symbolId)
        )
      );
    } catch (err) {
      console.error(err);
      setError(err.message || "Could not remove stock.");
    }
  }

  return (
    <div className="watchlistPage">
      <div className="watchlistHeader">
        <div>
          <h1>Watchlist</h1>
          <p>Manage your watchlists and tracked stocks.</p>
        </div>
      </div>

      {error && <div className="watchlistError">{error}</div>}

      <div className="watchlistLayout">
        <aside className="watchlistSidebar">
          <div className="watchlistCard">
            <h2>Your Watchlists</h2>

            <div className="watchlistCreateRow">
              <input
                type="text"
                placeholder="New watchlist name"
                value={newWatchlistName}
                onChange={(e) => setNewWatchlistName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") createWatchlist();
                }}
              />
              <button
                onClick={createWatchlist}
                disabled={creatingList || !newWatchlistName.trim()}
              >
                {creatingList ? "Creating..." : "Create"}
              </button>
            </div>

            {loadingLists ? (
              <div className="watchlistMuted">Loading watchlists...</div>
            ) : watchlists.length === 0 ? (
              <div className="watchlistMuted">No watchlists yet.</div>
            ) : (
              <div className="watchlistList">
                {watchlists.map((watchlist) => {
                  const id = watchlist.id ?? watchlist.watchlistId;
                  const name =
                    watchlist.name ?? watchlist.title ?? `Watchlist ${id}`;
                  const isActive = String(id) === String(selectedWatchlistId);

                  return (
                    <div
                      key={id}
                      className={`watchlistItem ${isActive ? "active" : ""}`}
                      onClick={() => setSelectedWatchlistId(id)}
                    >
                      <div className="watchlistItemMain">
                        <div className="watchlistItemName">{name}</div>
                      </div>

                      <button
                        className="dangerBtn"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteWatchlist(id);
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </aside>

        <section className="watchlistContent">
          <div className="watchlistCard">
            <div className="watchlistContentHeader">
              <div>
                <h2>
                  {selectedWatchlist?.name ??
                    selectedWatchlist?.title ??
                    "Select a Watchlist"}
                </h2>
                <p>
                  {selectedWatchlistId
                    ? "View and manage stocks in this watchlist."
                    : "Choose a watchlist from the left."}
                </p>
              </div>
            </div>

            {selectedWatchlistId && (
              <div className="watchlistCreateRow">
                <div style={{ position: "relative", flex: 1 }}>
                  <input
                    type="text"
                    placeholder="Search stock (e.g. AAPL or Apple)"
                    value={stockSearchQuery}
                    onChange={(e) => setStockSearchQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && stockSearchResults.length > 0) {
                        addSelectedStockToWatchlist(stockSearchResults[0]);
                      }
                    }}
                  />

                  {isSearchingStocks && (
                    <div className="watchlistMuted" style={{ marginTop: 8 }}>
                      Searching stocks...
                    </div>
                  )}

                  {!isSearchingStocks &&
                    stockSearchQuery.trim() &&
                    stockSearchResults.length > 0 && (
                      <div className="stockDropdown">
                        {stockSearchResults.slice(0, 8).map((stock) => (
                          <div
                            key={stock.ticker}
                            className="stockItem"
                            onClick={() => addSelectedStockToWatchlist(stock)}
                          >
                            <div className="stockItemTicker">{stock.ticker}</div>
                            <div className="stockItemName">{stock.name}</div>
                          </div>
                        ))}
                      </div>
                    )}

                  {!isSearchingStocks &&
                    stockSearchQuery.trim() &&
                    stockSearchResults.length === 0 && (
                      <div className="watchlistMuted" style={{ marginTop: 8 }}>
                        No matching stocks found.
                      </div>
                    )}
                </div>

                <button
                  disabled={addingStock || stockSearchResults.length === 0}
                  onClick={() => {
                    if (stockSearchResults.length > 0) {
                      addSelectedStockToWatchlist(stockSearchResults[0]);
                    }
                  }}
                >
                  {addingStock ? "Adding..." : "Add Stock"}
                </button>
              </div>
            )}

            {!selectedWatchlistId ? (
              <div className="watchlistMuted">No watchlist selected.</div>
            ) : loadingStocks ? (
              <div className="watchlistMuted">Loading stocks...</div>
            ) : watchlistStocks.length === 0 ? (
              <div className="watchlistMuted">
                No stocks in this watchlist yet.
              </div>
            ) : (
              <div className="watchlistTableWrap">
                <table className="watchlistTable">
                  <thead>
                    <tr>
                      <th>Symbol</th>
                      <th>Name</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {watchlistStocks.map((stock) => {
                      const symbolId = stock.symbolId ?? stock.id ?? stock.ticker;
                      const symbol = stock.symbol?.ticker ?? stock.ticker ?? "—";
                      const name = stock.symbol?.name ?? stock.name ?? "—";

                      return (
                        <tr key={symbolId}>
                          <td>{symbol}</td>
                          <td>{name}</td>
                          <td>
                            <button
                              className="dangerBtn"
                              onClick={() => removeStockFromWatchlist(symbolId)}
                            >
                              Remove
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}