import { CC } from "../../lib/constants.js";
import { fmt } from "../../lib/format.js";
import { getEmoji } from "../../lib/emoji.js";

export function CartSheet({ items, onClose, onRemove }) {
  const total = items.reduce((s, i) => s + i.price, 0);
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.55)",
        zIndex: 500,
        display: "flex",
        alignItems: "flex-end",
        backdropFilter: "blur(5px)",
      }}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: "var(--card)",
          borderRadius: "22px 22px 0 0",
          width: "100%",
          maxWidth: 430,
          margin: "0 auto",
          padding: "0 0 28px",
          maxHeight: "70vh",
          display: "flex",
          flexDirection: "column",
          animation: "slideUp 0.32s cubic-bezier(0.22,1,0.36,1)",
        }}
      >
        <div
          style={{ width: 40, height: 4, background: "var(--border)", borderRadius: 99, margin: "14px auto 0", flexShrink: 0 }}
        />
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "14px 18px 10px",
            flexShrink: 0,
          }}
        >
          <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 800, fontSize: "1rem", color: "var(--txt)" }}>
            🛍️ Cart ({items.length})
          </div>
          <button
            onClick={onClose}
            style={{
              background: "var(--bg)",
              border: "none",
              borderRadius: "50%",
              width: 30,
              height: 30,
              cursor: "pointer",
              color: "var(--sub)",
            }}
          >
            ✕
          </button>
        </div>
        <div style={{ flex: 1, overflowY: "auto", padding: "0 16px" }}>
          {items.length === 0 ? (
            <div style={{ textAlign: "center", padding: "48px 0", color: "var(--sub)" }}>
              <div style={{ fontSize: "3rem", marginBottom: 10 }}>🛒</div>
              <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 700, color: "var(--txt)" }}>Cart is empty</div>
            </div>
          ) : (
            items.map((item, i) => (
              <div
                key={i}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  padding: "10px 0",
                  borderBottom: "1px solid var(--border)",
                }}
              >
                <div
                  style={{
                    width: 46,
                    height: 46,
                    borderRadius: 10,
                    flexShrink: 0,
                    background: `${CC[item.category] || "#F97316"}15`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "1.5rem",
                  }}
                >
                  {item.image_url ? (
                    <img
                      src={item.image_url}
                      style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", borderRadius: 10 }}
                      alt=""
                    />
                  ) : (
                    getEmoji(item)
                  )}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      fontWeight: 700,
                      fontSize: "0.83rem",
                      color: "var(--txt)",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {item.title}
                  </div>
                  <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 800, color: "#F97316", fontSize: "0.85rem" }}>
                    {fmt(item.price)}
                  </div>
                </div>
                <button
                  onClick={() => onRemove(i)}
                  style={{
                    background: "#FFF0F0",
                    border: "none",
                    color: "#EF4444",
                    borderRadius: 8,
                    padding: "5px 9px",
                    cursor: "pointer",
                    fontWeight: 800,
                  }}
                >
                  ✕
                </button>
              </div>
            ))
          )}
        </div>
        {items.length > 0 && (
          <div style={{ padding: "12px 16px 0", flexShrink: 0 }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                padding: "12px 0",
                borderTop: "2px solid var(--border)",
              }}
            >
              <span style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 800, color: "var(--txt)" }}>Total</span>
              <span style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 900, color: "#F97316", fontSize: "1.05rem" }}>
                {fmt(total)}
              </span>
            </div>
            <button
              className="agrad"
              style={{
                width: "100%",
                border: "none",
                borderRadius: 14,
                padding: "14px",
                color: "#fff",
                fontFamily: "'Outfit',sans-serif",
                fontWeight: 800,
                fontSize: "0.95rem",
                cursor: "pointer",
              }}
            >
              Checkout — Contact Sellers
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
