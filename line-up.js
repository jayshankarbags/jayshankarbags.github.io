// The top of the home page: 3D bags hang on a steel rail that runs away from the visitor. The next bag comes in from the right,
// the others move back into the distance, and every bag swings on its hook when the rail moves.
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js";
import {makeBag,disposeBag,addLights,fontsReady} from "./bag-models.js?v=24";
import {shop} from "./rail-shop.js?v=1";

const $=id=>document.getElementById(id),box=$("line-up"),stage=$("line-stage"),calm=matchMedia("(prefers-reduced-motion: reduce)").matches;
// the first colour hangs on the rail, the others are shown beside it
const COLOURS={"d-cut":["Red","Blue","Green","Yellow"],"loop-handle":["Blue","Pink","Maroon","Black"],box:["Yellow","Red","Purple","Milky White"],"side-gusset":["Green","Maroon","Yellow","Brown"],drawstring:["Purple","Black","Orange","Red"]};
const ORDER=["d-cut","loop-handle","box","side-gusset","drawstring"];
const link=(p,colour)=>"product.html?id="+encodeURIComponent(p.id)+"&colour="+encodeURIComponent(colour);
const say=text=>{try{return translate(text);}catch(e){return text;}};
let looks=[],now=-1;
function list(){
 const bags=SITE.visible.filter(p=>COLOURS[p.shape]).sort((a,b)=>ORDER.indexOf(a.shape)-ORDER.indexOf(b.shape)),has=c=>SITE.colours.some(x=>x.name===c);
 looks=[];for(let turn=0;bags.length&&looks.length<6;turn++)for(let k=0;k<bags.length&&looks.length<6;k++){const p=bags[(k+turn)%bags.length],all=COLOURS[p.shape],c=all[turn%all.length];looks.push({p,colour:c,hex:SITE.colours.find(x=>x.name===c)?.hex||"#a61b1b",side:all.filter(x=>x!==c&&has(x)).slice(0,3)});}
}
// ---- name of the bag and its other colours
function show(i){
 if(i===now)return;now=i;const {p,colour,side}=looks[i];
 const name=$("line-name"),n=$("line-number"),go=$("line-go"),row=$("line-side");
 name.textContent=p.name;n.textContent=(i+1)+" / "+looks.length;go.href=link(p,colour);
 row.replaceChildren(...side.map((c,k)=>{const a=document.createElement("a"),img=new Image(110,121),s=document.createElement("span"),file=c.toLowerCase().replace(/ /g,"-");
  a.href=link(p,c);a.onclick=e=>{e.preventDefault();shop.open(p,c);};a.style.setProperty("--k",k);img.alt="";img.decoding="async";img.src="line-"+p.shape+"-"+file+".webp";img.onerror=()=>{img.src="book-"+p.shape+".webp";};s.textContent=c;a.append(img,s);return a;}));
 if(!calm)for(const el of [name,n]){el.classList.remove("roll");void el.offsetWidth;el.classList.add("roll");}
}

const rested=()=>new Promise(r=>setTimeout(r)); // lets taps and scrolling through between two heavy jobs
async function start(){
 await Promise.race([fontsReady,new Promise(r=>setTimeout(r,2500))]);
 const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});renderer.outputColorSpace=THREE.SRGBColorSpace;
 const phone=innerWidth<861,weak=phone&&((navigator.deviceMemory||8)<=4||(navigator.hardwareConcurrency||8)<=4);
 let sharp=Math.min(devicePixelRatio||1,weak?1.5:2);renderer.setPixelRatio(sharp);
 const scene=new THREE.Scene();addLights(THREE,scene,renderer);renderer.shadowMap.enabled=false;scene.onBeforeRender=()=>{};
 const camera=new THREE.PerspectiveCamera(30,1,.1,60),el=renderer.domElement;el.setAttribute("role","img");
 await rested();

 // ---- the rail: D is one step from a bag to the bag behind it
 const D=new THREE.Vector3(-1.72,0,-2.5),RAIL=1.95,steel=new THREE.MeshStandardMaterial({color:"#cfd5da",metalness:.9,roughness:.24,envMapIntensity:1.5});
 const along=D.clone().normalize(),turnRail=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),along);
 const rail=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,D.length()*9,16),steel);rail.quaternion.copy(turnRail);rail.position.copy(D).multiplyScalar(2.6).setY(RAIL);scene.add(rail);
 const swingAxis=new THREE.Vector3(along.z,0,-along.x);
 // one hook shape for all: a ring over the rail and a rod down to the bag
 const arc=new THREE.TorusGeometry(.085,.017,8,24,Math.PI*1.25),rod=new THREE.CylinderGeometry(.017,.017,1,8),bar=new THREE.CylinderGeometry(.02,.02,1,8),clip=new THREE.BoxGeometry(.11,.17,.09),low=new THREE.TorusGeometry(.075,.017,8,20,Math.PI*1.2);
 const add=(g,to,x=0,y=0,z=0)=>{const m=new THREE.Mesh(g,steel);m.position.set(x,y,z);to.add(m);return m;};
 const WIDE={"u-cut":.84,"side-gusset":.52,drawstring:.5};
 // a soft shadow on the floor
 const sc=document.createElement("canvas");sc.width=sc.height=128;{const x=sc.getContext("2d",{willReadFrequently:true}),g=x.createRadialGradient(64,64,4,64,64,62);g.addColorStop(0,"rgba(20,28,36,.5)");g.addColorStop(.5,"rgba(20,28,36,.18)");g.addColorStop(1,"rgba(20,28,36,0)");x.fillStyle=g;x.fillRect(0,0,128,128);}
 const smap=new THREE.CanvasTexture(sc),sgeo=new THREE.PlaneGeometry(2.7,1.5);

 let deep=4.7,hung=[],pos=0,speed=0,goal=null,dirty=true;
 function build(shape,hex,res){
   const swing=new THREE.Group(),holder=new THREE.Group(),bag=makeBag(THREE,shape,hex,{shop:true,res}),{top,floor}=bag.userData,k=2.72/(top-floor); // all bags are about equally long on the rail
   const wide=WIDE[shape],drop=wide?.36:.3;
   holder.add(bag);holder.scale.setScalar(k);holder.rotation.y=-.2;
   const grip=shape==="d-cut"?.2:wide?.05:.035;bag.position.y-=top-grip; // where the hook takes the bag
   holder.position.y=-drop;swing.add(holder);
   const over=add(arc,swing,0,.02,0);over.rotation.set(0,Math.atan2(-along.x,-along.z)+Math.PI/2+Math.PI/2,-.35);
   const hangs=new THREE.Group();hangs.rotation.y=-.2;swing.add(hangs);
   if(wide){const r=add(rod,hangs,0,-.06-(drop-.14)/2,0);r.scale.y=drop-.12;const b=add(bar,hangs,0,-drop+.07,0);b.rotation.z=Math.PI/2;b.scale.y=wide*2+.1;for(const s of [-1,1])add(clip,hangs,s*wide,-drop-.0,0);}
   else{const r=add(rod,hangs,0,-.06-(drop-.18)/2,0);r.scale.y=drop-.16;const l=add(low,hangs,0,-drop+.045,0);l.rotation.set(0,Math.PI/2,Math.PI*.95);}
   return {swing,holder,hangs};
 }
 // the bags are made one by one; the old ones (or the picture) stay until all are done
 let order=0;const away=list=>{for(const h of list){disposeBag(h.holder);h.mover.removeFromParent();h.shadow.material.dispose();}};
 async function hang(){
  const mine=++order,list=[];
  for(const {p,hex} of looks){
   const mover=new THREE.Group(),{swing,holder}=build(p.shape,hex,phone?640:1024);
   mover.add(swing);
   const shadow=new THREE.Mesh(sgeo,new THREE.MeshBasicMaterial({map:smap,transparent:true,depthWrite:false}));shadow.rotation.x=-Math.PI/2;mover.add(shadow);shadow.position.y=-RAIL-1.42;
   list.push({mover,swing,holder,shadow,a:0,v:0,up:0,side:Math.random()*6});await rested();
   const maps=new Set();holder.traverse(o=>{if(o.material?.map)maps.add(o.material.map);});for(const m of maps){renderer.initTexture(m);await rested();}
   if(mine!==order){away(list);return false;}
  }
  await Promise.race([renderer.compileAsync(list[0].mover,camera,scene).catch(()=>{}),new Promise(r=>setTimeout(r,1500))]);
  if(mine!==order){away(list);return false;}
  away(hung);hung=list;for(const h of hung)scene.add(h.mover);dirty=true;return true;
 }
 const depth=i=>{const n=looks.length;return ((pos-i+1.25)%n+n)%n-1.25;};
 function place(t){
  hung.forEach((h,i)=>{const d=depth(i);h.mover.visible=d<deep&&d>-1;const far=d<0?d*1.85:d;h.mover.position.set(D.x*far,RAIL,D.z*far);h.swing.position.copy(along).multiplyScalar(-.42*h.up); // the next bag waits outside the picture
   h.swing.setRotationFromAxisAngle(swingAxis,h.a);h.swing.rotation.y+=calm?0:Math.sin(t*.0009+h.side)*.05;h.shadow.position.x=-along.x*h.a*2;});
 }
 function colours(){ // far bags melt into the colour of the room
  const c=new THREE.Color(getComputedStyle(stage).backgroundColor);scene.fog=new THREE.Fog(c,camera.userData.near,camera.userData.far);dirty=true;
 }
 function resize(){
  if(guest){guest.size();return;}
  const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);const a=w/h;camera.aspect=a;
  // wide screens: the first bag stands right of the middle; phones: it fills the right part and the rest shows on its left
  const wide=a>1.15,dist=wide?8.5:10.2;camera.position.set(wide?-.9:-.5,.8,dist);camera.lookAt(wide?-1.35:-.62,wide?.74:.2,0);
  deep=wide?4.7:2.95;camera.userData={near:dist+1.2,far:dist+12.2};camera.updateProjectionMatrix();colours();
 }
 const front=()=>{const n=looks.length;return ((Math.round(pos)%n)+n)%n;};
 function to(step){goal={from:pos,to:Math.round(goal?goal.to:pos)+step,start:performance.now(),time:calm?1:1250+150*Math.abs(step)};last=performance.now();}
 let guest=null,over=-1;
 let last=performance.now(),before=0,seen=true,paused=calm,grip=null,heavy=0,drawn=0,rest=false;
 function tick(t){
  requestAnimationFrame(tick);if((!seen&&!guest)||document.hidden||t-before<14)return;const gap=t-before,dt=Math.min(50,gap)/1000;before=t;
  if(guest){guest.draw(dt);return;}
  const was=pos;
  if(goal){const k=Math.min(1,(t-goal.start)/goal.time),e=k<.5?4*k**3:1-(-2*k+2)**3/2;pos=goal.from+(goal.to-goal.from)*e;if(k===1){pos=goal.to;goal=null;last=t;}}
  else if(!paused&&!grip&&over<0&&t-last>2600)to(1);
  // every bag is a pendulum: it stays behind when the rail starts and swings on when the rail stops
  const v=(pos-was)/dt,pull=(v-speed)/dt;speed=v;let moving=!!goal||!!grip;
  hung.forEach((h,i)=>{const want=i===over&&!goal?1:0;if(Math.abs(want-h.up)>.004){h.up+=(want-h.up)*Math.min(1,dt*9);moving=true;}}); // the bag under the mouse comes forward
  for(const h of hung){h.v+=(-26*h.a-2.1*h.v-Math.max(-14,Math.min(14,pull))*.42)*dt;h.a=Math.max(-.5,Math.min(.5,h.a+h.v*dt));if(calm)h.a=h.v=0;if(Math.abs(h.a)+Math.abs(h.v)>.004)moving=true;}
  if(t>6000&&gap<900){heavy=gap>46?heavy+1:Math.max(0,heavy-1);if(heavy>10){heavy=0;if(sharp>1){sharp=Math.max(1,sharp-.5);renderer.setPixelRatio(sharp);resize();}else rest=true;}} // a slow phone: a lighter picture first, then no small sway while the rail stands still
  show(front());
  if(!moving&&!dirty&&(calm||rest||t-drawn<(phone?62:42)))return;dirty=false;drawn=t;place(t);renderer.render(scene,camera);
 }
 new IntersectionObserver(l=>{seen=l.at(-1).intersectionRatio>.18;last=performance.now();dirty=true;},{threshold:[0,.18,.2]}).observe(stage);
 new MutationObserver(()=>setTimeout(colours,60)).observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});

 // ---- fingers, mouse, buttons

 const ray=new THREE.Raycaster(),spot=new THREE.Vector2();
 const at=e=>{const r=el.getBoundingClientRect();spot.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2);ray.setFromCamera(spot,camera);
  const list=hung.map((h,i)=>({h,i})).filter(x=>x.h.mover.visible),hit=ray.intersectObjects(list.map(x=>x.h.holder),true)[0];if(!hit)return -1;
  return list.find(x=>{let o=hit.object;while(o&&o!==x.h.holder)o=o.parent;return o;}).i;};
 el.addEventListener("pointermove",e=>{if(guest||grip||goal||e.pointerType!=="mouse")return;const now=at(e);if(now!==over){if(over>=0&&now<0)last=performance.now();over=now;el.style.setProperty("cursor",now<0?"grab":"pointer","important");}});
 el.addEventListener("pointerleave",()=>{if(over>=0){over=-1;last=performance.now();}});
 el.addEventListener("pointerdown",e=>{if(guest){guest.grip={x:e.clientX,turn:guest.turn};el.setPointerCapture(e.pointerId);return;}grip={x:e.clientX,y:e.clientY,pos,at:e.timeStamp,moved:false};});
 el.addEventListener("pointermove",e=>{if(guest){if(guest.grip)guest.turn=guest.grip.turn+(e.clientX-guest.grip.x)/(window.phoneFit||1)*.011;return;}if(!grip)return;const dx=(e.clientX-grip.x)/(window.phoneFit||1);if(!grip.moved&&Math.abs(dx)<8)return;if(!grip.moved){grip.moved=true;goal=null;grip.pos=pos;el.setPointerCapture(e.pointerId);}pos=grip.pos-dx/(stage.clientWidth*.42);dirty=true;});
 const drop=e=>{if(guest){guest.grip=null;return;}if(!grip)return;const g=grip,dx=e.clientX-g.x;grip=null;last=performance.now();
  if(g.moved){const quick=e.timeStamp-g.at<350&&Math.abs(dx)>30,end=quick&&Math.round(pos)===Math.round(g.pos)?Math.round(g.pos)-Math.sign(dx):Math.round(pos);goal={from:pos,to:end,start:performance.now(),time:calm?1:650};return;}
  if(e.type==="pointerup"&&Math.abs(e.clientY-g.y)<9){const i=at(e);if(i>=0)shop.open(looks[i].p,looks[i].colour);}};

 // ---- the window of rail-shop.js borrows this picture for one bag that can be turned around, so the phone never draws two 3D rooms at once
 const room=new THREE.Scene(),eye=new THREE.PerspectiveCamera(30,1,.1,60),beam=rail.clone();room.add(beam);addLights(THREE,room,renderer);renderer.shadowMap.enabled=false;room.onBeforeRender=()=>{};
 const still=document.createElement("canvas");still.className="line-still";
 shop.studio={
  show(host,shape,hex){
   if(!guest){
    renderer.render(scene,camera);still.width=el.width;still.height=el.height;still.getContext("2d",{willReadFrequently:true}).drawImage(el,0,0);el.replaceWith(still);host.append(el);over=-1;goal=null;pos=Math.round(pos);
    guest={turn:-.1,a:0,v:0,grip:null,one:null,
     size(){const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);eye.aspect=w/h;const far=Math.max(7,4.9/eye.aspect);eye.position.set(0,.55,far);eye.lookAt(0,.44,0);eye.updateProjectionMatrix();},
     draw(dt){const g=this;g.v+=(-26*g.a-2.3*g.v)*dt;g.a+=g.v*dt;if(calm)g.a=0;else if(!g.grip)g.turn+=dt*.35;g.one.swing.setRotationFromAxisAngle(swingAxis,g.a);g.one.holder.rotation.y=g.one.hangs.rotation.y=g.turn;renderer.render(room,eye);}};
   }
   if(guest.one){disposeBag(guest.one.holder);guest.one.swing.removeFromParent();}
   guest.one=build(shape,hex,phone?640:1024);guest.one.swing.position.y=RAIL;guest.v=1.5;room.add(guest.one.swing);guest.size();guest.draw(0);
  },
  shot(){if(!guest)return null;guest.a=0;guest.turn=-.2;beam.visible=false;guest.draw(0);beam.visible=true;const c=document.createElement("canvas");c.width=el.width;c.height=el.height;c.getContext("2d").drawImage(el,0,0);return c;},
  close(){if(!guest)return;disposeBag(guest.one.holder);guest.one.swing.removeFromParent();guest=null;still.replaceWith(el);resize();last=performance.now();place(last);renderer.render(scene,camera);}
 };
 $("line-go").addEventListener("click",e=>{e.preventDefault();shop.open(looks[now].p,looks[now].colour);});
 el.addEventListener("pointerup",drop);el.addEventListener("pointercancel",drop);
 $("line-next").addEventListener("click",()=>to(1));$("line-back").addEventListener("click",()=>to(-1));
 const pause=$("line-pause"),mark=()=>{pause.setAttribute("aria-pressed",paused);};pause.addEventListener("click",()=>{paused=!paused;last=performance.now();mark();});mark();

 resize();await hang();el.setAttribute("aria-label",say("3D bags hanging on a rail"));place(0);renderer.render(scene,camera);
 stage.prepend(el);box.classList.add("ready");new ResizeObserver(resize).observe(stage);
 let first=true;SITE.onChange(()=>{if(first){first=false;return;}const key=looks.map(l=>l.p.id+l.hex).join();list();if(!looks.length)return;if(looks.map(l=>l.p.id+l.hex).join()!==key){pos=0;goal=null;hang();}now=-1;show(front());});
 el.addEventListener("bags:back",()=>{dirty=true;});
 requestAnimationFrame(tick);
 setTimeout(()=>looks.forEach(l=>l.side.forEach(c=>{new Image().src="line-"+l.p.shape+"-"+c.toLowerCase().replace(/ /g,"-")+".webp";})),2500); // so that the colours are there at once
 window.lineUp={to,get state(){return {front:front(),n:looks.length,moving:!!goal,paused,over,guest:!!guest,tilt:hung.map(h=>+h.a.toFixed(3))};}};
}
list();
if(looks.length){show(0);start().catch(err=>{console.warn("3D rail unavailable",err);let i=0;box.classList.add("flat");$("line-go").onclick=e=>{e.preventDefault();shop.open(looks[now].p,looks[now].colour);};$("line-next").onclick=()=>show(i=(i+1)%looks.length);$("line-back").onclick=()=>show(i=(i+looks.length-1)%looks.length);});}
else box.hidden=true;
