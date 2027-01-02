// Phones whose browser is set to "Desktop site" report a page about 980 pixels wide. They get the full computer page, drawn as on a 1280 pixel screen.
// Who prefers the phone page can switch with the button app.js adds (kept in sessionStorage "jsbp-fit"): then the page is enlarged instead.
// Either way the width rules in the stylesheets are measured by the new size.
// It must be loaded in <head> after the stylesheets, before the page is drawn.
(() => {
  const root = document.documentElement, nativeMatch = window.matchMedia.bind(window), saved = new Map();
  let factor = 1;
  const DESK = 1280;
  // the choice lasts for this visit only, so that "Desktop site" always gives the computer page the next time
  const phoneLook = () => { try { localStorage.removeItem("jsbp-fit"); return sessionStorage.getItem("jsbp-fit") === "phone"; } catch (e) { return false; } };
  const wanted = () => {
    // some phones swap the two screen sizes when they are turned and others do not, so the side that is now across is worked out here
    const short = Math.min(screen.width, screen.height), long = Math.max(screen.width, screen.height), turned = window.innerWidth > window.innerHeight;
    const real = turned ? long : short, shown = window.innerWidth, desktopName = !/Android|iPhone|iPod|Mobile/i.test(navigator.userAgent);
    const asked = navigator.maxTouchPoints > 0 && short >= 280 && short <= 600 && long > short && (shown >= real * 1.5 || desktopName && shown >= 900 && shown > real * 1.02);
    window.phoneDesk = asked ? (phoneLook() ? "phone" : "desktop") : "";
    return !asked ? 1 : phoneLook() ? shown / real : Math.min(1, shown / DESK);
  };
  const scaled = text => text.replace(/([\d.]+)px/g, (all, n) => +(n * factor).toFixed(2) + "px");
  const fitRules = rules => {
    for (const rule of rules) {
      if (rule.media && /width/.test(rule.media.mediaText)) {
        if (!saved.has(rule)) saved.set(rule, rule.media.mediaText);
        rule.media.mediaText = scaled(saved.get(rule));
      }
      // sizes given as a share of the screen must not be enlarged a second time
      if (rule.style && (saved.has(rule.style) || /\d[dsl]?v[wh]\b/.test(rule.style.cssText))) {
        if (!saved.has(rule.style)) saved.set(rule.style, rule.style.cssText);
        rule.style.cssText = saved.get(rule.style).replace(/([\d.]+)([dsl]?v[wh])\b/g, (all, n, unit) => +(n / factor).toFixed(4) + unit);
      }
      if (rule.cssRules) fitRules(rule.cssRules);
    }
  };
  const fit = () => {
    const next = wanted();
    if (Math.abs(next - factor) < .02) return;
    factor = window.phoneFit = next;
    root.style.zoom = next === 1 ? "" : next;
    root.classList.toggle("phone-fit", next > 1);
    for (const sheet of document.styleSheets) { try { fitRules(sheet.cssRules); } catch (e) { /* a font sheet from another site */ } }
  };
  window.phoneFit = 1;
  window.matchMedia = query => nativeMatch(/width/.test(query) ? scaled(query) : query);
  fit();
  if (window.screen.orientation) screen.orientation.addEventListener("change", () => setTimeout(fit, 250));
})();
