// Bag Studio 3D preview on the product page. Uses the same realistic models as the catalogue.
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js";
import {makeBag,makeStand,disposeBag,addLights,fontsReady} from "./bag-models.js?v=25";
await fontsReady;

const stage=document.getElementById("stage");
const $=id=>document.getElementById(id);
const COLOURS={Red:"#a61b1b",Maroon:"#6d1a24",Orange:"#c2410c",Yellow:"#f2c417",Green:"#14603a",Blue:"#1c3f94",Purple:"#5b2a78",Pink:"#b0205f",Black:"#1b1d22",White:"#ffffff","Milky White":"#f4f0e5",Brown:"#8b5a2b"};
if(stage){try{
 const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});
 let sharp=Math.min(devicePixelRatio||1,2),slow=0,still=false;renderer.setPixelRatio(sharp);renderer.outputColorSpace=THREE.SRGBColorSpace;
 const el=renderer.domElement;el.setAttribute("aria-label","Interactive 3D bag. Drag to rotate.");
 el.style.cssText="width:100%;height:390px;display:block;touch-action:pan-y;cursor:grab";
 const scene=new THREE.Scene();addLights(THREE,scene,renderer);
 const camera=new THREE.PerspectiveCamera(34,1,.1,100);const place=makeStand(THREE,scene);
 const holder=new THREE.Group();scene.add(holder);
 const calm=matchMedia("(prefers-reduced-motion: reduce)").matches;
 // the bag always turns. After a change it faces the customer for a few seconds, and it waits while text is typed
 let angle=-.4,x=null,goal=null,hold=0,last=0,seen=true;
 const draw=()=>{const bag=holder.children[0];if(!bag)return;holder.rotation.y=angle;place(bag,angle,camera);renderer.render(scene,camera);};
 const face=()=>{
  const want=($("preview-back")?.getAttribute("aria-pressed")==="true"?Math.PI:0)-.3,full=Math.PI*2;
  goal=angle+((want-angle)%full+full*1.5)%full-Math.PI;hold=performance.now()+3500;
  if(calm){angle=goal;goal=null;}
 };
 const typing=()=>/^(text|tel|search)$/.test(document.activeElement?.type)&&!!document.activeElement.closest("#customizer");
 const turn=now=>{
  requestAnimationFrame(turn);if(now-last<30)return;
  const gap=now-last,dt=Math.min(gap,60);last=now;if(!seen||x!==null)return;
  // a slow phone gets a lighter picture, so that buttons keep answering quickly
  slow=now>6000&&gap>55&&gap<1500?slow+1:Math.max(0,slow-1);
  if(slow>4){slow=0;if(sharp>1.5)renderer.setPixelRatio(sharp=1.5);else still=true;}
  if(goal!==null){angle+=(goal-angle)*Math.min(1,dt*.009);if(Math.abs(goal-angle)<.01)goal=null;draw();}
  else if(!calm&&!still&&now>hold&&!typing()){angle+=dt*.0007;draw();}
 };
 const update=()=>{
  const colour=(n=>SITE.hex(n)||COLOURS[n])($("colour-name")?.dataset.colour)||"#a61b1b";
  const design=window.bagDesign?.()||null;
  disposeBag(holder);
  holder.add(makeBag(THREE,window.bagShape||"d-cut",colour,{res:1024,shop:!design,design,ink:design?.ink,back:[$("back-brand-text")?.value||"THANK YOU"]}));
  draw();
 };
 const resize=()=>{const w=el.clientWidth||360,h=el.clientHeight||390;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();draw();};
 stage.innerHTML="";stage.appendChild(el);
 window.updateBag3D=()=>{update();face();draw();};
 window.setBag3DRotation=v=>{angle=(Number(v)||0)*Math.PI/180;draw();};
 el.addEventListener("pointerdown",e=>{x=e.clientX;goal=null;el.setPointerCapture(e.pointerId);});
 el.addEventListener("pointermove",e=>{if(x===null)return;angle+=(e.clientX-x)*.012/(window.phoneFit||1);x=e.clientX;draw();});
 for(const t of ["pointerup","pointercancel","lostpointercapture"])el.addEventListener(t,()=>{x=null;hold=performance.now()+1200;});
 for(const id of ["print-ink","print-font","logo-size"])$(id)?.addEventListener("input",update);
 new ResizeObserver(resize).observe(el);el.addEventListener("bags:back",draw);resize();update();
 new IntersectionObserver(l=>{seen=l.at(-1).isIntersecting;}).observe(el);requestAnimationFrame(turn);
}catch(err){console.warn("3D preview unavailable.",err);}}
