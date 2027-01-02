// The stage at the top of the home page: type a shop name and it is printed on a 3D bag at once.
// The same name, colour and design open on the product page through the "Use this design" button.
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js";
import {makeBag,makeStand,disposeBag,addLights,fontsReady} from "./bag-models.js?v=25";
import {CLOTH,FONTS,ORDER,letters,ownPalette,pick,second} from "./design-parts.js?v=10";
await fontsReady;
const rested=()=>new Promise(r=>setTimeout(r)); // lets taps and scrolling through between two heavy jobs

const $=id=>document.getElementById(id),box=$("live");
const calm=matchMedia("(prefers-reduced-motion: reduce)").matches,TURN=Math.PI*2,REST=-.4;
const state={bag:"d-cut",colour:"Red",style:0};
const shade=n=>SITE.hex(n)||CLOTH[n]||"#a61b1b",name=()=>$("live-name").value.trim();
const product=()=>SITE.products.find(p=>p.id===state.bag)||SITE.products[0];

const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});
let sharp=Math.min(devicePixelRatio||1,2),slow=0,still=false;
renderer.setPixelRatio(sharp);renderer.outputColorSpace=THREE.SRGBColorSpace;
const el=renderer.domElement,stage=$("live-stage");
el.setAttribute("role","img");el.setAttribute("aria-label","3D bag with your shop name. Drag to rotate.");
await rested();const scene=new THREE.Scene();addLights(THREE,scene,renderer);await rested();
const camera=new THREE.PerspectiveCamera(30,1,.1,100),place=makeStand(THREE,scene),holder=new THREE.Group();scene.add(holder);

let angle=REST,speed=0,x=null,touched=0,last=0,seen=true,spin=null;
function build(){
 const cloth=shade(state.colour),text=name(),n=state.style,[,ink,accent]=ownPalette(state.colour,n),shape=product().shape;
 const main=pick(cloth,ink),design=text?{layout:ORDER[n%ORDER.length],name:text,line:"",phone:"",address:"",logo:null,ink:main,accent:second(cloth,accent,main),font:FONTS[letters(text,n)],scale:1}:null;
 disposeBag(holder);
 holder.add(makeBag(THREE,shape,cloth,{res:1024,shop:!design,design,ink:design?.ink,back:[text||"THANK YOU"]}));
 // the whole room takes the colour of the bag; a white bag gets a silver room, or nobody would see it
 const c=new THREE.Color(cloth).convertLinearToSRGB();box.style.setProperty("--glow",Math.min(c.r,c.g,c.b)>.82?"#8796a2":cloth);
 const q=new URLSearchParams({id:product().id,colour:state.colour});if(text){q.set("name",text);q.set("style",n);}
 $("live-go").href="product.html?"+q+"#customizer";
}
function draw(){const bag=holder.children[0];if(!bag)return;holder.rotation.y=angle;place(bag,angle,camera);renderer.render(scene,camera);}
// the bag makes one full turn and changes while its back is towards the visitor
function change(){
 if(calm||!seen){build();angle=REST;draw();return;}
 spin={from:angle,to:REST+TURN*(Math.floor((angle-REST)/TURN)+1),start:performance.now(),built:false};
}
function tick(now){
 requestAnimationFrame(tick);if(now-last<(spin||Math.abs(speed)>.0002?15:30))return;
 const gap=now-last,dt=Math.min(gap,60);last=now;if(!seen||document.hidden)return;
 guide(now);
 // a slow phone first gets a slightly lighter picture, then a bag that only moves when touched; the print stays sharp.
 // The first seconds do not count, because the whole page is still loading
 slow=now>6000&&gap>55&&gap<1500?slow+1:Math.max(0,slow-1);
 if(slow>4){slow=0;if(sharp>1.5)renderer.setPixelRatio(sharp=1.5);else still=true;}
 if(spin){
  const t=Math.min(1,(now-spin.start)/950),e=t<.5?4*t*t*t:1-(-2*t+2)**3/2;
  angle=spin.from+(spin.to-spin.from)*e;
  if(!spin.built&&e>=.5){build();spin.built=true;}
  if(t===1){angle=REST;touched=now;spin=null;}
  draw();return;
 }
 if(x!==null)return;
 if(Math.abs(speed)>.0002){angle+=speed*dt;speed*=Math.exp(-dt*.004);touched=now;draw();return;} // rolls on after a push
 if(calm||still)return;
 // otherwise it sways gently, so that the name can always be read
 const wait=now-touched;if(wait<1400)return;
 const home=Math.round((angle-REST)/TURN)*TURN,goal=REST+home+Math.sin((wait-1400)*.0009)*.42;
 angle+=(goal-angle)*Math.min(1,dt*.003);draw();
}
let moved=0;
el.addEventListener("pointerdown",e=>{x=e.clientX;moved=e.timeStamp;speed=0;spin&&!spin.built&&build();spin=null;el.setPointerCapture(e.pointerId);});
el.addEventListener("pointermove",e=>{
 if(x===null)return;
 const d=(e.clientX-x)*.011/(window.phoneFit||1);angle+=d;speed=d/Math.max(8,e.timeStamp-moved);moved=e.timeStamp;x=e.clientX;draw();
});
for(const t of ["pointerup","pointercancel","lostpointercapture"])el.addEventListener(t,e=>{if(x===null)return;x=null;if(e.timeStamp-moved>80)speed=0;speed=Math.max(-.012,Math.min(.012,speed));touched=performance.now();});

// ---- choices
const press=(row,button)=>row.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",b===button));
function options(){
 const colours=SITE.colours.map(c=>c.name);
 if(!colours.includes(state.colour))state.colour=colours[0];
 if(!SITE.products.some(p=>p.id===state.bag))state.bag=SITE.products[0].id;
 $("live-types").replaceChildren(...SITE.products.map(p=>{
  const b=Object.assign(document.createElement("button"),{type:"button",textContent:p.name});
  b.setAttribute("aria-pressed",p.id===state.bag);
  b.addEventListener("click",()=>{if(state.bag===p.id)return;state.bag=p.id;press(b.parentNode,b);b.scrollIntoView({block:"nearest",inline:"center",behavior:calm?"auto":"smooth"});change();});return b;
 }));
 $("live-colours").replaceChildren(...colours.map(n=>{
  const b=Object.assign(document.createElement("button"),{type:"button",title:n});b.style.setProperty("--c",shade(n));
  b.setAttribute("aria-label",n);b.setAttribute("aria-pressed",n===state.colour);
  b.addEventListener("click",()=>{if(state.colour===n)return;state.colour=n;press(b.parentNode,b);change();});return b;
 }));
}
// until somebody touches the stage, the bag shows one colour after another
const tour=calm?[]:["Blue","Yellow","Green","Pink","Orange","Red"];let touring=0,next=7000;
const mine=()=>{tour.length=0;};
box.addEventListener("pointerdown",mine);box.addEventListener("focusin",mine);
function guide(now){
 if(!tour.length||touring>=tour.length||now<next||spin)return;
 next=now+3800;const n=tour[touring++],b=[...$("live-colours").children].find(b=>b.title===n);
 if(b&&state.colour!==n){state.colour=n;press(b.parentNode,b);change();}
}
let timer,request=0;
$("live-name").addEventListener("input",()=>{
 $("live-more").hidden=!name();clearTimeout(timer);
 timer=setTimeout(async()=>{
  const mine=++request,text=name();
  if(text)await Promise.race([Promise.all(Object.values(FONTS).map(f=>document.fonts.load("700 40px "+f,text))).catch(()=>{}),new Promise(r=>setTimeout(r,1200))]);
  if(mine!==request)return;
  spin=null;speed=0;angle=REST;build();touched=performance.now();draw();
 },140);
});
$("live-form").addEventListener("submit",e=>{e.preventDefault();$("live-name").blur();});
$("live-more").addEventListener("click",()=>{state.style=(state.style+1)%24;change();});

const resize=()=>{const w=stage.clientWidth||360,h=stage.clientHeight||360;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();draw();};
let first=true;SITE.onChange(()=>{options();build();if(first){first=false;return;}draw();});
await rested();for(const m of new Set(holder.children[0].children.map(o=>o.material?.map).filter(Boolean))){renderer.initTexture(m);await rested();}
await renderer.compileAsync(holder,camera,scene).catch(()=>{});
$("live-more").hidden=!name();
stage.querySelector("img")?.remove();stage.prepend(el);box.classList.add("ready");
resize();new ResizeObserver(resize).observe(stage);el.addEventListener("bags:back",draw);
new IntersectionObserver(l=>{seen=l.at(-1).isIntersecting;}).observe(stage);
requestAnimationFrame(tick);
