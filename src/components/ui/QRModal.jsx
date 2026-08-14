import { useState, useEffect, useRef } from "react";

/** @component QRModal — generates a scannable QR code for a seller store URL */
export function QRModal({ url, title, onClose }) {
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
          text: url,
          width: size,
          height: size,
          colorDark: "#1A1A2E",
          colorLight: "#ffffff",
          correctLevel: window.QRCode?.CorrectLevel?.H,
        });
        setReady(true);
      }
    };
    if (window.QRCode) {
      generate();
      return;
    }
    if (existing) {
      existing.onload = generate;
      return;
    }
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
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <>
      <div
        onClick={onClose}
        style={{
          position: "fixed",
          inset: 0,
          background: "rgba(0,0,0,0.6)",
          zIndex: 9998,
          backdropFilter: "blur(4px)",
        }}
      />
      <div
        style={{
          position: "fixed",
          top: "50%",
          left: "50%",
          transform: "translate(-50%,-50%)",
          zIndex: 9999,
          width: "calc(100% - 32px)",
          maxWidth: 340,
          maxHeight: "calc(100vh - 40px)",
          overflowY: "auto",
          background: "var(--card)",
          borderRadius: 22,
          padding: "18px 16px 16px",
          boxShadow: "0 20px 60px rgba(0,0,0,0.35)",
          animation: "installSlide 0.3s cubic-bezier(0.22,1,0.36,1) both",
        }}
      >
        <button
          onClick={onClose}
          style={{
            position: "absolute",
            top: 12,
            right: 12,
            background: "var(--bg)",
            border: "none",
            borderRadius: "50%",
            width: 28,
            height: 28,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
            color: "var(--sub)",
            fontSize: "0.85rem",
            zIndex: 1,
          }}
        >
          ✕
        </button>
        <div style={{ textAlign: "center", marginBottom: 10 }}>
          <div style={{ fontSize: "1.3rem", marginBottom: 3 }}>📲</div>
          <div
            style={{
              fontFamily: "'Outfit',sans-serif",
              fontWeight: 900,
              fontSize: "0.95rem",
              color: "var(--txt)",
              paddingRight: 30,
            }}
          >
            {(title && !title.includes("@") ? title : title?.split("@")[0])}'s Store
          </div>
          <div style={{ fontSize: "0.7rem", color: "var(--sub)", marginTop: 2 }}>
            Scan to view this store on ShopmTaani
          </div>
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            background: "#fff",
            borderRadius: 14,
            padding: 12,
            marginBottom: 10,
            border: "2px solid var(--border)",
          }}
        >
          {!ready && (
            <div style={{ color: "#888", fontSize: "0.8rem", padding: "60px 0" }}>Generating QR...</div>
          )}
          <div ref={canvasRef} style={{ display: ready ? "block" : "none", maxWidth: "100%" }} />
        </div>
        <div
          style={{
            fontSize: "0.62rem",
            color: "var(--sub)",
            textAlign: "center",
            marginBottom: 10,
            wordBreak: "break-all",
            padding: "0 4px",
          }}
        >
          🔗 {url.length > 48 ? url.slice(0, 48) + "…" : url}
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button
            onClick={handleCopy}
            style={{
              flex: 1,
              background: copied ? "#F0FFF4" : "var(--bg)",
              border: "1px solid var(--border)",
              borderRadius: 12,
              padding: "10px 6px",
              cursor: "pointer",
              fontFamily: "'Outfit',sans-serif",
              fontWeight: 700,
              fontSize: "0.78rem",
              color: copied ? "#22C55E" : "var(--txt)",
              transition: "all 0.2s",
            }}
          >
            {copied ? "✅ Copied!" : "📋 Copy Link"}
          </button>
          <button
            onClick={handleDownload}
            style={{
              flex: 1,
              background: "linear-gradient(135deg,#1A1A2E,#0F3460)",
              border: "none",
              borderRadius: 12,
              padding: "10px 6px",
              cursor: "pointer",
              fontFamily: "'Outfit',sans-serif",
              fontWeight: 700,
              fontSize: "0.78rem",
              color: "#fff",
            }}
          >
            ⬇️ Save QR
          </button>
        </div>
      </div>
    </>
  );
}
