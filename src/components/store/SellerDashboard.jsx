import { useState, useEffect } from "react";
import { api } from "../../api/index.js";
import { CC } from "../../lib/constants.js";
import { fmt } from "../../lib/format.js";
import { getEmoji } from "../../lib/emoji.js";
import { getOutOfStock, setOutOfStock, getViews, getVisitedStores, getWhatsAppClicks, setWhatsAppClicks } from "../../lib/storage.js";
import { SkeletonCard } from "../ui/SkeletonCard.jsx";

export function SellerDashboard({ user, toast, onEdit, onDelete, onShareStore }) {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(null);
  const [outOfStock, setOutOfStock] = useState({});
  const [timeFilter, setTimeFilter] = useState("7D");
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    api.listings.getUserListings(user.id)
      .then(data => { setListings(data); setLoading(false); })
      .catch(() => setLoading(false));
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

  const handleWhatsAppClick = (itemId) => {
    const clicks = getWhatsAppClicks(user?.id) || {};
    clicks[itemId] = (clicks[itemId] || 0) + 1;
    setWhatsAppClicks(user?.id, clicks);
  };

  const shareToWhatsAppStatus = async (item) => {
    const shareText = `🛒 ${item.title}\n💰 ${fmt(item.price)}\n📦 Available on ShopmTaani\n\nCheck it out here: ${window.location.origin}/store/${user?.id}`;
    
    if (navigator.share) {
      try {
        await navigator.share({
          title: item.title,
          text: shareText,
          url: `${window.location.origin}/store/${user?.id}`
        });
        toast("Shared to WhatsApp Status", "success");
      } catch (e) {
        toast("Share cancelled", "info");
      }
    } else {
      navigator.clipboard.writeText(shareText);
      toast("Copied to clipboard", "success");
    }
  };

  const totalValue = listings.reduce((sum, l) => sum + Number(l.price || 0), 0);
  const activeCount = listings.filter(l => !outOfStock[l.id]).length;
  const monthlyTarget = 400000;
  const targetProgress = Math.min((totalValue / monthlyTarget) * 100, 100);

  const totalViews = (() => {
    const views = getViews(user?.id);
    return Object.values(views).reduce((a, b) => a + b, 0);
  })();

  const totalWhatsAppClicks = (() => {
    const clicks = getWhatsAppClicks(user?.id) || {};
    return Object.values(clicks).reduce((a, b) => a + b, 0);
  })();

  const storeVisits = (() => {
    const all = getVisitedStores();
    return all.filter(s => s.id === user?.id).length;
  })();

  const analyticsData = {
    "7D": { visits: storeVisits, views: totalViews, whatsapp: totalWhatsAppClicks, trend: "+18%" },
    "30D": { visits: storeVisits * 4, views: totalViews * 4, whatsapp: totalWhatsAppClicks * 4, trend: "+45%" },
    "90D": { visits: storeVisits * 12, views: totalViews * 12, whatsapp: totalWhatsAppClicks * 12, trend: "+120%" }
  };

  const currentData = analyticsData[timeFilter];

  return (
    <div style={{ fontFamily: "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}>
      {/* Header */}
      <div style={{
        background: "rgba(26, 39, 68, 0.6)", backdropFilter: "blur(20px)",
        borderRadius: 16, padding: "20px", marginBottom: 16,
        border: "1px solid rgba(139, 92, 246, 0.2)", display: "flex", alignItems: "center", gap: 14
      }}>
        <div style={{
          width: 56, height: 56, borderRadius: "50%",
          background: "linear-gradient(135deg, #8B5CF6, #06B6D4)",
          display: "flex", alignItems: "center", justifyContent: "center",
          color: "#fff", fontWeight: 700, fontSize: "1.4rem", flexShrink: 0
        }}>{user?.name?.[0] || "U"}</div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 700, color: "#fff", fontSize: "1rem", marginBottom: 2 }}>{user?.name}</div>
          <div style={{ color: "rgba(255,255,255,0.5)", fontSize: "0.75rem" }}>{user?.email}</div>
        </div>
        <button onClick={() => setShowSettings(!showSettings)} style={{
          background: "rgba(139, 92, 246, 0.2)", border: "1px solid rgba(139, 92, 246, 0.3)",
          borderRadius: 10, padding: "10px", cursor: "pointer", color: "#8B5CF6",
          fontSize: "1.1rem", transition: "all 0.2s"
        }}>⚙️</button>
      </div>

      {/* Quick Actions - Horizontal Scroll */}
      <div style={{ marginBottom: 16 }}>
        <div style={{
          display: "flex", gap: 8, overflowX: "auto", paddingBottom: 4,
          scrollbarWidth: "none", msOverflowStyle: "none"
        }}>
          {[
            { icon: "➕", label: "Add Product", action: () => {} },
            { icon: "🛍️", label: "My Products", action: () => {} },
            { icon: "📊", label: "Analytics", action: () => {} },
            { icon: "💬", label: "WhatsApp", action: () => {} },
            { icon: "🔗", label: "Share", action: onShareStore },
          ].map((action, i) => (
            <button key={action.label} onClick={action.action} style={{
              background: "rgba(6, 182, 212, 0.1)", border: "1px solid rgba(6, 182, 212, 0.2)",
              borderRadius: 99, padding: "10px 16px", cursor: "pointer",
              display: "flex", alignItems: "center", gap: 6, whiteSpace: "nowrap",
              fontSize: "0.75rem", fontWeight: 600, color: "#06B6D4",
              transition: "all 0.2s", flexShrink: 0
            }}>
              <span>{action.icon}</span>
              <span>{action.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Analytics with Time Filters */}
      <div style={{
        background: "rgba(26, 39, 68, 0.4)", backdropFilter: "blur(10px)",
        borderRadius: 16, padding: "16px", marginBottom: 16,
        border: "1px solid rgba(139, 92, 246, 0.15)"
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <div style={{ fontWeight: 700, color: "#fff", fontSize: "0.85rem" }}>Analytics</div>
          <div style={{ display: "flex", gap: 4 }}>
            {["7D", "30D", "90D"].map(filter => (
              <button key={filter} onClick={() => setTimeFilter(filter)} style={{
                background: timeFilter === filter ? "rgba(139, 92, 246, 0.3)" : "transparent",
                border: timeFilter === filter ? "1px solid rgba(139, 92, 246, 0.4)" : "1px solid rgba(255,255,255,0.1)",
                borderRadius: 8, padding: "6px 12px", cursor: "pointer",
                fontSize: "0.7rem", fontWeight: 600, color: timeFilter === filter ? "#8B5CF6" : "rgba(255,255,255,0.5)",
                transition: "all 0.2s"
              }}>{filter}</button>
            ))}
          </div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
          {[
            { label: "Store Visits", value: currentData.visits, color: "#8B5CF6", trend: currentData.trend },
            { label: "Product Views", value: currentData.views, color: "#06B6D4", trend: currentData.trend },
            { label: "WhatsApp Clicks", value: currentData.whatsapp, color: "#10B981", trend: currentData.trend },
          ].map((metric, i) => (
            <div key={metric.label} style={{
              background: `${metric.color}15`, borderRadius: 12, padding: "12px",
              border: `1px solid ${metric.color}30`
            }}>
              <div style={{ fontSize: "0.7rem", color: "rgba(255,255,255,0.6)", fontWeight: 500, marginBottom: 4 }}>{metric.label}</div>
              <div style={{ fontWeight: 700, color: metric.color, fontSize: "1.2rem" }}>{metric.value}</div>
              <div style={{ fontSize: "0.65rem", color: "#10B981", fontWeight: 600, marginTop: 2 }}>{metric.trend}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Store Value Progress */}
      <div style={{
        background: "rgba(26, 39, 68, 0.4)", backdropFilter: "blur(10px)",
        borderRadius: 16, padding: "16px", marginBottom: 16,
        border: "1px solid rgba(139, 92, 246, 0.15)"
      }}>
        <div style={{ fontWeight: 700, color: "#fff", fontSize: "0.85rem", marginBottom: 12 }}>Monthly Target</div>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{
            width: 80, height: 80, borderRadius: "50%",
            background: `conic-gradient(#8B5CF6 ${targetProgress}%, rgba(139, 92, 246, 0.1) ${targetProgress}%)`,
            display: "flex", alignItems: "center", justifyContent: "center",
            position: "relative"
          }}>
            <div style={{
              width: 64, height: 64, borderRadius: "50%",
              background: "rgba(26, 39, 68, 0.8)", display: "flex",
              alignItems: "center", justifyContent: "center"
            }}>
              <div style={{ fontWeight: 700, color: "#8B5CF6", fontSize: "1rem" }}>{targetProgress.toFixed(0)}%</div>
            </div>
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700, color: "#fff", fontSize: "0.9rem", marginBottom: 4 }}>
              KSh {Number(totalValue).toLocaleString()}
            </div>
            <div style={{ fontSize: "0.75rem", color: "rgba(255,255,255,0.5)" }}>
              of KSh {monthlyTarget.toLocaleString()} target
            </div>
          </div>
        </div>
      </div>

      {/* Recent Products */}
      <div style={{
        background: "rgba(26, 39, 68, 0.4)", backdropFilter: "blur(10px)",
        borderRadius: 16, padding: "16px", marginBottom: 16,
        border: "1px solid rgba(139, 92, 246, 0.15)"
      }}>
        <div style={{ fontWeight: 700, color: "#fff", fontSize: "0.85rem", marginBottom: 12 }}>Recent Products</div>
        {loading ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {[1, 2].map(i => (
              <div key={i} style={{
                background: "rgba(255,255,255,0.05)", borderRadius: 12,
                padding: 12, height: 60
              }} />
            ))}
          </div>
        ) : listings.length === 0 ? (
          <div style={{ textAlign: "center", padding: "24px", color: "rgba(255,255,255,0.4)" }}>
            <div style={{ fontSize: "2rem", marginBottom: 8 }}>📭</div>
            <div style={{ fontSize: "0.8rem" }}>No products yet</div>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {listings.slice(0, 5).map((item, i) => {
              const color = CC[item.category] || "#8B5CF6";
              const isOOS = !!outOfStock[item.id];
              const itemViews = getViews(user?.id)[item.id] || 0;
              const itemWhatsApp = (getWhatsAppClicks(user?.id) || {})[item.id] || 0;
              return (
                <div key={item.id} style={{
                  background: "rgba(255,255,255,0.03)", borderRadius: 12,
                  padding: 12, border: `1px solid ${isOOS ? "rgba(239, 68, 68, 0.2)" : "rgba(255,255,255,0.08)"}`,
                  display: "flex", alignItems: "center", gap: 12, opacity: isOOS ? 0.6 : 1
                }}>
                  <div style={{
                    width: 44, height: 44, borderRadius: 10, flexShrink: 0,
                    background: `${color}20`, display: "flex", alignItems: "center", justifyContent: "center",
                    overflow: "hidden"
                  }}>
                    {item.image_url
                      ? <img src={item.image_url} alt={item.title} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                      : <span style={{ fontSize: "1.4rem" }}>{getEmoji(item)}</span>
                    }
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, color: "#fff", fontSize: "0.8rem", marginBottom: 2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.title}</div>
                    <div style={{ fontWeight: 700, color: "#10B981", fontSize: "0.75rem" }}>{fmt(item.price)}</div>
                  </div>
                  <div style={{ display: "flex", gap: 12, fontSize: "0.7rem", color: "rgba(255,255,255,0.5)" }}>
                    <span>👁️ {itemViews}</span>
                    <span>💬 {itemWhatsApp}</span>
                  </div>
                  <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
                    <button onClick={() => shareToWhatsAppStatus(item)} style={{
                      background: "rgba(37, 211, 102, 0.2)", border: "1px solid rgba(37, 211, 102, 0.3)",
                      borderRadius: 8, padding: "6px 10px", cursor: "pointer",
                      fontSize: "0.7rem", fontWeight: 600, color: "#25D366", whiteSpace: "nowrap"
                    }}>Status</button>
                    <button onClick={() => onEdit(item)} style={{
                      background: "rgba(139, 92, 246, 0.2)", border: "1px solid rgba(139, 92, 246, 0.3)",
                      borderRadius: 8, padding: "6px 10px", cursor: "pointer",
                      fontSize: "0.7rem", fontWeight: 600, color: "#8B5CF6"
                    }}>Edit</button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
