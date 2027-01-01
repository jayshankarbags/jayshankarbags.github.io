// New order alerts for the owner. Used only by admin.html; it does not touch the shop pages.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("push", e => e.waitUntil(self.registration.showNotification("New order received", {
  body: "Tap to see it in Pending.", icon: "icon-192.png?v=2", tag: "new-order", renotify: true, vibrate: [200, 100, 200]
})));
self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil((async () => {
    const open = (await self.clients.matchAll({ type: "window", includeUncontrolled: true })).find(c => new URL(c.url).pathname.endsWith("/admin.html"));
    if (open) { open.postMessage("new-order"); return open.focus(); }
    return self.clients.openWindow("admin.html#pending");
  })());
});
