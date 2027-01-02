// Shop listing: cards, filters and sorting. Uses PRODUCTS, getCart, setCart from shop.js and SITE from content.js
const BUSINESSES = SITE_BUSINESSES;
// one card for every size with a rate; a bag without rates gets one "Ask for rate" card
const ITEMS = [];
function fillItems() {
  ITEMS.length = 0;
  PRODUCTS.forEach(p => {
    const sizes = SITE.shopSizes(p);
    sizes.forEach(s => ITEMS.push({ ...p, size: s.size, price: [s.bulk, s.bulk], rate: s.bulk }));
    if (!sizes.length) ITEMS.push({ ...p, size: "", price: null });
  });
}

function bagPreview(type, colour, size) {
  return '<img class="bag-preview-photo" data-bag="'+type+'" data-colour="'+SITE.esc(colour)+'" src="'+(SITE.picture(type,colour)||"data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7")+'"'+(document.getElementById("store")?"":' loading="lazy"')+' alt="'+SITE.esc(colour)+' non-woven '+type+' bag, size '+(size||"custom")+'">';
}
const SHELF = ["Red","Blue","Green","Black","Orange","Purple","Brown","Pink","Yellow","Milky White","White"];
const shelf = () => { const names = SITE.colours.map(c => c.name), first = SHELF.filter(c => names.includes(c)); return first.length ? first : names; };
// the picture of a bag stands in a room of its own colour; white bags get a silver room, or nobody would see them
const room = name => {
  const hex = SITE.colours.find(c => c.name === name)?.hex || "#0f6b66";
  return Math.min(...[1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))) > 200 ? "#9fb0bc" : hex;
};
function itemCard(item, chosen) {
  const i = ITEMS.indexOf(item);
  const shade = typeof chosen === "string" ? chosen : shelf()[i % shelf().length];
  const defaultSize = item.size || "12x16";
  const sizeText = item.size ? SITE.niceSize(item.size) : "Any size";
  const link = `product.html?id=${item.id}&colour=${encodeURIComponent(shade)}` + (item.size ? "&size=" + item.size : "");
  // little text on the card; colour and quantity open only when asked for
  return `<article class="item bag-item-card" data-id="${item.id}">
    <a class="pic bag-pic" href="${link}" data-size="${defaultSize}" style="--c:${SITE.esc(room(shade))}">${bagPreview(item.shape,shade,defaultSize)}</a>
    <h3><a href="${link}">${SITE.esc(item.name)}</a></h3>
    <p class="dim">${sizeText}</p>
    <p class="price">${item.price ? "₹" + (item.price[0] % 1 ? item.price[0].toFixed(2) : item.price[0]) + " / bag" : "Ask for rate"}</p>
    <details class="buy"><summary>Add to cart</summary><form data-i="${i}">${item.size ? "" : '<label>Size (inch)<input name="size" value="12x16" placeholder="e.g. 12x16" required></label>'}
      <label>Colour<select name="colour">${[...SITE.colours.map(c => c.name), "Custom Colour"].map(c => `<option${c === shade ? " selected" : ""}>${SITE.esc(c)}</option>`).join("")}</select></label>
      <label>Quantity<input name="qty" type="number" min="${SITE.min}" value="1000" required></label>
      <small>${SITE.minText}</small>
      <button class="btn">Add</button>
      <p class="added" role="status"></p>
    </form></details></article>`;
}
document.addEventListener("change", e => {
  const f=e.target.closest(".bag-item-card form");
  if(!f)return;
  const card=f.closest(".bag-item-card"), item=ITEMS[Number(f.dataset.i)];
  const size=item.size || f.elements.size.value.trim() || "12x16";
  const colour=f.elements.colour.value;
  const pic=card.querySelector(".bag-pic");
  pic.innerHTML=bagPreview(item.shape,colour,size);
  pic.style.setProperty("--c",room(colour));
  pic.dataset.size=size;
});
document.addEventListener("input", e => {
  if(!e.target.matches(".bag-item-card input[name=size]"))return;
  const card=e.target.closest(".bag-item-card"), f=e.target.form, item=ITEMS[Number(f.dataset.i)];
  const size=e.target.value.trim() || "12x16";
  card.querySelector(".bag-pic").innerHTML=bagPreview(item.shape,f.elements.colour.value,size);
});

// the price on the card follows the quantity
document.addEventListener("input", e => {
  if (!e.target.matches(".bag-item-card input[name=qty]")) return;
  const item = ITEMS[Number(e.target.form.dataset.i)], rate = item.size && SITE.rate(item.id, item.size, e.target.value || undefined);
  if (rate) e.target.closest(".bag-item-card").querySelector(".price").textContent = SITE.money(rate) + " / bag";
});

document.addEventListener("submit", e => {
  const f = e.target;
  if (f.dataset.i === undefined) return;
  e.preventDefault();
  const item = ITEMS[f.dataset.i], cart = getCart(), size = item.size || f.elements.size.value.trim(), qty = Number(f.elements.qty.value), rate = SITE.rate(item.id, size, qty);
  cart.push({ id: item.id, colour: f.elements.colour.value, size, qty, ...(rate ? { rate } : {}) });
  setCart(cart);
  f.querySelector(".added").innerHTML = 'Added. <a href="cart.html">View cart</a>';
});

// home page rows
SITE.onChange(() => {
  fillItems();
  for (const [id, own] of [["row-dcut", true]]) {
    const row = document.getElementById(id);
    if (!row) continue;
    const cards = ITEMS.filter(i => (i.id === "d-cut") === own);
    row.innerHTML = cards.map(i => itemCard(i)).join("");
    row.closest("section").hidden = !cards.length;
  }
});

// home page banner
if (document.querySelector(".slide")) {
  let now = 0, slides, dots;
  const show = n => {
    now = n;
    slides.forEach((s, i) => s.hidden = i !== n);
    dots.forEach((d, i) => d.setAttribute("aria-pressed", i === n));
  };
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const timer = still ? 0 : setInterval(() => show((now + 1) % slides.length), 5000);
  SITE.onChange(() => {
    slides = document.querySelectorAll(".slide"); dots = document.querySelectorAll(".dots button");
    dots.forEach((d, i) => d.addEventListener("click", () => { show(i); clearInterval(timer); }));
    show(0);
  });
}

// shop page filters
const store = document.getElementById("store");
if (store) {
  const filters = document.getElementById("filters");
  const box = (name, value, label) => `<label class="check"><input type="checkbox" name="${name}" value="${value}"><span>${label}</span></label>`;
  const sizeList = () => [...new Set(ITEMS.map(i => i.size).filter(Boolean))].sort((a, b) => parseFloat(a) - parseFloat(b) || parseFloat(a.split("x")[1]) - parseFloat(b.split("x")[1]));
  const fillFilters = () => {
    document.getElementById("f-type").innerHTML = PRODUCTS.map(p => box("type", p.id, SITE.esc(p.name))).join("");
    document.getElementById("f-size").innerHTML = sizeList().map(s => box("size", s, SITE.niceSize(s))).join("");
  };
  fillFilters();
  document.getElementById("f-biz").innerHTML = Object.entries(BUSINESSES).map(([k, v]) => box("biz", k, v)).join("");
  const params = new URLSearchParams(location.search);
  const search = document.getElementById("shop-search");
  if (params.get("q")) search.value = params.get("q");
  // "D cut", "12 x 16" and Marathi or Hindi words find the same bags
  const plain = s => s.toLowerCase().replace(/\b([du])[\s-]?cut/g, "$1cut").replace(/डी[\s-]?कट/g, "dcut").replace(/यू[\s-]?कट/g, "ucut").replace(/(\d+)\s*(?:x|×|\*|by)\s*(\d+)/g, "$1x$2");
  const WORDS_FOR = { textile: "cloth clothes garment textile saree कपडे कपडा कापड कपड़े कपड़ा साडी साड़ी", sweets: "sweets bakery mithai मिठाई बेकरी", grocery: "grocery kirana vegetable किराणा किराना भाजी सब्जी", medical: "medical medicine pharmacy मेडिकल औषध दवा", food: "hotel restaurant food parcel हॉटेल होटल जेवण खाना", events: "wedding marriage event gift lagna shaadi लग्न शादी गिफ्ट" };
  const TYPE_WORDS = { "loop-handle": "लूप हँडल हैंडल", box: "बॉक्स", "side-gusset": "गसेट", drawstring: "दोरी डोरी" };
  // every bag comes in every colour, so a colour word paints the results instead of hiding bags
  const COLOUR_WORDS = { Red: "red lal लाल", Maroon: "maroon मरून मरुन", Blue: "blue nila neela निळा निळी निळे नीला नीली", Green: "green hirva hara हिरवा हिरवी हिरवे हरा हरी", Black: "black kala kali काळा काळी काळे काला काली", White: "white pandhra safed पांढरा पांढरी पांढरे सफेद सफ़ेद", Yellow: "yellow pivla pila पिवळा पिवळी पिवळे पीला पीली", Orange: "orange narangi केशरी नारंगी", Purple: "purple jambhla जांभळा जांभळी जांभळे बैंगनी", Pink: "pink gulabi गुलाबी", Brown: "brown तपकिरी भूरा भूरी" };
  const colourOf = w => SITE.colours.map(c => c.name).find(c => c.toLowerCase() === w || COLOUR_WORDS[c]?.split(" ").includes(w));
  const textOf = i => plain([i.name, i.desc, i.size, TYPE_WORDS[i.id] || "", "bag bags inch non woven printed पिशवी पिशव्या बॅग बैग थैली इंच", i.mr?.name || "", ...i.biz.map(b => WORDS_FOR[b])].join(" "));
  const tickFromLink = () => ["type", "biz"].forEach(name => {
    const el = filters.querySelector(`[name="${name}"][value="${CSS.escape(params.get(name) || "")}"]`);
    if (el) el.checked = true;
  });
  tickFromLink();
  // A category or a search goes straight to the bags: the banner makes way and the title says what is shown
  const main = document.querySelector("main"), title = document.getElementById("shop-title"), help = document.getElementById("search-help"), pin = document.getElementById("shop-pin"), go = document.getElementById("shop-go");
  const focusBags = () => { if (!main.classList.contains("focused")) { main.classList.add("focused"); scrollTo({ top: 0, behavior: "instant" }); } };
  if (params.get("q") || params.get("type") || params.get("biz")) focusBags();
  // things people type here that are not bags
  const PIN_WORD = /^(pin|pin-?cod?e?|pincod.*|zip|deliver.*|courier|पिन|पिनकोड|डिलिव्हरी|डिलीवरी|कुरिअर|कूरियर)$/;
  const RATE_WORD = /^(rates?|price|prices|cost|bhav|dar|दर|भाव|रेट|किंमत|कीमत|code|कोड)$/;
  const PAGES = [[/^(track.*|status|orders?|ऑर्डर|ट्रॅक|ट्रैक)$/, "Track order", "track.html"], [/^(contact|phone|call|mobile|address|map|location|संपर्क|फोन|पत्ता|पता|नकाशा)$/, "Contact", "contact.html"], [/^(design|logo|डिझाइन|डिझाईन|डिज़ाइन|लोगो)$/, "Design your bag", "product.html?id=d-cut#customizer"], [/^(calculator|calculate|कॅल्क्युलेटर)$/, "Rate calculator", "calculator.html"], [/^(cart|कार्ट)$/, "Cart", "cart.html"]];
  const pinInput = document.getElementById("shop-pincode"), pinButton = pin.querySelector("button"), pinStatus = pin.querySelector("p");
  pin.addEventListener("submit", e => { e.preventDefault(); checkPin(pinInput, pinButton, pinStatus); });
  let lastPin = "";
  const sideHelp = words => {
    const code = words.join("").match(/^\D*([1-9]\d{5})\D*$/)?.[1] || "", page = PAGES.find(p => words.some(w => p[0].test(w)));
    pin.hidden = !(code || words.some(w => PIN_WORD.test(w)) || (words.length === 1 && /^\d{3,6}$/.test(words[0])));
    if (code && code !== lastPin) { pinInput.value = code; pin.requestSubmit(); }
    lastPin = code;
    go.hidden = !page || !pin.hidden;
    if (page) { go.textContent = page[1]; go.href = page[2]; }
    help.hidden = pin.hidden && go.hidden;
    return words.filter(w => !PIN_WORD.test(w) && !RATE_WORD.test(w) && !PAGES.some(p => p[0].test(w)) && !(!pin.hidden && /^\d+$/.test(w)));
  };
  // colour dots: one tap shows every bag in that colour, the first dot shows mixed colours again
  const dots = document.getElementById("shop-colours");
  let picked = SITE.colours.some(c => c.name === params.get("colour")) ? params.get("colour") : "";
  const fillDots = () => dots.replaceChildren(...["", ...SITE.colours.map(c => c.name)].map(name => {
    const b = document.createElement("button"); b.type = "button"; b.dataset.name = name;
    b.setAttribute("aria-label", name || "All colours"); b.title = name || "All colours";
    if (name) b.style.setProperty("--c", SITE.colours.find(c => c.name === name).hex);
    b.addEventListener("click", () => { picked = name; draw(); });
    return b;
  }));
  const draw = () => {
    const d = new FormData(filters);
    const type = d.getAll("type"), biz = d.getAll("biz"), size = d.getAll("size");
    const words = plain(d.get("q")).split(/[\s,]+/).filter(Boolean), shade = words.map(colourOf).find(Boolean) || picked || undefined;
    dots.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", b.dataset.name === (shade || "")));
    if (words.length) focusBags();
    const q = sideHelp(words).filter(w => !colourOf(w)), max = Number(d.get("max")), sort = d.get("sort");
    const list = ITEMS.filter(i =>
      (!type.length || type.includes(i.id)) &&
      (!biz.length || biz.some(b => i.biz.includes(b))) &&
      (!size.length || size.includes(i.size)) &&
      (!max || (i.price && i.price[0] <= max)) &&
      (!q.length || q.every(w => textOf(i).includes(w))));
    const low = i => i.price ? i.price[0] : Infinity;
    if (sort === "low") list.sort((a, b) => low(a) - low(b));
    if (sort === "high") list.sort((a, b) => (b.price ? b.price[0] : -1) - (a.price ? a.price[0] : -1));
    store.innerHTML = list.map(i => itemCard(i, shade)).join("");
    title.textContent = biz.length === 1 && !type.length ? BUSINESSES[biz[0]] : type.length === 1 && !biz.length ? product(type[0]).name : "Shop all bags";
    const now = biz.length || type.length > 1 ? "" : type[0] || "all";
    document.querySelectorAll('.shop-categories a,#nav a[href^="products.html"]').forEach(l => (l.search || "?type=all") === "?type=" + now ? l.setAttribute("aria-current", "page") : l.removeAttribute("aria-current"));
    document.getElementById("found").textContent = list.length;
    document.getElementById("none").hidden = list.length > 0;
  };
  filters.addEventListener("input", draw);
  // another bag type changes only the bags, so the page does not have to open again
  let shown = location.search, opening = false;
  const openType = type => {
    shown = location.search; opening = true; filters.reset(); opening = false; if (search) search.value = ""; picked = "";
    filters.querySelectorAll('[name="type"]').forEach(b => { b.checked = b.value === type; });
    main.classList.remove("focused"); if (type) main.classList.add("focused");
    draw();
  };
  const typeOf = url => { const keys = [...url.searchParams.keys()]; return url.origin === location.origin && url.pathname === location.pathname && !url.hash && keys.every(k => k === "type") ? url.searchParams.get("type") || "" : null; };
  document.addEventListener("click", e => {
    const a = e.target.closest?.("a[href]");
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target) return;
    const url = new URL(a.href), type = typeOf(url);
    if (type === null) return;
    e.preventDefault();
    if (url.href !== location.href) history.pushState(null, "", url.href);
    openType(type); scrollTo({ top: 0, behavior: "instant" });
    const nav = document.getElementById("nav"); if (nav.classList.contains("open")) document.getElementById("menu").click();
  });
  addEventListener("popstate", () => { if (location.search === shown) return; const type = typeOf(new URL(location.href)); if (type === null) location.reload(); else openType(type); });
  const externalSearch = document.getElementById("shop-search");
  if (externalSearch) externalSearch.addEventListener("input", draw);
  // on phones the filters stay closed until the Filter button is tapped
  const side = filters.closest(".filter-sidebar"), toggle = document.getElementById("filter-toggle");
  const openFilters = on => { side.classList.toggle("open", on); toggle.setAttribute("aria-expanded", String(on)); };
  toggle.addEventListener("click", () => openFilters(!side.classList.contains("open")));
  filters.addEventListener("submit", e => { e.preventDefault(); openFilters(false); });
  filters.addEventListener("reset", () => { if (!opening) setTimeout(draw); });
  let first = true;
  SITE.onChange(() => { if (!first) { fillFilters(); tickFromLink(); } first = false; if (!SITE.colours.some(c => c.name === picked)) picked = ""; fillDots(); draw(); });
}
