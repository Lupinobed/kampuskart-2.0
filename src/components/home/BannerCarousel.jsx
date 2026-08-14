import { useState, useEffect, useRef } from "react";
import { BANNERS } from "../../lib/constants.js";

export function BannerCarousel() {
  const [idx, setIdx] = useState(0);
  const ref = useRef();
  useEffect(() => {
    const t = setInterval(() => setIdx((i) => (i + 1) % BANNERS.length), 3200);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (ref.current) ref.current.scrollTo({ left: idx * ref.current.offsetWidth, behavior: "smooth" });
  }, [idx]);

  return (
    <div style={{ margin: "10px 10px 0", borderRadius: 16, overflow: "hidden", position: "relative" }}>
      <div ref={ref} style={{ display: "flex", overflowX: "hidden" }}>
        {BANNERS.map((b, i) => (
          <div
            key={i}
            style={{
              minWidth: "100%",
              background: b.bg,
              padding: "20px 22px",
              display: "flex",
              alignItems: "center",
              gap: 16,
              minHeight: 100,
            }}
          >
            <span style={{ fontSize: "2.6rem", filter: `drop-shadow(0 0 10px ${b.accent}80)` }}>{b.emoji}</span>
            <div>
              <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 900, color: "#fff", fontSize: "1.05rem" }}>
                {b.title}
              </div>
              <div style={{ color: b.accent, fontSize: "0.77rem", fontWeight: 500, marginTop: 3 }}>{b.sub}</div>
            </div>
          </div>
        ))}
      </div>
      <div style={{ position: "absolute", bottom: 8, right: 12, display: "flex", gap: 4 }}>
        {BANNERS.map((_, i) => (
          <div
            key={i}
            onClick={() => setIdx(i)}
            style={{
              width: i === idx ? 18 : 5,
              height: 5,
              borderRadius: 99,
              background: i === idx ? "#fff" : "rgba(255,255,255,0.3)",
              transition: "all 0.3s",
              cursor: "pointer",
            }}
          />
        ))}
      </div>
    </div>
  );
}
