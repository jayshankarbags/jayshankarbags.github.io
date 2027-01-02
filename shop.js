// Bags and rates are changed in the admin page (Products). The built-in copy is in content.js.
const PRODUCTS = SITE.visible;

const KEY = "jsbp-cart";
let memory = [];
function getCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (Array.isArray(saved)) memory = saved.filter(i => PRODUCTS.some(p => p.id === i.id));
  } catch (e) {}
  return memory;
}
function setCart(cart) {
  memory = cart;
  try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch (e) {}
  badge(); dispatchEvent(new Event("jsbp-cart"));
}
function badge() {
  document.querySelectorAll(".count").forEach(el => el.textContent = getCart().length);
}
const product = id => PRODUCTS.find(p => p.id === id);
const money = n => n % 1 ? n.toFixed(2) : n.toLocaleString("en-IN");
const range = (a, b) => "\u20B9" + money(a) + (a === b ? "" : "\u2013" + money(b));
const priceText = p => p.price ? "Approx. " + range(...p.price) + " / bag" : "Price on request";

// the rate follows the quantity in the cart
const rateOf = i => SITE.rate(i.id, i.size, i.qty);
// A bag added without the design tool can still get a logo here. A logo from the design tool is part of that design, so it is changed there.
const logoTool = (i, n) => i.logoUploaded && !i.logoThumb ? "" : `<div class="cart-logo">${/^data:image\//.test(i.logoThumb || "") ? `<img src="${SITE.esc(i.logoThumb)}" alt="">` : ""}<label class="cart-add"><span>${i.logoThumb ? "Change logo" : "Add logo"}</span><input type="file" accept="image/png,image/jpeg,image/webp" data-logo="${n}"></label><small role="status"></small></div>`;
async function addLogo(input) {
  const n = Number(input.dataset.logo), file = input.files[0], tool = input.closest(".cart-logo"), note = tool.querySelector("small"), before = JSON.stringify(getCart()[n]);
  if (!file) return false;
  const stop = text => { note.textContent = text; input.value = ""; input.disabled = false; return false; };
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) return stop("Please upload a PNG, JPG or WEBP image.");
  if (file.size > 20 * 1024 * 1024) return stop("This picture is too large. Please send it on WhatsApp.");
  input.disabled = true; note.textContent = "Adding your logo…";
  try {
    const image = await createImageBitmap(file), k = Math.min(1, 120 / Math.max(image.width, image.height)), small = document.createElement("canvas");
    small.width = Math.max(1, Math.round(image.width * k)); small.height = Math.max(1, Math.round(image.height * k));
    small.getContext("2d").drawImage(image, 0, 0, small.width, small.height); image.close();
    const files = await OrderFiles.save({ logo: file }, getCart()[n].files), cart = getCart();
    if (!files) throw new Error("not kept");
    if (JSON.stringify(cart[n]) !== before) return stop("The cart was changed. Please add the logo again.");
    Object.assign(cart[n], { files, logoUploaded: true, logoThumb: small.toDataURL("image/webp", .8) });
    setCart(cart);
    return true;
  } catch (error) { return stop("Could not add this logo. Please send it on WhatsApp."); }
}
const list = document.getElementById("cart");
if (list) {
  const checkout = document.getElementById("checkout");
  const draw = () => {
    const cart = getCart();
    checkout.hidden = document.getElementById("cart-sum").hidden = !cart.length;
    if (!cart.length) {
      list.innerHTML = '<div class="empty-cart"><h2>Your cart is empty.</h2><p><a class="btn" href="products.html">Browse bags</a></p></div><h2 class="empty-title">Shop by bag type</h2><div class="empty-bags">' + SITE.visible.map((p, i) => {
        const shape = p.shape || p.id, colour = ["Red", "Green", "Orange", "Blue", "Maroon", "Purple"][i % 6];
        return `<a href="products.html?type=${encodeURIComponent(p.id)}"><img data-bag="${SITE.esc(shape)}" data-colour="${colour}" src="${SITE.picture(shape, colour) || "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"}" width="420" height="462" alt=""><span>${SITE.esc(p.name)}</span></a>`;
      }).join("") + "</div>";
      return;
    }
    let low = 0, high = 0, unpriced = false;
    list.innerHTML = cart.map((i, n) => {
      const rate = rateOf(i), p = { ...product(i.id), price: rate && [rate, rate] };
      if (!p.price) unpriced = true; else { low += p.price[0] * i.qty; high += p.price[1] * i.qty; }
      return `<div class="row"><img data-bag="${p.shape}" data-colour="${SITE.esc(i.colour)}" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" alt="">
        <div><strong>${SITE.esc(p.name)}</strong><br><span></span><br><small class="cart-print"></small><br>${priceText(p)}${logoTool(i, n)}</div>
        <label>Qty<input type="number" min="${SITE.min}" value="${Number(i.qty)}" data-n="${n}">${Number(i.qty) < SITE.min ? `<small><b>${SITE.minText}</b></small>` : ""}</label>
        <button type="button" class="btn ghost" data-remove="${n}">Remove</button></div>`;
    }).join("");
    document.getElementById("sum-total").textContent = unpriced ? "Total: we will confirm on WhatsApp" : "Approx. total: " + range(Math.round(low), Math.round(high));
    document.getElementById("sum-lines").replaceChildren(...cart.map(i => {
      const line = document.createElement("div"), name = document.createElement("dt"), amount = document.createElement("dd");
      name.textContent = product(i.id).name;
      amount.textContent = "× " + Number(i.qty).toLocaleString("en-IN");
      line.append(name, amount); return line;
    }));
    list.querySelectorAll(".row strong + br + span").forEach((s, n) => s.textContent = cart[n].colour + ", size " + cart[n].size);
    list.querySelectorAll(".cart-print").forEach((s, n) => {
      const item = cart[n], details = [];
      if (item.frontText) details.push(["Front side", item.frontText]);
      if (item.backText) details.push(["Back side", item.backText]);
      if (item.logoUploaded) details.push(["Logo uploaded"]);
      if (item.notes) details.push(...item.notes.split(" | ").filter(t => !t.startsWith("Print colours: ")).map(t => /^(Design|Line|Phone|Address|Print colours): /.test(t) ? t.split(/: (.*)/s).slice(0, 2) : ["Notes", t]));
      s.replaceChildren(...details.map(([label, value]) => {
        const line = document.createElement("span"), name = document.createElement("span");
        name.textContent = label; line.append(name, value ? ": " + value : "");
        return line;
      }));
      s.hidden = !details.length;
      // the customer's own design instead of the sample bag
      const pic = s.closest(".row").querySelector("img");
      if (/^data:image\//.test(item.thumb || "")) { pic.removeAttribute("data-bag"); pic.src = item.thumb; pic.className = "my-design"; }
    });
  };
  list.addEventListener("change", async e => {
    if (e.target.dataset.logo !== undefined) { if (await addLogo(e.target)) draw(); return; }
    const n = e.target.dataset.n, cart = getCart();
    if (n === undefined) return;
    cart[n].qty = Math.max(1, Math.floor(Number(e.target.value)) || 1);
    setCart(cart); draw();
  });
  list.addEventListener("click", e => {
    const n = e.target.dataset.remove;
    if (n === undefined) return;
    const cart = getCart(); cart.splice(Number(n), 1); setCart(cart); draw();
  });
  checkout.addEventListener("submit", async e => {
    e.preventDefault();
    if (getCart().some(i => !(Number(i.qty) >= SITE.min))) { document.getElementById("sent").textContent = SITE.minText; return; }
    const submit = document.getElementById("place-order");
    if (submit) { submit.disabled = true; submit.textContent = "Preparing order…"; }
    try {
      const d = new FormData(checkout);
      let orderId = "";
      const items = getCart().map(i => ({
        product_id: i.id, product_name: product(i.id).name, colour: i.colour,
        size: i.size, quantity: Number(i.qty), rate: rateOf(i),
        front_text: i.frontText || "", back_text: i.backText || "",
        notes: i.notes || "", print_ink: i.printInk || "", print_font: i.printFont || "",
        ...(i.logoUploaded ? { logo: true } : {}), ...(i.files ? { files: i.files } : {})
      }));
      const customer = { name: String(d.get("name") || "").trim(), mobile: String(d.get("mobile") || "").trim(), email: String(d.get("email") || "").trim(),
        address: String(d.get("address") || "").trim(), print_text: String(d.get("print") || "").trim() };
      const key = JSON.stringify([customer, items]);
      let last = {};
      try { last = JSON.parse(localStorage.getItem("jsbp-pending-order") || "{}"); } catch (e) {}
      orderId = last.key === key ? last.id
        : "JSBP-" + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 6).toUpperCase();
      localStorage.setItem("jsbp-pending-order", JSON.stringify({ key, id: orderId }));
      const payload = { order_number: orderId, customer_name: customer.name, customer_mobile: customer.mobile, customer_email: customer.email,
        delivery_address: customer.address, print_text: customer.print_text, items, status: "Pending" };
      const cfg = window.JSBP_CONFIG || {};
      let savedOnline = false, quote = null, logos = new Set();
      if (cfg.apiBase) {
        let response = null, result = {};
        const abort = new AbortController();
        document.getElementById("sent").textContent = "Saving your order. This can take up to a minute…";
        const timer = setTimeout(() => abort.abort(), 70000);
        try {
          response = await fetch(cfg.apiBase.replace(/\/$/, "") + "/api/orders", {
            method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
            signal: abort.signal
          });
          result = await response.json();
        } catch (error) {
          console.warn("Order server unavailable:", error.message);
        } finally {
          clearTimeout(timer);
        }
        // Wrong details are shown to the customer. Any server problem goes to WhatsApp instead.
        if (response && response.status === 400) throw new Error(result.error || "Please check your details.");
        if (response && response.ok && result.order) {
          orderId = result.order.order_number;
          payload.order_number = orderId;
          savedOnline = true; quote = result.quote || null;
          // before WhatsApp opens, because phones may stop this page when it does
          if (items.some(i => i.files) && window.OrderFiles) {
            document.getElementById("sent").textContent = "Order saved. Sending your logo and design…";
            logos = await OrderFiles.send(cfg.apiBase.replace(/\/$/, ""), orderId, customer.mobile, items.map(i => i.files));
          }
        }
      }
      if (!savedOnline) {
        const localOrders = JSON.parse(localStorage.getItem("jsbp-local-orders") || "[]");
        localOrders.unshift({ ...payload, created_at: new Date().toISOString(), local_only: true });
        localStorage.setItem("jsbp-local-orders", JSON.stringify(localOrders));
      }
      // remembered for the "You" page and order tracking on this device
      try {
        if (d.get("remember")) {
          const mine = JSON.parse(localStorage.getItem("jsbp-my-orders") || "[]").filter(o => o.id !== orderId);
          mine.unshift({ id: orderId, mobile: customer.mobile, date: new Date().toISOString(), saved: savedOnline, items: getCart() });
          localStorage.setItem("jsbp-my-orders", JSON.stringify(mine.slice(0, 20)));
          localStorage.setItem("jsbp-me", JSON.stringify({ name: customer.name, mobile: customer.mobile, email: customer.email, address: customer.address }));
        }
      } catch (e) {}
      const lines = items.map((i,n) => `${n+1}. ${i.product_name} - ${i.colour}, ${i.size}, qty ${i.quantity}${i.front_text ? "\n   Front: "+i.front_text : ""}${i.back_text ? "\n   Back: "+i.back_text : ""}${i.notes ? "\n   Notes: "+i.notes : ""}${i.logo ? "\n   Logo: "+(logos.has(i.files) ? "Saved with the order" : "Please attach your logo here") : ""}`).join("\n");
      const message = `New order: ${orderId}\n${lines}\n\nName: ${customer.name}\nMobile: ${customer.mobile}${customer.email ? "\nEmail: " + customer.email : ""}\nAddress: ${customer.address}\nText to print: ${customer.print_text}\n\nOnline order record: ${savedOnline ? "Saved" : "Not saved"}`
        + (quote ? "\n\n" + Quote.text(items, quote) : "")
        + (savedOnline ? `\nTrack: ${new URL("track.html?order=" + orderId, location.href).href}` : "");
      document.getElementById("sent").textContent = savedOnline
        ? items.some(i => i.logo && !logos.has(i.files)) ? "Order saved, but your logo was not sent. Please attach it in WhatsApp."
          : "Order saved successfully. WhatsApp will open to notify our team."
        : "WhatsApp will open. Please press Send to place your order.";
      if (savedOnline) {
        const link = document.createElement("a");
        link.href = "track.html?order=" + encodeURIComponent(orderId);
        link.textContent = "Track your order";
        document.getElementById("sent").append(" ", orderId, " ", link);
      }
      document.getElementById("cart-quote").replaceChildren(...(quote ? [Quote.box({ number: orderId, date: Date.now(), items, quote }, [customer.name, customer.mobile, customer.address])] : []));
      const url = `https://wa.me/${BUSINESS.whatsapp}?text=${encodeURIComponent(message)}`;
      // Keep the cart if the order was not saved, so the customer can send it again.
      if (savedOnline) { localStorage.removeItem("jsbp-pending-order"); setCart([]); draw(); }
      // Phones can block a new tab after waiting for the server; then open in this tab.
      if (!window.open(url, "_blank")) window.location.href = url;
    } catch (err) {
      document.getElementById("sent").textContent = "Order could not be saved: " + (err.message || "Please try WhatsApp enquiry.");
    } finally {
      if (submit) { submit.disabled = false; submit.textContent = "Place order on WhatsApp"; }
    }
  });
  SITE.onChange(draw);
  window.OrderFiles?.tidy();
  const api = (window.JSBP_CONFIG || {}).apiBase;
  if (api && getCart().length) fetch(api.replace(/\/$/, "") + "/api/health").catch(() => {});
}
badge();

const catalogue = document.getElementById("catalogue");
if (catalogue) catalogue.addEventListener("click", e => {
  const b = e.target.closest("button[data-size]");
  if (!b) return;
  const cart = getCart();
  cart.push({ id: "d-cut", colour: b.dataset.colour, size: b.dataset.size, qty: SITE.min, rate: Number(b.dataset.rate) });
  setCart(cart);
  document.getElementById("catmsg").textContent = "Added " + b.dataset.colour + " " + b.dataset.size + " to cart.";
  b.textContent = "Added \u2713";
});
