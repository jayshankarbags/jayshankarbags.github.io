// Auto design: turns a shop name and/or logo into ready bag designs. Everything runs on the visitor's own device.
import {faceCanvas,contrast,fontsReady} from "./bag-models.js?v=16";
await fontsReady;

const $=id=>document.getElementById(id);
const CLOTH={Red:"#a61b1b",Maroon:"#6d1a24",Orange:"#c2410c",Yellow:"#f2c417",Green:"#14603a",Blue:"#1c3f94",Purple:"#5b2a78",Pink:"#b0205f",Black:"#1b1d22",White:"#ffffff","Milky White":"#f4f0e5",Brown:"#8b5a2b"};
const FONTS={Arial:'"Mukta","Noto Sans Devanagari",sans-serif',Georgia:'"Playfair Display","Tiro Devanagari Marathi",serif',Verdana:'"Outfit","Mukta",sans-serif',Impact:'"Anton","Yatra One",sans-serif',Sign:'"Yatra One","Tiro Devanagari Marathi",serif'};
const LAYOUTS={classic:"Ribbon",border:"Frame",band:"Bottom band",badge:"Round badge",pattern:"Name pattern",flowers:"Flowers"};
// bag colour, print colour, second colour
const PALETTES=[["White","#8a1216","#d9620b"],["Maroon","#fff6e4","#f0c05a"],["Black","#e9e6df","#d9ad4f"],["Milky White","#14603a","#c2410c"],["Yellow","#1b1a1c","#a61b1b"],["Blue","#ffffff","#ffd257"],["Green","#fffaf0","#ffd257"],["White","#1c3f94","#c2410c"],["Purple","#ffffff","#f7b9d4"],["Milky White","#6d1a24","#b98d3f"],["Orange","#ffffff","#ffe08a"],["White","#1b1d22","#b98d3f"]];
const ORDER=["classic","band","border","badge","pattern","flowers"],TYPE=["Georgia","Impact","Arial","Verdana"],MARATHI=["Sign","Impact","Arial","Sign"];
const id=new URLSearchParams(location.search).get("id")||"d-cut",shape=window.bagShape||"d-cut",style=shape==="loop-handle"?"loop":shape;
const state={layout:"classic",ink:"#8a1216",accent:"#d9620b",logo:null,main:null,seed:0};
const value=i=>$(i).value.trim();
const shade=n=>SITE.hex(n)||CLOTH[n]||"#ffffff",offered=n=>SITE.colours.some(c=>c.name===n);
const cloth=()=>shade($("colour-name").dataset.colour);

const pick=(cloth,...inks)=>inks.find(c=>c&&contrast(c,cloth)>=4)||(contrast("#1b1a1c",cloth)>=contrast("#fffaf0",cloth)?"#1b1a1c":"#fffaf0");
function design(v){
 const chosen=$("print-ink").value,c=v.cloth,ink=pick(c,chosen==="auto"||v.auto?null:chosen,v.ink);
 return {layout:v.layout,name:value("brand-text"),line:value("brand-line"),phone:value("brand-phone"),address:value("brand-address"),logo:state.logo,
  ink,accent:v.accent&&contrast(v.accent,c)>=1.8?v.accent:ink,font:FONTS[v.font]||FONTS.Sign,scale:(Number($("logo-size").value)||100)/100};
}
const current=()=>({layout:state.layout,cloth:cloth(),ink:state.ink,accent:state.accent,font:$("print-font").value});
const filled=()=>!!(value("brand-text")||value("brand-line")||value("brand-phone")||value("brand-address")||state.logo);
// used by the 3D preview, the artwork download and the order
window.bagDesign=()=>filled()?design(current()):null;
window.bagDesignNote=()=>{
 if(!filled())return "";
 const d=design(current());
 return ["Design: "+LAYOUTS[d.layout],d.line&&"Line: "+d.line,d.phone&&"Phone: "+d.phone,d.address&&"Address: "+d.address,"Print colours: "+[...new Set([d.ink,d.accent])].join(", ")].filter(Boolean).join(" | ");
};
window.bagThumb=()=>filled()?faceCanvas(style,cloth(),{design:design(current()),res:256}).toDataURL("image/webp",.8):undefined;
window.bagLogo=()=>state.logo;
window.bagArtwork=(res=1536)=>filled()?faceCanvas(style,cloth(),{design:design(current()),res,plain:true}):null;

function variants(){
 const own=$("colour-name").dataset.colour,out=[],shift=state.seed;
 let palettes=PALETTES.slice();
 if(state.main){ // colours taken from the logo
  const near=Object.keys(CLOTH).filter(n=>!["White","Milky White"].includes(n)).sort((a,b)=>gap(CLOTH[a],state.main)-gap(CLOTH[b],state.main))[0];
  palettes.unshift(["White",state.main,state.main],[near,"#fffaf0","#ffd257"],["Milky White",state.main,"#b98d3f"]);
 }
 palettes=palettes.filter(p=>offered(p[0])); // only colours the shop offers today
 if(!palettes.length)palettes=[[own,"#fffaf0","#ffd257"]];
 for(let i=0;i<6;i++){
  let p=palettes[(i+shift*5)%palettes.length];
  if(i===0){const same=palettes.filter(q=>q[0]===own);p=same.length?same[shift%same.length]:[own,"#fffaf0","#ffd257"];}
  out.push({name:p[0],cloth:shade(p[0]),ink:p[1],accent:p[2],layout:ORDER[(i+shift)%6],font:(/[\u0900-\u097F]/.test(value("brand-text"))?MARATHI:TYPE)[(i+shift)%4],auto:true});
 }
 return out;
}
function apply(v,button){
 state.layout=v.layout;state.ink=v.ink;state.accent=v.accent;
 $("print-ink").value="auto";$("print-font").value=v.font;
 document.querySelectorAll("#auto-designs button").forEach(b=>b.setAttribute("aria-pressed",b===button));
 $("preview-front").click();
 document.querySelector('#swatches [data-colour="'+v.name+'"]').click(); // also redraws the bag
}
async function show(useFirst){
 const box=$("auto-designs"),on=filled();
 $("auto-more").hidden=!on;$("auto-hint").hidden=on;
 if(!on){box.replaceChildren();window.updateBag3D?.();return;}
 const words=value("brand-text")+value("brand-line")+value("brand-address")+"0123";
 await Promise.race([Promise.all(Object.values(FONTS).map(f=>document.fonts.load("700 40px "+f,words))).catch(()=>{}),new Promise(r=>setTimeout(r,1500))]);
 const list=variants();
 box.replaceChildren(...list.map((v,i)=>{
  const b=document.createElement("button"),c=faceCanvas(style,v.cloth,{design:design(v),res:256});
  b.type="button";b.setAttribute("aria-pressed","false");b.setAttribute("aria-label","Design "+(i+1)+": "+LAYOUTS[v.layout]+", "+v.name+" bag");
  b.append(c);b.addEventListener("click",()=>apply(v,b));return b;
 }));
 if(useFirst)apply(list[0],box.firstChild);else window.updateBag3D?.();
}
let timer,used=false;
const later=()=>{clearTimeout(timer);timer=setTimeout(()=>{const first=!used&&filled();used=used||first;show(first);},300);};
for(const i of ["brand-text","brand-line","brand-phone","brand-address"])$(i).addEventListener("input",later);
$("auto-more").addEventListener("click",()=>{state.seed++;show(true);});
window.addEventListener("bagstudio:remove-logo",()=>{state.logo=state.main=null;later();});
$("reset-design").addEventListener("click",()=>{for(const i of ["brand-line","brand-phone","brand-address"])$(i).value="";state.layout="classic";state.seed=0;used=false;later();});

// ---- logo: remove a plain background, trim the edges and find the main colour
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const hex=a=>"#"+a.map(v=>Math.round(v).toString(16).padStart(2,"0")).join("");
const gap=(a,b)=>{const p=rgb(a),q=rgb(b);return Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]);};
function clean(img){
 const k=Math.min(1,480/Math.max(img.width,img.height)),c=document.createElement("canvas"),w=c.width=Math.max(1,Math.round(img.width*k)),h=c.height=Math.max(1,Math.round(img.height*k));
 const x=c.getContext("2d",{willReadFrequently:true});x.drawImage(img,0,0,w,h);
 const data=x.getImageData(0,0,w,h),d=data.data,at=(px,py)=>(py*w+px)*4;
 const corners=[at(0,0),at(w-1,0),at(0,h-1),at(w-1,h-1)],off=(i,c)=>Math.hypot(d[i]-c[0],d[i+1]-c[1],d[i+2]-c[2]);
 const base=[0,1,2].map(n=>corners.reduce((s,i)=>s+d[i+n],0)/4);let back=null;
 if(corners.every(i=>d[i+3]>240&&off(i,base)<36)){ // plain background: clear it inwards from the edges
  back=hex(base);
  const seen=new Uint8Array(w*h),stack=[];
  for(let i=0;i<w;i++)stack.push(i,(h-1)*w+i);for(let i=0;i<h;i++)stack.push(i*w,i*w+w-1);
  while(stack.length){const p=stack.pop();if(seen[p])continue;seen[p]=1;const e=off(p*4,base);if(e>64)continue;d[p*4+3]=e<36?0:Math.round((e-36)/28*255);if(e>=36)continue;
   const px=p%w;if(px)stack.push(p-1);if(px<w-1)stack.push(p+1);if(p>=w)stack.push(p-w);if(p<w*(h-1))stack.push(p+w);}
 }
 let l=w,t=h,r=-1,b=-1;const bins=new Map();
 for(let py=0;py<h;py++)for(let px=0;px<w;px++){const i=at(px,py);if(d[i+3]<60)continue;
  if(px<l)l=px;if(px>r)r=px;if(py<t)t=py;if(py>b)b=py;
  const hi=Math.max(d[i],d[i+1],d[i+2]),lo=Math.min(d[i],d[i+1],d[i+2]);if(hi-lo<45||hi<50)continue; // skip greys
  const key=(d[i]>>5)+","+(d[i+1]>>5)+","+(d[i+2]>>5),q=bins.get(key)||[0,0,0,0];q[0]+=d[i];q[1]+=d[i+1];q[2]+=d[i+2];q[3]++;bins.set(key,q);}
 if(r<l)return null;
 x.putImageData(data,0,0);
 const out=document.createElement("canvas");out.width=r-l+1;out.height=b-t+1;out.getContext("2d").drawImage(c,l,t,out.width,out.height,0,0,out.width,out.height);
 out.back=back;
 const best=[...bins.values()].sort((a,b)=>b[3]-a[3])[0];
 let main=best?hex(best.slice(0,3).map(v=>v/best[3])):"#1b1a1c";
 for(let i=0;i<8&&contrast(main,"#ffffff")<4.5;i++)main=hex(rgb(main).map(v=>v*.86)); // dark enough to print on white
 out.main=main;return out;
}
$("brand-logo").addEventListener("change",e=>{
 const file=e.target.files&&e.target.files[0];
 if(!file||!["image/png","image/jpeg","image/webp"].includes(file.type)||file.size>3*1024*1024)return; // product-detail.js explains why
 const img=new Image(),src=URL.createObjectURL(file);
 img.onload=()=>{URL.revokeObjectURL(src);const logo=clean(img);if(!logo){$("logo-status").textContent="Could not read this logo. Please try another file.";return;}
  state.logo=logo;state.main=logo.main;used=true;show(true);};
 img.onerror=()=>URL.revokeObjectURL(src);
 img.src=src;
});

// ---- send the picture itself, where the phone allows it
$("send-design").addEventListener("click",()=>{
 const c=window.bagArtwork(1024),status=$("artwork-status");
 if(!c){status.textContent="Type your shop name or add a logo first.";return;}
 c.toBlob(async blob=>{
  const file=new File([blob],"jay-shankar-bag-design.png",{type:"image/png"});
  if(navigator.canShare?.({files:[file]})){
   try{await navigator.share({files:[file],text:"My bag design. "+window.bagDesignNote()});}catch(err){}
   return;
  }
  const a=document.createElement("a");a.download=file.name;a.href=URL.createObjectURL(blob);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500);
  status.textContent="Design downloaded. Please attach it in WhatsApp.";
 },"image/png");
});

// ---- keep a design on this device; it is listed on the "You" page
const FIELDS=["brand-text","brand-line","brand-phone","brand-address","back-brand-text"];
$("save-design").addEventListener("click",()=>{
 const status=$("artwork-status");
 if(!filled()){status.textContent="Type your shop name or add a logo first.";return;}
 let saved=[];try{saved=JSON.parse(localStorage.getItem("jsbp-designs"))||[];}catch(e){}
 const l=state.logo;
 saved.unshift({key:Date.now().toString(36),id,colour:$("colour-name").dataset.colour,fields:Object.fromEntries(FIELDS.map(i=>[i,value(i)])),layout:state.layout,ink:state.ink,accent:state.accent,
  inkChoice:$("print-ink").value,font:$("print-font").value,size:$("logo-size").value,logo:l&&{src:l.toDataURL("image/png"),back:l.back,main:l.main},
  thumb:window.bagThumb()});
 try{localStorage.setItem("jsbp-designs",JSON.stringify(saved.slice(0,8)));status.innerHTML='<span>Design saved.</span> <a href="account.html#designs">Your designs</a>';}
 catch(e){status.textContent="Could not save on this device.";}
});
async function reopen(key){
 let d;try{d=JSON.parse(localStorage.getItem("jsbp-designs")).find(x=>x.key===key);}catch(e){}
 if(!d)return false;
 for(const i of FIELDS)$(i).value=d.fields[i]||"";
 $("print-ink").value=d.inkChoice;$("print-font").value=d.font;$("logo-size").value=d.size;
 Object.assign(state,{layout:d.layout,ink:d.ink,accent:d.accent});used=true;
 if(d.logo){const img=new Image();img.src=d.logo.src;await img.decode();const c=document.createElement("canvas");c.width=img.width;c.height=img.height;c.getContext("2d").drawImage(img,0,0);c.back=d.logo.back;c.main=d.logo.main;state.logo=c;state.main=c.main;$("remove-logo").disabled=false;}
 return true;
}
reopen(new URLSearchParams(location.search).get("design")).catch(()=>false).then(()=>{if(filled())later();});
