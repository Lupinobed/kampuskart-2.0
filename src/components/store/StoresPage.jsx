import { useState, useEffect } from "react";
import { api } from "../../api/index.js";

export function StoresPage({ onVisitStore, toast }) {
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
      const data = await api.listings.getAll();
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
                    <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 800, color: "var(--txt)", fontSize: "0.95rem", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{store.name}</div>
                    <div style={{ fontSize: "0.72rem", color: "var(--sub)", marginTop: 3, display: "flex", gap: 8, alignItems: "center" }}>
                      <span>🛍️ {store.count} item{store.count !== 1 ? "s" : ""}</span>
                      {cats.length > 0 && (
                        <>
                          <span>·</span>
                          <span>{cats.map(c => c).join(", ")}</span>
                        </>
                      )}
                    </div>
                  </div>
                  {/* Arrow */}
                  <div style={{ color: "var(--sub)", fontSize: "1rem" }}>→</div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
