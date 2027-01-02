// Everything the owner can change from the admin page: bags, rates, colours, shop details, banner, photos, questions and page text.
// SITE_DEFAULTS is the built-in copy. Changes saved in the admin page come from the server and replace the matching part.
// The last saved copy is kept on the device, so pages are right at once even when the server is still starting.
const SITE_DEFAULTS = {
  products: [
    { id: "d-cut", name: "D-Cut Bags", shape: "d-cut", biz: ["textile", "medical", "events", "sweets"], desc: "Flat non-woven bags with a punched D-shaped handle. A popular option for garment, medical, gift and retail shops.", uses: "Retail shops, garments, pharmacies and gifts.",
      // rate per bag: bulk = 1000 bags; r500, r2000 and r5000 are filled in from the admin page. shop: false = only in the rate table of the bag page
      sizes: [
        { size: "8x10", gsm: "40–60", one: null, bulk: 3, shop: true },
        { size: "9x12", gsm: "40–60", one: 4.5, bulk: 3.25, shop: true },
        { size: "10x14", gsm: "40–60", one: 5.5, bulk: 3.5, shop: true },
        { size: "10x16", gsm: "40–60", one: 6, bulk: 3.9, shop: false },
        { size: "12x16", gsm: "50–60", one: 7, bulk: 4.6, shop: true },
        { size: "12x18", gsm: "50–60", one: 7.5, bulk: 4.8, shop: true },
        { size: "14x18", gsm: "40–60", one: 8, bulk: 6, shop: false },
        { size: "14x19", gsm: "50–60", one: 9, bulk: 6.3, shop: true },
        { size: "16x20", gsm: "50–60", one: 11, bulk: 8.3, shop: false },
        { size: "16x21", gsm: "50–60", one: 12, bulk: 8.9, shop: true }
      ] },
    { id: "loop-handle", name: "Loop Handle Bags", shape: "loop-handle", biz: ["textile", "events"], desc: "Non-woven bags with loop-style handles for a neat carry-bag finish. Custom logo and business text printing can be discussed.", uses: "Showrooms, boutiques, events and promotions.", sizes: [] },
    { id: "box", name: "Box Bags", shape: "box", biz: ["sweets", "events", "food"], desc: "Gusseted non-woven bags with a box-like shape that can provide extra room for products.", uses: "Boutiques, sweets, gifts and retail packaging.", sizes: [] },
    { id: "side-gusset", name: "Side Gusset Bags", shape: "side-gusset", biz: ["grocery", "food", "textile"], desc: "Non-woven bags with folded side panels to create extra space for wider or bulkier items.", uses: "Bulkier products and retail packaging.", sizes: [] },
    { id: "drawstring", name: "Drawstring Bags", shape: "drawstring", biz: ["events", "textile"], desc: "Non-woven bags with a pull-cord closure, useful when contents need to be gathered or secured.", uses: "Kits, shoes, gifts and event packs.", sizes: [] }
  ],
  colours: [["Milky White", "#f3eee4"], ["White", "#ffffff"], ["Brown", "#9a6846"], ["Red", "#a61b1b"], ["Maroon", "#6d1a24"], ["Orange", "#c2410c"], ["Yellow", "#f2c417"], ["Green", "#14603a"], ["Blue", "#1c3f94"], ["Purple", "#5b2a78"], ["Pink", "#b0205f"], ["Black", "#1b1d22"]].map(([name, hex]) => ({ name, hex })),
  shop: {
    whatsapp: "918010096795", phone: "+91 80100 96795",
    address: "Near Sun Pharma School, Bolhegaon, Nagapur, Ahilyanagar, Maharashtra 414111",
    short: "Bolhegaon, Nagapur", // printed on the sample bags
    hours: "Open all 7 days, 9 am to 9 pm", gst: "",
    since: "", served: "", // year the shop started and number of shops served; shown on the home page only when filled in
    upi: "", advance: 50, // where customers pay the advance, and how many percent of the order
    // full page links; empty ones are not shown
    instagram: "", facebook: "", google: "", indiamart: "", flipkart: "", amazon: ""
  },
  slides: [
    { title: "Loop handle bags for your shop", button: "Shop bags", link: "products.html", design: "jayshankar" },
    { title: "D-Cut bags in 7 sizes", button: "See catalogue", link: "catalogue.html", design: "suvidha" },
    { title: "Bags for weddings and special events", button: "Shop bags", link: "products.html?biz=events", design: "wedding" }
  ],
  work: [["new-look", "Men's wear shop"], ["sd-mobile", "Mobile shop"], ["pakiza", "Footwear shop"], ["arman", "Tailoring shop"], ["dee-aar", "Garment shop"]].map(([file, caption]) => ({ photo: "work-" + file + ".webp", caption })),
  styles: [["suvidha", "Food & restaurant businesses"], ["wedding", "Weddings & special events"], ["yellow-box", "Yellow box bag, black border"], ["floral", "Full-colour flower design"], ["silver", "Black bag, silver print"], ["white-box", "White box bag, black border"], ["pattern", "All-over pattern design"], ["name-repeat", "Shop name repeated all over"]].map(([design, caption]) => ({ design, caption })),
  faq: [
    { q: "Which bag styles can I enquire about?", a: "D-Cut, Loop Handle, Box, Side Gusset and Drawstring styles are listed in our collection." },
    { q: "Can you print my shop name and logo?", a: "Yes. Share your logo and the exact text you want printed so the artwork can be discussed." },
    { q: "How do I get the final price?", a: "Share bag style, size, GSM if known, colour and quantity. The final quotation is confirmed after reviewing your requirements." },
    { q: "Can I see the design before production?", a: "Yes. Review and approve the artwork and quotation before production is started." }
  ],
  texts: {}
};
// 3D sample bags that can be used in the banner and in "Ready styles"
const SITE_DESIGNS = {
  jayshankar: { name: "Jay Shankar white loop bag", src: "design-jayshankar.jpg", bag: "loop", colour: "White" },
  suvidha: { name: "Restaurant bag", src: "design-suvidha.jpg", bag: "d-cut-w", colour: "White", art: "design-suvidha-front.jpg" },
  wedding: { name: "Wedding bag", src: "design-wedding.jpg", bag: "d-cut", colour: "White", art: "design-lagna.jpg" },
  "yellow-box": { name: "Yellow box bag, black border", bag: "box", colour: "Yellow", look: "yellow-box" },
  "white-box": { name: "White box bag, black border", bag: "box", colour: "White", look: "white-box" },
  floral: { name: "Full-colour flower design", bag: "d-cut", colour: "White", look: "floral" },
  silver: { name: "Black bag, silver print", bag: "d-cut", colour: "Black", look: "silver" },
  pattern: { name: "All-over pattern design", bag: "d-cut", colour: "White", look: "pattern" },
  "name-repeat": { name: "Shop name repeated all over", bag: "d-cut", colour: "White", look: "name-repeat" }
};
const SITE_BUSINESSES = { textile: "Cloth & garment", sweets: "Sweets & bakery", grocery: "Grocery", medical: "Medical", food: "Hotel & restaurant", events: "Wedding & events" };

const SITE = window.SITE = (function () {
  const STORE = "jsbp-content", BLANK = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
  const api = String((window.JSBP_CONFIG || {}).apiBase || "").replace(/\/$/, "");
  const key = s => String(s).replace(/\s+/g, " ").trim();
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const site = { saved: {}, visible: [], shop: {}, onChange };
  const jobs = [];
  let words = new Map(), wasShop = SITE_DEFAULTS.shop;

  function use(content) {
    site.saved = content && typeof content === "object" ? content : {};
    for (const part of ["products", "colours", "slides", "work", "styles", "faq"]) site[part] = Array.isArray(site.saved[part]) ? site.saved[part] : SITE_DEFAULTS[part];
    wasShop = site.shop.phone ? { ...site.shop } : SITE_DEFAULTS.shop;
    Object.assign(site.shop, SITE_DEFAULTS.shop, site.saved.shop);
    site.visible.splice(0, Infinity, ...site.products.filter(p => !p.hidden));
    // the owner's Marathi text for bags, banner, photos and questions, and changed page text
    words = new Map();
    for (const part of ["products", "colours", "slides", "work", "styles", "faq"]) for (const record of site[part]) for (const field in record.mr || {}) words.set(key(record[field]), { mr: record.mr[field] });
    // a renamed bag also changes on pages where its name is plain text
    for (const old of SITE_DEFAULTS.products) {
      const now = site.products.find(p => p.id === old.id);
      if (now && now.name !== old.name) words.set(old.name, { en: now.name, mr: now.mr?.name || now.name, hi: now.name });
    }
    for (const [from, to] of Object.entries(site.saved.texts || {})) words.set(from, to);
  }

  // text for one language, or nothing when the owner has not changed it. known = the site has its own translation
  site.text = (from, lang, known) => { const t = words.get(from); return t && (t[lang] || (!known && t.en) || "") || ""; };
  // a new phone number or address also replaces the old one inside sentences
  const digits = s => s.replace(/^\+91\s*/, "");
  site.swap = s => {
    const now = site.shop, old = SITE_DEFAULTS.shop;
    if (now.phone !== old.phone) s = s.replaceAll(digits(old.phone), digits(now.phone));
    if (now.address !== old.address) s = s.replaceAll(old.address, now.address);
    return s;
  };
  site.phone = () => digits(site.shop.phone);
  site.esc = s => String(s ?? "").replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
  site.product = id => site.visible.find(p => p.id === id);
  site.sizeKey = s => String(s ?? "").toLowerCase().replace(/[×*]/g, "x").replace(/inch(es)?|in\b|["″\s]/g, "");
  // the smallest order, for each bag, size and colour. The order server has the same number (MIN_BAGS in backend/server.js)
  site.min = 500;
  site.minText = "Minimum 500 bags for each size and colour.";
  // Rates by quantity. "bulk" is the rate for 1000 bags and is always filled in; an empty one uses the nearest smaller quantity.
  const TIERS = [[500, "r500"], [1000, "bulk"], [2000, "r2000"], [5000, "r5000"]];
  site.tierRate = (s, qty = 1000) => s ? TIERS.reduce((now, [from, field]) => Number(qty) >= from && Number(s[field]) || now, Number(s.bulk)) || null : null;
  site.rate = (id, size, qty) => site.tierRate((site.product(id)?.sizes || []).find(s => s.size === site.sizeKey(size)), qty);
  // the quantities that have their own rate in this list of sizes
  site.tiers = sizes => TIERS.filter(([, field]) => sizes.some(s => Number(s[field]))).map(([from]) => from);
  site.bags = n => n.toLocaleString("en-IN") + " bags";
  site.shopSizes = p => (p?.sizes || []).filter(s => s.shop !== false);
  site.niceSize = s => String(s).replace("x", " × ") + " inch";
  site.money = n => "₹" + (n % 1 ? n.toFixed(2) : n);
  // only a colour the owner added or changed; the 3D bags have their own shade for the first ones
  site.hex = name => { const c = site.colours.find(c => c.name === name); return c && !SITE_DEFAULTS.colours.some(d => d.name === name && d.hex === c.hex) ? c.hex : ""; };
  // a ready picture of our own bag, drawn from the 3D bags; "" when the owner has changed the colour, phone number or place printed on it
  const DRAWN = ["d-cut", "loop-handle", "box", "side-gusset", "drawstring"];
  site.picture = (shape, colour) => DRAWN.includes(shape) && SITE_DEFAULTS.colours.some(d => d.name === colour) && !site.hex(colour) && site.phone() === "80100 96795" && site.shop.short === "Bolhegaon, Nagapur"
    ? "bag-" + shape + "-" + colour.toLowerCase().replace(/ /g, "-") + ".webp?v=2" : "";
  site.photo = p => /^[0-9a-f-]{36}$/.test(p) ? api + "/api/photos/" + p : p;

  const make = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
  const bagImage = (d, alt) => { const i = make("img", { src: d.src || BLANK, alt }); i.dataset.bag = d.bag; if (d.colour) i.dataset.colour = d.colour; if (d.look) i.dataset.look = d.look; if (d.art) i.dataset.art = d.art; return i; };
  const spin = (id, alt) => { const s = make("span", { className: "spin-bag" }, bagImage(SITE_DESIGNS[id] || SITE_DESIGNS.jayshankar, alt)); s.dataset.spin = ""; return s; };
  const PARTS = {
    slides: (box, list) => {
      const dots = make("div", { className: "dots" }, ...list.map((s, i) => { const b = make("button", { type: "button" }); b.setAttribute("aria-label", "Banner " + (i + 1)); return b; }));
      dots.hidden = list.length < 2;
      box.replaceChildren(...list.map((s, i) => make("div", { className: "slide", hidden: i > 0 }, make("div", {}, make("h2", { textContent: s.title }), ...(i ? [] : [make("p", { textContent: "Printed non-woven bags for shops and events." })]), make("a", { className: "btn", href: s.link, textContent: s.button }), ...(i ? [] : [make("a", { className: "btn ghost", href: "product.html?id=d-cut#customizer", textContent: "Design your bag" })])), spin(s.design, s.title))), dots);
    },
    work: (box, list) => box.replaceChildren(...list.map(w => make("figure", {}, make("img", { src: site.photo(w.photo), loading: "lazy", decoding: "async", alt: "Printed bag: " + w.caption }), make("figcaption", { textContent: w.caption })))),
    styles: (box, list) => box.replaceChildren(...list.map(s => make("figure", {}, spin(s.design, s.caption), make("figcaption", { textContent: s.caption }), make("a", { className: "card-link", target: "_blank", rel: "noopener", textContent: "Ask for rate",
      href: "https://wa.me/" + site.shop.whatsapp + "?text=" + encodeURIComponent("Hello Jay Shankar Bag Printing, I like this bag style: " + s.caption + ". Please share the rate.") })))),
    faq: (box, list) => box.replaceChildren(...list.map(f => make("details", {}, make("summary", { textContent: f.q }), make("p", { textContent: f.a }))))
  };
  const tile = (href, img, name, small) => make("a", { href }, img, make("span", { textContent: name }), ...(small ? [make("small", { textContent: small })] : []));
  const shapeImage = (p, colour) => bagImage({ bag: p.shape, colour }, "");

  // Fixed parts of the pages are only rebuilt when the owner has changed them.
  function paint() {
    for (const part in PARTS) {
      const box = document.querySelector('[data-list="' + part + '"]');
      if (!box || !(site.saved[part] || box.dataset.drawn)) continue;
      PARTS[part](box, site[part]); box.dataset.drawn = "1";
      if (part !== "slides") box.closest("section").hidden = !site[part].length;
    }
    if (site.saved.products) {
      const top = document.querySelector(".shop-categories .wrap"), types = document.querySelector("#types .menu-grid"), sizes = document.querySelector("#sizes .menu-grid"), bags = document.querySelector('#quote select[name="bag"]'), table = document.querySelector("#marathi-rates");
      const navTypes = [...document.querySelectorAll("#nav [data-type]")];
      if (navTypes.length) {
        const open = navTypes.find(a => a.hasAttribute("aria-current"))?.dataset.type;
        navTypes[0].before(...site.visible.map(p => { const a = make("a", { href: "products.html?type=" + p.id, textContent: p.name }); a.dataset.type = p.id; if (p.id === open) a.setAttribute("aria-current", "page"); return a; }));
        navTypes.forEach(a => a.remove());
      }
      if (top) top.replaceChildren(top.firstElementChild, ...site.visible.map(p => make("a", { href: "products.html?type=" + p.id, textContent: p.name })));
      if (types) types.replaceChildren(...site.visible.map((p, i) => tile("products.html?type=" + p.id, shapeImage(p, ["Red", "Green", "Orange", "Yellow", "Milky White", "Purple"][i % 6]), p.name)));
      if (sizes) sizes.replaceChildren(...site.visible.flatMap(p => site.shopSizes(p).map((s, i) => { const colour = site.colours[(i + 3) % site.colours.length].name; return tile("product.html?id=" + p.id + "&colour=" + encodeURIComponent(colour) + "&size=" + s.size, shapeImage(p, colour), site.niceSize(s.size), site.money(s.bulk) + " / bag"); })));
      if (bags) bags.replaceChildren(...site.visible.map(p => make("option", { textContent: p.name })), bags.lastElementChild);
      if (table) table.replaceChildren(table.rows[0], ...site.shopSizes(site.product("d-cut")).map(s => make("tr", {}, make("td", { textContent: s.size.replace("x", " × ") + " इंच" }), make("td", { textContent: "₹" + s.bulk.toFixed(2) }))));
      // links to a bag that is hidden or deleted
      document.querySelectorAll('main a[href*="?type="],main a[href*="?id="]').forEach(a => { const id = new URLSearchParams(a.search).get("type") || new URLSearchParams(a.search).get("id"); if (id && id !== "all") a.hidden = !site.product(id); });
    }
    document.querySelectorAll("[data-info]").forEach(el => { el.textContent = site.shop[el.dataset.info]; if (el.dataset.link === "tel") el.href = "tel:" + site.shop.phone.replace(/\s/g, ""); });
    if (site.saved.shop || wasShop !== SITE_DEFAULTS.shop) for (const old of [SITE_DEFAULTS.shop, wasShop]) {
      document.querySelectorAll('a[href^="https://wa.me/' + old.whatsapp + '"]').forEach(a => { a.href = a.href.replace(old.whatsapp, site.shop.whatsapp); });
      document.querySelectorAll('a[href="tel:' + old.phone.replace(/\s/g, "") + '"]').forEach(a => { a.href = "tel:" + site.shop.phone.replace(/\s/g, ""); });
    }
  }
  // runs now, and again when a newer copy arrives
  function onChange(job) { jobs.push(job); job(); }

  let cached = {};
  try { cached = JSON.parse(localStorage.getItem(STORE)) || {}; } catch (e) {}
  use(cached); paint();

  // A page somebody is already using is never redrawn under their hands; it is right on the next page.
  let touched = false;
  for (const type of ["pointerdown", "keydown"]) addEventListener(type, () => { touched = true; }, { once: true, capture: true });
  let checked = 0;
  try { checked = Number(sessionStorage.getItem(STORE)) || 0; } catch (e) {}
  if (api && Date.now() - checked > 60000) fetch(api + "/api/content").then(r => r.ok ? r.json() : null).then(result => {
    if (!result || !result.content) return;
    try { localStorage.setItem(STORE, JSON.stringify(result.content)); sessionStorage.setItem(STORE, Date.now()); } catch (e) {}
    if (same(result.content, cached) || touched) return;
    use(result.content); paint(); jobs.forEach(job => job());
  }).catch(() => {});
  return site;
})();
