// Bags, rates and colours are changed in the admin page (Products). The built-in copy is in content.js.
const params=new URLSearchParams(location.search);
const asked=params.get("id")||"d-cut";
const id=(SITE.product(asked)||SITE.visible[0]).id;
let item=SITE.product(id);
window.bagShape=item.shape; // the 3D model, also used by bag-3d.js and auto-design.js
const $=s=>document.getElementById(s);
document.title="Printed "+item.name+" in Ahilyanagar | Jay Shankar Bag Printing";
document.querySelector('meta[name="description"]').content=item.name+": "+item.desc;
{const link=document.createElement("link");link.rel="canonical";link.href="https://jayshankarbags.github.io/product.html?id="+id;document.head.append(link);}
function drawNames(){
$("product-title").textContent=item.name;
$("product-heading").textContent=item.name;
$("product-description").textContent=item.desc;
$("product-description-full").textContent=item.desc+" Reusable non-woven material makes it suitable for retail use, promotions and everyday carry.";
$("spec-uses").textContent=item.uses;
$("related").innerHTML=SITE.visible.filter(p=>p.id!==id).map(p=>'<a href="product.html?id='+p.id+'"><img data-bag="'+p.shape+'" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" alt=""><span>'+SITE.esc(p.name)+'</span></a>').join("");
const sizes=$("size-preset");
if(item.sizes.length)sizes.replaceChildren(sizes.options[0],...item.sizes.map(s=>new Option(s.size.replace("x"," x "))),new Option("Custom size"));
}
// size buttons under the rate
const drawChips=()=>{$("size-chips").innerHTML=[...$("size-preset").options].filter(o=>/\d/.test(o.value)).map(o=>'<button type="button" data-size="'+SITE.esc(o.value)+'">'+SITE.esc(o.value.replace("x","×"))+'</button>').join("");};
const markNav=()=>document.querySelectorAll("#nav [data-type]").forEach(a=>a.dataset.type===id?a.setAttribute("aria-current","page"):a.removeAttribute("aria-current"));
document.querySelector('#nav a[href="products.html"]').removeAttribute("aria-current");
drawNames();
// The bag for Google search. A price is given only for bags whose rates are shown on this page.
function googleData(){
 const root="https://jayshankarbags.github.io/",url=root+"product.html?id="+id,rates=item.sizes.map(s=>SITE.tierRate(s,1000)).filter(Boolean);
 const graph=[{"@type":"BreadcrumbList",itemListElement:[["Home",root],["Shop",root+"products.html"],[item.name,url]].map(([name,link],n)=>({"@type":"ListItem",position:n+1,name,item:link}))}];
 if(rates.length)graph.push({"@type":"Product",name:"Printed "+item.name,description:item.desc,url,image:root+"design-jayshankar.jpg",material:"Non-woven fabric",brand:{"@type":"Brand",name:"Jay Shankar Bag Printing"},
  offers:{"@type":"AggregateOffer",priceCurrency:"INR",lowPrice:Math.min(...rates),highPrice:Math.max(...rates),offerCount:rates.length,availability:"https://schema.org/MadeToOrder",seller:{"@id":root+"#business"}}});
 let tag=$("google-data");
 if(!tag){tag=document.createElement("script");tag.type="application/ld+json";tag.id="google-data";document.head.append(tag);}
 tag.textContent=JSON.stringify({"@context":"https://schema.org","@graph":graph}).replace(/</g,"\\u003c");
}
googleData();

const COLOURS={};const fillColours=()=>{for(const k in COLOURS)delete COLOURS[k];SITE.colours.forEach(c=>{COLOURS[c.name]=c.hex;});};fillColours();
let colour=COLOURS[params.get("colour")]?params.get("colour"):COLOURS["Milky White"]?"Milky White":SITE.colours[0].name;
let logoData="";
window.addEventListener("bagstudio:remove-logo",()=>{logoData="";drawStage();});
let previewSide="front";
let bagRotation=0;
const loop='<path d="M68 72C68 8 132 8 132 72" fill="none" stroke="C" stroke-width="8"/>';
const SHAPES={
 "d-cut":'<path d="M35 40H165L172 215H28Z" fill="C"/><rect x="72" y="58" width="56" height="20" rx="10" fill="#efebe3"/>',
 "u-cut":'<path d="M45 25H72V65Q100 100 128 65V25H155L170 215H30Z" fill="C"/>',
 "loop-handle":loop+'<path d="M35 65H165L175 215H25Z" fill="C"/>',
 "box":loop+'<path d="M35 65H150V215H35Z" fill="C"/><path d="M150 65L178 80V200L150 215Z" fill="C"/><path d="M150 65L178 80V200L150 215Z" fill="#000" opacity=".22"/>',
 "side-gusset":loop+'<path d="M40 65H160V215H40Z" fill="C"/><path d="M40 65L22 78V208L40 215ZM160 65L178 78V208L160 215Z" fill="C"/><path d="M40 65L22 78V208L40 215ZM160 65L178 78V208L160 215Z" fill="#000" opacity=".22"/>',
 "drawstring":'<path d="M45 55Q15 110 35 205M155 55Q185 110 165 205" fill="none" stroke="#6b5b4b" stroke-width="4"/><path d="M45 45Q100 62 155 45L168 215H32Z" fill="C"/>'
};
function bagSvg(type,name,text,logo,side){
 const ink=(name==="White"||name==="Milky White"||name==="Yellow"||name==="Brown")?"#1b1d22":"#ffffff";
 const x=type==="box"?92:100;
 const fit=text.length>10?' textLength="96" lengthAdjust="spacingAndGlyphs"':"";
 const safe=text.replace(/&/g,"&amp;").replace(/</g,"&lt;");
 return '<svg viewBox="0 0 200 236" role="img" aria-label="'+SITE.esc(name)+' '+SITE.esc(item.name)+' illustration"><ellipse cx="100" cy="218" rx="82" ry="7" fill="#000" opacity=".12"/>'+SHAPES[type].replace(/"C"/g,'"'+COLOURS[name]+'"')+(logo?'<image href="'+logo+'" x="72" y="105" width="56" height="34" preserveAspectRatio="xMidYMid meet"/>':'')+'<text x="'+x+'" y="158" text-anchor="middle" font-family="'+(document.getElementById("print-font")?.value||"Arial")+',sans-serif" font-size="15" font-weight="700" fill="'+ink+'"'+fit+'>'+safe+'</text></svg>';
}
function drawStage(){
 $("colour-name").textContent=colour;$("colour-name").dataset.colour=colour;
 $("preview-front").setAttribute("aria-pressed",previewSide==="front");
 $("preview-back").setAttribute("aria-pressed",previewSide==="back");
 if(window.updateBag3D){window.updateBag3D();return;}
 const frontText=$("brand-text").value.trim();
 const text=previewSide==="front"?frontText||"YOUR BRAND":$("back-brand-text").value.trim()||"THANK YOU";
 $("stage").innerHTML=bagSvg(item.shape,colour,text,logoData,previewSide);
 applyBagRotation();
}
const drawSwatches=()=>{$("swatches").innerHTML=Object.keys(COLOURS).map(n=>'<button type="button" data-colour="'+SITE.esc(n)+'" aria-label="'+SITE.esc(n)+'" aria-pressed="'+(n===colour)+'" style="--c:'+COLOURS[n]+'"></button>').join("");$("quick-swatches").innerHTML=$("swatches").innerHTML;};drawSwatches();
// the same colours next to the name box, so phones need no long scroll
$("quick-swatches").addEventListener("click",e=>{const b=e.target.closest("button");if(b)$("swatches").querySelector('[data-colour="'+CSS.escape(b.dataset.colour)+'"]').click();});
$("swatches").addEventListener("click",e=>{
 const b=e.target.closest("button");if(!b)return;
 colour=b.dataset.colour;
 document.querySelectorAll("#swatches button,#quick-swatches button").forEach(x=>x.setAttribute("aria-pressed",x.dataset.colour===colour));
 drawStage();
});
$("brand-text").addEventListener("input",drawStage);
$("back-brand-text").addEventListener("input",drawStage);
$("preview-front").addEventListener("click",()=>{previewSide="front";drawStage();});
$("preview-back").addEventListener("click",()=>{previewSide="back";drawStage();});
drawStage();

const sizeKey=SITE.sizeKey;
const rateFor=(size,qty)=>SITE.rate(id,size,qty);
const rupees=n=>n?"₹"+n.toFixed(2):"—";
function drawRate(){
 const size=detailForm.elements.size.value.trim(),qty=Number(detailForm.elements.qty.value)||0,rate=rateFor(size,qty||undefined);
 const all=item.sizes.map(r=>r.bulk),rated=all.length>0;
 $("pd-rate").textContent=rate?"Approx. "+rupees(rate)+" / bag":rated&&!size?"Approx. "+rupees(Math.min(...all))+"–"+Math.max(...all).toFixed(2)+" / bag":"Price on request";
 $("pd-rate-fine").hidden=!rated;
 $("pd-total").textContent=rate&&qty?"Approx. total: ₹"+Math.round(rate*qty).toLocaleString("en-IN"):"";
 $("qty-chips").querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",Number(b.dataset.qty)===qty));
 $("size-chips").querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",sizeKey(b.dataset.size)===sizeKey(size)));
 $("pd-rate-note").textContent=rated&&!size?"Choose a size to see its rate.":"";
}
function drawTable(){
 const box=$("dcut-market-rates");box.hidden=!item.sizes.length;
 const tiers=SITE.tiers(item.sizes);
 box.innerHTML='<h2>Size-wise market rates</h2><p>Indicative rates per piece, standard non-woven, approx. 40–60 GSM.</p><div class="pd-scroll"><table><thead><tr><th>Size (inch)</th><th>GSM</th>'+tiers.map(n=>'<th>'+SITE.bags(n)+'</th>').join('')+'</tr></thead><tbody>'+item.sizes.map(r=>'<tr><td>'+[r.size.replace("x"," x "),SITE.esc(r.gsm)||"—",...tiers.map(n=>rupees(SITE.tierRate(r,n)))].join('</td><td>')+'</td></tr>').join('')+'</tbody></table></div><p class="pd-fine">Prices vary with fabric, colour, printing, size and supplier; GST and freight may be extra.</p>';
}

const detailForm=$("detail-form");
$("brand-logo").addEventListener("change",e=>{
 const file=e.target.files&&e.target.files[0];if(!file)return;
 if(!["image/png","image/jpeg","image/webp"].includes(file.type)){$("logo-status").textContent="Please upload a PNG, JPG or WEBP image.";e.target.value="";return;}
 if(file.size>3*1024*1024){$("logo-status").textContent="Please choose a logo under 3 MB.";e.target.value="";return;}
 const reader=new FileReader();
 reader.onload=()=>{logoData=String(reader.result);e.target.dataset.preview=logoData;$("logo-status").textContent="Logo added to your live preview.";drawStage();};
 reader.onerror=()=>{$("logo-status").textContent="Could not read this logo. Please try another file.";};
 reader.readAsDataURL(file);
});
$("size-preset").addEventListener("change",e=>{
 if(e.target.value&&e.target.value!=="Custom size")detailForm.elements.size.value=e.target.value;
 else if(e.target.value==="Custom size")detailForm.elements.size.value="";
 drawRate();
});
detailForm.elements.size.addEventListener("input",drawRate);
detailForm.elements.qty.addEventListener("input",drawRate);
$("qty-chips").addEventListener("click",e=>{const b=e.target.closest("button");if(b){detailForm.elements.qty.value=b.dataset.qty;drawRate();}});
$("size-chips").addEventListener("click",e=>{const b=e.target.closest("button");if(b){detailForm.elements.size.value=b.dataset.size;drawRate();}});
detailForm.addEventListener("click",e=>{
 const b=e.target.closest("[data-step]");if(!b)return;
 e.preventDefault();
 const q=detailForm.elements.qty,now=Math.max(0,Number(q.value)||0),step=Number(b.dataset.step);
 q.value=Math.max(SITE.min,(step>0?Math.floor(now/100):Math.ceil(now/100))*100+step);drawRate();
});
if(/^\d{1,2}x\d{1,2}$/.test(params.get("size")||"")){ // size chosen on a shop card
 const size=params.get("size").replace("x"," x "),preset=$("size-preset");
 detailForm.elements.size.value=size;
 const match=[...preset.options].find(o=>sizeKey(o.value)===sizeKey(size));if(match)preset.value=match.value;
}
let started=false;
SITE.onChange(()=>{
 const now=SITE.product(id);
 // a newer copy of the bag list: this bag may be new, hidden or have another shape
 if(started&&(!now||now.shape!==item.shape||(asked!==id&&SITE.product(asked)))){location.reload();return;}
 item=now||item;
 if(started){fillColours();if(!COLOURS[colour])colour=SITE.colours[0].name;drawNames();googleData();drawSwatches();drawStage();}
 started=true;drawChips();markNav();drawTable();drawRate();
});


function readCart(){try{const c=JSON.parse(localStorage.getItem("jsbp-cart"));if(Array.isArray(c))return c;}catch(err){}return [];}
function count(n){document.querySelectorAll(".count").forEach(el=>el.textContent=n);}
count(readCart().length);
let adding=false;
detailForm.addEventListener("submit",async e=>{
 e.preventDefault();if(adding)return;adding=true;
 const d=new FormData(detailForm);
 // the file the customer chose, or the logo of a saved design that was opened again
 const logo=logoData?$("brand-logo").files[0]||window.bagLogo?.():window.bagLogo?.();
 const line={id,colour,size:d.get("size").trim(),qty:Math.max(1,Math.floor(Number(d.get("qty")))||1),frontText:$("brand-text").value.trim(),backText:$("back-brand-text").value.trim(),logoUploaded:!!(logoData||logo),thumb:window.bagThumb?.(),printInk:window.bagDesign?.()?.ink||$("print-ink")?.value||"auto",printFont:$("print-font")?.value||"Arial",logoSize:Number($("logo-size")?.value)||100,notes:[window.bagDesignNote?.(),d.get("notes").trim()].filter(Boolean).join(" | "),};
 const rate=rateFor(line.size,line.qty);if(rate)line.rate=rate;
 const files=await window.OrderFiles?.save({logo,design:window.bagArtwork?.(1024)});
 if(files)line.files=files;
 adding=false;
 const cart=readCart();
 cart.push(line);
 try{localStorage.setItem("jsbp-cart",JSON.stringify(cart));}catch(err){$("detail-status").textContent="Could not save the cart. Please use Ask on WhatsApp.";return;}
 count(cart.length);
 $("detail-status").innerHTML='Added to cart. <a href="cart.html">View cart</a>';
});
$("whatsapp-action").addEventListener("click",()=>{
 const f=detailForm.elements,brand=$("brand-text").value.trim();
 const text="Enquiry: "+item.name+"\nColour: "+colour+"\nSize: "+(f.size.value.trim()||"to discuss")+"\nQuantity: "+f.qty.value+(brand?"\nFront side: "+brand:"")+"\nBack side: "+($("back-brand-text").value.trim()||"No back text specified")+(logoData?"\nLogo selected for preview (please attach it in WhatsApp)":"")+ (window.bagDesignNote?.()?"\n"+window.bagDesignNote().split(" | ").join("\n")+"\nFont: "+$("print-font").selectedOptions[0].value+"\nLogo size: "+$("logo-size").value+"%":"")+(f.notes.value.trim()?"\nNotes: "+f.notes.value.trim():"");
 window.open("https://wa.me/"+BUSINESS.whatsapp+"?text="+encodeURIComponent(text),"_blank");
});
$("sample-action").addEventListener("click",()=>{
 const size=detailForm.elements.size.value.trim();
 window.open("https://wa.me/"+BUSINESS.whatsapp+"?text="+encodeURIComponent("Sample bag request: "+item.name+"\nColour: "+colour+"\nSize: "+(size||"to discuss")+"\nPlease tell me the cost and delivery of one sample bag."),"_blank");
});
$("share-product").addEventListener("click",()=>{
 if(navigator.share)navigator.share({title:item.name,url:location.href}).catch(()=>{});
 else if(navigator.clipboard)navigator.clipboard.writeText(location.href).then(()=>{$("share-product").textContent="Link copied";});
});
const pinButton=$("check-pincode");
pinButton.addEventListener("click",()=>window.checkPin($("pincode"),pinButton,$("delivery-status")));
$("pincode").addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();pinButton.click();}});

// Finger-first 360-degree product rotation. Drag the rendered bag; no slider or reset button.

let dragStartX=0;
let dragStartRotation=0;
let isDragging=false;
function applyBagRotation(){
 if(window.setBag3DRotation){window.setBag3DRotation(bagRotation);return;}
 const svg=$("stage").querySelector("svg");
 if(svg){svg.style.transform="rotateY("+bagRotation+"deg) rotateX(2deg) translateZ(24px)";svg.style.cursor="grab";svg.style.touchAction="pan-y";}
}
$("stage").addEventListener("pointerdown",e=>{
 if(!e.target.closest("svg"))return;
 isDragging=true;dragStartX=e.clientX;dragStartRotation=bagRotation;
 const svg=$("stage").querySelector("svg");if(svg){svg.setPointerCapture(e.pointerId);svg.style.cursor="grabbing";}
});
$("stage").addEventListener("pointermove",e=>{
 if(!isDragging)return;
 bagRotation=((dragStartRotation+(e.clientX-dragStartX)*0.9)%360+360)%360;
 applyBagRotation();
});
function stopBagDrag(){isDragging=false;const svg=$("stage").querySelector("svg");if(svg)svg.style.cursor="grab";}
$("stage").addEventListener("pointerup",stopBagDrag);
$("stage").addEventListener("pointercancel",stopBagDrag);
$("stage").addEventListener("lostpointercapture",stopBagDrag);

// on phones the name and logo tools open from a button, so the rate and size come first
{const open=document.querySelector(".pd-customizer-open");
 const show=on=>{open.setAttribute("aria-expanded",on);$("customizer").classList.toggle("open",on);};
 open.addEventListener("click",()=>show(open.getAttribute("aria-expanded")!=="true"));
 // the Design tab comes straight here
 const fromTab=()=>{if(location.hash==="#customizer"){show(true);$("customizer").scrollIntoView();}};
 window.addEventListener("hashchange",fromTab);fromTab();}
