// Buying from the rail on the home page: a tap on a hanging bag opens it in a window with its colours, sizes and quantity,
// the added bag flies into the carrier in the corner, and the carrier opens the list of everything chosen so far.
// Uses getCart, setCart, product and rateOf from shop.js and SITE from content.js.
const calm=matchMedia("(prefers-reduced-motion: reduce)").matches,fit=()=>window.phoneFit||1;
const BLANK="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
const make=(tag,props={},...kids)=>{const n=Object.assign(document.createElement(tag),props);n.append(...kids);return n;};
const rupees=n=>"₹"+n.toLocaleString("en-IN",{maximumFractionDigits:2});
const cross='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const hexOf=name=>SITE.colours.find(c=>c.name===name)?.hex||"#a61b1b";
const picture=i=>{const img=new Image();img.alt="";if(/^data:image\//.test(i.thumb||"")){img.src=i.thumb;return img;}img.src=BLANK;img.dataset.bag=product(i.id).shape;img.dataset.colour=i.colour;return img;};
const amount=i=>{const r=rateOf(i);return r?r*i.qty:null;};
// the 3D part is lent by line-up.js; without 3D the window shows a picture
export const shop={studio:null,open};

function dialog(name,label){
 const d=make("dialog",{className:name}),close=make("button",{type:"button",className:"rs-close",innerHTML:cross});
 d.setAttribute("aria-label",label);close.setAttribute("aria-label","Close");close.onclick=()=>d.close();
 d.addEventListener("click",e=>{if(e.target===d)d.close();}); // a tap beside the window
 d.append(close);document.body.append(d);return d;
}

// ---- one bag
let look=null,item=null;
function build(){
 const d=dialog("rs-look","Choose your bag"),view=make("div",{className:"rs-view"}),name=make("h2",{tabIndex:-1,autofocus:true}),rate=make("p",{className:"rs-rate"}),colour=make("b"),colours=make("div",{className:"rs-colours"}),sizes=make("div",{className:"rs-chips"}),qtys=make("div",{className:"rs-chips"}),
 total=make("p",{className:"rs-total"}),add=make("button",{type:"button",className:"btn",id:"rs-add",textContent:"Add to cart"}),design=make("a",{className:"rs-design",textContent:"Print my shop name on this bag"}),
 part=(title,box,...more)=>{const g=make("div",{className:"rs-part"},make("h3",{},make("span",{textContent:title}),...more),box);box.setAttribute("role","group");box.setAttribute("aria-label",title);return g;};
 total.setAttribute("aria-live","polite");
 d.append(view,make("div",{className:"rs-side"},make("div",{className:"rs-scroll"},name,rate,part("Colour",colours,colour),part("Size",sizes),part("Quantity",qtys),make("p",{className:"rs-min",textContent:SITE.minText}),design),make("div",{className:"rs-foot"},total,add)));
 d.addEventListener("close",()=>{shop.studio?.close();document.documentElement.classList.remove("rs-open");view.replaceChildren();});
 add.onclick=()=>{
  const from=view.getBoundingClientRect(),shot=shop.studio?.shot()||view.querySelector("img")?.cloneNode(),line={id:item.p.id,colour:item.colour,size:item.size,qty:item.qty},r=rateOf(line);if(r)line.rate=r;
  setCart(getCart().concat(line));d.close();fly(shot,from);
 };
 return {d,view,name,rate,colour,colours,sizes,qtys,total,design};
}
const chips=(box,list,now,text,pick)=>box.replaceChildren(...list.map(v=>{const b=make("button",{type:"button",textContent:text(v)});b.setAttribute("aria-pressed",v===now);b.onclick=()=>{pick(v);for(const o of box.children)o.setAttribute("aria-pressed",o===b);draw();};return b;}));
function draw(){
 const {p,colour,size,qty}=item,r=SITE.rate(p.id,size,qty);
 look.name.textContent=p.name;look.colour.textContent=colour;
 look.rate.textContent=r?SITE.money(r)+" / bag":"Price on request";
 look.total.textContent=r?"Approx. total: "+rupees(Math.round(r*qty)):"We will tell you the rate on WhatsApp.";
 look.design.href="product.html?id="+encodeURIComponent(p.id)+"&colour="+encodeURIComponent(colour)+"&size="+encodeURIComponent(size)+"#customizer";
}
function view3d(){
 if(shop.studio)shop.studio.show(look.view,item.p.shape,hexOf(item.colour));
 else{const img=new Image(),s=item.p.shape;img.alt="";img.onerror=()=>{img.onerror=null;img.src="book-"+s+".webp";};img.src="line-"+s+"-"+item.colour.toLowerCase().replace(/ /g,"-")+".webp";look.view.replaceChildren(img);}
}
function open(p,colour){
 look||=build();
 const own=SITE.shopSizes(p),sizes=(own.length?own:SITE.shopSizes(SITE_DEFAULTS.products[0])).map(s=>s.size);
 item={p,colour,size:sizes.includes("12x16")?"12x16":sizes[0],qty:1000};
 chips(look.sizes,sizes,item.size,s=>s.replace("x"," × ")+"″",v=>{item.size=v;});
 chips(look.qtys,[500,1000,2000,5000],item.qty,n=>n.toLocaleString("en-IN"),v=>{item.qty=v;});
 chips(look.colours,SITE.colours.map(c=>c.name),colour,()=>"",v=>{item.colour=v;view3d();});
 [...look.colours.children].forEach((b,i)=>{b.setAttribute("aria-label",SITE.colours[i].name);b.style.setProperty("--c",SITE.colours[i].hex);});
 draw();look.d.showModal();document.documentElement.classList.add("rs-open");look.d.querySelector(".rs-scroll").scrollTop=0;view3d();
}

// ---- the carrier in the corner
const carry=make("button",{type:"button",className:"rs-carry",id:"rs-carry",hidden:true}),peek=make("span",{className:"rs-peek"}),number=make("b",{className:"rs-number"}),sum=make("strong"),said=make("p",{className:"rs-said"});
said.setAttribute("role","status");
carry.append(make("span",{className:"rs-bag"},peek,make("span",{className:"rs-front",innerHTML:'<svg viewBox="0 0 60 66" aria-hidden="true"><path class="h" d="M19 24V15a11 11 0 0 1 22 0v9"/><path class="f" d="M5 20h50l3 44H2z"/><path class="s" d="M5 20h50l.5 7H4.500z"/></svg>'}),number),make("span",{className:"rs-tag"},make("span",{textContent:"Your cart"}),sum));
carry.onclick=()=>openList();
document.body.append(carry,said);
function cartTotal(cart){let all=0,open=false;for(const i of cart){const a=amount(i);if(a===null)open=true;else all+=a;}return {all:Math.round(all),open};}
function drawCarry(){
 const cart=getCart(),{all,open}=cartTotal(cart);
 carry.hidden=!cart.length;number.textContent=cart.length;
 sum.textContent=rupees(all);sum.hidden=open; // a bag without a rate: only the number of bags
 document.documentElement.classList.toggle("rs-has",!!cart.length);
 peek.replaceChildren(...cart.slice(-2).map(picture));
}
const wait=a=>a.finished.catch(()=>{});
async function fly(shot,from){
 said.textContent="";setTimeout(()=>{said.textContent="Added to cart.";},60);
 if(calm||!shot)return;
 const to=carry.querySelector(".rs-front").getBoundingClientRect(),z=fit(),w=from.width/z,h=from.height/z;
 shot.className="rs-fly";shot.alt="";Object.assign(shot.style,{left:from.left/z+"px",top:from.top/z+"px",width:w+"px",height:h+"px"});document.body.append(shot);
 const x=(to.left+to.width/2-from.left-from.width/2)/z,y=(to.top-from.top-from.height/2)/z,small=Math.min(.3,to.width/from.width*1.5);
 // up and over, then down into the carrier
 await wait(shot.animate([{transform:"none",opacity:1,easing:"cubic-bezier(.3,0,.6,1)"},{transform:`translate(${x*.62}px,${Math.min(y*.15,-60)}px) scale(${small*1.7}) rotate(-14deg)`,opacity:1,offset:.58,easing:"cubic-bezier(.5,0,.9,.6)"},{transform:`translate(${x}px,${y}px) scale(${small}) rotate(-4deg)`,opacity:.9}],{duration:950}));
 shot.remove();
 carry.animate([{transform:"none"},{transform:"translateY(5px) scale(1.06,.92)"},{transform:"translateY(-7px) scale(.97,1.05)"},{transform:"none"}],{duration:480,easing:"ease-out"});
}

// ---- everything chosen so far
let list=null;
function drawList(){
 const cart=getCart(),{all,open}=cartTotal(cart);
 if(!cart.length){list.d.close();return;}
 list.rows.replaceChildren(...cart.map((i,n)=>{
  const a=amount(i),off=make("button",{type:"button",className:"rs-off",textContent:"Remove"});
  off.onclick=()=>{const now=getCart();now.splice(n,1);setCart(now);drawList();list.d.querySelector(".rs-off,.btn")?.focus();};
  return make("li",{},picture(i),make("div",{},make("strong",{textContent:product(i.id).name}),make("span",{},make("span",{textContent:i.colour}),", ",make("span",{textContent:SITE.niceSize(i.size)})),make("span",{textContent:SITE.bags(Number(i.qty))}),off),make("b",{textContent:a===null?"Price on request":rupees(Math.round(a))}));
 }));
 list.total.textContent=open?"Total: we will confirm on WhatsApp":"Approx. total: "+rupees(all);
}
function openList(){
 if(!list){const d=dialog("rs-list","Your cart"),rows=make("ul"),total=make("p",{className:"rs-total"});d.append(make("h2",{textContent:"Your cart"}),rows,make("div",{className:"rs-foot"},total,make("a",{className:"btn",href:"cart.html",textContent:"Go to order"})));d.addEventListener("close",()=>document.documentElement.classList.remove("rs-open"));list={d,rows,total};}
 drawList();list.d.showModal();document.documentElement.classList.add("rs-open");
}
addEventListener("jsbp-cart",drawCarry);addEventListener("pageshow",drawCarry);SITE.onChange(drawCarry);
