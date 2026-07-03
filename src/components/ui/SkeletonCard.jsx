import { useState, useEffect, useRef, useCallback } from "react";

export function SkeletonCard() {
  return (
    <div style={{ background: "var(--card)", borderRadius: 14, overflow: "hidden", border: "1px solid var(--border)" }}>
      <div className="shimmer" style={{ height: 130 }} />
      <div style={{ padding: 10 }}>
        <div className="shimmer" style={{ height: 11, borderRadius: 6, marginBottom: 7, width: "75%" }} />
        <div className="shimmer" style={{ height: 11, borderRadius: 6, marginBottom: 7, width: "50%" }} />
        <div className="shimmer" style={{ height: 15, borderRadius: 6, width: "40%" }} />
      </div>
    </div>
  );
}
