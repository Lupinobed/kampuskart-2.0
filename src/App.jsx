import React, { useState, useEffect, useRef, useCallback } from "react";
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
  
  console.log("Session:", session); // debug
  console.log("User ID:", session?.user?.id); // debug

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

  console.log("Inserting:", insertData); // debug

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
  { bg: "linear-gradient(135deg,#1A1A2E,#0F3460)", title: "Welcome to Shopmtaani ⚡", sub: "Buy & sell anything around campus", emoji: "🔥", accent: "#F97316" },
  { bg: "linear-gradient(135deg,#064E3B,#065F46)", title: "Campus Food 🍲", sub: "Fresh meals delivered daily", emoji: "🍽️", accent: "#34D399" },
  { bg: "linear-gradient(135deg,#1E1B4B,#312E81)", title: "Tech Deals 📱", sub: "Phones & laptops at student prices", emoji: "💻", accent: "#A5B4FC" },
];

const fmt = n => `KSh ${Number(n).toLocaleString()}`;

/* === QR CODE MODAL === */
function QRModal({ url, title, onClose }) {
  const canvasRef = useRef();
  const [ready, setReady] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const existing = document.getElementById("qrcode-script");
    const generate = () => {
      if (canvasRef.current) {
        canvasRef.current.innerHTML = "";
        new window.QRCode(canvasRef.current, {
          text: url, width: 200, height: 200,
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
        position:"fixed",top:"50%",left:"50%",transform:"translate(-50%,-50%)",
        zIndex:9999,width:"calc(100% - 40px)",maxWidth:320,
        background:"var(--card)",borderRadius:22,padding:"24px 20px",
        boxShadow:"0 20px 60px rgba(0,0,0,0.35)",animation:"installSlide 0.3s cubic-bezier(0.22,1,0.36,1) both"
      }}>
        <button onClick={onClose} style={{
          position:"absolute",top:14,right:14,background:"var(--bg)",
          border:"none",borderRadius:"50%",width:28,height:28,
          display:"flex",alignItems:"center",justifyContent:"center",
          cursor:"pointer",color:"var(--sub)",fontSize:"0.85rem"
        }}>✕</button>
        <div style={{ textAlign:"center",marginBottom:16 }}>
          <div style={{ fontSize:"1.5rem",marginBottom:4 }}>📲</div>
          <div style={{ fontFamily:"'Outfit',sans-serif",fontWeight:900,fontSize:"1rem",color:"var(--txt)" }}>{title}'s Store</div>
          <div style={{ fontSize: "0.72rem",color:"var(--sub)",marginTop:3 }}>Scan to view this store on Shopmtaani</div>
        </div>
        <div style={{
          display:"flex",justifyContent:"center",alignItems:"center",
          background:"#fff",borderRadius:16,padding:16,marginBottom:14,
          minHeight:232,border:"2px solid var(--border)"
        }}>
          {!ready && <div style={{ color:"#888",fontSize:"0.8rem" }}>Generating QR...</div>}
          <div ref={canvasRef} style={{ display:ready?"block":"none" }} />
        </div>
        <div style={{ fontSize:"0.65rem",color:"var(--sub)",textAlign:"center",marginBottom:14,wordBreak:"break-all",padding:"0 4px" }}>
          🔗 {url.length > 52 ? url.slice(0,52)+"…" : url}
        </div>
        <div style={{ display:"flex",gap:8 }}>
          <button onClick={handleCopy} style={{
            flex:1,background:copied?"#F0FFF4":"var(--bg)",border:"1px solid var(--border)",borderRadius:12,
            padding:"11px",cursor:"pointer",fontFamily:"'Outfit',sans-serif",
            fontWeight:700,fontSize:"0.8rem",color:copied?"#22C55E":"var(--txt)",transition:"all 0.2s"
          }}>{copied?"✅ Copied!":"📋 Copy Link"}</button>
          <button onClick={handleDownload} style={{
            flex:1,background:"linear-gradient(135deg,#1A1A2E,#0F3460)",border:"none",borderRadius:12,
            padding:"11px",cursor:"pointer",fontFamily:"'Outfit',sans-serif",
            fontWeight:700,fontSize:"0.8rem",color:"#fff"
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
const STYLES = `
@import url('https://fonts.googleapis.com/css2?family=Outfit:wght@400;600;700;800;900&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap');
*{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent;}
:root{--org:#F97316;--card:#fff;--bg:#F2F2F2;--txt:#1A1A1A;--sub:#888;--border:#EBEBEB;}
[data-dark="true"]{--bg:#0F0F0F;--card:#1C1C1E;--txt:#F5F5F5;--sub:#999;--border:#2C2C2E;}
body{background:var(--bg);transition:background 0.3s;font-family:'Plus Jakarta Sans',sans-serif;}
::-webkit-scrollbar{display:none;}
@keyframes fadeUp{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}
@keyframes slideUp{from{transform:translateY(100%)}to{transform:translateY(0)}}
@keyframes slideDown{from{transform:translateY(-100%)}to{transform:translateY(0)}}
@keyframes shimmer{0%{background-position:-400px 0}100%{background-position:400px 0}}
@keyframes pulse{0%,100%{opacity:1}50%{opacity:0.4}}
@keyframes toastIn{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
@keyframes splashOut{to{opacity:0;transform:scale(1.06)}}
@keyframes logoIn{0%{opacity:0;transform:scale(0.5)}100%{opacity:1;transform:scale(1)}}
@keyframes cartBump{0%{transform:scale(1)}40%{transform:scale(1.45)}100%{transform:scale(1)}}
@keyframes gradShift{0%,100%{background-position:0%}50%{background-position:100%}}
@keyframes installSlide{from{transform:translateY(100%);opacity:0}to{transform:none;opacity:1}}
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
        }}>Shopmtaani</div>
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

/* === BROWSER URL BAR PROMPT === */
function URLBarPrompt() {
  const [dismissed, setDismissed] = useState(false);
  
  useEffect(() => {
    const isPWA = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;
    const hasSeenURLPrompt = localStorage.getItem('urlBarPromptDismissed');
    if (isPWA || hasSeenURLPrompt) {
      setDismissed(true);
    }
  }, []);

  if (dismissed) return null;

  return (
    <div style={{
      position: "fixed",
      top: 0,
      left: 0,
      right: 0,
      background: "linear-gradient(90deg, #F97316, #FB923C)",
      color: "#fff",
      padding: "4px 16px",
      fontSize: "0.75rem",
      fontFamily: "'Outfit',sans-serif",
      fontWeight: 600,
      textAlign: "center",
      zIndex: 10000,
      boxShadow: "0 2px 8px rgba(249,115,22,0.3)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      gap: 8
    }}>
      <span>📱</span>
      <span>Install Shopmtaani for the best experience!</span>
      <button 
        onClick={() => {
          setDismissed(true);
          localStorage.setItem('urlBarPromptDismissed', 'true');
        }}
        style={{
          background: "rgba(255,255,255,0.2)",
          border: "none",
          color: "#fff",
          borderRadius: "4px",
          padding: "2px 8px",
          fontSize: "0.7rem",
          cursor: "pointer",
          marginLeft: "8px"
        }}
      >
        ✕
      </button>
    </div>
  );
}

/* === INSTALL PROMPT === */
function InstallPrompt({ onInstall, onDismiss, hasNativeInstall }) {
  const [isMobile, setIsMobile] = useState(false);
  
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth <= 480 || window.innerHeight <= 768 || window.innerWidth <= 375);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  return (
    <div style={{
      position: "fixed", 
      bottom: 84, 
      left: "50%", 
      transform: "translateX(-50%)", 
      zIndex: 9999,
      background: "linear-gradient(135deg, #1A1A2E, #0F3460)",
      color: "#fff", 
      borderRadius: 14, 
      padding: "12px 16px",
      display: "flex", 
      alignItems: "center", 
      gap: 12, 
      fontFamily: "'Outfit',sans-serif",
      fontWeight: 700, 
      fontSize: "0.85rem", 
      boxShadow: "0 8px 24px rgba(0,0,0,0.22)",
      whiteSpace: "nowrap", 
      animation: "toastIn 0.28s ease both",
      border: "1px solid rgba(249,115,22,0.4)",
      maxWidth: isMobile ? "calc(100vw - 32px)" : "400px"
    }}>
      {/* Icon */}
      <div style={{
        fontSize: isMobile ? "1.4rem" : "1.6rem",
        animation: "cartBump 0.6s ease",
        flexShrink: 0
      }}>🛒</div>
      
      {/* Content */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{
          fontWeight: 800,
          fontSize: isMobile ? "0.8rem" : "0.85rem",
          marginBottom: 1,
          lineHeight: 1.2
        }}>
          Install Shopmtaani
        </div>
        <div style={{
          fontSize: isMobile ? "0.65rem" : "0.7rem",
          color: "rgba(255,255,255,0.7)",
          lineHeight: 1.2
        }}>
          {hasNativeInstall ? "Add to home screen" : "Learn how to install"}
        </div>
      </div>
      
      {/* Buttons */}
      <div style={{
        display: "flex",
        gap: "6px",
        flexShrink: 0
      }}>
        <button onClick={onDismiss} style={{
          background: "rgba(255,255,255,0.15)",
          border: "none",
          color: "rgba(255,255,255,0.8)",
          borderRadius: "6px",
          padding: "6px 10px",
          cursor: "pointer",
          fontFamily: "'Outfit',sans-serif",
          fontWeight: 700,
          fontSize: isMobile ? "0.65rem" : "0.7rem",
          transition: "background 0.2s"
        }}>Later</button>
        <button onClick={onInstall} style={{
          background: hasNativeInstall ? "#F97316" : "#6366F1",
          border: "none",
          color: "#fff",
          borderRadius: "6px",
          padding: "6px 10px",
          cursor: "pointer",
          fontFamily: "'Outfit',sans-serif",
          fontWeight: 800,
          fontSize: isMobile ? "0.65rem" : "0.7rem",
          transition: "transform 0.2s"
        }}>
          {hasNativeInstall ? "Install" : "Learn"}
        </button>
      </div>
    </div>
  );
}

/* === BANNER CAROUSEL === */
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
function ProductCard({ item, onClick, onWish, wished, delay = 0, onViewStore }) {
  const emoji = getEmoji(item);
  const color = CC[item.category] || "#F97316";
  return (
    <div className="card" onClick={() => onClick(item)} style={{
      background: "var(--card)", borderRadius: 14, overflow: "hidden", cursor: "pointer",
      border: "1px solid var(--border)", boxShadow: "0 2px 8px rgba(0,0,0,0.06)",
      animation: `fadeUp 0.38s cubic-bezier(0.22,1,0.36,1) ${delay}s both`
    }}>
      <div style={{
        height: 132, background: `linear-gradient(135deg,${color}20,${color}06)`,
        display: "flex", alignItems: "center", justifyContent: "center", position: "relative"
      }}>
        {item.image_url
          ? <img src={item.image_url} alt={item.title} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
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
        <div style={{ marginTop: 4, fontSize: "0.68rem", color: "var(--sub)" }}>📍 {item.location || "KU Campus"}</div>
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
function ListingDetail({ item, onClose, onCart, onWish, wished, onViewStore }) {
  const emoji = getEmoji(item);
  const color = CC[item.category] || "#F97316";
  const [added, setAdded] = useState(false);
  const handleCart = () => { onCart(item); setAdded(true); setTimeout(() => setAdded(false), 1500); };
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
          height: 190, margin: "14px 14px 0", borderRadius: 16, overflow: "hidden",
          background: `linear-gradient(135deg,${color}22,${color}06)`,
          display: "flex", alignItems: "center", justifyContent: "center", position: "relative"
        }}>
          {item.image_url
            ? <img src={item.image_url} alt={item.title} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            : <span style={{ fontSize: "5.5rem" }}>{emoji}</span>
          }
          <button onClick={e => { e.stopPropagation(); onWish(item); }}
            style={{
              position: "absolute", top: 12, right: 12, width: 36, height: 36, borderRadius: "50%",
              background: "rgba(0,0,0,0.1)", border: "none", fontSize: "1.1rem", cursor: "pointer",
              display: "flex", alignItems: "center", justifyContent: "center"
            }}>
            {wished ? "❤️" : "🤍"}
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
          <p style={{ fontSize: "0.87rem", color: "var(--sub)", lineHeight: 1.65, marginBottom: 16 }}>{item.description}</p>
          <div style={{ display: "flex", gap: 10, marginBottom: 16 }}>
            <div style={{ flex: 1, background: "#FFF7ED", borderRadius: 12, padding: "12px 14px" }}>
              <div style={{ fontSize: "0.68rem", fontWeight: 700, color: "#F97316", marginBottom: 2 }}>PRICE</div>
              <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 900, fontSize: "1.15rem", color: "#F97316" }}>{fmt(item.price)}</div>
            </div>
            <div style={{ flex: 1, background: "#F0FFF4", borderRadius: 12, padding: "12px 14px" }}>
              <div style={{ fontSize: "0.68rem", fontWeight: 700, color: "#22C55E", marginBottom: 2 }}>LOCATION</div>
              <div style={{ fontWeight: 700, fontSize: "0.87rem", color: "var(--txt)" }}>📍 {item.location || "KU Campus"}</div>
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
              <a href={`https://wa.me/254${item.seller_phone.replace(/^0/, "")}?text=Hi ${item.seller_name?.split(" ")[0]}! I saw your "${item.title}" on Shopmtaani for ${fmt(item.price)}. Still available? 😊`}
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
        </div>
      </div>
    </div>
  );
}

/* === CART === */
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
                  {item.image_url ? <img src={item.image_url} style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: 10 }} alt="" /> : getEmoji(item)}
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
        toast(`Welcome to Shopmtaani, ${user.name.split(" ")[0]}! 🎉`, "success");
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
          }}>Shopmtaani</div>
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
function SellerDashboard({ user, toast, onEdit, onDelete, onShareStore }) {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(null);
  const [outOfStock, setOutOfStock] = useState({});
  const [dashTab, setDashTab] = useState("listings");
  const [showQR, setShowQR] = useState(false);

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

  const stats = [
    { icon: "🛍️", label: "Total Listings", value: listings.length, color: "#6366F1", bg: "#EEF2FF" },
    { icon: "✅", label: "Active", value: activeCount, color: "#22C55E", bg: "#F0FFF4" },
    { icon: "📦", label: "Out of Stock", value: oosCount, color: "#F97316", bg: "#FFF7ED" },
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

      {/* Share Store Banner */}
      {showQR && <QRModal url={getShareableStoreLink(user.id)} title={user.name} onClose={() => setShowQR(false)} />}
      <div onClick={() => setShowQR(true)} style={{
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
          <div style={{ fontSize: "0.72rem", color: "rgba(255,255,255,0.5)", marginTop: 2 }}>Send your store link or QR to customers</div>
        </div>
        <span style={{ color: "rgba(255,255,255,0.4)", fontSize: "1.1rem" }}>›</span>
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
                      <div style={{ fontSize: "0.68rem", color: "var(--sub)", marginTop: 2 }}>📍 {item.location || "Campus"}</div>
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
function StorePage({ sellerId, sellerName, onBack, onViewItem, onWish, wishlist, toast }) {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [showQR, setShowQR] = useState(false);

  useEffect(() => {
    setLoading(true);
    api.listings.getUserListings(sellerId)
      .then(data => { setListings(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, [sellerId]);

  const handleShare = () => {
    const link = getShareableStoreLink(sellerId);
    if (navigator.share) {
      navigator.share({ title: `${sellerName}'s Store on Shopmtaani`, url: link });
    } else {
      navigator.clipboard.writeText(link).then(() => {
        setCopied(true);
        toast("Store link copied! 🔗", "success");
        setTimeout(() => setCopied(false), 2000);
      });
    }
  };

  return (
    <div className="fu" style={{ paddingBottom: 80 }}>
      {showQR && <QRModal url={getShareableStoreLink(sellerId)} title={sellerName} onClose={() => setShowQR(false)} />}
      <div style={{ background: "linear-gradient(135deg,#1A1A2E,#0F3460)", padding: "20px 16px 24px" }}>
        <button onClick={onBack} style={{
          background: "rgba(255,255,255,0.12)", border: "none", borderRadius: 10,
          padding: "7px 13px", color: "#fff", cursor: "pointer", fontSize: "0.82rem",
          fontFamily: "'Outfit',sans-serif", fontWeight: 700, marginBottom: 16
        }}>← Back</button>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{
            width: 62, height: 62, borderRadius: "50%",
            background: "linear-gradient(135deg,#F97316,#FBBF24)",
            display: "flex", alignItems: "center", justifyContent: "center",
            color: "#fff", fontWeight: 900, fontFamily: "'Outfit',sans-serif", fontSize: "1.6rem",
            border: "3px solid rgba(255,255,255,0.25)"
          }}>{(sellerName || "S")[0].toUpperCase()}</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 900, color: "#fff", fontSize: "1.1rem" }}>{sellerName}</div>
            <div style={{ color: "rgba(255,255,255,0.5)", fontSize: "0.75rem", marginTop: 3 }}>
              🏪 {loading ? "..." : listings.length} item{listings.length !== 1 ? "s" : ""} listed
            </div>
          </div>
          <div style={{ display:"flex", gap:6 }}>
            <button onClick={() => setShowQR(true)} style={{
              background:"rgba(255,255,255,0.15)", border:"none", borderRadius:12,
              padding:"9px 11px", color:"#fff", cursor:"pointer",
              fontFamily:"'Outfit',sans-serif", fontWeight:700, fontSize:"0.78rem"
            }}>📲 QR</button>
            <button onClick={handleShare} style={{
              background: copied ? "#22C55E" : "rgba(255,255,255,0.15)",
              border:"none", borderRadius:12, padding:"9px 11px",
              color:"#fff", cursor:"pointer", fontFamily:"'Outfit',sans-serif",
              fontWeight:700, fontSize:"0.78rem", transition:"background 0.2s"
            }}>{copied ? "✅" : "🔗"}</button>
          </div>
        </div>
      </div>
      <div style={{ padding: "14px 10px" }}>
        <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 800, fontSize: "0.9rem", color: "var(--txt)", marginBottom: 12 }}>🛍️ All Items</div>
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

/* === MAIN APP === */
export default function Shopmtaani() {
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
    const handler = e => { 
      e.preventDefault(); 
      setInstallPrompt(e); 
      // Show install prompt after 3 seconds, but only once per session
      // AND only if not already installed as PWA
      setTimeout(() => {
        const hasSeenPrompt = sessionStorage.getItem('installPromptShown');
        const isPWA = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;
        if (!hasSeenPrompt && !isPWA) {
          setShowInstall(true);
          sessionStorage.setItem('installPromptShown', 'true');
        }
      }, 3000);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  // Fallback: Show manual install prompt for browsers that don't support PWA
  useEffect(() => {
    const timer = setTimeout(() => {
      const hasSeenPrompt = sessionStorage.getItem('installPromptShown');
      const hasSeenFallback = sessionStorage.getItem('installFallbackShown');
      const isPWA = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;
      if (!installPrompt && !hasSeenPrompt && !hasSeenFallback && !splash && !isPWA) {
        setShowInstall(true);
        sessionStorage.setItem('installFallbackShown', 'true');
      }
    }, 10000); // 10 seconds after page load

    return () => clearTimeout(timer);
  }, [installPrompt, splash]);

  useEffect(() => {
    const storeId = getStoreIdFromURL();
    if (storeId && !splash) setStorePage({ id: storeId, name: "Seller" });
  }, [splash]);

  const handleInstall = async () => {
    if (!installPrompt) {
      // Show manual install instructions
      const instructions = `
📱 How to install Shopmtaani:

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
        showToast("Shopmtaani installed! 🎉", "success");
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
      navigator.share({ title: `${user.name}'s Store on Shopmtaani`, url: link });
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
      minHeight: "100vh", maxWidth: 480, margin: "0 auto", position: "relative", paddingBottom: 76
    }}>
      <style>{STYLES}</style>
      
      {/* URL Bar Install Prompt */}
      <URLBarPrompt />

      {/* TOP BAR */}
      <div style={{ background: "#F97316", padding: "10px 14px 11px", position: "sticky", top: 0, zIndex: 200 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
          <div style={{
            fontFamily: "'Outfit',sans-serif", fontWeight: 900, fontSize: "1.3rem",
            color: "#fff", letterSpacing: "-0.03em", display: "flex", alignItems: "center", gap: 8
          }}>
            <KKLogo size={32} showBadge={false} onClick={closeStore} />
            <span style={{ fontSize: "1.1rem" }}>Shopmtaani</span>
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
          onWish={toggleWish} wishlist={wishlist} toast={showToast} />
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
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, padding: "0 2px" }}>
              <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 900, fontSize: "0.98rem", color: "var(--txt)" }}>
                {nearMe ? "📍 Near You" : cat === "all" ? "🛒 All Listings" : `${CATS.find(c => c.id === cat)?.emoji} ${CATS.find(c => c.id === cat)?.label}`}
              </div>
              <div style={{ fontSize: "0.75rem", color: "var(--sub)", fontWeight: 600 }}>
                {loading ? "loading..." : error ? "error" : `${displayListings.length} items${nearMe ? " · 📍 Near you" : ""}`}
              </div>
            </div>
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
            {loading && (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                {[...Array(6)].map((_, i) => <SkeletonCard key={i} />)}
              </div>
            )}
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
            {!loading && !error && displayListings.length > 0 && (
              <div>
                {displayListings.slice(0, 1).map((item) => {
                  const color = CC[item.category] || "#F97316";
                  const emoji = getEmoji(item);
                  return (
                    <div key={item.id} className="card" onClick={() => setSelected(item)} style={{
                      background: "var(--card)", borderRadius: 16, overflow: "hidden", cursor: "pointer",
                      border: "1px solid var(--border)", marginBottom: 10,
                      boxShadow: "0 4px 16px rgba(0,0,0,0.08)",
                      animation: "fadeUp 0.38s cubic-bezier(0.22,1,0.36,1) both"
                    }}>
                      <div style={{
                        height: 180, background: `linear-gradient(135deg,${color}25,${color}08)`,
                        display: "flex", alignItems: "center", justifyContent: "center", position: "relative"
                      }}>
                        {item.image_url
                          ? <img src={item.image_url} alt={item.title} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                          : <span style={{ fontSize: "5rem" }}>{emoji}</span>
                        }
                        <div style={{
                          position: "absolute", top: 10, left: 10, background: color,
                          color: "#fff", borderRadius: 99, padding: "3px 10px", fontSize: "0.65rem", fontWeight: 800
                        }}>{CATS.find(c => c.id === item.category)?.emoji} {item.category}</div>
                        <button onClick={e => { e.stopPropagation(); toggleWish(item); }} style={{
                          position: "absolute", top: 10, right: 10, background: "rgba(0,0,0,0.15)",
                          border: "none", borderRadius: "50%", width: 32, height: 32,
                          display: "flex", alignItems: "center", justifyContent: "center",
                          fontSize: "1rem", cursor: "pointer"
                        }}>{wishlist.find(w => w.id === item.id) ? "❤️" : "🤍"}</button>
                        <div style={{
                          position: "absolute", bottom: 10, left: 10, background: "#1D9E75",
                          color: "#fff", borderRadius: 99, padding: "2px 9px", fontSize: "0.6rem", fontWeight: 800
                        }}>✨ Latest</div>
                      </div>
                      <div style={{ padding: "12px 14px 14px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                        <div style={{ flex: 1, minWidth: 0, marginRight: 10 }}>
                          <div style={{ fontWeight: 700, fontSize: "0.95rem", color: "var(--txt)", marginBottom: 3 }}>{item.title}</div>
                          <div style={{ fontSize: "0.72rem", color: "var(--sub)" }}>📍 {item.location || "Campus"} · 🏪 {item.seller_name}</div>
                        </div>
                        <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 900, fontSize: "1.1rem", color: "#F97316", flexShrink: 0 }}>
                          {fmt(item.price)}
                        </div>
                      </div>
                    </div>
                  );
                })}
                {displayListings.length > 1 && (
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                    {displayListings.slice(1).map((item, i) => (
                      <ProductCard key={item.id} item={item} delay={i * 0.035}
                        onClick={setSelected} onWish={toggleWish}
                        wished={!!wishlist.find(w => w.id === item.id)}
                        onViewStore={viewStore} />
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* WISHLIST */}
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
                  <div style={{ marginTop: 6, background: "rgba(255,255,255,0.2)", display: "inline-block", borderRadius: 99, padding: "2px 10px", fontSize: "0.7rem", color: "#fff", fontWeight: 700 }}>🏪 Shopmtaani Seller</div>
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
              <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 900, fontSize: "1.2rem", color: "var(--txt)", marginBottom: 6 }}>Join Shopmtaani</div>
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
          width: "100%", maxWidth: 480, background: "var(--card)", borderTop: "1px solid var(--border)",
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
              onClick={() => t.id === "sell" ? setShowPost(true) : t.id === "search" ? setNavTab("home") : setNavTab(t.id)}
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
