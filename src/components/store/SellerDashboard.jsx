import { useState, useEffect } from "react";
import { api } from "../../api/index.js";
import { CC } from "../../lib/constants.js";
import { fmt } from "../../lib/format.js";
import { getEmoji } from "../../lib/emoji.js";
import { getOutOfStock, setOutOfStock as saveOutOfStock, getViews, getVisitedStores, getWhatsAppClicks, setWhatsAppClicks } from "../../lib/storage.js";
import { SkeletonCard } from "../ui/SkeletonCard.jsx";

export function SellerDashboard({ user, toast, onEdit, onDelete, onShareStore, onSignOut, onEditProfile }) {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(null);
  const [outOfStock, setOutOfStock] = useState({});
  const [activeTab, setActiveTab] = useState("overview");
  const [showSettings, setShowSettings] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  useEffect(() => {
    if (!user) return;

    let isMounted = true;
    api.listings.getUserListings(user.id)
      .then(data => {
        if (isMounted) {
          setListings(data);
          setOutOfStock(getOutOfStock(user.id));
          setLoading(false);
        }
      })
      .catch(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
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
      saveOutOfStock(user.id, updated);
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
        handleWhatsAppClick(item.id);
        toast("Shared to WhatsApp Status", "success");
      } catch {
        toast("Share cancelled", "info");
      }
    } else {
      handleWhatsAppClick(item.id);
      navigator.clipboard.writeText(shareText);
      toast("Copied to clipboard", "success");
    }
  };

  const totalValue = listings.reduce((sum, l) => sum + Number(l.price || 0), 0);
  const activeCount = listings.filter(l => !outOfStock[l.id]).length;
  const avgPrice = listings.length ? Math.round(totalValue / listings.length) : 0;
  const soldOutCount = listings.filter(l => outOfStock[l.id]).length;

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

  const overviewStats = [
    { icon: "🛍️", label: "Listings", value: listings.length, tint: "#F97316" },
    { icon: "✅", label: "Active", value: activeCount, tint: "#22C55E" },
    { icon: "💰", label: "Avg. price", value: `KSh ${avgPrice.toLocaleString()}`, tint: "#60a5fa" },
    { icon: "👁️", label: "Views", value: totalViews, tint: "#8B5CF6" },
  ];

  const insightCards = [
    { label: "Store health", value: listings.length ? `${Math.max(40, Math.min(96, Math.round((activeCount / listings.length) * 100)))}%` : "0%", tint: "#F97316" },
    { label: "Out of stock", value: soldOutCount, tint: "#EF4444" },
    { label: "WhatsApp", value: totalWhatsAppClicks, tint: "#25D366" },
    { label: "Visits", value: storeVisits, tint: "#0EA5E9" },
  ];

  return (
    <div style={{ fontFamily: "'Outfit',sans-serif" }}>
      <div style={{
        background: "linear-gradient(135deg,#1a2744,#2d3f5f)", borderRadius: 20,
        padding: "20px 18px", marginBottom: 16,
        boxShadow: "0 20px 40px rgba(26,39,68,0.25)",
        position: "relative", overflow: "hidden"
      }}>
        <div style={{
          position: "absolute", top: -50, right: -50, width: 150, height: 150,
          background: "radial-gradient(circle, rgba(249,115,22,0.15) 0%, transparent 70%)",
          borderRadius: "50%"
        }}></div>

        <div style={{ display: "flex", alignItems: "center", gap: 14, position: "relative", zIndex: 1 }}>
          <div style={{
            width: 62, height: 62, borderRadius: "50%",
            background: "linear-gradient(135deg, #F97316, #FB923C)",
            display: "flex", alignItems: "center", justifyContent: "center",
            color: "#fff", fontWeight: 800, fontSize: "1.5rem", flexShrink: 0,
            boxShadow: "0 8px 20px rgba(249,115,22,0.35)", border: "3px solid rgba(255,255,255,0.2)"
          }}>{user?.name?.[0] || "U"}</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 800, color: "#fff", fontSize: "1.1rem", marginBottom: 3 }}>{user?.name}</div>
            <div style={{ color: "rgba(255,255,255,0.7)", fontSize: "0.78rem", marginBottom: 8 }}>{user?.email}</div>
            <div style={{
              display: "inline-flex", alignItems: "center", gap: 6,
              background: "rgba(34,197,94,0.18)", border: "1px solid rgba(34,197,94,0.3)",
              color: "#A7F3D0", borderRadius: 999, fontSize: "0.65rem", fontWeight: 800,
              padding: "4px 10px"
            }}>
              <span style={{ fontSize: "0.7rem" }}>{listings.length ? "●" : "○"}</span>
              {listings.length ? "Store Active" : "Setup Profile"}
            </div>
          </div>
          <button onClick={() => setShowSettings(!showSettings)} style={{
            background: "rgba(255,255,255,0.15)", border: "1px solid rgba(255,255,255,0.25)",
            borderRadius: 12, padding: "10px 14px", cursor: "pointer", color: "#fff",
            fontSize: "1.1rem", fontWeight: 700, transition: "all 0.2s",
            fontFamily: "'Outfit',sans-serif"
          }}>⚙️</button>
        </div>
      </div>

      {showSettings && (
        <div style={{
          position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 1000,
          display: "flex", alignItems: "center", justifyContent: "center"
        }} onClick={() => setShowSettings(false)}>
          <div onClick={(e) => e.stopPropagation()} style={{
            background: "var(--card)", borderRadius: 18, padding: "24px",
            width: "90%", maxWidth: 340
          }}>
            <div style={{ fontWeight: 800, color: "var(--txt)", fontSize: "1.2rem", marginBottom: 20, fontFamily: "'Outfit',sans-serif" }}>Settings</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <button onClick={() => { setShowSettings(false); onEditProfile(); }} style={{
                width: "100%", background: "var(--bg)", color: "var(--txt)", border: "1px solid var(--border)",
                borderRadius: 12, padding: "14px", fontFamily: "'Outfit',sans-serif", fontWeight: 700,
                cursor: "pointer", display: "flex", alignItems: "center", gap: 10, fontSize: "0.95rem"
              }}>✏️ Edit Profile</button>
              <button onClick={onSignOut} style={{
                width: "100%", background: "#F97316", color: "#fff", border: "none",
                borderRadius: 12, padding: "14px", fontFamily: "'Outfit',sans-serif", fontWeight: 700,
                cursor: "pointer", display: "flex", alignItems: "center", gap: 10, fontSize: "0.95rem"
              }}>🚪 Sign Out</button>
              <button onClick={() => setShowSettings(false)} style={{
                width: "100%", background: "transparent", color: "var(--sub)", border: "none",
                borderRadius: 12, padding: "12px", fontFamily: "'Outfit',sans-serif", fontWeight: 700,
                cursor: "pointer", fontSize: "0.9rem"
              }}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      <div style={{
        display: "flex", background: "linear-gradient(180deg, rgba(255,255,255,0.38), rgba(255,255,255,0.12))",
        borderRadius: 14, padding: 5, marginBottom: 16,
        border: "1px solid rgba(255,255,255,0.1)", boxShadow: "inset 0 1px 0 rgba(255,255,255,0.2)"
      }}>
        {[
          { id: "overview", label: "Overview" },
          { id: "products", label: "Products" },
          { id: "analytics", label: "Insights" },
          { id: "whatsapp", label: "WhatsApp" },
        ].map((tab) => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)} style={{
            flex: 1, background: activeTab === tab.id ? "linear-gradient(135deg, rgba(249,115,22,0.12), rgba(251,146,60,0.18))" : "transparent",
            border: activeTab === tab.id ? "1px solid rgba(249,115,22,0.28)" : "1px solid transparent",
            borderRadius: 10, padding: "10px 4px", fontFamily: "'Outfit',sans-serif", fontWeight: 800,
            fontSize: "0.68rem", color: activeTab === tab.id ? "var(--txt)" : "var(--sub)", cursor: "pointer",
            boxShadow: activeTab === tab.id ? "0 8px 18px rgba(249,115,22,0.16)" : "none", transition: "all 0.2s ease"
          }}>{tab.label}</button>
        ))}
      </div>

      {activeTab === "overview" && (
        <div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 16 }}>
            {overviewStats.map((stat) => (
              <div key={stat.label} style={{
                background: `linear-gradient(180deg, ${stat.tint}14, ${stat.tint}08)`, borderRadius: 14, padding: "14px 12px",
                border: `1px solid ${stat.tint}25`, minHeight: 92, boxShadow: "0 10px 18px rgba(15, 23, 42, 0.04)"
              }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                  <div style={{ fontSize: "1.1rem" }}>{stat.icon}</div>
                  <div style={{ fontSize: "0.62rem", fontWeight: 800, color: stat.tint, opacity: 0.8 }}>{stat.label}</div>
                </div>
                <div style={{
                  fontFamily: "'Outfit',sans-serif", fontWeight: 900,
                  fontSize: "1.05rem", color: stat.tint, lineHeight: 1.1
                }}>{loading ? "—" : stat.value}</div>
              </div>
            ))}
          </div>

          <div style={{
            background: "linear-gradient(180deg, rgba(255,255,255,0.9), rgba(255,255,255,0.68))",
            borderRadius: 16, padding: "16px", marginBottom: 16,
            border: "1px solid var(--border)", boxShadow: "0 14px 22px rgba(15,23,42,0.04)"
          }}>
            <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 800, color: "var(--txt)", fontSize: "0.9rem", marginBottom: 12 }}>
              Quick actions
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <button onClick={() => setActiveTab("products")} style={{
                background: "#F9731615", border: "1px solid #F9731630", borderRadius: 12,
                padding: "14px", cursor: "pointer", display: "flex", flexDirection: "column",
                alignItems: "center", gap: 6, transition: "all 0.2s"
              }}>
                <span style={{ fontSize: "1.4rem" }}>➕</span>
                <span style={{ fontSize: "0.72rem", fontWeight: 700, color: "var(--txt)" }}>Add listing</span>
              </button>
              <button onClick={onShareStore} style={{
                background: "#60a5fa15", border: "1px solid #60a5fa30", borderRadius: 12,
                padding: "14px", cursor: "pointer", display: "flex", flexDirection: "column",
                alignItems: "center", gap: 6, transition: "all 0.2s"
              }}>
                <span style={{ fontSize: "1.4rem" }}>🔗</span>
                <span style={{ fontSize: "0.72rem", fontWeight: 700, color: "var(--txt)" }}>Share store</span>
              </button>
            </div>
          </div>

          <div style={{
            background: "linear-gradient(180deg, rgba(255,255,255,0.9), rgba(255,255,255,0.68))",
            borderRadius: 16, padding: "16px", border: "1px solid var(--border)",
            boxShadow: "0 14px 22px rgba(15,23,42,0.04)"
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 800, color: "var(--txt)", fontSize: "0.9rem" }}>Performance snapshot</div>
              <div style={{ fontSize: "0.62rem", color: "var(--sub)", fontWeight: 700 }}>This week</div>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              {insightCards.map((card) => (
                <div key={card.label} style={{
                  background: `linear-gradient(180deg, ${card.tint}17, ${card.tint}08)`, borderRadius: 12, padding: "12px 10px",
                  border: `1px solid ${card.tint}25`, boxShadow: "0 8px 14px rgba(15,23,42,0.03)"
                }}>
                  <div style={{ fontSize: "0.62rem", color: "var(--sub)", marginBottom: 6, fontWeight: 700 }}>{card.label}</div>
                  <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 900, color: card.tint, fontSize: "1rem" }}>{card.value}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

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
              <div style={{ fontSize: "0.8rem" }}>Tap add listing to post your first item.</div>
            </div>
          ) : (
            <div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 12 }}>
                <div style={{ background: "linear-gradient(180deg, rgba(249,115,22,0.1), rgba(249,115,22,0.04))", borderRadius: 12, padding: "12px", border: "1px solid #F9731630", boxShadow: "0 10px 18px rgba(249,115,22,0.08)" }}>
                  <div style={{ fontSize: "0.62rem", color: "var(--sub)", marginBottom: 6 }}>Live</div>
                  <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 900, color: "#F97316", fontSize: "1.1rem" }}>{activeCount}</div>
                </div>
                <div style={{ background: "linear-gradient(180deg, rgba(34,197,94,0.09), rgba(34,197,94,0.04))", borderRadius: 12, padding: "12px", border: "1px solid #22C55E30", boxShadow: "0 10px 18px rgba(34,197,94,0.08)" }}>
                  <div style={{ fontSize: "0.62rem", color: "var(--sub)", marginBottom: 6 }}>Out of stock</div>
                  <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 900, color: "#22C55E", fontSize: "1.1rem" }}>{soldOutCount}</div>
                </div>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {listings.map((item) => {
                  const color = CC[item.category] || "#F97316";
                  const isOOS = !!outOfStock[item.id];
                  return (
                    <div key={item.id} style={{
                      background: "var(--card)", borderRadius: 14, border: `1px solid ${isOOS ? "#F9731622" : "var(--border)"}`,
                      padding: 12, opacity: isOOS ? 0.78 : 1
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
                              borderRadius: 10, fontSize: "0.5rem", fontWeight: 800, color: "#fff", textAlign: "center", lineHeight: 1.2
                            }}>OUT OF<br/>STOCK</div>
                          )}
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontWeight: 700, fontSize: "0.85rem", color: "var(--txt)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.title}</div>
                          <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 800, color: "#F97316", fontSize: "0.82rem", marginTop: 2 }}>{fmt(item.price)}</div>
                          <div style={{ fontSize: "0.68rem", color: "var(--sub)", marginTop: 2, display: "flex", gap: 8 }}>
                            <span>📍 {item.location || "Campus"}</span>
                            <span>👁️ {(getViews(user?.id)[item.id] || 0)}</span>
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
                          }}>{isOOS ? "✅ In stock" : "📦 OOS"}</button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === "analytics" && (
        <div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 16 }}>
            {[
              { icon: "👁️", label: "Views", value: totalViews, color: "#60a5fa" },
              { icon: "👥", label: "Visits", value: storeVisits, color: "#22C55E" },
              { icon: "💬", label: "Clicks", value: totalWhatsAppClicks, color: "#F97316" },
              { icon: "📊", label: "Active", value: activeCount, color: "#8B5CF6" },
            ].map((stat) => (
              <div key={stat.label} style={{
                background: `linear-gradient(180deg, ${stat.color}14, ${stat.color}08)`, borderRadius: 14, padding: "14px",
                border: `1px solid ${stat.color}30`, boxShadow: "0 10px 18px rgba(15,23,42,0.04)"
              }}>
                <div style={{ fontSize: "1.3rem", marginBottom: 6 }}>{stat.icon}</div>
                <div style={{
                  fontFamily: "'Outfit',sans-serif", fontWeight: 900,
                  fontSize: "1.08rem", color: stat.color, lineHeight: 1
                }}>{loading ? "—" : stat.value}</div>
                <div style={{ fontSize: "0.7rem", color: stat.color, fontWeight: 600, marginTop: 3, opacity: 0.75 }}>{stat.label}</div>
              </div>
            ))}
          </div>

          <div style={{
            background: "var(--card)", borderRadius: 16, padding: "16px",
            border: "1px solid var(--border)"
          }}>
            <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 800, color: "var(--txt)", fontSize: "0.9rem", marginBottom: 10 }}>Key insight</div>
            <div style={{ color: "var(--txt)", fontSize: "0.82rem", lineHeight: 1.7 }}>
              {listings.length === 0
                ? "Start by posting a few listings to unlock store analytics and engagement insights."
                : `Your store is performing well with ${activeCount} live items and ${totalViews} total views so far. Keep the best-performing listings at the top and refresh old ones regularly.`}
            </div>
          </div>
        </div>
      )}

      {activeTab === "whatsapp" && (
        <div>
          <div style={{
            background: "linear-gradient(180deg, rgba(255,255,255,0.9), rgba(255,255,255,0.68))",
            borderRadius: 16, padding: "16px", marginBottom: 16,
            border: "1px solid var(--border)", boxShadow: "0 14px 22px rgba(15,23,42,0.04)"
          }}>
            <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 800, color: "var(--txt)", fontSize: "0.9rem", marginBottom: 12 }}>
              WhatsApp reach
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              {[
                { icon: "📊", label: "Total clicks", value: totalWhatsAppClicks, color: "#25D366" },
                { icon: "📈", label: "CTR", value: listings.length ? `${Math.min(40, Math.round((totalWhatsAppClicks / Math.max(1, totalViews)) * 100))}%` : "0%", color: "#F97316" },
              ].map((stat) => (
                <div key={stat.label} style={{
                  background: `linear-gradient(180deg, ${stat.color}16, ${stat.color}08)`, borderRadius: 12, padding: "12px",
                  border: `1px solid ${stat.color}30`, boxShadow: "0 8px 14px rgba(15,23,42,0.03)"
                }}>
                  <div style={{ fontSize: "1.2rem", marginBottom: 4 }}>{stat.icon}</div>
                  <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 900, color: stat.color, fontSize: "1.04rem" }}>{stat.value}</div>
                  <div style={{ fontSize: "0.68rem", color: "var(--sub)", fontWeight: 600 }}>{stat.label}</div>
                </div>
              ))}
            </div>
          </div>

          <div style={{ fontWeight: 700, color: "var(--txt)", fontSize: "0.9rem", marginBottom: 12 }}>Share top listings</div>
          {loading ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {[1, 2].map(i => (
                <div key={i} style={{ background: "var(--card)", borderRadius: 12, padding: 12, height: 60 }} />
              ))}
            </div>
          ) : listings.length === 0 ? (
            <div style={{ textAlign: "center", padding: "24px", color: "var(--sub)" }}>
              <div style={{ fontSize: "2rem", marginBottom: 8 }}>📭</div>
              <div style={{ fontSize: "0.8rem" }}>No products to share yet</div>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {listings.slice(0, 5).map((item) => {
                const color = CC[item.category] || "#F97316";
                return (
                  <div key={item.id} style={{
                    background: "linear-gradient(180deg, rgba(255,255,255,0.88), rgba(255,255,255,0.7))",
                    borderRadius: 12, padding: 12, border: "1px solid var(--border)",
                    display: "flex", alignItems: "center", gap: 12, boxShadow: "0 8px 14px rgba(15,23,42,0.03)"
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
                    }}>Share</button>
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
