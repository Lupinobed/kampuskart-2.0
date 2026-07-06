// ============================================================
// helpers.js — Constants, category definitions, utility functions
// ============================================================

// ============================================================
// SECTION 2: CONSTANTS & HELPERS
// ============================================================
export const CATS = [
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

export const CC = { fashion: "#EC4899", phones: "#6366F1", laptops: "#0EA5E9", food: "#22C55E", household: "#EAB308", books: "#8B5CF6", services: "#14B8A6", snacks: "#F43F5E", all: "#F97316" };

export const BANNERS = [
  { bg: "linear-gradient(135deg,#1A1A2E,#0F3460)", title: "Welcome to ShopmTaani ⚡", sub: "Buy & sell anything around campus", emoji: "🔥", accent: "#F97316" },
  { bg: "linear-gradient(135deg,#064E3B,#065F46)", title: "Campus Food 🍲", sub: "Fresh meals delivered daily", emoji: "🍽️", accent: "#34D399" },
  { bg: "linear-gradient(135deg,#1E1B4B,#312E81)", title: "Tech Deals 📱", sub: "Phones & laptops at student prices", emoji: "💻", accent: "#A5B4FC" },
];

export const fmt = n => `KSh ${Number(n).toLocaleString()}`;

/* === QR CODE MODAL === */
/** Displays a scannable QR code for a seller store link */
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


export function getEmoji(item) {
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
export function getStoreIdFromURL() {
  const params = new URLSearchParams(window.location.search);
  return params.get("store");
}
export function setStoreURL(userId) {
  const url = new URL(window.location.href);
  if (userId) url.searchParams.set("store", userId);
  else url.searchParams.delete("store");
  window.history.pushState({}, "", url.toString());
}
export function getShareableStoreLink(userId) {
  const url = new URL(window.location.href);
