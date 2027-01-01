// Shop details are changed in the admin page (Website, Shop details). The built-in copy is in content.js.
const BUSINESS = SITE.shop;

// Useful links in the footer of every page
(function () {
  const box = document.querySelector("footer .wrap");
  if (!box) return;
  const nav = document.createElement("p");
  nav.className = "footer-links";
  SITE.onChange(() => {
  nav.replaceChildren();
  const maps = BUSINESS.google || "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent("Jay Shankar Bag Printing, " + BUSINESS.address);
  const links = [["Shop", "products.html"], ["3D viewer", "bag-viewer.html"], ["Rate calculator", "calculator.html"], ["Track your order", "track.html"], ["All categories", "menu.html"], ["Your orders and designs", "account.html"], ["About us", "about.html"], ["Privacy", "privacy.html"], ["मराठी माहिती", "bag-printing-marathi.html"], ["Owner login", "admin.html"],
    ["Instagram", BUSINESS.instagram], ["Facebook", BUSINESS.facebook], ["Find us on Google Maps", maps],
    ["IndiaMART", BUSINESS.indiamart], ["Flipkart", BUSINESS.flipkart], ["Amazon", BUSINESS.amazon]];
  links.filter(l => l[1]).forEach(([text, href]) => {
    const a = document.createElement("a");
    a.textContent = text; a.href = href;
    if (/^https:/.test(href)) { a.target = "_blank"; a.rel = "noopener"; }
    nav.append(a);
  });
  });
  box.append(nav);
})();

const menu = document.getElementById("menu");
const siteNav = document.getElementById("nav");
function setMenuOpen(open) {
  if (!menu || !siteNav) return;
  siteNav.classList.toggle("open", open);
  menu.setAttribute("aria-expanded", String(open));
  menu.textContent = open ? "Close" : "Menu";
}
if (menu && siteNav) {
  menu.addEventListener("click", () => setMenuOpen(!siteNav.classList.contains("open")));
  siteNav.querySelectorAll("a").forEach(link => link.addEventListener("click", () => setMenuOpen(false)));
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") setMenuOpen(false);
  });
  document.addEventListener("click", event => {
    if (siteNav.classList.contains("open") && !event.target.closest("header")) setMenuOpen(false);
  });
  window.addEventListener("resize", () => {
    if (window.innerWidth / (window.phoneFit || 1) > 760) setMenuOpen(false);
  });
}

const form = document.getElementById("quote");
if (form) {
  const bag = new URLSearchParams(location.search).get("bag");
  if (bag) form.elements.bag.value = bag;
  form.addEventListener("submit", e => {
    e.preventDefault();
    if (!BUSINESS.whatsapp) {
      document.getElementById("status").textContent = "WhatsApp number has not been added yet.";
      return;
    }
    const d = new FormData(form);
    const text = `Quote request\nName: ${d.get("name")}\nBag: ${d.get("bag")}\nSize: ${d.get("size")}\nQuantity: ${d.get("qty")}\nNotes: ${d.get("notes")}`;
    window.open(`https://wa.me/${BUSINESS.whatsapp}?text=${encodeURIComponent(text)}`, "_blank");
  });
}


// Site-wide dark mode toggle (light by default).
const themeButton = document.createElement("button");
themeButton.id = "theme-toggle";
themeButton.type = "button";
themeButton.setAttribute("aria-label", "Toggle dark mode");
let savedTheme = "";
try { savedTheme = localStorage.getItem("jsbp-look") || ""; } catch (e) {}
const initialTheme = savedTheme || "light";
document.documentElement.dataset.theme = initialTheme;
function refreshThemeButton() {
  const dark = document.documentElement.dataset.theme === "dark";
  themeButton.textContent = dark ? "☀️ Light" : "🌙 Dark";
  themeButton.setAttribute("aria-pressed", String(dark));
}
const headerBar = document.querySelector("header .bar");
if (headerBar) {
  headerBar.insertBefore(themeButton, document.getElementById("menu"));
  refreshThemeButton();
  themeButton.addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("jsbp-look", next); } catch (e) {}
    refreshThemeButton();
  });
}


// Premium utility UI: reading progress, back-to-top and quick quotation.
(function(){
  const progress=document.createElement("div");
  progress.id="jsbp-progress";
  progress.setAttribute("aria-hidden","true");
  document.body.appendChild(progress);
  const top=document.createElement("button");
  top.id="jsbp-top";
  top.type="button";
  top.textContent="↑";
  top.setAttribute("aria-label","Back to top");
  document.body.appendChild(top);
  const quote=document.createElement("a");
  quote.className="jsbp-quote-fab";
  quote.href="contact.html";
  quote.innerHTML="<span>✦</span> Get a Quote";
  quote.setAttribute("aria-label","Request a bag quotation");
  document.body.appendChild(quote);
  function update(){
    const max=document.documentElement.scrollHeight-window.innerHeight;
    const pct=max>0?(window.scrollY/max)*100:0;
    progress.style.width=Math.min(100,Math.max(0,pct))+"%";
    top.classList.toggle("visible",window.scrollY>420);
  }
  window.addEventListener("scroll",update,{passive:true});
  window.addEventListener("resize",update);
  top.addEventListener("click",()=>window.scrollTo({top:0,behavior:"smooth"}));
  update();
})();


// Subtle pointer-based 3D tilt for product cards (disabled on touch/reduced motion).
(function(){
  if(!window.matchMedia("(hover: hover) and (pointer: fine)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  document.addEventListener("pointermove",e=>{
    const card=e.target.closest(".item,.card");
    if(!card) return;
    const r=card.getBoundingClientRect();
    const x=(e.clientX-r.left)/r.width-.5;
    const y=(e.clientY-r.top)/r.height-.5;
    card.style.transform="perspective(1100px) rotateY("+(x*5).toFixed(2)+"deg) rotateX("+(-y*4).toFixed(2)+"deg) translateY(-3px)";
  },{passive:true});
  document.addEventListener("pointerout",e=>{
    const card=e.target.closest(".item,.card");
    if(card && (!e.relatedTarget || !card.contains(e.relatedTarget))) card.style.transform="";
  });
})();


// Gentle reveal on scroll for a more polished storefront (accessible fallback).
(function(){
  if(window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
  const nodes=document.querySelectorAll("main section,.designs figure,.steps li,.faq-list details");
  nodes.forEach((el,i)=>{el.classList.add("jsbp-reveal");el.style.setProperty("--reveal-delay",(i%4)*55+"ms")});
  const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{
    if(entry.isIntersecting){entry.target.classList.add("is-visible");observer.unobserve(entry.target)}
  }),{threshold:.08,rootMargin:"0px 0px -35px 0px"});
  nodes.forEach(el=>observer.observe(el));
})();


// Mobile sticky actions on the bag detail page.
(function(){
  const form=document.getElementById("detail-form");
  const enquiry=document.getElementById("whatsapp-action");
  if(!form||!enquiry||document.querySelector(".pd-mobile-actions"))return;
  const bar=document.createElement("div");
  bar.className="pd-mobile-actions";
  bar.setAttribute("aria-label","Quick bag actions");
  const add=document.createElement("button");
  add.type="button";
  add.className="pd-mobile-add";
  add.textContent="Add to cart";
  add.addEventListener("click",()=>form.requestSubmit());
  const wa=document.createElement("button");
  wa.type="button";
  wa.className="pd-mobile-wa";
  wa.textContent="WhatsApp enquiry";
  wa.addEventListener("click",()=>enquiry.click());
  bar.append(add,wa);
  document.body.appendChild(bar);
})();

// Delivery PIN check, used on the bag page and in the Shop search
window.checkPin = async (input, button, status) => {
  const show = (text, state) => { status.textContent = text; status.dataset.state = state; };
  const code = input.value.replace(/\s/g, "");
  if (!/^[1-9]\d{5}$/.test(code)) return show("Please enter a valid 6-digit PIN code.", "error");
  button.disabled = true;
  button.textContent = "Checking…";
  show("Checking PIN code with India Post…", "loading");
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 8000);
  try {
    const response = await fetch("https://api.postalpincode.in/pincode/" + code, { signal: stop.signal });
    if (!response.ok) throw new Error("PIN lookup unavailable");
    const record = (await response.json())?.[0], office = record?.PostOffice?.[0];
    if (!office) show("PIN code not found. Please check the 6 digits and try again.", "error");
    else show("PIN verified: " + office.District + ", " + office.State + ". We will confirm courier service and delivery time on WhatsApp.", "success");
  } catch (error) {
    // the India Post lookup is sometimes down; the customer can still order
    show("We will confirm delivery to " + code + " on WhatsApp.", "success");
  } finally {
    clearTimeout(timer);
    button.disabled = false;
    button.textContent = "Check";
  }
};
