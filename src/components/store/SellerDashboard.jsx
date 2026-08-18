import { useState, useEffect } from "react";
import { api } from "../../api/index.js";
import { CC } from "../../lib/constants.js";
import { fmt } from "../../lib/format.js";
import { getEmoji } from "../../lib/emoji.js";
import { getOutOfStock, setOutOfStock, getViews, getVisitedStores, getWhatsAppClicks, setWhatsAppClicks } from "../../lib/storage.js";
import { SkeletonCard } from "../ui/SkeletonCard.jsx";

export function SellerDashboard({ user, toast, onEdit, onDelete, onShareStore, onSignOut }) {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(null);
  const [outOfStock, setOutOfStock] = useState({});
  const [activeTab, setActiveTab] = useState("overview");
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

  return (
    <div style={{ fontFamily: "'Outfit',sans-serif" }}>
      {/* Header */}
      <div style={{
        background: "linear-gradient(135deg,#1a2744,#2d3f5f)", borderRadius: 16,
        padding: "20px", marginBottom: 16, display: "flex", alignItems: "center", gap: 14
      }}>
        <div style={{
          width: 56, height: 56, borderRadius: "50%",
          background: "linear-gradient(135deg, #F97316, #FB923C)",
          display: "flex", alignItems: "center", justifyContent: "center",
          color: "#fff", fontWeight: 700, fontSize: "1.4rem", flexShrink: 0
        }}>{user?.name?.[0] || "U"}</div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 700, color: "#fff", fontSize: "1rem", marginBottom: 2 }}>{user?.name}</div>
          <div style={{ color: "rgba(255,255,255,0.7)", fontSize: "0.75rem" }}>{user?.email}</div>
        </div>
        <button onClick={() => setShowSettings(!showSettings)} style={{
          background: "rgba(249, 115, 22, 0.2)", border: "1px solid rgba(249, 115, 22, 0.3)",
          borderRadius: 10, padding: "10px", cursor: "pointer", color: "#F97316",
          fontSize: "1.1rem", transition: "all 0.2s"
        }}>⚙️</button>
      </div>

      {/* Settings Modal */}
      {showSettings && (
        <div style={{
          position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 1000,
          display: "flex", alignItems: "center", justifyContent: "center"
        }} onClick={() => setShowSettings(false)}>
          <div onClick={(e) => e.stopPropagation()} style={{
            background: "var(--card)", borderRadius: 16, padding: "24px",
            width: "90%", maxWidth: 320
          }}>
            <div style={{ fontWeight: 700, color: "var(--txt)", fontSize: "1.1rem", marginBottom: 16 }}>Settings</div>
            <button onClick={onSignOut} style={{
              width: "100%", background: "#F97316", color: "#fff", border: "none",
              borderRadius: 12, padding: "14px", fontFamily: "'Outfit',sans-serif", fontWeight: 700,
              cursor: "pointer", marginBottom: 12
            }}>Sign Out</button>
            <button onClick={() => setShowSettings(false)} style={{
              width: "100%", background: "var(--bg)", color: "var(--txt)", border: "1px solid var(--border)",
              borderRadius: 12, padding: "14px", fontFamily: "'Outfit',sans-serif", fontWeight: 700,
              cursor: "pointer"
            }}>Cancel</button>
          </div>
        </div>
      )}

      {/* Tab Navigation */}
      <div style={{ display: "flex", background: "var(--bg)", borderRadius: 12, padding: 4, marginBottom: 16 }}>
        {[
          { id: "overview", label: "📊 Overview", icon: "📊" },
          { id: "products", label: "🛍️ Products", icon: "🛍️" },
          { id: "analytics", label: "📈 Analytics", icon: "📈" },
          { id: "whatsapp", label: "💬 WhatsApp", icon: "💬" },
        ].map((tab) => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)} style={{
            flex: 1, background: activeTab === tab.id ? "var(--card)" : "transparent", border: "none",
            borderRadius: 8, padding: "10px 4px", fontFamily: "'Outfit',sans-serif", fontWeight: 700,
            fontSize: "0.7rem", color: activeTab === tab.id ? "var(--txt)" : "var(--sub)", cursor: "pointer",
            boxShadow: activeTab === tab.id ? "0 1px 6px rgba(0,0,0,0.08)" : "none", transition: "all 0.15s"
          }}>{tab.label}</button>
        ))}
      </div>

      {/* Overview Tab */}
      {activeTab === "overview" && (
        <div>
          {/* Stats */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 16 }}>
            {[
              { icon: "🛍️", label: "Listings", value: listings.length, color: "#F97316" },
              { icon: "💰", label: "Total Value", value: `KSh ${Number(totalValue).toLocaleString()}`, color: "#60a5fa" },
            ].map((stat, i) => (
              <div key={stat.label} style={{
                background: `${stat.color}15`, borderRadius: 14, padding: "14px",
                border: `1px solid ${stat.color}30`
              }}>
                <div style={{ fontSize: "1.4rem", marginBottom: 6 }}>{stat.icon}</div>
                <div style={{
                  fontFamily: "'Outfit',sans-serif", fontWeight: 900,
                  fontSize: "1.1rem", color: stat.color, lineHeight: 1
                }}>{loading ? "—" : stat.value}</div>
                <div style={{ fontSize: "0.7rem", color: stat.color, fontWeight: 600, marginTop: 3, opacity: 0.75 }}>{stat.label}</div>
              </div>
            ))}
          </div>

          {/* Quick Actions */}
          <div style={{
            background: "var(--card)", borderRadius: 16, padding: "16px",
            marginBottom: 16, border: "1px solid var(--border)"
          }}>
            <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 800, color: "var(--txt)", fontSize: "0.9rem", marginBottom: 12 }}>
              ⚡ Quick Actions
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <button onClick={() => setActiveTab("products")} style={{
                background: "#F9731615", border: "1px solid #F9731630", borderRadius: 12,
                padding: "14px", cursor: "pointer", display: "flex", flexDirection: "column",
                alignItems: "center", gap: 6, transition: "all 0.2s"
              }}>
                <span style={{ fontSize: "1.4rem" }}>➕</span>
                <span style={{ fontSize: "0.72rem", fontWeight: 700, color: "var(--txt)" }}>Add Product</span>
              </button>
              <button onClick={onShareStore} style={{
                background: "#60a5fa15", border: "1px solid #60a5fa30", borderRadius: 12,
                padding: "14px", cursor: "pointer", display: "flex", flexDirection: "column",
                alignItems: "center", gap: 6, transition: "all 0.2s"
              }}>
                <span style={{ fontSize: "1.4rem" }}>🔗</span>
                <span style={{ fontSize: "0.72rem", fontWeight: 700, color: "var(--txt)" }}>Share Store</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Products Tab */}
      {activeTab === "products" && (
        <div>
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
              {listings.map((item, i) => {
                const color = CC[item.category] || "#F97316";
                const isOOS = !!outOfStock[item.id];
                return (
                  <div key={item.id} style={{
                    background: "var(--card)", borderRadius: 14, border: `1px solid ${isOOS ? "#F9731622" : "var(--border)"}`,
                    padding: 12, opacity: isOOS ? 0.75 : 1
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
      )}

      {/* Analytics Tab */}
      {activeTab === "analytics" && (
        <div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 16 }}>
            {[
              { icon: "👁️", label: "Total Views", value: totalViews, color: "#60a5fa" },
              { icon: "👥", label: "Store Visits", value: storeVisits, color: "#22C55E" },
              { icon: "💬", label: "WhatsApp Clicks", value: totalWhatsAppClicks, color: "#F97316" },
              { icon: "🛍️", label: "Active Items", value: activeCount, color: "#8B5CF6" },
            ].map((stat, i) => (
              <div key={stat.label} style={{
                background: `${stat.color}15`, borderRadius: 14, padding: "14px",
                border: `1px solid ${stat.color}30`
              }}>
                <div style={{ fontSize: "1.4rem", marginBottom: 6 }}>{stat.icon}</div>
                <div style={{
                  fontFamily: "'Outfit',sans-serif", fontWeight: 900,
                  fontSize: "1.1rem", color: stat.color, lineHeight: 1
                }}>{loading ? "—" : stat.value}</div>
                <div style={{ fontSize: "0.7rem", color: stat.color, fontWeight: 600, marginTop: 3, opacity: 0.75 }}>{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* WhatsApp Tab */}
      {activeTab === "whatsapp" && (
        <div>
          <div style={{
            background: "var(--card)", borderRadius: 16, padding: "16px",
            marginBottom: 16, border: "1px solid var(--border)"
          }}>
            <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 800, color: "var(--txt)", fontSize: "0.9rem", marginBottom: 12 }}>
              💬 WhatsApp Performance
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              {[
                { icon: "📊", label: "Total Clicks", value: totalWhatsAppClicks, color: "#25D366" },
                { icon: "📈", label: "Conversion Rate", value: "12%", color: "#F97316" },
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

          <div style={{ fontWeight: 700, color: "var(--txt)", fontSize: "0.9rem", marginBottom: 12 }}>Share to WhatsApp Status</div>
          {loading ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {[1, 2].map(i => (
                <div key={i} style={{ background: "var(--card)", borderRadius: 12, padding: 12, height: 60 }} />
              ))}
            </div>
          ) : listings.length === 0 ? (
            <div style={{ textAlign: "center", padding: "24px", color: "var(--sub)" }}>
              <div style={{ fontSize: "2rem", marginBottom: 8 }}>📭</div>
              <div style={{ fontSize: "0.8rem" }}>No products to share</div>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {listings.slice(0, 5).map((item, i) => {
                const color = CC[item.category] || "#F97316";
                return (
                  <div key={item.id} style={{
                    background: "var(--card)", borderRadius: 12,
                    padding: 12, border: "1px solid var(--border)",
                    display: "flex", alignItems: "center", gap: 12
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
                      <div style={{ fontWeight: 600, color: "var(--txt)", fontSize: "0.8rem", marginBottom: 2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.title}</div>
                      <div style={{ fontWeight: 700, color: "#F97316", fontSize: "0.75rem" }}>{fmt(item.price)}</div>
                    </div>
                    <button onClick={() => shareToWhatsAppStatus(item)} style={{
                      background: "#25D36615", border: "1px solid #25D36630", borderRadius: 8,
                      padding: "8px 12px", cursor: "pointer", fontSize: "0.7rem", fontWeight: 600, color: "#25D366", whiteSpace: "nowrap"
                    }}>Share Status</button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
