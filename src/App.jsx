import React, { useState, useEffect, useRef, useCallback } from "react";
import KKLogo from "./KKLogo.jsx";
import { api, supabase } from "./api/index.js";
import { CATS, CC } from "./lib/constants.js";
import { fmt } from "./lib/format.js";
import { getEmoji } from "./lib/emoji.js";
import { getStoreIdFromURL, setStoreURL, getShareableStoreLink } from "./lib/storeUrl.js";
import { safeLocalStorage, getOutOfStock, setOutOfStock, getViews, setViews, getVisitedStores, setVisitedStores } from "./lib/storage.js";
import { QRModal } from "./components/ui/QRModal.jsx";
import { Splash } from "./components/ui/Splash.jsx";
import { SkeletonCard } from "./components/ui/SkeletonCard.jsx";
import { Toast } from "./components/ui/Toast.jsx";
import { InstallBanner } from "./components/ui/InstallBanner.jsx";
import { InstallPrompt } from "./components/ui/InstallPrompt.jsx";
import { ProductCard } from "./components/home/ProductCard.jsx";
import { AuthSheet } from "./components/auth/AuthSheet.jsx";
import { ExpandableDescription } from "./components/listing/ExpandableDescription.jsx";
import { ImageUploader } from "./components/listing/ImageUploader.jsx";
import { ListingDetail } from "./components/listing/ListingDetail.jsx";
import { PostSheet } from "./components/listing/PostSheet.jsx";
import { SellerDashboard } from "./components/store/SellerDashboard.jsx";
import { StorePage } from "./components/store/StorePage.jsx";
import { StoresPage } from "./components/store/StoresPage.jsx";
import { MyShops } from "./components/store/MyShops.jsx";

/* === MAIN APP === */

// ================================================================
// § 9  MAIN APP — ShopmTaani()
//      Root component: state, nav, routing, layout
//      All sections above are imported/used here
// ================================================================
export default function ShopmTaani() {
  const [splash, setSplash] = useState(true);
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [cat, setCat] = useState("all");
  const [search, setSearch] = useState("");
  const [navTab, setNavTab] = useState("home");
  const [selected, setSelected] = useState(null);
  const [wishlist, setWishlist] = useState([]);
  const [showAuth, setShowAuth] = useState(false);
  const [showPost, setShowPost] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [user, setUser] = useState(null);
  const [toast, setToast] = useState(null);
  const [dark, setDark] = useState(false);
  const [installPrompt, setInstallPrompt] = useState(null);
  const [showInstall, setShowInstall] = useState(false);
  const [showBanner, setShowBanner] = useState(false);
  const [accountTab, setAccountTab] = useState("overview");
  const [storePage, setStorePage] = useState(null);
  const [nearMe, setNearMe] = useState(false);
  const [editProfile, setEditProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({ name: "", email: "", phone: "" });

  // Handle browser back button
  useEffect(() => {
    const handlePopState = () => {
      if (selected) { setSelected(null); return; }
      if (storePage) { setStorePage(null); return; }
      if (showPost) { setShowPost(false); return; }
      if (showAuth) { setShowAuth(false); return; }
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [selected, storePage, showPost, showAuth]);
  const [userLocation, setUserLocation] = useState(null);
  const [locationLoading, setLocationLoading] = useState(false);
  const rootRef = useRef();

  // Restore Supabase session on load
  useEffect(() => {
    api.auth.getSession().then(u => setUser(u));
    const { data: listener } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session) {
        // Don't let getProfile hang the auth state change
        let profile = null;
        try {
          profile = await Promise.race([
            api.auth.getProfile(session.user.id),
            new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), 3000))
          ]);
        } catch {
          profile = null;
        }
        setUser({ id: session.user.id, name: profile?.name || session.user.email, email: session.user.email, phone: profile?.phone });
      } else {
        setUser(null);
      }
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (rootRef.current) rootRef.current.setAttribute("data-dark", dark);
  }, [dark]);

  useEffect(() => {
    const handler = e => { e.preventDefault(); setInstallPrompt(e); setShowBanner(true); };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  useEffect(() => {
    const storeId = getStoreIdFromURL();
    if (storeId && !splash) setStorePage({ id: storeId, name: "Seller" });
  }, [splash]);

  const handleBannerInstall = async () => {
    setShowBanner(false);
    if (installPrompt) {
      installPrompt.prompt();
      const { outcome } = await installPrompt.userChoice;
      if (outcome === "accepted") setInstallPrompt(null);
    }
  };

  const handleInstall = async () => {
    if (!installPrompt) {
      // Show manual install instructions
      const instructions = `
📱 How to install ShopmTaani:

Chrome/Android:
1. Tap the 3 dots menu (⋮)
2. Select "Install app" or "Add to Home screen"

Safari/iPhone:
1. Tap Share icon (📤)
2. Select "Add to Home Screen"

Edge/Firefox:
1. Visit app in Chrome/Edge for install option
      `;
      showToast("Check browser menu for install option", "info");
          return;
    }
    try {
      installPrompt.prompt();
      const { outcome } = await installPrompt.userChoice;
      if (outcome === "accepted") {
        showToast("ShopmTaani installed! 🎉", "success");
        setShowInstall(false);
        setInstallPrompt(null);
      } else {
        showToast("Install cancelled", "info");
      }
    } catch (error) {
      showToast("Install failed. Try browser menu.", "error");
      console.error("Install error:", error);
    }
  };

  const shuffleArray = (arr) => {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  const fetchListings = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const data = await api.listings.getAll({ category: cat === "all" ? null : cat, search: search || null });
      setListings(shuffleArray(data));
    } catch {
      setError("Couldn't load listings. Check your connection.");
    }
    setLoading(false);
  }, [cat, search]);

  useEffect(() => { if (!splash) fetchListings(); }, [splash, fetchListings]);

  const showToast = useCallback((msg, type = "info") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 2500);
  }, []);

  const openItem = (item) => {
    window.history.pushState({ modal: "item" }, "");
    setSelected(item);
  };

  const openStore = (id, name, locked) => {
    window.history.pushState({ modal: "store" }, "");
    setStorePage({ id, name, locked });
  };

  const toggleWish = item => {
    const has = wishlist.find(i => i.id === item.id);
    setWishlist(w => has ? w.filter(i => i.id !== item.id) : [...w, item]);
    showToast(has ? "Removed from wishlist" : "Saved ❤️", "success");
  };

  const viewStore = (sellerId, sellerName) => {
    setStorePage({ id: sellerId, name: sellerName || "Seller" });
    setStoreURL(sellerId);
    setSelected(null);
  };
  const closeStore = () => { setStorePage(null); setStoreURL(null); };

  const handlePost = (item, isEdit) => {
    if (isEdit) setListings(prev => prev.map(l => l.id === item.id ? item : l));
    else setListings(prev => [item, ...prev]);
    setEditItem(null);
  };

  const handleDeleteFromMain = (id) => setListings(prev => prev.filter(l => l.id !== id));

  const handleShareMyStore = () => {
    if (!user) return;
    const link = getShareableStoreLink(user.id);
    if (navigator.share) {
      navigator.share({ title: `${user.name}'s Store on ShopmTaani`, url: link });
    } else {
      navigator.clipboard.writeText(link).then(() => showToast("Store link copied! 🔗", "success"));
    }
  };

  const handleEditProfile = () => {
    setProfileForm({
      name: user.name,
      email: user.email,
      phone: user.phone || ""
    });
    setEditProfile(true);
  };

  const handleSaveProfile = async () => {
    try {
      await api.auth.updateProfile(user.id, {
        name: profileForm.name,
        phone: profileForm.phone
      });
      setUser(prev => ({
        ...prev,
        name: profileForm.name,
        phone: profileForm.phone
      }));
      setEditProfile(false);
      showToast("Profile updated successfully!", "success");
    } catch (e) {
      showToast(e.message || "Failed to update profile", "error");
    }
  };

  const handleNearMe = () => {
    if (nearMe) { setNearMe(false); return; }
    setLocationLoading(true);
    navigator.geolocation?.getCurrentPosition(
      (pos) => {
        setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setNearMe(true);
        setLocationLoading(false);
      },
      () => {
        showToast("Couldn't get location. Enable GPS 📍", "error");
        setLocationLoading(false);
      },
      { timeout: 8000 }
    );
    if (!navigator.geolocation) {
      showToast("Location not supported on this device", "error");
      setLocationLoading(false);
    }
  };

  // Haversine distance in km
  const getDistance = (lat1, lng1, lat2, lng2) => {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat/2)**2 + Math.cos(lat1*Math.PI/180)*Math.cos(lat2*Math.PI/180)*Math.sin(dLng/2)**2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  };

  // Filter listings by near me (within 5km) if enabled
  const displayListings = nearMe && userLocation
    ? listings.filter(item => {
        if (!item.lat || !item.lng) return true; // show if no coords
        return getDistance(userLocation.lat, userLocation.lng, item.lat, item.lng) <= 5;
      })
    : listings;

  if (splash) return <Splash done={() => setSplash(false)} />;

  return (
    <div ref={rootRef} data-dark={dark} style={{
      fontFamily: "'Plus Jakarta Sans',sans-serif", background: "var(--bg)",
      minHeight: "100vh", width: "100%", maxWidth: 480, margin: "0 auto", position: "relative", paddingBottom: 76, overflowX: "hidden"
    }}>
      {showBanner && !showInstall && (
        <InstallBanner
          onInstall={handleBannerInstall}
          onDismiss={() => setShowBanner(false)}
        />
      )}

      {/* TOP BAR */}
      <div style={{ background: "#1a2744", padding: "12px 16px 14px", position: "sticky", top: 0, zIndex: 200 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
          <div style={{
            fontFamily: "'Outfit',sans-serif", fontWeight: 900, fontSize: "1.4rem",
            color: "#fff", letterSpacing: "-0.03em", display: "flex", alignItems: "center", gap: 10
          }}>
            <KKLogo size={36} showBadge={false} onClick={closeStore} />
            <span>ShopmTaani</span>
            {storePage && (
              <span style={{ fontSize: "0.7rem", color: "rgba(255,255,255,0.75)", fontWeight: 600, marginLeft: 4 }}>
                / {storePage.name}
              </span>
            )}
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <button onClick={() => user ? setNavTab("account") : setShowAuth(true)} style={{
              background: "rgba(255,255,255,0.2)", border: "none", borderRadius: 99,
              padding: "8px 14px", color: "#fff", fontWeight: 700, fontSize: "0.8rem",
              cursor: "pointer", fontFamily: "'Outfit',sans-serif"
            }}>
              {user ? user.name.split(" ")[0] : "Sign In"}
            </button>
          </div>
        </div>
        {!storePage && (
          <div style={{ position: "relative" }}>
            <span style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)" }}>🔍</span>
            <input value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search items..."
              style={{
                width: "100%", background: "#fff", border: "none", borderRadius: 14,
                padding: "12px 16px 12px 42px", fontSize: "0.9rem",
                fontFamily: "'Plus Jakarta Sans',sans-serif", color: "#1A1A1A", outline: "none"
              }} />
          </div>
        )}
      </div>

      {/* STORE PAGE */}
      {storePage && (
        <StorePage sellerId={storePage.id} sellerName={storePage.name}
          onBack={closeStore} onViewItem={setSelected}
          onWish={toggleWish} wishlist={wishlist} toast={showToast}
          user={user} isLocked={!!storePage.locked} />
      )}

      {/* HOME */}
      {!storePage && navTab === "home" && (
        <div>
          <div style={{ background: "var(--card)", paddingTop: 10, borderBottom: "1px solid var(--border)" }}>
            <div style={{ display: "flex", gap: 8, overflowX: "auto", padding: "0 12px 10px" }}>
              {CATS.map(c => (
                <button key={c.id} onClick={() => setCat(c.id)} style={{
                  background: cat === c.id ? c.color : "var(--bg)", border: "none", borderRadius: 99,
                  padding: "8px 16px", display: "flex", alignItems: "center", gap: 6,
                  fontFamily: "'Outfit',sans-serif", fontWeight: 700, fontSize: "0.8rem",
                  color: cat === c.id ? "#fff" : "var(--sub)", cursor: "pointer", whiteSpace: "nowrap", flexShrink: 0,
                  boxShadow: cat === c.id ? `0 3px 12px ${c.color}55` : "none", transition: "all 0.18s"
                }}>
                  <span style={{ fontSize: "0.9rem" }}>{c.emoji}</span>{c.label}
                </button>
              ))}
            </div>
          </div>
          <div style={{ padding: "16px 12px 4px" }}>
            {/* ERROR */}
            {error && !loading && (
              <div style={{ textAlign: "center", padding: "40px 20px", color: "var(--sub)" }}>
                <div style={{ fontSize: "3rem", marginBottom: 10 }}>⚠️</div>
                <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 700, color: "var(--txt)", marginBottom: 8 }}>{error}</div>
                <button onClick={fetchListings} style={{
                  background: "#60a5fa", color: "#fff", border: "none", borderRadius: 12,
                  padding: "10px 22px", cursor: "pointer", fontFamily: "'Outfit',sans-serif", fontWeight: 700
                }}>Try Again</button>
              </div>
            )}

            {/* LOADING SKELETONS */}
            {loading && (
              <div>
                {[1,2,3].map(s => (
                  <div key={s} style={{ marginBottom: 24 }}>
                    <div style={{ height: 20, width: 120, background: "var(--border)", borderRadius: 8, marginBottom: 12 }} />
                    <div style={{ display: "flex", gap: 10, overflowX: "hidden" }}>
                      {[1,2,3].map(i => <div key={i} style={{ flexShrink: 0, width: 140 }}><SkeletonCard /></div>)}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* EMPTY */}
            {!loading && !error && displayListings.length === 0 && (
              <div style={{ textAlign: "center", padding: "60px 20px", color: "var(--sub)" }}>
                <div style={{ fontSize: "3.5rem", marginBottom: 10 }}>📭</div>
                <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 800, color: "var(--txt)", marginBottom: 6 }}>No listings yet</div>
                <div style={{ fontSize: "0.82rem", marginBottom: 16 }}>Be the first to post something!</div>
                <button onClick={() => setShowPost(true)} style={{
                  background: "linear-gradient(135deg,#60a5fa,#3b82f6)", color: "#fff", border: "none",
                  borderRadius: 12, padding: "11px 24px", cursor: "pointer",
                  fontFamily: "'Outfit',sans-serif", fontWeight: 700, fontSize: "0.88rem"
                }}>Post First Listing 🚀</button>
              </div>
            )}

            {/* CATEGORISED FEED */}
            {!loading && !error && displayListings.length > 0 && (() => {
              // If filtering by category or near me — show grid view
              if (cat !== "all" || nearMe) {
                return (
                  <div>
                    <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 900, fontSize: "0.95rem", color: "var(--txt)", marginBottom: 12 }}>
                      {nearMe ? "📍 Near You" : `${CATS.find(c=>c.id===cat)?.emoji} ${CATS.find(c=>c.id===cat)?.label}`}
                      <span style={{ fontWeight: 600, fontSize: "0.75rem", color: "var(--sub)", marginLeft: 8 }}>{displayListings.length} items</span>
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                      {displayListings.map((item, i) => (
                        <ProductCard key={item.id} item={item} delay={i * 0.035}
                          onClick={openItem} onWish={toggleWish}
                          wished={!!wishlist.find(w => w.id === item.id)}
                          onViewStore={viewStore} />
                      ))}
                    </div>
                  </div>
                );
              }

              // Default: categorised horizontal scroll sections
              const recent = displayListings.slice(0, 10);
              const catSections = CATS.filter(c => c.id !== "all").map(c => ({
                ...c,
                items: displayListings.filter(item => item.category === c.id)
              })).filter(c => c.items.length > 0);

              const HScrollSection = ({ title, emoji, color, items, onSeeAll }) => (
                <div style={{ marginBottom: 24 }}>
                  {/* Section header */}
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10, padding: "0 2px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                      <div style={{
                        width: 28, height: 28, borderRadius: 8, background: color + "22",
                        display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.9rem"
                      }}>{emoji}</div>
                      <span style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 900, fontSize: "0.92rem", color: "var(--txt)" }}>{title}</span>
                      <span style={{ fontSize: "0.68rem", color: "var(--sub)", fontWeight: 600 }}>{items.length}</span>
                    </div>
                    <button onClick={onSeeAll} style={{
                      background: "none", border: "none", color: color, fontSize: "0.75rem",
                      fontWeight: 800, cursor: "pointer", fontFamily: "'Outfit',sans-serif"
                    }}>See all →</button>
                  </div>
                  {/* Horizontal scroll row */}
                  <div style={{ display: "flex", gap: 10, overflowX: "auto", paddingBottom: 6, marginLeft: -2, paddingLeft: 2 }}>
                    {items.slice(0, 8).map((item, i) => {
                      const c = CC[item.category] || "#F97316";
                      return (
                        <div key={item.id} onClick={() => openItem(item)} style={{
                          flexShrink: 0, width: 148, background: "var(--card)", borderRadius: 14,
                          border: "1px solid var(--border)", overflow: "hidden", cursor: "pointer",
                          animation: `fadeUp 0.3s ${i * 0.04}s both`,
                          boxShadow: "0 2px 8px rgba(0,0,0,0.06)"
                        }}>
                          <div style={{
                            aspectRatio: "1/1", background: c + "15", position: "relative",
                            display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden"
                          }}>
                            {item.image_url
                              ? <img src={item.image_url} alt={item.title} loading="lazy" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
                              : <span style={{ fontSize: "2.8rem" }}>{getEmoji(item)}</span>
                            }
                            <button onClick={e => { e.stopPropagation(); toggleWish(item); }} style={{
                              position: "absolute", top: 6, right: 6, width: 28, height: 28,
                              borderRadius: "50%", background: "rgba(0,0,0,0.2)", border: "none",
                              fontSize: "0.85rem", cursor: "pointer", display: "flex",
                              alignItems: "center", justifyContent: "center", backdropFilter: "blur(4px)"
                            }}>{wishlist.find(w => w.id === item.id) ? "❤️" : "🤍"}</button>
                          </div>
                          <div style={{ padding: "8px 10px 10px" }}>
                            <div style={{ fontWeight: 700, fontSize: "0.78rem", color: "var(--txt)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", marginBottom: 3 }}>{item.title}</div>
                            <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 900, fontSize: "0.82rem", color: "#F97316" }}>{fmt(item.price)}</div>
                            <div style={{ fontSize: "0.62rem", color: "var(--sub)", marginTop: 2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>🏪 {item.seller_name}</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );

              return (
                <div>
                  {/* 🔥 Latest Drops — full width featured + mini grid */}
                  <div style={{ marginBottom: 24 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10, padding: "0 2px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                        <div style={{ width: 28, height: 28, borderRadius: 8, background: "#60a5fa22", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.9rem" }}>🔥</div>
                        <span style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 900, fontSize: "0.92rem", color: "var(--txt)" }}>Latest Drops</span>
                      </div>
                    </div>
                    {/* Featured big card */}
                    {recent.slice(0, 1).map(item => {
                      const c = CC[item.category] || "#F97316";
                      return (
                        <div key={item.id} onClick={() => openItem(item)} style={{
                          background: "var(--card)", borderRadius: 16, overflow: "hidden", cursor: "pointer",
                          border: "1px solid var(--border)", marginBottom: 10,
                          boxShadow: "0 4px 16px rgba(0,0,0,0.08)",
                          animation: "fadeUp 0.38s cubic-bezier(0.22,1,0.36,1) both"
                        }}>
                          <div style={{
                            aspectRatio: "16/7", background: c + "25", position: "relative",
                            display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden"
                          }}>
                            {item.image_url
                              ? <img src={item.image_url} alt={item.title} loading="lazy" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
                              : <span style={{ fontSize: "5rem" }}>{getEmoji(item)}</span>
                            }
                            <div style={{ position: "absolute", top: 10, left: 10, background: c, color: "#fff", borderRadius: 99, padding: "3px 10px", fontSize: "0.65rem", fontWeight: 800 }}>
                              {CATS.find(x => x.id === item.category)?.emoji} {item.category}
                            </div>
                            <button onClick={e => { e.stopPropagation(); toggleWish(item); }} style={{
                              position: "absolute", top: 10, right: 10, background: "rgba(0,0,0,0.2)",
                              border: "none", borderRadius: "50%", width: 32, height: 32,
                              display: "flex", alignItems: "center", justifyContent: "center",
                              fontSize: "1rem", cursor: "pointer", backdropFilter: "blur(4px)"
                            }}>{wishlist.find(w => w.id === item.id) ? "❤️" : "🤍"}</button>
                            <div style={{ position: "absolute", bottom: 10, left: 10, background: "#1D9E75", color: "#fff", borderRadius: 99, padding: "2px 9px", fontSize: "0.6rem", fontWeight: 800 }}>✨ New</div>
                          </div>
                          <div style={{ padding: "12px 14px 14px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                            <div style={{ flex: 1, minWidth: 0, marginRight: 10 }}>
                              <div style={{ fontWeight: 700, fontSize: "0.95rem", color: "var(--txt)", marginBottom: 3 }}>{item.title}</div>
                              <div style={{ fontSize: "0.72rem", color: "var(--sub)" }}>📍 {item.location || "Campus"} · 🏪 {item.seller_name}</div>
                            </div>
                            <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 900, fontSize: "1.1rem", color: "#F97316", flexShrink: 0 }}>{fmt(item.price)}</div>
                          </div>
                        </div>
                      );
                    })}
                    {/* Recent items mini horizontal scroll */}
                    {recent.length > 1 && (
                      <div style={{ display: "flex", gap: 10, overflowX: "auto", paddingBottom: 6, paddingLeft: 2, marginLeft: -2 }}>
                        {recent.slice(1).map((item, i) => {
                          const c = CC[item.category] || "#F97316";
                          return (
                            <div key={item.id} onClick={() => openItem(item)} style={{
                              flexShrink: 0, width: 130, background: "var(--card)", borderRadius: 12,
                              border: "1px solid var(--border)", overflow: "hidden", cursor: "pointer",
                              animation: `fadeUp 0.3s ${i * 0.04}s both`
                            }}>
                              <div style={{
                                aspectRatio: "1/1", background: c + "15", position: "relative",
                                display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden"
                              }}>
                                {item.image_url
                                  ? <img src={item.image_url} alt={item.title} loading="lazy" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
                                  : <span style={{ fontSize: "2.5rem" }}>{getEmoji(item)}</span>
                                }
                              </div>
                              <div style={{ padding: "7px 9px 9px" }}>
                                <div style={{ fontWeight: 700, fontSize: "0.75rem", color: "var(--txt)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.title}</div>
                                <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 900, fontSize: "0.78rem", color: "#F97316", marginTop: 2 }}>{fmt(item.price)}</div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Category sections */}
                  {catSections.map(section => (
                    <HScrollSection
                      key={section.id}
                      title={section.label}
                      emoji={section.emoji}
                      color={section.color}
                      items={section.items}
                      onSeeAll={() => setCat(section.id)}
                    />
                  ))}
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* WISHLIST */}
      {!storePage && navTab === "stores" && (
        <StoresPage onVisitStore={(id, name) => viewStore(id, name, false)} toast={showToast} />
      )}

      {!storePage && navTab === "myshops" && (
        <div style={{ padding: "16px 12px", paddingBottom: 80 }}>
          <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 900, fontSize: "1.1rem", color: "var(--txt)", marginBottom: 16 }}>🏪 My Shops</div>
          <MyShops onVisitStore={viewStore} />
        </div>
      )}

      {!storePage && navTab === "wishlist" && (
        <div style={{ padding: 14 }} className="fu">
          <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 900, fontSize: "1rem", color: "var(--txt)", marginBottom: 14 }}>❤️ Wishlist ({wishlist.length})</div>
          {wishlist.length === 0
            ? <div style={{ textAlign: "center", padding: "60px 0", color: "var(--sub)" }}>
              <div style={{ fontSize: "3.5rem", marginBottom: 10 }}>🤍</div>
              <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 800, color: "var(--txt)" }}>No saved items</div>
              <div style={{ fontSize: "0.82rem", marginTop: 4 }}>Tap 🤍 on any listing to save it</div>
            </div>
            : <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              {wishlist.map((item, i) => (
                <ProductCard key={item.id} item={item} delay={i * 0.05}
                  onClick={openItem} onWish={toggleWish} wished={true} onViewStore={viewStore} />
              ))}
            </div>
          }
        </div>
      )}

      {/* ACCOUNT */}
      {!storePage && navTab === "account" && (
        <div style={{ padding: 16 }} className="fu">
          {user ? (
            <div>
              <div style={{
                background: "linear-gradient(135deg,#1a2744,#2d3f5f)", borderRadius: 20,
                padding: "24px 20px", marginBottom: 16, display: "flex", alignItems: "center", gap: 16,
                position: "relative", overflow: "hidden"
              }}>
                <div style={{
                  position: "absolute", top: -20, right: -20, width: 100, height: 100,
                  background: "rgba(96,165,250,0.1)", borderRadius: "50%"
                }}></div>
                <div style={{
                  width: 64, height: 64, borderRadius: "50%", background: "rgba(255,255,255,0.25)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  color: "#fff", fontWeight: 900, fontFamily: "'Outfit',sans-serif", fontSize: "1.6rem",
                  border: "3px solid rgba(255,255,255,0.4)", position: "relative"
                }}>
                  {user.name[0]}
                  <div style={{
                    position: "absolute", bottom: -2, right: -2, width: 20, height: 20,
                    background: "#60a5fa", borderRadius: "50%", border: "2px solid #1a2744",
                    display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.7rem"
                  }}>✓</div>
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 900, color: "#fff", fontSize: "1.15rem" }}>{user.name}</div>
                    <div style={{
                      background: "rgba(96,165,250,0.2)", color: "#60a5fa", borderRadius: 99,
                      padding: "2px 8px", fontSize: "0.65rem", fontWeight: 700, border: "1px solid rgba(96,165,250,0.3)"
                    }}>Verified</div>
                  </div>
                  <div style={{ color: "rgba(255,255,255,0.8)", fontSize: "0.85rem" }}>{user.email}</div>
                  <div style={{ color: "rgba(255,255,255,0.6)", fontSize: "0.75rem", marginTop: 2 }}>Campus Seller</div>
                </div>
                <button onClick={handleEditProfile} style={{
                  background: "rgba(255,255,255,0.2)", border: "none", borderRadius: 12,
                  padding: "10px 14px", color: "#fff", cursor: "pointer",
                  fontFamily: "'Outfit',sans-serif", fontWeight: 700, fontSize: "0.8rem"
                }}>✏️ Edit</button>
              </div>

              <div style={{ display: "flex", background: "var(--bg)", borderRadius: 12, padding: 4, marginBottom: 16 }}>
                {[["overview", "👤 Account"], ["seller", "🏪 My Store"]].map(([t, l]) => (
                  <button key={t} onClick={() => setAccountTab(t)} style={{
                    flex: 1, background: accountTab === t ? "var(--card)" : "transparent", border: "none",
                    borderRadius: 8, padding: "10px", fontFamily: "'Outfit',sans-serif", fontWeight: 700,
                    fontSize: "0.85rem", color: accountTab === t ? "var(--txt)" : "var(--sub)", cursor: "pointer",
                    boxShadow: accountTab === t ? "0 1px 6px rgba(0,0,0,0.08)" : "none", transition: "all 0.15s"
                  }}>{l}</button>
                ))}
              </div>

              {accountTab === "overview" && (
                <div>
                  {/* Store Analytics Preview */}
                  <div style={{
                    background: "var(--card)", borderRadius: 16, padding: "16px",
                    marginBottom: 16, border: "1px solid var(--border)"
                  }}>
                    <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 800, color: "var(--txt)", fontSize: "0.9rem", marginBottom: 12 }}>
                      📊 Store Performance
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                      {[
                        { icon: "👁️", label: "Views", value: (() => {
                          const views = getViews(user?.id);
                          return Object.values(views).reduce((a, b) => a + b, 0);
                        })(), color: "#60a5fa" },
                        { icon: "🛍️", label: "Listings", value: listings.filter(l => l.seller_id === user?.id).length, color: "#22C55E" },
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

                  {/* Quick Actions */}
                  <div style={{
                    background: "var(--card)", borderRadius: 16, padding: "16px",
                    marginBottom: 16, border: "1px solid var(--border)"
                  }}>
                    <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 800, color: "var(--txt)", fontSize: "0.9rem", marginBottom: 12 }}>
                      ⚡ Quick Actions
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                      <button onClick={handleShareMyStore} style={{
                        background: "#60a5fa15", border: "1px solid #60a5fa30", borderRadius: 12,
                        padding: "14px", cursor: "pointer", display: "flex", flexDirection: "column",
                        alignItems: "center", gap: 6, transition: "all 0.2s"
                      }}>
                        <span style={{ fontSize: "1.4rem" }}>🔗</span>
                        <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--txt)" }}>Share Store</span>
                      </button>
                      <button onClick={() => setAccountTab("seller")} style={{
                        background: "#22C55E15", border: "1px solid #22C55E30", borderRadius: 12,
                        padding: "14px", cursor: "pointer", display: "flex", flexDirection: "column",
                        alignItems: "center", gap: 6, transition: "all 0.2s"
                      }}>
                        <span style={{ fontSize: "1.4rem" }}>➕</span>
                        <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--txt)" }}>Post Item</span>
                      </button>
                    </div>
                  </div>

                  {/* Share Store Banner */}
                  <div onClick={handleShareMyStore} style={{
                    background: "linear-gradient(135deg,#1A1A2E,#0F3460)", borderRadius: 16,
                    padding: "18px 16px", marginBottom: 16, display: "flex", alignItems: "center",
                    gap: 14, cursor: "pointer", border: "1px solid rgba(99,102,241,0.3)"
                  }}>
                    <div style={{
                      width: 48, height: 48, borderRadius: "50%", background: "rgba(99,102,241,0.25)",
                      display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.5rem", flexShrink: 0
                    }}>🔗</div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 800, color: "#fff", fontSize: "0.95rem" }}>Share Your Store</div>
                      <div style={{ fontSize: "0.75rem", color: "rgba(255,255,255,0.6)", marginTop: 3 }}>Send your store link to customers</div>
                    </div>
                    <span style={{ color: "rgba(255,255,255,0.5)", fontSize: "1.2rem" }}>→</span>
                  </div>

                  {[
                    ["❤️", "Wishlist", `${wishlist.length} saved`],
                  ].map(([e, l, s], i) => (
                    <div key={l} onClick={() => {
                      if (l === "Wishlist") setNavTab("wishlist");
                    }} style={{
                      background: "var(--card)", borderRadius: 14, padding: "16px", marginBottom: 10,
                      display: "flex", alignItems: "center", gap: 14, cursor: "pointer",
                      border: "1px solid var(--border)", animation: `fadeUp 0.3s ${i * 0.06}s both`
                    }}>
                      <span style={{ fontSize: "1.4rem", width: 40, textAlign: "center" }}>{e}</span>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 700, fontSize: "0.95rem", color: "var(--txt)" }}>{l}</div>
                        <div style={{ fontSize: "0.78rem", color: "var(--sub)", marginTop: 2 }}>{s}</div>
                      </div>
                      <span style={{ color: "var(--sub)" }}>›</span>
                    </div>
                  ))}
                  <button onClick={async () => { await api.auth.logout(); setUser(null); showToast("Signed out", "info"); }}
                    style={{
                      width: "100%", background: "#2d3f5f", color: "#fff", border: "none",
                      borderRadius: 14, padding: 14, fontFamily: "'Outfit',sans-serif", fontWeight: 800,
                      cursor: "pointer", marginTop: 8
                    }}>Sign Out</button>
                </div>
              )}

              {accountTab === "seller" && (
                <SellerDashboard user={user} toast={showToast}
                  onEdit={item => { setEditItem(item); setShowPost(true); }}
                  onDelete={handleDeleteFromMain}
                  onShareStore={handleShareMyStore} />
              )}
            </div>
          ) : (
            <div style={{ textAlign: "center", padding: "60px 20px" }}>
              <div style={{ fontSize: "4rem", marginBottom: 12 }}>👤</div>
              <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 900, fontSize: "1.2rem", color: "var(--txt)", marginBottom: 6 }}>Join ShopmTaani</div>
              <div style={{ fontSize: "0.83rem", color: "var(--sub)", marginBottom: 24, lineHeight: 1.6 }}>
                Post listings, save favourites and connect with students & local sellers.
              </div>
              <button onClick={() => setShowAuth(true)} className="agrad" style={{
                border: "none", borderRadius: 14, padding: "14px 36px", color: "#fff",
                fontFamily: "'Outfit',sans-serif", fontWeight: 800, fontSize: "0.95rem", cursor: "pointer"
              }}>Sign In / Register</button>
            </div>
          )}
        </div>
      )}

      {/* BOTTOM NAV */}
      {!storePage && (
        <div style={{
          position: "fixed", bottom: 0, left: "50%", transform: "translateX(-50%)",
          width: "100%", maxWidth: 480, overflowX: "hidden", background: "var(--card)", borderTop: "1px solid var(--border)",
          display: "flex", zIndex: 300, boxShadow: "0 -4px 24px rgba(0,0,0,0.08)"
        }}>
          {[
            { id: "home", emoji: "🏠", label: "Home" },
            { id: "stores", emoji: "🏪", label: "Stores" },
            { id: "sell", emoji: "➕", label: "Sell", special: true },
            { id: "wishlist", emoji: "🤍", label: "Wishlist", badge: wishlist.length },
            { id: "account", emoji: "👤", label: "Account" },
          ].map(t => (
            <button key={t.id}
              onClick={() => t.id === "sell" ? setShowPost(true) : setNavTab(t.id)}
              style={{
                flex: 1, background: "none", border: "none",
                padding: t.special ? "0" : "8px 0 10px",
                cursor: "pointer", display: "flex", flexDirection: "column",
                alignItems: "center", gap: 3, position: "relative"
              }}>
              {t.special ? (
                <div style={{
                  width: 50, height: 50, background: "linear-gradient(135deg,#60a5fa,#3b82f6)",
                  borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: "1.4rem", boxShadow: "0 5px 18px rgba(96,165,250,0.45)",
                  marginTop: -20, border: "3px solid var(--card)"
                }}>➕</div>
              ) : (
                <span style={{
                  fontSize: "1.2rem", position: "relative",
                  filter: navTab === t.id ? "none" : "grayscale(1) opacity(0.45)", transition: "filter 0.18s"
                }}>
                  {t.emoji}
                  {t.badge > 0 && <span style={{
                    position: "absolute", top: -3, right: -3, background: "#EF4444",
                    color: "#fff", borderRadius: 99, fontSize: "0.55rem", fontWeight: 800,
                    padding: "1px 4px", minWidth: 14, textAlign: "center"
                  }}>{t.badge}</span>}
                </span>
              )}
              <span style={{
                fontSize: "0.62rem", fontWeight: 700, transition: "color 0.18s",
                fontFamily: "'Outfit',sans-serif",
                color: navTab === t.id && !t.special ? "#60a5fa" : "var(--sub)"
              }}>{t.label}</span>
            </button>
          ))}
        </div>
      )}

      {/* MODALS */}
      {selected && (
        <ListingDetail item={selected} onClose={() => setSelected(null)}
          onWish={toggleWish}
          wished={!!wishlist.find(w => w.id === selected.id)}
          onViewStore={viewStore} />
      )}
      {showAuth && <AuthSheet onClose={() => setShowAuth(false)} onAuth={u => { setUser(u); setShowAuth(false); }} toast={showToast} />}
      {showPost && (
        <PostSheet onClose={() => { setShowPost(false); setEditItem(null); }}
          onPost={handlePost} user={user} toast={showToast} editItem={editItem} />
      )}
      {editProfile && (
        <div style={{
          position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 1000,
          display: "flex", alignItems: "flex-end", justifyContent: "center"
        }}>
          <div style={{
            background: "var(--card)", width: "100%", maxWidth: 480,
            borderRadius: 20, padding: "24px 20px", maxHeight: "90vh", overflowY: "auto",
            animation: "slideUp 0.3s ease"
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 900, fontSize: "1.2rem", color: "var(--txt)" }}>
                Edit Profile
              </div>
              <button onClick={() => setEditProfile(false)} style={{ background: "none", border: "none", fontSize: "1.5rem", cursor: "pointer" }}>✕</button>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div>
                <label style={{ display: "block", fontWeight: 700, fontSize: "0.85rem", color: "var(--txt)", marginBottom: 6 }}>Name</label>
                <input
                  value={profileForm.name}
                  onChange={e => setProfileForm(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Your name"
                  style={{
                    width: "100%", background: "var(--bg)", border: "1px solid var(--border)",
                    borderRadius: 12, padding: "12px 14px", fontSize: "0.9rem",
                    fontFamily: "'Plus Jakarta Sans',sans-serif", color: "var(--txt)", outline: "none"
                  }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontWeight: 700, fontSize: "0.85rem", color: "var(--txt)", marginBottom: 6 }}>Email</label>
                <input
                  value={profileForm.email}
                  disabled
                  style={{
                    width: "100%", background: "var(--bg)", border: "1px solid var(--border)",
                    borderRadius: 12, padding: "12px 14px", fontSize: "0.9rem",
                    fontFamily: "'Plus Jakarta Sans',sans-serif", color: "var(--sub)", outline: "none",
                    opacity: 0.6
                  }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontWeight: 700, fontSize: "0.85rem", color: "var(--txt)", marginBottom: 6 }}>Phone</label>
                <input
                  value={profileForm.phone}
                  onChange={e => setProfileForm(prev => ({ ...prev, phone: e.target.value }))}
                  placeholder="Your phone number"
                  style={{
                    width: "100%", background: "var(--bg)", border: "1px solid var(--border)",
                    borderRadius: 12, padding: "12px 14px", fontSize: "0.9rem",
                    fontFamily: "'Plus Jakarta Sans',sans-serif", color: "var(--txt)", outline: "none"
                  }}
                />
              </div>

              <button
                onClick={handleSaveProfile}
                style={{
                  background: "linear-gradient(135deg,#60a5fa,#3b82f6)", color: "#fff", border: "none",
                  borderRadius: 14, padding: "14px", fontFamily: "'Outfit',sans-serif", fontWeight: 800,
                  fontSize: "0.95rem", cursor: "pointer", marginTop: 8
                }}
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <Toast msg={toast.msg} type={toast.type} />}
      {showInstall && <InstallPrompt onInstall={handleInstall} onDismiss={() => setShowInstall(false)} hasNativeInstall={!!installPrompt} />}
    </div>
  );
}
