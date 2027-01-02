"use strict";
// Product page: the chosen size drawn to scale beside an A4 sheet and a phone, so a customer sees how big the bag really is.
// product-detail.js calls drawSize() when the size or colour changes.
(() => {
  const box = document.getElementById("size-view"), form = document.getElementById("detail-form");
  if (!box || !form) return;
  const A4 = [8.27, 11.69], PHONE = [3, 6.4], GAP = 1.2; // inches
  const rect = (x, y, w, h, r, fill, more = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${more}/>`;
  const label = (x, y, text) => `<text x="${x}" y="${y}" text-anchor="middle" class="sv-label">${window.translate ? translate(text) : text}</text>`;
  const light = hex => { const n = parseInt(hex.slice(1), 16); return (n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11 > 150; };

  function bag(w, h, shape, hex, name) {
    const ink = light(hex) ? "#1b1d22" : "#ffffff", handle = shape === "d-cut" || shape === "drawstring" ? 0 : Math.min(w * .32, 5);
    const edge = 'stroke="#00000055" stroke-width=".08"';
    let s = "";
    if (handle) s += `<path d="M${w * .28} .3C${w * .28} ${-handle * 1.25} ${w * .72} ${-handle * 1.25} ${w * .72} .3" fill="none" stroke="${hex}" stroke-width="${w * .055}"/>`;
    s += rect(0, 0, w, h, .15, hex, edge);
    if (shape === "d-cut") s += rect(w * .32, h * .07, w * .36, h * .06, h * .03, "var(--sv-hole)", edge);
    if (shape === "box" || shape === "side-gusset") s += rect(w * .9, 0, w * .1, h, 0, "#00000030");
    if (shape === "drawstring") s += `<path d="M0 ${h * .09}H${w}" stroke="${ink}" stroke-width=".18" stroke-dasharray=".5 .35"/>`;
    const size = Math.min(w * .17, w * 1.25 / Math.max(name.length, 4));
    return [s + `<text x="${w * .5}" y="${h * .52}" text-anchor="middle" font-size="${size}" font-weight="700" fill="${ink}" data-own>${SITE.esc(name)}</text>`, handle];
  }

  window.drawSize = () => {
    const m = form.elements.size.value.match(/^\s*(\d{1,2}(?:\.\d+)?)\s*[x×*]\s*(\d{1,2}(?:\.\d+)?)\s*(?:inch|in|")?\s*$/i), w = m && +m[1], h = m && +m[2];
    box.hidden = !(w >= 3 && h >= 3);
    if (box.hidden) return;
    const colour = document.getElementById("colour-name").dataset.colour, hex = SITE.colours.find(c => c.name === colour)?.hex || "#a61b1b";
    const name = document.getElementById("brand-text").value.trim() || "जय शंकर";
    const [art, handle] = bag(w, h, window.bagShape, hex, name);
    const floor = Math.max(h + handle, A4[1]), wide = w + A4[0] + PHONE[0] + GAP * 2, font = Math.max(wide, floor * 1.25) * .04;
    const a = w + GAP, p = a + A4[0] + GAP;
    box.style.setProperty("--sv-font", font + "px");
    box.querySelector(".sv-art").innerHTML = `<svg viewBox="-.3 -.3 ${wide + .6} ${floor + font * 1.9 + .3}" role="img" aria-label="${w} × ${h} inch">
      <g transform="translate(0 ${floor - h})">${art}</g>
      <g transform="translate(${a} ${floor - A4[1]})">${rect(0, 0, ...A4, .05, "#fff", 'stroke="#7d8a83" stroke-width=".08"')}${[2, 3, 4, 5, 6, 7, 8].map(y => `<path d="M1 ${y * 1.15}H7.2" stroke="#c3ccc7" stroke-width=".1"/>`).join("")}</g>
      <g transform="translate(${p} ${floor - PHONE[1]})">${rect(0, 0, ...PHONE, .4, "#22282c")}${rect(.15, .15, PHONE[0] - .3, PHONE[1] - .3, .28, "#8fb9d6")}</g>
      <path d="M-.3 ${floor}H${wide + .3}" stroke="#7d8a83" stroke-width=".08"/>
      ${label(w / 2, floor + font * 1.3, "Bag")}${label(a + A4[0] / 2, floor + font * 1.3, "A4 paper")}${label(p + PHONE[0] / 2, floor + font * 1.3, "Phone")}</svg>`;
    const cm = n => Math.round(n * 2.54);
    box.querySelector(".sv-size").textContent = `${w} × ${h} inch`;
    box.querySelector(".sv-cm").textContent = `${cm(w)} × ${cm(h)} cm`;
  };
  document.getElementById("brand-text").addEventListener("input", drawSize);
  // words.js comes after this file, and the language can be changed on the page
  new MutationObserver(drawSize).observe(document.documentElement, { attributeFilter: ["lang"] });
  document.addEventListener("DOMContentLoaded", drawSize);
  drawSize();
})();
