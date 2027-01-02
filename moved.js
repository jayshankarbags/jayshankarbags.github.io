"use strict";
// The website moved to a shorter address, and browsers keep saved things separately for each address. The old address
// passes the visitor's cart, orders and choices on after the "#", which is never sent to a server. See scripts/old-address.py.
(() => {
  const m = location.hash.match(/^#moved=([^&]*)(?:&h=(.*))?$/);
  if (!m) return;
  history.replaceState(null, "", location.pathname + location.search + (m[2] ? "#" + m[2] : ""));
  // only the old website may hand things over, not any link on the internet
  if (!/^https:\/\/gauravpatil35652-afk\.github\.io\//.test(document.referrer)) return;
  const known = ["cart", "designs", "lang", "local-orders", "look", "me", "my-orders", "owner", "pending-order"];
  try {
    const data = JSON.parse(decodeURIComponent(m[1]));
    for (const name of known) {
      const key = "jsbp-" + name;
      let value = data[name];
      if (typeof value !== "string" || localStorage.getItem(key) !== null) continue;
      // the logo pictures cannot come along, so the cart asks for them again
      if (name === "cart") value = JSON.stringify(JSON.parse(value).map(({ files, logoUploaded, logoThumb, ...line }) => line));
      localStorage.setItem(key, value);
    }
  } catch (error) { console.warn("Saved things were not brought over:", error.message); }
})();

// From one of our pages to the next, the browser keeps the old page until the new one is complete, so nobody sees it being put together.
(() => {
  if (!document.referrer.startsWith(location.origin + "/")) return;
  const wait = document.createElement("link");
  wait.rel = "expect"; wait.href = "#page-end"; wait.setAttribute("blocking", "render");
  document.currentScript.after(wait);
  setTimeout(() => wait.remove(), 1500); // on a slow connection half a page is better than none
})();

// In the dark look the empty page is dark as well, instead of a white flash.
try {
  if (localStorage.getItem("jsbp-look") === "dark") document.head.append(Object.assign(document.createElement("meta"), { name: "color-scheme", content: "dark" }));
} catch (error) { /* no storage: the light look */ }
