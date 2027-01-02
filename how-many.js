"use strict";
// "How many bags do I need?" under the quantity box: bags given in a day × open days × months.
// Used on the product page and in the rate calculator. Nothing is filled in beforehand, so every figure is the customer's own.
(() => {
  const box = document.getElementById("how-many"), target = document.querySelector("#detail-form [name=qty], #calc [name=qty]");
  if (!box || !target) return;
  const WEEKS = 365 / 12 / 7, number = n => n.toLocaleString("en-IN");
  const day = box.querySelector("#hm-day"), out = box.querySelector(".hm-out"), use = box.querySelector(".hm-use");
  const chosen = { week: 7, months: 3 };
  let need = 0;

  function draw() {
    const perDay = Math.floor(Number(day.value.replace(/[^\d.]/g, ""))) || 0, ready = perDay > 0 && perDay <= 20000;
    box.querySelectorAll("[data-day]").forEach(b => b.setAttribute("aria-pressed", Number(b.dataset.day) === perDay));
    for (const key of ["week", "months"]) box.querySelectorAll(`[data-${key}]`).forEach(b => b.setAttribute("aria-pressed", Number(b.dataset[key]) === chosen[key]));
    out.hidden = !ready;
    if (!ready) return;
    const month = perDay * chosen.week * WEEKS, exact = month * chosen.months;
    need = Math.max(SITE.min, Math.ceil(exact / 100 - 1e-6) * 100);
    const last = new Date(Date.now() + need / (perDay * chosen.week / 7) * 864e5), language = { mr: "mr-IN", hi: "hi-IN" }[document.documentElement.lang] || "en-IN";
    const until = last.toLocaleDateString(language + "-u-nu-latn", { day: "numeric", month: "long", year: "numeric" });
    out.querySelector(".hm-need").textContent = number(need) + " bags";
    out.querySelector(".hm-month").textContent = `You give about ${number(month < 100 ? Math.round(month) : Math.round(month / 10) * 10)} bags in a month.`;
    out.querySelector(".hm-until").textContent = exact < SITE.min ? `The smallest order is ${number(SITE.min)} bags. Started today, they last until about ${until}.` : `Started today, they last until about ${until}.`;
    use.textContent = Number(target.value) === need ? "Quantity filled in" : `Use ${number(need)} bags`;
    use.disabled = Number(target.value) === need;
  }

  box.addEventListener("click", e => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b === use) { target.value = need; target.dispatchEvent(new Event("input", { bubbles: true })); }
    else if (b.dataset.day) day.value = b.dataset.day;
    else if (b.dataset.week) chosen.week = Number(b.dataset.week);
    else if (b.dataset.months) chosen.months = Number(b.dataset.months);
    draw();
  });
  day.addEventListener("input", e => { e.stopPropagation(); draw(); });
  day.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); day.blur(); } }); // must not send the form around it
  target.form.addEventListener("input", draw); target.form.addEventListener("click", () => setTimeout(draw));
  document.addEventListener("change", e => { if (e.target.matches("select.lang")) setTimeout(draw); });
  SITE.onChange(draw);
  if (location.hash === "#how-many") box.open = true;
})();
