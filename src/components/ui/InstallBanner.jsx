import KKLogo from "../../KKLogo.jsx";

export function InstallBanner({ onInstall, onDismiss }) {
  return (
    <div
      style={{
        position: "sticky",
        top: 0,
        zIndex: 300,
        width: "100%",
        background: "#1A1A2E",
        borderBottom: "1px solid rgba(249,115,22,0.4)",
        padding: "10px 14px",
        display: "flex",
        alignItems: "center",
        gap: 10,
        animation: "fadeDown 0.35s cubic-bezier(0.22,1,0.36,1) both",
      }}
    >
      <div
        style={{
          width: 38,
          height: 38,
          borderRadius: 10,
          flexShrink: 0,
          overflow: "hidden",
          background: "#F97316",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <KKLogo size={28} showBadge={false} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontFamily: "'Outfit',sans-serif", fontWeight: 800, color: "#fff", fontSize: "0.82rem" }}>
          Install ShopmTaani
        </div>
        <div style={{ fontSize: "0.68rem", color: "rgba(255,255,255,0.5)", marginTop: 1 }}>
          Add to home screen for the best experience
        </div>
      </div>
      <button
        onClick={onInstall}
        style={{
          background: "#F97316",
          border: "none",
          borderRadius: 20,
          padding: "7px 14px",
          color: "#fff",
          fontFamily: "'Outfit',sans-serif",
          fontWeight: 800,
          fontSize: "0.75rem",
          cursor: "pointer",
          flexShrink: 0,
          whiteSpace: "nowrap",
        }}
      >
        Install
      </button>
      <button
        onClick={onDismiss}
        style={{
          background: "rgba(255,255,255,0.1)",
          border: "none",
          borderRadius: "50%",
          width: 28,
          height: 28,
          color: "rgba(255,255,255,0.6)",
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: "0.8rem",
          flexShrink: 0,
        }}
      >
        ✕
      </button>
    </div>
  );
}
