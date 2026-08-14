export function getStoreIdFromURL() {
  const params = new URLSearchParams(window.location.search);
  return params.get("store");
}

export function setStoreURL(userId) {
  const url = new URL(window.location.href);
  if (userId) url.searchParams.set("store", userId);
  else url.searchParams.delete("store");
  window.history.pushState({}, "", url.toString());
}

export function getShareableStoreLink(userId) {
  const url = new URL(window.location.href);
  url.searchParams.set("store", userId);
  return url.toString();
}
