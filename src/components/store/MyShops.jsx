import { useState, useEffect, useRef, useCallback } from "react";
export function MyShops({ onVisitStore }) {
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
