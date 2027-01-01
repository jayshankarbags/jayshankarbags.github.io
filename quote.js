// The quotation a customer sees right after an order (cart) and on the tracking page, with a picture to download or share.
window.Quote = (() => {
  const make = (tag, text = "", props = {}) => Object.assign(document.createElement(tag), { textContent: text }, props);
  const money = n => "₹" + Number(n).toLocaleString("en-IN", { maximumFractionDigits: 2 });
  const count = n => Number(n).toLocaleString("en-IN");
  const NOTE = "We confirm the design, delivery and final amount before the work starts.";
  const load = () => window.BillImage ? Promise.resolve() : new Promise((resolve, reject) => {
    document.head.append(Object.assign(document.createElement("script"), { src: "bill.js?v=1", onload: resolve, onerror: () => reject(new Error()) }));
  });
  const sums = q => [q.other && ["Printing / delivery", money(q.other)], q.discount && ["Discount", "-" + money(q.discount)], ["Total", money(q.total), true],
    ...(q.received ? [["Received", money(q.received)], ["Balance", money(q.total - q.received), true]] : [])].filter(Boolean);
  // order: number, date, items, quote; to = the lines under "Quotation for"
  function box(order, to) {
    const q = order.quote, out = make("section", "", { className: "pay-box quote-box" }), list = make("dl");
    const row = (name, value, big) => { const line = make("div", "", { className: big ? "due" : "" }); line.append(typeof name === "string" ? make("dt", name) : name, make("dd", value)); list.append(line); };
    order.items.forEach((i, n) => {
      const name = make("dt"), small = make("small", count(i.quantity) + " × " + money(q.rates[n]));
      name.append(make("span", i.product_name), " · ", make("span", i.colour), " · ", make("span", i.size), make("br"), small);
      row(name, money(q.rates[n] * i.quantity));
    });
    sums(q).forEach(s => row(...s));
    const button = make("button", "Download quotation", { type: "button", className: "btn ghost" }), say = make("p");
    say.setAttribute("role", "status");
    button.addEventListener("click", async () => {
      button.disabled = true; say.textContent = "";
      try {
        await load();
        const file = await BillImage.make({ title: "Quotation", quote: true, number: order.number, shop: SITE.shop, to,
          info: [order.number, "Date: " + new Date(order.date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })],
          rows: order.items.map((i, n) => [i.product_name + ", " + i.colour + ", " + i.size, count(i.quantity), money(q.rates[n]), money(q.rates[n] * i.quantity)]),
          sums: sums(q), pay: null, note: NOTE });
        const a = make("a", "", { href: URL.createObjectURL(file), download: file.name }); a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 60000);
        say.textContent = "The quotation picture is saved on this device.";
      } catch (error) { say.textContent = "The picture could not be made. Please try again."; }
      button.disabled = false;
    });
    out.append(make("h3", "Your quotation"), list, make("p", NOTE), button, say);
    return out;
  }
  // the same figures as text for the WhatsApp message
  const text = (items, q) => "Quotation:\n" + items.map((i, n) => `${n + 1}. ${i.quantity} x ${money(q.rates[n])} = ${money(q.rates[n] * i.quantity)}`).join("\n") + "\n" + sums(q).map(s => s[0] + ": " + s[1]).join("\n");
  return { box, text };
})();
