import { useState, useEffect } from "react";

export function InstallPrompt({ onInstall, onDismiss, hasNativeInstall }) {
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
      <div
        onClick={onDismiss}
        style={{
          position: "fixed",
          inset: 0,
          background: "rgba(0,0,0,0.5)",
          zIndex: 9998,
        }}
      />
      <div
        style={{
          position: "fixed",
          top: "50%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          width: isMobile ? "calc(100% - 32px)" : "calc(100% - 40px)",
          maxWidth: isMobile ? "380px" : "400px",
          maxHeight: "calc(100vh - 40px)",
          overflowY: "auto",
          zIndex: 9999,
          borderRadius: isMobile ? "16px" : "20px",
          animation: "installSlide 0.4s cubic-bezier(0.22,1,0.36,1) both",
        }}
      >
        <div
          style={{
            background: "#1A1A2E",
            borderRadius: isMobile ? "16px" : "20px",
            padding: isMobile ? "16px 18px" : "20px 22px",
            boxShadow: "0 8px 32px rgba(0,0,0,0.4)",
            border: "2px solid rgba(249,115,22,0.4)",
            position: "relative",
          }}
        >
          <button
            onClick={onDismiss}
            style={{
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
              transition: "color 0.2s",
            }}
          >
            ✕
          </button>

          <div
            style={{
              textAlign: "center",
              marginBottom: isMobile ? "12px" : "16px",
              paddingRight: isMobile ? "20px" : "0",
            }}
          >
            <div
              style={{
                fontSize: isMobile ? "2.5rem" : "3rem",
                marginBottom: isMobile ? "6px" : "8px",
                animation: "cartBump 0.6s ease",
              }}
            >
              🛒
            </div>
            <div
              style={{
                fontFamily: "'Outfit',sans-serif",
                fontWeight: 900,
                color: "#fff",
                fontSize: isMobile ? "1rem" : "1.1rem",
                lineHeight: 1.2,
              }}
            >
              Install ShopmTaani
            </div>
            <div
              style={{
                fontSize: isMobile ? "0.75rem" : "0.8rem",
                color: "rgba(255,255,255,0.6)",
                marginTop: 4,
                lineHeight: 1.3,
              }}
            >
              {hasNativeInstall ? "Add to home screen for quick access" : "Add this app to your home screen"}
            </div>
          </div>

          <div style={{ display: "flex", gap: isMobile ? "8px" : "10px" }}>
            <button
              onClick={onDismiss}
              style={{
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
                transition: "background 0.2s",
              }}
            >
              Later
            </button>
            <button
              onClick={onInstall}
              style={{
                flex: 1,
                background: hasNativeInstall
                  ? "linear-gradient(135deg,#F97316,#FB923C)"
                  : "linear-gradient(135deg,#6366F1,#8B5CF6)",
                border: "none",
                color: "#fff",
                borderRadius: isMobile ? "10px" : "12px",
                padding: isMobile ? "10px 12px" : "12px 16px",
                cursor: "pointer",
                fontFamily: "'Outfit',sans-serif",
                fontWeight: 800,
                fontSize: isMobile ? "0.8rem" : "0.85rem",
                boxShadow: hasNativeInstall
                  ? "0 4px 16px rgba(249,115,22,0.4)"
                  : "0 4px 16px rgba(99,102,241,0.4)",
                transition: "transform 0.2s",
              }}
            >
              {hasNativeInstall ? "Install Now" : "Learn How"}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
