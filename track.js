// Order tracking: asks the order API for one order. Order number and mobile must both match.
(function () {
  const form = document.getElementById("track"), note = document.getElementById("track-status"), out = document.getElementById("track-result");
  const base = String((window.JSBP_CONFIG || {}).apiBase || "").replace(/\/$/, "");
  const STEPS = ["Pending", "Confirmed", "Processing", "Dispatched", "Delivered"];
  const el = (tag, text) => { const n = document.createElement(tag); n.textContent = text; return n; };
  const sent = new URLSearchParams(location.search).get("order");
  if (sent) form.elements.order_number.value = sent;
  // The advance: a UPI QR code for another phone, a button for this phone, and the UPI ID to copy
  const rupees = n => "₹" + n.toLocaleString("en-IN", { maximumFractionDigits: 2 });
  const loadQr = () => window.qrcode ? Promise.resolve() : new Promise((resolve, reject) => {
    const s = Object.assign(document.createElement("script"), { src: "qrcode.js?v=1", onload: resolve, onerror: reject });
    document.head.append(s);
  });
  function payBox(order) {
    const p = order.pay, box = el("section", ""), list = document.createElement("dl");
    box.className = "pay-box";
    const last = p.kind === "balance";
    if (!p.due) { box.append(el("p", last ? "Paid in full. Thank you!" : "Advance received. Thank you!")); return box; }
    const row = (name, amount) => { const line = document.createElement("div"); line.append(el("dt", name), el("dd", rupees(amount))); list.append(line); };
    row("Order total", p.total); if (!last) row("Advance (" + p.percent + "%)", p.advance);
    if (p.received) row("Already received", p.received);
    row("Pay now", p.due); list.lastChild.className = "due";
    const link = "upi://pay?pa=" + p.upi + "&pn=" + encodeURIComponent("Jay Shankar Bag Printing") + "&am=" + p.due.toFixed(2) + "&cu=INR&tn=" + order.order_number;
    const qr = document.createElement("div"); qr.className = "pay-qr";
    loadQr().then(() => {
      const code = window.qrcode(0, "M"); code.addData(link); code.make();
      qr.innerHTML = code.createSvgTag({ cellSize: 4, margin: 16, scalable: true });
      qr.firstChild.setAttribute("role", "img"); qr.firstChild.setAttribute("aria-label", "UPI QR code");
    }).catch(() => qr.remove());
    const id = el("p", ""), copy = el("button", "Copy"), idText = el("b", p.upi);
    copy.type = "button"; copy.className = "btn ghost";
    copy.addEventListener("click", async () => { try { await navigator.clipboard.writeText(p.upi); copy.textContent = "Copied"; } catch (error) { getSelection().selectAllChildren(idText); } });
    id.className = "pay-id"; id.append(el("span", "UPI ID"), idText, copy);
    const actions = el("p", ""); actions.className = "pay-actions";
    if (matchMedia("(pointer:coarse)").matches) actions.append(Object.assign(el("a", "Pay with UPI app"), { href: link, className: "btn" }));
    actions.append(Object.assign(el("a", "I have paid, send screenshot"), { className: "btn ghost", target: "_blank", rel: "noopener",
      href: "https://wa.me/" + BUSINESS.whatsapp + "?text=" + encodeURIComponent("Order " + order.order_number + ": I have paid the " + (last ? "balance " : "advance ") + rupees(p.due) + " by UPI. Screenshot:") }));
    box.append(el("h3", last ? "Pay the balance" : "Pay the advance"), list, el("p", "Scan with any UPI app, or pay to the UPI ID."), qr, id, actions,
      el("p", "After you pay, send the screenshot on WhatsApp. We check the payment and then show it here."));
    return box;
  }
  // The final design: the customer approves it or writes what to change. Nothing is printed before that.
  function proofBox(order, mobile) {
    const p = order.proof, box = el("section", ""), who = { order_number: order.order_number, customer_mobile: mobile, id: p.id };
    const open = ["Pending", "Confirmed", "Processing"].includes(order.status);
    const post = (path, body) => fetch(base + "/api/orders/proof" + path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(70000) });
    box.className = "pay-box proof-box";
    const picture = el("p", "Loading the design…"), below = document.createElement("div");
    box.append(el("h3", "Your design"), picture, below);
    const done = state => below.replaceChildren(el("p", state === "approved" ? "You approved this design. Thank you!" : "We got your change request. We will send you a new design."));
    const wa = text => { const a = Object.assign(el("a", "Tell us on WhatsApp too"), { className: "btn ghost", target: "_blank", rel: "noopener", href: "https://wa.me/" + BUSINESS.whatsapp + "?text=" + encodeURIComponent("Order " + order.order_number + ": " + text) }); return a; };
    function ask() {
      const yes = el("button", "Approve the design"), label = el("label", "What should we change?"), text = document.createElement("textarea"), no = el("button", "Ask for this change"), say = el("p", "");
      yes.type = no.type = "button"; yes.className = "btn"; no.className = "btn ghost"; text.maxLength = 500; text.rows = 3; label.append(text); say.setAttribute("role", "status");
      const answer = async approved => {
        const wish = text.value.trim();
        if (!approved && wish.length < 2) { say.textContent = "Please write what to change."; text.focus(); return; }
        yes.disabled = no.disabled = true; say.textContent = "Saving…";
        try {
          const response = await post("/answer", { ...who, approved, note: wish }), result = await response.json();
          if (!response.ok) throw new Error(response.status === 409 ? result.error : "");
          done(result.state); below.append(wa(approved ? "I approve the design." : "Please change the design: " + wish));
        } catch (error) { yes.disabled = no.disabled = false; say.textContent = error.message.startsWith("The design was") ? error.message : "Your answer could not be saved. Please try again."; }
      };
      yes.addEventListener("click", () => answer(true)); no.addEventListener("click", () => answer(false));
      below.replaceChildren(el("p", "Check the name, phone number, spelling and colours. We print exactly this design."), yes, label, no, say);
    }
    post("", who).then(r => { if (!r.ok) throw new Error(); return r.blob(); }).then(blob => {
      const img = new Image(); img.src = URL.createObjectURL(blob); img.alt = "Your design";
      const full = Object.assign(document.createElement("a"), { href: img.src, target: "_blank", rel: "noopener" }); full.append(img); picture.replaceWith(full);
      // no answer without seeing the picture
      if (open && p.state === "waiting") ask();
    }).catch(() => { picture.textContent = "The design could not be loaded. Please check the status again."; });
    if (p.state !== "waiting") done(p.state);
    return box;
  }
  form.addEventListener("submit", async e => {
    e.preventDefault();
    const button = form.querySelector("button"), d = new FormData(form);
    const abort = new AbortController(), timer = setTimeout(() => abort.abort(), 70000);
    out.hidden = true; button.disabled = true;
    note.textContent = "Checking. This can take up to a minute…";
    try {
      const response = await fetch(base + "/api/orders/track", {
        method: "POST", headers: { "Content-Type": "application/json" }, signal: abort.signal,
        body: JSON.stringify({ order_number: String(d.get("order_number")).trim().toUpperCase(), customer_mobile: String(d.get("mobile")).trim() })
      });
      const result = await response.json();
      if (response.status === 404 || response.status === 400) { note.textContent = "No order found. Please check the order number and mobile number."; return; }
      if (!response.ok) throw new Error(result.error);
      const o = result.order, now = STEPS.indexOf(o.status);
      out.replaceChildren(el("h2", o.order_number));
      if (now < 0) out.append(el("p", o.status));
      else {
        const list = document.createElement("ol");
        list.className = "track-steps";
        STEPS.forEach((s, i) => {
          const li = el("li", s);
          if (i <= now) li.className = "done";
          if (i === now) li.setAttribute("aria-current", "step");
          list.append(li);
        });
        out.append(list);
      }
      if (o.proof) out.append(proofBox(o, String(d.get("mobile")).trim()));
      if (o.quote) out.append(Quote.box({ number: o.order_number, date: o.created_at, items: o.items, quote: o.quote }, [String(d.get("mobile")).trim()]));
      if (o.pay) out.append(payBox(o));
      const items = document.createElement("ul");
      (o.items || []).forEach(i => items.append(el("li", i.product_name + " · " + i.colour + " · " + i.size + " · " + i.quantity)));
      out.append(items, el("p", new Date(o.created_at).toLocaleDateString("en-IN")));
      out.hidden = false; note.textContent = "";
    } catch (error) {
      note.textContent = "Status could not be loaded. Please ask us on WhatsApp.";
    } finally { clearTimeout(timer); button.disabled = false; }
  });
})();
