// "Order alerts" box on the Overview tab: turns phone notifications for new orders on and off.
(function () {
  const { api } = window.JSBP_ADMIN, $ = id => document.getElementById(id);
  const button = $("alerts-switch"), test = $("alerts-test"), note = $("alerts-note");
  const works = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
  const say = text => { note.textContent = text; };
  const bytes = key => Uint8Array.from(atob(key.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
  const current = async () => { const reg = await navigator.serviceWorker.getRegistration("admin.html"); return reg ? reg.pushManager.getSubscription() : null; };
  const send = (path, address) => api("/api/admin/alerts" + path, { method: "POST", body: JSON.stringify({ address }) });
  function draw(on) {
    button.textContent = on ? "Turn off alerts" : "Turn on alerts";
    button.classList.toggle("ghost", on);
    button.dataset.on = on ? "1" : "";
    test.hidden = !on;
  }
  async function turnOn() {
    const inApp = " If this page opened inside another app, open it in Chrome first (⋮ menu, Open in Chrome).";
    if (Notification.permission !== "granted") say("Your phone will ask for permission. Press Allow." + inApp);
    const answer = await Notification.requestPermission();
    if (answer === "denied") throw new Error("Step 1: phone Settings → Apps → Chrome → Notifications → turn on. Step 2: Chrome ⋮ → Settings → Site settings → Notifications → allow this site. Then press Turn on alerts again.");
    if (answer !== "granted") throw new Error("Permission was not given. Press Turn on alerts again and choose Allow." + inApp);
    say("Turning on… this can take a minute.");
    const { key } = await api("/api/admin/alerts"), applicationServerKey = bytes(key);
    await navigator.serviceWorker.register("admin-sw.js", { scope: "admin.html" });
    const reg = await navigator.serviceWorker.getRegistration("admin.html");
    if (!reg.active) await new Promise(done => { const w = reg.installing || reg.waiting; w.addEventListener("statechange", () => w.state === "activated" && done()); if (w.state === "activated") done(); });
    const old = await reg.pushManager.getSubscription();
    if (old) await old.unsubscribe();
    const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey });
    try { await send("", sub.endpoint); } catch (error) { await sub.unsubscribe(); throw error; }
    draw(true); say("Alerts are on for this device. Press Send a test to check.");
  }
  async function turnOff() {
    const sub = await current();
    if (sub) { await send("/off", sub.endpoint); await sub.unsubscribe(); }
    draw(false); say("Alerts are off for this device.");
  }
  const run = job => async () => {
    button.disabled = test.disabled = true;
    try { await job(); } catch (error) { say(error.message); } finally { button.disabled = test.disabled = false; }
  };
  button.addEventListener("click", run(() => button.dataset.on ? turnOff() : turnOn()));
  test.addEventListener("click", run(async () => {
    say("Sending…");
    const { sent } = await send("/test", (await current())?.endpoint);
    say(sent ? "Test sent. It should arrive in a few seconds." : "The test could not be sent. Turn alerts off and on again.");
  }));
  if (!works) {
    button.hidden = true;
    say(/iPhone|iPad/.test(navigator.userAgent) ? "On iPhone: press Share, then Add to Home Screen. Open this page from the new icon and turn alerts on there."
      : "This browser cannot show alerts. Open this page in Chrome.");
  } else current().then(sub => draw(Boolean(sub) && Notification.permission === "granted")).catch(() => draw(false));
  // opened from an alert
  const showPending = () => { $("tab-pending").click(); };
  if (location.hash === "#pending") showPending();
  if ("serviceWorker" in navigator) navigator.serviceWorker.addEventListener("message", e => {
    if (e.data === "new-order" && !$("dashboard").hidden) { $("refresh").click(); showPending(); }
  });
})();
