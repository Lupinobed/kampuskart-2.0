import { useState, useEffect, useRef, useCallback } from "react";
import { CC, fmt, getEmoji, getShareableStoreLink } from "../../lib/helpers.js";
import { api } from "../../lib/api.js";
import { QRModal } from "../ui/QRModal.jsx";
import { SkeletonCard } from "../ui/SkeletonCard.jsx";
import { ProductCard } from "../home/ProductCard.jsx";
export function StorePage({ sellerId, sellerName, onBack, onViewItem, onWish, wishlist, toast, user, isLocked }) {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [showQR, setShowQR] = useState(false);

  // Save to visited stores on mount
  useEffect(() => {
    if (!sellerId || !sellerName) return;
    try {
      const key = "sm_visited_stores";
      const saved = JSON.parse(localStorage.getItem(key) || "[]");
      const exists = saved.find(s => s.id === sellerId);
      if (!exists) {
        const updated = [{ id: sellerId, name: sellerName, visitedAt: Date.now() }, ...saved].slice(0, 20);
        localStorage.setItem(key, JSON.stringify(updated));
      }
    } catch {}
  }, [sellerId, sellerName]);

  useEffect(() => {
    setLoading(true);
    api.listings.getUserListings(sellerId)
      .then(data => { setListings(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, [sellerId]);

  const handleShare = () => {
    const link = getShareableStoreLink(sellerId);
    if (navigator.share) {
      navigator.share({ title: `${sellerName}'s Store on ShopmTaani`, url: link });
    } else {
      navigator.clipboard?.writeText(link).then(() => {
        setCopied(true);
        toast("Store link copied! 🔗", "success");
        setTimeout(() => setCopied(false), 2000);
      });
    }
  };

  return (
    <div className="fu" style={{ paddingBottom: 80, minHeight: "100vh", background: "var(--bg)" }}>
      {showQR && <QRModal url={getShareableStoreLink(sellerId)} title={sellerName} onClose={() => setShowQR(false)} />}
      <div style={{ background: "linear-gradient(135deg,#1A1A2E,#0F3460)", padding: "20px 16px 24px" }}>
        {/* Back button — shows My Shops label if locked */}
        <button onClick={onBack} style={{
          background: "rgba(255,255,255,0.12)", border: "none", borderRadius: 10,
          padding: "7px 13px", color: "#fff", cursor: "pointer", fontSize: "0.82rem",
          fontFamily: "'Outfit',sans-serif", fontWeight: 700, marginBottom: 16,
          display: "flex", alignItems: "center", gap: 6
        }}>{isLocked ? "🏪 ← My Shops" : "← Back"}</button>

        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{
            width: 62, height: 62, borderRadius: "50%",
            background: "linear-gradient(135deg,#F97316,#FBBF24)",
            display: "flex", alignItems: "center", justifyContent: "center",
            color: "#fff", fontWeight: 900, fontFamily: "'Outfit',sans-serif", fontSize: "1.6rem",
            border: "3px solid rgba(255,255,255,0.25)", flexShrink: 0
          }}>{(sellerName || "S")[0].toUpperCase()}</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 900, color: "#fff", fontSize: "1.05rem", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{sellerName}</div>
            <div style={{ color: "rgba(255,255,255,0.5)", fontSize: "0.72rem", marginTop: 3 }}>
              🏪 {loading ? "..." : listings.length} item{listings.length !== 1 ? "s" : ""} · ShopmTaani Seller
            </div>
          </div>
          <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
            <button onClick={() => setShowQR(true)} style={{
              background: "rgba(255,255,255,0.15)", border: "none", borderRadius: 12,
              padding: "8px 10px", color: "#fff", cursor: "pointer",
              fontFamily: "'Outfit',sans-serif", fontWeight: 700, fontSize: "0.75rem"
            }}>📲 QR</button>
            <button onClick={handleShare} style={{
              background: copied ? "#22C55E" : "rgba(255,255,255,0.15)", border: "none", borderRadius: 12,
              padding: "8px 10px", color: "#fff", cursor: "pointer",
              fontFamily: "'Outfit',sans-serif", fontWeight: 700, fontSize: "0.75rem", transition: "background 0.2s"
            }}>{copied ? "✓" : "🔗"}</button>
          </div>
        </div>

        {/* Powered by ShopmTaani - shown when store is accessed via QR/link */}
        {isLocked && (
          <div style={{
            marginTop: 14, background: "rgba(249,115,22,0.15)", borderRadius: 10,
            padding: "7px 12px", display: "flex", alignItems: "center", gap: 8,
            border: "1px solid rgba(249,115,22,0.3)"
          }}>
            <span style={{ fontSize: "0.7rem", color: "rgba(255,255,255,0.6)" }}>🛒 Powered by</span>
            <span style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 900, color: "#F97316", fontSize: "0.78rem" }}>ShopmTaani</span>
            <span style={{ fontSize: "0.65rem", color: "rgba(255,255,255,0.4)", marginLeft: "auto" }}>Campus & Mtaa Marketplace</span>
          </div>
        )}
      </div>

      <div style={{ padding: "14px 10px" }}>
        <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 800, fontSize: "0.9rem", color: "var(--txt)", marginBottom: 12 }}>
          🛍️ All Items
        </div>
        {loading ? (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            {[1, 2, 3, 4].map(i => <SkeletonCard key={i} />)}
          </div>
        ) : listings.length === 0 ? (
          <div style={{ textAlign: "center", padding: "48px 20px", color: "var(--sub)" }}>
            <div style={{ fontSize: "3rem", marginBottom: 10 }}>📭</div>
            <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 800, color: "var(--txt)" }}>No items yet</div>
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            {listings.map((item, i) => (
              <ProductCard key={item.id} item={item} delay={i * 0.04}
                onClick={onViewItem} onWish={onWish}
                wished={!!wishlist.find(w => w.id === item.id)} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* === MY SHOPS (Buyer's visited stores) === */
