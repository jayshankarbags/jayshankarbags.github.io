// Poster maker for WhatsApp status and posts. Everything is drawn on this device: rates, phone number and address come from content.js.
import { portrait } from "./photo-studio.js?v=29";

const $ = id => document.getElementById(id), form = $("poster-form"), canvas = $("poster"), x = canvas.getContext("2d"), note = $("poster-note");
const say = text => window.translate ? translate(text) : text;
// the field behind each bag, chosen so that the bag stands out
const FIELD = { "Milky White": "#0d5c3a", White: "#b3202a", Brown: "#f6dfa9", Red: "#f7bf26", Maroon: "#f3b49b", Orange: "#12385a", Yellow: "#0d5c3a", Green: "#f7bf26", Blue: "#f6a821", Purple: "#f8d34a", Pink: "#123f63", Black: "#f7bf26" };
const dark = hex => { const n = parseInt(hex.slice(1), 16); return (n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11 < 130; };
const font = (size, weight = 700) => { x.font = `${weight} ${size}px Hind, sans-serif`; };

function choices() {
  const now = new FormData(form), types = SITE.visible, radio = (name, value, on, inside) => `<label><input type="radio" name="${name}" value="${SITE.esc(value)}"${on ? " checked" : ""}${inside}</label>`;
  const type = types.find(p => p.id === now.get("type")) || types[0], colour = SITE.colours.find(c => c.name === now.get("colour")) || SITE.colours.find(c => c.name === "Red") || SITE.colours[0];
  $("poster-types").innerHTML = types.map(p => radio("type", p.id, p === type, `><span>${SITE.esc(p.name)}</span>`)).join("");
  $("poster-colours").innerHTML = SITE.colours.map(c => radio("colour", c.name, c === colour, ` aria-label="${SITE.esc(c.name)}"><span style="--c:${c.hex}"></span>`)).join("");
}

// breaks text into lines and makes it smaller until it fits
function fit(text, width, most, size, smallest = 44) {
  for (; ; size -= 4) {
    font(size);
    const lines = [""];
    for (const word of text.split(/\s+/)) {
      const last = lines[lines.length - 1], next = last ? last + " " + word : word;
      if (x.measureText(next).width <= width || !last) lines[lines.length - 1] = next; else lines.push(word);
    }
    if (size <= smallest || lines.length <= most && lines.every(l => x.measureText(l).width <= width)) return { lines: lines.slice(0, most), size };
  }
}
const write = (text, left, top, width, size, weight) => { do font(size, weight); while (x.measureText(text).width > width && (size -= 2) > 20); x.fillText(text, left, top); return size; };

// where the bag and its stand are inside the picture, so that they can fill the free space
function edges(bag) {
  const { width: w, height: h } = bag, data = bag.getContext("2d").getImageData(0, 0, w, h).data; let l = w, t = h, r = 0, b = 0;
  for (let j = 0; j < h; j += 2) for (let i = 0; i < w; i += 2) if (data[(j * w + i) * 4 + 3] > 200) { l = Math.min(l, i); r = Math.max(r, i); t = Math.min(t, j); b = Math.max(b, j); }
  return { bag, l, t, w: r - l, h: b - t };
}
const shots = new Map();
const shot = (shape, colour) => { const key = shape + colour + SITE.hex(colour) + SITE.phone() + SITE.shop.short; if (!shots.has(key)) shots.set(key, portrait(shape, colour, 1200).then(edges)); return shots.get(key); };

let turn = 0, ready = null;
async function draw() {
  const mine = ++turn, d = new FormData(form), type = SITE.product(d.get("type")), colour = d.get("colour"), tall = d.get("shape") === "tall";
  const rated = SITE.shopSizes(type).map(s => [SITE.niceSize(s.size), SITE.tierRate(s, 1000)]).filter(r => r[1]);
  const rates = form.querySelector('[value="rates"]'); rates.parentElement.hidden = !rated.length;
  if (!rated.length && rates.checked) { form.querySelector('[value="name"]').checked = true; return draw(); }
  const what = d.get("say"); $("poster-own").hidden = what !== "own";
  ready = null; canvas.classList.add("busy");
  let pic;
  try { [pic] = await Promise.all([shot(type.shape, colour), document.fonts.load("700 90px Hind", "अA"), document.fonts.load("500 40px Hind", "अA")]); }
  catch (error) { console.warn(error); if (mine === turn) note.textContent = say("The bag picture did not load. Please open this page again."); shots.clear(); return; }
  if (mine !== turn) return;

  const W = 1080, H = canvas.height = tall ? 1920 : 1080, field = FIELD[colour] || "#0d5c3a", ink = dark(field) ? "#ffffff" : "#14231b", pad = 76;
  const foot = tall ? 1550 : 850, floor = foot - (tall ? 250 : 150); // the strip with the phone number, and the table edge
  x.textBaseline = "alphabetic"; x.textAlign = "left";
  x.fillStyle = field; x.fillRect(0, 0, W, H);
  x.fillStyle = dark(field) ? "#ffffff1f" : "#0000001a"; x.fillRect(0, floor, W, foot - floor);

  const name = say(type.name), top = tall ? 190 : 70, wide = tall ? W - pad * 2 : what === "rates" ? 500 : 500;
  const title = what === "own" ? String(d.get("own")).trim() || say("My own words") : what === "rates" ? name : what === "colours" ? say("Bags in " + SITE.colours.length + " colours") : say("Your shop name on every bag");
  const t = fit(title, wide, tall ? 2 : 5, tall ? 140 : 104, tall ? 84 : 60);
  x.fillStyle = ink; let y = top;
  for (const line of t.lines) { y += t.size * 1.06; font(t.size); x.fillText(line, pad, y); }
  y += tall ? 26 : 20;

  if (what === "rates") {
    const size = tall ? 46 : 36, step = size * 1.42, half = tall ? (W - pad * 2 + 50) / 2 : 0;
    rated.slice(0, 8).forEach(([s, rate], i) => {
      const left = pad + (tall ? i % 2 * half : 0), row = y + step * (tall ? Math.floor(i / 2) + 1 : i + 1), right = left + (tall ? half - 50 : 470);
      x.fillStyle = ink; font(size, 500); x.fillText(say(s), left, row);
      font(size); x.textAlign = "right"; x.fillText(SITE.money(rate), right, row); x.textAlign = "left";
    });
    y += step * Math.ceil(Math.min(rated.length, 8) / 2);
  } else if (what === "colours") {
    const list = SITE.colours, across = tall ? 6 : 4, r = tall ? 46 : 40, step = tall ? 124 : 112;
    list.slice(0, 18).forEach((c, i) => {
      x.beginPath(); x.arc(pad + r + i % across * step, y + r + 24 + Math.floor(i / across) * (r * 2 + 24), r, 0, 7); x.fillStyle = c.hex; x.fill(); x.lineWidth = 5; x.strokeStyle = ink; x.stroke();
    });
    y += 24 + Math.ceil(Math.min(list.length, 18) / across) * (r * 2 + 24);
  }

  // the bag stands on the table, in front of everything else
  const from = tall ? y + 50 : 60, room = tall ? W * .86 : 500, k = Math.min((foot - 24 - from) / pic.h, room / pic.w), middle = tall ? W / 2 : W - 24 - room / 2;
  x.imageSmoothingQuality = "high";
  x.drawImage(pic.bag, middle - (pic.l + pic.w / 2) * k, foot - 24 - (pic.t + pic.h) * k, pic.bag.width * k, pic.bag.height * k);

  x.fillStyle = "#14231b"; x.fillRect(0, foot, W, H - foot);
  x.fillStyle = "#ffffff"; let line = foot + (tall ? 76 : 62);
  const facts = what === "rates" ? say("Approximate rate for 1,000 bags. GST and freight extra.") : name + ", " + say("minimum " + SITE.min + " bags");
  write(facts, pad, line, W - pad * 2, tall ? 42 : 36, 500);
  x.fillStyle = "#f7bf26"; line += tall ? 104 : 82; write(SITE.shop.phone, pad, line, W - pad * 2, tall ? 100 : 78);
  x.fillStyle = "#ffffff"; line += tall ? 62 : 52; write("Jay Shankar Bag Printing, " + SITE.shop.short, pad, line, W - pad * 2, tall ? 40 : 34, 500);
  canvas.setAttribute("aria-label", say("Your poster") + ": " + title);
  canvas.toBlob(blob => { if (mine !== turn) return; ready = new File([blob], `jay-shankar-${type.id}-${colour.toLowerCase().replace(/\W+/g, "-")}.jpg`, { type: "image/jpeg" }); canvas.classList.remove("busy"); note.textContent = ""; }, "image/jpeg", .92);
}

function save() {
  if (!ready) return;
  const a = document.createElement("a"); a.href = URL.createObjectURL(ready); a.download = ready.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 20000); note.textContent = say("Photo saved. You can now add it to your WhatsApp status.");
}
form.addEventListener("submit", async e => {
  e.preventDefault(); if (!ready) return;
  if (!navigator.canShare?.({ files: [ready] })) return save();
  try { await navigator.share({ files: [ready] }); } catch (error) { if (error.name !== "AbortError") save(); }
});
$("poster-save").addEventListener("click", save);
let wait; form.addEventListener("input", e => { clearTimeout(wait); wait = setTimeout(draw, e.target.name === "own" ? 250 : 0); });
new MutationObserver(draw).observe(document.documentElement, { attributeFilter: ["lang"] });
SITE.onChange(() => { choices(); draw(); });
choices(); draw();
