// Shared UI styling constants and utilities

export const inputStyles = {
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

export const inputStylesCompact = {
  ...inputStyles,
  padding: "11px 14px",
  boxSizing: "border-box",
};

export const modalOverlayStyles = {
  position: "fixed",
  inset: 0,
  background: "rgba(0,0,0,0.6)",
  zIndex: 500,
  display: "flex",
  alignItems: "flex-end",
  backdropFilter: "blur(5px)",
};

export const modalContentStyles = {
  background: "var(--card)",
  borderRadius: "22px 22px 0 0",
  width: "100%",
  maxWidth: 430,
  margin: "0 auto",
  animation: "slideUp 0.32s cubic-bezier(0.22,1,0.36,1)",
};

export const modalHandleStyles = {
  width: 40,
  height: 4,
  background: "var(--border)",
  borderRadius: 99,
  margin: "14px auto 0",
};

export const primaryButtonStyles = {
  background: "linear-gradient(135deg,#F97316,#FB923C)",
  color: "#fff",
  border: "none",
  borderRadius: 14,
  padding: "14px",
  fontFamily: "'Outfit',sans-serif",
  fontWeight: 800,
  fontSize: "0.95rem",
  cursor: "pointer",
  boxShadow: "0 4px 14px rgba(249,115,22,0.3)",
  transition: "background 0.25s",
};

export const secondaryButtonStyles = {
  background: "var(--bg)",
  border: "1px solid var(--border)",
  borderRadius: 12,
  padding: "11px",
  cursor: "pointer",
  fontFamily: "'Outfit',sans-serif",
  fontWeight: 700,
  fontSize: "0.78rem",
  color: "var(--txt)",
  transition: "all 0.2s",
};

export const errorBoxStyles = {
  background: "#FFF0ED",
  color: "#EF4444",
  borderRadius: 10,
  padding: "10px 14px",
  marginBottom: 12,
  fontSize: "0.83rem",
  fontWeight: 600,
};

export const getCategoryColor = (category) => {
  const colors = {
    fashion: "#EC4899",
    phones: "#6366F1",
    laptops: "#0EA5E9",
    food: "#22C55E",
    household: "#EAB308",
    books: "#8B5CF6",
    services: "#14B8A6",
    snacks: "#F43F5E",
    all: "#F97316",
  };
  return colors[category] || "#F97316";
};

export const getCategoryGradient = (category) => {
  const color = getCategoryColor(category);
  return `linear-gradient(135deg,${color}22,${color}06)`;
};
