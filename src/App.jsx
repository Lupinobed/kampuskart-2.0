import React, { useState, useEffect, useRef, useCallback } from "react";
import { createClient } from "@supabase/supabase-js";
import KKLogo from "./KKLogo.jsx";

// ================================================================
// § 1  SUPABASE CLIENT & API LAYER
//      All database calls live here — auth, listings, uploads
// ================================================================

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
  
  // Don't let getProfile hang the login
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
  
  // Wait a moment for the trigger to create the profile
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
        // If profile doesn't exist or there's an error, return null
        console.warn("Profile fetch error:", error.message);
        return null;
      }
    },
    async getSession() {
      const { data } = await supabase.auth.getSession();
      if (!data.session) return null;
      const user = data.session.user;
      // Don't let getProfile hang the session restoration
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
    title,
    description,
    price,
    category,
    location,
    image_url,
    seller_id: session.user.id,
    seller_name: profile?.name || session.user.email.split("@")[0],
    seller_phone: profile?.phone || null,
  };


  const { data, error } = await supabase
    .from("listings")
    .insert(insertData)
    .select()
    .single();

  if (error) {
    console.error("Insert error:", error); // debug
    throw new Error(error.message);
  }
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


// ================================================================
// § 2  CONSTANTS & HELPERS
//      Categories, colors, banners, utility functions
// ================================================================
const CATS = [
  { id: "all", label: "All", emoji: "🛒", color: "#F97316" },
  { id: "fashion", label: "Fashion", emoji: "👗", color: "#EC4899" },
  { id: "phones", label: "Phones", emoji: "📱", color: "#6366F1" },
  { id: "laptops", label: "Laptops", emoji: "💻", color: "#0EA5E9" },
  { id: "food", label: "Food", emoji: "🍲", color: "#22C55E" },
  { id: "household", label: "Household", emoji: "🏠", color: "#EAB308" },
  { id: "books", label: "Books", emoji: "📚", color: "#8B5CF6" },
  { id: "services", label: "Services", emoji: "⚙️", color: "#14B8A6" },
  { id: "snacks", label: "Snacks", emoji: "🍿", color: "#F43F5E" },
];

const CC = { fashion: "#EC4899", phones: "#6366F1", laptops: "#0EA5E9", food: "#22C55E", household: "#EAB308", books: "#8B5CF6", services: "#14B8A6", snacks: "#F43F5E", all: "#F97316" };

const BANNERS = [
  { bg: "linear-gradient(135deg,#1A1A2E,#0F3460)", title: "Welcome to ShopmTaani ⚡", sub: "Buy & sell anything around campus", emoji: "🔥", accent: "#F97316" },
  { bg: "linear-gradient(135deg,#064E3B,#065F46)", title: "Campus Food 🍲", sub: "Fresh meals delivered daily", emoji: "🍽️", accent: "#34D399" },
  { bg: "linear-gradient(135deg,#1E1B4B,#312E81)", title: "Tech Deals 📱", sub: "Phones & laptops at student prices", emoji: "💻", accent: "#A5B4FC" },
];

const fmt = n => `KSh ${Number(n).toLocaleString()}`;

/* === QR CODE MODAL === */
/** @component QRModal — generates a scannable QR code for a seller store URL
 * @param {string} url — the store link to encode
 * @param {string} title — seller name shown above QR
 */
function QRModal({ url, title, onClose }) {
  const canvasRef = useRef();
  const [ready, setReady] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const existing = document.getElementById("qrcode-script");
    const generate = () => {
      if (canvasRef.current) {
        canvasRef.current.innerHTML = "";
        const size = Math.min(window.innerWidth - 100, 200);
        new window.QRCode(canvasRef.current, {
          text: url, width: size, height: size,
          colorDark: "#1A1A2E", colorLight: "#ffffff",
          correctLevel: window.QRCode?.CorrectLevel?.H,
        });
        setReady(true);
      }
    };
    if (window.QRCode) { generate(); return; }
    if (existing) { existing.onload = generate; return; }
    const script = document.createElement("script");
    script.id = "qrcode-script";
    script.src = "https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js";
    script.onload = generate;
    document.head.appendChild(script);
  }, [url]);

  const handleDownload = () => {
    const canvas = canvasRef.current?.querySelector("canvas");
    if (!canvas) return;
    const link = document.createElement("a");
    link.download = `${(title || "store").replace(/\s+/g, "_")}_QR.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  const handleCopy = () => {
    navigator.clipboard?.writeText(url).then(() => {
      setCopied(true); setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <>
      <div onClick={onClose} style={{ position:"fixed",inset:0,background:"rgba(0,0,0,0.6)",zIndex:9998,backdropFilter:"blur(4px)" }} />
      <div style={{
        position:"fixed",
        top:"50%",left:"50%",transform:"translate(-50%,-50%)",
        zIndex:9999,
        width:"calc(100% - 32px)",maxWidth:340,
        maxHeight:"calc(100vh - 40px)",
        overflowY:"auto",
        background:"var(--card)",borderRadius:22,padding:"18px 16px 16px",
        boxShadow:"0 20px 60px rgba(0,0,0,0.35)",
        animation:"installSlide 0.3s cubic-bezier(0.22,1,0.36,1) both"
      }}>
        <button onClick={onClose} style={{
          position:"absolute",top:12,right:12,background:"var(--bg)",
          border:"none",borderRadius:"50%",width:28,height:28,
          display:"flex",alignItems:"center",justifyContent:"center",
          cursor:"pointer",color:"var(--sub)",fontSize:"0.85rem",zIndex:1
        }}>✕</button>
        <div style={{ textAlign:"center",marginBottom:10 }}>
          <div style={{ fontSize:"1.3rem",marginBottom:3 }}>📲</div>
          <div style={{ fontFamily:"'Outfit',sans-serif",fontWeight:900,fontSize:"0.95rem",color:"var(--txt)",paddingRight:30 }}>
            {(title && !title.includes("@")) ? title : title?.split("@")[0]}'s Store
          </div>
          <div style={{ fontSize:"0.7rem",color:"var(--sub)",marginTop:2 }}>Scan to view this store on ShopmTaani</div>
        </div>
        <div style={{
          display:"flex",justifyContent:"center",alignItems:"center",
          background:"#fff",borderRadius:14,padding:12,marginBottom:10,
          border:"2px solid var(--border)"
        }}>
          {!ready && <div style={{ color:"#888",fontSize:"0.8rem",padding:"60px 0" }}>Generating QR...</div>}
          <div ref={canvasRef} style={{ display:ready?"block":"none",maxWidth:"100%" }} />
        </div>
        <div style={{ fontSize:"0.62rem",color:"var(--sub)",textAlign:"center",marginBottom:10,wordBreak:"break-all",padding:"0 4px" }}>
          🔗 {url.length > 48 ? url.slice(0,48)+"…" : url}
        </div>
        <div style={{ display:"flex",gap:8 }}>
          <button onClick={handleCopy} style={{
            flex:1,background:copied?"#F0FFF4":"var(--bg)",border:"1px solid var(--border)",borderRadius:12,
            padding:"10px 6px",cursor:"pointer",fontFamily:"'Outfit',sans-serif",
            fontWeight:700,fontSize:"0.78rem",color:copied?"#22C55E":"var(--txt)",transition:"all 0.2s"
          }}>{copied?"✅ Copied!":"📋 Copy Link"}</button>
          <button onClick={handleDownload} style={{
            flex:1,background:"linear-gradient(135deg,#1A1A2E,#0F3460)",border:"none",borderRadius:12,
            padding:"10px 6px",cursor:"pointer",fontFamily:"'Outfit',sans-serif",
            fontWeight:700,fontSize:"0.78rem",color:"#fff"
          }}>⬇️ Save QR</button>
        </div>
      </div>
    </>
  );
}


function getEmoji(item) {
  const t = (item.title || "").toLowerCase();
  if (t.includes("phone") || t.includes("iphone") || t.includes("samsung") || t.includes("tecno") || t.includes("infinix")) return "📱";
  if (t.includes("laptop") || t.includes("hp") || t.includes("dell") || t.includes("mac") || t.includes("lenovo")) return "💻";
  if (t.includes("dress") || t.includes("jeans") || t.includes("shirt") || t.includes("shoe") || t.includes("sneaker")) return "👗";
  if (t.includes("chapati") || t.includes("pilau") || t.includes("beans") || t.includes("rice") || t.includes("ugali")) return "🍲";
  if (t.includes("mandazi") || t.includes("chai") || t.includes("chips") || t.includes("snack")) return "🍿";
  if (t.includes("book") || t.includes("notes") || t.includes("calculator") || t.includes("textbook")) return "📚";
  if (t.includes("carpet") || t.includes("chair") || t.includes("fridge") || t.includes("furniture")) return "🏠";
  if (t.includes("design") || t.includes("tutoring") || t.includes("cv") || t.includes("service")) return "⚙️";
  return { fashion: "👗", phones: "📱", laptops: "💻", food: "🍲", household: "🏠", books: "📚", services: "⚙️", snacks: "🍿" }[item.category] || "📦";
}

/* === URL-BASED STORE ROUTING === */
function getStoreIdFromURL() {
  const params = new URLSearchParams(window.location.search);
  return params.get("store");
}
function setStoreURL(userId) {
  const url = new URL(window.location.href);
  if (userId) url.searchParams.set("store", userId);
  else url.searchParams.delete("store");
  window.history.pushState({}, "", url.toString());
}
function getShareableStoreLink(userId) {
  const url = new URL(window.location.href);
  url.searchParams.set("store", userId);
  return url.toString();
}

/* === STYLES === */

// ================================================================
// § 3  GLOBAL STYLES
//      Injected via <style> tag — CSS variables, animations
// ================================================================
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

// ================================================================
// § 4  UI COMPONENTS
//      Splash, SkeletonCard, Toast, InstallBanner, InstallPrompt
//      QRModal — small reusable pieces used across the app
// ================================================================
function Splash({ done }) {
  const [out, setOut] = useState(false);
  useEffect(() => { const t = setTimeout(() => setOut(true), 1800); return () => clearTimeout(t); }, []);
  useEffect(() => { if (out) setTimeout(done, 350); }, [out, done]);
  return (
    <div style={{
      position: "fixed", inset: 0, zIndex: 9999,
      background: "linear-gradient(135deg,#0F0F0F,#1a1a2e)",
      display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
      animation: out ? "splashOut 0.35s ease forwards" : "none"
    }}>
      <style>{STYLES}</style>
      <div style={{ animation: "logoIn 0.7s cubic-bezier(0.22,1,0.36,1) both", textAlign: "center" }}>
        <div style={{ marginBottom: 12, display: "flex", justifyContent: "center" }}>
          <KKLogo size={120} showBadge={false} />
        </div>
        <div style={{
          fontFamily: "'Outfit',sans-serif", fontWeight: 900, fontSize: "2.8rem",
          letterSpacing: "-0.04em", background: "linear-gradient(135deg,#F97316,#FBBF24)",
          WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent"
        }}>ShopmTaani</div>
        <div style={{ color: "rgba(255,255,255,0.45)", fontSize: "0.88rem", marginTop: 8 }}>
          🎓 Your Campus & Mtaa Marketplace
        </div>
      </div>
      <div style={{ position: "absolute", bottom: 56, display: "flex", gap: 6 }}>
        {[0, 1, 2].map(i => (
          <div key={i} style={{
            width: 6, height: 6, borderRadius: "50%",
            background: i === 1 ? "#F97316" : "rgba(255,255,255,0.25)",
            animation: `pulse 1.2s ${i * 0.2}s infinite`
          }} />
        ))}
      </div>
    </div>
  );
}

/* === SKELETON === */
/** @component SkeletonCard — animated loading placeholder for product cards */
function SkeletonCard() {
  return (
    <div style={{ background: "var(--card)", borderRadius: 14, overflow: "hidden", border: "1px solid var(--border)" }}>
      <div className="shimmer" style={{ height: 130 }} />
      <div style={{ padding: 10 }}>
        <div className="shimmer" style={{ height: 11, borderRadius: 6, marginBottom: 7, width: "75%" }} />
        <div className="shimmer" style={{ height: 11, borderRadius: 6, marginBottom: 7, width: "50%" }} />
        <div className="shimmer" style={{ height: 15, borderRadius: 6, width: "40%" }} />
      </div>
    </div>
  );
}

/* === TOAST === */
/** @component Toast — floating notification (success/error/info)
 * @param {string} msg — message to display
 * @param {"success"|"error"|"info"} type
 */
function Toast({ msg, type }) {
  const colors = { success: "#22C55E", error: "#EF4444", info: "#F97316", cart: "#6366F1" };
  const icons = { success: "✅", error: "❌", info: "💡", cart: "🛍️" };
  return (
    <div style={{
      position: "fixed", bottom: 84, left: "50%", transform: "translateX(-50%)", zIndex: 9999,
      background: colors[type] || "#333", color: "#fff", borderRadius: 14, padding: "11px 20px",
      display: "flex", alignItems: "center", gap: 8, fontFamily: "'Outfit',sans-serif",
      fontWeight: 700, fontSize: "0.87rem", boxShadow: "0 8px 24px rgba(0,0,0,0.22)",
      whiteSpace: "nowrap", animation: "toastIn 0.28s ease both"
    }}>
      {icons[type] || "💬"} {msg}
    </div>
  );
}

/* === INSTALL PROMPT === */
/* === INSTALL BANNER (top bar style like Chrome) === */
/** @component InstallBanner — top bar PWA install prompt (Chrome Android style) */
function InstallBanner({ onInstall, onDismiss }) {
  return (
    <div style={{
      position: "sticky", top: 0, zIndex: 300, width: "100%",
      background: "#1A1A2E", borderBottom: "1px solid rgba(249,115,22,0.4)",
      padding: "10px 14px", display: "flex", alignItems: "center", gap: 10,
      animation: "fadeDown 0.35s cubic-bezier(0.22,1,0.36,1) both"
    }}>
      <div style={{
        width: 38, height: 38, borderRadius: 10, flexShrink: 0, overflow: "hidden",
        background: "#F97316", display: "flex", alignItems: "center", justifyContent: "center"
      }}>
        <KKLogo size={28} showBadge={false} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 800, color: "#fff", fontSize: "0.82rem" }}>Install ShopmTaani</div>
        <div style={{ fontSize: "0.68rem", color: "rgba(255,255,255,0.5)", marginTop: 1 }}>Add to home screen for the best experience</div>
      </div>
      <button onClick={onInstall} style={{
        background: "#F97316", border: "none", borderRadius: 20, padding: "7px 14px",
        color: "#fff", fontFamily: "'Outfit',sans-serif", fontWeight: 800,
        fontSize: "0.75rem", cursor: "pointer", flexShrink: 0, whiteSpace: "nowrap"
      }}>Install</button>
      <button onClick={onDismiss} style={{
        background: "rgba(255,255,255,0.1)", border: "none", borderRadius: "50%",
        width: 28, height: 28, color: "rgba(255,255,255,0.6)", cursor: "pointer",
        display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.8rem", flexShrink: 0
      }}>✕</button>
    </div>
  );
}

/** @component InstallPrompt — full modal PWA install guide (manual fallback) */
function InstallPrompt({ onInstall, onDismiss, hasNativeInstall }) {
  const [isMobile, setIsMobile] = useState(false);
  
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth <= 480 || window.innerHeight <= 768);
    };
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  return (
    <>
      <div onClick={onDismiss} style={{
        position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 9998
      }} />
      <div style={{
        position: "fixed", top: "50%", left: "50%", transform: "translate(-50%, -50%)",
        width: isMobile ? "calc(100% - 32px)" : "calc(100% - 40px)",
        maxWidth: isMobile ? "380px" : "400px",
        maxHeight: "calc(100vh - 40px)", overflowY: "auto",
        zIndex: 9999, borderRadius: isMobile ? "16px" : "20px",
        animation: "installSlide 0.4s cubic-bezier(0.22,1,0.36,1) both"
      }}>
      <div style={{
        background: "#1A1A2E", 
        borderRadius: isMobile ? "16px" : "20px", 
        padding: isMobile ? "16px 18px" : "20px 22px",
        boxShadow: "0 8px 32px rgba(0,0,0,0.4)", 
        border: "2px solid rgba(249,115,22,0.4)",
        position: "relative"
      }}>
        {/* Close button */}
        <button onClick={onDismiss} style={{
          position: "absolute", 
          top: isMobile ? "8px" : "12px", 
          right: isMobile ? "8px" : "12px", 
          background: "none", 
          border: "none",
          color: "rgba(255,255,255,0.6)", 
          fontSize: isMobile ? "1rem" : "1.2rem", 
          cursor: "pointer",
          width: isMobile ? "24px" : "28px", 
          height: isMobile ? "24px" : "28px", 
          borderRadius: "50%", 
          display: "flex", 
          alignItems: "center", 
          justifyContent: "center",
          transition: "color 0.2s"
        }}>✕</button>
        
        <div style={{ 
          textAlign: "center", 
          marginBottom: isMobile ? "12px" : "16px",
          paddingRight: isMobile ? "20px" : "0" // Account for close button
        }}>
          <div style={{ 
            fontSize: isMobile ? "2.5rem" : "3rem", 
            marginBottom: isMobile ? "6px" : "8px", 
            animation: "cartBump 0.6s ease" 
          }}>🛒</div>
          <div style={{ 
            fontFamily: "'Outfit',sans-serif", 
            fontWeight: 900, 
            color: "#fff", 
            fontSize: isMobile ? "1rem" : "1.1rem",
            lineHeight: 1.2
          }}>
            Install ShopmTaani
          </div>
          <div style={{ 
            fontSize: isMobile ? "0.75rem" : "0.8rem", 
            color: "rgba(255,255,255,0.6)", 
            marginTop: 4,
            lineHeight: 1.3
          }}>
            {hasNativeInstall ? "Add to home screen for quick access" : "Add this app to your home screen"}
          </div>
        </div>
        
        <div style={{ display: "flex", gap: isMobile ? "8px" : "10px" }}>
          <button onClick={onDismiss} style={{
            flex: 1, 
            background: "rgba(255,255,255,0.1)", 
            border: "none", 
            color: "rgba(255,255,255,0.8)",
            borderRadius: isMobile ? "10px" : "12px", 
            padding: isMobile ? "10px 12px" : "12px 16px", 
            cursor: "pointer", 
            fontFamily: "'Outfit',sans-serif", 
            fontWeight: 700, 
            fontSize: isMobile ? "0.8rem" : "0.85rem", 
            transition: "background 0.2s"
          }}>Later</button>
          <button onClick={onInstall} style={{
            flex: 1, 
            background: hasNativeInstall ? "linear-gradient(135deg,#F97316,#FB923C)" : "linear-gradient(135deg,#6366F1,#8B5CF6)", 
            border: "none", 
            color: "#fff",
            borderRadius: isMobile ? "10px" : "12px", 
            padding: isMobile ? "10px 12px" : "12px 16px", 
            cursor: "pointer", 
            fontFamily: "'Outfit',sans-serif", 
            fontWeight: 800, 
            fontSize: isMobile ? "0.8rem" : "0.85rem", 
            boxShadow: hasNativeInstall ? "0 4px 16px rgba(249,115,22,0.4)" : "0 4px 16px rgba(99,102,241,0.4)",
            transition: "transform 0.2s"
          }}>
            {hasNativeInstall ? "Install Now" : "Learn How"}
          </button>
        </div>
      </div>
      </div>
    </>
  );
}

/* === BANNER CAROUSEL === */

// ================================================================
// § 5  HOME COMPONENTS
//      BannerCarousel, ProductCard — shown on the home feed
// ================================================================
/** @component BannerCarousel — auto-scrolling hero banners on the home screen */
function BannerCarousel() {
  const [idx, setIdx] = useState(0);
  const ref = useRef();
  useEffect(() => { const t = setInterval(() => setIdx(i => (i + 1) % BANNERS.length), 3200); return () => clearInterval(t); }, []);
  useEffect(() => { if (ref.current) ref.current.scrollTo({ left: idx * ref.current.offsetWidth, behavior: "smooth" }); }, [idx]);
  return (
    <div style={{ margin: "10px 10px 0", borderRadius: 16, overflow: "hidden", position: "relative" }}>
      <div ref={ref} style={{ display: "flex", overflowX: "hidden" }}>
        {BANNERS.map((b, i) => (
          <div key={i} style={{ minWidth: "100%", background: b.bg, padding: "20px 22px", display: "flex", alignItems: "center", gap: 16, minHeight: 100 }}>
            <span style={{ fontSize: "2.6rem", filter: `drop-shadow(0 0 10px ${b.accent}80)` }}>{b.emoji}</span>
            <div>
              <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 900, color: "#fff", fontSize: "1.05rem" }}>{b.title}</div>
              <div style={{ color: b.accent, fontSize: "0.77rem", fontWeight: 500, marginTop: 3 }}>{b.sub}</div>
            </div>
          </div>
        ))}
      </div>
      <div style={{ position: "absolute", bottom: 8, right: 12, display: "flex", gap: 4 }}>
        {BANNERS.map((_, i) => (
          <div key={i} onClick={() => setIdx(i)} style={{
            width: i === idx ? 18 : 5, height: 5, borderRadius: 99,
            background: i === idx ? "#fff" : "rgba(255,255,255,0.3)", transition: "all 0.3s", cursor: "pointer"
          }} />
        ))}
      </div>
    </div>
  );
}

/* === PRODUCT CARD === */
/** @component ProductCard — single listing card shown in feed rows/grid
 * @param {object} item — listing data from Supabase
 * @param {function} onClick — opens ListingDetail
 * @param {boolean} wished — whether item is in wishlist
 */
function ProductCard({ item, onClick, onWish, wished, delay = 0, onViewStore }) {
  const emoji = getEmoji(item);
  const color = CC[item.category] || "#F97316";

  const handleClick = () => {
    // Track view count per listing
    try {
      const key = `sm_views_${item.seller_id}`;
      const views = JSON.parse(localStorage.getItem(key) || "{}");
      views[item.id] = (views[item.id] || 0) + 1;
      localStorage.setItem(key, JSON.stringify(views));
    } catch {}
    onClick(item);
  };

  return (
    <div className="card" onClick={handleClick} style={{
      background: "var(--card)", borderRadius: 14, overflow: "hidden", cursor: "pointer",
      border: "1px solid var(--border)", boxShadow: "0 2px 8px rgba(0,0,0,0.06)",
      animation: `fadeUp 0.38s cubic-bezier(0.22,1,0.36,1) ${delay}s both`
    }}>
      <div style={{
        aspectRatio: "4/3", background: `linear-gradient(135deg,${color}20,${color}06)`,
        display: "flex", alignItems: "center", justifyContent: "center", position: "relative",
        overflow: "hidden", width: "100%"
      }}>
        {item.image_url
          ? <img src={item.image_url} alt={item.title} loading="lazy" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
          : <span style={{ fontSize: "3rem" }}>{emoji}</span>
        }
        <button onClick={e => { e.stopPropagation(); onWish(item); }}
          style={{
            position: "absolute", bottom: 7, right: 8, background: "none", border: "none",
            fontSize: "1.05rem", cursor: "pointer", filter: wished ? "none" : "grayscale(1) opacity(0.55)"
          }}>
          {wished ? "❤️" : "🤍"}
        </button>
      </div>
      <div style={{ padding: "9px 10px 12px" }}>
        <div style={{
          fontSize: "0.8rem", fontWeight: 600, color: "var(--txt)", lineHeight: 1.3, marginBottom: 4,
          overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical"
        }}>{item.title}</div>
        <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 800, fontSize: "0.95rem", color: "#F97316" }}>
          {fmt(item.price)}
        </div>
        <div style={{ marginTop: 4, fontSize: "0.68rem", color: "var(--sub)" }}>📍 {item.location || "Campus"}</div>
        {onViewStore && item.seller_id && (
          <button onClick={e => { e.stopPropagation(); onViewStore(item.seller_id, item.seller_name); }}
            style={{
              marginTop: 6, background: "none", border: "none", padding: 0,
              fontSize: "0.68rem", color: "#6366F1", fontWeight: 700, cursor: "pointer", textDecoration: "underline"
            }}>
            🏪 {item.seller_name}'s Store
          </button>
        )}
      </div>
    </div>
  );
}

/* === LISTING DETAIL === */

// ================================================================
// § 6  LISTING COMPONENTS
//      ExpandableDescription, ListingDetail, ImageUploader, PostSheet
//      Everything related to viewing and creating listings
// ================================================================
/** @component ExpandableDescription — shows truncated text with Read More toggle */
function ExpandableDescription({ text }) {
  const [expanded, setExpanded] = useState(false);
  const isLong = text && text.length > 120;
  const display = isLong && !expanded ? text.slice(0, 120) + "..." : text;
  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{ fontSize: "0.72rem", fontWeight: 800, color: "var(--sub)", textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: 6 }}>Description</div>
      <p style={{ fontSize: "0.87rem", color: "var(--txt)", lineHeight: 1.75, margin: 0 }}>{display}</p>
      {isLong && (
        <button onClick={() => setExpanded(e => !e)} style={{
          background: "none", border: "none", color: "#F97316", fontFamily: "'Outfit',sans-serif",
          fontWeight: 700, fontSize: "0.78rem", cursor: "pointer", padding: "4px 0", marginTop: 2
        }}>{expanded ? "Show less ↑" : "Read more ↓"}</button>
      )}
    </div>
  );
}

/** @component ListingDetail — full item detail modal
 * Shows image, price, description, WhatsApp, cart, share, report
 */
function ListingDetail({ item, onClose, onCart, onWish, wished, onViewStore, onReport }) {
  const emoji = getEmoji(item);
  const color = CC[item.category] || "#F97316";
  const [added, setAdded] = useState(false);
  const [shared, setShared] = useState(false);
  const [reported, setReported] = useState(false);

  const handleCart = () => { onCart(item); setAdded(true); setTimeout(() => setAdded(false), 1500); };

  const handleShareItem = () => {
    const text = "Check out " + item.title + " for " + fmt(item.price) + " on ShopmTaani!";
    const url = window.location.origin + "?store=" + item.seller_id;
    if (navigator.share) {
      navigator.share({ title: item.title, text, url });
    } else {
      navigator.clipboard && navigator.clipboard.writeText(text + " " + url).then(() => {
        setShared(true); setTimeout(() => setShared(false), 2000);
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
    <div style={{
      position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 500,
      display: "flex", alignItems: "flex-end", backdropFilter: "blur(5px)"
    }} onClick={onClose}>
      <div onClick={e => e.stopPropagation()} style={{
        background: "var(--card)", borderRadius: "22px 22px 0 0", width: "100%", maxWidth: 430,
        margin: "0 auto", maxHeight: "88vh", overflowY: "auto",
        animation: "slideUp 0.32s cubic-bezier(0.22,1,0.36,1)"
      }}>
        <div style={{ width: 40, height: 4, background: "var(--border)", borderRadius: 99, margin: "14px auto 0" }} />
        <div style={{
          aspectRatio: "4/3", margin: "14px 14px 0", borderRadius: 16, overflow: "hidden", width: "calc(100% - 28px)",
          background: `linear-gradient(135deg,${color}22,${color}06)`,
          display: "flex", alignItems: "center", justifyContent: "center", position: "relative"
        }}>
          {item.image_url
            ? <img src={item.image_url} alt={item.title} loading="lazy" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
            : <span style={{ fontSize: "5.5rem" }}>{emoji}</span>
          }
          <button onClick={e => { e.stopPropagation(); onWish(item); }}
            style={{
              position: "absolute", top: 12, right: 12, width: 36, height: 36, borderRadius: "50%",
              background: "rgba(0,0,0,0.25)", border: "none", fontSize: "1.1rem", cursor: "pointer",
              display: "flex", alignItems: "center", justifyContent: "center", backdropFilter: "blur(4px)"
            }}>
            {wished ? "❤️" : "🤍"}
          </button>
          <button onClick={e => { e.stopPropagation(); handleShareItem(); }}
            style={{
              position: "absolute", top: 12, left: 12, width: 36, height: 36, borderRadius: "50%",
              background: shared ? "rgba(34,197,94,0.85)" : "rgba(0,0,0,0.25)", border: "none",
              fontSize: "1rem", cursor: "pointer", display: "flex", alignItems: "center",
              justifyContent: "center", backdropFilter: "blur(4px)", transition: "background 0.2s"
            }}>
            {shared ? "✅" : "📤"}
          </button>
        </div>
        <div style={{ padding: "16px 18px 28px" }}>
          <div style={{
            display: "inline-flex", alignItems: "center", gap: 5, background: `${color}15`,
            color, borderRadius: 99, padding: "3px 12px", fontSize: "0.7rem", fontWeight: 700, marginBottom: 10
          }}>
            {CATS.find(c => c.id === item.category)?.emoji || "📦"} {item.category}
          </div>
          <h2 style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 900, fontSize: "1.2rem", color: "var(--txt)", lineHeight: 1.25, marginBottom: 10 }}>{item.title}</h2>
          {item.description ? (
            <ExpandableDescription text={item.description} />
          ) : null}
          <div style={{ display: "flex", gap: 10, marginBottom: 16 }}>
            <div style={{ flex: 1, background: "#FFF7ED", borderRadius: 12, padding: "12px 14px" }}>
              <div style={{ fontSize: "0.68rem", fontWeight: 700, color: "#F97316", marginBottom: 2 }}>PRICE</div>
              <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 900, fontSize: "1.15rem", color: "#F97316" }}>{fmt(item.price)}</div>
            </div>
            <div style={{ flex: 1, background: "#F0FFF4", borderRadius: 12, padding: "12px 14px" }}>
              <div style={{ fontSize: "0.68rem", fontWeight: 700, color: "#22C55E", marginBottom: 2 }}>LOCATION</div>
              <div style={{ fontWeight: 700, fontSize: "0.87rem", color: "var(--txt)" }}>📍 {item.location || "Campus"}</div>
            </div>
          </div>
          <div style={{
            background: "var(--bg)", borderRadius: 14, padding: "12px 14px", marginBottom: 14,
            display: "flex", alignItems: "center", gap: 12, border: "1px solid var(--border)"
          }}>
            <div style={{
              width: 42, height: 42, borderRadius: "50%", flexShrink: 0,
              background: `linear-gradient(135deg,${color},#FBBF24)`,
              display: "flex", alignItems: "center", justifyContent: "center",
              color: "#fff", fontWeight: 900, fontFamily: "'Outfit',sans-serif", fontSize: "1.1rem"
            }}>
              {item.seller_name?.[0] || "S"}
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, fontSize: "0.9rem", color: "var(--txt)" }}>{item.seller_name}</div>
              {item.seller_phone && <div style={{ fontSize: "0.75rem", color: "var(--sub)" }}>📞 {item.seller_phone}</div>}
            </div>
            {item.seller_id && onViewStore && (
              <button onClick={() => { onClose(); onViewStore(item.seller_id, item.seller_name); }}
                style={{
                  background: "#EEF2FF", color: "#6366F1", border: "none", borderRadius: 10,
                  padding: "7px 12px", cursor: "pointer", fontFamily: "'Outfit',sans-serif",
                  fontWeight: 700, fontSize: "0.72rem"
                }}>
                🏪 View Store
              </button>
            )}
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            {item.seller_phone && (
              <a href={`https://wa.me/254${item.seller_phone.replace(/^0/, "")}?text=Hi ${item.seller_name?.split(" ")[0]}! I saw your "${item.title}" on ShopmTaani for ${fmt(item.price)}. Still available? 😊`}
                target="_blank" rel="noopener noreferrer"
                style={{
                  flex: 1, background: "#22C55E", color: "#fff", borderRadius: 14, padding: "14px",
                  fontFamily: "'Outfit',sans-serif", fontWeight: 800, fontSize: "0.9rem",
                  textDecoration: "none", textAlign: "center", display: "block",
                  boxShadow: "0 4px 14px rgba(34,197,94,0.3)"
                }}>
                💬 WhatsApp
              </a>
            )}
            <button onClick={handleCart} style={{
              flex: 1, background: added ? "#22C55E" : "linear-gradient(135deg,#F97316,#FB923C)",
              color: "#fff", border: "none", borderRadius: 14, padding: "14px",
              fontFamily: "'Outfit',sans-serif", fontWeight: 800, fontSize: "0.9rem", cursor: "pointer",
              transition: "background 0.25s", boxShadow: "0 4px 14px rgba(249,115,22,0.3)"
            }}>
              {added ? "✓ Added!" : "🛍️ Add to Cart"}
            </button>
          </div>
          <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
            <button onClick={handleShareItem} style={{
              flex: 1, background: "var(--bg)", border: "1px solid var(--border)", borderRadius: 12,
              padding: "11px", cursor: "pointer", fontFamily: "'Outfit',sans-serif",
              fontWeight: 700, fontSize: "0.78rem", color: shared ? "#22C55E" : "var(--txt)", transition: "all 0.2s"
            }}>{shared ? "✅ Link Copied!" : "📤 Share Item"}</button>
            <button onClick={handleReport} disabled={reported} style={{
              flex: 1, background: reported ? "#FFF0F0" : "var(--bg)",
              border: "1px solid " + (reported ? "#EF444444" : "var(--border)"), borderRadius: 12,
              padding: "11px", cursor: reported ? "default" : "pointer",
              fontFamily: "'Outfit',sans-serif", fontWeight: 700,
              fontSize: "0.78rem", color: reported ? "#EF4444" : "var(--sub)", transition: "all 0.2s"
            }}>{reported ? "⚠️ Reported" : "🚩 Report"}</button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* === CART === */

// ================================================================
// § 7  CART & AUTH
//      CartSheet — view/remove cart items
//      AuthSheet — login/register bottom sheet
// ================================================================
/** @component CartSheet — displays cart items with remove option */
function CartSheet({ items, onClose, onRemove }) {
  const total = items.reduce((s, i) => s + i.price, 0);
  return (
    <div style={{
      position: "fixed", inset: 0, background: "rgba(0,0,0,0.55)", zIndex: 500,
      display: "flex", alignItems: "flex-end", backdropFilter: "blur(5px)"
    }} onClick={onClose}>
      <div onClick={e => e.stopPropagation()} style={{
        background: "var(--card)", borderRadius: "22px 22px 0 0", width: "100%", maxWidth: 430,
        margin: "0 auto", padding: "0 0 28px", maxHeight: "70vh", display: "flex", flexDirection: "column",
        animation: "slideUp 0.32s cubic-bezier(0.22,1,0.36,1)"
      }}>
        <div style={{ width: 40, height: 4, background: "var(--border)", borderRadius: 99, margin: "14px auto 0", flexShrink: 0 }} />
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 18px 10px", flexShrink: 0 }}>
          <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 800, fontSize: "1rem", color: "var(--txt)" }}>🛍️ Cart ({items.length})</div>
          <button onClick={onClose} style={{ background: "var(--bg)", border: "none", borderRadius: "50%", width: 30, height: 30, cursor: "pointer", color: "var(--sub)" }}>✕</button>
        </div>
        <div style={{ flex: 1, overflowY: "auto", padding: "0 16px" }}>
          {items.length === 0
            ? <div style={{ textAlign: "center", padding: "48px 0", color: "var(--sub)" }}>
              <div style={{ fontSize: "3rem", marginBottom: 10 }}>🛒</div>
              <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 700, color: "var(--txt)" }}>Cart is empty</div>
            </div>
            : items.map((item, i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 0", borderBottom: "1px solid var(--border)" }}>
                <div style={{
                  width: 46, height: 46, borderRadius: 10, flexShrink: 0,
                  background: `${CC[item.category] || "#F97316"}15`,
                  display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.5rem"
                }}>
                  {item.image_url ? <img src={item.image_url} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", borderRadius: 10 }} alt="" /> : getEmoji(item)}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: "0.83rem", color: "var(--txt)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.title}</div>
                  <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 800, color: "#F97316", fontSize: "0.85rem" }}>{fmt(item.price)}</div>
                </div>
                <button onClick={() => onRemove(i)} style={{ background: "#FFF0F0", border: "none", color: "#EF4444", borderRadius: 8, padding: "5px 9px", cursor: "pointer", fontWeight: 800 }}>✕</button>
              </div>
            ))
          }
        </div>
        {items.length > 0 && (
          <div style={{ padding: "12px 16px 0", flexShrink: 0 }}>
            <div style={{ display: "flex", justifyContent: "space-between", padding: "12px 0", borderTop: "2px solid var(--border)" }}>
              <span style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 800, color: "var(--txt)" }}>Total</span>
              <span style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 900, color: "#F97316", fontSize: "1.05rem" }}>{fmt(total)}</span>
            </div>
            <button className="agrad" style={{
              width: "100%", border: "none", borderRadius: 14, padding: "14px",
              color: "#fff", fontFamily: "'Outfit',sans-serif", fontWeight: 800, fontSize: "0.95rem", cursor: "pointer"
            }}>
              Checkout — Contact Sellers
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/* === AUTH SHEET === */
/** @component AuthSheet — login / register bottom sheet
 * Handles both sign in and sign up flows
 */
function AuthSheet({ onClose, onAuth, toast }) {
  const [tab, setTab] = useState("login");
  const [f, setF] = useState({ name: "", email: "", pass: "", phone: "" });
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const go = async () => {
    setErr(""); setLoading(true);
    try {
      if (tab === "login") {
        const user = await api.auth.login({ email: f.email, password: f.pass });
        onAuth(user);
        toast(`Welcome back, ${user.name.split(" ")[0]}! 🎉`, "success");
      } else {
        if (!f.name || !f.email || !f.pass) { setErr("Please fill all fields"); setLoading(false); return; }
        const user = await api.auth.register({ name: f.name, email: f.email, password: f.pass, phone: f.phone });
        onAuth(user);
        toast(`Welcome to ShopmTaani, ${user.name.split(" ")[0]}! 🎉`, "success");
      }
      onClose();
    } catch (e) { setErr(e.message); }
    setLoading(false);
  };

  const inp = {
    width: "100%", background: "var(--bg)", border: "1.5px solid var(--border)", borderRadius: 12,
    padding: "12px 14px", fontSize: "0.88rem", fontFamily: "'Plus Jakarta Sans',sans-serif",
    color: "var(--txt)", outline: "none", marginBottom: 10
  };

  return (
    <div style={{
      position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 600,
      display: "flex", alignItems: "flex-end", backdropFilter: "blur(6px)"
    }} onClick={onClose}>
      <div onClick={e => e.stopPropagation()} style={{
        background: "var(--card)", borderRadius: "22px 22px 0 0", width: "100%",
        maxWidth: 430, margin: "0 auto", padding: "20px 22px 32px",
        animation: "slideUp 0.32s cubic-bezier(0.22,1,0.36,1)"
      }}>
        <div style={{ width: 40, height: 4, background: "var(--border)", borderRadius: 99, margin: "0 auto 18px" }} />
        <div style={{ textAlign: "center", marginBottom: 20 }}>
          <div style={{ fontSize: "2.2rem", marginBottom: 6 }}>🛒</div>
          <div style={{
            fontFamily: "'Outfit',sans-serif", fontWeight: 900, fontSize: "1.25rem",
            background: "linear-gradient(135deg,#F97316,#FBBF24)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent"
          }}>ShopmTaani</div>
          <div style={{ fontSize: "0.78rem", color: "var(--sub)", marginTop: 3 }}>KU's #1 Student Marketplace</div>
        </div>
        <div style={{ display: "flex", background: "var(--bg)", borderRadius: 12, padding: 3, marginBottom: 18 }}>
          {["login", "register"].map(t => (
            <button key={t} onClick={() => { setTab(t); setErr(""); }}
              style={{
                flex: 1, background: tab === t ? "var(--card)" : "transparent", border: "none", borderRadius: 9,
                padding: "9px", fontFamily: "'Outfit',sans-serif", fontWeight: 700, fontSize: "0.85rem",
                color: tab === t ? "var(--txt)" : "var(--sub)", cursor: "pointer", transition: "all 0.15s",
                boxShadow: tab === t ? "0 1px 6px rgba(0,0,0,0.09)" : "none"
              }}>
              {t === "login" ? "Sign In" : "Register"}
            </button>
          ))}
        </div>
        {err && <div style={{ background: "#FFF0ED", color: "#EF4444", borderRadius: 10, padding: "10px 14px", marginBottom: 12, fontSize: "0.83rem", fontWeight: 600 }}>{err}</div>}
        {tab === "register" && <input style={inp} placeholder="Full Name" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} />}
        <input style={inp} placeholder="Email address" type="email" value={f.email} onChange={e => setF({ ...f, email: e.target.value })} />
        {tab === "register" && <input style={inp} placeholder="Phone (07XXXXXXXX)" value={f.phone} onChange={e => setF({ ...f, phone: e.target.value })} />}
        <input style={inp} placeholder="Password" type="password" value={f.pass} onChange={e => setF({ ...f, pass: e.target.value })} />
        <button onClick={go} disabled={loading} style={{
          width: "100%", background: loading ? "var(--sub)" : "linear-gradient(135deg,#F97316,#FB923C)",
          color: "#fff", border: "none", borderRadius: 14, padding: "14px", fontFamily: "'Outfit',sans-serif",
          fontWeight: 800, fontSize: "0.95rem", cursor: "pointer",
          boxShadow: loading ? "none" : "0 6px 20px rgba(249,115,22,0.3)"
        }}>
          {loading ? "⏳ Please wait..." : (tab === "login" ? "Sign In →" : "Create Account 🚀")}
        </button>
      </div>
    </div>
  );
}

/* === IMAGE UPLOADER === */
/** @component ImageUploader — handles image selection and Supabase storage upload */
function ImageUploader({ value, onChange, uploading, setUploading, toast }) {
  const fileRef = useRef();
  const handleFile = async (file) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) { toast("Please select an image file", "error"); return; }
    if (file.size > 5 * 1024 * 1024) { toast("Image must be under 5MB", "error"); return; }
    setUploading(true);
    try {
      const url = await api.upload.image(file);
      onChange(url);
    } catch (e) { toast(e.message, "error"); }
    setUploading(false);
  };
  return (
    <div>
      <input ref={fileRef} type="file" accept="image/*" style={{ display: "none" }}
        onChange={e => handleFile(e.target.files[0])} />
      <div className={`img-upload-zone${value ? " has-img" : ""}`}
        onClick={() => fileRef.current.click()}
        style={{ position: "relative", overflow: "hidden", minHeight: 110 }}>
        {uploading ? (
          <div style={{ padding: "24px 0", color: "var(--sub)", fontSize: "0.85rem" }}>⏳ Uploading image...</div>
        ) : value ? (
          <>
            <img src={value} alt="Preview" style={{ width: "100%", maxHeight: 160, objectFit: "cover", borderRadius: 10 }} />
            <div style={{ marginTop: 8, fontSize: "0.75rem", color: "#22C55E", fontWeight: 700 }}>✅ Image added — tap to change</div>
          </>
        ) : (
          <>
            <div style={{ fontSize: "2rem", marginBottom: 6 }}>📷</div>
            <div style={{ fontWeight: 700, fontSize: "0.85rem", color: "var(--txt)" }}>Add a photo <span style={{ color: "#EF4444" }}>*</span></div>
            <div style={{ fontSize: "0.72rem", color: "var(--sub)", marginTop: 3 }}>Tap to upload · JPG, PNG, WEBP · max 5MB</div>
          </>
        )}
      </div>
    </div>
  );
}

/* === POST / EDIT SHEET === */
/** @component PostSheet — create or edit a listing (bottom sheet)
 * @param {object|null} editItem — pass existing listing to enter edit mode
 */
function PostSheet({ onClose, onPost, user, toast, editItem = null }) {
  const [f, setF] = useState({
    title: editItem?.title || "",
    description: editItem?.description || "",
    price: editItem?.price || "",
    category: editItem?.category || "fashion",
    location: editItem?.location || "",
    image_url: editItem?.image_url || "",
  });
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState("");

  if (!user) { toast("Sign in to post a listing", "info"); onClose(); return null; }

  const go = async () => {
    if (!f.title || !f.price) { setErr("Title and price are required"); return; }
    const priceNum = parseFloat(f.price);
    if (isNaN(priceNum) || priceNum < 1) { setErr("Price must be at least KSh 1"); return; }
    if (priceNum > 10000000) { setErr("Price cannot exceed KSh 10,000,000"); return; }
    const sanitize = s => (s || "").replace(/<[^>]*>/g, "").replace(/[<>]/g, "").trim();
    f.title = sanitize(f.title);
    f.description = sanitize(f.description);
    if (!f.image_url) { setErr("Please add a photo of your item"); return; }
    setLoading(true); setErr("");
    try {
      if (editItem) {
        const updated = await api.listings.update(editItem.id, {
          title: f.title, description: f.description,
          price: parseFloat(f.price), category: f.category,
          location: f.location, image_url: f.image_url
        });
        onPost(updated, true);
        toast("Listing updated! ✅", "success");
      } else {
        const listing = await api.listings.create({
          title: f.title, description: f.description,
          price: parseFloat(f.price), category: f.category,
          location: f.location, image_url: f.image_url,
          seller_id: user.id,
          seller_name: user.name,
          seller_phone: user.phone || null,
        });
        onPost(listing, false);
        toast("Listing posted! 🎉", "success");
      }
      onClose();
    } catch (e) { setErr(e.message); }
    setLoading(false);
  };

  const inp = {
    width: "100%", background: "var(--bg)", border: "1.5px solid var(--border)", borderRadius: 12,
    padding: "11px 14px", fontSize: "0.88rem", fontFamily: "'Plus Jakarta Sans',sans-serif",
    color: "var(--txt)", outline: "none", marginBottom: 10, boxSizing: "border-box"
  };

  return (
    <div style={{
      position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 600,
      display: "flex", alignItems: "flex-end", backdropFilter: "blur(6px)"
    }} onClick={onClose}>
      <div onClick={e => e.stopPropagation()} style={{
        background: "var(--card)", borderRadius: "22px 22px 0 0", width: "100%", maxWidth: 430,
        margin: "0 auto", padding: "20px 22px 32px", maxHeight: "92vh", overflowY: "auto",
        animation: "slideUp 0.32s cubic-bezier(0.22,1,0.36,1)"
      }}>
        <div style={{ width: 40, height: 4, background: "var(--border)", borderRadius: 99, margin: "0 auto 18px" }} />
        <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 900, fontSize: "1.1rem", color: "var(--txt)", marginBottom: 16 }}>
          {editItem ? "✏️ Edit Listing" : "📝 Post a Listing"}
        </div>
        {err && <div style={{ background: "#FFF0ED", color: "#EF4444", borderRadius: 10, padding: "10px 14px", marginBottom: 12, fontSize: "0.83rem", fontWeight: 600 }}>{err}</div>}
        <div style={{ marginBottom: 10 }}>
          <ImageUploader value={f.image_url} onChange={url => setF({ ...f, image_url: url })}
            uploading={uploading} setUploading={setUploading} toast={toast} />
        </div>
        <input style={inp} placeholder="What are you selling?" value={f.title} onChange={e => setF({ ...f, title: e.target.value })} />
        <textarea style={{ ...inp, minHeight: 72, resize: "vertical" }} placeholder="Description..." value={f.description} onChange={e => setF({ ...f, description: e.target.value })} />
        <div style={{ display: "flex", gap: 10 }}>
          <input style={{ ...inp, flex: 1 }} type="number" placeholder="Price (KSh)" value={f.price} onChange={e => setF({ ...f, price: e.target.value })} />
          <select style={{ ...inp, flex: 1 }} value={f.category} onChange={e => setF({ ...f, category: e.target.value })}>
            {CATS.filter(c => c.id !== "all").map(c => <option key={c.id} value={c.id}>{c.emoji} {c.label}</option>)}
          </select>
        </div>
        <input style={inp} placeholder="📍 Location (Hostel C, Library...)" value={f.location} onChange={e => setF({ ...f, location: e.target.value })} />
        <button onClick={go} disabled={loading || uploading} style={{
          width: "100%", background: (loading || uploading) ? "var(--sub)" : "linear-gradient(135deg,#F97316,#FBBF24)",
          color: "#fff", border: "none", borderRadius: 14, padding: "14px", fontFamily: "'Outfit',sans-serif",
          fontWeight: 900, fontSize: "0.95rem", cursor: "pointer"
        }}>
          {loading ? "Saving... ⏳" : uploading ? "Uploading photo... ⏳" : editItem ? "Save Changes ✅" : "Post Now 🚀"}
        </button>
      </div>
    </div>
  );
}

/* === SELLER DASHBOARD === */

// ================================================================
// § 8  STORE COMPONENTS
//      SellerDashboard — seller stats, OOS toggle, listings mgmt
//      StorePage     — individual store view (locked or open)
//      StoresPage    — browseable directory of all sellers
//      MyShops       — buyer's saved stores (auto-tracked)
// ================================================================
/** @component SellerDashboard — seller stats, listing management, OOS toggle
 * Shows: total listings, active count, view count, total value
 */
function SellerDashboard({ user, toast, onEdit, onDelete, onShareStore }) {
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
/** @component StorePage — individual seller store view
 * @param {boolean} isLocked — hides nav when opened via QR/external link
 */
function StorePage({ sellerId, sellerName, onBack, onViewItem, onWish, wishlist, toast, user, isLocked }) {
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
/** @component StoresPage — directory of all sellers on ShopmTaani
 * Grouped by seller, shows categories + item count
 */
function StoresPage({ onVisitStore, toast }) {
  const [stores, setStores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    setLoading(true);
    // Fetch unique sellers from listings
    fetch_stores();
  }, []);

  const fetch_stores = async () => {
    try {
      const sb = window._sb;
      if (!sb) { setLoading(false); return; }
      const { data } = await sb.from("listings")
        .select("seller_id, seller_name, seller_phone, category")
        .order("created_at", { ascending: false });
      if (data) {
        // Group by seller
        const map = {};
        data.forEach(item => {
          if (!map[item.seller_id]) {
            map[item.seller_id] = {
              id: item.seller_id,
              name: item.seller_name,
              phone: item.seller_phone,
              categories: new Set(),
              count: 0
            };
          }
          map[item.seller_id].count++;
          if (item.category) map[item.seller_id].categories.add(item.category);
        });
        setStores(Object.values(map));
      }
    } catch (e) { console.warn(e); }
    setLoading(false);
  };

  const colors = ["#F97316","#6366F1","#22C55E","#EC4899","#0EA5E9","#EAB308","#8B5CF6","#14B8A6"];
  const getColor = (name) => colors[(name?.charCodeAt(0) || 0) % colors.length];

  const filtered = stores.filter(s =>
    !search || s.name?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div style={{ paddingBottom: 80 }}>
      {/* Header */}
      <div style={{ background: "linear-gradient(135deg,#1A1A2E,#0F3460)", padding: "20px 16px 24px" }}>
        <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 900, color: "#fff", fontSize: "1.2rem", marginBottom: 4 }}>🏪 All Stores</div>
        <div style={{ color: "rgba(255,255,255,0.5)", fontSize: "0.75rem", marginBottom: 14 }}>{stores.length} sellers on ShopmTaani</div>
        <div style={{ background: "rgba(255,255,255,0.1)", borderRadius: 12, padding: "10px 14px", display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: "0.9rem" }}>🔍</span>
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search stores..."
            style={{ background: "none", border: "none", outline: "none", color: "#fff", fontFamily: "'Outfit',sans-serif", fontSize: "0.85rem", width: "100%" }} />
        </div>
      </div>

      <div style={{ padding: "14px 12px" }}>
        {loading ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {[1,2,3,4].map(i => (
              <div key={i} style={{ background: "var(--card)", borderRadius: 14, padding: 14, border: "1px solid var(--border)", display: "flex", gap: 12, alignItems: "center" }}>
                <div style={{ width: 52, height: 52, borderRadius: "50%", background: "var(--border)" }} />
                <div style={{ flex: 1 }}>
                  <div style={{ height: 14, width: "60%", background: "var(--border)", borderRadius: 6, marginBottom: 8 }} />
                  <div style={{ height: 10, width: "40%", background: "var(--border)", borderRadius: 6 }} />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ textAlign: "center", padding: "48px 20px", color: "var(--sub)" }}>
            <div style={{ fontSize: "3rem", marginBottom: 10 }}>🏪</div>
            <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 800, color: "var(--txt)" }}>No stores found</div>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {filtered.map((store, i) => {
              const color = getColor(store.name);
              const cats = [...(store.categories || [])].slice(0, 3);
              return (
                <div key={store.id} onClick={() => onVisitStore(store.id, store.name)}
                  style={{
                    background: "var(--card)", borderRadius: 16, border: "1px solid var(--border)",
                    padding: "14px", display: "flex", alignItems: "center", gap: 12,
                    cursor: "pointer", animation: `fadeUp 0.3s ${i * 0.04}s both`,
                    transition: "box-shadow 0.15s"
                  }}>
                  {/* Avatar */}
                  <div style={{
                    width: 56, height: 56, borderRadius: "50%", flexShrink: 0,
                    background: `linear-gradient(135deg,${color},${color}88)`,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    color: "#fff", fontWeight: 900, fontFamily: "'Outfit',sans-serif",
                    fontSize: "1.4rem", border: `2px solid ${color}33`
                  }}>{(store.name || "S")[0].toUpperCase()}</div>

                  {/* Info */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 800, fontSize: "0.92rem", color: "var(--txt)", marginBottom: 3, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{store.name}</div>
                    {/* Category tags */}
                    <div style={{ display: "flex", gap: 5, flexWrap: "wrap", marginBottom: 4 }}>
                      {cats.map(cat => (
                        <span key={cat} style={{
                          background: color + "18", color, fontSize: "0.6rem", fontWeight: 700,
                          padding: "2px 7px", borderRadius: 99
                        }}>{cat}</span>
                      ))}
                    </div>
                    <div style={{ fontSize: "0.68rem", color: "var(--sub)" }}>🛍️ {store.count} item{store.count !== 1 ? "s" : ""} listed</div>
                  </div>

                  {/* Arrow */}
                  <div style={{ color: "var(--sub)", fontSize: "1.1rem", flexShrink: 0 }}>›</div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

/** @component MyShops — buyer's saved stores (auto-saved on store visit)
 * Stored in localStorage under "sm_visited_stores"
 */
function MyShops({ onVisitStore }) {
  const [stores, setStores] = useState([]);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("sm_visited_stores") || "[]");
      setStores(saved);
    } catch {}
  }, []);

  const removeStore = (id) => {
    const updated = stores.filter(s => s.id !== id);
    setStores(updated);
    localStorage.setItem("sm_visited_stores", JSON.stringify(updated));
  };

  if (stores.length === 0) return (
    <div style={{ textAlign: "center", padding: "48px 20px", color: "var(--sub)" }}>
      <div style={{ fontSize: "3rem", marginBottom: 10 }}>🏪</div>
      <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 800, color: "var(--txt)", marginBottom: 6 }}>No shops yet</div>
      <div style={{ fontSize: "0.8rem" }}>Stores you visit will appear here for easy access</div>
    </div>
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {stores.map((store, i) => (
        <div key={store.id} style={{
          background: "var(--card)", borderRadius: 14, border: "1px solid var(--border)",
          padding: "13px 14px", display: "flex", alignItems: "center", gap: 12,
          animation: `fadeUp 0.3s ${i * 0.05}s both`
        }}>
          <div style={{
            width: 46, height: 46, borderRadius: "50%", flexShrink: 0,
            background: "linear-gradient(135deg,#F97316,#FBBF24)",
            display: "flex", alignItems: "center", justifyContent: "center",
            color: "#fff", fontWeight: 900, fontFamily: "'Outfit',sans-serif", fontSize: "1.2rem"
          }}>{(store.name || "S")[0].toUpperCase()}</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 700, fontSize: "0.88rem", color: "var(--txt)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{store.name}</div>
            <div style={{ fontSize: "0.68rem", color: "var(--sub)", marginTop: 2 }}>
              🕐 Visited {new Date(store.visitedAt).toLocaleDateString("en-KE", { month: "short", day: "numeric" })}
            </div>
          </div>
          <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
            <button onClick={() => onVisitStore(store.id, store.name)} style={{
              background: "linear-gradient(135deg,#1A1A2E,#0F3460)", border: "none", borderRadius: 10,
              padding: "7px 12px", color: "#fff", cursor: "pointer",
              fontFamily: "'Outfit',sans-serif", fontWeight: 700, fontSize: "0.75rem"
            }}>Visit 🏪</button>
            <button onClick={() => removeStore(store.id)} style={{
              background: "var(--bg)", border: "1px solid var(--border)", borderRadius: 10,
              padding: "7px 9px", color: "var(--sub)", cursor: "pointer", fontSize: "0.75rem"
            }}>✕</button>
          </div>
        </div>
      ))}
    </div>
  );
}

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

  // Handle browser back button
  useEffect(() => {
    const handlePopState = () => {
      if (selected) { setSelected(null); return; }
      if (storePage) { setStorePage(null); return; }
      if (showPost) { setShowPost(false); return; }
      if (showCart) { setShowCart(false); return; }
      if (showAuth) { setShowAuth(false); return; }
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [selected, storePage, showPost, showCart, showAuth]);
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
                        <div style={{ width: 28, height: 28, borderRadius: 8, background: "#F9731622", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.9rem" }}>🔥</div>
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
            { id: "stores", emoji: "🏪", label: "Stores" },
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
