"use strict";
// Small movements that answer a tap: the bag flies into the cart, and photos of real work open large.
(() => {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const make = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };

  // ---- the bag flies into the cart
  let from = null, at = 0;
  const remember = e => {
    const card = e.target.closest?.(".bag-item-card,.pd");
    from = card && card.querySelector(".spin-canvas,#stage canvas"); at = Date.now();
    const still = card?.querySelector("img[data-bag]"); if (still && still.style.opacity !== "0" && still.naturalWidth > 1 && !card.querySelector("#stage canvas")) from = still; // its 3D bag is not built yet
  };
  document.addEventListener("click", remember, true); document.addEventListener("submit", remember, true);
  const shown = n => { const r = n.getBoundingClientRect(); return r.width > 0 && r.bottom > 0 && r.top < innerHeight; };
  function fly(target) {
    const a = from.getBoundingClientRect(), b = target.getBoundingClientRect(), side = Math.min(a.width, 150);
    const copy = make("canvas", { width: 240, height: 264, className: "fly-bag" });
    try { const fw = from.naturalWidth || from.width, fh = from.naturalHeight || from.height, k = Math.min(240 / fw, 264 / fh), w = fw * k, h = fh * k; copy.getContext("2d").drawImage(from, (240 - w) / 2, (264 - h) / 2, w, h); } catch (e) { return; }
    const x = a.left + (a.width - side) / 2, y = Math.max(70, Math.min(innerHeight - 260, a.top + 10));
    Object.assign(copy.style, { width: side + "px", left: x + "px", top: y + "px" });
    document.body.append(copy);
    const dx = b.left + b.width / 2 - x - side / 2, dy = b.top + b.height / 2 - y - side * .55;
    copy.animate([
      { transform: "none", opacity: 1 },
      { transform: `translate(${dx * .35}px,${Math.min(dy * .2, 0) - 46}px) scale(.86) rotate(-5deg)`, opacity: 1, offset: .35 },
      { transform: `translate(${dx}px,${dy}px) scale(.12) rotate(10deg)`, opacity: .5 }
    ], { duration: 760, easing: "cubic-bezier(.45,.05,.35,1)" }).finished.then(() => { copy.remove(); bump(target); }, () => copy.remove());
  }
  const bump = n => n.animate([{ transform: "scale(1)" }, { transform: "scale(1.45)" }, { transform: "scale(1)" }], { duration: 320, easing: "ease-out" });
  const counts = [...document.querySelectorAll(".count")];
  let before = Number(counts[0]?.textContent) || 0;
  if (counts.length && !calm) new MutationObserver(() => {
    const now = Number(counts[0].textContent) || 0, more = now > before; before = now;
    const target = counts.find(shown);
    if (!more || !target || Date.now() - at > 3000) return;
    if (from?.isConnected && from.width) fly(target); else bump(target);
  }).observe(counts[0], { childList: true, characterData: true, subtree: true });

  // ---- greeting with the flag: only in January and in August, for the two national days
  const day = document.getElementById("flag-day"), month = new Date().getMonth();
  if (day && (month === 0 || month === 7)) {
    document.getElementById("flag-day-text").textContent = month ? "Happy Independence Day" : "Happy Republic Day";
    day.hidden = false;
  }

  // ---- our gold logo in 3D: it sways by itself and follows a finger
  const logo = document.getElementById("logo3d");
  if (logo) {
    const body = logo.firstElementChild; let start = null;
    new IntersectionObserver(l => logo.classList.toggle("play", l.at(-1).isIntersecting && !calm)).observe(logo);
    logo.addEventListener("pointerdown", e => { start = e.clientX; logo.setPointerCapture(e.pointerId); logo.classList.add("held"); body.style.transform = "rotateY(0deg)"; });
    logo.addEventListener("pointermove", e => { if (start !== null) body.style.transform = "rotateY(" + Math.max(-65, Math.min(65, (e.clientX - start) * .5)) + "deg)"; });
    for (const t of ["pointerup", "pointercancel"]) logo.addEventListener(t, () => { start = null; logo.classList.remove("held"); body.style.transform = ""; });
  }

  // ---- why choose us: the shop's own numbers, only when the owner has filled them in (Admin, Shop details)
  const facts = document.getElementById("why-facts");
  if (facts) SITE.onChange(() => {
    const since = String(SITE.shop.since || "").trim(), served = String(SITE.shop.served || "").trim(), list = [];
    if (/^(19|20)\d\d$/.test(since)) list.push([since, "Working since"]);
    if (/^\d[\d,]*\+?$/.test(served)) list.push([served, "Shops served"]);
    facts.hidden = !list.length;
    facts.replaceChildren(...list.map(([n, t]) => make("div", {}, make("dt", { textContent: t }), make("dd", { textContent: n }))));
  });

  // ---- a wall with every bag colour; a tap opens the design page in that colour
  const wall = document.getElementById("colour-wall");
  const PICTURES = ["Milky White", "White", "Brown", "Red", "Maroon", "Orange", "Yellow", "Green", "Blue", "Purple", "Pink", "Black"];
  const TYPES = ["d-cut", "loop-handle", "side-gusset"]; // the bag type drawn in each picture
  const SHOWN = [0, 1, 2, 1, 0, 2, 1, 0, 1, 2, 0, 1];
  if (wall) SITE.onChange(() => wall.replaceChildren(...SITE.colours.filter(c => PICTURES.includes(c.name)).map(c => {
    const type = TYPES[SHOWN[PICTURES.indexOf(c.name)]], id = (SITE.products.find(p => p.id === type) || SITE.products[0]).id;
    const a = make("a", { href: "product.html?id=" + id + "&colour=" + encodeURIComponent(c.name) + "#customizer" },
      make("img", { src: "colour-" + c.name.toLowerCase().replace(/ /g, "-") + ".webp?v=4", width: 400, height: 440, loading: "lazy", decoding: "async", alt: "" }), make("span", { textContent: c.name }));
    const light = Math.min(...[1, 3, 5].map(i => parseInt(c.hex.slice(i, i + 2), 16))) > 200;
    a.style.setProperty("--c", light ? "#9fb0bc" : c.hex); return a;
  })));

  // ---- photos of real work, one by one on the whole screen
  const gallery = document.querySelector(".designs.work");
  if (!gallery || !window.HTMLDialogElement) return;
  const picture = make("img", { alt: "" }), words = make("p"), close = make("button", { type: "button", className: "look-close", textContent: "×" });
  const step = (sign, label, d) => { const b = make("button", { type: "button", className: "look-step", innerHTML: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>' }); b.setAttribute("aria-label", label); b.addEventListener("click", () => show(now + sign)); return b; };
  close.setAttribute("aria-label", "Close");
  const ask = make("a", { className: "btn", target: "_blank", rel: "noopener", textContent: "I want a bag like this" });
  const box = make("dialog", { className: "look" }, close, make("div", { className: "look-photo" }, step(-1, "Previous photo", "M15 5l-7 7 7 7"), picture, step(1, "Next photo", "M9 5l7 7-7 7")), words, ask);
  box.setAttribute("aria-label", "Our real work"); document.body.append(box);
  let now = 0;
  const all = () => [...gallery.querySelectorAll("figure")];
  function show(n) {
    const list = all(); now = (n + list.length) % list.length;
    const img = list[now].querySelector("img"), caption = list[now].querySelector("figcaption");
    picture.src = img.currentSrc || img.src; picture.alt = img.alt; words.textContent = caption.textContent;
    ask.href = "https://wa.me/" + SITE.shop.whatsapp + "?text=" + encodeURIComponent("Hello Jay Shankar Bag Printing, I want a bag like this one: " + img.alt + ". Please share the rate.");
    if (!calm) picture.animate([{ opacity: 0, transform: "scale(.96)" }, { opacity: 1, transform: "none" }], { duration: 220, easing: "ease-out" });
  }
  const ready = () => all().forEach(f => {
    const img = f.querySelector("img"); if (img.closest("button")) return;
    const b = make("button", { type: "button", className: "look-open" }); img.before(b); b.append(img);
  });
  ready(); new MutationObserver(ready).observe(gallery, { childList: true });
  gallery.addEventListener("click", e => { const b = e.target.closest(".look-open"); if (b) { show(all().indexOf(b.closest("figure"))); box.showModal(); } });
  close.addEventListener("click", () => box.close());
  box.addEventListener("click", e => { if (e.target === box) box.close(); });
  box.addEventListener("keydown", e => { if (e.key === "ArrowLeft") show(now - 1); if (e.key === "ArrowRight") show(now + 1); });
  let x = null;
  picture.addEventListener("pointerdown", e => { x = e.clientX; });
  picture.addEventListener("pointerup", e => { if (x !== null && Math.abs(e.clientX - x) > 40) show(now + (e.clientX < x ? 1 : -1)); x = null; });
  picture.draggable = false;
})();
