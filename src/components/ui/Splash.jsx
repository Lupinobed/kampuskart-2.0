import { useState, useEffect } from "react";
import KKLogo from "../../KKLogo.jsx";

export function Splash({ done }) {
  const [out, setOut] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setOut(true), 1800);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    if (out) setTimeout(done, 350);
  }, [out, done]);

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        background: "linear-gradient(135deg,#0F0F0F,#1a1a2e)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        animation: out ? "splashOut 0.35s ease forwards" : "none",
      }}
    >
      <div style={{ animation: "logoIn 0.7s cubic-bezier(0.22,1,0.36,1) both", textAlign: "center" }}>
        <div style={{ marginBottom: 12, display: "flex", justifyContent: "center" }}>
          <KKLogo size={120} showBadge={false} />
        </div>
        <div
          style={{
            fontFamily: "'Outfit',sans-serif",
            fontWeight: 900,
            fontSize: "2.8rem",
            letterSpacing: "-0.04em",
            background: "linear-gradient(135deg,#F97316,#FBBF24)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
          }}
        >
          ShopmTaani
        </div>
        <div style={{ color: "rgba(255,255,255,0.45)", fontSize: "0.88rem", marginTop: 8 }}>
          🎓 Your Campus & Mtaa Marketplace
        </div>
      </div>
      <div style={{ position: "absolute", bottom: 56, display: "flex", gap: 6 }}>
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            style={{
              width: 6,
              height: 6,
              borderRadius: "50%",
              background: i === 1 ? "#F97316" : "rgba(255,255,255,0.25)",
              animation: `pulse 1.2s ${i * 0.2}s infinite`,
            }}
          />
        ))}
      </div>
    </div>
  );
}
