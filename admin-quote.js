// Order cost tab: rates and costs saved once for every new order. Overview tab: email through the owner's own Gmail.
(function () {
  const site = window.JSBP_ADMIN, { api, esc } = site, $ = id => document.getElementById(id);
  const form = $("standard"), rows = $("standard-rows"), note = $("standard-note"), mailBox = $("mail-box"), mailForm = $("mail-form"), mailNote = $("mail-note");
  let standard = { auto: true, other: 0, rates: [] }, mail = false, loaded = false, dirty = false;
  const row = (r = {}) => '<div class="std-row"><label>Bag type<select name="product_id">' + site.bagOptions(r.product_id || "", r.product_id) + '</select></label><label>Size (inch)<input name="size" placeholder="12x16" maxlength="30" value="' + esc(r.size || "") + '" required></label>'
    + '<label>From how many bags<input name="from" type="number" min="1" max="1000000" step="1" inputmode="numeric" value="' + esc(r.from || 500) + '" required></label>'
    + '<label>Rate / bag ₹<input name="rate" type="number" min="0" max="10000" step="any" inputmode="decimal" value="' + (r.rate || "") + '"></label><label>Your cost / bag ₹<input name="expense" type="number" min="0" max="10000" step="any" inputmode="decimal" value="' + (r.expense || "") + '"></label>'
    + '<button class="link-danger" type="button" data-std-delete>Delete</button><small></small></div>';
  // the website rate always wins, because the customer saw that price
  const hint = r => { const v = n => r.querySelector('[name="' + n + '"]').value, web = site.siteRate(v("product_id"), v("size"), Number(v("from"))); r.querySelector("small").textContent = web ? "The website rate ₹" + web + " is used for this size. Change it in Products." : ""; };
  function draw() {
    form.elements.auto.checked = standard.auto; form.elements.other.value = standard.other || "";
    rows.innerHTML = standard.rates.map(row).join(""); rows.querySelectorAll(".std-row").forEach(hint);
    $("standard-empty").hidden = standard.rates.length > 0; dirty = false;
  }
  function drawMail() {
    mailNote.textContent = mail ? "Email is on. New orders come to your Gmail, and the customer gets the quotation if an email address was given." : "Email is off. Turn it on one time with the steps below.";
    mailBox.querySelector("summary").textContent = mail ? "Change the email setting" : "Turn on email: steps";
    $("mail-off").hidden = !mail;
  }
  const save = async data => { ({ standard } = await api("/api/admin/standard", { method: "POST", body: JSON.stringify(data) })); };
  site.standard = {
    mail: () => mail,
    // a saved rate for a bag that has no website rate
    rate: (id, size, qty) => standard.rates.filter(r => r.product_id === id && r.size === SITE.sizeKey(size) && r.rate && r.from <= qty).sort((a, b) => b.from - a.from)[0]?.rate || 0,
    // keeps the rates of one order for the next orders. The quantity step is the same as in Products.
    keep: async (items, rates) => {
      if (!loaded) throw new Error("The saved rates are not loaded. Press Refresh.");
      if (dirty) throw new Error("Save or undo your changes in Standard rates first.");
      const next = standard.rates.map(r => ({ ...r }));
      items.forEach((i, n) => {
        const size = SITE.sizeKey(i.size), qty = Number(i.quantity), from = [5000, 2000, 1000, 500].find(q => qty >= q) || qty;
        if (!(rates[n] > 0) || !site.standard.keepable(i)) return;
        const old = next.find(r => r.product_id === i.product_id && r.size === size && r.from === from);
        if (old) old.rate = rates[n]; else next.push({ product_id: i.product_id, size, from, rate: rates[n], expense: 0 });
      });
      await save({ ...standard, rates: next }); draw();
    },
    keepable: i => /^\d{1,2}(\.\d)?x\d{1,2}(\.\d)?$/.test(SITE.sizeKey(i.size)) && !site.siteRate(i.product_id, i.size, Number(i.quantity)),
    load: async () => {
      try { const now = await api("/api/admin/standard"); mail = now.mail; drawMail(); if (!dirty) { standard = now.standard; draw(); } loaded = true; note.textContent = ""; }
      catch (error) { note.textContent = mailNote.textContent = "Not loaded: " + error.message + " Press Refresh in a minute."; }
      form.querySelector("[data-std-save]").disabled = !loaded;
    }
  };
  form.addEventListener("input", e => { dirty = true; note.textContent = "Not saved yet."; const r = e.target.closest(".std-row"); if (r) hint(r); });
  form.addEventListener("click", e => {
    if (e.target.closest("[data-std-add]")) { rows.insertAdjacentHTML("beforeend", row()); rows.lastElementChild.querySelector("select").focus(); }
    else if (e.target.closest("[data-std-delete]")) e.target.closest(".std-row").remove();
    else return;
    dirty = true; note.textContent = "Not saved yet."; $("standard-empty").hidden = rows.children.length > 0;
  });
  form.addEventListener("submit", async e => {
    e.preventDefault(); const b = form.querySelector("[data-std-save]"); b.disabled = true; note.textContent = "Saving…";
    try {
      await save({ auto: form.elements.auto.checked, other: form.elements.other.value, rates: [...rows.children].map(r => Object.fromEntries([...r.querySelectorAll("[name]")].map(i => [i.name, i.value]))) });
      draw(); site.redrawCost(); note.textContent = "Saved. New orders use these figures. Saved orders do not change.";
    } catch (error) { note.textContent = "Not saved: " + error.message; }
    finally { b.disabled = false; }
  });
  addEventListener("beforeunload", e => { if (dirty) e.preventDefault(); });
  $("mail-copy").addEventListener("click", async e => {
    const b = e.currentTarget;
    try { const r = await fetch("mail-script.txt?v=1"); if (!r.ok) throw new Error(); await navigator.clipboard.writeText(await r.text()); b.textContent = "Copied"; }
    catch (error) { mailNote.textContent = "The code could not be copied. Open it and copy it yourself."; $("mail-open").hidden = false; }
  });
  const setMail = async (url, button) => {
    button.disabled = true; $("mail-status").textContent = url ? "Sending a test email…" : "Saving…";
    try { ({ mail } = await api("/api/admin/mail", { method: "POST", body: JSON.stringify({ url }) })); mailForm.reset(); drawMail(); site.redrawOrders(); $("mail-status").textContent = mail ? "Email is on. A test email is in your Gmail inbox." : "Email is off."; }
    catch (error) { $("mail-status").textContent = "Not saved: " + error.message; }
    finally { button.disabled = false; }
  };
  mailForm.addEventListener("submit", e => { e.preventDefault(); setMail(mailForm.elements.url.value.trim(), mailForm.querySelector("button")); });
  $("mail-off").addEventListener("click", e => { if (confirm("Turn off email?")) setMail("", e.currentTarget); });
})();
