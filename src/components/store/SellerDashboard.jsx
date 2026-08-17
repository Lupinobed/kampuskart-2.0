import { useState, useEffect } from "react";
import { api } from "../../api/index.js";
import { CC } from "../../lib/constants.js";
import { fmt } from "../../lib/format.js";
import { getEmoji } from "../../lib/emoji.js";
import { getOutOfStock, setOutOfStock, getViews, getVisitedStores } from "../../lib/storage.js";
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
    const saved = getOutOfStock(user.id);
    setOutOfStock(saved);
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
      setOutOfStock(user.id, updated);
      toast(updated[id] ? "Marked as out of stock" : "Marked as available ✅", "info");
      return updated;
    });
  };

  const totalValue = listings.reduce((sum, l) => sum + Number(l.price || 0), 0);
  const activeCount = listings.filter(l => !outOfStock[l.id]).length;
  const oosCount = listings.filter(l => outOfStock[l.id]).length;

  // Get total views from localStorage
  const totalViews = (() => {
    const views = getViews(user?.id);
    return Object.values(views).reduce((a, b) => a + b, 0);
  })();

  // Get unique customer count (visited stores)
  const myShopsCount = (() => {
    const all = getVisitedStores();
    return all.filter(s => s.id === user?.id).length;
  })();

  const stats = [
    { icon: "🛍️", label: "Total Listings", value: listings.length, color: "#60a5fa", bg: "#60a5fa15" },
    { icon: "✅", label: "Active", value: activeCount, color: "#22C55E", bg: "#22C55E15" },
    { icon: "👁️", label: "Total Views", value: totalViews, color: "#8B5CF6", bg: "#8B5CF615" },
    { icon: "💰", label: "Total Value", value: `KSh ${Number(totalValue).toLocaleString()}`, color: "#F97316", bg: "#F9731615", small: true },
  ];

  return (
    <div>
      {/* Stats Grid */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 16 }}>
        {stats.map((s, i) => (
          <div key={s.label} style={{
            background: s.bg, borderRadius: 14, padding: "14px 14px",
            animation: `fadeUp 0.3s ${i * 0.06}s both`,
            border: `1px solid ${s.color}30`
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

      {/* Marketing Tools */}
      <div style={{
        background: "var(--card)", borderRadius: 16, padding: "16px",
        marginBottom: 16, border: "1px solid var(--border)"
      }}>
        <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 800, color: "var(--txt)", fontSize: "0.9rem", marginBottom: 12 }}>
          📢 Marketing Tools
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <button onClick={onShareStore} style={{
            background: "#60a5fa15", border: "1px solid #60a5fa30", borderRadius: 12,
            padding: "14px", cursor: "pointer", display: "flex", flexDirection: "column",
            alignItems: "center", gap: 6, transition: "all 0.2s"
          }}>
            <span style={{ fontSize: "1.4rem" }}>🔗</span>
            <span style={{ fontSize: "0.72rem", fontWeight: 700, color: "var(--txt)" }}>Share Store</span>
          </button>
          <button style={{
            background: "#F9731615", border: "1px solid #F9731630", borderRadius: 12,
            padding: "14px", cursor: "pointer", display: "flex", flexDirection: "column",
            alignItems: "center", gap: 6, transition: "all 0.2s"
          }}>
            <span style={{ fontSize: "1.4rem" }}>📲</span>
            <span style={{ fontSize: "0.72rem", fontWeight: 700, color: "var(--txt)" }}>QR Code</span>
          </button>
        </div>
      </div>

      {/* Customer Insights */}
      <div style={{
        background: "var(--card)", borderRadius: 16, padding: "16px",
        marginBottom: 16, border: "1px solid var(--border)"
      }}>
        <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 800, color: "var(--txt)", fontSize: "0.9rem", marginBottom: 12 }}>
          👥 Customer Insights
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          {[
            { icon: "👁️", label: "Store Visits", value: myShopsCount, color: "#60a5fa" },
            { icon: "⭐", label: "Avg Rating", value: "4.8", color: "#F97316" },
          ].map((stat, i) => (
            <div key={stat.label} style={{
              background: `${stat.color}15`, borderRadius: 12, padding: "12px",
              border: `1px solid ${stat.color}30`
            }}>
              <div style={{ fontSize: "1.2rem", marginBottom: 4 }}>{stat.icon}</div>
              <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 900, color: stat.color, fontSize: "1.1rem" }}>{stat.value}</div>
              <div style={{ fontSize: "0.68rem", color: "var(--sub)", fontWeight: 600 }}>{stat.label}</div>
            </div>
          ))}
        </div>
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
                        <span>👁️ {(getViews(user?.id)[item.id] || 0)} views</span>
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
