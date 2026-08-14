import { useState } from "react";
import { api } from "../../api/index.js";

export function AuthSheet({ onClose, onAuth, toast }) {
  const [tab, setTab] = useState("login");
  const [f, setF] = useState({ name: "", email: "", pass: "", phone: "" });
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const go = async () => {
    setErr("");
    setLoading(true);
    try {
      if (tab === "login") {
        const user = await api.auth.login({ email: f.email, password: f.pass });
        onAuth(user);
        toast(`Welcome back, ${user.name.split(" ")[0]}! 🎉`, "success");
      } else {
        if (!f.name || !f.email || !f.pass) {
          setErr("Please fill all fields");
          setLoading(false);
          return;
        }
        const user = await api.auth.register({ name: f.name, email: f.email, password: f.pass, phone: f.phone });
        onAuth(user);
        toast(`Welcome to ShopmTaani, ${user.name.split(" ")[0]}! 🎉`, "success");
      }
      onClose();
    } catch (e) {
      setErr(e.message);
    }
    setLoading(false);
  };

  const inp = {
    width: "100%",
    background: "var(--bg)",
    border: "1.5px solid var(--border)",
    borderRadius: 12,
    padding: "12px 14px",
    fontSize: "0.88rem",
    fontFamily: "'Plus Jakarta Sans',sans-serif",
    color: "var(--txt)",
    outline: "none",
    marginBottom: 10,
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.6)",
        zIndex: 600,
        display: "flex",
        alignItems: "flex-end",
        backdropFilter: "blur(6px)",
      }}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: "var(--card)",
          borderRadius: "22px 22px 0 0",
          width: "100%",
          maxWidth: 430,
          margin: "0 auto",
          padding: "20px 22px 32px",
          animation: "slideUp 0.32s cubic-bezier(0.22,1,0.36,1)",
        }}
      >
        <div style={{ width: 40, height: 4, background: "var(--border)", borderRadius: 99, margin: "0 auto 18px" }} />
        <div style={{ textAlign: "center", marginBottom: 20 }}>
          <div style={{ fontSize: "2.2rem", marginBottom: 6 }}>🛒</div>
          <div
            style={{
              fontFamily: "'Outfit',sans-serif",
              fontWeight: 900,
              fontSize: "1.25rem",
              background: "linear-gradient(135deg,#F97316,#FBBF24)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
            }}
          >
            ShopmTaani
          </div>
          <div style={{ fontSize: "0.78rem", color: "var(--sub)", marginTop: 3 }}>KU's #1 Student Marketplace</div>
        </div>
        <div style={{ display: "flex", background: "var(--bg)", borderRadius: 12, padding: 3, marginBottom: 18 }}>
          {["login", "register"].map((t) => (
            <button
              key={t}
              onClick={() => {
                setTab(t);
                setErr("");
              }}
              style={{
                flex: 1,
                background: tab === t ? "var(--card)" : "transparent",
                border: "none",
                borderRadius: 9,
                padding: "9px",
                fontFamily: "'Outfit',sans-serif",
                fontWeight: 700,
                fontSize: "0.85rem",
                color: tab === t ? "var(--txt)" : "var(--sub)",
                cursor: "pointer",
                transition: "all 0.15s",
                boxShadow: tab === t ? "0 1px 6px rgba(0,0,0,0.09)" : "none",
              }}
            >
              {t === "login" ? "Sign In" : "Register"}
            </button>
          ))}
        </div>
        {err && (
          <div
            style={{
              background: "#FFF0ED",
              color: "#EF4444",
              borderRadius: 10,
              padding: "10px 14px",
              marginBottom: 12,
              fontSize: "0.83rem",
              fontWeight: 600,
            }}
          >
            {err}
          </div>
        )}
        {tab === "register" && (
          <input style={inp} placeholder="Full Name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        )}
        <input
          style={inp}
          placeholder="Email address"
          type="email"
          value={f.email}
          onChange={(e) => setF({ ...f, email: e.target.value })}
        />
        {tab === "register" && (
          <input
            style={inp}
            placeholder="Phone (07XXXXXXXX)"
            value={f.phone}
            onChange={(e) => setF({ ...f, phone: e.target.value })}
          />
        )}
        <input
          style={inp}
          placeholder="Password"
          type="password"
          value={f.pass}
          onChange={(e) => setF({ ...f, pass: e.target.value })}
        />
        <button
          onClick={go}
          disabled={loading}
          style={{
            width: "100%",
            background: loading ? "var(--sub)" : "linear-gradient(135deg,#F97316,#FB923C)",
            color: "#fff",
            border: "none",
            borderRadius: 14,
            padding: "14px",
            fontFamily: "'Outfit',sans-serif",
            fontWeight: 800,
            fontSize: "0.95rem",
            cursor: "pointer",
            boxShadow: loading ? "none" : "0 6px 20px rgba(249,115,22,0.3)",
          }}
        >
          {loading ? "⏳ Please wait..." : tab === "login" ? "Sign In →" : "Create Account 🚀"}
        </button>
      </div>
    </div>
  );
}
