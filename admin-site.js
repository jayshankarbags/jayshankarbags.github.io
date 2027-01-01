// Admin tabs "Products" and "Website": the owner sees, changes, adds and deletes what customers see.
// Uses SITE_DEFAULTS, SITE_DESIGNS and SITE_BUSINESSES from content.js, WORDS from words.js and JSBP_ADMIN from admin.js.
(function () {
  const { api, esc } = window.JSBP_ADMIN, $ = id => document.getElementById(id);
  const copy = v => JSON.parse(JSON.stringify(v));
  const SHAPES = { "d-cut": "D-Cut", "u-cut": "U-Cut", "loop-handle": "Loop handle", box: "Box", "side-gusset": "Side gusset", drawstring: "Drawstring" };
  const PAGES = { "products.html": "Shop", "products.html?biz=textile": "Shop: Cloth & garment", "products.html?biz=sweets": "Shop: Sweets & bakery", "products.html?biz=grocery": "Shop: Grocery", "products.html?biz=medical": "Shop: Medical", "products.html?biz=food": "Shop: Hotel & restaurant", "products.html?biz=events": "Shop: Wedding & events", "catalogue.html": "Catalogue", "calculator.html": "Rate calculator", "product.html?id=d-cut#customizer": "Design your bag", "contact.html": "Contact" };
  const designs = Object.fromEntries(Object.entries(SITE_DESIGNS).map(([k, d]) => [k, d.name]));
  // [field, label, type, extra]
  const SHOP = [["phone", "Phone number", "text", "Shown to customers"], ["whatsapp", "WhatsApp number", "text", "With 91 in front, only digits"], ["address", "Full address", "wide"], ["short", "Short address", "text", "Printed on the sample bags"], ["hours", "Opening hours", "text"], ["since", "Year the shop started", "text", "Like 2016. Shown in Why choose us on the home page. Leave empty to hide"], ["served", "Shops served", "text", "Your real number, like 300+. Leave empty to hide"], ["gst", "GST number", "text", "Printed on the bill. Leave empty if not needed"],
    ["upi", "UPI ID for advance", "text", "Like name@bank. Customers of confirmed orders pay here, so check it twice. Leave empty to turn this off"], ["advance", "Advance %", "text", "Part of the order total, 1 to 100"],
    ["google", "Google Maps link", "url"], ["instagram", "Instagram link", "url"], ["facebook", "Facebook link", "url"], ["indiamart", "IndiaMART link", "url"], ["flipkart", "Flipkart link", "url"], ["amazon", "Amazon link", "url"]];
  const LISTS = {
    slides: { one: "banner", title: "title", fields: [["title", "Big text", "wide"], ["button", "Button text", "text"], ["link", "Button opens", "select", PAGES], ["design", "Bag shown", "select", designs]], mr: ["title", "button"], fresh: () => ({ title: "", button: "Shop bags", link: "products.html", design: "jayshankar" }) },
    work: { one: "photo", title: "caption", fields: [["photo", "Photo", "photo"], ["caption", "Name under the photo", "text"]], mr: ["caption"], fresh: () => ({ photo: "", caption: "" }) },
    styles: { one: "style", title: "caption", fields: [["design", "3D bag", "select", designs], ["caption", "Name under the bag", "text"]], mr: ["caption"], fresh: () => ({ design: "suvidha", caption: "" }) },
    faq: { one: "question", title: "q", fields: [["q", "Question", "wide"], ["a", "Answer", "area"]], mr: ["q", "a"], fresh: () => ({ q: "", a: "" }) },
    colours: { one: "colour", title: "name", fields: [["name", "Colour name", "text"], ["hex", "Colour", "color"]], mr: ["name"], fresh: () => ({ name: "", hex: "#17663e" }) },
    products: { one: "bag", title: "name", fields: [["name", "Bag name", "text"], ["shape", "3D shape", "select", SHAPES], ["desc", "Description", "area"], ["uses", "Best for", "wide"]], mr: ["name", "desc", "uses"], fresh: () => ({ id: "", name: "", shape: "d-cut", desc: "", uses: "", biz: [], sizes: [], hidden: false }) }
  };
  const TITLES = { products: "Bags and rates", colours: "Bag colours", shop: "Shop details", slides: "Home banner", work: "Photos of our work", styles: "Ready styles", faq: "Questions and answers", texts: "Page text" };
  const HELP = {
    products: "Press a bag to change it. Changes show on the website after you press Save changes.",
    colours: "Colours a customer can choose.", shop: "Used on every page, on the bill and on the sample bags.",
    slides: "The large pictures at the top of the home page.", work: "Real photos on the home page. Use photos only if the shop owner agreed.",
    styles: "3D sample bags on the home page.", faq: "Shown on the home page.",
    texts: "Choose a page and change any heading or sentence. The same sentence changes on every page. Leave a box empty to use the original."
  };
  const WEBSITE = ["shop", "slides", "work", "styles", "faq", "texts"];
  let content = {}, saved = {}, ready = false, part = "shop";
  const draft = {}, dirty = new Set(), open = {};
  const pages = [["index.html", "Home"], ["products.html", "Shop"], ["product.html", "Bag page"], ["catalogue.html", "Catalogue"], ["calculator.html", "Rate calculator"], ["printing.html", "Printing"], ["about.html", "About us"], ["contact.html", "Contact"], ["cart.html", "Cart"], ["track.html", "Track order"], ["account.html", "You"], ["menu.html", "All categories"], ["bag-printing-marathi.html", "मराठी माहिती"], ["privacy.html", "Privacy"]];
  let page = "index.html", language = "en", pageTexts = [];

  async function load() {
    const result = await api("/api/content");
    content = result.content; saved = result.saved; ready = true;
    for (const key in SITE_DEFAULTS) if (!dirty.has(key)) draft[key] = key === "shop" ? { ...SITE_DEFAULTS.shop, ...content.shop } : copy(content[key] || SITE_DEFAULTS[key]);
    drawAll();
  }
  const drawAll = () => { drawPart("products"); drawPart("colours"); drawWebsite(); };
  const photoUrl = p => /^[0-9a-f-]{36}$/.test(p) ? String(JSBP_CONFIG.apiBase).replace(/\/$/, "") + "/api/photos/" + p : p;

  // ---- drawing. data-path tells which value of the draft a field changes
  const options = (map, now) => (Object.hasOwn(map, now) ? "" : '<option value="' + esc(now) + '" selected>' + esc(now) + "</option>") + Object.entries(map).map(([k, v]) => '<option value="' + esc(k) + '"' + (k === now ? " selected" : "") + ">" + esc(v) + "</option>").join("");
  function field([name, label, type, extra], value, path, hint = "") {
    const at = ' data-path="' + esc(path) + '"' + (hint ? ' placeholder="' + esc(hint) + '"' : ""), wide = ["wide", "area", "photo"].includes(type) ? ' class="wide"' : "", note = typeof extra === "string" ? "<small>" + esc(extra) + "</small>" : "";
    if (type === "select") return "<label>" + label + "<select" + at + ">" + options(extra, value) + "</select></label>";
    if (type === "area") return "<label" + wide + ">" + label + '<textarea rows="3"' + at + ">" + esc(value) + "</textarea></label>";
    if (type === "photo") return '<div class="photo-field wide">' + (value ? '<img src="' + esc(photoUrl(value)) + '" alt="" loading="lazy">' : "") + "<label>" + (value ? "Change photo" : "Choose photo") + '<input type="file" accept="image/*" data-photo="' + esc(path) + '"></label></div>';
    return "<label" + wide + ">" + label + "<input" + at + (type === "color" ? ' type="color"' : type === "url" ? ' type="url" placeholder="https://"' : "") + ' value="' + esc(value) + '">' + note + "</label>";
  }
  const base = original => WORDS[String(original || "").replace(/\s+/g, " ").trim()]?.[0] || "";
  const RATES = [["r500", "500"], ["bulk", "1000"], ["r2000", "2000"], ["r5000", "5000"]];
  function ratesTable(p, n) {
    const cell = (row, k, label, attrs) => '<td><input aria-label="' + label + '" data-path="' + n + ".sizes." + row + "." + k + '" value="' + esc(p.sizes[row][k] ?? "") + '" ' + attrs + "></td>";
    return '<h4>Sizes and rates</h4>' + (p.sizes.length ? '<div class="scroll"><table class="rates"><thead><tr><th>Size (inch)</th>' + RATES.map(r => "<th>₹ / bag<small>" + r[1] + " bags</small></th>").join("") + '<th>GSM</th><th>In Shop</th><th></th></tr></thead><tbody>' + p.sizes.map((s, i) => "<tr>" + cell(i, "size", "Size", 'placeholder="12x16" size="6"') + RATES.map(r => cell(i, r[0], "Rate for " + r[1] + " bags", 'inputmode="decimal" size="5"')).join("") + cell(i, "gsm", "GSM", 'size="6"') + '<td><input type="checkbox" aria-label="Show this size in Shop" data-path="' + n + ".sizes." + i + '.shop"' + (s.shop !== false ? " checked" : "") + '></td><td><button type="button" class="link-danger" data-do="size-delete" data-n="' + n + '" data-row="' + i + '" aria-label="Delete size ' + esc(s.size) + '">Delete</button></td></tr>').join("") + "</tbody></table></div><p class=\"admin-note\">Fill in 1000 bags for every size. The others can stay empty: then the rate of the nearest smaller quantity is used, and 500 bags use the 1000 rate.</p>" : '<p class="admin-note">No rates yet. Customers see “Ask for rate”.</p>')
      + '<button type="button" class="btn ghost" data-do="size-add" data-n="' + n + '">+ Add a size</button>';
  }
  function record(key, r, n, total) {
    const L = LISTS[key], name = r[L.title] || "New " + L.one;
    const mark = key === "colours" ? '<i class="dot" style="background:' + esc(r.hex) + '"></i>' : key === "work" && r.photo ? '<img class="mini" src="' + esc(photoUrl(r.photo)) + '" alt="" loading="lazy">' : "";
    const side = key === "products" ? (r.hidden ? '<span class="badge">Hidden</span>' : "") + "<small>" + (r.sizes.length ? r.sizes.length + (r.sizes.length === 1 ? " size, from ₹" : " sizes, from ₹") + Math.min(...r.sizes.map(s => Number(s.bulk) || Infinity)) : "Ask for rate").replace("₹Infinity", "₹—") + "</small>" : "";
    return '<details class="record" data-n="' + n + '"' + (open[key] === n ? " open" : "") + "><summary>" + mark + "<b>" + esc(name) + "</b>" + side + '</summary><div class="fields">' + L.fields.map(f => field(f, r[f[0]], n + "." + f[0])).join("") + "</div>"
      + (key === "products" ? '<label class="keep"><input type="checkbox" data-path="' + n + '.hidden" data-not' + (r.hidden ? "" : " checked") + '>Show on the website</label><fieldset class="ticks"><legend>Good for</legend>' + Object.entries(SITE_BUSINESSES).map(([k, v]) => '<label class="keep"><input type="checkbox" data-biz="' + k + '" data-n="' + n + '"' + (r.biz.includes(k) ? " checked" : "") + ">" + esc(v) + "</label>").join("") + "</fieldset>" + ratesTable(r, n) : "")
      + '<details class="mr"><summary>Marathi text</summary><p class="admin-note">Optional. Without it, customers see your English text.</p><div class="fields">' + L.mr.map(k => { const f = L.fields.find(f => f[0] === k); return field([k, f[1] + " in Marathi", f[2] === "text" ? "text" : f[2]], r.mr?.[k] || "", n + ".mr." + k, base(r[k])); }).join("") + "</div></details>"
      + '<div class="record-actions"><button type="button" class="btn ghost" data-do="up" data-n="' + n + '"' + (n ? "" : " disabled") + '>Move up</button><button type="button" class="btn ghost" data-do="down" data-n="' + n + '"' + (n < total - 1 ? "" : " disabled") + '>Move down</button><button type="button" class="btn danger-btn" data-do="delete" data-n="' + n + '">Delete ' + L.one + "</button></div></details>";
  }
  const shell = (key, inner) => '<div class="site-head"><h2>' + TITLES[key] + '</h2><p class="admin-note">' + HELP[key] + "</p></div>" + inner
    + '<div class="save-bar"><button type="button" class="btn" data-do="save">Save changes</button>' + (content[key] ? '<button type="button" class="btn ghost" data-do="reset">Go back to original</button>' : "") + '<p class="admin-feedback" role="status">' + (dirty.has(key) ? "Not saved yet." : "") + "</p></div>";
  function drawPart(key) {
    const box = document.querySelector('[data-part="' + key + '"]');
    if (!box) return;
    if (!ready) { box.innerHTML = "<p>Loading…</p>"; return; }
    if (key === "shop") box.innerHTML = shell(key, '<div class="fields">' + SHOP.map(f => field(f, draft.shop[f[0]], f[0])).join("") + "</div>");
    else if (key === "texts") box.innerHTML = shell(key, '<div class="filters"><label>Page<select data-text-page>' + pages.map(([f, n]) => '<option value="' + f + '"' + (f === page ? " selected" : "") + ">" + n + '</option>').join("") + '</select></label><label>Language<select data-text-lang><option value="en">English</option><option value="mr"' + (language === "mr" ? " selected" : "") + '>मराठी</option><option value="hi"' + (language === "hi" ? " selected" : "") + '>हिंदी</option></select></label></div><div class="text-rows">' + textRows() + "</div>");
    else box.innerHTML = shell(key, '<div class="records">' + (draft[key].map((r, i) => record(key, r, i, draft[key].length)).join("") || "<p>Nothing here yet.</p>") + '</div><button type="button" class="btn ghost add-record" data-do="add">+ Add a ' + LISTS[key].one + "</button>");
  }
  function drawWebsite() {
    $("site-parts").innerHTML = WEBSITE.map(k => '<button type="button" data-open-part="' + k + '" aria-pressed="' + (k === part) + '">' + TITLES[k] + (dirty.has(k) ? " •" : "") + "</button>").join("");
    $("site-part").innerHTML = '<section class="panel" data-part="' + part + '"></section>';
    drawPart(part);
    if (part === "texts") loadPage();
  }

  // ---- page text: every sentence of the chosen page, read from the page itself
  const clean = s => s.replace(/\s+/g, " ").trim();
  async function loadPage() {
    const wanted = page, response = await fetch(page), doc = new DOMParser().parseFromString(await response.text(), "text/html");
    if (wanted !== page) return;
    const names = new Set(SITE_DEFAULTS.products.map(p => p.name)), found = new Set();
    // product names, the banner, photos and questions have their own places
    const walk = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
    for (let n; (n = walk.nextNode());) {
      const text = clean(n.nodeValue);
      if (/[A-Za-z\u0900-\u097F]{2}/.test(text) && !n.parentElement.closest("script,style,svg,option,[data-list],[data-info],#menu") && !names.has(text)) found.add(text);
    }
    pageTexts = [...found];
    const rows = document.querySelector(".text-rows"); if (rows) rows.innerHTML = textRows();
  }
  function textRows() {
    if (!pageTexts.length) return "<p>Loading…</p>";
    const n = { mr: 0, hi: 1 }[language];
    return pageTexts.map(from => {
      const original = n === undefined ? from : WORDS[from]?.[n] || "", now = draft.texts[from]?.[language] || "";
      return '<label class="wide">' + esc(from) + '<textarea rows="' + (from.length > 90 ? 3 : 1) + '" data-text="' + esc(from) + '" placeholder="' + esc(original || "No translation yet") + '">' + esc(now || original) + "</textarea></label>";
    }).join("");
  }

  // ---- changes
  const panelKey = el => el.closest("[data-part]")?.dataset.part;
  const mark = (key, text = "Not saved yet.") => { if (text === "Not saved yet.") dirty.add(key); const p = document.querySelector('[data-part="' + key + '"] .save-bar .admin-feedback'); if (p) p.textContent = text; };
  function change(e) {
    const el = e.target, key = panelKey(el);
    if (!key) return;
    if (el.dataset.textPage !== undefined) { page = el.value; pageTexts = []; drawPart("texts"); loadPage(); return; }
    if (el.dataset.textLang !== undefined) { language = el.value; drawPart("texts"); return; }
    if (el.dataset.text !== undefined) {
      const from = el.dataset.text, n = { mr: 0, hi: 1 }[language], original = n === undefined ? from : WORDS[from]?.[n] || "", to = clean(el.value);
      const row = { ...draft.texts[from] };
      if (to && to !== original) row[language] = to; else delete row[language];
      if (Object.keys(row).length) draft.texts[from] = row; else delete draft.texts[from];
      return mark(key);
    }
    if (el.dataset.biz) { const p = draft.products[el.dataset.n]; p.biz = el.checked ? [...p.biz, el.dataset.biz] : p.biz.filter(b => b !== el.dataset.biz); return mark(key); }
    if (el.dataset.photo !== undefined) return e.type === "change" ? upload(el, key) : undefined;
    if (!el.dataset.path) return;
    const steps = el.dataset.path.split("."), last = steps.pop();
    let at = draft[key];
    for (const s of steps) at = at[s] ??= {};
    at[last] = el.type === "checkbox" ? el.checked !== ("not" in el.dataset) : el.value;
    const L = LISTS[key];
    if (L && last === L.title && steps.length === 1) el.closest(".record").querySelector("summary b").textContent = el.value || "New " + L.one;
    mark(key);
  }
  // photos are made smaller on the phone before they are sent
  async function upload(input, key) {
    const file = input.files[0]; if (!file) return;
    mark(key, "Sending photo…");
    try {
      const url = URL.createObjectURL(file), image = new Image(); image.src = url;
      await image.decode().catch(() => { throw new Error("this photo could not be opened. Try a JPG photo."); });
      const scale = Math.min(1, 1200 / Math.max(image.naturalWidth, image.naturalHeight)), canvas = document.createElement("canvas");
      canvas.width = Math.round(image.naturalWidth * scale); canvas.height = Math.round(image.naturalHeight * scale);
      const pen = canvas.getContext("2d"); pen.fillStyle = "#fff"; pen.fillRect(0, 0, canvas.width, canvas.height); pen.drawImage(image, 0, 0, canvas.width, canvas.height); URL.revokeObjectURL(url);
      const { id } = await api("/api/admin/photos", { method: "POST", body: JSON.stringify({ data: canvas.toDataURL("image/jpeg", .82).split(",")[1] }) });
      const n = Number(input.dataset.photo.split(".")[0]);
      draft[key][n].photo = id; open[key] = n; dirty.add(key); drawPart(key); mark(key);
    } catch (error) { mark(key, "Photo not added: " + error.message); }
  }
  const newId = name => { const start = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 30) || "bag"; let id = start, n = 2; while (draft.products.some(p => p.id === id)) id = start + "-" + n++; return id; };
  function keep(result, key) {
    // this browser shows the new content at once
    try { const store = JSON.parse(localStorage.getItem("jsbp-content") || "{}"); if (result) store[key] = result.data; else delete store[key]; localStorage.setItem("jsbp-content", JSON.stringify(store)); sessionStorage.removeItem("jsbp-content"); } catch (e) {}
    if (result) { content[key] = result.data; saved[key] = result.saved; } else { delete content[key]; delete saved[key]; }
    dirty.delete(key); Object.assign(draft, { [key]: key === "shop" ? { ...SITE_DEFAULTS.shop, ...content.shop } : copy(content[key] || SITE_DEFAULTS[key]) });
    if (WEBSITE.includes(key)) drawWebsite(); else drawPart(key);
    if (key === "products") window.JSBP_ADMIN.bagsChanged();
  }
  async function press(e) {
    const chip = e.target.closest("[data-open-part]");
    if (chip) { part = chip.dataset.openPart; drawWebsite(); $("site-parts").querySelector('[aria-pressed="true"]').focus(); return; }
    const b = e.target.closest("[data-do]"), key = b && panelKey(b);
    if (!key) return;
    const n = Number(b.dataset.n), rows = draft[key], act = b.dataset.do, L = LISTS[key];
    const redraw = now => { open[key] = now; dirty.add(key); drawPart(key); };
    if (act === "add") { rows.push(L.fresh()); redraw(rows.length - 1); const last = document.querySelector('[data-part="' + key + '"] .record[open]'); last.scrollIntoView({ block: "center" }); last.querySelector("input:not([type=file]),textarea")?.focus({ preventScroll: true }); }
    if (act === "delete" && confirm("Delete " + (rows[n][L.title] || "this " + L.one) + "? It is removed from the website when you press Save changes.")) { rows.splice(n, 1); redraw(-1); }
    if (act === "up" || act === "down") { const to = n + (act === "up" ? -1 : 1); rows.splice(to, 0, ...rows.splice(n, 1)); redraw(to); }
    if (act === "size-add") { rows[n].sizes.push({ size: "", gsm: "", one: null, bulk: "", shop: true }); redraw(n); document.querySelector('[data-part="products"] .record[open] tbody tr:last-child input').focus(); }
    if (act === "size-delete" && confirm("Delete size " + (rows[n].sizes[b.dataset.row].size || "") + "?")) { rows[n].sizes.splice(Number(b.dataset.row), 1); redraw(n); }
    if (act === "save") {
      if (key === "products") rows.forEach(p => { p.id ||= newId(p.name); });
      b.disabled = true; mark(key, "Saving…");
      try { keep(await api("/api/admin/content/" + key, { method: "POST", body: JSON.stringify({ data: draft[key], saved: saved[key] || "" }) }), key); mark(key, "Saved. The website now shows this."); }
      catch (error) { dirty.add(key); mark(key, "Not saved: " + error.message); b.disabled = false; }
    }
    if (act === "reset" && confirm("Go back to the original " + TITLES[key].toLowerCase() + "? Your changes in this part are removed.")) {
      b.disabled = true;
      try { await api("/api/admin/content/" + key + "/reset", { method: "POST" }); keep(null, key); mark(key, "The original is back."); }
      catch (error) { mark(key, "Not changed: " + error.message); b.disabled = false; }
    }
  }
  for (const id of ["products-panel", "site-panel"]) {
    $(id).addEventListener("input", change); $(id).addEventListener("change", e => { if (e.target.dataset.photo !== undefined) change(e); }); $(id).addEventListener("click", press);
    $(id).addEventListener("toggle", e => { const r = e.target; if (!r.classList.contains("record")) return; const key = panelKey(r), n = Number(r.dataset.n); if (r.open) open[key] = n; else if (open[key] === n) open[key] = -1; }, true);
  }
  addEventListener("beforeunload", e => { if (dirty.size) e.preventDefault(); });
  // Refresh brings the newest copy; changes that were not saved go away only after a yes
  window.JSBP_ADMIN.loadSite = () => {
    if (dirty.size && !confirm("Your changes in " + [...dirty].map(k => TITLES[k]).join(", ") + " are not saved. Remove them and load again?")) return;
    dirty.clear();
    return load().catch(error => {
    ready = false; const text = "<p>Could not load: " + esc(error.message) + ". Press Refresh in a minute.</p>";
    document.querySelectorAll("[data-part]").forEach(p => { p.innerHTML = text; });
  });
  };
  window.JSBP_ADMIN.bags = () => ready ? content.products || SITE_DEFAULTS.products : SITE_DEFAULTS.products;
  window.JSBP_ADMIN.shop = () => ({ ...SITE_DEFAULTS.shop, ...content.shop });
})();
