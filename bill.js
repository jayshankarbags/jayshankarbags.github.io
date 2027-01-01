"use strict";
// Draws the bill as a picture, so the owner can send it on WhatsApp like a photo.
window.BillImage = (() => {
  const W = 1080, M = 56, R = W - M, GREEN = "#0f5e3b", INK = "#14231b", MUTED = "#53625a", LINE = "#cfd8d2";
  const font = (size, weight = 400) => weight + " " + size + "px Mukta, system-ui, sans-serif";
  function wrap(g, text, width) {
    const lines = [];
    let line = "";
    for (let word of String(text ?? "").split(/\s+/).filter(Boolean)) {
      if (g.measureText(line ? line + " " + word : word).width <= width) { line = line ? line + " " + word : word; continue; }
      if (line) lines.push(line);
      // one word that is wider than the column
      while (g.measureText(word).width > width) { let n = word.length - 1; while (n > 1 && g.measureText(word.slice(0, n)).width > width) n--; lines.push(word.slice(0, n)); word = word.slice(n); }
      line = word;
    }
    return line ? [...lines, line] : lines;
  }
  // Runs twice: first to find the height, then to draw
  function draw(g, d) {
    let y = 0;
    const text = (t, x, size, { weight = 400, color = INK, right = false, at = y } = {}) => { g.font = font(size, weight); g.fillStyle = color; g.textAlign = right ? "right" : "left"; g.fillText(t, x, at); };
    const block = (t, x, width, size, o = {}) => { g.font = font(size, o.weight); for (const l of wrap(g, t, width)) { y += size * 1.4; text(l, x, size, o); } };
    const rule = (color, h) => { g.fillStyle = color; g.fillRect(M, y, R - M, h); };
    g.fillStyle = "#fff"; g.fillRect(0, 0, W, g.canvas.height);
    g.fillStyle = GREEN; g.fillRect(0, 0, W, 18);
    y = 88; text("Jay Shankar Bag Printing", M, 46, { weight: 700, color: GREEN }); text(d.title, R, 46, { weight: 700, right: true });
    const top = y;
    block(d.shop.address, M, 560, 27, { color: MUTED }); block(d.shop.phone, M, 560, 27, { color: MUTED }); if (d.shop.gst) block("GST: " + d.shop.gst, M, 560, 27, { color: MUTED });
    const left = y; y = top;
    for (const t of d.info) { y += 38; text(t, R, 27, { right: true }); }
    y = Math.max(y, left) + 26; rule(GREEN, 4); y += 22;
    block(d.quote ? "Quotation for" : "Bill to", M, R - M, 26, { weight: 700, color: MUTED });
    block(d.to[0], M, R - M, 34, { weight: 700 }); for (const t of d.to.slice(1)) block(t, M, R - M, 28);
    y += 30; g.fillStyle = "#eaf3ee"; g.fillRect(M, y, R - M, 58); y += 39;
    const Q = 640, P = 800, E = R - 16;
    text("Bag", M + 16, 27, { weight: 700 }); text("Quantity", Q, 27, { weight: 700, right: true }); text("Rate", P, 27, { weight: 700, right: true }); text("Amount", E, 27, { weight: 700, right: true });
    y += 19;
    for (const [name, qty, rate, amount] of d.rows) {
      const start = y + 42; y += 4;
      text(qty, Q, 28, { right: true, at: start }); text(rate, P, 28, { right: true, at: start }); text(amount, E, 28, { right: true, at: start });
      block(name, M + 16, 420, 28); y += 20; rule(LINE, 2);
    }
    y += 12;
    for (const [name, amount, big] of d.sums) { y += big ? 56 : 46; const o = big ? { weight: 700, color: GREEN } : {}; text(name, 560, big ? 38 : 29, o); text(amount, E, big ? 38 : 29, { ...o, right: true }); }
    y += 36;
    if (d.pay) {
      const code = window.qrcode(0, "M"); code.addData(d.pay.link); code.make();
      const n = code.getModuleCount(), cell = Math.floor(300 / (n + 8)), size = cell * (n + 8), box = Math.round(y);
      g.strokeStyle = GREEN; g.lineWidth = 3; g.strokeRect(M, box, R - M, size + 32);
      g.fillStyle = "#000";
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (code.isDark(r, c)) g.fillRect(M + 16 + (c + 4) * cell, box + 16 + (r + 4) * cell, cell, cell);
      const x = M + size + 44, width = R - x - 20;
      y = box + 34; block(d.pay.label, x, width, 32, { weight: 700 }); block(d.pay.amount, x, width, 52, { weight: 700, color: GREEN });
      y += 8; block("Scan with any UPI app", x, width, 27, { color: MUTED }); block("UPI ID: " + d.pay.upi, x, width, 27, { weight: 700 });
      y = Math.max(y, box + size + 32) + 24;
    }
    block(d.note, M, R - M, 28); y += 56; text("For Jay Shankar Bag Printing", R, 28, { right: true, weight: 700 });
    return Math.ceil(y + 48);
  }
  async function make(d) {
    // the picture must not be drawn before the Marathi letters are loaded; a slow font does not stop the bill
    const words = JSON.stringify([d.to, d.rows, d.shop]);
    await Promise.race([Promise.all([400, 700].map(w => document.fonts.load(font(28, w), words + "₹"))).catch(() => {}), new Promise(r => setTimeout(r, 1500))]);
    const canvas = document.createElement("canvas"); canvas.width = W; canvas.height = 10;
    canvas.height = draw(canvas.getContext("2d"), d);
    draw(canvas.getContext("2d"), d);
    const blob = await new Promise(r => canvas.toBlob(r, "image/png"));
    if (!blob) throw new Error("The bill picture could not be made.");
    return new File([blob], d.title + "-" + d.number + ".png", { type: "image/png" });
  }
  return { make };
})();
