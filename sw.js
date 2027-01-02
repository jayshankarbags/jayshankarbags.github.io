// Keeps the website's own files on the visitor's device, so that pages open at once on a slow connection.
// Files with ?v=number never change, so the kept copy is used. Pages come from the internet first, so a new version of the website shows at once;
// the kept page is only used when the internet takes longer than 2.5 seconds or is away. Orders, rates and everything from other servers are not touched.
const SHELF = "jsbp-files-1", WAIT = 2500, here = new URL("./", self.location).pathname;
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil((async () => {
  for (const name of await caches.keys()) if (name.startsWith("jsbp-files-") && name !== SHELF) await caches.delete(name);
  await self.clients.claim();
})()));

const fixed = url => /^\?v=\d+$/.test(url.search) && /\.(js|css|webp|png|jpg|svg)$/.test(url.pathname);
const picture = url => /\.(webp|png|jpg|svg)$/.test(url.pathname) && !url.search;
const mine = url => url.origin === self.location.origin && url.pathname.startsWith(here) && !/\/(admin[^/]*|sw\.js)$/.test(url.pathname);

async function keep(key, answer) {
  if (!answer.ok || answer.type !== "basic" || answer.redirected) return;
  const shelf = await caches.open(SHELF); await shelf.put(key, answer);
  // the newest two versions of a file are enough
  const path = new URL(key, self.location).pathname, old = (await shelf.keys()).filter(r => new URL(r.url).pathname === path);
  for (const r of old.slice(0, -2)) await shelf.delete(r);
}
const fresh = async (request, key) => { const answer = await fetch(request); await keep(key, answer.clone()).catch(() => {}); return answer; };

async function page(event, url) {
  const key = url.origin + url.pathname, old = await caches.match(key), net = fresh(event.request, key);
  event.waitUntil(net.catch(() => {}));
  if (!old) return net;
  return Promise.race([net.catch(() => old), new Promise(r => setTimeout(r, WAIT, old))]);
}
async function file(event, url) {
  const old = await caches.match(url.href);
  if (!old) return fresh(event.request, url.href);
  // once a week a kept file is compared with the website again, in case something went wrong while it was fetched
  if (!fixed(url) || Date.now() - Date.parse(old.headers.get("date") || 0) > 7 * 864e5) event.waitUntil(fresh(event.request, url.href).catch(() => {}));
  return old;
}
self.addEventListener("fetch", event => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || !mine(url) || event.request.headers.has("range")) return;
  if (event.request.mode === "navigate") event.respondWith(page(event, url));
  else if (fixed(url) || picture(url)) event.respondWith(file(event, url));
});
// the first page was opened before this file was at work: keep its files too
self.addEventListener("message", event => {
  if (!Array.isArray(event.data)) return;
  event.waitUntil((async () => { for (const link of event.data.slice(0, 120)) { const url = new URL(link); if (mine(url) && fixed(url) && !await caches.match(url.href)) await fresh(url.href, url.href).catch(() => {}); } })());
});
