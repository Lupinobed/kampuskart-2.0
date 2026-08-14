import { useState } from "react";

export function ExpandableDescription({ text }) {
  const [expanded, setExpanded] = useState(false);
  const isLong = text && text.length > 120;
  const display = isLong && !expanded ? text.slice(0, 120) + "..." : text;
  return (
    <div style={{ marginBottom: 16 }}>
      <div
        style={{
          fontSize: "0.72rem",
          fontWeight: 800,
          color: "var(--sub)",
          textTransform: "uppercase",
          letterSpacing: "0.5px",
          marginBottom: 6,
        }}
      >
        Description
      </div>
      <p style={{ fontSize: "0.87rem", color: "var(--txt)", lineHeight: 1.75, margin: 0 }}>{display}</p>
      {isLong && (
        <button
          onClick={() => setExpanded((e) => !e)}
          style={{
            background: "none",
            border: "none",
            color: "#F97316",
            fontFamily: "'Outfit',sans-serif",
            fontWeight: 700,
            fontSize: "0.78rem",
            cursor: "pointer",
            padding: "4px 0",
            marginTop: 2,
          }}
        >
          {expanded ? "Show less ↑" : "Read more ↓"}
        </button>
      )}
    </div>
  );
}
