"use strict";
// Counts page visits for the owner's Visitors tab. It sends only the page name, the bag looked at and, once a day, which kind
// of site the visitor came from. No name, number, cookie or id. The owner's own phone and test browsers are not counted.
(() => {
  const base = String((window.JSBP_CONFIG || {}).apiBase || "").replace(/\/$/, "");
  if (!base || navigator.webdriver || navigator.globalPrivacyControl || window.top !== window) return;
  let first = false;
  try {
    if (localStorage.getItem("jsbp-owner")) return;
    const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
    first = localStorage.getItem("jsbp-visit") !== today;
    localStorage.setItem("jsbp-visit", today);
  } catch (error) { return; } // without storage every page would look like a new visitor
  const from = () => {
    let host = "";
    try { host = new URL(document.referrer).hostname; } catch (error) { return "direct"; }
    return host === location.hostname || host === "gauravpatil35652-afk.github.io" ? "direct" : /(^|\.)google\./.test(host) ? "google" : /(^|\.)(facebook|fb)\.com$/.test(host) ? "facebook" : /(^|\.)instagram\.com$/.test(host) ? "instagram" : /(^|\.)whatsapp\.com$|^wa\.me$/.test(host) ? "whatsapp" : "other";
  };
  const page = location.pathname.split("/").pop().replace(/\.html$/, "") || "index", q = new URLSearchParams(location.search);
  const bag = page === "product" ? [q.get("id") || "d-cut", String(q.get("size") || "").toLowerCase().replace(/\s/g, "").replace("×", "x")].join(" ").trim() : "";
  fetch(base + "/api/visits", { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ page, bag, from: first ? from() : "" }) }).catch(() => {});
})();
