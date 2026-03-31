// src/pages/KittySayYouDo.jsx
import { useEffect, useMemo, useRef, useState } from "react";
import "../styles/kittychat.css";

const API_BASE = process.env.REACT_APP_API_BASE_URL || "";

function clampStr(s, n) {
  if (!s) return "";
  return s.length > n ? s.slice(0, n - 1) + "…" : s;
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

function normalizeThread(thread) {
  const lastTs =
    Array.isArray(thread.messages) && thread.messages.length > 0
      ? new Date(thread.messages[thread.messages.length - 1].timestamp).getTime()
      : Date.now();

  return {
    id: thread.id,
    title: thread.sessionName || "New chat",
    updatedAt: lastTs,
  };
}

function normalizeMessage(message) {
  return {
    id: message.id || crypto.randomUUID(),
    role: message.role === "user" ? "you" : "ai",
    type: "text",
    text: message.message || "",
    ts: message.timestamp ? new Date(message.timestamp).getTime() : Date.now(),
  };
}

export default function KittySayYouDo() {
  const [threads, setThreads] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [messagesByChat, setMessagesByChat] = useState({});
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState("");
  const [loadingThreads, setLoadingThreads] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);

  const messagesEndRef = useRef(null);
  const messagesWrapRef = useRef(null);

  useEffect(() => {
    fetchChats();
    // eslint-disable-next-line
  }, []);

  useEffect(() => {
    if (activeId) {
      fetchChatMessages(activeId);
    }// eslint-disable-next-line
  }, [activeId]);

  useEffect(() => {
    const to = setTimeout(() => {
      if (messagesWrapRef.current) {
        messagesWrapRef.current.scrollTop = messagesWrapRef.current.scrollHeight;
      }
    }, 0);
    return () => clearTimeout(to);
  }, [activeId]);

  useEffect(() => {
    const to = setTimeout(() => {
      if (messagesEndRef.current) {
        messagesEndRef.current.scrollIntoView({ behavior: "smooth", block: "end" });
      }
    }, 0);
    return () => clearTimeout(to);
  }, [activeId, messagesByChat]);

  const user = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem("kcq_user") || "{}");
    } catch {
      return {};
    }
  }, []);
  const userId =
      localStorage.getItem("kcq_userId") ||
      user.userId ||
      "Not available";


  async function fetchChats() {
    if (!userId || userId === "Not available") {
      setThreads([]);
      setLoadingThreads(false);
      return;
    }

    setLoadingThreads(true);
    try {
      const res = await fetch(`${API_BASE}/api/chat/${userId}`);
      if (!res.ok) throw new Error("Failed to load chats");

      const data = await res.json();
      const normalized = Array.isArray(data) ? data.map(normalizeThread) : [];

      setThreads(normalized);

      if (!activeId && normalized.length > 0) {
        setActiveId(normalized[0].id);
      }
    } catch (error) {
      console.error("Error loading chats:", error);
      setThreads([]);
    } finally {
      setLoadingThreads(false);
    }
  }

  async function fetchChatMessages(chatId) {
    if (!userId || userId === "Not available" || !chatId) return;

    setLoadingMessages(true);
    try {
      const res = await fetch(`${API_BASE}/api/chat/${userId}/${chatId}`);
      if (!res.ok) throw new Error("Failed to load chat messages");

      const data = await res.json();
      const normalizedMessages = Array.isArray(data?.messages)
        ? data.messages.map(normalizeMessage)
        : [];

      setMessagesByChat((prev) => ({
        ...prev,
        [chatId]: normalizedMessages,
      }));
    } catch (error) {
      console.error("Error loading messages:", error);
      setMessagesByChat((prev) => ({
        ...prev,
        [chatId]: [],
      }));
    } finally {
      setLoadingMessages(false);
    }
  }

  async function newChat() {
    if (!userId || userId === "Not available") return;

    try {
      const res = await fetch(`${API_BASE}/api/chat/${userId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify("New chat"),
      });

      if (!res.ok) throw new Error("Failed to create chat");

      const data = await res.json();
      const newThread = normalizeThread(data);

      setThreads((prev) => [newThread, ...prev]);
      setMessagesByChat((prev) => ({
        ...prev,
        [newThread.id]: Array.isArray(data.messages)
          ? data.messages.map(normalizeMessage)
          : [],
      }));
      setActiveId(newThread.id);
      setSearch("");
    } catch (error) {
      console.error("Error creating chat:", error);
    }
  }

  async function deleteChat(id) {
    try {
      const res = await fetch(`${API_BASE}/api/chat/${userId}/${id}`, {
        method: "DELETE",
      });

      if (!res.ok) throw new Error("Failed to delete chat");

      const remaining = threads.filter((t) => t.id !== id);
      setThreads(remaining);

      setMessagesByChat((prev) => {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      });

      if (activeId === id) {
        setActiveId(remaining[0]?.id || null);
      }
    } catch (error) {
      console.error("Error deleting chat:", error);
    }
  }

  async function renameChat(chatId, newTitle) {
    if (!userId || userId === "Not available" || !chatId || !newTitle?.trim()) return;

    try {
      const res = await fetch(`${API_BASE}/api/chat/${userId}/${chatId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newTitle.trim()),
      });

      if (!res.ok) throw new Error("Failed to rename chat");

      const data = await res.json();

      setThreads((prev) =>
        prev.map((t) =>
          t.id === chatId
            ? {
                ...t,
                title: data.sessionName || newTitle.trim(),
                updatedAt: Date.now(),
              }
            : t
        )
      );
    } catch (error) {
      console.error("Error renaming chat:", error);
    }
  }
  async function send() {
    const text = draft.trim();
    if (!text || !activeId) return;

    const optimisticUserMessage = {
      id: crypto.randomUUID(),
      role: "you",
      type: "text",
      text,
      ts: Date.now(),
    };

    const shouldRename = activeThread?.title === "New chat";
    const nextTitle = shouldRename ? clampStr(text, 28) : activeThread?.title;

    setDraft("");
    setSending(true);

    setMessagesByChat((prev) => ({
      ...prev,
      [activeId]: [...(prev[activeId] || []), optimisticUserMessage],
    }));

    setThreads((prev) =>
      prev.map((t) =>
        t.id === activeId
          ? {
              ...t,
              title: nextTitle,
              updatedAt: Date.now(),
            }
          : t
      )
    );

    if (shouldRename) {
      renameChat(activeId, nextTitle);
    }

    try {
      const res = await fetch(`${API_BASE}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chatId: activeId,
          message: text,
        }),
      });

      if (!res.ok) throw new Error("Failed to send message");

      const data = await res.json();

      const aiMessage = {
        id: crypto.randomUUID(),
        role: "ai",
        type: "text",
        text: data.reply || "No response received.",
        ts: data.timestamp ? new Date(data.timestamp).getTime() : Date.now(),
      };

      setMessagesByChat((prev) => ({
        ...prev,
        [activeId]: [...(prev[activeId] || []), aiMessage],
      }));

      setThreads((prev) =>
        prev.map((t) =>
          t.id === activeId
            ? {
                ...t,
                updatedAt: Date.now(),
              }
            : t
        )
      );
    } catch (error) {
      console.error("Error sending message:", error);

      const errorMessage = {
        id: crypto.randomUUID(),
        role: "ai",
        type: "text",
        text: "Sorry, I couldn't get a response right now.",
        ts: Date.now(),
      };

      setMessagesByChat((prev) => ({
        ...prev,
        [activeId]: [...(prev[activeId] || []), errorMessage],
      }));
    } finally {
      setSending(false);
    }
  }

  async function generateImage() {
    const aiImageMessage = {
      id: crypto.randomUUID(),
      role: "ai",
      type: "image",
      imageUrl:
        "https://images.unsplash.com/photo-1545239351-1141bd82e8a6?auto=format&fit=crop&w=1200&q=70",
      caption: "Mock generated image. Wire this to your image endpoint later.",
      ts: Date.now(),
    };

    setMessagesByChat((prev) => ({
      ...prev,
      [activeId]: [...(prev[activeId] || []), aiImageMessage],
    }));
  }

  function onComposerKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  }

  const activeThread = useMemo(
    () => threads.find((t) => t.id === activeId) || null,
    [threads, activeId]
  );

  const activeMessages = messagesByChat[activeId] || [];

  const filteredThreads = useMemo(() => {
    const q = search.trim().toLowerCase();
    const sorted = [...threads].sort((a, b) => b.updatedAt - a.updatedAt);

    if (!q) return sorted;

    return sorted.filter((t) => {
      const inTitle = (t.title || "").toLowerCase().includes(q);
      const inMsgs = (messagesByChat[t.id] || []).some((m) =>
        (m.text || "").toLowerCase().includes(q)
      );
      return inTitle || inMsgs;
    });
  }, [threads, search, messagesByChat]);

  const headerUpdated = activeThread?.updatedAt
    ? `Updated · ${new Date(activeThread.updatedAt).toLocaleString()}`
    : "Updated · —";

  return (
    <div className="kcqChatPage">
      <div className="kcqChatHeader">
        <div>
          <div className="title">KittyAI</div>
          <div className="sub">{headerUpdated}</div>
        </div>
      </div>

      <div className="kcqChatBody">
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
            {loadingThreads ? (
              <div style={{ padding: 12, color: "rgba(231,238,252,.6)" }}>
                Loading chats...
              </div>
            ) : filteredThreads.length === 0 ? (
              <div style={{ padding: 12, color: "rgba(231,238,252,.6)" }}>
                No chats found.
              </div>
            ) : (
              filteredThreads.map((t) => {
                const isActive = t.id === activeId;
                const preview =
                  (messagesByChat[t.id] || [])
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

                    <div style={{ display: "flex", gap: 8 }}>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          const newName = window.prompt("Rename chat", t.title);
                          if (newName?.trim()) {
                            renameChat(t.id, newName.trim());
                          }
                        }}
                        title="Rename chat"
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
                        ✎
                      </button>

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

        <section className="kcqChatThread">
          <div className="kcqChatMessages" ref={messagesWrapRef}>
            {loadingMessages ? (
              <div style={{ color: "rgba(231,238,252,.6)" }}>Loading messages...</div>
            ) : (
              activeMessages.map((m) => {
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
              })
            )}

            <div ref={messagesEndRef} />
          </div>

          <div className="kcqChatComposer">
            <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
              <textarea
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={onComposerKeyDown}
                placeholder="Message KittyAI..."
                style={{
                  flex: 1,
                  resize: "none",
                  minHeight: 50,
                  maxHeight: 120,
                  padding: "12px 14px",
                  borderRadius: 14,
                  border: "1px solid rgba(255,255,255,.10)",
                  background: "rgba(0,0,0,.16)",
                  color: "rgba(231,238,252,1)",
                  outline: "none",
                  lineHeight: 1.4,
                }}
              />

              <button
                className="kcqVioletBtn"
                onClick={send}
                disabled={!draft.trim() || sending || !activeId}
                style={{
                  opacity: draft.trim() && !sending ? 1 : 0.55,
                  cursor: draft.trim() && !sending ? "pointer" : "not-allowed",
                }}
              >
                {sending ? "Sending..." : "Send"}
              </button>
            </div>

            <div className="kcqComposerBottomRow">
              <div className="kcqComposerActions">
                <button className="kcqGhostBtn" onClick={generateImage}>
                  <ImageIcon /> Image
                </button>
                <button className="kcqGhostBtn">
                  + File
                </button>
              </div>

              <div className="kcqComposerHint">
                Enter to send · Shift+Enter for new line
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}