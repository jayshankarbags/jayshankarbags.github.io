// The catalogue as a real 3D notebook: wire binding, sheets that bend when they turn, and a 3D bag that rises from each bag page.
// The pages are drawn from SITE, so bags, rates, colours and photos changed in the admin page also change here.
// Phone: one page fills the screen and every sheet has one page. Wide screen: an open book with pages on both sides.
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js";
import {makeBag,disposeBag,addLights,fontsReady} from "./bag-models.js?v=25";

const $=id=>document.getElementById(id),stage=$("book"),calm=matchMedia("(prefers-reduced-motion: reduce)").matches;
const W=900,H=1200,PW=3,PH=4,GAP=.1,THICK=.02; // page picture in pixels, page in 3D units
const INK="#1d2b52",SOFT="#4b5876",RED="#b3261e",SIGN='"Yatra One","Tiro Devanagari Marathi",serif',BODY='Hind,Mukta,sans-serif';
const t=text=>{try{return translate(String(text));}catch(e){return String(text);}};

// ---- pictures
const pictures=new Map();
function picture(src,done){
 let p=pictures.get(src);
 if(!p){p={img:new Image(),ready:false,jobs:new Set()};p.img.crossOrigin="anonymous";p.img.onload=()=>{p.ready=true;p.jobs.forEach(j=>j());p.jobs.clear();};p.img.src=src;pictures.set(src,p);}
 if(p.ready)return p.img;
 if(done)p.jobs.add(done);return null;
}
const allLoaded=()=>Promise.all([...pictures.values()].map(p=>p.ready?0:new Promise(r=>{p.img.addEventListener("load",r);p.img.addEventListener("error",r);setTimeout(r,8000);})));
function contain(x,img,l,top,w,h){const k=Math.min(w/img.width,h/img.height);x.drawImage(img,l+(w-img.width*k)/2,top+(h-img.height*k)/2,img.width*k,img.height*k);}
function cover(x,img,l,top,w,h){const k=Math.max(w/img.width,h/img.height);x.save();x.beginPath();x.rect(l,top,w,h);x.clip();x.drawImage(img,l+(w-img.width*k)/2,top+(h-img.height*k)/2,img.width*k,img.height*k);x.restore();}

// ---- writing on paper
const LINE=54;
function write(x,text,l,y,max,{font=BODY,px=42,weight="500",ink=INK,align="left",lines=9,step=LINE}={}){
 x.font=(font===SIGN?"":weight)+" "+px+"px "+font;x.fillStyle=ink;x.textAlign=align;x.textBaseline="alphabetic";
 const rows=[];let row="";
 for(const word of String(text).split(/\s+/)){const next=row?row+" "+word:word;if(row&&x.measureText(next).width>max){rows.push(row);row=word;}else row=next;}
 rows.push(row);rows.slice(0,lines).forEach((r,i)=>x.fillText(r,l,y+i*step,max));
 return y+Math.min(rows.length,lines)*step;
}
function paper(x,left){ // left: this page lies left of the wire. Smooth white card under a clear film
 x.fillStyle="#fbfcfd";x.fillRect(0,0,W,H);
 return left?{l:44,r:W-140}:{l:140,r:W-44};
}
function film(x,left){ // over the finished page: the fold, the holes and the clear edge of the lamination
 const g=x.createLinearGradient(left?W:0,0,left?W-130:130,0);g.addColorStop(0,"rgba(18,28,40,.26)");g.addColorStop(1,"rgba(18,28,40,0)");x.fillStyle=g;x.fillRect(0,0,W,H);
 for(let i=0;i<RINGS;i++){const y=(i+.5)*H/RINGS;for(const d of [-9,9]){x.fillStyle="rgba(255,255,255,.75)";x.beginPath();x.arc(left?W-30:30,y+d,9.5,0,7);x.fill();x.fillStyle="#2b3138";x.beginPath();x.arc(left?W-30:30,y+d,6.5,0,7);x.fill();}}
 const edge=(inset,width,colour)=>{x.strokeStyle=colour;x.lineWidth=width;x.beginPath();if(left)x.roundRect(inset,inset,W+40,H-inset*2,ROUND-inset);else x.roundRect(-40,inset,W+40-inset,H-inset*2,ROUND-inset);x.stroke();};
 edge(7,15,"#dfe8ec");edge(1.5,3,"#ffffff");edge(15,2,"rgba(20,40,60,.28)");
}
function corners(c,left){ // the outer corners are cut round, as on a laminated card
 const x=c.getContext("2d");x.save();x.globalCompositeOperation="destination-in";x.fillStyle="#000";x.beginPath();if(left)x.roundRect(0,0,W+60,H,ROUND);else x.roundRect(-60,0,W+60,H,ROUND);x.fill();x.restore();
}
const ROUND=36,BAND=222,NAVY="#10295c";
const RINGS=14;
const sunny=hex=>{const n=parseInt(hex.slice(1),16);return (n>>16)*.3+(n>>8&255)*.59+(n&255)*.11>150;};
function heading(x,text,b,tone=NAVY){ // a printed band across the whole page
 const g=x.createLinearGradient(0,0,W,BAND);g.addColorStop(0,tone);g.addColorStop(1,tone);x.fillStyle=g;x.fillRect(0,0,W,BAND);
 const d=x.createLinearGradient(0,0,0,BAND);d.addColorStop(0,"rgba(255,255,255,.14)");d.addColorStop(1,"rgba(0,0,0,.16)");x.fillStyle=d;x.fillRect(0,0,W,BAND);
 x.fillStyle="#e3b45c";x.fillRect(0,BAND-8,W,8);write(x,t(text),b.l,148,b.r-b.l,{font:SIGN,px:78,lines:1,ink:sunny(tone)?"#1b1d22":"#fff"});
}
const foot=(x,n,b,left)=>write(x,String(n),left?b.l:b.r,H-34,200,{px:34,ink:SOFT,align:left?"left":"right"});

// ---- the pages
// The same approximate rates as the automatic quotation (admin: Order cost, Standard rates): size, rate for 500 bags, rate for 1,000 bags.
// A bag that has its own sizes in the admin Products tab uses those instead.
const RATES={
 "loop-handle":"8x10 17.5 16,9x12 18 16.5,10x14 19 17,10x16 20 18,12x16 22 20,12x18 22.5 20.5,14x18 26 23.5,14x19 27 24.5,16x20 32.5 29.5,16x21 34.5 31",
 box:"8x10 15.5 14,9x12 16.5 15,10x14 17 15.5,10x16 18 16.5,12x16 20 18,12x18 20.5 18.5,14x18 23.5 21.5,14x19 24 22,16x20 29.5 26.5,16x21 31 28",
 "side-gusset":"8x10 13 12,9x12 13.5 12.5,10x14 14 13,10x16 15 13.5,12x16 16.5 15,12x18 17 15.5,14x18 19.5 17.5,14x19 20 18.5,16x20 24.5 22,16x21 26 23.5",
 drawstring:"8x10 8.5 8,9x12 9 8,10x14 9.5 8.5,10x16 10 9,12x16 11 10,12x18 11.5 10.5,14x18 13 12,14x19 13.5 12,16x20 16.5 15,16x21 17 15.5"};
const ratesOf=p=>{const own=SITE.shopSizes(p);return own.length?own:(RATES[p.id]||"").split(",").filter(Boolean).map(r=>{const [size,r500,bulk]=r.split(" ");return {size,r500:+r500,bulk:+bulk};});};
const FIRST={"d-cut":"Red","loop-handle":"Blue",box:"Yellow","side-gusset":"Green",drawstring:"Purple"};
const hexOf=name=>SITE.colours.find(c=>c.name===name)?.hex||"#a61b1b";
const pale=hex=>{const n=parseInt(hex.slice(1),16);return (n>>16)*.3+(n>>8&255)*.59+(n&255)*.11>205;};
const PANEL={y:236,h:446},DOT={y:742,step:80,r:30};
function bagPage(p){
 const first=SITE.colours.some(c=>c.name===FIRST[p.shape])?FIRST[p.shape]:SITE.colours[0].name;
 return {title:p.name,button:"Order this bag",shape:p.shape,first,colour:first,
  get link(){return "product.html?id="+encodeURIComponent(p.id)+"&colour="+encodeURIComponent(this.colour);},
  draw(x,b,again,popped){
   const hex=hexOf(this.colour),c=pale(hex)?"#6f86a8":hex,g=x.createLinearGradient(0,BAND,0,PANEL.y+PANEL.h);g.addColorStop(0,c+"2e");g.addColorStop(.72,c+"5c");g.addColorStop(.721,c+"9c");g.addColorStop(1,c+"74");
   heading(x,p.name,b,pale(hex)?"#3d5273":hex);x.fillStyle=g;x.fillRect(0,BAND,W,PANEL.y+PANEL.h-BAND);
   if(!popped){const img=picture("book-"+p.shape+".webp",again);if(img)contain(x,img,b.l,PANEL.y+4,b.r-b.l,PANEL.h-8);}
   // cloth samples: a tap shows the bag in that colour
   this.hits=[];const pitch=(b.r-b.l)/6;
   SITE.colours.slice(0,12).forEach((c,i)=>{const cx=b.l+pitch*(i%6+.5),cy=DOT.y+Math.floor(i/6)*DOT.step;
    x.save();x.shadowColor="rgba(40,30,15,.45)";x.shadowBlur=7;x.shadowOffsetY=3;x.fillStyle=c.hex;x.beginPath();x.roundRect(cx-42,cy-26,84,52,7);x.fill();x.restore();
    x.strokeStyle=pale(c.hex)?"#8a8f9c":"rgba(255,255,255,.6)";x.lineWidth=2;x.setLineDash([6,5]);x.beginPath();x.roundRect(cx-36,cy-20,72,40,4);x.stroke();x.setLineDash([]);
    if(c.name===this.colour){x.strokeStyle=INK;x.lineWidth=5;x.beginPath();x.roundRect(cx-49,cy-33,98,66,12);x.stroke();}
    this.hits.push({l:cx-pitch/2,r:cx+pitch/2,t:cy-40,b:cy+40,colour:c.name});});
   write(x,t(p.desc),b.l,908,b.r-b.l,{px:39,lines:3,step:50});
   const low=Math.min(...ratesOf(p).map(s=>s.bulk).filter(Number));
   write(x,isFinite(low)?t("From "+SITE.money(low)+" / bag"):t("Ask for rate"),b.l,1122,b.r-b.l-90,{font:SIGN,px:60,ink:RED,lines:1});
  }};
}
function ratePage(p){
 const rows=ratesOf(p).slice(0,10),two=rows.some(r=>Number(r.r500));
 return {title:"Sizes and rates",link:"product.html?id="+encodeURIComponent(p.id),button:"Order this bag",sub:true,draw(x,b){
  heading(x,"Sizes and rates",b,pale(hexOf(FIRST[p.shape]))?NAVY:hexOf(FIRST[p.shape]));write(x,t(p.name),b.l,282,b.r-b.l,{px:44,weight:"600",lines:1});
  const hex=hexOf(FIRST[p.shape]),c500=b.r-236,top=308,step=rows.length>8?66:76,money=n=>Number(n)?SITE.money(n):"–";
  x.fillStyle=NAVY;x.beginPath();x.roundRect(b.l,top,b.r-b.l,70,[10,10,0,0]);x.fill();
  const head={px:37,weight:"600",ink:"#fff",lines:1};write(x,t("Size"),b.l+22,top+47,250,head);if(two)write(x,t("500 bags"),c500,top+47,210,{...head,align:"right"});write(x,t("1,000 bags"),b.r-20,top+47,210,{...head,align:"right"});
  rows.forEach((s,i)=>{const y=top+70+i*step,base=y+step*.66;x.fillStyle=i%2?"#fbfcfd":"#e9eff4";x.fillRect(b.l,y,b.r-b.l,step);
   write(x,t(SITE.niceSize(s.size)),b.l+22,base,280,{px:41,lines:1});if(two)write(x,money(s.r500),c500,base,190,{px:42,weight:"600",align:"right",lines:1});write(x,money(s.bulk),b.r-20,base,190,{px:44,weight:"700",ink:RED,align:"right",lines:1});});
  x.strokeStyle="#1d2b5266";x.lineWidth=2;x.beginPath();x.roundRect(b.l,top,b.r-b.l,70+rows.length*step,10);x.stroke();
  write(x,t("Approximate rate for one bag. GST and freight extra."),b.l,1080,b.r-b.l-70,{px:33,ink:SOFT,lines:1});
  write(x,t("The final rate is in your quotation."),b.l,1126,b.r-b.l-70,{px:33,ink:SOFT,lines:1});
 }};
}
function pages(){
 const bags=SITE.visible,list=[],grid=(x,items,top,cols,w,h,b,one)=>items.forEach((it,i)=>one(it,b.l+i%cols*((b.r-b.l-w)/(cols-1)),top+Math.floor(i/cols)*h));
 list.push({title:"In this book",link:"products.html",button:"Shop all",hits:[],draw(x,b){
  heading(x,"In this book",b);this.hits=[];
  list.map((p,n)=>[p,n]).filter(([p,n])=>n&&!p.sub).forEach(([p,n],i)=>{const y=312+i*72;if(y>1130)return;
   write(x,t(p.title),b.l,y,b.r-b.l-90,{px:42,lines:1});write(x,String(n+1),b.r,y,80,{px:42,weight:"700",ink:RED,align:"right"});
   x.strokeStyle="#9fb0c8";x.lineWidth=2;x.setLineDash([3,9]);x.beginPath();x.moveTo(b.l,y+14);x.lineTo(b.r,y+14);x.stroke();x.setLineDash([]);
   this.hits.push({l:0,r:W,t:y-50,b:y+22,page:n});});
 }});
 bags.forEach(p=>{list.push(bagPage(p));if(ratesOf(p).length)list.push(ratePage(p));}); // in the open book: the bag on the left, its rates on the right
 list.push({title:"Colours",link:"index.html#colours",button:"See all colours",draw(x,b,again){
  heading(x,"Colours",b);
  grid(x,SITE.colours.slice(0,12),250,3,222,222,b,(c,l,top)=>{x.fillStyle=c.hex+"3d";x.fillRect(l,top,222,208);const img=picture("colour-"+c.name.toLowerCase().replace(/ /g,"-")+".webp?v=4",again);if(img)contain(x,img,l,top+2,222,158);else{x.fillStyle=c.hex;x.fillRect(l+66,top+30,90,110);}write(x,t(c.name),l+111,top+194,214,{px:32,weight:"600",align:"center",lines:1});});
 }});
 const ready=SITE.styles.map(s=>{const d=SITE_DESIGNS[s.design];return d&&{caption:s.caption,src:d.look?"book-look-"+d.look+".webp":d.src};}).filter(s=>s?.src).slice(0,6);
 if(ready.length)list.push({title:"Ready designs",link:"product.html?id=d-cut#customizer",button:"Design your bag",draw(x,b,again){
  heading(x,"Ready designs",b);
  grid(x,ready,250,2,342,300,b,(s,l,top)=>{x.fillStyle="#1d2b5214";x.fillRect(l,top,342,284);const img=picture(s.src,again);if(img)contain(x,img,l+4,top+6,334,212);write(x,t(s.caption),l+171,top+250,326,{px:29,weight:"600",align:"center",lines:2,step:30});});
 }});
 const work=SITE.work.filter(w=>w.photo).slice(0,4);
 if(work.length)list.push({title:"Our real work",link:"index.html#work",button:"See all photos",draw(x,b,again){
  heading(x,"Our real work",b);
  grid(x,work,256,2,342,448,b,(w,l,top)=>{x.save();x.shadowColor="rgba(30,25,15,.4)";x.shadowBlur=14;x.shadowOffsetY=6;x.fillStyle="#fff";x.fillRect(l,top,342,428);x.restore();const img=picture(SITE.photo(w.photo),again);if(img)cover(x,img,l+14,top+14,314,340);write(x,t(w.caption),l+171,top+402,314,{px:32,weight:"600",align:"center",lines:1});});
 }});
 list.push({title:"How to order",link:"contact.html",button:"Request a quote",draw(x,b){
  heading(x,"How to order",b);let y=330;
  [["Tell us what you need","Bag, size, colour and quantity. Minimum 500 bags for each size and colour."],["See the design first","Printing starts after you say yes."],["Pay the advance",t("An advance to start, the rest when your bags are sent.")],["Get your bags","In about 10 days."]].forEach(([head,text],i)=>{
   x.fillStyle=RED;x.beginPath();x.arc(b.l+34,y-16,34,0,7);x.fill();write(x,String(i+1),b.l+34,y,60,{px:44,weight:"700",ink:"#fff",align:"center"});
   write(x,t(head),b.l+92,y,b.r-b.l-92,{px:46,weight:"700",lines:1});y=write(x,t(text),b.l+92,y+LINE,b.r-b.l-92,{px:38,ink:SOFT,lines:3,step:50})+62;});
 }});
 list.push({title:"Talk to us",whatsapp:true,link:"https://wa.me/"+SITE.shop.whatsapp,button:"Send a WhatsApp message",draw(x,b,again){
  heading(x,"Talk to us",b);const img=picture("icon-512.png?v=4",again);if(img){x.save();x.beginPath();x.roundRect(b.l,250,250,250,34);x.clip();x.drawImage(img,b.l,250,250,250);x.restore();}
  write(x,"Jay Shankar",b.l+285,360,b.r-b.l-285,{font:SIGN,px:66,lines:1});write(x,"Bag Printing",b.l+285,425,b.r-b.l-285,{px:44,ink:SOFT,lines:1});
  write(x,SITE.shop.phone,b.l,612,b.r-b.l,{font:SIGN,px:78,ink:RED,lines:1});
  let y=write(x,t(SITE.shop.address),b.l,712,b.r-b.l,{px:42,lines:4});write(x,t(SITE.shop.hours),b.l,y+48,b.r-b.l,{px:42,weight:"600",lines:2});
 }});
 return list;
}
function coverFace(x,again){
 x.fillStyle="#131315";x.fillRect(0,0,W,H);
 let seed=5;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
 for(let i=0;i<9000;i++){x.fillStyle=i%2?"rgba(255,255,255,.035)":"rgba(0,0,0,.35)";x.fillRect(rnd()*W,rnd()*H,3,2);}
 x.strokeStyle="#c79a4d";x.lineWidth=4;x.strokeRect(78,38,W-116,H-76);x.lineWidth=1.5;x.strokeRect(90,50,W-140,H-100);
 const mid=(78+W-38)/2,img=picture("logo-gold.webp",again);if(img)contain(x,img,130,150,W-210,600);
 write(x,t("Bag catalogue"),mid,912,W-180,{font:SIGN,px:92,ink:"#ecc983",align:"center",lines:1});
 write(x,SITE.shop.phone,mid,1016,W-180,{px:50,weight:"600",ink:"#fff",align:"center"});write(x,t(SITE.shop.short),mid,1080,W-180,{px:38,ink:"#d8d2c5",align:"center",lines:1});
}
function foil(from,to){ // the gold parts of the cover shine like hot foil
 const x=to.getContext("2d",{willReadFrequently:true});x.drawImage(from,0,0,to.width,to.height);const d=x.getImageData(0,0,to.width,to.height),p=d.data;
 for(let i=0;i<p.length;i+=4){const gold=Math.max(0,Math.min(1,(p[i]-p[i+2]-25)/60));p[i]=0;p[i+1]=170-gold*95;p[i+2]=gold*165;}
 x.putImageData(d,0,0);
}
function endPaper(x){x.fillStyle="#10295c";x.fillRect(0,0,W,H);x.strokeStyle="#ffffff26";x.lineWidth=4;x.lineJoin="round";for(let r=0;r<11;r++)for(let c=0;c<8;c++){const l=30+c*118+(r%2?59:0),y=50+r*108;x.strokeRect(l,y,46,48);x.beginPath();x.arc(l+23,y,13,Math.PI,0);x.stroke();}}
function face(pageAt,left,again,popped){
 const c=document.createElement("canvas");c.width=W;c.height=H;paint(c,pageAt,left,again,popped);return c;
}
function paint(c,at,left,again,popped){
 const x=c.getContext("2d",{willReadFrequently:true});x.setTransform(1,0,0,1,0,0);x.setLineDash([]);
 if(at==="cover")return coverFace(x,again);if(at==="end")return endPaper(x);
 const b=paper(x,left);if(typeof at==="number"&&PAGES[at]){PAGES[at].draw(x,b,again,popped);foot(x,at+1,b,left);}film(x,left);
}
let PAGES=[];

async function start(){
 await Promise.race([fontsReady,new Promise(r=>setTimeout(r,2500))]);
 await Promise.race([Promise.all([document.fonts.load('40px '+SIGN,"अa"),document.fonts.load("500 40px Hind","अa"),document.fonts.load("600 40px Hind","अa"),document.fonts.load("700 40px Hind","अa")]),new Promise(r=>setTimeout(r,2500))]).catch(()=>{});
 PAGES=pages();
 const renderer=new THREE.WebGLRenderer({antialias:true});renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));
 const scene=new THREE.Scene();addLights(THREE,scene,renderer);scene.onBeforeRender=()=>{};
 const camera=new THREE.PerspectiveCamera(28,1,.1,60),book=new THREE.Group();book.rotation.x=-.4;scene.add(book);
 const key=scene.children.find(o=>o.castShadow);key.intensity=1.68;for(const o of scene.children){if(o.isHemisphereLight)o.intensity=.8;else if(o.isDirectionalLight&&o!==key)o.intensity=.28;} // white paper must not glare
 key.position.set(-3.6,6,7);key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-4.6,right:4.6,top:4,bottom:-4,near:1,far:20});key.shadow.normalBias=.035;
 const el=renderer.domElement;el.tabIndex=0;el.setAttribute("role","img");

 const plain=color=>new THREE.MeshStandardMaterial({color,roughness:.92,envMapIntensity:.25});
 // The clear film: bands of light that lie still on a flat page and run over it when it bends. Printed letters stay readable, because
 // on white card the light adds little and on dark print it adds much, as on a real laminated page.
 const shine={value:.12};
 const laminate=(m,power,even)=>{m.onBeforeCompile=q=>{q.uniforms.shine=shine;q.uniforms.power={value:power};
  q.fragmentShader="uniform float shine;uniform float power;\n"+q.fragmentShader.replace("#include <opaque_fragment>",`{
   vec3 to=normalize(vViewPosition),back=reflect(-to,normal);float q=mod(back.x*1.1+back.y*.5+shine+.45,.76)-.45;
   float band=smoothstep(-.02,.05,q)*(1.-smoothstep(.13,.2,q))+.6*smoothstep(.235,.25,q)*(1.-smoothstep(.275,.295,q))+.35*smoothstep(-.42,-.3,q)*(1.-smoothstep(-.2,-.1,q));
   float edge=pow(1.-max(dot(normal,to),0.),3.);outgoingLight=outgoingLight*.9+vec3(.93,.97,1.)*power*${even?"1.":"(.1+.28*smoothstep(.41,.45,vMapUv.y)+.62*smoothstep(.79,.83,vMapUv.y))"}*(band*(1.+edge*2.5)+edge*.5);}
  #include <opaque_fragment>`);};m.customProgramCacheKey=()=>"film"+!!even;return m;};
 const add=(g,m,x=0,y=0,z=0,to=book)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;to.add(o);return o;};
 // the green cutting mat of a print shop
 const mat=document.createElement("canvas");mat.width=mat.height=512;{const x=mat.getContext("2d",{willReadFrequently:true});x.fillStyle="#17634a";x.fillRect(0,0,512,512);x.strokeStyle="rgba(214,240,205,.24)";x.lineWidth=1.5;for(let i=0;i<=8;i++){x.beginPath();x.moveTo(i*64,0);x.lineTo(i*64,512);x.moveTo(0,i*64);x.lineTo(512,i*64);x.stroke();}x.strokeStyle="rgba(226,246,214,.5)";x.lineWidth=3;x.strokeRect(0,0,512,512);}
 const matMap=new THREE.CanvasTexture(mat);matMap.colorSpace=THREE.SRGBColorSpace;matMap.wrapS=matMap.wrapT=THREE.RepeatWrapping;matMap.repeat.set(18,14);matMap.anisotropy=8;
 add(new THREE.PlaneGeometry(36,28),new THREE.MeshStandardMaterial({map:matMap,roughness:.95,envMapIntensity:.2}),0,0,-.12).castShadow=false;

 // ---- sheets
 let wide=false,sheets=[],turned=0,last=0,rings=null,blocks={},board=null;
 const blank={};const blankMap=left=>blank[left]||(blank[left]=texture(cut(face(null,left),left)));
 const cut=(c,left)=>{corners(c,left);return c;};
 function texture(c){const m=new THREE.CanvasTexture(c);m.colorSpace=THREE.SRGBColorSpace;m.anisotropy=8;return m;}
 const where=p=>p<0?0:wide?(p%2?1+(p+1)/2:1+p/2):p+1; // how many sheets are turned when page p can be read
 const NX=20,NY=8;
 function sheet(i){
  const s={i,a:0,front:i===0?"cover":wide?(i-1)*2:i-1,back:i===0?"end":wide?(i-1)*2+1:null,tween:null,maps:{}};
  if(i===0){
   s.pivot=new THREE.Group();book.add(s.pivot);const edge=plain("#1b1b1d");s.fm=laminate(new THREE.MeshStandardMaterial({roughness:1,metalness:1,envMapIntensity:1.5}),.1,true);s.bm=plain("#fff");
   add(new THREE.BoxGeometry(PW+.06,PH+.12,.05),[edge,edge,edge,edge,s.fm,s.bm],GAP+(PW+.06)/2,0,0,s.pivot);s.parts=[s.pivot];
  }else{
   const g=new THREE.PlaneGeometry(1,1,NX,NY),g2=new THREE.BufferGeometry();g2.setIndex(g.index);g2.setAttribute("position",g.attributes.position);g2.setAttribute("normal",g.attributes.normal);
   const uv=g.attributes.uv.clone();for(let k=0;k<uv.count;k++)uv.setX(k,1-uv.getX(k));g2.setAttribute("uv",uv);
   s.fm=laminate(plain("#fff"),.3);s.bm=laminate(plain("#fff"),.3);s.fm.alphaTest=s.bm.alphaTest=.5;s.bm.side=THREE.BackSide;s.fm.shadowSide=THREE.DoubleSide;
   const A=add(g,s.fm),B=add(g2,s.bm);B.castShadow=false;A.frustumCulled=B.frustumCulled=false;s.g=g;s.parts=[A,B];
  }
  // coloured tabs on the edge of the bag pages, as in a real index book
  const mark=[s.front,s.back].find(n=>typeof n==="number"&&PAGES[n]?.shape);
  if(mark!==undefined){const n=PAGES.slice(0,mark).filter(p=>p.shape).length,g=new THREE.PlaneGeometry(.27,.52);s.tab=new THREE.Group();s.tab.page=mark;s.row=(.42+n*.6)/PH;
   for(const turnBack of [0,Math.PI]){const m=new THREE.MeshStandardMaterial({map:texture(tabFace(PAGES[mark],turnBack?36:72)),roughness:.5,envMapIntensity:.5,alphaTest:.5}),o=add(g,m,0,0,0,s.tab);o.rotation.y=turnBack;o.castShadow=!turnBack;}book.add(s.tab);}
  return s;
 }
 function tabFace(p,middle){
  const c=document.createElement("canvas");c.width=108;c.height=208;const x=c.getContext("2d",{willReadFrequently:true}),hex=hexOf(FIRST[p.shape]);x.fillStyle=hex;x.beginPath();x.roundRect(0,0,108,208,[22,22,22,22]);x.fill();
  x.translate(middle,104);x.rotate(Math.PI/2);write(x,t(p.title).replace(/ (bags?|बॅग|बैग)$/i,""),0,0,186,{px:38,weight:"700",ink:FIRST[p.shape]==="Yellow"?"#2a1c00":"#fff",align:"center",lines:1});return c;
 }
 const high=(s)=>{const n=sheets.length;return [(n-s.i)*THICK,(s.i+1)*THICK];};
 function pose(s){
  const [right,left]=high(s),k=s.a/Math.PI,z=right+(left-right)*k;
  if(s.pivot){s.pivot.rotation.y=-s.a;s.pivot.position.z=right+.03+(-.03-right)*k;return;}
  const p=s.g.attributes.position,lift=Math.sin(s.a),step=PW/NX;
  for(let r=0;r<=NY;r++){
   const a=Math.max(0,Math.min(Math.PI,s.a+lift*.24*(r/NY-.5))); // the lower corner goes first, as under a finger
   let x=Math.cos(a)*GAP,d=Math.sin(a)*GAP;
   for(let c=0;c<=NX;c++){p.setXYZ(r*(NX+1)+c,x,PH/2-r/NY*PH,z+Math.max(0,d));const f=a+Math.sin(a)*1.15*((c+.5)/NX-.5);x+=Math.cos(f)*step;d+=Math.sin(f)*step;}
  }
  if(s.tab){const a=Math.max(0,Math.min(Math.PI,s.a+lift*.24*(s.row-.5)));let x=Math.cos(a)*GAP,d=Math.sin(a)*GAP,f=a;
   for(let c=0;c<=NX;c++){f=a+Math.sin(a)*1.15*((Math.min(c,NX-1)+.5)/NX-.5);if(c<NX){x+=Math.cos(f)*step;d+=Math.sin(f)*step;}}
   s.tab.position.set(x+Math.cos(f)*.045,PH/2-s.row*PH,z+Math.max(0,d)+Math.sin(f)*.045+(s.a>Math.PI/2?-.004:-.004));s.tab.rotation.y=-f;}
  p.needsUpdate=true;s.g.computeVertexNormals();s.g.attributes.normal.needsUpdate=true;
 }
 function dress(s,side){ // gives a sheet its drawn page
  if(s.maps[side])return;const at=s[side],left=side==="back",m=side==="front"?s.fm:s.bm;
  if(at===null||(typeof at==="number"&&at>=PAGES.length)){m.map=blankMap(left);m.needsUpdate=true;s.maps[side]={blank:true};return;}
  if(at==="cover"){const f=document.createElement("canvas");f.width=W/2;f.height=H/2;s.foil=f;s.fm.roughnessMap=s.fm.metalnessMap=new THREE.CanvasTexture(f);}
  const c=document.createElement("canvas");c.width=W;c.height=H;const map=texture(c),rec=s.maps[side]={c,map,popped:false};
  rec.paint=()=>{paint(c,at,left,rec.paint,rec.popped);if(at==="cover"){foil(c,s.foil);s.fm.metalnessMap.needsUpdate=true;}else if(at!=="end")corners(c,left);map.needsUpdate=true;dirty=true;};
  rec.paint();m.map=map;m.needsUpdate=true;
 }
 function undress(s,side){const r=s.maps[side];if(!r)return;delete s.maps[side];if(r.map){r.map.dispose();r.c.width=1;}const m=side==="front"?s.fm:s.bm;m.map=s.i?blankMap(side==="back"):null;m.needsUpdate=true;}
 // only the pages near the open one keep a picture, so the phone does not run out of memory
 function stock(){
  sheets.forEach(s=>{const busy=s.tween||s.held,f=Math.abs(s.i-turned)<=1||busy,b=(wide||s.i===0)&&(s.i===turned-1||s.i===turned||s.i===turned-2||busy);
   if(f)dress(s,"front");else undress(s,"front");if(b||(!wide&&s.i))dress(s,"back");else undress(s,"back");
   const rest=s.a===0||s.a===Math.PI,show=!rest||s.i===turned||s.i===turned-1||s.i===turned+1||s.i===turned-2||s.i===0;s.parts.forEach(o=>{o.visible=show;});});
  const n=sheets.length,still=sheets.filter(s=>s.i>turned+1).length,gone=Math.max(0,turned-3);
  blocks.right.visible=still>0;blocks.right.scale.z=Math.max(.001,still*THICK);blocks.right.position.z=still*THICK/2;
  blocks.left.visible=gone>0;blocks.left.scale.z=Math.max(.001,gone*THICK);blocks.left.position.z=THICK*1.6+gone*THICK/2;
 }
 function build(at=sheets.length?reading():-1){
  sheets.forEach(s=>{undress(s,"front");undress(s,"back");s.parts.forEach(o=>o.removeFromParent());if(s.tab){s.tab.removeFromParent();s.tab.children.forEach(o=>o.material.map.dispose());}});dropBags();
  const n=1+(wide?Math.ceil(PAGES.length/2):PAGES.length);sheets=Array.from({length:n},(_,i)=>null);for(let i=0;i<n;i++)sheets[i]=sheet(i);
  last=wide?(PAGES.length%2?n-1:n):n-1;
  if(!blocks.right){const m=plain("#e6edf1"),pile=side=>{const o=ROUND/H*PH,w=PW/2,h=PH/2,q=new THREE.Shape();q.moveTo(-side*w,-h);q.lineTo(side*(w-o),-h);q.quadraticCurveTo(side*w,-h,side*w,o-h);q.lineTo(side*w,h-o);q.quadraticCurveTo(side*w,h,side*(w-o),h);q.lineTo(-side*w,h);const g=new THREE.ExtrudeGeometry(q,{depth:1,bevelEnabled:false,curveSegments:6});g.translate(0,0,-.5);return g;};blocks.right=add(pile(1),m,GAP+PW/2);blocks.left=add(pile(-1),m,-GAP-PW/2);board=add(new THREE.BoxGeometry(PW+.06,PH+.12,.05),plain("#1b1b1d"),GAP+(PW+.06)/2,0,-.05);
   // a satin ribbon to mark the page
   const rg=new THREE.PlaneGeometry(.17,.62,2,10),rp=rg.attributes.position;for(let i=0;i<rp.count;i++){const v=.31-rp.getY(i);rp.setZ(i,.1-.13*Math.min(1,v/.42)+.02*Math.sin(v*9));if(v>.61&&Math.abs(rp.getX(i))<.01)rp.setY(i,-.22);rp.setX(i,rp.getX(i)+.05*v*v);}rg.computeVertexNormals();
   const ribbon=add(rg,new THREE.MeshStandardMaterial({color:"#7d0a14",roughness:.42,envMapIntensity:.6,side:THREE.DoubleSide}),GAP+PW*.7,-PH/2-.2);ribbon.castShadow=true;
   const wire=new THREE.TorusGeometry(.17,.017,10,28),steel=new THREE.MeshStandardMaterial({color:"#dfe4e8",metalness:.85,roughness:.28,envMapIntensity:1.5});rings=new THREE.InstancedMesh(wire,steel,RINGS*2);rings.castShadow=true;const q=new THREE.Matrix4().makeRotationX(Math.PI/2);for(let i=0;i<RINGS*2;i++){const d=i%2?.03:-.03;q.setPosition(0,PH/2-(Math.floor(i/2)+.5)*PH/RINGS+d,0);rings.setMatrixAt(i,q);}book.add(rings);}
  rings.position.z=n*THICK*.5+.02;
  turned=where(at);sheets.forEach(s=>{s.a=s.i<turned?Math.PI:0;pose(s);});stock();settle();
 }
 const reading=()=>turned===0?-1:wide?Math.min(PAGES.length-1,(turned-1)*2):turned-1;

 // ---- the 3D bags that rise from the open pages
 const bags=[];
 function dropBags(){while(bags.length){const b=bags.pop();disposeBag(b.group);b.group.removeFromParent();if(b.rec.map&&b.rec.popped){b.rec.popped=false;if(b.rec.c.width>1)b.rec.paint();}}}
 function raise(at,rec,left,z){
  const p=PAGES[at];if(!p?.shape||!rec?.map)return;
  const group=new THREE.Group(),bag=makeBag(THREE,p.shape,hexOf(p.colour),{shop:true,res:768}),tall=bag.userData.top-bag.userData.floor,k=1.24/tall;
  bag.position.y-=(bag.userData.top+bag.userData.floor)/2;group.add(bag);group.position.set((left?-1:1)*(GAP+PW*(left?(W-(44+W-140)/2)/W:(140+W-44)/2/W)),PH/2-(PANEL.y+PANEL.h*.5)/H*PH-.12,z+.42);
  group.scale.setScalar(.001);book.add(group);bags.push({group,rec,k,z,born:performance.now()});
  rec.popped=true;rec.paint();
 }
 function settle(){
  dropBags();const now=sheets[turned],before=sheets[turned-1];
  if(now&&typeof now.front==="number")raise(now.front,now.maps.front,false,high(now)[0]);
  if(wide&&before&&typeof before.back==="number")raise(before.back,before.maps.back,true,high(before)[1]);
  awake=performance.now();lit=awake;label();dirty=true;
 }

 // ---- turning
 let dirty=true,awake=0,lit=0,aim=null,centre=null;
 function turn(s,to,wait=0,time=900){s.tween={from:s.a,to,start:performance.now()+wait,time:calm?1:time*(.35+.65*Math.abs(to-s.a)/Math.PI)};}
 function go(n){
  n=Math.max(0,Math.min(last,n));if(n===turned&&!sheets.some(s=>s.held))return;
  dropBags();const from=turned;turned=n;let i=0;PAGES.forEach(p=>{if(p.shape&&p.colour!==p.first)p.colour=p.first;});
  const order=n>from?sheets.slice(from,n):sheets.slice(n,from).reverse();order.forEach(s=>turn(s,n>from?Math.PI:0,i++*90,order.length>2?620:900));
  stock();label();dirty=true;
 }
 function label(){
  const r=turned===0?-1:wide&&turned>0?Math.min(PAGES.length-1,(turned-1)*2):turned-1,p=PAGES[r],two=wide&&turned>1?PAGES[(turned-1)*2-1]:null,name=two&&(!p||two.shape&&!p.shape)?two:p||two;
  const first=!p&&!two;$("book-title").textContent=first?"Bag catalogue":name.title;$("book-count").textContent=first?"":(two&&p&&r!==PAGES.indexOf(two)?PAGES.indexOf(two)+1+"–":"")+((p?r:PAGES.indexOf(two))+1)+" / "+PAGES.length;
  const a=$("book-link");a.textContent=first?"Open the book":name.button;a.href=first?"#book":name.link;if(name?.whatsapp){a.target="_blank";a.rel="noopener";}else a.removeAttribute("target");
  $("book-prev").disabled=turned===0;$("book-next").disabled=turned===last;$("book-jump").value=String(first?-1:PAGES.indexOf(name)-(name.sub?1:0));
  el.setAttribute("aria-label",first?t("Bag catalogue"):[two,p].filter(Boolean).map(q=>t(q.title)).join(", "));
 }
 function jumps(){$("book-jump").replaceChildren(...[["-1","Cover"],...PAGES.map((p,i)=>[String(i),p.title]).filter((_,i)=>!PAGES[i].sub)].map(([value,text])=>Object.assign(document.createElement("option"),{value,textContent:text})));}

 // ---- camera: the open page (phone) or the open book (wide) fills the picture
 function frame(){
  const closed=turned===0,half=wide?(closed?2.3:3.5):1.84,tall=wide?2.36:2.3,tan=Math.tan(camera.fov*Math.PI/360);
  return {x:wide?(closed?GAP+PW/2:0):GAP+PW/2,d:Math.max(tall/tan,half/(tan*camera.aspect))+.35};
 }
 function tick(now){
  requestAnimationFrame(tick);if(!seen||document.hidden||now-before<14)return;const gap=now-before,dt=Math.min(60,gap);before=now;
  // a slow phone gets a lighter picture, so that the pages keep turning smoothly
  if(now>5000&&gap<900)heavy=gap>48?heavy+1:Math.max(0,heavy-1);if(heavy>8&&sharp>1.5){heavy=0;sharp=Math.max(1.5,sharp-.5);renderer.setPixelRatio(sharp);dirty=true;}
  
  let moving=false,ended=false;
  for(const s of sheets){const w=s.tween;if(!w)continue;if(now<w.start){moving=true;continue;}const k=Math.min(1,(now-w.start)/w.time),e=k<.5?2*k*k:1-(-2*k+2)**2/2;s.a=w.from+(w.to-w.from)*e;if(k===1){s.a=w.to;s.tween=null;ended=true;}else moving=true;pose(s);dirty=true;}
  if(ended){stock();if(!moving&&!sheets.some(s=>s.held))settle();}
  const f=frame();if(!centre)centre=f;if(Math.abs(f.x-centre.x)+Math.abs(f.d-centre.d)>.002){const k=calm?1:Math.min(1,dt*.006);centre={x:centre.x+(f.x-centre.x)*k,d:centre.d+(f.d-centre.d)*k};dirty=true;}
  // the bag rises from the paper, then sways for a while and rests to save the battery
  for(const b of bags){const age=now-b.born;if(age<900||now-awake<14000&&!calm||!b.done){const k=calm?1:Math.min(1,Math.max(0,age/800)),pop=1+2.2*(k-1)**3+1.2*(k-1)**2;b.group.scale.setScalar(Math.max(.001,b.k*pop));b.group.rotation.set(.1,-.38+Math.sin(Math.max(0,age-800)*.0011)*.42,0);b.done=k===1;if(age<900||now-slow>30)dirty=true;}}
  // after a page is turned the light runs over the film once and comes to rest at the edge
  if(!calm){const k=Math.min(1,(now-lit)/1700),e=1-(1-k)**3,goal=(wide?-.62:-1.04)+.74*e;if(shine.value!==goal){shine.value=goal;dirty=true;}}
  if(!dirty)return;dirty=false;slow=now;
  camera.position.set(centre.x,0,centre.d);camera.lookAt(centre.x,-.04,0);renderer.shadowMap.needsUpdate=true;renderer.render(scene,camera);
 }
 let before=0,slow=0,seen=true,heavy=0,sharp=Math.min(devicePixelRatio||1,2);
 new IntersectionObserver(l=>{seen=l.at(-1).isIntersecting;dirty=true;}).observe(stage);
 function resize(){
  const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
  const now=w/h>1.15;if(now!==wide||!sheets.length){const at=sheets.length?reading():-1;wide=now;build(at);centre=null;}dirty=true;
 }

 // ---- fingers, mouse and keys
 let grip=null,mine=false;const ray=new THREE.Raycaster();
 el.addEventListener("pointerdown",e=>{mine=true;awake=performance.now();grip={x:e.clientX,y:e.clientY,at:e.timeStamp,s:null};});
 el.addEventListener("pointermove",e=>{
  if(!grip)return;const dx=(e.clientX-grip.x)/(window.phoneFit||1);
  if(!grip.s){
   if(Math.abs(dx)<9||sheets.some(s=>s.tween))return;const s=dx<0?sheets[turned]:sheets[turned-1];if(!s||(dx<0&&turned>=last)){return;}
   grip.s=s;grip.from=s.a;s.held=true;el.setPointerCapture(e.pointerId);dropBags();
   if(dx<0)stockAround(turned+1);else stockAround(turned-1);
  }
  const s=grip.s,room=stage.clientWidth*(wide?.8:.95);s.a=Math.max(.02,Math.min(Math.PI-.02,grip.from-dx/room*Math.PI));pose(s);dirty=true;
 });
 function stockAround(n){const keep=turned;turned=n;stock();turned=keep;sheets.forEach(s=>{if(s.i===keep||s.i===keep-1)s.parts.forEach(o=>{o.visible=true;});});}
 const release=e=>{
  if(!grip)return;const g=grip;grip=null;
  if(g.s){const s=g.s,dx=(e.clientX-g.x)/(window.phoneFit||1),quick=e.timeStamp-g.at<350&&Math.abs(dx)>30,forward=g.from===0,done=quick||(forward?s.a>Math.PI*.3:s.a<Math.PI*.7);
   s.held=false;if(done)turned+=forward?1:-1;turn(s,(forward===done)?Math.PI:0,0,700);stock();label();dirty=true;return;}
  if(e.type!=="pointerup"||Math.abs(e.clientX-g.x)>9||Math.abs(e.clientY-g.y)>9)return;
  // a tap: a line of the contents page opens that page, otherwise right goes on and left goes back
  const r=el.getBoundingClientRect(),px=(e.clientX-r.left)/r.width,py=(e.clientY-r.top)/r.height;ray.setFromCamera(new THREE.Vector2(px*2-1,1-py*2),camera);
  // the tabs are narrow, so a tap just beside one also counts
  let tab;const tabs=sheets.filter(s=>s.tab).map(s=>s.tab),near=14/r.width;for(const d of [0,-near,near]){ray.setFromCamera(new THREE.Vector2((px+d)*2-1,1-py*2),camera);tab=tab||ray.intersectObjects(tabs)[0];}ray.setFromCamera(new THREE.Vector2(px*2-1,1-py*2),camera);
  if(tab){go(where(tab.object.parent.page));return;}
  for(const [s,part,side] of [[sheets[turned],0,"front"],[wide&&sheets[turned-1],1,"back"]]){
   const hit=s?.g&&ray.intersectObject(s.parts[part])[0];if(!hit)continue;
   const p=PAGES[s[side]],x=hit.uv.x*W,y=(1-hit.uv.y)*H,spot=p?.hits?.find(h=>x>=h.l&&x<h.r&&y>=h.t&&y<h.b);if(!spot)continue;
   if(spot.colour){p.colour=spot.colour;settle();}else go(where(spot.page));return;
  }
  go(turned+(px>(wide?.5:.3)?1:-1));
 };
 el.addEventListener("pointerup",release);el.addEventListener("pointercancel",release);
 el.addEventListener("keydown",e=>{const d={ArrowRight:1,ArrowLeft:-1}[e.key];if(d){e.preventDefault();mine=true;go(turned+d);}});
 $("book-prev").addEventListener("click",()=>{mine=true;go(turned-1);});$("book-next").addEventListener("click",()=>{mine=true;go(turned+1);});
 $("book-jump").addEventListener("change",e=>{mine=true;go(where(Number(e.target.value)));});
 $("book-link").addEventListener("click",e=>{if(turned===0){e.preventDefault();mine=true;go(1);}});

 stage.replaceChildren(el);stage.classList.add("ready");jumps();resize();new ResizeObserver(resize).observe(stage);
 const redraw=()=>{PAGES=pages();for(const k in blank){blank[k].dispose();delete blank[k];}build();jumps();label();};
 let first=true;SITE.onChange(()=>{if(first){first=false;return;}redraw();});
 document.querySelector("select.lang")?.addEventListener("change",()=>setTimeout(redraw,50));
 renderer.domElement.addEventListener("bags:back",()=>{dirty=true;});
 requestAnimationFrame(tick);
 window.notebook={go,get state(){return {turned,last,wide,pages:PAGES.length,moving:sheets.some(s=>s.tween),bags:bags.length};},where};
 // the cover opens once by itself to show that the pages can be turned
 if(!calm)setTimeout(()=>{if(!mine&&turned===0)go(1);},1800);
}
// without 3D the same pages are shown as pictures, one beside the other
function flat(){stage.classList.add("flat");stage.replaceChildren(...["cover",...PAGES.keys()].map(at=>{const c=face(at,false,()=>paint(c,at,false));c.setAttribute("role","img");c.setAttribute("aria-label",at==="cover"?t("Bag catalogue"):t(PAGES[at].title));return c;}));document.querySelector(".book-bar").hidden=true;}
start().catch(err=>{console.warn("3D book unavailable",err);try{PAGES=pages();flat();}catch(e){console.warn(e);}});

// ---- the whole book on paper or as a PDF
$("printCatalogue").addEventListener("click",async e=>{
 const button=e.currentTarget;button.disabled=true;const box=$("book-print");
 try{
  const list=["cover",...PAGES.keys()],canvases=list.map(at=>face(at,false));await allLoaded();canvases.forEach((c,i)=>paint(c,list[i],false));
  box.replaceChildren(...canvases.map(c=>Object.assign(new Image(),{src:c.toDataURL("image/jpeg",.88),alt:""})));
  await Promise.all([...box.children].map(i=>i.decode().catch(()=>{})));
 }finally{button.disabled=false;}
 window.print();
});
