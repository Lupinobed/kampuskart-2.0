import { useRef } from "react";
import { api } from "../../api/index.js";

export function ImageUploader({ value, onChange, uploading, setUploading, toast }) {
  const fileRef = useRef();
  const handleFile = async (file) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast("Please select an image file", "error");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast("Image must be under 5MB", "error");
      return;
    }
    setUploading(true);
    try {
      const url = await api.upload.image(file);
      onChange(url);
    } catch (e) {
      toast(e.message, "error");
    }
    setUploading(false);
  };
  return (
    <div>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        style={{ display: "none" }}
        onChange={(e) => handleFile(e.target.files[0])}
      />
      <div
        className={`img-upload-zone${value ? " has-img" : ""}`}
        onClick={() => fileRef.current.click()}
        style={{ position: "relative", overflow: "hidden", minHeight: 110 }}
      >
        {uploading ? (
          <div style={{ padding: "24px 0", color: "var(--sub)", fontSize: "0.85rem" }}>⏳ Uploading image...</div>
        ) : value ? (
          <>
            <img src={value} alt="Preview" style={{ width: "100%", maxHeight: 160, objectFit: "cover", borderRadius: 10 }} />
            <div style={{ marginTop: 8, fontSize: "0.75rem", color: "#22C55E", fontWeight: 700 }}>
              ✅ Image added — tap to change
            </div>
          </>
        ) : (
          <>
            <div style={{ fontSize: "2rem", marginBottom: 6 }}>📷</div>
            <div style={{ fontWeight: 700, fontSize: "0.85rem", color: "var(--txt)" }}>
              Add a photo <span style={{ color: "#EF4444" }}>*</span>
            </div>
            <div style={{ fontSize: "0.72rem", color: "var(--sub)", marginTop: 3 }}>
              Tap to upload · JPG, PNG, WEBP · max 5MB
            </div>
          </>
        )}
      </div>
    </div>
  );
}
