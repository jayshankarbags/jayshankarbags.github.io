// Shared 3D models for all bag styles (used by the gallery and the studio).
export const BAG_TYPES=[
 {id:"d-cut",name:"D-Cut",colour:"#b91c1c"},
 {id:"loop",name:"Loop Handle",colour:"#1d4ed8"},
 {id:"box",name:"Box",colour:"#c6a45b"},
 {id:"side-gusset",name:"Side Gusset",colour:"#8b5a2b"},
 {id:"drawstring",name:"Drawstring",colour:"#7c3aed"}
];
// w/h = size, b/t = depth at bottom and top
const SHAPES={"d-cut-w":{w:2.3,h:2.9,b:.8,t:.1},"d-cut":{w:2.3,h:2.9,b:.12,t:.05},"u-cut":{w:2.3,h:2.9,b:.45,t:.06},"loop":{w:2.4,h:2.5,b:.5,t:.3},
 "box":{w:2.2,h:2.4,b:.95,t:.95},"side-gusset":{w:2,h:2.9,b:.8,t:.45},"drawstring":{w:2.2,h:2.7,b:.3,t:.12}};

// how far the filled bag swells out, how much its sides are drawn in, and how far the soft top corners hang down
const SOFT={"d-cut-w":[.15,.03,.05],"d-cut":[.27,.045,.07],"u-cut":[.2,.035,.05],"loop":[.15,.02,.03],"box":[.07,.008,.015],"side-gusset":[.14,.025,.03],"drawstring":[.34,.06,.02]};
// pressed folds in the cloth: from u,v to u,v, height, width
const FOLDS=[[.03,.03,.36,.27,.036,.03],[.97,.04,.66,.3,.034,.032],[.34,.88,.1,.5,.026,.034],[.66,.88,.92,.52,-.024,.03],[.12,.3,.5,.4,-.018,.028],[.52,.17,.93,.27,.02,.026],[.3,.05,.46,.3,.022,.03],[.72,.03,.6,.24,-.02,.028],[.06,.68,.3,.62,.016,.024],[.95,.72,.68,.66,.018,.026]];

// OUR SAMPLE PRINT. Change the shop details printed on every example bag here.
const SHOP={name:"जय शंकर",line:"BAG PRINTING",types:"D-CUT  •  LOOP  •  BOX",address:globalThis.SITE?.shop.short||"Bolhegaon, Nagapur",phone:globalThis.SITE?.phone()||"80100 96795"};
// Sample names only. A customer's own names are printed on the real order.
const WEDDING={top:"॥ श्री गणेशाय नमः ॥",title:"शुभ विवाह",names:["राहुल","प्रिया"],foot:"आपले सहर्ष स्वागत आहे"};
// Free Google Fonts in the style of painted shop boards
const SIGN='"Yatra One","Tiro Devanagari Marathi",serif',BOLD='Anton,Impact,sans-serif',BODY='Mukta,"Noto Sans Devanagari",sans-serif';
// Canvas text needs the web fonts first; a slow network must not block the 3D view.
// Each page script waits for this itself. Waiting here instead makes Safari run the page script too early.
// The letters on the bags come with the 3D code, so that pages without 3D do not download them.
const LETTERS="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700&family=Outfit:wght@700&family=Tiro+Devanagari+Marathi&family=Yatra+One&family=Anton&family=Mukta:wght@400;700&display=swap";
const letters=new Promise(r=>{const l=document.createElement("link");l.rel="stylesheet";l.href=LETTERS;l.onload=l.onerror=r;document.head.append(l);});
export const fontsReady=Promise.race([new Promise(r=>setTimeout(r,2500)),
 letters.then(()=>Promise.all([["40px "+SIGN,SHOP.name+WEDDING.title+WEDDING.names],["40px "+BOLD,"ABC 0123"],["700 40px "+BODY,WEDDING.top+WEDDING.foot],["700 40px "+BODY,SHOP.address]].map(f=>document.fonts.load(...f)))).catch(()=>{})]);

// iPhone Safari can measure Marathi and Hindi text on a canvas as zero wide, which pushes it off the bag.
// So this text is drawn once on a spare canvas, its real edges are found, and it is placed with those.
const INDIC=/[\u0900-\u0dff]/,edges=new Map();let spare;
document.fonts.addEventListener?.("loadingdone",()=>edges.clear());
function inkEdges(text,font){ // left edge and width for a 1px font size
 const px=parseFloat(font.match(/([\d.]+)px/)[1]),key=font.replace(/[\d.]+px/,"")+"|"+text;
 if(!edges.has(key)){
  if(!spare){spare=document.createElement("canvas");spare.width=2048;spare.height=128;}
  const c=spare.getContext("2d",{willReadFrequently:true}),W=spare.width,H=spare.height;let found={left:0,width:.6*text.length};
  for(const size of [48,16,6]){
   c.clearRect(0,0,W,H);c.font=font.replace(/[\d.]+px/,size+"px");c.textAlign="left";c.textBaseline="middle";c.fillText(text,24,H/2);
   const d=c.getImageData(0,0,W,H).data;let a=W,b=-1;
   for(let i=3,n=0;i<d.length;i+=4,n++)if(d[i]>40){const p=n%W;if(p<a)a=p;if(p>b)b=p;}
   if(b<0)break;
   found={left:(a-24)/size,width:(b-a+1)/size};if(b<W-4)break; // touching the edge: try a smaller size
  }
  edges.set(key,found);
 }
 const e=edges.get(key);return {left:e.left*px,width:e.width*px};
}
function steadyText(x){
 const measure=x.measureText.bind(x);x.measureText=t=>INDIC.test(t)?{width:inkEdges(t,x.font).width}:measure(t);
 for(const name of ["fillText","strokeText"]){
  const draw=x[name].bind(x);
  x[name]=(t,px,py,max)=>{
   if(!INDIC.test(t))return max===undefined?draw(t,px,py):draw(t,px,py,max);
   const e=inkEdges(t,x.font),k=max&&e.width>max?max/e.width:1,from=x.textAlign==="center"?-e.width/2:x.textAlign==="right"?-e.width:0;
   x.save();x.translate(px,py);x.scale(k,1);x.textAlign="left";draw(t,from-e.left,0);x.restore();
  };
 }
 return x;
}
const spaced=(x,px)=>{if("letterSpacing" in x)x.letterSpacing=px+"px";};

function drawShop(x,H,style,cloth,shade){
 // dark print on light cloth, cream print on dark cloth; one colour on mid tones so it stays readable
 const light=shade>.3,mid=light&&shade<.6,ink=light?(mid?"#4d0c10":"#8a1216"):"#fffaf0",accent=light?(mid?ink:"#d9620b"):"#ffd257";
 const top=H*(style==="u-cut"?.365:style==="drawstring"?.185:style.startsWith("d-cut")?.2:.18),k=Math.min(1.08,(H*.955-top)/400);
 const text=(value,y,font,colour,max=452)=>{x.fillStyle=colour;x.font=font;x.fillText(value,0,y,max);};
 x.save();x.translate(256,top+Math.max(0,H*.955-top-400*k)*.4);x.scale(Math.min(k,1.04),k);x.translate(0,-68);
 // name with a painted outline
 x.font="126px "+SIGN;x.lineJoin="round";x.strokeStyle=accent;x.lineWidth=13;x.strokeText(SHOP.name,0,166,446);
 x.strokeStyle=cloth;x.lineWidth=7;x.strokeText(SHOP.name,0,166,446);
 text(SHOP.name,166,"126px "+SIGN,ink,446);
 // brush swoosh
 x.fillStyle=accent;x.beginPath();x.moveTo(-222,214);x.bezierCurveTo(-120,250,110,250,226,200);x.bezierCurveTo(120,238,-110,236,-222,214);x.fill();
 // ribbon
 x.fillStyle=ink;x.beginPath();x.moveTo(-205,250);x.lineTo(205,250);x.lineTo(188,277);x.lineTo(205,304);x.lineTo(-205,304);x.lineTo(-188,277);x.closePath();x.fill();
 spaced(x,5);text(SHOP.line,279,"38px "+BOLD,cloth,350);
 spaced(x,1);text(SHOP.types,330,"25px "+BOLD,accent);
 spaced(x,0);text(SHOP.address,367,"700 37px "+BODY,ink);
 // phone number in a badge
 x.strokeStyle=ink;x.lineWidth=4;x.beginPath();x.roundRect(-196,394,392,70,35);x.stroke();
 x.save();x.translate(-152,429);x.rotate(-.7);x.strokeStyle=accent;x.lineWidth=10;x.beginPath();x.arc(0,-12,21,.5,Math.PI-.5);x.stroke();
 x.fillStyle=accent;for(const s of [1,-1]){x.beginPath();x.roundRect(s*18-8,-14,16,15,4);x.fill();}x.restore();
 x.translate(26,0);spaced(x,3);text(SHOP.phone,431,"52px "+BOLD,ink,310);spaced(x,0);
 x.restore();
}

function drawWedding(x,H,art){
 const ink="#8a1216",gold="#c47a10",text=(v,px,y,font,colour,max=440)=>{x.fillStyle=colour;x.font=font;x.fillText(v,px,y,max);};
 text(WEDDING.top,256,H*.2,"700 27px "+BODY,gold);
 if(art){ // Ganesh drawing from the first design, recoloured to the print colour
  const g=document.createElement("canvas");g.width=192;g.height=236;const q=g.getContext("2d",{willReadFrequently:true});
  q.drawImage(art,art.width*.375,art.height*.14,art.width*.25,art.height*.235,0,0,192,236);
  q.globalCompositeOperation="lighten";q.fillStyle=ink;q.fillRect(0,0,192,236);
  x.save();x.globalCompositeOperation="multiply";x.drawImage(g,256-61,H*.235,122,150);x.restore();
 }
 x.lineJoin="round";x.font="104px "+SIGN;x.strokeStyle=gold;x.lineWidth=5;x.strokeText(WEDDING.title,256,H*.585,440);
 text(WEDDING.title,256,H*.585,"104px "+SIGN,ink);
 x.strokeStyle=gold;x.lineWidth=3;for(const s of [1,-1]){x.beginPath();x.moveTo(256+s*26,H*.69);x.lineTo(256+s*190,H*.69);x.stroke();x.beginPath();x.arc(256+s*198,H*.69,6,0,7);x.stroke();}
 x.save();x.translate(256,H*.69);x.rotate(Math.PI/4);x.fillStyle=gold;x.fillRect(-8,-8,16,16);x.restore();
 text(WEDDING.names[0],138,H*.785,"62px "+SIGN,ink,180);text(WEDDING.names[1],374,H*.785,"62px "+SIGN,ink,180);
 x.fillStyle="#c8102e";x.save();x.translate(256,H*.775);x.beginPath();x.moveTo(0,24);x.bezierCurveTo(-46,-8,-22,-34,0,-13);x.bezierCurveTo(22,-34,46,-8,0,24);x.fill();x.restore();
 text(WEDDING.foot,256,H*.895,"700 32px "+BODY,gold);
}

// READY STYLES. Our own artwork in popular market looks, always with our shop details from SHOP.
export const LOOKS={
 "yellow-box":{bag:"box",colour:"#ffdf0d",trim:"#1d1d20",name:"Yellow box bag, black border"},
 "white-box":{bag:"box",colour:"#f8f8f5",trim:"#1d1d20",name:"White box bag, black border"},
 "floral":{bag:"d-cut",colour:"#fffaf4",name:"Full-colour flower design"},
 "silver":{bag:"d-cut",colour:"#37353a",name:"Black bag, silver print"},
 "pattern":{bag:"d-cut",colour:"#fbfbf9",name:"All-over pattern design"},
 "name-repeat":{bag:"d-cut",colour:"#fbfbf9",name:"Shop name repeated all over"}
};

function bagIcon(x,type,cx,cy,s,ink){ // small line drawing, s wide
 x.save();x.translate(cx,cy);x.scale(s/40,s/40);x.strokeStyle=ink;x.lineWidth=3;x.lineJoin=x.lineCap="round";x.beginPath();
 if(type==="U-CUT"){x.moveTo(-16,24);x.lineTo(-16,-24);x.lineTo(-9,-24);x.bezierCurveTo(-9,0,9,0,9,-24);x.lineTo(16,-24);x.lineTo(16,24);x.closePath();}
 else if(type==="D-CUT"){x.rect(-16,-24,32,48);x.roundRect(-7,-18,14,6,3);}
 else{x.rect(-16,-10,32,34);x.moveTo(-8,-10);x.bezierCurveTo(-8,-32,8,-32,8,-10);if(type==="BOX"){x.moveTo(16,-10);x.lineTo(23,-15);x.lineTo(23,17);x.lineTo(16,24);}}
 x.stroke();x.restore();
}
function flower(x,cx,cy,size,petal,heart){
 x.save();x.translate(cx,cy);x.fillStyle=petal;
 for(let i=0;i<8;i++){x.rotate(Math.PI/4);x.beginPath();x.ellipse(0,-size*.6,size*.24,size*.42,0,0,7);x.fill();}
 x.fillStyle=heart;x.beginPath();x.arc(0,0,size*.26,0,7);x.fill();x.restore();
}
function branch(x,cx,cy,angle,size,colours){ // curved stem with paired leaves
 x.save();x.translate(cx,cy);x.rotate(angle);x.strokeStyle=colours[0];x.lineWidth=size*.025;x.beginPath();x.moveTo(0,0);x.quadraticCurveTo(size*.12,-size*.5,0,-size);x.stroke();
 for(let i=1;i<=5;i++)for(const s of [1,-1]){
  const y=-size*i/5.4,l=size*(.4-i*.045);x.save();x.translate(size*.05,y);x.rotate(s*.95);x.fillStyle=colours[(i+(s>0))%colours.length];
  x.beginPath();x.moveTo(0,0);x.quadraticCurveTo(l*.38,-l*.5,0,-l);x.quadraticCurveTo(-l*.38,-l*.5,0,0);x.fill();x.restore();
 }
 x.restore();
}
function drawLook(x,H,look,cloth){
 const text=(v,px,y,font,colour,max=440,align="center")=>{x.textAlign=align;x.fillStyle=colour;x.font=font;x.fillText(v,px,y,max);x.textAlign="center";};
 const outlined=(v,y,size,ink,edge,width,max=430)=>{x.font=size+"px "+SIGN;x.lineJoin="round";x.strokeStyle=edge;x.lineWidth=width;x.strokeText(v,256,y,max);text(v,256,y,size+"px "+SIGN,ink,max);};
 const mark=(cx,cy,radius,disc,ink)=>{x.fillStyle=disc;x.beginPath();x.arc(cx,cy,radius,0,7);x.fill();x.strokeStyle=ink;x.lineWidth=3;x.beginPath();x.arc(cx,cy,radius-6,0,7);x.stroke();bagIcon(x,"LOOP",cx,cy+radius*.04,radius*.82,ink);};
 const box=(l,t,w,h,q)=>{x.beginPath();x.roundRect(l,t,w,h,q);};
 const types=SHOP.types.split("•").map(v=>v.trim());
 if(look==="yellow-box"||look==="white-box"){
  const ink="#1b1a1c";
  x.strokeStyle=ink;x.lineWidth=5;box(34,46,444,H-80,24);x.stroke();
  mark(96,112,48,ink,cloth);
  text(SHOP.phone,456,86,"40px "+BOLD,ink,280,"right");text("Call / WhatsApp",456,121,"700 23px "+BODY,ink,280,"right");
  text(SHOP.name,256,230,"118px "+SIGN,ink,420);
  spaced(x,3);text(SHOP.line,256,306,"54px "+BOLD,ink,420);spaced(x,0);
  x.fillStyle=ink;x.beginPath();x.moveTo(36,356);x.quadraticCurveTo(256,322,476,346);x.lineTo(476,358);x.quadraticCurveTo(256,338,36,368);x.fill();
  types.forEach((t,i)=>{const cx=256+(i-(types.length-1)/2)*108;bagIcon(x,t,cx,404,46,ink);text(t,cx,450,"23px "+BOLD,ink,96);});
  x.fillStyle=ink;box(36.5,H-86,439,49.5,[0,0,21,21]);x.fill();
  text(SHOP.address,256,H-60,"700 30px "+BODY,cloth,410);
 }else if(look==="silver"){
  const ink="#dcdcda";
  mark(112,190,54,ink,cloth);
  text(SHOP.phone,462,170,"40px "+BOLD,ink,270,"right");text("Call / WhatsApp",462,208,"700 25px "+BODY,ink,270,"right");
  text(SHOP.name,256,332,"136px "+SIGN,ink,430);
  spaced(x,3);text(SHOP.line,256,420,"64px "+BOLD,ink,420);spaced(x,0);
  x.fillStyle=ink;x.fillRect(100,462,312,4);
  text("Custom printed non-woven bags",256,494,"700 29px "+BODY,ink);text("Shops, hotels, weddings & events",256,530,"700 29px "+BODY,ink);
  x.fillRect(50,562,412,3);text(SHOP.address,256,592,"700 31px "+BODY,ink);
 }else if(look==="pattern"){
  const ink="#1d1d1f";
  // small nested diamonds, drawn for this bag
  x.save();x.beginPath();x.rect(30,126,452,H-156);x.clip();x.strokeStyle="#a9a9ab";x.lineWidth=1.7;
  for(let row=0,y=126;y<H;y+=28,row++)for(let px=30+(row%2)*28;px<520;px+=56)for(const q of [26,18,10]){x.beginPath();x.moveTo(px,y-q);x.lineTo(px+q,y);x.lineTo(px,y+q);x.lineTo(px-q,y);x.closePath();x.stroke();}
  x.restore();
  mark(256,192,52,"#fff",ink);
  outlined(SHOP.name,312,138,ink,"#fff",16);
  spaced(x,3);x.font="62px "+BOLD;x.strokeStyle="#fff";x.lineWidth=12;x.strokeText(SHOP.line,256,408,400);text(SHOP.line,256,408,"62px "+BOLD,ink,400);spaced(x,0);
  types.forEach((t,i)=>{const l=208+(i-(types.length-1)/2)*104;x.fillStyle="#fff";box(l,452,96,42,9);x.fill();x.strokeStyle=ink;x.lineWidth=3;x.stroke();text(t,l+48,474,"25px "+BOLD,ink,80);});
  x.fillStyle=ink;box(46,512,420,94,14);x.fill();
  text(SHOP.address,256,538,"700 30px "+BODY,"#fff",390);spaced(x,2);text(SHOP.phone,256,578,"40px "+BOLD,"#fff",380);spaced(x,0);
 }else if(look==="name-repeat"){
  const ink="#1d1d1f";
  x.save();x.globalAlpha=.32;for(let row=0;row<9;row++)for(let col=0;col<6;col++){x.save();x.translate(30+col*100+(row%2)*46,30+row*76);x.rotate(-.55);text(SHOP.name,0,0,"25px "+SIGN,ink);x.restore();}x.restore();
  mark(256,186,50,"#fff",ink);
  outlined(SHOP.name,306,140,ink,cloth,18);
  x.fillStyle=ink;x.fillRect(76,374,360,56);spaced(x,4);text(SHOP.line,256,404,"42px "+BOLD,cloth,330);spaced(x,0);
  x.fillStyle=cloth;box(66,442,380,70,12);x.fill();types.forEach((t,i)=>{const cx=256+(i-(types.length-1)/2)*96;bagIcon(x,t,cx,468,34,ink);text(t,cx,502,"18px "+BOLD,ink,84);});
  x.fillStyle=ink;x.beginPath();x.moveTo(36,512);x.quadraticCurveTo(256,560,476,512);x.lineTo(476,H-24);x.lineTo(36,H-24);x.closePath();x.fill();
  text(SHOP.address,256,562,"700 29px "+BODY,cloth,400);spaced(x,2);text(SHOP.phone,256,597,"36px "+BOLD,cloth,380);spaced(x,0);
 }else{ // floral
  const wine="#7a1236",leaf=["#e8590c","#f08c2e","#f7b267","#c9430a"];
  const wash=x.createRadialGradient(256,H*.48,60,256,H*.48,430);wash.addColorStop(0,"#ffffff");wash.addColorStop(.45,"#fff1e2");wash.addColorStop(1,"#f9b483");x.fillStyle=wash;x.fillRect(0,0,512,H);
  for(const s of [1,-1]){
   x.save();x.translate(256,0);x.scale(s,1);
   branch(x,262,250,-.75,190,leaf);branch(x,270,150,-1.25,170,["#f7b267","#f9c890"]);branch(x,262,430,-.55,170,leaf);branch(x,268,585,-.85,150,["#f08c2e","#f7b267"]);
   flower(x,214,142,44,"#fff","#f2a01e");flower(x,232,262,36,"#fbd3b0","#c9430a");flower(x,150,122,24,"#fff","#f2a01e");flower(x,228,424,38,"#fff","#f2a01e");flower(x,226,548,30,"#fbd3b0","#c9430a");
   x.restore();
  }
  mark(256,196,50,"#fff",wine);
  outlined(SHOP.name,312,138,wine,"#fff",16,400);
  x.fillStyle="#d9480f";box(106,388,300,60,30);x.fill();spaced(x,3);text(SHOP.line,256,420,"40px "+BOLD,"#fff",260);spaced(x,0);
  spaced(x,1);text(SHOP.types,256,474,"27px "+BOLD,wine,320);spaced(x,2);text(SHOP.phone,256,524,"52px "+BOLD,"#c4320a",330);spaced(x,0);
  x.fillStyle=wine;x.fillRect(0,564,512,48);text(SHOP.address,256,590,"700 31px "+BODY,"#fff");
 }
}


// AUTO DESIGNS for a customer's own name and logo (see auto-design.js)
// brightness of the cloth on a linear scale, as three.js reads the colour
const clothBrightness=hex=>{const v=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4);return v[0]*.3+v[1]*.6+v[2]*.1;};
const lum=hex=>{const v=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(c=>c<=.03928?c/12.92:((c+.055)/1.055)**2.4);return v[0]*.2126+v[1]*.7152+v[2]*.0722;};
export const contrast=(a,b)=>{const p=lum(a),q=lum(b);return (Math.max(p,q)+.05)/(Math.min(p,q)+.05);};
function drawDesign(x,H,style,cloth,d){
 const {layout,ink,accent,font}=d,top=H*(style==="u-cut"?.375:style==="drawstring"?.2:style.startsWith("d-cut")?.19:.09),end=H*.95;
 const weight=/Anton|Yatra/.test(font.split(",")[0])?"":"700 ",small="700 ",width=(t,px,w,f)=>{x.font=w+px+"px "+f;return x.measureText(t).width;};
 // text that shrinks, or breaks at a space, to fit its width
 const words=(value,size,max,lines,w,f,colour,lead=1.16)=>{
  const list=value.split(/\s+/);const one=Math.min(size,size*max/width(value,size,w,f));let best=[value],px=one;
  if(lines>1)for(let i=1;i<list.length;i++){const two=[list.slice(0,i).join(" "),list.slice(i).join(" ")],q=Math.min(size,...two.map(t=>size*max/width(t,size,w,f)));if(q>Math.max(px,one*1.25)){px=q;best=two;}}
  px=Math.max(px,16);return {h:best.length*px*lead,draw:()=>{x.fillStyle=colour;x.font=w+px+"px "+f;best.forEach((t,i)=>x.fillText(t,0,(i+.5)*px*lead+px*.04,max));}};
 };
 const name=(size=112,max=430,colour=ink)=>d.name&&words(d.name,size,max,2,weight,font,colour);
 const line=(size=40,colour=ink,max=400)=>d.line&&words(d.line,size,max,1,small,BODY,colour);
 const address=(size=31,colour=ink,max=410)=>d.address&&words(d.address,size,max,2,small,BODY,colour);
 const phone=(size=50,colour=ink)=>d.phone&&words(d.phone,size,380,1,"",BOLD,colour);
 const ribbon=()=>{const t=line(36,cloth,340);return t&&{h:56,draw:()=>{x.fillStyle=ink;x.beginPath();x.moveTo(-205,0);x.lineTo(205,0);x.lineTo(188,28);x.lineTo(205,56);x.lineTo(-205,56);x.lineTo(-188,28);x.closePath();x.fill();x.save();x.translate(0,28-t.h/2);t.draw();x.restore();}};};
 const pill=()=>{const t=phone(48);return t&&{h:72,draw:()=>{x.strokeStyle=accent;x.lineWidth=4;x.beginPath();x.roundRect(-190,2,380,68,34);x.stroke();x.save();x.translate(0,36-t.h/2);t.draw();x.restore();}};};
 const rule=()=>({h:14,draw:()=>{x.strokeStyle=x.fillStyle=accent;x.lineWidth=3;for(const s of [1,-1]){x.beginPath();x.moveTo(s*20,7);x.lineTo(s*150,7);x.stroke();}x.save();x.translate(0,7);x.rotate(Math.PI/4);x.fillRect(-6,-6,12,12);x.restore();}});
 const logo=(tall,wide=340)=>{
  if(!d.logo)return null;const l=d.logo,k=Math.min(wide/l.width,tall/l.height)*d.scale,w=l.width*k,h=l.height*k;
  // a plate behind the logo when it would not stand out on this cloth
  const back=l.back||"#ffffff",plate=l.back?contrast(back,cloth)>1.35:contrast(l.main,cloth)<2.2,p=plate?14:0;
  return {h:h+p*2,draw:()=>{if(plate){x.fillStyle=back;x.beginPath();x.roundRect(-w/2-p,0,w+p*2,h+p*2,18);x.fill();}x.drawImage(l,-w/2,p,w,h);}};
 };
 const stack=(blocks,a,b,space=20)=>{ // centre the blocks between a and b, shrinking when there is too much
  blocks=blocks.filter(Boolean);if(!blocks.length)return;
  const total=blocks.reduce((s,q)=>s+q.h,0)+space*(blocks.length-1),k=Math.min(1,(b-a)/total);
  x.save();x.translate(256,a+(b-a-total*k)/2);x.scale(k,k);for(const q of blocks){x.save();q.draw();x.restore();x.translate(0,q.h+space);}x.restore();
 };
 const only=d.name?170:300;
 if(layout==="border"){
  x.strokeStyle=ink;x.lineWidth=7;x.beginPath();x.roundRect(34,34,444,H-68,26);x.stroke();x.strokeStyle=accent;x.lineWidth=3;x.beginPath();x.roundRect(46,46,420,H-92,18);x.stroke();
  stack([logo(only),name(104,380),rule(),line(38,accent===ink?ink:accent,360),address(30,ink,360),phone(46)],top+8,end-34);
 }else if(layout==="band"){
  const foot=[phone(50,cloth),address(30,cloth,430)].filter(Boolean),high=foot.length>1?142:foot.length?92:44;
  x.fillStyle=ink;x.fillRect(0,H-high,512,high);x.fillStyle=accent;x.fillRect(0,H-high-10,512,10);
  stack([logo(only),name(124),line(42,accent)],top,H-high-26);
  stack(foot,H-high+14,H-22,6);
 }else if(layout==="badge"){
  const r=Math.min(118,(end-top)*.21),cy=top+r+2;
  x.fillStyle=ink;x.beginPath();x.arc(256,cy,r,0,7);x.fill();x.fillStyle=cloth;x.beginPath();x.arc(256,cy,r-8,0,7);x.fill();x.strokeStyle=accent;x.lineWidth=4;x.beginPath();x.arc(256,cy,r-17,0,7);x.stroke();
  const first=typeof Intl.Segmenter==="function"?[...new Intl.Segmenter("mr").segment(d.name||"★")][0].segment:[...(d.name||"★")][0];
  const inside=logo(r*1.05,r*1.25)||words(first.toUpperCase(),r*1.2,r*1.3,1,weight,font,ink);
  x.save();x.beginPath();x.arc(256,cy,r-19,0,7);x.clip();stack([inside],cy-r+22,cy+r-22);x.restore();
  stack([name(100),line(38,accent),phone(50),address(31)],cy+r+14,end,8);
 }else if(layout==="pattern"){
  const word=d.name||d.line||"★";x.save();x.globalAlpha=.2;x.fillStyle=ink;x.font=weight+"26px "+font;const step=Math.max(110,x.measureText(word).width+34);
  for(let row=0;row*54<H+60;row++)for(let px=(row%2)*step/2-step;px<512+step;px+=step){x.save();x.translate(px,row*54);x.rotate(-.32);x.fillText(word,0,0);x.restore();}x.restore();
  const a=top+4,b=end-10;x.fillStyle=cloth;x.beginPath();x.roundRect(52,a,408,b-a,22);x.fill();x.strokeStyle=ink;x.lineWidth=5;x.stroke();
  stack([logo(only,300),name(104,360),line(36,accent,340),rule(),address(29,ink,350),phone(46)],a+18,b-18,16);
 }else if(layout==="flowers"){
  const tint=[accent,ink];
  for(const [cx,cy,s,a] of [[40,H-34,1,.75],[472,H-34,-1,-.75]]){branch(x,cx,cy,a*.3,120,tint);branch(x,cx,cy,a*1.9,120,tint);flower(x,cx+s*8,cy-8,44,accent,cloth);flower(x,cx+s*74,cy+4,26,ink,accent===ink?cloth:accent);}
  if(style!=="u-cut")for(const s of [1,-1]){flower(x,256-s*206,60,30,accent,cloth);flower(x,256-s*160,42,17,ink,accent===ink?cloth:accent);}
  stack([logo(only),name(112),line(38,accent),rule(),phone(48),address(30,ink,330)],top,H-104,12);
 }else stack([logo(only),name(118),ribbon()||rule(),address(33),pill()],top,end);
}

// one printed side of a bag as a flat picture; plain leaves out the fabric grain and stitches
export function faceCanvas(style,colour,{lines=[],ink,art,shop,wedding,look,design,plain,res=512}){
 // willReadFrequently keeps the print in ordinary memory: a phone empties the other kind while the page is in the background
 const {w,h}=SHAPES[style],c=document.createElement("canvas"),H=Math.round(512*h/w);c.width=res;c.height=Math.round(res*h/w);
 const x=steadyText(c.getContext("2d",{willReadFrequently:true}));x.scale(res/512,c.height/H);
 x.fillStyle=colour;x.fillRect(0,0,512,H);
 if(art&&!wedding)x.drawImage(art,0,0,512,H);
 // fabric grain
 x.fillStyle="rgba(128,128,128,.10)";if(!plain)for(let i=0;i<H;i+=7)for(let j=(i%14)/2;j<512;j+=7)x.fillRect(j,i,2,2);
 const bright=clothBrightness(colour),light=bright>.45;
 x.textAlign="center";x.textBaseline="middle";
 if(look)drawLook(x,H,look,colour);
 else if(wedding)drawWedding(x,H,art);
 else if(shop)drawShop(x,H,style,colour,bright);
 else if(design)drawDesign(x,H,style,colour,design);
 else lines.forEach((text,i)=>{x.fillStyle=i===0&&ink&&!(light&&/^#f{3}(f{3})?$/i.test(ink))?ink:(light?"#22251f":"#fff");const px=i?34:96;x.font=(i?"700 ":"")+px+"px "+(i?BODY:SIGN);x.fillText(text,256,H*.54+i*84,430);});
 x.strokeStyle="rgba(128,128,128,.55)";x.lineWidth=3;x.setLineDash([8,6]);
 if(!plain){
  x.strokeRect(14,14,484,H-28);
  if(style.startsWith("d-cut")){x.save();x.setLineDash([]);x.lineWidth=5;x.strokeStyle="rgba(0,0,0,.16)";x.beginPath();x.roundRect(160,38,192,80,40);x.stroke();x.lineWidth=2;x.strokeStyle="rgba(255,255,255,.3)";x.beginPath();x.roundRect(156,34,200,88,44);x.stroke();x.restore();}
 }
 x.globalCompositeOperation="destination-out";x.fillStyle="#000";x.beginPath();
 if(style.startsWith("d-cut")){x.roundRect(171,48,170,58,29);x.fill();}
 if(style==="u-cut"){x.moveTo(120,0);x.lineTo(120,100);x.bezierCurveTo(120,260,392,260,392,100);x.lineTo(392,0);x.fill();}
 return c;
}
function faceTexture(THREE,style,colour,print){
 const t=new THREE.CanvasTexture(faceCanvas(style,colour,print));t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;
}

let weave;
function weaveMap(THREE){
 if(weave)return weave;
 const c=document.createElement("canvas");c.width=c.height=256;const x=c.getContext("2d",{willReadFrequently:true});
 x.fillStyle="#808080";x.fillRect(0,0,256,256);
 let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
 for(let i=0;i<256;i+=8)for(let j=0;j<256;j+=8){const v=Math.round(62+rnd()*26);x.fillStyle="rgb("+v+","+v+","+v+")";x.beginPath();x.arc(j+(i%16?6:2),i+4,2,0,7);x.fill();}
 weave=new THREE.CanvasTexture(c);weave.wrapS=weave.wrapT=THREE.RepeatWrapping;weave.repeat.set(2.5,3.5);weave.anisotropy=8;return weave;
}

// the cloth shapes are worked out once for each bag type and then shared by every colour and print
const shapes=new Map();
export function makeBag(THREE,style,colour,print={}){
 if(style==="loop-handle")style="loop";
 const {w,h,b,t}=SHAPES[style],group=new THREE.Group();
 // real non-woven cloth: a soft satin surface with small pressed dots, no glassy layer, so the colour stays true
 const mat=o=>new THREE.MeshStandardMaterial({roughness:.58,envMapIntensity:.34,side:THREE.DoubleSide,...(print.res>=768?{bumpMap:weaveMap(THREE),bumpScale:1.3}:{}),...o}); // the small dots are not visible on small cards
 const shade=k=>new THREE.Color(colour).multiplyScalar(k);
 const depth=v=>b+(t-b)*v; // v: 0 bottom, 1 top
 const [swell,pull,hang]=SOFT[style],full=v=>Math.sin(Math.PI*Math.max(0,v)**.62),side=v=>w/2*(1-pull*full(v)),drop=(u,v)=>hang*(u*2-1)**4*v**4;
 let part=0;const surface=(fn,material,nu=1,nv=12,tone)=>{
  if(tone)material.vertexColors=true;
  const key=style+part++,ready=shapes.get(key);if(ready){group.add(new THREE.Mesh(ready,material));return;}
  const g=new THREE.PlaneGeometry(1,1,nu,nv),p=g.attributes.position,c=tone&&new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++){const u=p.getX(i)+.5,v=p.getY(i)+.5;p.setXYZ(i,...fn(u,v));if(c)c.fill(tone(u,v),i*3,i*3+3);}
  if(c){g.setAttribute("color",new THREE.BufferAttribute(c,3));}
  g.computeVertexNormals();g.userData.shared=true;shapes.set(key,g);group.add(new THREE.Mesh(g,material));
 };
 // front and back panels (cut-outs are transparent in the texture)
 const trim=print.look?LOOKS[print.look].trim:print.trim,same=print.shop||print.look||print.both,front=faceTexture(THREE,style,colour,print);
 for(const s of [1,-1]){
  const map=s>0||same?front:faceTexture(THREE,style,colour,{lines:print.back||["THANK YOU"],ink:print.ink,res:print.res});
  const folds=(u,v)=>{let z=0;for(const [a,b,c,d,high,wide] of FOLDS){const x=s>0?u:1-u,dx=c-a,dy=d-b,t=Math.max(0,Math.min(1,((x-a)*dx+(v-b)*dy)/(dx*dx+dy*dy))),far=Math.hypot(x-a-t*dx,v-b-t*dy);z+=high*1.35*Math.exp(-((far/wide)**2))*Math.sin(Math.PI*(.15+t*.7));}return z*(style==="box"?.6:1);};
  const wave=(u,v)=>Math.sin(u*9+v*5+s)*Math.sin(v*6+u*2)*.03+(style==="drawstring"?Math.sin(u*58)*.05*Math.max(0,v*4-3)**2:0);
  const crease=(u,v)=>{const m=Math.sin(u*Math.PI);return swell*full(v)*m**.75+(folds(u,v)+wave(u,v))*Math.min(1,m*2.2);};
  surface((u,v)=>[(u*2-1)*side(v)*s,(v-.5)*h-drop(u,v),s*(depth(v)/2+crease(u,v))],mat({map,alphaTest:.5}),40,48,
   (u,v)=>1+Math.max(-.2,Math.min(.06,folds(u,v)*5))-.2*(1-v)**7-.1*Math.abs(u*2-1)**12);
 }
 // side gussets with a centre fold
 const fold=style==="d-cut-w"?.18:style==="side-gusset"?.22:style==="box"?.04:.1;
 for(const s of [1,-1])surface((u,v)=>[s*(side(v)-fold*(1-Math.abs(u*2-1))),(v-.5)*h-hang*v**4,(u-.5)*depth(v)],mat({color:trim||shade(.8),flatShading:true}),2,64);
 surface((u,v)=>[(u-.5)*w,-h/2+(style==="d-cut-w"?.2*(1-Math.abs(v*2-1)):0),(v-.5)*b],mat({color:trim||shade(.7),flatShading:true}),1,2);
 const tube=(points,r,color)=>group.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),48,r,10,false),mat({color})));
 const top=h/2;
 // a flat cloth strap, sewn on with a crossed square at both ends
 const strap=(front,z,color)=>{
  const wide=.105,leg=.5,low=top-.34,bend=top+.34,line=new THREE.Shape();
  line.moveTo(-leg-wide,low);line.lineTo(-leg-wide,bend);line.absellipse(0,bend,leg+wide,.58,Math.PI,0,true);line.lineTo(leg+wide,low);line.lineTo(leg-wide,low);line.lineTo(leg-wide,bend);line.absellipse(0,bend,leg-wide,.38,0,Math.PI,false);line.lineTo(-leg+wide,low);line.closePath();
  const m=new THREE.Mesh(new THREE.ExtrudeGeometry(line,{depth:.03,bevelEnabled:false,curveSegments:28}),mat({color,bumpMap:null}));m.position.z=front>0?z+.05:z-.08;group.add(m);
  const a=.085,y=low+.04,p=[];
  for(const x of [-leg,leg]){const q=[[x-a,y],[x+a,y],[x+a,y+.2],[x-a,y+.2]];for(const [n,o] of [[0,1],[1,2],[2,3],[3,0],[0,2],[1,3]])p.push(...q[n],0,...q[o],0);}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(p,3));
  const c=new THREE.Color(color),thread=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:c.r+c.g+c.b>1.5?c.multiplyScalar(.6):c.lerp(new THREE.Color("#ffffff"),.45)}));thread.position.z=front>0?z+.085:z-.085;group.add(thread);
 };
 for(const s of [1,-1]){
  const z=s*(t/2+.01);
  if(trim){ // flat straps and stitched edge tape in the border colour
   strap(s,z,trim);
   const y=-h/2,e=s*(b/2+.01);
   for(const k of [1,-1])tube([0,.15,.3,.5,.75,1].map(v=>[k*side(v),(v-.5)*h-hang*v**4,s*(depth(v)/2+.01)]),.04,trim);
   tube([[-w/2,y,e],[0,y,e+s*.04],[w/2,y,e]],.04,trim);
  }else if(style==="loop"||style==="box")strap(s,z,shade(.86));
  if(style==="drawstring"){
   const out=s*(depth(.89)/2+swell*full(.89)+.06);tube([[-w/2-.1,top-.3,z],[-w*.3,top-.32,z+(out-z)*.8],[0,top-.33,out],[w*.3,top-.32,z+(out-z)*.8],[w/2+.1,top-.3,z]],.035,0xf1ead8);
   tube([[s*(w/2+.12),top-.28,z],[s*(w/2+.3),top-.8,z],[s*(w/2+.08),top-1.35,z]],.035,0xf1ead8);
  }
 }
 for(const m of group.children)m.castShadow=m.receiveShadow=true;
 group.position.y=style==="loop"||style==="box"?-.25:0;
 group.userData={floor:group.position.y-h/2,top:group.position.y+h/2+(style==="loop"||style==="box"?.8:.05),w:Math.max(w,b),b};
 return group;
}

// Round display stand with soft shadows. Returns place(bag,angle,camera): puts the stand under the bag and fits both in the picture.
export function makeStand(THREE,scene){
 const c=document.createElement("canvas");c.width=c.height=128;const x=c.getContext("2d",{willReadFrequently:true}),g=x.createRadialGradient(64,64,6,64,64,64);
 g.addColorStop(0,"rgba(45,32,14,1)");g.addColorStop(.45,"rgba(45,32,14,.55)");g.addColorStop(1,"rgba(45,32,14,0)");x.fillStyle=g;x.fillRect(0,0,128,128);
 const map=new THREE.CanvasTexture(c),stand=new THREE.Group();
 const shade=(opacity,y)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,opacity}));m.rotation.order="YXZ";m.rotation.x=-Math.PI/2;m.position.y=y;stand.add(m);return m;};
 const disc=(top,bottom,height,y,color,metal)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(top,bottom,height,72),new THREE.MeshStandardMaterial({color,roughness:metal?.3:.34,metalness:metal?.72:0,envMapIntensity:metal?1.5:.4}));m.position.y=y;m.castShadow=m.receiveShadow=true;stand.add(m);};
 disc(1.5,1.5,.2,-.1,0xeef1f4,true);disc(1.56,1.56,.05,-.225,0xffffff,true);disc(1.66,1.7,.13,-.315,0xd3d9de,true); // polished silver
 const floor=shade(.42,-.386);floor.scale.set(4.1,4.1,1);floor.position.x=.12; // on the ground, around the stand
 const under=shade(.5,.006); // under the bag, turns with it
 scene.add(stand);
 return (bag,angle,camera)=>{
  const {floor:low,top,w,b}=bag.userData;
  stand.position.y=low-.01;under.scale.set(w*1.2,b+.75,1);under.rotation.y=angle;
  const middle=(top+low-.72)/2,t=Math.tan(camera.fov*Math.PI/360),far=Math.max((top-low+.85)/(2*t),3.9/(2*t*camera.aspect))+1.35;
  camera.position.set(0,middle+far*.17,far);camera.lookAt(0,middle,0);
 };
}

// frees the shapes and pictures. The materials are left alone: disposing them makes the phone compile the same shaders again for the next bag
export function disposeBag(group){
 while(group.children.length){const o=group.children.pop();if(o.isGroup){disposeBag(o);continue;}if(!o.geometry?.userData.shared)o.geometry?.dispose();o.material?.map?.dispose();}
}

// the room that the bags reflect; made once for each renderer because it takes time
const rooms=new WeakMap();
function studioRoom(THREE,renderer){
 if(rooms.has(renderer))return rooms.get(renderer);
 const room=new THREE.Scene(),box=(w,h,x,y,z,light)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(light,light,light),side:THREE.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);room.add(m);};
 room.background=new THREE.Color(.2,.195,.19);
 // narrow strips in front: their reflection slides over the bag as it turns
 for(const [deg,wide,light] of [[-34,.38,14],[-22,.12,9],[16,.36,15],[27,.12,7],[62,.5,7],[-75,.5,7]]){const a=deg*Math.PI/180;box(wide,9,Math.sin(a)*6,-.6,Math.cos(a)*6,light);}
 box(2.2,9,-6,2,5,2);box(1.1,8,6.5,1.5,4,2);box(7,3,0,8,1,3);
 const maker=new THREE.PMREMGenerator(renderer);const light=maker.fromScene(room).texture;maker.dispose();
 room.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});
 rooms.set(renderer,light);return light;
}
// A photo studio: soft boxes that the glossy bag reflects, a main lamp with real shadows and a light from behind.
export function addLights(THREE,scene,renderer){
 renderer.debug.checkShaderErrors=false; // asking for errors makes the page wait for the graphics chip
 scene.add(new THREE.HemisphereLight(0xffffff,0xa59e95,.9));
 const key=new THREE.DirectionalLight(0xfff8ee,2.5);key.position.set(-5.4,5.6,4);scene.add(key);
 const fill=new THREE.DirectionalLight(0xffffff,.95);fill.position.set(4.6,2,6);scene.add(fill); // keeps the true colour when the bag faces right
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
 key.castShadow=true;key.shadow.mapSize.set(512,512);key.shadow.bias=-.0006;key.shadow.normalBias=.03;key.shadow.radius=4;
 Object.assign(key.shadow.camera,{left:-3.2,right:3.2,top:3.6,bottom:-3.6,near:1,far:18});
 // working out the shadow costs a third of each picture, so it is only redone for another bag or after a few degrees of turning
 renderer.shadowMap.autoUpdate=false;let shown=null,turned=0;
 scene.onBeforeRender=()=>{
  const holder=scene.children.find(o=>o.children[0]?.userData.floor!==undefined),bag=holder?.children[0];
  if(!bag||bag!==shown||Math.abs(holder.rotation.y-turned)>.05){shown=bag;turned=holder?.rotation.y;renderer.shadowMap.needsUpdate=true;}
 };
 scene.environment=studioRoom(THREE,renderer);
 // A phone may take the 3D memory away while the page is in the background. three.js sends the shapes and prints again by itself;
 // the reflected room and the shadow have to be made again here, and then every page draws its picture once more ("bags:back").
 const el=renderer.domElement;
 el.addEventListener("webglcontextlost",()=>rooms.delete(renderer));
 el.addEventListener("webglcontextrestored",()=>{shown=null;scene.environment=studioRoom(THREE,renderer);clearTimeout(el.back);el.back=setTimeout(()=>el.dispatchEvent(new Event("bags:back")));});
}
