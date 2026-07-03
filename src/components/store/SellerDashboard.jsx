import { useState, useEffect, useRef, useCallback } from "react";
import { CC, fmt, getEmoji, getShareableStoreLink } from "../../lib/helpers.js";
import { api } from "../../lib/api.js";
import { QRModal } from "../ui/QRModal.jsx";
import { SkeletonCard } from "../ui/SkeletonCard.jsx";
export function SellerDashboard({ user, toast, onEdit, onDelete, onShareStore }) {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(null);
  const [outOfStock, setOutOfStock] = useState({});
  const [dashTab, setDashTab] = useState("listings");

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    api.listings.getUserListings(user.id)
      .then(data => { setListings(data); setLoading(false); })
      .catch(() => setLoading(false));
    // Load saved out-of-stock state
    try {
      const saved = JSON.parse(localStorage.getItem(`oos_${user.id}`) || "{}");
      setOutOfStock(saved);
    } catch {}
  }, [user]);

  const handleDelete = async (item) => {
    if (!window.confirm(`Delete "${item.title}"?`)) return;
    setDeleting(item.id);
    try {
      await api.listings.delete(item.id);
      setListings(l => l.filter(x => x.id !== item.id));
      onDelete(item.id);
      toast("Listing deleted", "info");
    } catch (e) { toast(e.message, "error"); }
    setDeleting(null);
  };

  const toggleStock = (id) => {
    setOutOfStock(prev => {
      const updated = { ...prev, [id]: !prev[id] };
      try { localStorage.setItem(`oos_${user.id}`, JSON.stringify(updated)); } catch {}
      toast(updated[id] ? "Marked as out of stock" : "Marked as available ✅", "info");
      return updated;
    });
  };

  const totalValue = listings.reduce((sum, l) => sum + Number(l.price || 0), 0);
  const activeCount = listings.filter(l => !outOfStock[l.id]).length;
  const oosCount = listings.filter(l => outOfStock[l.id]).length;

  // Get total views from localStorage
  const totalViews = (() => {
    try {
      const views = JSON.parse(localStorage.getItem(`sm_views_${user?.id}`) || "{}");
      return Object.values(views).reduce((a, b) => a + b, 0);
    } catch { return 0; }
  })();

  // Get unique customer count (visited stores)
  const myShopsCount = (() => {
    try {
      const all = JSON.parse(localStorage.getItem("sm_visited_stores") || "[]");
      return all.filter(s => s.id === user?.id).length;
    } catch { return 0; }
  })();

  const stats = [
    { icon: "🛍️", label: "Total Listings", value: listings.length, color: "#6366F1", bg: "#EEF2FF" },
    { icon: "✅", label: "Active", value: activeCount, color: "#22C55E", bg: "#F0FFF4" },
    { icon: "👁️", label: "Total Views", value: totalViews, color: "#8B5CF6", bg: "#F5F3FF" },
    { icon: "💰", label: "Total Value", value: `KSh ${Number(totalValue).toLocaleString()}`, color: "#0EA5E9", bg: "#F0F9FF", small: true },
  ];

  return (
    <div>
      {/* Stats Grid */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 16 }}>
        {stats.map((s, i) => (
          <div key={s.label} style={{
            background: s.bg, borderRadius: 14, padding: "14px 14px",
            animation: `fadeUp 0.3s ${i * 0.06}s both`,
            border: `1px solid ${s.color}22`
          }}>
            <div style={{ fontSize: "1.4rem", marginBottom: 6 }}>{s.icon}</div>
            <div style={{
              fontFamily: "'Outfit',sans-serif", fontWeight: 900,
              fontSize: s.small ? "0.95rem" : "1.4rem", color: s.color, lineHeight: 1
            }}>{loading ? "—" : s.value}</div>
            <div style={{ fontSize: "0.7rem", color: s.color, fontWeight: 600, marginTop: 3, opacity: 0.75 }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Tab switcher */}
      <div style={{ display: "flex", background: "var(--bg)", borderRadius: 12, padding: 3, marginBottom: 14 }}>
        {[["listings", "🛍️ All Items"], ["active", "✅ Active"], ["oos", "📦 Out of Stock"]].map(([t, l]) => (
          <button key={t} onClick={() => setDashTab(t)} style={{
            flex: 1, background: dashTab === t ? "var(--card)" : "transparent", border: "none",
            borderRadius: 9, padding: "8px 4px", fontFamily: "'Outfit',sans-serif", fontWeight: 700,
            fontSize: "0.72rem", color: dashTab === t ? "var(--txt)" : "var(--sub)", cursor: "pointer",
            boxShadow: dashTab === t ? "0 1px 6px rgba(0,0,0,0.09)" : "none", transition: "all 0.15s"
          }}>{l}</button>
        ))}
      </div>

      {/* Listings */}
      {loading ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {[1, 2].map(i => <SkeletonCard key={i} />)}
        </div>
      ) : listings.length === 0 ? (
        <div style={{ textAlign: "center", padding: "36px 20px", color: "var(--sub)" }}>
          <div style={{ fontSize: "3rem", marginBottom: 10 }}>📭</div>
          <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 800, color: "var(--txt)", marginBottom: 4 }}>No listings yet</div>
          <div style={{ fontSize: "0.8rem" }}>Tap ➕ to post your first item!</div>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {listings
            .filter(item => {
              if (dashTab === "active") return !outOfStock[item.id];
              if (dashTab === "oos") return !!outOfStock[item.id];
              return true;
            })
            .map((item, i) => {
              const color = CC[item.category] || "#F97316";
              const isOOS = !!outOfStock[item.id];
              return (
                <div key={item.id} style={{
                  background: "var(--card)", borderRadius: 14, border: `1px solid ${isOOS ? "#F9731622" : "var(--border)"}`,
                  padding: 12, animation: `fadeUp 0.3s ${i * 0.05}s both`,
                  opacity: isOOS ? 0.75 : 1
                }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <div style={{
                      width: 58, height: 58, borderRadius: 10, flexShrink: 0, overflow: "hidden",
                      background: `${color}15`, display: "flex", alignItems: "center", justifyContent: "center",
                      position: "relative"
                    }}>
                      {item.image_url
                        ? <img src={item.image_url} alt={item.title} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                        : <span style={{ fontSize: "1.8rem" }}>{getEmoji(item)}</span>
                      }
                      {isOOS && (
                        <div style={{
                          position: "absolute", inset: 0, background: "rgba(0,0,0,0.45)",
                          display: "flex", alignItems: "center", justifyContent: "center",
                          borderRadius: 10, fontSize: "0.55rem", fontWeight: 800, color: "#fff", textAlign: "center", lineHeight: 1.2
                        }}>OUT OF<br/>STOCK</div>
                      )}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: "0.85rem", color: "var(--txt)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.title}</div>
                      <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 800, color: "#F97316", fontSize: "0.82rem", marginTop: 2 }}>{fmt(item.price)}</div>
                      <div style={{ fontSize: "0.68rem", color: "var(--sub)", marginTop: 2, display: "flex", gap: 8 }}>
                        <span>📍 {item.location || "Campus"}</span>
                        <span>👁️ {(() => { try { const v = JSON.parse(localStorage.getItem(`sm_views_${user?.id}`) || "{}"); return v[item.id] || 0; } catch { return 0; } })()} views</span>
                      </div>
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 5, flexShrink: 0 }}>
                      <div style={{ display: "flex", gap: 5 }}>
                        <button onClick={() => onEdit(item)} style={{
                          background: "#EEF2FF", border: "none", borderRadius: 8, padding: "6px 9px",
                          cursor: "pointer", color: "#6366F1", fontWeight: 800, fontSize: "0.78rem"
                        }}>✏️</button>
                        <button onClick={() => handleDelete(item)} disabled={deleting === item.id} style={{
                          background: "#FFF0F0", border: "none", borderRadius: 8, padding: "6px 9px",
                          cursor: "pointer", color: "#EF4444", fontWeight: 800, fontSize: "0.78rem",
                          opacity: deleting === item.id ? 0.5 : 1
                        }}>{deleting === item.id ? "..." : "🗑️"}</button>
                      </div>
                      <button onClick={() => toggleStock(item.id)} style={{
                        background: isOOS ? "#F0FFF4" : "#FFF7ED", border: "none", borderRadius: 8,
                        padding: "5px 6px", cursor: "pointer", fontSize: "0.62rem", fontWeight: 800,
                        color: isOOS ? "#22C55E" : "#F97316", whiteSpace: "nowrap"
                      }}>{isOOS ? "✅ In Stock" : "📦 OOS"}</button>
                    </div>
                  </div>
                </div>
              );
            })}
        </div>
      )}
    </div>
  );
}

/* === STORE PAGE === */
