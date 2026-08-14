import { CC } from "../../lib/constants.js";
import { fmt } from "../../lib/format.js";
import { getEmoji } from "../../lib/emoji.js";

export function ProductCard({ item, onClick, onWish, wished, delay = 0, onViewStore }) {
  const emoji = getEmoji(item);
  const color = CC[item.category] || "#F97316";

  const handleClick = () => {
    try {
      const key = `sm_views_${item.seller_id}`;
      const views = JSON.parse(localStorage.getItem(key) || "{}");
      views[item.id] = (views[item.id] || 0) + 1;
      localStorage.setItem(key, JSON.stringify(views));
    } catch {}
    onClick(item);
  };

  return (
    <div
      className="card"
      onClick={handleClick}
      style={{
        background: "var(--card)",
        borderRadius: 14,
        overflow: "hidden",
        cursor: "pointer",
        border: "1px solid var(--border)",
        boxShadow: "0 2px 8px rgba(0,0,0,0.06)",
        animation: `fadeUp 0.38s cubic-bezier(0.22,1,0.36,1) ${delay}s both`,
      }}
    >
      <div
        style={{
          aspectRatio: "4/3",
          background: `linear-gradient(135deg,${color}20,${color}06)`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          position: "relative",
          overflow: "hidden",
          width: "100%",
        }}
      >
        {item.image_url ? (
          <img
            src={item.image_url}
            alt={item.title}
            loading="lazy"
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }}
          />
        ) : (
          <span style={{ fontSize: "3rem" }}>{emoji}</span>
        )}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onWish(item);
          }}
          style={{
            position: "absolute",
            bottom: 7,
            right: 8,
            background: "none",
            border: "none",
            fontSize: "1.05rem",
            cursor: "pointer",
            filter: wished ? "none" : "grayscale(1) opacity(0.55)",
          }}
        >
          {wished ? "❤️" : "🤍"}
        </button>
      </div>
      <div style={{ padding: "9px 10px 12px" }}>
        <div
          style={{
            fontSize: "0.8rem",
            fontWeight: 600,
            color: "var(--txt)",
            lineHeight: 1.3,
            marginBottom: 4,
            overflow: "hidden",
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
          }}
        >
          {item.title}
        </div>
        <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 800, fontSize: "0.95rem", color: "#F97316" }}>
          {fmt(item.price)}
        </div>
        <div style={{ marginTop: 4, fontSize: "0.68rem", color: "var(--sub)" }}>📍 {item.location || "Campus"}</div>
        {onViewStore && item.seller_id && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onViewStore(item.seller_id, item.seller_name);
            }}
            style={{
              marginTop: 6,
              background: "none",
              border: "none",
              padding: 0,
              fontSize: "0.68rem",
              color: "#6366F1",
              fontWeight: 700,
              cursor: "pointer",
              textDecoration: "underline",
            }}
          >
            🏪 {item.seller_name}'s Store
          </button>
        )}
      </div>
    </div>
  );
}
