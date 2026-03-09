// src/pages/KittySayYouDo.jsx
import { useEffect, useMemo, useRef, useState } from "react";
import "../styles/kittychat.css";

/**
 * KittySayYouDo (ChatGPT-style)
 * - Left column: chats list (+ New chat, search, delete chat)
 * - Right column: conversation thread (ONLY messages scroll)
 * - Composer fixed at bottom
 * - Optional "Image" button (mock)
 * - Persists chats in localStorage
 */

const LS_KEY = "kcq_chat_threads_v1";

function uid() {
  return Math.random().toString(16).slice(2) + Date.now().toString(16);
}

function clampStr(s, n) {
  if (!s) return "";
  return s.length > n ? s.slice(0, n - 1) + "…" : s;
}

function loadThreads() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (!Array.isArray(parsed)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function saveThreads(threads) {
  localStorage.setItem(LS_KEY, JSON.stringify(threads));
}

function makeNewThread() {
  const id = uid();
  return {
    id,
    title: "New chat",
    updatedAt: Date.now(),
    messages: [
      {
        id: uid(),
        role: "ai",
        type: "text",
        text: "New chat started. What do you want to talk about?",
        ts: Date.now(),
      },
    ],
  };
}

function AvatarPill({ label }) {
  return (
    <div
      style={{
        width: 32,
        height: 32,
        borderRadius: 999,
        display: "grid",
        placeItems: "center",
        border: "1px solid rgba(255,255,255,.10)",
        background: "rgba(255,255,255,.04)",
        color: "rgba(231,238,252,.9)",
        fontWeight: 800,
        fontSize: 13,
        flex: "0 0 auto",
      }}
      title={label}
    >
      {label}
    </div>
  );
}

function XIcon({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <path
        d="M18 6L6 18M6 6l12 12"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function SearchIcon({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <path
        d="M21 21l-4.35-4.35M10.5 18a7.5 7.5 0 1 1 0-15 7.5 7.5 0 0 1 0 15z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function ImageIcon({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <path
        d="M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6z"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path
        d="M8 14l2.5-2.5L14 15l2-2 2 2"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M9 9.2h.01"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function KittySayYouDo() {
  // Load or initialize threads
  const [threads, setThreads] = useState(() => {
    const existing = loadThreads();
    if (existing && existing.length) return existing;
    return [makeNewThread()];
  });

  const [activeId, setActiveId] = useState(() => {
    const existing = loadThreads();
    if (existing && existing.length) return existing[0].id;
    return null;
  });

  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState("");

  const messagesEndRef = useRef(null);
  const messagesWrapRef = useRef(null);

  // Persist
  useEffect(() => {
    saveThreads(threads);
  }, [threads]);

  // Ensure activeId valid
  useEffect(() => {
    if (!activeId && threads.length) setActiveId(threads[0].id);
    if (activeId && !threads.some((t) => t.id === activeId) && threads.length) {
      setActiveId(threads[0].id);
    }
  }, [activeId, threads]);

  const activeThread = useMemo(
    () => threads.find((t) => t.id === activeId) || threads[0],
    [threads, activeId]
  );

  const filteredThreads = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return threads.slice().sort((a, b) => b.updatedAt - a.updatedAt);

    return threads
      .filter((t) => {
        const inTitle = (t.title || "").toLowerCase().includes(q);
        const inMsgs = (t.messages || []).some((m) =>
          (m.text || "").toLowerCase().includes(q)
        );
        return inTitle || inMsgs;
      })
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }, [threads, search]);

  // Scroll to bottom when switching chats
  useEffect(() => {
    const to = setTimeout(() => {
      if (messagesWrapRef.current) {
        messagesWrapRef.current.scrollTop = messagesWrapRef.current.scrollHeight;
      }
    }, 0);
    return () => clearTimeout(to);
  }, [activeId]);

  // Scroll to bottom on new message
  useEffect(() => {
    const to = setTimeout(() => {
      if (messagesEndRef.current) {
        messagesEndRef.current.scrollIntoView({ behavior: "smooth", block: "end" });
      }
    }, 0);
    return () => clearTimeout(to);
  }, [activeThread?.messages?.length]);

  function newChat() {
    const t = makeNewThread();
    setThreads((prev) => [t, ...prev]);
    setActiveId(t.id);
    setSearch("");
  }

  function deleteChat(id) {
    setThreads((prev) => prev.filter((t) => t.id !== id));

    if (activeId === id) {
      const remaining = threads.filter((t) => t.id !== id);
      setActiveId(remaining[0]?.id || null);
    }
  }

  function renameIfNeeded(thread, userText) {
    if (!thread) return;
    if (thread.title !== "New chat") return;

    const nextTitle = clampStr(userText.trim(), 28) || "New chat";
    setThreads((prev) =>
      prev.map((t) => (t.id === thread.id ? { ...t, title: nextTitle } : t))
    );
  }

  function appendMessage(role, type, payload) {
    if (!activeThread) return;

    setThreads((prev) =>
      prev.map((t) => {
        if (t.id !== activeThread.id) return t;
        return {
          ...t,
          updatedAt: Date.now(),
          messages: [
            ...(t.messages || []),
            { id: uid(), role, type, ts: Date.now(), ...payload },
          ],
        };
      })
    );
  }

  async function send() {
    const text = draft.trim();
    if (!text) return;

    renameIfNeeded(activeThread, text);
    setDraft("");
    appendMessage("you", "text", { text });

    // Mock AI response
    setTimeout(() => {
      appendMessage("ai", "text", {
        text: `Hello Dhvani, what are you upto? Still want to buy silver with the price shoot?`,
      });
    }, 450);
  }

  async function generateImage() {
    appendMessage("ai", "text", { text: "Generating image… (mock)" });

    setTimeout(() => {
      appendMessage("ai", "image", {
        imageUrl:
          "https://images.unsplash.com/photo-1545239351-1141bd82e8a6?auto=format&fit=crop&w=1200&q=70",
        caption: "Mock generated image. Wire this to your image endpoint later.",
      });
    }, 650);
  }

  function onComposerKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  }

  const headerTitle = activeThread?.title || "Chat";
  const headerUpdated = activeThread?.updatedAt
    ? `Updated · ${new Date(activeThread.updatedAt).toLocaleString()}`
    : "Updated · —";

  return (
    <div className="kcqChatPage">
      {/* Header */}
      <div className="kcqChatHeader">
        <div>
          <div className="title">{headerTitle}</div>
          <div className="sub">{headerUpdated}</div>
        </div>

        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <button className="kcqVioletBtn" onClick={generateImage} title="Mock image">
            <span style={{ display: "inline-flex", gap: 8, alignItems: "center" }}>
              <ImageIcon /> Image
            </span>
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="kcqChatBody">
        {/* Left: chats list */}
        <aside className="kcqChatList">
          <div className="top">
            <button
              className="kcqVioletBtn"
              style={{ width: "100%", justifyContent: "center", display: "inline-flex" }}
              onClick={newChat}
            >
              + New chat
            </button>

            <div style={{ marginTop: 10, position: "relative" }}>
              <div
                style={{
                  position: "absolute",
                  left: 10,
                  top: "50%",
                  transform: "translateY(-50%)",
                  color: "rgba(231,238,252,.55)",
                }}
              >
                <SearchIcon />
              </div>

              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search chats…"
                style={{
                  width: "100%",
                  padding: "12px 12px 12px 34px",
                  borderRadius: 12,
                  border: "1px solid rgba(255,255,255,.10)",
                  background: "rgba(0,0,0,.16)",
                  color: "rgba(231,238,252,1)",
                  outline: "none",
                }}
              />
            </div>
          </div>

          <div className="list">
            {filteredThreads.length === 0 ? (
              <div style={{ padding: 12, color: "rgba(231,238,252,.6)" }}>
                No chats found.
              </div>
            ) : (
              filteredThreads.map((t) => {
                const isActive = t.id === activeId;
                const preview =
                  (t.messages || [])
                    .slice()
                    .reverse()
                    .find((m) => m.type === "text")?.text || "";

                const ts = t.updatedAt ? new Date(t.updatedAt).toLocaleString() : "";

                return (
                  <div
                    key={t.id}
                    className={`kcqChatItem ${isActive ? "active" : ""}`}
                    onClick={() => setActiveId(t.id)}
                    style={{
                      border: "1px solid rgba(255,255,255,.08)",
                      borderRadius: 16,
                      background: isActive
                        ? "rgba(167,139,250,.12)"
                        : "rgba(255,255,255,.03)",
                      padding: 14,
                      marginBottom: 12,
                      cursor: "pointer",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                      <div style={{ fontWeight: 900, fontSize: 16 }}>
                        {clampStr(t.title || "Chat", 22)}
                      </div>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteChat(t.id);
                        }}
                        title="Delete chat"
                        style={{
                          width: 30,
                          height: 30,
                          borderRadius: 10,
                          border: "1px solid rgba(255,255,255,.10)",
                          background: "rgba(255,255,255,.04)",
                          color: "rgba(231,238,252,.75)",
                          display: "grid",
                          placeItems: "center",
                          cursor: "pointer",
                          flex: "0 0 auto",
                        }}
                      >
                        <XIcon />
                      </button>
                    </div>

                    <div style={{ marginTop: 8, color: "rgba(231,238,252,.55)", fontSize: 12 }}>
                      {ts}
                    </div>

                    <div style={{ marginTop: 8, color: "rgba(231,238,252,.70)", fontSize: 13 }}>
                      {clampStr(preview, 70)}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </aside>

        {/* Right: thread */}
        <section className="kcqChatThread">
          <div className="kcqChatMessages" ref={messagesWrapRef}>
            {(activeThread?.messages || []).map((m) => {
              const isYou = m.role === "you";
              const bubbleClass = isYou ? "kcqBubbleYou" : "kcqBubbleAI";

              return (
                <div
                  key={m.id}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "36px 1fr",
                    gap: 10,
                    marginBottom: 14,
                    alignItems: "start",
                  }}
                >
                  <AvatarPill label={isYou ? "You" : "AI"} />

                  <div
                    className={bubbleClass}
                    style={{
                      borderRadius: 18,
                      padding: 14,
                      color: "rgba(231,238,252,.92)",
                      boxShadow: "0 12px 40px rgba(0,0,0,.18)",
                    }}
                  >
                    {m.type === "image" ? (
                      <div>
                        <div
                          style={{
                            width: "100%",
                            borderRadius: 16,
                            overflow: "hidden",
                            border: "1px solid rgba(255,255,255,.10)",
                            background: "rgba(0,0,0,.12)",
                          }}
                        >
                          <img
                            src={m.imageUrl}
                            alt={m.caption || "Generated"}
                            style={{ width: "100%", height: "auto", display: "block" }}
                          />
                        </div>

                        {m.caption && (
                          <div style={{ marginTop: 10, color: "rgba(231,238,252,.75)", fontSize: 13 }}>
                            {m.caption}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div style={{ whiteSpace: "pre-wrap", lineHeight: 1.55, fontSize: 15 }}>
                        {m.text}
                      </div>
                    )}

                    <div style={{ marginTop: 10, fontSize: 12, color: "rgba(231,238,252,.45)" }}>
                      {new Date(m.ts).toLocaleTimeString()}
                    </div>
                  </div>
                </div>
              );
            })}

            <div ref={messagesEndRef} />
          </div>

          {/* Composer (fixed) */}
          <div className="kcqChatComposer">
            <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
              <textarea
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={onComposerKeyDown}
                placeholder="Message KittyCatQuant AI… (Enter to send, Shift+Enter for new line)"
                style={{
                  flex: 1,
                  resize: "none",
                  minHeight: 48,
                  maxHeight: 120,
                  padding: "12px 12px",
                  borderRadius: 14,
                  border: "1px solid rgba(255,255,255,.10)",
                  background: "rgba(0,0,0,.16)",
                  color: "rgba(231,238,252,1)",
                  outline: "none",
                  lineHeight: 1.35,
                }}
              />

              <button
                className="kcqVioletBtn"
                onClick={send}
                disabled={!draft.trim()}
                style={{
                  opacity: draft.trim() ? 1 : 0.55,
                  cursor: draft.trim() ? "pointer" : "not-allowed",
                }}
              >
                Send
              </button>
            </div>

            <div style={{ marginTop: 10, color: "rgba(231,238,252,.45)", fontSize: 12 }}>
              Tip: wire this to your backend later and store messages per userId.
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}