// App layout for phones: search on top, tab bar at the bottom. Also the Menu page and the "You" page.
(function () {
  const $ = id => document.getElementById(id);
  const root = document.documentElement;
  const read = (key, empty) => { try { return JSON.parse(localStorage.getItem(key)) || empty; } catch (e) { return empty; } };
  const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) { return false; } };
  const make = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };

  // phones, and phones that ask for the desktop site
  const small = matchMedia("(max-width:860px),(max-width:1100px) and (pointer:coarse)");
  const setMode = () => root.classList.toggle("app", small.matches && window.phoneDesk !== "desktop");
  small.addEventListener("change", setMode); setMode();

  // "Desktop site" is on in a phone browser: a button to change between the computer page and the phone page (see phone-fit.js)
  const other = window.phoneDesk === "desktop" ? "phone" : "desktop";
  const swap = () => {
    if (!window.phoneDesk) return;
    const b = make("button", { type: "button", className: "look-swap " + other, textContent: other === "phone" ? "Show mobile site" : "Show desktop site" });
    b.onclick = () => { try { sessionStorage.setItem("jsbp-fit", other); } catch (e) { return; } scrollTo(0, 0); location.reload(); };
    if (other === "phone") document.body.prepend(b); else (document.querySelector("footer") || document.body).append(b);
  };
  if (document.body) swap(); else document.addEventListener("DOMContentLoaded", swap);

  // The bars hide while typing. They come back a moment later, so they never land under a finger that is tapping a button.
  let back;
  const typing = e => e.target.matches?.("textarea,input:not([type=checkbox],[type=radio],[type=range],[type=file])");
  document.addEventListener("focusin", e => { if (typing(e)) { clearTimeout(back); root.classList.add("typing"); } });
  document.addEventListener("focusout", e => { if (typing(e)) { clearTimeout(back); back = setTimeout(() => root.classList.remove("typing"), 400); } });

  // sw.js keeps the website's files on the device, so the next page opens quickly on a slow connection (not in test browsers)
  if ("serviceWorker" in navigator && !navigator.webdriver) addEventListener("load", () => setTimeout(async () => {
    try {
      await navigator.serviceWorker.register("sw.js");
      (await navigator.serviceWorker.ready).active.postMessage(performance.getEntriesByType("resource").map(r => r.name));
    } catch (error) { console.warn("Files are not kept on this device:", error.message); }
  }, 3000));

  // ---- bottom tabs
  const icon = d => '<svg viewBox="0 0 24 24" aria-hidden="true">' + d + "</svg>";
  const page = location.pathname.split("/").pop() || "index.html";
  const TABS = [
    ["Home", "index.html", '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v10h13V10"/><path d="M10 20v-5.5h4V20"/>'],
    ["Shop", "products.html", '<path d="M4 9.5 5.5 4h13L20 9.5"/><path d="M5 9.5V20h14V9.5"/><path d="M4 9.5h16"/><path d="M9.5 20v-6h5v6"/>'],
    ["Design", "product.html?id=d-cut#customizer", '<path d="M5 8h14l1 12.500H4z"/><path d="M8.5 8V6.500a3.5 3.5 0 0 1 7 0V8"/><path d="m12 11 .9 2.2 2.3.2-1.8 1.5.6 2.3-2-1.2-2 1.2.6-2.3-1.8-1.5 2.3-.2z"/>'],
    ["Cart", "cart.html", '<path d="M2.5 4H5l2.5 11h11L21 7H5.8"/><circle cx="9" cy="19.5" r="1.4"/><circle cx="17" cy="19.5" r="1.4"/>'],
    ["You", "account.html", '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c.6-4.3 3.6-6 7.5-6s6.9 1.7 7.5 6z"/>']
  ];
  const tabs = make("nav", { className: "tabs" });
  tabs.setAttribute("aria-label", "Main tabs");
  TABS.forEach(([name, href, d]) => {
    const a = make("a", { href, innerHTML: icon(d) }, make("span", { textContent: name }));
    if (name === "Cart") a.append(make("b", { className: "count", textContent: read("jsbp-cart", []).length }));
    tabs.append(a);
  });
  document.body.append(tabs);
  // every page belongs to a tab, so the bar always shows where the visitor is
  const PART = { "products.html": "Shop", "product.html": "Shop", "catalogue.html": "Shop", "calculator.html": "Shop", "track.html": "You", "contact.html": "You", "privacy.html": "You", "about.html": "Home", "printing.html": "Home", "bag-printing-marathi.html": "Home", "bag-viewer.html": "Design", "cloth-shop-bags.html": "Shop", "medical-shop-bags.html": "Shop", "sweet-shop-bags.html": "Shop", "grocery-shop-bags.html": "Shop", "wedding-gift-bags.html": "Shop" };
  const markTab = () => TABS.forEach(([name, href], i) => {
    const part = page === "product.html" && location.hash === "#customizer" ? "Design" : PART[page], a = tabs.children[i];
    if (href === page) a.setAttribute("aria-current", "page"); else if (name === part) a.setAttribute("aria-current", page === "products.html" ? "page" : "true"); else a.removeAttribute("aria-current");
  });
  addEventListener("hashchange", markTab); markTab();

  // ---- search in the header
  const header = document.querySelector("header");
  const shopSearch = $("shop-search");
  if (header) {
    const input = make("input", { type: "search", name: "q", placeholder: "Search bags, size or business", autocomplete: "off" });
    input.setAttribute("aria-label", "Search bags");
    const form = make("form", { className: "app-search wrap", action: "products.html", innerHTML: icon('<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>') }, input);
    form.setAttribute("role", "search");
    if (shopSearch) {
      // on the shop page the list changes while typing
      input.value = shopSearch.value;
      input.addEventListener("input", () => { shopSearch.value = input.value; shopSearch.dispatchEvent(new Event("input", { bubbles: true })); });
      shopSearch.form.addEventListener("reset", () => { input.value = ""; });
      form.addEventListener("submit", e => { e.preventDefault(); input.blur(); document.querySelector(".shop-listing").scrollIntoView(); });
    }
    const Voice = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (Voice) {
      const mic = make("button", { type: "button", className: "app-mic", innerHTML: icon('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.500a6.5 6.5 0 0 0 13 0M12 18v3"/>') });
      mic.setAttribute("aria-label", "Search by voice");
      mic.addEventListener("click", () => {
        const v = new Voice();
        v.lang = { mr: "mr-IN", hi: "hi-IN" }[root.lang] || "en-IN";
        v.onstart = () => mic.classList.add("on");
        v.onend = () => mic.classList.remove("on");
        v.onresult = e => { input.value = e.results[0][0].transcript; input.dispatchEvent(new Event("input")); form.requestSubmit(); };
        try { v.start(); } catch (e) {}
      });
      form.append(mic);
    }
    const go = make("button", { className: "search-go", innerHTML: icon('<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>') });
    go.setAttribute("aria-label", "Search");
    form.append(go);
    header.querySelector(".brand").after(form);
    // language and dark mode sit in the green strip on computers and beside the logo on phones
    const place = () => { const extra = [$("theme-toggle"), header.querySelector(".lang")].filter(Boolean); if (small.matches) $("menu").before(...extra); else header.querySelector(".top-strip .wrap").append(...extra); };
    small.addEventListener("change", place); place();
  }

  // ---- Menu page: groups on the left, pictures on the right
  const rail = $("menu-rail");
  if (rail) {
    const links = [...rail.querySelectorAll("a")];
    const open = () => {
      const now = links.find(a => a.hash === location.hash) || links[0];
      links.forEach(a => {
        a === now ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current");
        document.querySelector(a.hash).hidden = a !== now;
      });
    };
    links.forEach(a => a.addEventListener("click", e => { e.preventDefault(); history.replaceState(null, "", a.hash); open(); scrollTo(0, 0); }));
    window.addEventListener("hashchange", open);
    open();
  }

  // ---- what this device remembers: orders, designs and details
  const orders = read("jsbp-my-orders", []), me = read("jsbp-me", {});
  const checkout = $("checkout");
  if (checkout) for (const k of ["name", "mobile", "email", "address"]) if (me[k] && !checkout.elements[k].value) checkout.elements[k].value = me[k];

  const track = $("track");
  if (track) {
    const known = orders.find(o => o.saved && o.id === track.elements.order_number.value);
    if (known) { track.elements.mobile.value = known.mobile; track.requestSubmit(); }
    // orders made on this device open with one tap
    const mine = orders.filter(o => o.saved).slice(0, 5);
    if (mine.length) {
      $("track-mine").append(make("h2", { textContent: "Your orders" }), ...mine.map(o => {
        const b = make("button", { type: "button", className: "acc-wide" }, make("strong", { textContent: o.id }), make("small", { textContent: new Date(o.date).toLocaleDateString("en-IN") }));
        b.addEventListener("click", () => { track.elements.order_number.value = o.id; track.elements.mobile.value = o.mobile; track.requestSubmit(); });
        return b;
      }));
      $("track-mine").hidden = false;
    }
    $("track-wa").href = "https://wa.me/" + BUSINESS.whatsapp;
  }

  const account = $("account");
  if (!account) return;
  const named = item => PRODUCTS.find(p => p.id === item.id)?.name || item.id;
  const picture = item => { if (/^data:image\//.test(item.thumb || "")) return make("img", { src: item.thumb, alt: "" }); const i = make("img", { src: "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7", alt: "" }); i.dataset.bag = SITE.product(item.id)?.shape || item.id; i.dataset.colour = item.colour; return i; };
  const empty = (text, label, href) => [make("p", { className: "dim", textContent: text }), make("a", { className: "acc-wide", href, textContent: label })];
  const again = items => {
    // today's rate, not the rate of the old order
    setCart(getCart().concat(items.map(({ rate, ...i }) => {
      const now = SITE.rate(i.id, i.size, i.qty);
      return now ? { ...i, rate: now } : i;
    })));
    location.href = "cart.html";
  };
  const againButton = items => { const b = make("button", { type: "button", className: "acc-chip", textContent: "Order again" }); b.addEventListener("click", () => again(items)); return b; };

  if (me.name) $("acc-hello").append(", ", make("span", { textContent: me.name.split(" ")[0] }));

  $("acc-orders").append(...(orders.length ? orders.map(o => {
    const row = make("div", { className: "acc-actions" }, againButton(o.items));
    if (o.saved) row.prepend(make("a", { className: "acc-chip", href: "track.html?order=" + encodeURIComponent(o.id), textContent: "Track order" }));
    return make("article", { className: "acc-card" },
      make("div", { className: "acc-top" }, make("strong", { textContent: o.id }), make("small", { textContent: new Date(o.date).toLocaleDateString("en-IN") })),
      ...o.items.map(i => make("p", {}, make("span", { textContent: named(i) }), " · " + i.size + " · " + i.qty)),
      ...(o.saved ? [] : [make("small", { textContent: "Sent on WhatsApp" })]), row);
  }) : empty("You have no recent orders on this device.", "Shop bags", "products.html")));

  const seen = new Set();
  const past = orders.flatMap(o => o.items).filter(i => { const k = i.id + i.colour + i.size; return !seen.has(k) && seen.add(k); }).slice(0, 8);
  $("acc-again").append(...(past.length ? [make("div", { className: "acc-row" }, ...past.map(i =>
    make("article", { className: "acc-tile" }, picture(i), make("strong", { textContent: named(i) }), make("small", { textContent: i.size + " · " + i.qty }), againButton([i]))))]
    : empty("Bags you order will appear here, ready to order again.", "See all bags", "products.html")));

  const drawDesigns = () => {
    const designs = read("jsbp-designs", []);
    $("acc-designs").replaceChildren(...(designs.length ? [make("div", { className: "acc-row" }, ...designs.map(d => {
      const link = make("a", { href: "product.html?id=" + d.id + "&colour=" + encodeURIComponent(d.colour) + "&design=" + d.key + "#customizer" },
        make("img", { src: d.thumb, alt: "" }), make("strong", { textContent: d.fields["brand-text"] || "My design" }));
      const remove = make("button", { type: "button", className: "acc-chip", textContent: "Remove" });
      remove.addEventListener("click", () => { write("jsbp-designs", read("jsbp-designs", []).filter(x => x.key !== d.key)); drawDesigns(); });
      return make("article", { className: "acc-tile" }, link, remove);
    }))] : empty("Save a bag design and it will stay here.", "Design your bag", "product.html?id=d-cut#customizer")));
  };
  drawDesigns();

  const details = $("acc-form"), note = $("acc-status");
  for (const k of ["name", "mobile", "email", "address"]) details.elements[k].value = me[k] || "";
  details.addEventListener("submit", e => {
    e.preventDefault();
    const ok = write("jsbp-me", Object.fromEntries(["name", "mobile", "email", "address"].map(k => [k, details.elements[k].value.trim()])));
    note.textContent = ok ? "Saved on this device." : "Could not save on this device.";
  });
  $("acc-forget").addEventListener("click", () => {
    if (!confirm(translate("Remove your orders, designs and details from this device?"))) return;
    for (const k of ["jsbp-me", "jsbp-my-orders", "jsbp-local-orders", "jsbp-designs", "jsbp-pending-order"]) try { localStorage.removeItem(k); } catch (e) {}
    (window.OrderFiles?.tidy() || Promise.resolve()).then(() => location.reload());
  });
  $("acc-wa").href = "https://wa.me/" + BUSINESS.whatsapp;
  $("acc-call").href = "tel:" + BUSINESS.phone.replace(/\s/g, "");

  // "Install app", where the browser offers it
  window.addEventListener("beforeinstallprompt", e => {
    e.preventDefault();
    const b = $("acc-install"); b.hidden = false;
    b.onclick = async () => { b.hidden = true; e.prompt(); };
  });
})();
