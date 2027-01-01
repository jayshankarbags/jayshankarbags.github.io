// Language switch, WhatsApp button, map and logo preview (used on every page)
let LANG = "en";
try { LANG = localStorage.getItem("jsbp-lang") || "en"; } catch (e) {}

function translate(text) {
  const n = { mr: 0, hi: 1 }[LANG];
  const key = text.replace(/\s+/g, " ").trim();
  // text the owner changed in the admin page comes first
  let out = SITE.text(key, LANG, n !== undefined && WORDS[key]) || (n !== undefined && WORDS[key] && WORDS[key][n]);
  if (!out && n !== undefined) for (const p of PATTERNS) {
    if (p[0].test(key)) {
      out = key.replace(p[0], p[n + 1]).replace(/^(\w+)/, w => WORDS[w] ? WORDS[w][n] : w);
      break;
    }
  }
  return SITE.swap(out ? text.match(/^\s*/)[0] + out + text.match(/\s*$/)[0] : text);
}
function apply(node) {
  if (node.nodeType === 3) {
    const parent = node.parentNode;
    if (!parent || parent.closest("script,style,svg,.lang")) return;
    if (node.nodeValue !== node.shown) node.english = node.nodeValue;
    // keep the English value of options, so forms and messages do not change
    if (parent.nodeName === "OPTION" && !parent.hasAttribute("value")) parent.value = node.english.trim();
    node.shown = translate(node.english);
    if (node.nodeValue !== node.shown) node.nodeValue = node.shown;
  } else if (node.nodeType === 1) {
    if (node.placeholder) {
      node.dataset.en = node.dataset.en || node.placeholder;
      node.placeholder = translate(node.dataset.en);
    }
    node.childNodes.forEach(apply);
  }
}

const lang = document.createElement("select");
lang.className = "lang";
lang.setAttribute("aria-label", "Language");
lang.innerHTML = '<option value="en">English</option><option value="mr">मराठी</option><option value="hi">हिंदी</option>';
lang.value = LANG;
lang.addEventListener("change", () => {
  LANG = lang.value;
  try { localStorage.setItem("jsbp-lang", LANG); } catch (e) {}
  document.documentElement.lang = LANG;
  apply(document.body);
});
document.querySelector("header .bar").insertBefore(lang, document.getElementById("menu"));

// floating WhatsApp button
const wa = document.createElement("a");
wa.className = "wa-float";
wa.target = "_blank";
wa.rel = "noopener";
wa.textContent = "WhatsApp";
document.body.appendChild(wa);
// it steps aside while it would cover something people tap or type in
{
  let queued = false;
  const check = () => {
    queued = false;
    const r = wa.getBoundingClientRect();
    if (!r.width) return;
    const under = [[r.left, r.top], [r.right, r.top], [r.left, r.bottom], [r.right, r.bottom], ...[.25, .5, .75].flatMap(k => [[r.left + 2, r.top + r.height * k], [r.left + r.width / 2, r.top + r.height * k], [r.right - 2, r.top + r.height * k]])]
      .some(([x, y]) => document.elementsFromPoint(Math.min(x, innerWidth - 1), Math.min(y, innerHeight - 1)).some(el => el !== wa && el.closest("main") && el.closest(".btn,button,summary,input,select,textarea")));
    wa.classList.toggle("aside", under);
  };
  const later = () => { if (!queued) { queued = true; requestAnimationFrame(check); } };
  addEventListener("scroll", later, { passive: true });
  addEventListener("resize", later);
  addEventListener("load", later);
  new ResizeObserver(later).observe(document.body);
  later();
}

// map on the contact page
if (document.getElementById("quote")) {
  const place = encodeURIComponent(BUSINESS.address.replace(/^Near /, ""));
  const map = document.createElement("section");
  map.innerHTML = `<div class="wrap"><form class="pin-box" id="contact-pin"><label for="contact-pincode">Delivery PIN code</label><div><input id="contact-pincode" inputmode="numeric" maxlength="6" placeholder="6-digit PIN" autocomplete="postal-code"><button class="btn">Check</button></div><p role="status">Delivery time: about 10 days.</p></form><h2>Find us</h2><iframe class="map" title="Map" loading="lazy" src="https://www.google.com/maps?q=${place}&output=embed"></iframe><p><a href="https://www.google.com/maps/search/?api=1&query=${place}" target="_blank" rel="noopener">Open in Google Maps</a></p></div>`;
  document.querySelector("main").appendChild(map);
  const pin = document.getElementById("contact-pin");
  pin.addEventListener("submit", e => { e.preventDefault(); checkPin(pin.querySelector("input"), pin.querySelector("button"), pin.querySelector("p")); });
}

// logo preview on the product page
const brand = document.getElementById("brand-text");
if (brand && !document.getElementById("brand-logo")) {
  const box = document.createElement("div");
  box.innerHTML = '<label class="pd-field">Upload your logo (preview only)<input type="file" id="logo-file" accept="image/*"></label><p class="pd-caption">Your logo stays on this device. Send it to us on WhatsApp with your order.</p>';
  brand.closest("label").after(box);
  const stage = document.getElementById("stage");
  let logo = "";
  const place = () => {
    const svg = stage.querySelector("svg");
    if (!logo || !svg || svg.querySelector("image")) return;
    const image = document.createElementNS("http://www.w3.org/2000/svg", "image");
    const x = window.bagShape === "box" ? 92 : 100;
    Object.entries({ href: logo, x: x - 38, y: 110, width: 76, height: 64 }).forEach(([k, v]) => image.setAttribute(k, v));
    const text = svg.querySelector("text");
    if (text) text.remove();
    svg.appendChild(image);
  };
  new MutationObserver(place).observe(stage, { childList: true });
  document.getElementById("logo-file").addEventListener("change", e => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      logo = reader.result;
      const old = stage.querySelector("image");
      if (old) old.remove();
      place();
    };
    reader.readAsDataURL(file);
  });
}

document.documentElement.lang = LANG;
SITE.onChange(() => { apply(document.body); wa.href = "https://wa.me/" + BUSINESS.whatsapp; });
new MutationObserver(list => list.forEach(m => {
  if (m.type === "characterData") apply(m.target);
  else m.addedNodes.forEach(apply);
})).observe(document.body, { childList: true, characterData: true, subtree: true });
