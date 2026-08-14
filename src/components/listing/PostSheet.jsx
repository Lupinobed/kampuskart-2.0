import { useState } from "react";
import { api } from "../../api/index.js";
import { CATS } from "../../lib/constants.js";
import { ImageUploader } from "./ImageUploader.jsx";

export function PostSheet({ onClose, onPost, user, toast, editItem = null }) {
  const [f, setF] = useState({
    title: editItem?.title || "",
    description: editItem?.description || "",
    price: editItem?.price || "",
    category: editItem?.category || "fashion",
    location: editItem?.location || "",
    image_url: editItem?.image_url || "",
  });
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState("");

  if (!user) {
    toast("Sign in to post a listing", "info");
    onClose();
    return null;
  }

  const go = async () => {
    if (!f.title || !f.price) {
      setErr("Title and price are required");
      return;
    }
    const priceNum = parseFloat(f.price);
    if (isNaN(priceNum) || priceNum < 1) {
      setErr("Price must be at least KSh 1");
      return;
    }
    if (priceNum > 10000000) {
      setErr("Price cannot exceed KSh 10,000,000");
      return;
    }
    const sanitize = (s) => (s || "").replace(/<[^>]*>/g, "").replace(/[<>]/g, "").trim();
    f.title = sanitize(f.title);
    f.description = sanitize(f.description);
    if (!f.image_url) {
      setErr("Please add a photo of your item");
      return;
    }
    setLoading(true);
    setErr("");
    try {
      if (editItem) {
        const updated = await api.listings.update(editItem.id, {
          title: f.title,
          description: f.description,
          price: parseFloat(f.price),
          category: f.category,
          location: f.location,
          image_url: f.image_url,
        });
        onPost(updated, true);
        toast("Listing updated! ✅", "success");
      } else {
        const listing = await api.listings.create({
          title: f.title,
          description: f.description,
          price: parseFloat(f.price),
          category: f.category,
          location: f.location,
          image_url: f.image_url,
          seller_id: user.id,
          seller_name: user.name,
          seller_phone: user.phone || null,
        });
        onPost(listing, false);
        toast("Listing posted! 🎉", "success");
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
    padding: "11px 14px",
    fontSize: "0.88rem",
    fontFamily: "'Plus Jakarta Sans',sans-serif",
    color: "var(--txt)",
    outline: "none",
    marginBottom: 10,
    boxSizing: "border-box",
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
          maxHeight: "92vh",
          overflowY: "auto",
          animation: "slideUp 0.32s cubic-bezier(0.22,1,0.36,1)",
        }}
      >
        <div style={{ width: 40, height: 4, background: "var(--border)", borderRadius: 99, margin: "0 auto 18px" }} />
        <div
          style={{
            fontFamily: "'Outfit',sans-serif",
            fontWeight: 900,
            fontSize: "1.1rem",
            color: "var(--txt)",
            marginBottom: 16,
          }}
        >
          {editItem ? "✏️ Edit Listing" : "📝 Post a Listing"}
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
        <div style={{ marginBottom: 10 }}>
          <ImageUploader
            value={f.image_url}
            onChange={(url) => setF({ ...f, image_url: url })}
            uploading={uploading}
            setUploading={setUploading}
            toast={toast}
          />
        </div>
        <input
          style={inp}
          placeholder="What are you selling?"
          value={f.title}
          onChange={(e) => setF({ ...f, title: e.target.value })}
        />
        <textarea
          style={{ ...inp, minHeight: 72, resize: "vertical" }}
          placeholder="Description..."
          value={f.description}
          onChange={(e) => setF({ ...f, description: e.target.value })}
        />
        <div style={{ display: "flex", gap: 10 }}>
          <input
            style={{ ...inp, flex: 1 }}
            type="number"
            placeholder="Price (KSh)"
            value={f.price}
            onChange={(e) => setF({ ...f, price: e.target.value })}
          />
          <select style={{ ...inp, flex: 1 }} value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>
            {CATS.filter((c) => c.id !== "all").map((c) => (
              <option key={c.id} value={c.id}>
                {c.emoji} {c.label}
              </option>
            ))}
          </select>
        </div>
        <input
          style={inp}
          placeholder="📍 Location (Hostel C, Library...)"
          value={f.location}
          onChange={(e) => setF({ ...f, location: e.target.value })}
        />
        <button
          onClick={go}
          disabled={loading || uploading}
          style={{
            width: "100%",
            background: loading || uploading ? "var(--sub)" : "linear-gradient(135deg,#F97316,#FBBF24)",
            color: "#fff",
            border: "none",
            borderRadius: 14,
            padding: "14px",
            fontFamily: "'Outfit',sans-serif",
            fontWeight: 900,
            fontSize: "0.95rem",
            cursor: "pointer",
          }}
        >
          {loading ? "Saving... ⏳" : uploading ? "Uploading photo... ⏳" : editItem ? "Save Changes ✅" : "Post Now 🚀"}
        </button>
      </div>
    </div>
  );
}
