// Phones whose browser is set to "Desktop site" pretend to be about 980 pixels wide, so everything becomes tiny.
// This gives them the normal phone page: the page is enlarged, and the width rules in the stylesheets are measured by the real screen.
// It must be loaded in <head> after the stylesheets, before the page is drawn.
(() => {
  const root = document.documentElement, nativeMatch = window.matchMedia.bind(window), saved = new Map();
  let factor = 1;
  const wanted = () => {
    const real = screen.width, shown = window.innerWidth;
    return navigator.maxTouchPoints > 0 && real >= 280 && real <= 600 && screen.height > real && shown >= real * 1.5 ? shown / real : 1;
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
    root.classList.toggle("phone-fit", next !== 1);
    for (const sheet of document.styleSheets) { try { fitRules(sheet.cssRules); } catch (e) { /* a font sheet from another site */ } }
  };
  window.phoneFit = 1;
  window.matchMedia = query => nativeMatch(/width/.test(query) ? scaled(query) : query);
  fit();
  if (window.screen.orientation) screen.orientation.addEventListener("change", () => setTimeout(fit, 250));
})();
