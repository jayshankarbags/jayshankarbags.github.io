/* D-Cut catalogue: selectable single/multi-colour bag with pointer drag rotation. */
(()=> {
 const cards=document.querySelectorAll("#catalogue .sizecard");
 cards.forEach((card,index)=>{
  const pair=card.querySelector(".pair");
  const figures=pair?.querySelectorAll("figure");
  const price=card.querySelector(".price");
  if(!pair||!figures?.length||!price)return;
  const figure=figures[0];
  const original=figure.querySelector("svg");
  if(!original)return;
  figures[1]?.remove();
  pair.style.gridTemplateColumns="minmax(0,1fr)";
  figure.style.maxWidth="100%";
  const add=figure.querySelector("button[data-size]");
  
  const selector=document.createElement("div");
  selector.className="dcut-colour-options";
  selector.setAttribute("role","group");
  selector.setAttribute("aria-label","Choose bag colour style");
  selector.innerHTML='<button type="button" class="dcut-colour-choice is-selected" data-mode="single" aria-pressed="true">Single Colour</button><button type="button" class="dcut-colour-choice" data-mode="two" aria-pressed="false">2 Colour</button><button type="button" class="dcut-colour-choice" data-mode="multi" aria-pressed="false">Multi Colour</button>';
  figure.insertBefore(selector,figure.firstChild);
  const viewer=document.createElement("div");
  viewer.className="dcut-rotator";
  viewer.setAttribute("role","img");
  viewer.setAttribute("aria-label","Maroon D-Cut bag; drag to rotate and view the back");
  const model=document.createElement("div");model.className="dcut-rotator-model";
  const front=document.createElement("div");front.className="dcut-bag-face dcut-bag-front";
  const back=document.createElement("div");back.className="dcut-bag-face dcut-bag-back";
  const backSvg=original.cloneNode(true);backSvg.setAttribute("aria-hidden","true");
  backSvg.querySelectorAll("text").forEach(node=>{if(node.textContent.trim()==="YOUR LOGO")node.textContent="THANK YOU";});
  front.appendChild(original);back.appendChild(backSvg);model.append(front,back);viewer.appendChild(model);
  const hint=document.createElement("small");hint.className="dcut-drag-hint";hint.textContent="Drag to rotate";
  figure.insertBefore(viewer,selector.nextSibling);figure.insertBefore(hint,viewer.nextSibling);
  const paint=svg=>{
   const bag=svg.querySelector("rect");
   if(!bag)return;
   if(selector.dataset.mode==="multi"||selector.dataset.mode==="two"){
    const id="dcut-multi-gradient-"+index+(svg===backSvg?"-back":"-front");
    let defs=svg.querySelector("defs");if(!defs){defs=document.createElementNS("http://www.w3.org/2000/svg","defs");svg.insertBefore(defs,svg.firstChild);}
    let grad=svg.querySelector("#"+id);
    if(!grad){grad=document.createElementNS("http://www.w3.org/2000/svg","linearGradient");grad.id=id;grad.setAttribute("x1","0");grad.setAttribute("y1","0");grad.setAttribute("x2","1");grad.setAttribute("y2","1");const stops=selector.dataset.mode==="two"?[["#7f1d1d","0%"],["#f59e0b","50%"],["#7f1d1d","100%"]]:[["#e11d48","0%"],["#f59e0b","25%"],["#16a34a","50%"],["#2563eb","75%"],["#9333ea","100%"]];stops.forEach(([colour,offset])=>{const stop=document.createElementNS("http://www.w3.org/2000/svg","stop");stop.setAttribute("stop-color",colour);stop.setAttribute("offset",offset);grad.appendChild(stop);});defs.appendChild(grad);}
    bag.setAttribute("fill","url(#"+id+")");
   }else bag.setAttribute("fill","#7f1d1d");
  };
  selector.dataset.mode="single";paint(original);paint(backSvg);
  const setMode=mode=>{
   selector.dataset.mode=mode;
   selector.querySelectorAll("button").forEach(b=>{const selected=b.dataset.mode===mode;b.classList.toggle("is-selected",selected);b.setAttribute("aria-pressed",String(selected));});
   paint(original);paint(backSvg);
   if(add){add.dataset.rate="";add.dataset.colour=mode==="multi"?"Multi Colour":mode==="two"?"2 Colour":"Single Colour";add.textContent="Request Quote";}
   price.textContent="Final rate on quotation · "+(mode==="multi"?"Multi Colour":mode==="two"?"2 Colour":"Single Colour");
   viewer.setAttribute("aria-label",(mode==="multi"?"Multicolour":mode==="two"?"Two-colour":"Maroon")+" D-Cut bag; drag to rotate and view the back");
  };
  selector.addEventListener("click",e=>{const b=e.target.closest("button[data-mode]");if(b)setMode(b.dataset.mode);});
  add?.addEventListener("click",()=>{const sizeText=card.querySelector("h2")?.textContent||"";const sizeInput=document.getElementById("dc-size");const printInput=document.getElementById("dc-print");const customInput=document.getElementById("dc-custom-size");if(sizeInput){const match=[...sizeInput.options].find(o=>o.textContent.replace(/\s/g,"").replace("×","x").toLowerCase().includes(sizeText.replace(/\s/g,"").replace("×","x").toLowerCase()));if(match)sizeInput.value=match.value;else{sizeInput.value="custom";if(customInput)customInput.value=sizeText.replace("inch","").trim();}sizeInput.dispatchEvent(new Event("change"));}if(printInput)printInput.value=selector.dataset.mode==="multi"?"Multi Colour":selector.dataset.mode==="two"?"2 Colour":"Single Colour";document.querySelector(".dcut-config-section")?.scrollIntoView({behavior:"smooth",block:"start"});});
  let angle=0,lastX=0,dragging=false;
  const render=()=>{model.style.transform="rotateY("+angle+"deg)";};
  viewer.addEventListener("pointerdown",event=>{
   if(event.pointerType==="mouse"&&event.button!==0)return;
   dragging=true;lastX=event.clientX;viewer.classList.add("is-dragging");viewer.setPointerCapture(event.pointerId);model.style.transition="none";
  });
  viewer.addEventListener("pointermove",event=>{if(!dragging)return;const dx=event.clientX-lastX;lastX=event.clientX;angle=(angle+dx*.85)%360;render();});
  const finish=event=>{if(!dragging)return;dragging=false;viewer.classList.remove("is-dragging");model.style.transition="transform .18s ease-out";try{if(viewer.hasPointerCapture(event.pointerId))viewer.releasePointerCapture(event.pointerId);}catch(_){}};
  viewer.addEventListener("pointerup",finish);viewer.addEventListener("pointercancel",finish);
  viewer.addEventListener("lostpointercapture",()=>{dragging=false;viewer.classList.remove("is-dragging");});
  viewer.addEventListener("keydown",event=>{if(event.key==="ArrowLeft"||event.key==="ArrowRight"){event.preventDefault();angle=(angle+(event.key==="ArrowRight"?20:-20))%360;render();}});
  viewer.tabIndex=0;render();setMode("single");
 });
})();