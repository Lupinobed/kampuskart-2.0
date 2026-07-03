import { useState, useEffect, useRef, useCallback } from "react";
import KKLogo from "../KKLogo.jsx";

export function Splash({ done }) {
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
