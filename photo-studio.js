// Turns our own 3D models into product photos for every <img data-bag="type" data-colour="Name"> that near.js hands over.
// Images inside .bag-pic or [data-spin] become live bags on a stand. One after another turns, and all can be dragged.
// data-look="silver" shows one of the ready styles listed in LOOKS (bag-models.js).
// data-art="file.jpg" prints a customer design on the bag instead of our own sample print.
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js";
import {LOOKS,makeBag,makeStand,disposeBag,addLights,fontsReady} from "./bag-models.js?v=24";
await fontsReady;

const COLOURS={"Milky White":"#f1ebdc",White:"#fbfbf8",Brown:"#8b5a2b",Maroon:"#6d1a24",Black:"#20252b",Red:"#a91d25",Blue:"#1f479e",Green:"#17663e",Yellow:"#e9b81c",Pink:"#bd2a6b",Orange:"#d0560f",Purple:"#63318a","Custom Colour":"#0f6b66"};
const DEFAULTS={"d-cut":"Red","loop-handle":"Blue",loop:"Blue",box:"Brown","side-gusset":"Milky White",drawstring:"Purple"};
const cache=new Map();let studio,opening;const rested=()=>new Promise(r=>setTimeout(r)); // lets taps and scrolling through between two heavy jobs
function openStudio(){return opening??=(async()=>{
 const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});
 renderer.setSize(480,528,false);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.domElement.className="spin-live";await rested();
 const scene=new THREE.Scene();addLights(THREE,scene,renderer);await rested();
 const camera=new THREE.PerspectiveCamera(30,480/528,.1,100);const place=makeStand(THREE,scene);
 const holder=new THREE.Group();holder.rotation.y=-.5;scene.add(holder);
 studio={renderer,scene,camera,place,holder};
 // the phone took the 3D memory away: ready pictures stand in until the bags are drawn again
 const again=()=>{leave();choose(null);for(const s of spins){if(s.picture){s.angle=FRONT;s.img.style.opacity="";s.canvas.getContext("2d").clearRect(0,0,480,528);}else s.dirty=true;}wake();};
 renderer.domElement.addEventListener("webglcontextlost",()=>{studio.lost=true;again();});renderer.domElement.addEventListener("bags:back",()=>{studio.lost=false;again();});
})();}
function photo(type,colour){
 const key=type+colour;if(cache.has(key))return cache.get(key);
 const {renderer,scene,camera,place,holder}=studio;
 disposeBag(holder);holder.rotation.y=-.5;
 const bag=makeBag(THREE,type,SITE.hex(colour)||COLOURS[colour]||COLOURS[DEFAULTS[type]],{shop:true});
 holder.add(bag);
 place(bag,-.5,camera);
 renderer.render(scene,camera);
 const url=renderer.domElement.toDataURL("image/webp",.9);cache.set(key,url);disposeBag(holder);if(stage)render(stage);return url;
}

const FRONT=-.42,calm=matchMedia("(prefers-reduced-motion: reduce)").matches,spins=new Set();let turning=false,scrolling=0;
// The bags stand still with the print in front; one after another makes a full turn. Nothing turns during scrolling, so the page stays quick.
const KEEP=innerWidth>900?28:14;
addEventListener("scroll",()=>{scrolling=performance.now()+150;wake();},{passive:true});
function wake(){if(!turning){turning=true;requestAnimationFrame(turn);}}
// cards with the same bag, colour and print share one model
const models=new Map();
function model(s){
 let m=models.get(s.key);
 if(m)models.delete(s.key);
 else m={bag:s.build(),maps:null};
 models.set(s.key,m);
 if(models.size>KEEP){const [key,old]=models.entries().next().value;models.delete(key);disposeBag(old.bag);old.bag.removeFromParent();}
 return m;
}
const watcher=new IntersectionObserver(list=>list.forEach(e=>{for(const s of spins)if(s.canvas===e.target){s.visible=e.isIntersecting;if(!s.drawn)s.dirty=true;}wake();}),{rootMargin:"250px 0px"});
const loadArt=src=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=src;});
async function spin(img){
 const host=img.closest(".bag-pic,[data-spin]"),file=img.dataset.art,style=LOOKS[img.dataset.look];
 const print=style?{look:img.dataset.look,res:1024}:file?{art:await loadArt(file),both:true,wedding:file==="design-lagna.jpg",res:768}:{shop:true,res:img.closest("[data-spin]")?1024:512};
 if(!img.isConnected||host.querySelector("canvas"))return;
await openStudio();if(!img.isConnected||host.querySelector("canvas"))return;
 const canvas=document.createElement("canvas");canvas.width=480;canvas.height=528;canvas.className="spin-canvas";
 canvas.setAttribute("role","img");canvas.setAttribute("aria-label",img.alt+". 3D bag, drag to rotate.");
 host.classList.add("spin-host");img.after(canvas);
 // with a ready picture under it, a bag needs 3D only while it turns
 const picture=/(^|\/)bag-[^/]*\.webp/.test(img.src);if(picture)img.addEventListener("error",()=>{s.picture=s.drawn=false;s.dirty=true;wake();});
 const s={canvas,img,picture,angle:FRONT,visible:false,dirty:!picture,drawn:picture,hold:0,x:null,key:[img.dataset.bag,img.dataset.colour,file||img.dataset.look||"",print.res].join("|"),
  build:()=>makeBag(THREE,img.dataset.bag,style?.colour||SITE.hex(img.dataset.colour)||COLOURS[img.dataset.colour]||COLOURS[DEFAULTS[img.dataset.bag]]||COLOURS.White,print)};
 let moved=0;
 canvas.addEventListener("pointerdown",e=>{s.x=e.clientX;moved=0;});
 canvas.addEventListener("pointermove",e=>{
  if(s.x===null)return;
  const dx=(e.clientX-s.x)/(window.phoneFit||1);moved+=Math.abs(dx);s.x=e.clientX;s.angle+=dx*.015;s.hold=performance.now()+1200;if(moved>6&&star!==s)choose(s);wake();
  if(moved>6&&!canvas.hasPointerCapture(e.pointerId))canvas.setPointerCapture(e.pointerId);
 });
 for(const type of ["pointerup","pointercancel","pointerleave"])canvas.addEventListener(type,()=>{s.x=null;});
 host.addEventListener("dragstart",e=>e.preventDefault());
 // turning the bag must not open the product link
 canvas.addEventListener("click",e=>{if(moved>6)e.preventDefault();});
 spins.add(s);watcher.observe(canvas);
}
let last=0,next=0,star=null,stage=null,rest=0; // star: the bag whose turn it is; stage: the bag that shows the 3D picture itself
// a new bag is made in small steps, one in each frame: the model, its print on the graphics chip, then the picture
function prepare(s){
 const fresh=!models.has(s.key),m=model(s);if(fresh)return false;
 if(!m.maps){m.maps=new Set();m.bag.traverse(o=>{if(o.material?.map)m.maps.add(o.material.map);});}
 for(const map of m.maps){m.maps.delete(map);studio.renderer.initTexture(map);return false;}
 if(!studio.warm){studio.warm="busy";const {holder,renderer,camera,scene}=studio;holder.clear();holder.add(m.bag);Promise.race([renderer.compileAsync(scene,camera).catch(()=>{}),new Promise(r=>setTimeout(r,1500))]).then(()=>{studio.warm="yes";});}
 return studio.warm==="yes";
}
function render(s){
 const {renderer,scene,camera,place,holder}=studio,m=model(s);
 holder.clear();holder.add(m.bag);holder.rotation.y=s.angle;place(m.bag,s.angle,camera);
 renderer.render(scene,camera);holder.clear();
}
// The turning bag shows the 3D picture directly. Copying it to another canvas for every frame made phones stick.
function enter(s){
 if(stage===s)return;leave();render(s);stage=s;s.canvas.after(studio.renderer.domElement);s.canvas.style.opacity=s.img.style.opacity=0;
}
function leave(){
 if(!stage)return;const s=stage;stage=null;
 if(s.canvas.isConnected){
  const off=Math.abs(Math.sin((s.angle-FRONT)/2));s.canvas.style.opacity="";
  if(s.picture&&off<.01){s.angle=FRONT;s.img.style.opacity="";s.canvas.getContext("2d").clearRect(0,0,480,528);}else copy(s);
 }
 studio.renderer.domElement.remove();
}
function copy(s){render(s);const x=s.canvas.getContext("2d");x.clearRect(0,0,480,528);x.drawImage(studio.renderer.domElement,0,0);s.img.style.opacity=0;s.dirty=false;s.drawn=true;}
function choose(s){if(star&&star!==s)star.angle=FRONT;if(stage&&stage!==s)leave();star=s;if(s)s.time=0;}
const onScreen=c=>{const r=c.getBoundingClientRect();return r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth;};
function turn(now){
 if(studio?.lost){turning=false;return;}
 if(now-last<(star?15:30)){requestAnimationFrame(turn);return;}
 const dt=Math.min(now-last,50),still=now>=scrolling;last=now;const todo=[];let built=false,waiting=false,copied=false;
 for(const s of spins){
  if(!s.canvas.isConnected){watcher.unobserve(s.canvas);spins.delete(s);if(star===s)choose(null);continue;}
  if(!s.visible)continue;
  if(s.dirty){waiting=true;if(still&&!built){built=true;if(prepare(s)){copy(s);copied=true;}}} // at most one new bag at a time, and none during scrolling
  else if(still&&onScreen(s.canvas))todo.push(s);
 }
 if(!still)waiting=waiting||spins.size>0;
 else if(star&&!todo.includes(star)){choose(null);rest=now+500;}
 else if(!star&&!calm&&!built&&now>rest&&todo.length)choose(todo[next++%todo.length]);
 if(star&&still&&!built){
  const s=star,held=s.x!==null||now<s.hold;
  if(stage===s||prepare(s)){
   if(!held&&!calm){if(!s.time)s.start=s.angle;s.time+=dt;const t=Math.min(1,s.time/3600),e=t*t*(3-2*t);s.angle=s.start+Math.PI*2*e;if(t===1)s.angle=s.start;}
   if(stage===s)render(s);else enter(s);copied=false;
   if(!held&&(calm||s.time>=3600)){leave();star=null;rest=now+500;}
  }
 }
 if(copied&&stage)render(stage);
 if(waiting||todo.length||star)requestAnimationFrame(turn);else turning=false;
}
function develop(img){
 const key=img.dataset.bag+"|"+img.dataset.colour;if(img.dataset.done===key||!img.isConnected)return;
 if(img.closest(".bag-pic,[data-spin]")){img.dataset.done=key;spin(img).catch(err=>{img.style.opacity="";console.warn("3D bag unavailable",err);});return;}
 openStudio().then(()=>{img.src=photo(img.dataset.bag,img.dataset.colour||DEFAULTS[img.dataset.bag]);img.dataset.done=key;}).catch(err=>console.warn("Bag photo unavailable",err));
}
// one bag per frame keeps the phone responsive; near.js says which bags are about to be seen
const queue=new Set();let busy=false;
function pump(){const img=queue.values().next().value;if(!img){busy=false;return;}queue.delete(img);develop(img);requestAnimationFrame(pump);}
function ask(img){queue.add(img);if(!busy){busy=true;requestAnimationFrame(pump);}}
// one large still picture of a bag on its stand, for the posters
async function portrait(type,colour,width){
 await openStudio();const {renderer,scene,camera,place,holder}=studio,height=Math.round(width*1.1),out=document.createElement("canvas");
 disposeBag(holder);holder.rotation.y=-.42;
 const bag=makeBag(THREE,type,SITE.hex(colour)||COLOURS[colour]||COLOURS[DEFAULTS[type]],{shop:true});
 holder.add(bag);place(bag,-.42,camera);
 renderer.setSize(width,height,false);renderer.render(scene,camera);
 out.width=width;out.height=height;out.getContext("2d").drawImage(renderer.domElement,0,0);
 renderer.setSize(480,528,false);disposeBag(holder);return out;
}
export {ask as develop,portrait};
