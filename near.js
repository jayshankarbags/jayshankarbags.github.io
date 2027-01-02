// Brings the 3D bags to a page only when they are about to be seen, so that the page itself opens quickly.
// <img data-bag data-colour> in a card or stage shows a ready picture and becomes a live bag (photo-studio.js). Everywhere else the picture is enough:
// bag-<shape>-<colour>.webp, drawn earlier from the same 3D bags. 3D also draws the pictures of a colour or phone number the owner has changed.
const DEFAULTS={"d-cut":"Red","loop-handle":"Blue",box:"Brown","side-gusset":"Milky White",drawstring:"Purple"};
const COLOURS=["Milky White","White","Brown","Red","Maroon","Orange","Yellow","Green","Blue","Purple","Pink","Black"],PHONE="80100 96795",PLACE="Bolhegaon, Nagapur";
const live=i=>i.closest(".bag-pic,[data-spin]"),key=i=>i.dataset.bag+"|"+i.dataset.colour;
const ready=i=>{const c=i.dataset.colour||DEFAULTS[i.dataset.bag];return DEFAULTS[i.dataset.bag]&&COLOURS.includes(c)&&!SITE.hex(c)&&SITE.phone()===PHONE&&SITE.shop.short===PLACE?"bag-"+i.dataset.bag+"-"+c.toLowerCase().replace(/ /g,"-")+".webp?v=2":"";};
// 3D is only started while the page stands still: building a bag during scrolling would make the page stick
let moved=0;addEventListener("scroll",()=>{moved=performance.now();},{passive:true});
const quiet=()=>new Promise(r=>{const look=()=>{const left=moved?moved+180-performance.now():0;left>0?setTimeout(look,left):r();};look();});

const settled=new Promise(r=>{const go=()=>setTimeout(r,1200);document.readyState==="complete"?go():addEventListener("load",go,{once:true});});
let studio=null,wanted=new Set(),waiting=false;
const close=i=>{if(!i.isConnected)return false;const r=(i.closest(".banner")||live(i)||i).getBoundingClientRect();return r.bottom>-500&&r.top<innerHeight+500;};
async function draw(list){
 for(const i of list)wanted.add(i);if(waiting)return;waiting=true;
 if(!studio&&![...wanted].some(i=>!/(^|\/)bag-[^/]*\.webp/.test(i.src)))await settled; // pictures stand there already, so the page opens completely first
 await quiet();waiting=false;
 const now=[...wanted];wanted=new Set();const go=now.filter(i=>close(i)||(near.observe(i),false)); // what was only passed by waits for the next visit
 if(!go.length)return;
 studio??=import("./photo-studio.js?v=26");studio.then(s=>go.forEach(s.develop),e=>{studio=null;console.warn("3D bags unavailable",e);});
}
// a slide show gets all its bags together, or the next slide would arrive empty
const near=new IntersectionObserver(l=>{const list=new Set();for(const e of l)if(e.isIntersecting){const show=e.target.closest(".banner");for(const i of show?show.querySelectorAll("img[data-bag]"):[e.target]){near.unobserve(i);list.add(i);}}if(list.size)draw(list);},{rootMargin:"300px 0px"});
const seen=new WeakMap();
function scan(){
 for(const i of document.querySelectorAll("img[data-bag]")){
  const file=i.dataset.art?"":i.dataset.look?"bag-look-"+i.dataset.look+".webp?v=2":ready(i),turns=live(i),now=key(i)+file;
  if(seen.get(i)===now)continue;seen.set(i,now);
  if(file&&(!turns||/^data:/.test(i.src))){i.decoding="async";i.loading=turns?"lazy":"auto";i.onerror=()=>{i.onerror=null;if(!turns)near.observe(i);};i.src=file;} // a live bag shows its picture until it is built
  if(!file||turns){near.unobserve(i);near.observe(i);}
 }
}
new MutationObserver(scan).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:["data-bag","data-colour"]});
SITE.onChange(scan); // runs now, and again when the owner's own colours or phone number arrive

// the bag with the visitor's name on the home page: a picture stands there until somebody gets to it, and never before the rail at the top is done
const stage=document.getElementById("live"),rail=document.getElementById("line-up");
if(stage){
 const railDone=new Promise(r=>{const look=()=>{if(!rail||rail.hidden||rail.matches(".ready,.flat")){r();watch.disconnect();}},watch=new MutationObserver(look);if(rail)watch.observe(rail,{attributes:true});look();setTimeout(r,9000);});
 let asked=false;const start=()=>{if(asked)return;asked=true;eye.disconnect();railDone.then(quiet).then(()=>import("./live-bag.js?v=10")).catch(e=>console.warn("3D bag unavailable",e));};
 const eye=new IntersectionObserver(l=>{if(l.at(-1).isIntersecting)start();},{rootMargin:innerWidth<861?"0px 0px -14% 0px":"200px 0px"});
 eye.observe(stage);for(const t of ["pointerdown","focusin"])stage.addEventListener(t,start,{once:true});
}
