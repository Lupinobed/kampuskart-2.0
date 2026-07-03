import { useState, useEffect, useRef, useCallback } from "react";
import { createClient } from "@supabase/supabase-js";
import KKLogo from "./KKLogo.jsx";

/* === SUPABASE CLIENT === */
const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    }
  }
);
window._sb = supabase;

/* === API SERVICE === */
const api = {
  auth: {
    async login({ email, password }) {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw new Error(error.message);
      
      let profile = null;
      try {
        profile = await Promise.race([
          api.auth.getProfile(data.user.id),
          new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), 3000))
        ]);
      } catch (error) {
        console.warn("Login profile fetch timeout or error:", error.message);
        profile = null;
      }

      return { 
        id: data.user.id, 
        name: profile?.name || data.user.email.split("@")[0], 
        email: data.user.email, 
        phone: profile?.phone 
      };
    },
    async register({ name, email, password, phone }) {
      const { data, error } = await supabase.auth.signUp({
        email, password,
        options: { data: { name, phone } }
      });
      if (error) throw new Error(error.message);
      
      await new Promise(r => setTimeout(r, 1000));
      return { id: data.user.id, name, email: data.user.email, phone };
    },
    async logout() {
      await supabase.auth.signOut();
    },
    async getProfile(userId) {
      try {
        const { data, error } = await supabase.from("profiles").select("*").eq("id", userId).single();
        if (error) throw error;
        return data;
      } catch (error) {
        console.warn("Profile fetch error:", error.message);
        return null;
      }
    },
    async getSession() {
      const { data } = await supabase.auth.getSession();
      if (!data.session) return null;
      const user = data.session.user;
      let profile = null;
      try {
        profile = await Promise.race([
          api.auth.getProfile(user.id),
          new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), 3000))
        ]);
      } catch {
        profile = null;
      }
      return { id: user.id, name: profile?.name || user.email, email: user.email, phone: profile?.phone };
    },
  },
  listings: {
    async getAll({ category, search } = {}) {
      let query = supabase
        .from("listings")
        .select("*")
        .order("created_at", { ascending: false });
      if (category && category !== "all") query = query.eq("category", category);
      if (search) query = query.ilike("title", `%${search}%`);
      const { data, error } = await query;
      if (error) throw new Error(error.message);
      return data || [];
    },
    async create({ title, description, price, category, location, image_url }) {
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      if (!session || !session.user) throw new Error("Not logged in");
      const profile = await api.auth.getProfile(session.user.id);
      const insertData = {
        title, description, price, category, location, image_url,
        seller_id: session.user.id,
        seller_name: profile?.name || session.user.email.split("@")[0],
        seller_phone: profile?.phone || null,
      };
      const { data, error } = await supabase
        .from("listings")
        .insert(insertData)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return data;
    },
    async update(id, body) {
      const { data, error } = await supabase.from("listings").update(body).eq("id", id).select().single();
      if (error) throw new Error(error.message);
      return data;
    },
    async delete(id) {
      const { error } = await supabase.from("listings").delete().eq("id", id);
      if (error) throw new Error(error.message);
    },
    async getUserListings(userId) {
      const { data, error } = await supabase.from("listings").select("*").eq("seller_id", userId).order("created_at", { ascending: false });
      if (error) throw new Error(error.message);
      return data || [];
    }
  },
  upload: {
    async image(file) {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("Not authenticated");
      const ext = file.name.split(".").pop();
      const filename = `${session.user.id}/${Date.now()}.${ext}`;
      const { error } = await supabase.storage.from("listings").upload(filename, file, { upsert: true });
      if (error) throw new Error(error.message);
      const { data } = supabase.storage.from("listings").getPublicUrl(filename);
      return data.publicUrl;
    }
  }
};

// Lib
import { CATS, CC, BANNERS, fmt, getEmoji, getStoreIdFromURL, getShareableStoreLink, shuffleArray, sanitize } from "./lib/helpers.js";

// UI Components
import { QRModal } from "./components/ui/QRModal.jsx";
import { Toast } from "./components/ui/Toast.jsx";
import { SkeletonCard } from "./components/ui/SkeletonCard.jsx";
import { InstallBanner } from "./components/ui/InstallBanner.jsx";
import { InstallPrompt } from "./components/ui/InstallPrompt.jsx";

// Home Components
import { Splash } from "./components/home/Splash.jsx";
import { BannerCarousel } from "./components/home/BannerCarousel.jsx";
import { ProductCard } from "./components/home/ProductCard.jsx";

// Listing Components
import { ListingDetail } from "./components/listing/ListingDetail.jsx";
import { PostSheet } from "./components/listing/PostSheet.jsx";

// Store Components
import { SellerDashboard } from "./components/store/SellerDashboard.jsx";
import { StorePage } from "./components/store/StorePage.jsx";
import { MyShops } from "./components/store/MyShops.jsx";

// Auth & Cart
import { AuthSheet } from "./components/auth/AuthSheet.jsx";
import { CartSheet } from "./components/cart/CartSheet.jsx";

const STYLES = `
@import url('https://fonts.googleapis.com/css2?family=Outfit:wght@400;600;700;800;900&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap');
*{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent;}
:root{--org:#F97316;--card:#fff;--bg:#F2F2F2;--txt:#1A1A1A;--sub:#888;--border:#EBEBEB;}
[data-dark="true"]{--bg:#0F0F0F;--card:#1C1C1E;--txt:#F5F5F5;--sub:#999;--border:#2C2C2E;}
html,body{width:100%;max-width:100vw;overflow-x:hidden;background:var(--bg);transition:background 0.3s;font-family:'Plus Jakarta Sans',sans-serif;}
#root{width:100%;max-width:100vw;overflow-x:hidden;}
::-webkit-scrollbar{display:none;}
@keyframes fadeUp{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}
@keyframes slideUp{from{transform:translateY(100%)}to{transform:translateY(0)}}
@keyframes shimmer{0%{background-position:-400px 0}100%{background-position:400px 0}}
@keyframes pulse{0%,100%{opacity:1}50%{opacity:0.4}}
@keyframes toastIn{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
@keyframes splashOut{to{opacity:0;transform:scale(1.06)}}
@keyframes logoIn{0%{opacity:0;transform:scale(0.5)}100%{opacity:1;transform:scale(1)}}
@keyframes cartBump{0%{transform:scale(1)}40%{transform:scale(1.45)}100%{transform:scale(1)}}
@keyframes gradShift{0%,100%{background-position:0%}50%{background-position:100%}}
@keyframes installSlide{from{transform:translateY(100%);opacity:0}to{transform:none;opacity:1}}
@keyframes fadeDown{from{transform:translateY(-100%);opacity:0}to{transform:translateY(0);opacity:1}}
.fu{animation:fadeUp 0.36s cubic-bezier(0.22,1,0.36,1) both;}
.shimmer{background:linear-gradient(90deg,#f0f0f0 25%,#e8e8e8 50%,#f0f0f0 75%);background-size:400px 100%;animation:shimmer 1.4s infinite;}
[data-dark="true"] .shimmer{background:linear-gradient(90deg,#2c2c2e 25%,#3a3a3c 50%,#2c2c2e 75%);background-size:400px 100%;}
.card{transition:transform 0.2s,box-shadow 0.2s;}
.card:active{transform:scale(0.96);}
.agrad{background:linear-gradient(270deg,#F97316,#FB923C,#FBBF24,#F97316);background-size:300%;animation:gradShift 4s infinite;}
.img-upload-zone{border:2.5px dashed var(--border);border-radius:14px;padding:22px;text-align:center;cursor:pointer;transition:border-color 0.2s,background 0.2s;}
.img-upload-zone:hover{border-color:#F97316;background:#FFF7ED;}
.img-upload-zone.has-img{border-style:solid;border-color:#22C55E;background:#F0FFF4;}
`;

/* === SPLASH === */


export default function ShopmTaani() {
  const [splash, setSplash] = useState(true);
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [cat, setCat] = useState("all");
  const [search, setSearch] = useState("");
  const [navTab, setNavTab] = useState("home");
  const [selected, setSelected] = useState(null);
  const [cart, setCart] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [showCart, setShowCart] = useState(false);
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
      console.log(instructions);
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

  const toggleWish = item => {
    const has = wishlist.find(i => i.id === item.id);
    setWishlist(w => has ? w.filter(i => i.id !== item.id) : [...w, item]);
    showToast(has ? "Removed from wishlist" : "Saved ❤️", "success");
  };
  const addCart = item => { setCart(c => [...c, item]); showToast("Added to cart!", "cart"); };
  const removeCart = idx => setCart(c => c.filter((_, i) => i !== idx));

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

  if (splash) return <><style>{STYLES}</style><Splash done={() => setSplash(false)} /></>;

  return (
    <div ref={rootRef} data-dark={dark} style={{
      fontFamily: "'Plus Jakarta Sans',sans-serif", background: "var(--bg)",
      minHeight: "100vh", width: "100%", maxWidth: 480, margin: "0 auto", position: "relative", paddingBottom: 76, overflowX: "hidden"
    }}>
      <style>{STYLES}</style>

      {/* INSTALL BANNER */}
      {showBanner && !showInstall && (
        <InstallBanner
          onInstall={handleBannerInstall}
          onDismiss={() => setShowBanner(false)}
        />
      )}

      {/* TOP BAR */}
      <div style={{ background: "#F97316", padding: "10px 14px 11px", position: "sticky", top: 0, zIndex: 200 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
          <div style={{
            fontFamily: "'Outfit',sans-serif", fontWeight: 900, fontSize: "1.3rem",
            color: "#fff", letterSpacing: "-0.03em", display: "flex", alignItems: "center", gap: 8
          }}>
            <KKLogo size={32} showBadge={false} onClick={closeStore} />
            <span style={{ fontSize: "1.1rem" }}>ShopmTaani</span>
            {!storePage && (
              <span style={{
                background: "#EF4444", color: "#fff", fontSize: "0.58rem", fontWeight: 800,
                padding: "2px 7px", borderRadius: 99, display: "inline-flex", alignItems: "center", gap: 3
              }}>
                <span style={{ width: 5, height: 5, background: "#fff", borderRadius: "50%", animation: "pulse 1s infinite", display: "inline-block" }} />
                LIVE
              </span>
            )}
            {storePage && (
              <span style={{ fontSize: "0.6rem", color: "rgba(255,255,255,0.7)", fontWeight: 600 }}>
                / 🏪 {storePage.name}
              </span>
            )}
          </div>
          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <button onClick={() => setDark(d => !d)} style={{
              background: "rgba(255,255,255,0.2)", border: "none", borderRadius: "50%",
              width: 32, height: 32, cursor: "pointer", fontSize: "0.9rem",
              display: "flex", alignItems: "center", justifyContent: "center"
            }}>{dark ? "☀️" : "🌙"}</button>
            <button onClick={() => setShowCart(true)} style={{ background: "none", border: "none", cursor: "pointer", position: "relative", color: "#fff", fontSize: "1.35rem" }}>
              🛍️
              {cart.length > 0 && <span style={{
                position: "absolute", top: -5, right: -5, background: "#1A1A2E",
                color: "#fff", borderRadius: 99, fontSize: "0.6rem", fontWeight: 800,
                padding: "1px 5px", minWidth: 16, textAlign: "center", animation: "cartBump 0.4s ease"
              }}>{cart.length}</span>}
            </button>
            <button onClick={() => user ? setNavTab("account") : setShowAuth(true)} style={{
              background: "rgba(255,255,255,0.2)", border: "none", borderRadius: 99,
              padding: "6px 13px", color: "#fff", fontWeight: 700, fontSize: "0.78rem",
              cursor: "pointer", fontFamily: "'Outfit',sans-serif"
            }}>
              {user ? user.name.split(" ")[0] : "Sign In"}
            </button>
          </div>
        </div>
        {!storePage && (
          <div style={{ position: "relative" }}>
            <span style={{ position: "absolute", left: 13, top: "50%", transform: "translateY(-50%)" }}>🔍</span>
            <input value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search clothes, phones, food..."
              style={{
                width: "100%", background: "#fff", border: "2px solid transparent", borderRadius: 12,
                padding: "10px 14px 10px 38px", fontSize: "0.88rem",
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
          <BannerCarousel />
          <div style={{ background: "var(--card)", marginTop: 8, paddingTop: 10, borderBottom: "1px solid var(--border)" }}>
            <div style={{ display: "flex", gap: 8, overflowX: "auto", padding: "0 12px 10px" }}>
              {/* Near Me button */}
              <button onClick={handleNearMe} style={{
                background: nearMe ? "#1D9E75" : "var(--bg)", border: "none", borderRadius: 99,
                padding: "7px 14px", display: "flex", alignItems: "center", gap: 5,
                fontFamily: "'Outfit',sans-serif", fontWeight: 700, fontSize: "0.77rem",
                color: nearMe ? "#fff" : "var(--sub)", cursor: "pointer", whiteSpace: "nowrap", flexShrink: 0,
                boxShadow: nearMe ? "0 3px 12px #1D9E7555" : "none", transition: "all 0.18s"
              }}>
                <span style={{ fontSize: "0.88rem" }}>{locationLoading ? "⏳" : "📍"}</span>
                {locationLoading ? "Getting location..." : nearMe ? "Near Me ✓" : "Near Me"}
              </button>
              {CATS.map(c => (
                <button key={c.id} onClick={() => setCat(c.id)} style={{
                  background: cat === c.id ? c.color : "var(--bg)", border: "none", borderRadius: 99,
                  padding: "7px 14px", display: "flex", alignItems: "center", gap: 5,
                  fontFamily: "'Outfit',sans-serif", fontWeight: 700, fontSize: "0.77rem",
                  color: cat === c.id ? "#fff" : "var(--sub)", cursor: "pointer", whiteSpace: "nowrap", flexShrink: 0,
                  boxShadow: cat === c.id ? `0 3px 12px ${c.color}55` : "none", transition: "all 0.18s"
                }}>
                  <span style={{ fontSize: "0.88rem" }}>{c.emoji}</span>{c.label}
                </button>
              ))}
            </div>
          </div>
          <div style={{ padding: "14px 10px 4px" }}>
            {/* My Shops quick access */}
            {(() => {
              try {
                const saved = JSON.parse(localStorage.getItem("sm_visited_stores") || "[]");
                if (saved.length === 0) return null;
                return (
                  <div style={{ marginBottom: 16 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8, padding: "0 2px" }}>
                      <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 900, fontSize: "0.9rem", color: "var(--txt)" }}>🏪 My Shops</div>
                      <button onClick={() => setNavTab("myshops")} style={{ background: "none", border: "none", color: "#F97316", fontSize: "0.72rem", fontWeight: 700, cursor: "pointer" }}>See all →</button>
                    </div>
                    <div style={{ display: "flex", gap: 10, overflowX: "auto", paddingBottom: 4 }}>
                      {saved.slice(0, 6).map(store => (
                        <div key={store.id} onClick={() => viewStore(store.id, store.name)} style={{
                          flexShrink: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 5, cursor: "pointer"
                        }}>
                          <div style={{
                            width: 52, height: 52, borderRadius: "50%",
                            background: "linear-gradient(135deg,#F97316,#FBBF24)",
                            display: "flex", alignItems: "center", justifyContent: "center",
                            color: "#fff", fontWeight: 900, fontFamily: "'Outfit',sans-serif", fontSize: "1.3rem",
                            border: "2.5px solid var(--border)"
                          }}>{(store.name || "S")[0].toUpperCase()}</div>
                          <div style={{ fontSize: "0.62rem", color: "var(--sub)", maxWidth: 54, textAlign: "center", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{store.name?.split(" ")[0]}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              } catch { return null; }
            })()}

            {/* ERROR */}
            {error && !loading && (
              <div style={{ textAlign: "center", padding: "40px 20px", color: "var(--sub)" }}>
                <div style={{ fontSize: "3rem", marginBottom: 10 }}>⚠️</div>
                <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 700, color: "var(--txt)", marginBottom: 8 }}>{error}</div>
                <button onClick={fetchListings} style={{
                  background: "#F97316", color: "#fff", border: "none", borderRadius: 12,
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
                  background: "linear-gradient(135deg,#F97316,#FB923C)", color: "#fff", border: "none",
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
                          onClick={setSelected} onWish={toggleWish}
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
                        <div key={item.id} onClick={() => setSelected(item)} style={{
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
                        <div style={{ width: 28, height: 28, borderRadius: 8, background: "#F9731622", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.9rem" }}>🔥</div>
                        <span style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 900, fontSize: "0.92rem", color: "var(--txt)" }}>Latest Drops</span>
                      </div>
                    </div>
                    {/* Featured big card */}
                    {recent.slice(0, 1).map(item => {
                      const c = CC[item.category] || "#F97316";
                      return (
                        <div key={item.id} onClick={() => setSelected(item)} style={{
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
                            <div key={item.id} onClick={() => setSelected(item)} style={{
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
                  onClick={setSelected} onWish={toggleWish} wished={true} onViewStore={viewStore} />
              ))}
            </div>
          }
        </div>
      )}

      {/* ACCOUNT */}
      {!storePage && navTab === "account" && (
        <div style={{ padding: 14 }} className="fu">
          {user ? (
            <div>
              <div style={{
                background: "linear-gradient(135deg,#F97316,#FBBF24)", borderRadius: 18,
                padding: "22px 18px", marginBottom: 14, display: "flex", alignItems: "center", gap: 14
              }}>
                <div style={{
                  width: 54, height: 54, borderRadius: "50%", background: "rgba(255,255,255,0.25)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  color: "#fff", fontWeight: 900, fontFamily: "'Outfit',sans-serif", fontSize: "1.4rem",
                  border: "3px solid rgba(255,255,255,0.4)"
                }}>{user.name[0]}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 900, color: "#fff", fontSize: "1.05rem" }}>{user.name}</div>
                  <div style={{ color: "rgba(255,255,255,0.75)", fontSize: "0.8rem" }}>{user.email}</div>
                  <div style={{ marginTop: 6, background: "rgba(255,255,255,0.2)", display: "inline-block", borderRadius: 99, padding: "2px 10px", fontSize: "0.7rem", color: "#fff", fontWeight: 700 }}>🏪 ShopmTaani Seller</div>
                </div>
                <button onClick={handleShareMyStore} style={{
                  background: "rgba(255,255,255,0.2)", border: "none", borderRadius: 12,
                  padding: "9px 12px", color: "#fff", cursor: "pointer",
                  fontFamily: "'Outfit',sans-serif", fontWeight: 700, fontSize: "0.72rem",
                  display: "flex", flexDirection: "column", alignItems: "center", gap: 3, flexShrink: 0
                }}>
                  <span style={{ fontSize: "1.2rem" }}>🔗</span>
                  <span>Share Store</span>
                </button>
              </div>

              <div style={{ display: "flex", background: "var(--bg)", borderRadius: 12, padding: 3, marginBottom: 14 }}>
                {[["overview", "👤 Account"], ["seller", "🏪 My Store"]].map(([t, l]) => (
                  <button key={t} onClick={() => setAccountTab(t)} style={{
                    flex: 1, background: accountTab === t ? "var(--card)" : "transparent", border: "none",
                    borderRadius: 9, padding: "9px", fontFamily: "'Outfit',sans-serif", fontWeight: 700,
                    fontSize: "0.82rem", color: accountTab === t ? "var(--txt)" : "var(--sub)", cursor: "pointer",
                    boxShadow: accountTab === t ? "0 1px 6px rgba(0,0,0,0.09)" : "none", transition: "all 0.15s"
                  }}>{l}</button>
                ))}
              </div>

              {/* Share Store Banner */}
              <div onClick={handleShareMyStore} style={{
                background: "linear-gradient(135deg,#1A1A2E,#0F3460)", borderRadius: 14,
                padding: "14px 16px", marginBottom: 16, display: "flex", alignItems: "center",
                gap: 12, cursor: "pointer", border: "1px solid rgba(99,102,241,0.3)"
              }}>
                <div style={{
                  width: 40, height: 40, borderRadius: "50%", background: "rgba(99,102,241,0.25)",
                  display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.3rem", flexShrink: 0
                }}>🔗</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 800, color: "#fff", fontSize: "0.88rem" }}>Share Your Store</div>
                  <div style={{ fontSize: "0.72rem", color: "rgba(255,255,255,0.5)", marginTop: 2 }}>Send your store link to customers</div>
                </div>
                <span style={{ color: "rgba(255,255,255,0.4)", fontSize: "1.1rem" }}>›</span>
              </div>

              {accountTab === "overview" && (
                <div>
                  {[
                    ["❤️", "Wishlist", `${wishlist.length} saved`],
                    ["🛍️", "My Cart", `${cart.length} items`],
                    ["🌙", "Dark Mode", dark ? "ON" : "OFF"],
                    ["📱", "Install App", installPrompt ? "Ready to install" : "Manual install"],
                  ].map(([e, l, s], i) => (
                    <div key={l} onClick={() => {
                      if (l === "Wishlist") setNavTab("wishlist");
                      else if (l === "Dark Mode") setDark(d => !d);
                      else if (l === "Install App") setShowInstall(true);
                    }} style={{
                      background: "var(--card)", borderRadius: 14, padding: "15px 16px", marginBottom: 8,
                      display: "flex", alignItems: "center", gap: 12, cursor: "pointer",
                      border: "1px solid var(--border)", animation: `fadeUp 0.3s ${i * 0.06}s both`
                    }}>
                      <span style={{ fontSize: "1.3rem", width: 36, textAlign: "center" }}>{e}</span>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 700, fontSize: "0.9rem", color: "var(--txt)" }}>{l}</div>
                        <div style={{ fontSize: "0.75rem", color: "var(--sub)", marginTop: 2 }}>{s}</div>
                      </div>
                      <span style={{ color: "var(--sub)" }}>›</span>
                    </div>
                  ))}
                  <button onClick={async () => { await api.auth.logout(); setUser(null); showToast("Signed out", "info"); }}
                    style={{
                      width: "100%", background: "#FFF0ED", color: "#F97316", border: "none",
                      borderRadius: 14, padding: 13, fontFamily: "'Outfit',sans-serif", fontWeight: 800,
                      cursor: "pointer", marginTop: 6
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
            { id: "search", emoji: "🔍", label: "Search" },
            { id: "sell", emoji: "➕", label: "Sell", special: true },
            { id: "wishlist", emoji: "🤍", label: "Wishlist", badge: wishlist.length },
            { id: "account", emoji: "👤", label: "Account" },
          ].map(t => (
            <button key={t.id}
              onClick={() => t.id === "sell" ? setShowPost(true) : t.id === "search" ? setNavTab("home") : setNavTab(t.id === "wishlist" && user ? "myshops" : t.id)}
              style={{
                flex: 1, background: "none", border: "none",
                padding: t.special ? "0" : "8px 0 10px",
                cursor: "pointer", display: "flex", flexDirection: "column",
                alignItems: "center", gap: 3, position: "relative"
              }}>
              {t.special ? (
                <div style={{
                  width: 50, height: 50, background: "linear-gradient(135deg,#F97316,#FB923C)",
                  borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: "1.4rem", boxShadow: "0 5px 18px rgba(249,115,22,0.45)",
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
                color: navTab === t.id && !t.special ? "#F97316" : "var(--sub)"
              }}>{t.label}</span>
            </button>
          ))}
        </div>
      )}

      {/* MODALS */}
      {selected && (
        <ListingDetail item={selected} onClose={() => setSelected(null)}
          onCart={addCart} onWish={toggleWish}
          wished={!!wishlist.find(w => w.id === selected.id)}
          onViewStore={viewStore} />
      )}
      {showCart && <CartSheet items={cart} onClose={() => setShowCart(false)} onRemove={removeCart} />}
      {showAuth && <AuthSheet onClose={() => setShowAuth(false)} onAuth={u => { setUser(u); setShowAuth(false); }} toast={showToast} />}
      {showPost && (
        <PostSheet onClose={() => { setShowPost(false); setEditItem(null); }}
          onPost={handlePost} user={user} toast={showToast} editItem={editItem} />
      )}
      {toast && <Toast msg={toast.msg} type={toast.type} />}
      {showInstall && <InstallPrompt onInstall={handleInstall} onDismiss={() => setShowInstall(false)} hasNativeInstall={!!installPrompt} />}
    </div>
  );
}
