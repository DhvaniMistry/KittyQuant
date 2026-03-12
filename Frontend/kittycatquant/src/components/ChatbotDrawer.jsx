import { useEffect, useRef, useState } from "react";
import "../styles/chatbot.css";
import chatIcon from "../styles/chaticon.png";

export default function ChatbotDrawer() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([
    { role: "assistant", text: "Hey! I’m KittyCatQuant AI. Ask me anything." }
  ]);
  const [input, setInput] = useState("");
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open]);

  // ESC closes drawer
  useEffect(() => {
    function onKey(e) {
      if (e.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function send() {
    const text = input.trim();
    if (!text) return;

    setMessages((m) => [...m, { role: "user", text }]);
    setInput("");

    // Mock assistant reply for now (we’ll wire backend later)
    setTimeout(() => {
      setMessages((m) => [
        ...m,
        { role: "assistant", text: `Got it: "${text}" (hook me to backend next)` }
      ]);
    }, 350);
  }

  return (
    <>
      {/* floating button */}
      <button className="chatFab" onClick={() => setOpen(true)} title="Chat">
        <img
            src={chatIcon}
            alt="Chat"
            className="chatFabIcon"
        />
        </button>

      {/* overlay */}
      {open && <div className="chatOverlay" onClick={() => setOpen(false)} />}

      {/* drawer */}
      <div className={`chatDrawer ${open ? "open" : ""}`}>
        <div className="chatHeader">
          <div>
            <div className="chatTitle">KittyCatQuant AI</div>
            <div className="chatSubtitle">Ask about stocks, your portfolio, or the app.</div>
          </div>
          <button className="chatClose" onClick={() => setOpen(false)}>✕</button>
        </div>

        <div className="chatBody">
          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`chatMsg ${msg.role === "user" ? "user" : "assistant"}`}
            >
              {msg.text}
            </div>
          ))}
          <div ref={endRef} />
        </div>

        <div className="chatInputRow">
          <input
            className="chatInput"
            value={input}
            placeholder="Type a message…"
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") send();
            }}
          />
          <button className="chatSend" onClick={send}>Send</button>
        </div>
      </div>
    </>
  );
}