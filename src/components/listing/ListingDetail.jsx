import { useState } from "react";
import { CATS, CC } from "../../lib/constants.js";
import { fmt } from "../../lib/format.js";
import { getEmoji } from "../../lib/emoji.js";
import { ExpandableDescription } from "./ExpandableDescription.jsx";

export function ListingDetail({ item, onClose, onCart, onWish, wished, onViewStore, onReport }) {
  const emoji = getEmoji(item);
  const color = CC[item.category] || "#F97316";
  const [added, setAdded] = useState(false);
  const [shared, setShared] = useState(false);
  const [reported, setReported] = useState(false);

  const handleCart = () => {
    onCart(item);
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  };

  const handleShareItem = () => {
    const text = "Check out " + item.title + " for " + fmt(item.price) + " on ShopmTaani!";
    const url = window.location.origin + "?store=" + item.seller_id;
    if (navigator.share) {
      navigator.share({ title: item.title, text, url });
    } else {
      navigator.clipboard &&
        navigator.clipboard.writeText(text + " " + url).then(() => {
          setShared(true);
          setTimeout(() => setShared(false), 2000);
        });
    }
  };

  const handleReport = () => {
    if (reported) return;
    try {
      const reports = JSON.parse(localStorage.getItem("sm_reports") || "[]");
      reports.push({ listingId: item.id, title: item.title, sellerId: item.seller_id, reportedAt: Date.now() });
      localStorage.setItem("sm_reports", JSON.stringify(reports));
    } catch {}
    setReported(true);
    onReport && onReport(item);
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.6)",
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
          maxHeight: "88vh",
          overflowY: "auto",
          animation: "slideUp 0.32s cubic-bezier(0.22,1,0.36,1)",
        }}
      >
        <div style={{ width: 40, height: 4, background: "var(--border)", borderRadius: 99, margin: "14px auto 0" }} />
        <div
          style={{
            aspectRatio: "4/3",
            margin: "14px 14px 0",
            borderRadius: 16,
            overflow: "hidden",
            width: "calc(100% - 28px)",
            background: `linear-gradient(135deg,${color}22,${color}06)`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            position: "relative",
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
            <span style={{ fontSize: "5.5rem" }}>{emoji}</span>
          )}
          <button
            onClick={(e) => {
              e.stopPropagation();
              onWish(item);
            }}
            style={{
              position: "absolute",
              top: 12,
              right: 12,
              width: 36,
              height: 36,
              borderRadius: "50%",
              background: "rgba(0,0,0,0.25)",
              border: "none",
              fontSize: "1.1rem",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              backdropFilter: "blur(4px)",
            }}
          >
            {wished ? "❤️" : "🤍"}
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleShareItem();
            }}
            style={{
              position: "absolute",
              top: 12,
              left: 12,
              width: 36,
              height: 36,
              borderRadius: "50%",
              background: shared ? "rgba(34,197,94,0.85)" : "rgba(0,0,0,0.25)",
              border: "none",
              fontSize: "1rem",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              backdropFilter: "blur(4px)",
              transition: "background 0.2s",
            }}
          >
            {shared ? "✅" : "📤"}
          </button>
        </div>
        <div style={{ padding: "16px 18px 28px" }}>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
              background: `${color}15`,
              color,
              borderRadius: 99,
              padding: "3px 12px",
              fontSize: "0.7rem",
              fontWeight: 700,
              marginBottom: 10,
            }}
          >
            {CATS.find((c) => c.id === item.category)?.emoji || "📦"} {item.category}
          </div>
          <h2
            style={{
              fontFamily: "'Outfit',sans-serif",
              fontWeight: 900,
              fontSize: "1.2rem",
              color: "var(--txt)",
              lineHeight: 1.25,
              marginBottom: 10,
            }}
          >
            {item.title}
          </h2>
          {item.description ? <ExpandableDescription text={item.description} /> : null}
          <div style={{ display: "flex", gap: 10, marginBottom: 16 }}>
            <div style={{ flex: 1, background: "#FFF7ED", borderRadius: 12, padding: "12px 14px" }}>
              <div style={{ fontSize: "0.68rem", fontWeight: 700, color: "#F97316", marginBottom: 2 }}>PRICE</div>
              <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 900, fontSize: "1.15rem", color: "#F97316" }}>
                {fmt(item.price)}
              </div>
            </div>
            <div style={{ flex: 1, background: "#F0FFF4", borderRadius: 12, padding: "12px 14px" }}>
              <div style={{ fontSize: "0.68rem", fontWeight: 700, color: "#22C55E", marginBottom: 2 }}>LOCATION</div>
              <div style={{ fontWeight: 700, fontSize: "0.87rem", color: "var(--txt)" }}>📍 {item.location || "Campus"}</div>
            </div>
          </div>
          <div
            style={{
              background: "var(--bg)",
              borderRadius: 14,
              padding: "12px 14px",
              marginBottom: 14,
              display: "flex",
              alignItems: "center",
              gap: 12,
              border: "1px solid var(--border)",
            }}
          >
            <div
              style={{
                width: 42,
                height: 42,
                borderRadius: "50%",
                flexShrink: 0,
                background: `linear-gradient(135deg,${color},#FBBF24)`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#fff",
                fontWeight: 900,
                fontFamily: "'Outfit',sans-serif",
                fontSize: "1.1rem",
              }}
            >
              {item.seller_name?.[0] || "S"}
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, fontSize: "0.9rem", color: "var(--txt)" }}>{item.seller_name}</div>
              {item.seller_phone && <div style={{ fontSize: "0.75rem", color: "var(--sub)" }}>📞 {item.seller_phone}</div>}
            </div>
            {item.seller_id && onViewStore && (
              <button
                onClick={() => {
                  onClose();
                  onViewStore(item.seller_id, item.seller_name);
                }}
                style={{
                  background: "#EEF2FF",
                  color: "#6366F1",
                  border: "none",
                  borderRadius: 10,
                  padding: "7px 12px",
                  cursor: "pointer",
                  fontFamily: "'Outfit',sans-serif",
                  fontWeight: 700,
                  fontSize: "0.72rem",
                }}
              >
                🏪 View Store
              </button>
            )}
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            {item.seller_phone && (
              <a
                href={`https://wa.me/254${item.seller_phone.replace(/^0/, "")}?text=Hi ${item.seller_name?.split(" ")[0]}! I saw your "${item.title}" on ShopmTaani for ${fmt(item.price)}. Still available? 😊`}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  flex: 1,
                  background: "#22C55E",
                  color: "#fff",
                  borderRadius: 14,
                  padding: "14px",
                  fontFamily: "'Outfit',sans-serif",
                  fontWeight: 800,
                  fontSize: "0.9rem",
                  textDecoration: "none",
                  textAlign: "center",
                  display: "block",
                  boxShadow: "0 4px 14px rgba(34,197,94,0.3)",
                }}
              >
                💬 WhatsApp
              </a>
            )}
            <button
              onClick={handleCart}
              style={{
                flex: 1,
                background: added ? "#22C55E" : "linear-gradient(135deg,#F97316,#FB923C)",
                color: "#fff",
                border: "none",
                borderRadius: 14,
                padding: "14px",
                fontFamily: "'Outfit',sans-serif",
                fontWeight: 800,
                fontSize: "0.9rem",
                cursor: "pointer",
                transition: "background 0.25s",
                boxShadow: "0 4px 14px rgba(249,115,22,0.3)",
              }}
            >
              {added ? "✓ Added!" : "🛍️ Add to Cart"}
            </button>
          </div>
          <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
            <button
              onClick={handleShareItem}
              style={{
                flex: 1,
                background: "var(--bg)",
                border: "1px solid var(--border)",
                borderRadius: 12,
                padding: "11px",
                cursor: "pointer",
                fontFamily: "'Outfit',sans-serif",
                fontWeight: 700,
                fontSize: "0.78rem",
                color: shared ? "#22C55E" : "var(--txt)",
                transition: "all 0.2s",
              }}
            >
              {shared ? "✅ Link Copied!" : "📤 Share Item"}
            </button>
            <button
              onClick={handleReport}
              disabled={reported}
              style={{
                flex: 1,
                background: reported ? "#FFF0F0" : "var(--bg)",
                border: "1px solid " + (reported ? "#EF444444" : "var(--border)"),
                borderRadius: 12,
                padding: "11px",
                cursor: reported ? "default" : "pointer",
                fontFamily: "'Outfit',sans-serif",
                fontWeight: 700,
                fontSize: "0.78rem",
                color: reported ? "#EF4444" : "var(--sub)",
                transition: "all 0.2s",
              }}
            >
              {reported ? "⚠️ Reported" : "🚩 Report"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
