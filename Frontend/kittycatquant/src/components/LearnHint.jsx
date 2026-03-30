import { useRef, useState, useLayoutEffect } from "react";

export default function LearnHint({
  enabled,
  text,
  children,
  width = 280,
  placement = "top-right",
}) {
  const [open, setOpen] = useState(false);
  const [resolvedPlacement, setResolvedPlacement] = useState(placement);
  const timer = useRef(null);
  const wrapRef = useRef(null);
  const tipRef = useRef(null);

  const handleEnter = () => {
    if (!enabled) return;
    timer.current = setTimeout(() => setOpen(true), 180);
  };

  const handleLeave = () => {
    if (timer.current) clearTimeout(timer.current);
    setOpen(false);
  };

  useLayoutEffect(() => {
    if (!open || !wrapRef.current || !tipRef.current) return;

    const wrapRect = wrapRef.current.getBoundingClientRect();
    const tipRect = tipRef.current.getBoundingClientRect();
    const gap = 10;

    let vertical = placement.startsWith("bottom") ? "bottom" : "top";
    let horizontal = placement.endsWith("left") ? "left" : "right";

    const spaceAbove = wrapRect.top;
    const spaceBelow = window.innerHeight - wrapRect.bottom;

    if (vertical === "top" && spaceAbove < tipRect.height + gap) {
      vertical = "bottom";
    } else if (vertical === "bottom" && spaceBelow < tipRect.height + gap) {
      vertical = "top";
    }

    if (horizontal === "right") {
      const leftEdgeIfRightAnchored = wrapRect.right - tipRect.width;
      if (leftEdgeIfRightAnchored < 16) {
        horizontal = "left";
      }
    } else {
      const rightEdgeIfLeftAnchored = wrapRect.left + tipRect.width;
      if (rightEdgeIfLeftAnchored > window.innerWidth - 16) {
        horizontal = "right";
      }
    }

    setResolvedPlacement(`${vertical}-${horizontal}`);
  }, [open, placement, text, width]);

  if (!enabled) return children;

  const tooltipStyle =
    resolvedPlacement === "bottom-right"
      ? { position: "absolute", top: "calc(100% + 10px)", right: 0 }
      : resolvedPlacement === "bottom-left"
      ? { position: "absolute", top: "calc(100% + 10px)", left: 0 }
      : resolvedPlacement === "top-left"
      ? { position: "absolute", bottom: "calc(100% + 10px)", left: 0 }
      : { position: "absolute", bottom: "calc(100% + 10px)", right: 0 };

  return (
    <div
      ref={wrapRef}
      style={{ position: "relative", display: "block", overflow: "visible" }}
      onMouseEnter={handleEnter}
      onMouseLeave={handleLeave}
    >
      {children}

      {open && (
        <div
          ref={tipRef}
          style={{
            ...tooltipStyle,
            maxWidth: `min(${width}px, calc(100vw - 32px))`,
            width: "max-content",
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
            whiteSpace: "normal",
            wordBreak: "break-word",
          }}
        >
          {text}
        </div>
      )}
    </div>
  );
}