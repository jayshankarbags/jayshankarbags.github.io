// Rotatable 3D card for every bag style. One WebGL renderer is shared, so phones do not run out of contexts.
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js";
import {BAG_TYPES,LOOKS,makeBag,makeStand,addLights,fontsReady} from "./bag-models.js?v=23";
await fontsReady;

const grid=document.getElementById("gallery3d");
const dcutRange=()=>{const s=SITE.shopSizes(SITE.product("d-cut"));return s.length?{size:s[0].size.replace("x"," × ")+" to "+SITE.niceSize(s.at(-1).size),price:"From "+SITE.money(Math.min(...s.map(r=>r.bulk)))+" / bag"}:{};};
const calm=matchMedia("(prefers-reduced-motion: reduce)").matches;
const art=new Image();
const sample=new Promise(done=>{art.onload=()=>done(art);art.onerror=()=>done(null);art.src="design-suvidha-front.jpg";});

sample.then(image=>{
 const items=BAG_TYPES.map(t=>({...t,...(t.id==="d-cut"?dcutRange():{}),print:{shop:true,res:768}}));
 for(const [look,l] of Object.entries(LOOKS))items.push({id:l.bag,name:l.name,colour:l.colour,print:{look,res:768}});
 if(image)items.unshift({id:"d-cut-w",name:"Our work: Suvidha Restaurant",colour:"#f7f6f2",print:{art:image,both:true,res:768}});
 const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});
 renderer.setSize(480,520,false);renderer.outputColorSpace=THREE.SRGBColorSpace;
 const camera=new THREE.PerspectiveCamera(34,480/520,.1,100);
 const cards=items.map(item=>{
  const card=document.createElement("article");card.className="lc-3d-card";
  const canvas=document.createElement("canvas");canvas.width=480;canvas.height=520;canvas.tabIndex=0;
  canvas.setAttribute("role","img");canvas.setAttribute("aria-label",item.name+" bag in 3D. Drag or use arrow keys to rotate.");
  const title=document.createElement("h3");title.textContent=item.name;
  const button=document.createElement("button");button.type="button";button.className="lc-card-link";button.textContent="Customise";
  const line=(cls,text)=>{const p=document.createElement("p");p.className=cls;p.textContent=text;return p;};
  const customise=()=>{
   const style=document.getElementById("bagStyle");style.value=item.id;style.dispatchEvent(new Event("change"));
   document.getElementById("studio").scrollIntoView({behavior:calm?"auto":"smooth"});
  };
  button.addEventListener("click",customise);title.addEventListener("click",customise);
  card.append(canvas,title,line("dim",item.size||"Any size"),line("price",item.price||"Ask for rate"),button);grid.append(card);
  const scene=new THREE.Scene();addLights(THREE,scene,renderer);
  const state={canvas,ctx:canvas.getContext("2d"),scene,item,place:makeStand(THREE,scene),bag:null,angle:-.45,hold:0,last:0,x:null,visible:false,dirty:true};
  canvas.addEventListener("pointerdown",e=>{state.x=e.clientX;canvas.setPointerCapture(e.pointerId);});
  canvas.addEventListener("pointermove",e=>{if(state.x===null)return;state.angle+=(e.clientX-state.x)*.015/(window.phoneFit||1);state.x=e.clientX;state.dirty=true;});
  for(const type of ["pointerup","pointercancel","lostpointercapture"])canvas.addEventListener(type,()=>{state.x=null;state.hold=performance.now()+1200;});
  canvas.addEventListener("keydown",e=>{if(e.key!=="ArrowLeft"&&e.key!=="ArrowRight")return;e.preventDefault();state.hold=performance.now()+2500;state.angle+=e.key==="ArrowRight"?.35:-.35;state.dirty=true;});
  return state;
 });
 const seen=new IntersectionObserver(entries=>entries.forEach(e=>{const s=cards.find(c=>c.canvas===e.target);s.visible=e.isIntersecting;}),{rootMargin:"250px 0px"});
 cards.forEach(c=>seen.observe(c.canvas));
 let last=0,scrolling=0,next=0;
 addEventListener("scroll",()=>{scrolling=performance.now()+150;},{passive:true});
 (function loop(now=0){
  requestAnimationFrame(loop);
  if(now-last<30)return;
  last=now;const began=performance.now(),limit=now<scrolling?3:11;let built=false;
  const shown=cards.filter(s=>s.visible);
  const show=s=>{s.bag.rotation.y=s.angle;s.place(s.bag,s.angle,camera);renderer.render(s.scene,camera);s.ctx.clearRect(0,0,480,520);s.ctx.drawImage(renderer.domElement,0,0);s.dirty=false;};
  for(const s of shown){
   if(!s.dirty)continue;
   if(!s.bag){if(built)continue;built=true;s.bag=makeBag(THREE,s.item.id,s.item.colour,s.item.print);s.scene.add(s.bag);}
   show(s);
  }
  if(calm)return;
  // every bag on the screen turns; the time limit keeps slow phones smooth
  for(let i=0;i<shown.length&&(i===0||performance.now()-began<limit);i++){
   const s=shown[next++%shown.length],dt=Math.min(now-s.last,150);s.last=now;
   if(!s.bag||s.x!==null||now<s.hold)continue;
   s.angle+=dt*.0008;show(s);
  }
 })();
}).catch(err=>{console.warn(err);grid.textContent="3D preview is not available on this device.";});
