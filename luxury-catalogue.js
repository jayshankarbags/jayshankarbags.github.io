import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import {makeBag,makeStand,disposeBag,addLights,fontsReady} from "./bag-models.js?v=20";
await fontsReady;
const $=id=>document.getElementById(id);
const stage=$("lc-stage"), status=$("modelStatus");
let queued=false;
// draw only when something changed, not 60 times a second
function draw(){if(queued||!renderer)return;queued=true;requestAnimationFrame(()=>{queued=false;
 const {floor,top,w,b}=bag.children[0].userData,k=bag.scale.y;
 place({userData:{floor:floor*k,top:top*k,w:w*bag.scale.x,b}},bag.rotation.y,camera);renderer.render(scene,camera);});}
let place,hold=0;const wait=ms=>{hold=performance.now()+ms;};
let renderer,scene,camera,bag,rotation=0,dragging=false,startX=0,startRotation=0,showBack=false;
function printData(){
 // Until the customer types a name, show our own sample print.
 if(["","YOUR LOGO"].includes($("brandText").value.trim().toUpperCase()))return {shop:true,res:1024};
 const text=($("brandText").value||"YOUR LOGO").toUpperCase().slice(0,22),mode=$("printStyle").value;
 if(mode==="Multi Colour")return {lines:[text,"CUSTOM PRINT"],ink:"#e0b04a",res:1024};
 if(mode==="2 Colour")return {lines:[text,"YOUR BRAND"],ink:"#e5c77d",res:1024};
 return {lines:[text],res:1024};
}
function buildBag(){
 disposeBag(bag);
 bag.add(makeBag(THREE,$("bagStyle").value,$("bagColour").value,printData()));
 bag.rotation.y=rotation+(showBack?Math.PI:0);
}
function refresh(){
 if(!renderer)return;
 buildBag();
 const sizeScale={"8 × 10 inch":[.74,.72],"9 × 12 inch":[.80,.82],"10 × 14 inch":[.88,.91],"12 × 16 inch":[1,1],"12 × 18 inch":[1,1.08],"14 × 19 inch":[1.08,1.10],"16 × 21 inch":[1.14,1.18]};
 const scale=sizeScale[$("bagSize").value]||[1,1];bag.scale.set(scale[0],scale[1],1);draw();
 $("configSummary").textContent=english("bagStyle")+" · "+$("bagSize").value+" · "+$("bagGsm").value;
}
function resize(){if(!renderer)return;const w=stage.clientWidth,h=stage.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();draw();}
function updateRotation(deg){rotation=THREE.MathUtils.degToRad(Number(deg)||0);bag.rotation.y=rotation+(showBack?Math.PI:0);$("rotateValue").textContent=Math.round(Number(deg)||0)+"°";draw();}
try{
 scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(34,1,.1,100);place=makeStand(THREE,scene);
 renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.shadowMap.enabled=true;renderer.setClearColor(0x000000,0);
 stage.prepend(renderer.domElement);renderer.domElement.setAttribute("aria-label","Interactive 3D bag preview. Drag to rotate.");renderer.domElement.style.cssText="position:absolute;inset:0;width:100%;height:100%;touch-action:pan-y;cursor:grab";
 addLights(THREE,scene,renderer);
 bag=new THREE.Group();scene.add(bag);buildBag();resize();new ResizeObserver(resize).observe(stage);
 draw();
 stage.querySelector(".lc-fallback-bag")?.remove();
 status.textContent="3D preview ready · Drag the bag to rotate.";
 const canvas=renderer.domElement;
 canvas.addEventListener("pointerdown",e=>{dragging=true;startX=e.clientX;startRotation=rotation;canvas.setPointerCapture(e.pointerId);canvas.style.cursor="grabbing"});
 canvas.addEventListener("pointermove",e=>{if(!dragging)return;const deg=((THREE.MathUtils.radToDeg(startRotation)+(e.clientX-startX)*.65/(window.phoneFit||1))%360+360)%360;$("rotateSlider").value=deg;updateRotation(deg)});
 const stop=()=>{dragging=false;wait(1200);canvas.style.cursor="grab"};canvas.addEventListener("pointerup",stop);canvas.addEventListener("pointercancel",stop);
 // the bag always turns; it waits after a change, a drag or while the name is typed
 const calm=matchMedia("(prefers-reduced-motion: reduce)").matches;let last=0,seen=true;
 new IntersectionObserver(l=>{seen=l.at(-1).isIntersecting;}).observe(stage);
 if(!calm)requestAnimationFrame(function turn(now){
  requestAnimationFrame(turn);if(now-last<30)return;const dt=Math.min(now-last,60);last=now;
  if(!seen||dragging||now<hold||document.activeElement===$("brandText"))return;
  const deg=(THREE.MathUtils.radToDeg(rotation)+dt*.04)%360;$("rotateSlider").value=deg;updateRotation(deg);
 });
}catch(err){status.textContent="3D preview is unavailable on this device. Showing a product preview instead.";console.warn(err)}
["bagStyle","bagColour","bagSize","bagGsm","printStyle"].forEach(id=>$(id).addEventListener("change",changed));
$("brandText").addEventListener("input",changed);
// a change is shown on the front first
function changed(){refresh();if(!renderer)return;wait(3500);$("rotateSlider").value=0;updateRotation(0);}
$("rotateSlider").addEventListener("input",e=>{wait(3500);updateRotation(e.target.value);});
$("turnBack").addEventListener("click",()=>{showBack=!showBack;wait(3500);$("rotateSlider").value=0;updateRotation(0);$("viewLabel").textContent=showBack?"BACK VIEW":"FRONT VIEW";$("turnBack").textContent=showBack?"Front view":"Back view"});
$("resetView").addEventListener("click",()=>{wait(3500);$("rotateSlider").value=0;showBack=false;$("viewLabel").textContent="FRONT VIEW";$("turnBack").textContent="Back view";updateRotation(0)});
// English option name, also when the page shows Marathi or Hindi
function english(id){const o=$(id).selectedOptions[0];return (o.firstChild.english||o.text).trim();}
function quote(){
 const msg=["Hello Jay Shankar Bag Printing, I would like a quotation for a custom bag.","Bag style: "+english("bagStyle"),"Size: "+$("bagSize").value,"GSM: "+$("bagGsm").value,"Base colour: "+english("bagColour"),"Printing: "+$("printStyle").value,"Brand text: "+$("brandText").value,"Quantity: "+($("bagQty").value||"Please advise")].join("\n");
 window.open("https://wa.me/"+SITE.shop.whatsapp+"?text="+encodeURIComponent(msg),"_blank","noopener");
}
$("quoteNow").addEventListener("click",quote);$("finalQuote").addEventListener("click",quote);
$("printCatalogue").addEventListener("click",()=>window.print());
