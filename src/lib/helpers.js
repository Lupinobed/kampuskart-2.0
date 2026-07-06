export const CATS = [
  { id: "all", label: "All", emoji: "🛒", color: "#F97316" },
  { id: "fashion", label: "Fashion", emoji: "👗", color: "#EC4899" },
  { id: "phones", label: "Phones", emoji: "📱", color: "#6366F1" },
  { id: "laptops", label: "Laptops", emoji: "💻", color: "#0EA5E9" },
  { id: "food", label: "Food", emoji: "🍲", color: "#22C55E" },
  { id: "household", label: "Household", emoji: "🏠", color: "#EAB308" },
  { id: "books", label: "Books", emoji: "📚", color: "#8B5CF6" },
  { id: "services", label: "Services", emoji: "⚙️", color: "#14B8A6" },
  { id: "snacks", label: "Snacks", emoji: "🍿", color: "#F43F5E" },
];
export const CC = { fashion: "#EC4899", phones: "#6366F1", laptops: "#0EA5E9", food: "#22C55E", household: "#EAB308", books: "#8B5CF6", services: "#14B8A6", snacks: "#F43F5E", all: "#F97316" };
export const BANNERS = [
  { bg: "linear-gradient(135deg,#1A1A2E,#0F3460)", title: "Welcome to ShopmTaani ⚡", sub: "Buy & sell anything around campus", emoji: "🔥", accent: "#F97316" },
  { bg: "linear-gradient(135deg,#064E3B,#065F46)", title: "Campus Food 🍲", sub: "Fresh meals delivered daily", emoji: "🍽️", accent: "#34D399" },
  { bg: "linear-gradient(135deg,#1E1B4B,#312E81)", title: "Tech Deals 📱", sub: "Phones & laptops at student prices", emoji: "💻", accent: "#A5B4FC" },
];
export const fmt = n => `KSh ${Number(n).toLocaleString()}`;
export function getEmoji(item) {
  const t = (item.title || "").toLowerCase();
  if (t.includes("phone") || t.includes("samsung") || t.includes("iphone")) return "📱";
  if (t.includes("laptop") || t.includes("macbook") || t.includes("computer")) return "💻";
  if (t.includes("food") || t.includes("meal") || t.includes("rice") || t.includes("ugali")) return "🍲";
  if (t.includes("shoe") || t.includes("sneaker")) return "👟";
  if (t.includes("book") || t.includes("notes")) return "📚";
  if (t.includes("cloth") || t.includes("shirt") || t.includes("dress") || t.includes("jean")) return "👗";
  if (t.includes("snack") || t.includes("juice") || t.includes("chips")) return "🍿";
  if (t.includes("service") || t.includes("repair") || t.includes("fix")) return "⚙️";
  const e = { fashion:"👗", phones:"📱", laptops:"💻", food:"🍲", household:"🏠", books:"📚", services:"⚙️", snacks:"🍿" };
  return e[item.category] || "🛍️";
}
export function getStoreIdFromURL() { return new URLSearchParams(window.location.search).get("store"); }
export function getShareableStoreLink(id) { return `${window.location.origin}${window.location.pathname}?store=${id}`; }
export function setStoreURL(userId) {
  const url = new URL(window.location.href);
  if (userId) url.searchParams.set("store", userId);
  else url.searchParams.delete("store");
  window.history.pushState({}, "", url.toString());
}
export function shuffleArray(arr) {
  const a = [...arr];
  for (let i = a.length-1; i>0; i--) { const j = Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; }
  return a;
}
export function sanitize(str) { return (str||"").replace(/<[^>]*>/g,"").replace(/[<>]/g,"").trim(); }
