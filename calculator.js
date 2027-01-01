// Rate calculator. Rates come from the admin page (content.js); a bag without a rate is priced on request.
(function () {
  const form = document.getElementById("calc"), f = form.elements;
  const total = document.getElementById("calc-total"), rateText = document.getElementById("calc-rate"), wa = document.getElementById("calc-wa");
  const money = n => "₹" + n.toLocaleString("en-IN", { maximumFractionDigits: 2 });
  const each = n => "₹" + (Number.isInteger(n) ? n : n.toFixed(2));
  const rate = () => SITE.rate(f.type.value, f.size.value, f.qty.value || undefined);
  // a bag with its own rates shows its own sizes; other bags show the common sizes
  function fillSizes() {
    const own = SITE.shopSizes(product(f.type.value)), sizes = own.length ? own : SITE.shopSizes(SITE_DEFAULTS.products[0]), before = f.size.value || "12x16";
    f.size.innerHTML = sizes.map(s => `<option value="${s.size}">${SITE.niceSize(s.size)}</option>`).join("");
    f.size.value = sizes.some(s => s.size === before) ? before : sizes[0].size;
  }
  function draw() {
    const qty = Math.floor(Number(f.qty.value)) || 0, r = rate();
    document.getElementById("calc-status").textContent = "";
    total.textContent = r && qty > 0 ? "Approx. total: " + money(r * qty) : "Price on request";
    rateText.textContent = r ? "Approx. " + each(r) + " / bag" : "";
    wa.href = "https://wa.me/" + BUSINESS.whatsapp + "?text=" + encodeURIComponent(
      `Rate request\nBag: ${product(f.type.value).name}\nSize: ${f.size.value} inch\nQuantity: ${qty}` + (r ? `\nWebsite estimate: ${money(r * qty)}` : ""));
  }
  f.type.addEventListener("change", () => { fillSizes(); draw(); });
  form.addEventListener("input", draw);
  form.addEventListener("submit", e => {
    e.preventDefault();
    const cart = getCart(), r = rate();
    cart.push({ id: f.type.value, colour: (SITE.colours.find(c => c.name === "White") || SITE.colours[0]).name, size: f.size.value, qty: Number(f.qty.value), ...(r ? { rate: r } : {}) });
    setCart(cart);
    document.getElementById("calc-status").innerHTML = 'Added. <a href="cart.html">View cart</a>';
  });
  SITE.onChange(() => {
    f.type.innerHTML = PRODUCTS.map(p => `<option value="${p.id}">${SITE.esc(p.name)}</option>`).join("");
    fillSizes(); draw(); drawList();
  });
  // full rate list, and the same list as a WhatsApp message (no number, so the person picks who gets it)
  function drawList() {
    const bags = SITE.visible.map(p => [p, SITE.shopSizes(p).filter(s => s.bulk)]).filter(b => b[1].length);
    document.getElementById("rate-list").hidden = !bags.length;
    document.getElementById("rate-tables").innerHTML = bags.map(([p, sizes]) => `<h3>${SITE.esc(p.name)}</h3><div class="scroll"><table><tr><th>Size</th>${SITE.tiers(sizes).map(n => `<th>${SITE.bags(n)}</th>`).join("")}</tr>${sizes.map(s => `<tr><td>${SITE.niceSize(s.size)}</td>${SITE.tiers(sizes).map(n => `<td>${each(SITE.tierRate(s, n))}</td>`).join("")}</tr>`).join("")}</table></div>`).join("");
  }
  const SHARE = {
    en: ["Jay Shankar Bag Printing, rate list", "bag", "Approximate rates. GST and freight extra.", "Order"],
    mr: ["जय शंकर बॅग प्रिंटिंग, दर यादी", "नग", "अंदाजे दर. GST आणि वाहतूक वेगळी.", "ऑर्डर"],
    hi: ["जय शंकर बैग प्रिंटिंग, रेट लिस्ट", "नग", "अनुमानित रेट. GST और भाड़ा अलग.", "ऑर्डर"]
  };
  document.getElementById("rate-share").addEventListener("click", e => {
    const t = SHARE[document.documentElement.lang] || SHARE.en;
    const list = SITE.visible.map(p => [p, SITE.shopSizes(p).filter(s => s.bulk)]).filter(b => b[1].length)
      .map(([p, sizes]) => `*${p.name}*\n` + sizes.map(s => `${s.size.replace("x", " × ")}: ` + (SITE.tiers([s]).length > 1 ? SITE.tiers([s]).map(n => `${n.toLocaleString("en-IN")} = ${each(SITE.tierRate(s, n))}`).join(", ") : `${each(s.bulk)} / ${t[1]}`)).join("\n")).join("\n\n");
    e.currentTarget.href = "https://wa.me/?text=" + encodeURIComponent(`${t[0]}\n\n${list}\n\n${t[2]}\n${t[3]}: ${new URL("products.html", location.href).href}\n${SITE.phone()}`);
  });
})();
