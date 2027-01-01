// The customer's logo and design picture. They wait on this device (IndexedDB) while the bag is in the cart,
// and go to the order server right after the order is saved.
window.OrderFiles = (() => {
  const MAX = 3 * 1024 * 1024; // the server refuses anything larger
  const open = () => new Promise((resolve, reject) => {
    const r = indexedDB.open("jsbp-files", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("files");
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
  async function store(mode, work) {
    const db = await open();
    try {
      return await new Promise((resolve, reject) => {
        const t = db.transaction("files", mode), request = work(t.objectStore("files"));
        t.oncomplete = () => resolve(request.result);
        t.onerror = t.onabort = () => reject(t.error);
      });
    } finally { db.close(); }
  }
  const toBlob = (canvas, type, quality) => new Promise(resolve => canvas.toBlob(resolve, type, quality));
  // A normal logo is kept exactly as the customer gave it. Only a heavy one is made smaller, still sharp enough to print.
  async function lighter(file) {
    if (!(file instanceof HTMLCanvasElement) && file.size <= 1024 * 1024) return file;
    let canvas = file;
    if (file instanceof Blob) {
      const image = await createImageBitmap(file), k = Math.min(1, 2400 / Math.max(image.width, image.height));
      canvas = document.createElement("canvas");
      canvas.width = Math.round(image.width * k); canvas.height = Math.round(image.height * k);
      canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
      image.close();
    }
    // browsers that cannot write WEBP give a PNG, which also keeps a clear background
    let small = await toBlob(canvas, "image/webp", .92);
    // a photo as PNG would be far too heavy
    if (small?.type === "image/png" && file.type === "image/jpeg") small = await toBlob(canvas, "image/jpeg", .92);
    return file instanceof Blob && (!small || small.size >= file.size) ? file : small;
  }
  const base64 = blob => new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(",")[1]);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
  const newKey = () => [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, "0")).join("");

  // Keeps the pictures of one bag and returns their key, or "" when there is nothing to keep or no room.
  // "from" is the key the bag already has. It gets a new one, because an older order can use the same pictures.
  async function save({ logo, design }, from) {
    try {
      const files = from ? { ...await store("readonly", s => s.get(from)) } : {};
      if (logo) files.logo = await lighter(logo);
      if (design) files.design = await lighter(design);
      for (const kind in files) if (!files[kind] || files[kind].size > MAX) delete files[kind];
      if (!Object.keys(files).length || (logo && !files.logo && !design)) return "";
      const key = newKey();
      await store("readwrite", s => s.put(files, key));
      return key;
    } catch (error) { console.warn("Pictures were not kept:", error); return ""; }
  }

  // Sends the pictures of a saved order. Returns the keys of the bags whose logo reached the server.
  async function send(base, order, mobile, keys) {
    const logos = new Set();
    for (const key of new Set(keys.filter(Boolean))) {
      let files;
      try { files = await store("readonly", s => s.get(key)); } catch (error) { continue; }
      for (const kind of ["logo", "design"]) {
        if (!files?.[kind]) continue;
        const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 60000);
        try {
          const response = await fetch(base + "/api/orders/files", {
            method: "POST", headers: { "Content-Type": "application/json" }, signal: stop.signal,
            body: JSON.stringify({ order_number: order, customer_mobile: mobile, item_key: key, kind, data: await base64(files[kind]) })
          });
          if (response.ok && kind === "logo") logos.add(key);
          if (!response.ok) console.warn("Picture was not saved:", response.status);
        } catch (error) { console.warn("Picture was not sent:", error.message); }
        finally { clearTimeout(timer); }
      }
    }
    return logos;
  }

  // Removes pictures that no bag in the cart or in "Your orders" uses any more.
  async function tidy() {
    try {
      const read = name => JSON.parse(localStorage.getItem(name) || "[]");
      const used = new Set([...read("jsbp-cart"), ...read("jsbp-my-orders").flatMap(o => o.items || [])].map(i => i.files));
      for (const key of await store("readonly", s => s.getAllKeys())) if (!used.has(key)) await store("readwrite", s => s.delete(key));
    } catch (error) {}
  }
  return { save, send, tidy };
})();
