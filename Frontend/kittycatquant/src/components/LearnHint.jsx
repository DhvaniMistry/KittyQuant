import { useRef, useState } from "react";

export default function LearnHint({
  enabled,
  text,
  children,
  width = 280,
  placement = "top-right",
}) {
  const [open, setOpen] = useState(false);
  const timer = useRef(null);

  if (!enabled) return children;

  const handleEnter = () => {
    timer.current = setTimeout(() => setOpen(true), 180);
  };

  const handleLeave = () => {
    if (timer.current) clearTimeout(timer.current);
    setOpen(false);
  };

  const tooltipStyle =
    placement === "bottom-right"
      ? {
          position: "absolute",
          top: "calc(100% + 10px)",
          right: 0,
        }
      : {
          position: "absolute",
          bottom: "calc(100% + 10px)",
          right: 0,
        };

  return (
    <div
      style={{ position: "relative", display: "block", overflow: "visible" }}
      onMouseEnter={handleEnter}
      onMouseLeave={handleLeave}
    >
      {children}

      {open && (
        <div
          style={{
            ...tooltipStyle,
            width,
            zIndex: 9999,
            padding: "10px 12px",
            borderRadius: 12,
            background: "rgba(8,12,20,.97)",
            border: "1px solid rgba(255,255,255,.10)",
            boxShadow: "0 10px 30px rgba(0,0,0,.35)",
            color: "rgba(231,238,252,.92)",
            fontSize: 13,
            lineHeight: 1.45,
            pointerEvents: "none",
          }}
        >
          {text}
        </div>
      )}
    </div>
  );
}