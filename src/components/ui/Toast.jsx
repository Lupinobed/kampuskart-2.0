export function Toast({ msg, type }) {
  const colors = { success: "#22C55E", error: "#EF4444", info: "#F97316", cart: "#6366F1" };
  const icons = { success: "✅", error: "❌", info: "💡", cart: "🛍️" };
  return (
    <div
      style={{
        position: "fixed",
        bottom: 84,
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 9999,
        background: colors[type] || "#333",
        color: "#fff",
        borderRadius: 14,
        padding: "11px 20px",
        display: "flex",
        alignItems: "center",
        gap: 8,
        fontFamily: "'Outfit',sans-serif",
        fontWeight: 700,
        fontSize: "0.87rem",
        boxShadow: "0 8px 24px rgba(0,0,0,0.22)",
        whiteSpace: "nowrap",
        animation: "toastIn 0.28s ease both",
      }}
    >
      {icons[type] || "💬"} {msg}
    </div>
  );
}
