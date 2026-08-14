export function getEmoji(item) {
  const t = (item.title || "").toLowerCase();
  if (t.includes("phone") || t.includes("iphone") || t.includes("samsung") || t.includes("tecno") || t.includes("infinix"))
    return "📱";
  if (t.includes("laptop") || t.includes("hp") || t.includes("dell") || t.includes("mac") || t.includes("lenovo"))
    return "💻";
  if (t.includes("dress") || t.includes("jeans") || t.includes("shirt") || t.includes("shoe") || t.includes("sneaker"))
    return "👗";
  if (t.includes("chapati") || t.includes("pilau") || t.includes("beans") || t.includes("rice") || t.includes("ugali"))
    return "🍲";
  if (t.includes("mandazi") || t.includes("chai") || t.includes("chips") || t.includes("snack")) return "🍿";
  if (t.includes("book") || t.includes("notes") || t.includes("calculator") || t.includes("textbook")) return "📚";
  if (t.includes("carpet") || t.includes("chair") || t.includes("fridge") || t.includes("furniture")) return "🏠";
  if (t.includes("design") || t.includes("tutoring") || t.includes("cv") || t.includes("service")) return "⚙️";
  return (
    { fashion: "👗", phones: "📱", laptops: "💻", food: "🍲", household: "🏠", books: "📚", services: "⚙️", snacks: "🍿" }[
      item.category
    ] || "📦"
  );
}
