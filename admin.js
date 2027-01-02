(function(){
 const cfg=window.JSBP_CONFIG||{}, login=document.getElementById("login"), dashboard=document.getElementById("dashboard");
 const status=document.getElementById("login-status"), list=document.getElementById("orders-list"), warning=document.getElementById("setup-warning");
 const states=["Pending","Confirmed","Processing","Dispatched","Delivered","Cancelled"];
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const $=id=>document.getElementById(id),KEY="jsbp-admin-token";
 const money=n=>"₹"+(Math.round(n*100)/100).toLocaleString("en-IN",{maximumFractionDigits:2});
 // WhatsApp needs the country code; most customers type only 10 digits
 const waNumber=m=>{const d=String(m).replace(/\D/g,"").replace(/^0+/,"");return d.length===10?"91"+d:d;};
 let orders=[],customers=[],token="";
 const base=()=>String(cfg.apiBase||"").replace(/\/$/,"");
 function showMessage(msg){status.textContent=msg;}
 async function api(path,options={}){
  const response=await fetch(base()+path,{...options,headers:{"Content-Type":"application/json","Authorization":"Bearer "+token,...(options.headers||{})}});
  const result=await response.json().catch(()=>({error:"Invalid server response"}));
  if(!response.ok)throw new Error(result.error||"Request failed");
  return result;
 }
 // shared with admin-site.js (Products and Website tabs)
 const site=window.JSBP_ADMIN={api,esc,bagOptions:(...a)=>bagOptions(...a),siteRate:(...a)=>siteRate(...a),redrawCost:()=>{if(orders.length&&!costDirty())drawCost();},redrawOrders:()=>{if(orders.length&&!list.querySelector(".order-edit"))drawOrders();},bags:()=>SITE_DEFAULTS.products,shop:()=>SITE_DEFAULTS.shop,bagsChanged:()=>{
  const s=$("new-order").elements.product_id,now=s.value;s.innerHTML=bagOptions(now);
 }};
 const bagOptions=(now,name)=>{const bags=site.bags();return (now&&!bags.some(p=>p.id===now)?'<option value="'+esc(now)+'" selected>'+esc(name||now)+'</option>':"")+bags.map(p=>'<option value="'+esc(p.id)+'"'+(p.id===now?" selected":"")+'>'+esc(p.name)+'</option>').join("");};
 const siteRate=(id,size,qty)=>SITE.tierRate(site.bags().find(p=>p.id===id)?.sizes.find(s=>s.size===SITE.sizeKey(size)),qty);
 const costDirty=()=>[...$("cost-list").querySelectorAll(".admin-feedback")].some(p=>p.textContent==="Not saved yet.");
 const loadSite=async()=>{await Promise.all([site.loadSite?.(),site.standard?.load()]);site.redrawCost();site.bagsChanged();if(orders.length){drawDues();drawHome();}if(orders.length&&!list.querySelector(".order-edit"))drawOrders();};
 const TITLE=document.title;
 // Looks for new orders while the page is open. It only shows a notice, so typing is never interrupted.
 async function lookForNew(){
  if(document.hidden||dashboard.hidden||!token)return;
  try{
   const known=new Set(orders.map(o=>o.id)),fresh=(await api("/api/admin/orders")).orders.filter(o=>!known.has(o.id)).length;
   if(!fresh)return;
   $("new-alert").querySelector("span").textContent=fresh+(fresh===1?" new order":" new orders")+" received";$("new-alert").hidden=false;document.title="("+fresh+") "+TITLE;
  }catch(error){/* the next check tries again */}
 }
 setInterval(lookForNew,180000);
 document.addEventListener("visibilitychange",lookForNew);
 async function load(){
  $("summary").textContent="Loading orders…";
  try{
   ({orders}=await api("/api/admin/orders"));
   localStorage.setItem("jsbp-owner","1"); // visit.js does not count this device
   $("people-note").textContent="";
   try{({customers}=await api("/api/admin/customers"));}catch(error){$("people-note").textContent="Saved details could not be loaded. Press Refresh in a minute.";}
   $("summary").textContent=orders.length+(orders.length===1?" order":" orders")+" · updated "+new Date().toLocaleTimeString("en-IN",{hour:"numeric",minute:"2-digit"});
   $("pending-count").textContent=orders.filter(o=>o.status==="Pending").length;
   drawHome();drawOrders();drawCost();drawPeople();drawDues();$("new-alert").hidden=true;document.title=TITLE;
  }catch(error){$("summary").textContent="Orders could not be loaded: "+error.message;}
 }
 const day=o=>new Date(o.created_at).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"});
 const itemLine=i=>[i.product_name,i.colour,i.size,Number(i.quantity).toLocaleString("en-IN")+" bags"].map(esc).join(" · ")+printLine(i);
 // what to print, one detail per line, with the print colours shown as dots
 const printLine=i=>{const rows=[i.front_text&&"Front: "+i.front_text,i.back_text&&"Back: "+i.back_text,...String(i.notes||"").split(" | ")].filter(Boolean);
  return rows.length?'<div class="print-info">'+rows.map(t=>{const m=t.match(/^([A-Z][a-z ]{2,14}): (.+)$/s);if(!m)return "<div>"+esc(t)+"</div>";
   return "<div><b>"+esc(m[1])+":</b> "+(m[1]==="Print colours"?m[2].split(", ").map(c=>/^#[0-9a-f]{6}$/i.test(c)?'<i style="background:'+c+'"></i>'+esc(c):esc(c)).join(" "):esc(m[2]))+"</div>";}).join("")+"</div>":"";};
 // promised delivery day, compared as plain dates on the owner's own clock
 const localDay=d=>[d.getFullYear(),d.getMonth()+1,d.getDate()].map(n=>String(n).padStart(2,"0")).join("-");
 const dueDay=o=>new Date(o.deliver_by+"T00:00:00").toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"});
 const working=o=>o.status==="Confirmed"||o.status==="Processing";
 function dueNote(o){
  if(!o.deliver_by||!working(o))return "";
  const now=new Date(),next=new Date();next.setDate(now.getDate()+1);
  return o.deliver_by<localDay(now)?"Late, promised "+dueDay(o):o.deliver_by===localDay(now)?"Deliver today":o.deliver_by===localDay(next)?"Deliver tomorrow":"";
 }
 // a ready Marathi message for the order's present status; the owner still presses send
 const STATUS_TEXT={Pending:"तुमची ऑर्डर मिळाली आहे. लवकरच कॉल किंवा मेसेज करून पक्की करतो.",Confirmed:"तुमची ऑर्डर पक्की झाली आहे.",Processing:"तुमच्या बॅगचे काम सुरू झाले आहे.",Dispatched:"तुमच्या बॅग पाठवल्या आहेत.",Delivered:"तुमच्या बॅग पोहोचल्या आहेत. धन्यवाद! काही अडचण असेल तर कळवा.",Cancelled:"तुमची ऑर्डर रद्द केली आहे. काही शंका असेल तर कळवा."};
 // the part of the total the customer pays before the work starts; the server works it out in the same way for the tracking page
 function advanceDue(o){
  const c=costOf(o);if(!working(o)||!o.cost||unrated(o,c))return 0;
  return Math.max(0,Math.round((Math.round(Math.round(sums(o,c).total*100)/100*site.shop().advance/100)-c.advance)*100)/100);
 }
 function advanceLine(o){
  if(!working(o))return "";
  if(!o.cost||unrated(o,costOf(o)))return '<p class="due-note">Save the rates in Order cost. Then the customer can see and pay the advance.</p>';
  const due=advanceDue(o);
  return due?'<div class="status-row"><p><b>Advance to receive: '+money(due)+'</b>'+(site.shop().upi?"":"<br>Add your UPI ID in Website, Shop details, so customers can pay online.")+'</p><button class="btn ghost" type="button" data-paid>Mark '+money(due)+' received</button></div>':"";
 }
 // ---- design approval: the final picture goes to the customer, who approves it on the tracking page
 const canProof=o=>o.status==="Pending"||working(o),approved=o=>o.proof?.state==="approved";
 const trackUrl=o=>new URL("track.html",location.href).href.split(/[?#]/)[0]+"?order="+o.order_number;
 function proofLine(o){
  const p=o.proof;if(!p&&!canProof(o))return "";
  const text=!p?"Not added yet":approved(o)?"Approved by the customer on "+day({created_at:p.answered_at}):p.state==="change"?"The customer wants a change":"Waiting for the customer";
  const link="https://wa.me/"+waNumber(o.customer_mobile)+"?text="+encodeURIComponent(["नमस्कार "+o.customer_name+", जय शंकर बॅग प्रिंटिंग, अहिल्यानगर.","ऑर्डर "+o.order_number+" चे डिझाईन तयार आहे.","नाव, नंबर, स्पेलिंग आणि रंग तपासा आणि खालील लिंकवर मंजुरी द्या. मंजुरीनंतरच छपाई सुरू होईल.",trackUrl(o)].join("\n"));
  return '<div class="proof" data-state="'+esc(p?p.state:"none")+'"><p><b>Design approval:</b> '+esc(text)+'</p>'+(p&&p.note?'<p class="due-note">'+esc(p.note)+'</p>':"")+'<div class="proof-tools">'
   +(p?'<button class="btn ghost" type="button" data-proof-show>Show final design</button>':"")
   +(p&&p.state==="waiting"&&canProof(o)?'<a class="btn" data-proof-send href="'+esc(link)+'" target="_blank" rel="noopener">Ask for approval on WhatsApp</a>':"")
   +(canProof(o)?'<label class="btn ghost"><span>'+(p?"Change final design":"Add final design")+'</span><input type="file" accept="image/png,image/jpeg,image/webp" data-proof></label>':"")+'</div></div>';
 }
 async function addProof(o,input,note){
  const file=input.files[0];if(!file)return;
  if(approved(o)&&!confirm("The customer already approved the design. With a new design they must approve again. Go on?")){input.value="";return;}
  input.disabled=true;note.textContent="Saving the design…";
  try{
   const image=await createImageBitmap(file).catch(()=>{throw new Error("Please choose a JPG, PNG or WEBP picture.");}),k=Math.min(1,1600/Math.max(image.width,image.height)),canvas=document.createElement("canvas");
   canvas.width=Math.max(1,Math.round(image.width*k));canvas.height=Math.max(1,Math.round(image.height*k));
   const g=canvas.getContext("2d");g.fillStyle="#fff";g.fillRect(0,0,canvas.width,canvas.height);g.drawImage(image,0,0,canvas.width,canvas.height);
   await api("/api/admin/orders/"+encodeURIComponent(o.id)+"/proof",{method:"POST",body:JSON.stringify({data:canvas.toDataURL("image/jpeg",.88).split(",")[1]})});
   await load();$("summary").textContent=o.order_number+": design saved. Now ask the customer for approval.";
  }catch(error){input.disabled=false;input.value="";note.textContent="Design not saved: "+error.message;}
 }
 async function showProof(o,button){
  button.disabled=true;button.textContent="Loading…";
  try{
   const response=await fetch(base()+"/api/admin/orders/"+encodeURIComponent(o.id)+"/proof",{headers:{"Authorization":"Bearer "+token}});
   if(!response.ok)throw new Error("The design could not be loaded.");
   const img=new Image();img.src=URL.createObjectURL(await response.blob());img.alt="Final design";button.closest(".proof").append(img);button.remove();
  }catch(error){button.disabled=false;button.textContent="Try again";button.closest(".order-card").querySelector(".admin-feedback").textContent=error.message;}
 }
 function statusLink(o){
  const c=costOf(o),due=o.cost&&!unrated(o,c)&&o.status!=="Cancelled"&&o.status!=="Pending"?sums(o,c).balance:0;
  const text=["नमस्कार "+o.customer_name+", जय शंकर बॅग प्रिंटिंग, अहिल्यानगर.","ऑर्डर "+o.order_number+": "+STATUS_TEXT[o.status],o.deliver_by&&working(o)&&o.deliver_by>=localDay(new Date())?"डिलिव्हरीची तारीख: "+o.deliver_by.split("-").reverse().join("/"):"",due>0?"बाकी रक्कम: "+money(due):"",site.shop().upi&&advanceDue(o)?"अ‍ॅडव्हान्स ("+site.shop().advance+"%): "+money(advanceDue(o))+". खालील लिंकवर UPI ने भरा.":"",o.status==="Delivered"||o.status==="Cancelled"?"":"ऑर्डर कुठे आहे ते पहा: "+trackUrl(o)].filter(Boolean).join("\n");
  return "https://wa.me/"+waNumber(o.customer_mobile)+"?text="+encodeURIComponent(text);
 }
 // the customer's logo and design picture; they load only when asked for, to save mobile data
 const FILE_NAMES={logo:"Logo",design:"Design"};
 function fileLine(o,i){
  const files=(o.files||[]).filter(f=>f.item_key===i.files);
  return (files.length?'<div class="order-files"><button class="btn ghost" type="button" data-files="'+esc(i.files)+'">Show '+files.map(f=>FILE_NAMES[f.kind].toLowerCase()).join(" and ")+'</button></div>':"")
   +(i.logo&&!files.some(f=>f.kind==="logo")?'<p class="due-note">Logo was not received. Ask the customer on WhatsApp.</p>':"");
 }
 async function showFiles(o,button){
  const box=button.parentElement;button.disabled=true;button.textContent="Loading…";
  try{
   const shown=await Promise.all(o.files.filter(f=>f.item_key===button.dataset.files).map(async f=>{
    const response=await fetch(base()+"/api/admin/files/"+encodeURIComponent(f.id),{headers:{"Authorization":"Bearer "+token}});
    if(!response.ok)throw new Error("Picture could not be loaded.");
    const url=URL.createObjectURL(await response.blob()),name=o.order_number+"-"+(o.items.findIndex(i=>i.files===f.item_key)+1)+"-"+f.kind+"."+f.type.split("/")[1].replace("jpeg","jpg");
    return '<figure><img src="'+url+'" alt="'+FILE_NAMES[f.kind]+'"><figcaption><a class="btn ghost" href="'+url+'" download="'+esc(name)+'">Download '+FILE_NAMES[f.kind].toLowerCase()+'</a></figcaption></figure>';
   }));
   box.innerHTML=shown.join("");
  }catch(error){button.disabled=false;button.textContent="Try again";button.closest(".order-card").querySelector(".admin-feedback").textContent=error.message;}
 }
 function drawOrders(){
  const q=$("find").value.trim().toLowerCase(),only=$("only").value,digits=q.replace(/\D/g,"");
  const shown=orders.filter(o=>(!only||o.status===only)&&(!q||(o.order_number+" "+o.customer_name).toLowerCase().includes(q)||(digits.length>3&&String(o.customer_mobile).replace(/\D/g,"").includes(digits))));
  list.innerHTML=shown.length?shown.map(o=>{return '<article class="order-card" data-id="'+esc(o.id)+'"><div class="order-meta"><div><h3>'+esc(o.order_number)+'</h3><strong>'+esc(o.customer_name)+'</strong><p><a class="call" href="tel:'+esc(String(o.customer_mobile).replace(/[^0-9+]/g,""))+'">'+esc(o.customer_mobile)+'</a></p></div><div><span class="badge" data-s="'+esc(o.status)+'">'+esc(o.status)+'</span><p>'+esc(day(o))+'</p><p><b>'+totalText(o,costOf(o))+'</b></p>'+(dueNote(o)?'<p class="due-note">'+esc(dueNote(o))+'</p>':"")+'</div></div><p><b>Delivery:</b> '+esc(o.delivery_address)+'</p>'+emailLine(o)+(o.print_text?'<p><b>Print text:</b> '+esc(o.print_text)+'</p>':"")+'<ul class="order-items">'+o.items.map(i=>'<li>'+itemLine(i)+fileLine(o,i)+'</li>').join("")+'</ul>'+proofLine(o)+advanceLine(o)+'<div class="status-row"><label>Deliver by<input type="date" data-due min="2020-01-01" max="2099-12-31" value="'+esc(o.deliver_by||"")+'"></label><label>Update status<select data-status>'+states.map(s=>'<option '+(s===o.status?'selected':'')+'>'+s+'</option>').join("")+'</select></label><button class="btn'+(o.status==="Pending"?' ghost':'')+'" data-save type="button">Save status</button>'+(o.status==="Pending"?'<button class="btn" data-save="Confirmed" type="button">Confirm order</button>':'')+'<button class="btn ghost" data-print type="button">'+(o.status==="Pending"?"Print quotation":"Print bill")+'</button><button class="btn ghost" data-send-bill type="button">'+(o.status==="Pending"?"Send quotation on WhatsApp":"Send bill on WhatsApp")+'</button>'+(o.customer_email&&site.standard?.mail()?'<button class="btn ghost" data-email type="button">'+(o.status==="Pending"?"Email quotation":"Email bill")+'</button>':'')+'<button class="btn ghost" data-job type="button">Print job sheet</button><a class="btn ghost" data-status-link href="'+esc(statusLink(o))+'" target="_blank" rel="noopener">Send status</a><button class="btn ghost" data-edit type="button">Edit order</button><button class="btn danger-btn" data-delete type="button">Delete order</button></div><p class="admin-feedback" role="status"></p></article>';}).join(""):"<p>"+(orders.length?(only==="Pending"&&!q?"No pending orders. All orders are confirmed.":"No orders match your search."):"No orders yet.")+"</p>";
 }
 list.addEventListener("change",e=>{if(e.target.matches("[data-proof]")){const card=e.target.closest(".order-card");addProof(orders.find(o=>o.id===card.dataset.id),e.target,card.querySelector(".admin-feedback"));}});
 // ---- change or delete an order
 const editRow=(i,n)=>'<fieldset class="edit-item" data-was="'+n+'"><legend>Bag</legend><div class="fields"><label>Bag type<select name="product_id">'+bagOptions(i.product_id,i.product_name)+'</select></label><label>Size (inch)<input name="size" maxlength="40" value="'+esc(i.size)+'" required></label><label>Colour<input name="colour" maxlength="40" value="'+esc(i.colour)+'" required></label><label>Quantity<input name="quantity" type="number" min="1" max="1000000" step="1" inputmode="numeric" value="'+esc(i.quantity)+'" required></label><label>Front print<input name="front_text" maxlength="200" value="'+esc(i.front_text||"")+'"></label><label>Back print<input name="back_text" maxlength="200" value="'+esc(i.back_text||"")+'"></label><label class="wide">Notes<input name="notes" maxlength="1000" value="'+esc(i.notes||"")+'"></label></div><button class="link-danger" type="button" data-bag-delete>Delete this bag</button></fieldset>';
 function editOrder(card){
  const o=orders.find(x=>x.id===card.dataset.id);
  card.innerHTML='<form class="order-edit"><h3>Edit '+esc(o.order_number)+'</h3><div class="fields"><label>Customer name<input name="customer_name" minlength="2" maxlength="100" value="'+esc(o.customer_name)+'" required></label><label>Mobile number<input name="customer_mobile" type="tel" maxlength="20" value="'+esc(o.customer_mobile)+'" required></label><label class="wide">Email (optional)<input name="customer_email" type="email" maxlength="120" value="'+esc(o.customer_email||"")+'"></label><label class="wide">Address<input name="delivery_address" minlength="5" maxlength="1000" value="'+esc(o.delivery_address)+'" required></label><label class="wide">Text to print<input name="print_text" maxlength="1000" value="'+esc(o.print_text)+'"></label></div><div class="edit-items">'+o.items.map(editRow).join("")+'</div><button class="btn ghost" type="button" data-bag-add>+ Add a bag</button><div class="status-row"><button class="btn">Save order</button><button class="btn ghost" type="button" data-cancel>Cancel</button></div><p class="admin-note">Change rates and payments in Order cost.</p><p class="admin-feedback" role="status"></p></form>';
  card.querySelector("input").focus({preventScroll:true});card.scrollIntoView({block:"start"});
 }
 list.addEventListener("submit",async e=>{
  e.preventDefault();const f=e.target,card=f.closest(".order-card"),o=orders.find(x=>x.id===card.dataset.id),old=costOf(o),note=f.querySelector(".admin-feedback"),b=f.querySelector(".status-row .btn"),d=new FormData(f);
  const items=[],rates=[];
  f.querySelectorAll(".edit-item").forEach(row=>{
   const v=n=>row.querySelector('[name="'+n+'"]').value.trim(),was=o.items[row.dataset.was],type=row.querySelector("select");
   const item={...was,product_id:type.value,product_name:type.selectedOptions[0].text,size:v("size"),colour:v("colour"),quantity:Number(v("quantity")),front_text:v("front_text"),back_text:v("back_text"),notes:v("notes")};
   // another bag or size gets today's website rate; a rate the owner saved stays until it is changed in Order cost
   if(!was||was.product_id!==item.product_id||SITE.sizeKey(was.size)!==SITE.sizeKey(item.size))item.rate=siteRate(item.product_id,item.size,item.quantity);
   items.push(item);rates.push(was&&o.cost?old.rates[row.dataset.was]||0:Number(item.rate)||0);
  });
  if(!items.length){note.textContent="Keep at least one bag, or delete the order.";return;}
  b.disabled=true;note.textContent="Saving…";
  try{await api("/api/admin/orders/"+encodeURIComponent(o.id)+"/details",{method:"PATCH",body:JSON.stringify({customer_name:d.get("customer_name").trim(),customer_mobile:d.get("customer_mobile").trim(),customer_email:d.get("customer_email").trim(),delivery_address:d.get("delivery_address").trim(),print_text:d.get("print_text").trim(),items,rates})});await load();$("summary").textContent=o.order_number+" is saved.";list.querySelector('[data-id="'+o.id+'"]')?.scrollIntoView({block:"center"});}
  catch(error){note.textContent="Not saved: "+error.message;b.disabled=false;}
 });
 list.addEventListener("click",async e=>{
  const card=e.target.closest(".order-card");if(!card)return;const hit=s=>e.target.closest("["+s+"]");
  if(hit("data-files"))showFiles(orders.find(x=>x.id===card.dataset.id),hit("data-files"));
  else if(hit("data-proof-show"))showProof(orders.find(x=>x.id===card.dataset.id),hit("data-proof-show"));
  else if(hit("data-paid")){
   const o=orders.find(x=>x.id===card.dataset.id),c=costOf(o),due=advanceDue(o);
   if(!confirm("Is "+money(due)+" from "+o.customer_name+" in your bank account? Check your bank or UPI app, not only the screenshot."))return;
   try{await api("/api/admin/orders/"+encodeURIComponent(o.id)+"/cost",{method:"PATCH",body:JSON.stringify({...c,advance:c.advance+due})});await load();$("summary").textContent=o.order_number+": "+money(due)+" received.";}
   catch(error){card.querySelector(".admin-feedback").textContent="Not saved: "+error.message;}
  }
  else if(hit("data-edit"))editOrder(card);
  else if(hit("data-cancel"))drawOrders();
  else if(hit("data-bag-add")){card.querySelector(".edit-items").insertAdjacentHTML("beforeend",editRow({product_id:"d-cut",size:"",colour:"",quantity:""},-1));card.querySelector(".edit-item:last-child select").focus();}
  else if(hit("data-bag-delete"))e.target.closest(".edit-item").remove();
  else if(hit("data-delete")){
   const o=orders.find(x=>x.id===card.dataset.id);
   if(!confirm("Delete order "+o.order_number+" of "+o.customer_name+" for ever? It cannot be brought back."))return;
   try{await removeOrder(o);await load();$("summary").textContent=o.order_number+" is deleted.";}
   catch(error){card.querySelector(".admin-feedback").textContent="Not deleted: "+error.message;}
  }
 });
 const removeOrder=o=>api("/api/admin/orders/"+encodeURIComponent(o.id)+"/remove",{method:"POST",body:JSON.stringify({order_number:o.order_number})});
 // cost = saved figures; before the first save, rates come from the website price the customer saw
 const costOf=o=>({other:0,discount:0,advance:0,expense:0,rates:(o.items||[]).map(i=>Number(i.rate)||site.standard?.rate(i.product_id,i.size,Number(i.quantity))||0),...(o.cost||{})});
 function sums(o,c){const total=o.items.reduce((t,i,n)=>t+(c.rates[n]||0)*Number(i.quantity),0)+c.other-c.discount;return {total,balance:total-c.advance,profit:total-c.expense};}
 // bags whose rate is not decided yet must not look like ₹0
 const unrated=(o,c)=>o.items.filter((i,n)=>!(c.rates[n]>0)).length;
 const totalText=(o,c)=>{const t=sums(o,c).total,n=unrated(o,c);return !n?money(t):t>0?money(t)+" + rate to decide":"Rate to decide";};
 const saveCsv=(name,rows)=>{
  // a leading quote stops spreadsheet apps from running customer text as a formula
  const cell=v=>{let s=String(v??"");if(typeof v!=="number"&&/^[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';};
  const a=document.createElement("a");a.href=URL.createObjectURL(new Blob(["\ufeff"+rows.map(r=>r.map(cell).join(",")).join("\r\n")],{type:"text/csv"}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
 };
 const live=list=>list.filter(o=>o.status!=="Cancelled");
 const inPeriod=()=>{const p=$("period").value,now=new Date();const from=p==="all"?0:p==="month"?+new Date(now.getFullYear(),now.getMonth(),1):now-90*864e5;return orders.filter(o=>+new Date(o.created_at)>=from);};
 const short=n=>n>=1e7?"₹"+(n/1e7).toFixed(1).replace(/\.0$/,"")+"Cr":n>=1e5?"₹"+(n/1e5).toFixed(1).replace(/\.0$/,"")+"L":n>=1e4?"₹"+(n/1e3).toFixed(1).replace(/\.0$/,"")+"K":money(Math.round(n));
 function bars(id,rows){const max=Math.max(...rows.map(r=>r[1]),1);$(id).innerHTML=rows.length?rows.map(([k,v])=>'<li><span>'+esc(k)+'</span><span class="track"><i style="width:'+(v/max*75).toFixed(1)+'%"></i><b>'+v.toLocaleString("en-IN")+'</b></span></li>').join(""):"<li>No orders in this period.</li>";}
 function drawHome(){
  const all=inPeriod(),use=live(all),t={total:0,advance:0,balance:0,profit:0,costed:0};
  use.forEach(o=>{const c=costOf(o),s=sums(o,c);t.total+=s.total;t.advance+=c.advance;t.balance+=s.balance;if(o.cost&&c.expense>0&&!unrated(o,c)){t.profit+=s.profit;t.costed++;}});
  const pending=all.filter(o=>o.status==="Pending").length,open=use.filter(o=>unrated(o,costOf(o))).length;
  $("kpis").innerHTML=[["Orders",use.length,pending+" pending"],["Order value",money(t.total),open?open+(open===1?" order needs":" orders need")+" a rate, not counted fully":"Website estimate until you save the cost"],["Received",money(t.advance),"From Order cost"],["Balance to collect",money(t.balance),"Order value minus received"],["Profit",t.costed?money(t.profit):"—",t.costed?"From "+t.costed+" of "+use.length+" orders with your cost":"Enter your cost in Order cost"]].map(([k,v,n])=>"<div><span>"+k+"</span><b>"+v+"</b><small>"+n+"</small></div>").join("");
  drawMonths();
  const bags={};use.forEach(o=>o.items.forEach(i=>{const k=i.product_name+" "+i.size;bags[k]=(bags[k]||0)+Number(i.quantity);}));
  bars("top-bags",Object.entries(bags).sort((a,b)=>b[1]-a[1]).slice(0,6));
  bars("by-status",all.length?states.map(s=>[s,all.filter(o=>o.status===s).length]):[]);
  // promised for today, tomorrow or already late come first; then, oldest first: new orders to confirm, then delivered orders with money due
  const urgent=orders.filter(dueNote).sort((a,b)=>a.deliver_by<b.deliver_by?-1:1).map(o=>[o,dueNote(o),0]);
  const todo=urgent.concat([...orders].reverse().flatMap(o=>{const b=sums(o,costOf(o)).balance;return canProof(o)&&o.proof?.state==="change"?[[o,"Design change: "+o.proof.note,0]]:o.status==="Confirmed"&&approved(o)?[[o,"Design approved, start the work",0]]:o.status==="Pending"?[[o,"New order, confirm it",0]]:o.status==="Delivered"&&o.cost&&dueNow(o)>0?[[o,"Delivered, "+money(b)+" due",b]]:[];}));
  const quiet=allPeople().filter(p=>p.remind).length;
  $("todo").innerHTML=(quiet?'<li><div><b>'+quiet+(quiet===1?" customer has":" customers have")+' not ordered for 3 months</b><small>Send a reminder</small></div><button class="btn ghost" type="button" data-quiet>Show</button></li>':"")+(todo.length?todo.slice(0,6).map(([o,why,due])=>{const text="Namaskar "+o.customer_name+", Jay Shankar Bag Printing. We have received your order "+o.order_number+".";return '<li><div><b>'+esc(o.customer_name)+'</b><small>'+esc(why)+' · '+esc(day(o))+'</small></div><a class="btn ghost" target="_blank" rel="noopener" href="'+esc(due?payLink(o):working(o)?statusLink(o):"https://wa.me/"+waNumber(o.customer_mobile)+"?text="+encodeURIComponent(text))+'">WhatsApp</a></li>';}).join("")+(todo.length>6?"<li><small>And "+(todo.length-6)+" more in Orders</small></li>":""):quiet?"":"<li>Nothing is waiting. All clear.</li>");
 }
 function drawMonths(){
  const now=new Date(),rows=[5,4,3,2,1,0].map(n=>{const d=new Date(now.getFullYear(),now.getMonth()-n,1),mine=live(orders).filter(o=>{const x=new Date(o.created_at);return x.getFullYear()===d.getFullYear()&&x.getMonth()===d.getMonth();});return {name:d.toLocaleDateString("en-IN",{month:"short"}),year:d.getFullYear(),count:mine.length,value:mine.reduce((t,o)=>t+sums(o,costOf(o)).total,0)};});
  const W=$("month-chart").clientWidth||600,H=230,base=196,top=26,max=Math.max(...rows.map(r=>r.value),1),slot=W/6;
  $("month-chart").innerHTML='<svg viewBox="0 0 '+W+' '+H+'" role="group" aria-label="Order value by month"><line x1="0" x2="'+W+'" y1="'+base+'" y2="'+base+'" stroke="#d9d2bd"/>'+rows.map((r,i)=>{const x=slot*i+slot/2,h=r.value/max*(base-top),y=base-h,q=Math.min(4,h);return '<g tabindex="0" data-i="'+i+'" role="img" aria-label="'+r.name+" "+r.year+": "+money(r.value)+", "+r.count+' orders"><rect class="hit" x="'+slot*i+'" y="0" width="'+slot+'" height="'+H+'"/>'+(h>0?'<path class="bar" fill="#2f7d4f" d="M'+(x-12)+" "+base+"V"+(y+q)+"q0 "+-q+" "+q+" "+-q+"H"+(x+12-q)+"q"+q+" 0 "+q+" "+q+"V"+base+'Z"/>':"")+'<text class="cap" x="'+x+'" y="'+(y-8)+'" text-anchor="middle">'+(r.value?short(r.value):"0")+'</text><text x="'+x+'" y="'+(base+20)+'" text-anchor="middle">'+r.name+'</text></g>';}).join("")+'</svg><div class="tip" hidden></div>';
  $("month-table").innerHTML='<table><tr><th>Month</th><th class="num">Orders</th><th class="num">Order value</th></tr>'+rows.map(r=>'<tr><td>'+r.name+" "+r.year+'</td><td class="num">'+r.count+'</td><td class="num">'+money(r.value)+'</td></tr>').join("")+'</table>';
  const tip=$("month-chart").querySelector(".tip");
  $("month-chart").querySelectorAll("g").forEach(g=>{const r=rows[g.dataset.i],on=()=>{tip.textContent=r.name+" "+r.year+": "+money(r.value)+" · "+r.count+(r.count===1?" order":" orders");tip.hidden=false;const box=$("month-chart").getBoundingClientRect(),c=g.querySelector(".cap").getBoundingClientRect(),half=tip.offsetWidth/2;tip.style.left=Math.min(box.width-half,Math.max(half,c.left+c.width/2-box.left))+"px";tip.style.top=(c.top-box.top-6)+"px";},off=()=>{tip.hidden=true;};g.addEventListener("pointerenter",on);g.addEventListener("focus",on);g.addEventListener("pointerleave",off);g.addEventListener("blur",off);});
 }
 // drawn at the real width, so the labels stay readable on phones
 let chartWidth=0;
 new ResizeObserver(()=>{const w=$("month-chart").clientWidth;if(w&&w!==chartWidth){chartWidth=w;if(orders.length)drawMonths();}}).observe($("month-chart"));
 // ---- customers: every order customer, plus the details and people the owner adds
 const DAY=864e5,QUIET=90;
 const BUSINESS_TYPES=["Cloth & garment","Sweets & bakery","Grocery","Medical","Hotel & restaurant","Wedding & events","Other"];
 function allPeople(){
  const people=new Map();
  const get=k=>{if(!people.has(k))people.set(k,{key:k,name:"",shop:"",business:"",town:"",note:"",no_messages:false,saved:false,orders:[],total:0,balance:0,open:0});return people.get(k);};
  live(orders).forEach(o=>{const p=get(waNumber(o.customer_mobile)),c=costOf(o),s=sums(o,c);p.orders.push(o);p.total+=s.total;p.balance+=s.balance;p.open+=unrated(o,c)?1:0;p.name=p.name||o.customer_name;});
  customers.forEach(c=>{const p=get(c.mobile),name=c.name||p.name;Object.assign(p,c,{name,saved:true});});
  people.forEach(p=>{
   p.last=p.orders[0]; // newest first
   const days=p.last?(Date.now()-new Date(p.last.created_at))/DAY:0;
   p.group=!p.last?"No order yet":days>QUIET?"Quiet":p.orders.length>1?"Regular":"New";
   p.remind=p.group==="Quiet"&&!p.no_messages&&!(p.reminded_at&&Date.now()-new Date(p.reminded_at)<30*DAY);
  });
  return [...people.values()].sort((a,b)=>new Date(b.last?.created_at||b.created_at)-new Date(a.last?.created_at||a.created_at));
 }
 const showMobile=k=>k.length===12&&k.startsWith("91")?k.slice(2,7)+" "+k.slice(7):"+"+k;
 const GROUPS=["All","New","Regular","Quiet","No order yet","Balance due"];
 let group="All",openPeople=new Set();
 const inGroup=(p,g)=>g==="All"||(g==="Balance due"?p.balance>0:p.group===g);
 function shownPeople(){
  const q=$("people-find").value.trim().toLowerCase(),digits=q.replace(/\D/g,""),biz=$("people-business").value;
  return allPeople().filter(p=>inGroup(p,group)&&(!biz||p.business===biz)&&(!q||[p.name,p.shop,p.town,p.note,p.business].join(" ").toLowerCase().includes(q)||(digits.length>3&&p.key.includes(digits))));
 }
 const bizOptions=now=>'<option value="">Choose</option>'+BUSINESS_TYPES.map(b=>'<option value="'+esc(b)+'"'+(b===now?" selected":"")+'>'+esc(b)+'</option>').join("");
 const personFields=p=>'<label>Customer name<input name="name" maxlength="100" value="'+esc(p.name)+'"></label><label>Shop name<input name="shop" maxlength="100" value="'+esc(p.shop)+'"></label><label>Business<select name="business">'+bizOptions(p.business)+'</select></label><label>Town / village<input name="town" maxlength="100" value="'+esc(p.town)+'"></label><label class="wide">Your note<textarea name="note" rows="2" maxlength="1000">'+esc(p.note)+'</textarea></label><label class="wide keep"><input name="no_messages" type="checkbox"'+(p.no_messages?" checked":"")+'>Does not want offers or reminders</label>';
 function reminderLink(p){
  const i=p.last.items[0],what=i?" ("+i.product_name+", "+i.size+", "+i.quantity+" नग)":"";
  const text="नमस्कार "+p.name+", जय शंकर बॅग प्रिंटिंग, अहिल्यानगर.\nतुमची मागची ऑर्डर "+new Date(p.last.created_at).toLocaleDateString("mr-IN-u-nu-latn",{day:"numeric",month:"long",year:"numeric"})+" ची होती"+what+".\nपुन्हा बॅग हव्या असतील तर कळवा.\nअसे मेसेज नको असतील तर \"नको\" असे कळवा.";
  return "https://wa.me/"+p.key+"?text="+encodeURIComponent(text);
 }
 function personCard(p){
  const facts=[p.shop&&p.name?p.name:"",p.business,p.town].filter(Boolean).map(esc).join(" · ");
  const value=p.open?(p.total>0?money(p.total)+" + rate to decide":"Rate to decide"):money(p.total);
  return '<article class="order-card person" data-key="'+esc(p.key)+'"><div class="order-meta"><div><h3>'+esc(p.shop||p.name||"Customer")+'</h3>'+(facts?"<p>"+facts+"</p>":"")+'<p><a class="call" href="tel:+'+esc(p.key)+'">'+esc(showMobile(p.key))+'</a></p></div><div><span class="badge" data-g="'+esc(p.group)+'">'+esc(p.group)+'</span></div></div>'
   +(p.note?'<p class="person-note">'+esc(p.note)+'</p>':"")+(p.no_messages?'<p><b>No offers or reminders</b></p>':"")
   +(p.last?'<dl class="facts"><div><dt>Orders</dt><dd>'+p.orders.length+'</dd></div><div><dt>Order value</dt><dd>'+value+'</dd></div><div><dt>Balance</dt><dd>'+(p.open&&!p.balance?"—":money(p.balance))+'</dd></div><div><dt>Last order</dt><dd>'+esc(day(p.last))+'</dd></div></dl>':"")
   +'<div class="status-row"><a class="btn ghost" target="_blank" rel="noopener" href="https://wa.me/'+esc(p.key)+'">WhatsApp</a>'+(p.remind?'<a class="btn" data-remind target="_blank" rel="noopener" href="'+esc(reminderLink(p))+'">Send reminder</a>':"")+'<button class="btn ghost" type="button" data-order>New order</button></div>'
   +(p.reminded_at?'<p><small>Last reminder: '+esc(day({created_at:p.reminded_at}))+'</small></p>':"")
   +'<details'+(openPeople.has(p.key)?" open":"")+'><summary>Details and orders</summary>'
   +(p.orders.length?'<h4>Orders</h4><ul class="person-orders">'+p.orders.map(o=>'<li><b>'+esc(day(o))+'</b> · '+esc(o.order_number)+' · '+esc(o.status)+' · '+totalText(o,costOf(o))+'<ul class="order-items">'+o.items.map(i=>"<li>"+itemLine(i)+"</li>").join("")+'</ul></li>').join("")+'</ul>':"")
   +'<form class="person-form"><h4>Edit details</h4><div class="fields">'+personFields(p)+'</div><div class="status-row"><button class="btn">Save details</button>'+'<button class="btn danger-btn" type="button" data-remove>Delete customer</button>'+'</div><p class="admin-feedback" role="status"></p></form></details></article>';
 }
 function drawPeople(){
  const all=allPeople(),shown=shownPeople();
  $("people-groups").innerHTML=GROUPS.map(g=>'<button type="button" data-group="'+g+'" aria-pressed="'+(g===group)+'">'+g+" ("+all.filter(p=>inGroup(p,g)).length+")</button>").join("");
  $("people").innerHTML=shown.length?shown.map(personCard).join(""):"<p>"+(all.length?"No customers here.":"No customers yet. Add one above, or they appear with their first order.")+"</p>";
 }
 const keepCustomer=c=>{customers=[c,...customers.filter(x=>x.mobile!==c.mobile)];};
 const formData=f=>({...Object.fromEntries(new FormData(f)),no_messages:f.elements.no_messages.checked});
 $("people-business").insertAdjacentHTML("beforeend",BUSINESS_TYPES.map(b=>"<option>"+esc(b)+"</option>").join(""));
 $("add-person").querySelector(".fields").insertAdjacentHTML("beforeend",personFields({name:"",shop:"",business:"",town:"",note:""}));
 $("people-find").addEventListener("input",drawPeople);$("people-business").addEventListener("change",drawPeople);
 $("people-groups").addEventListener("click",e=>{const b=e.target.closest("[data-group]");if(b){group=b.dataset.group;drawPeople();$("people-groups").querySelector('[aria-pressed="true"]').focus();}});
 $("people-csv").addEventListener("click",()=>saveCsv("jay-shankar-customers.csv",[["Name","Shop","Mobile","Business","Town","Group","Orders","Order value","Balance","Last order","Note","No messages"],...shownPeople().map(p=>[p.name,p.shop,p.key,p.business,p.town,p.group,p.orders.length,p.total,p.balance,p.last?day(p.last):"",p.note,p.no_messages?"Yes":""])]));
 $("add-person").addEventListener("submit",async e=>{
  e.preventDefault();const f=e.target,b=f.querySelector("button"),note=$("add-status"),d=formData(f);
  const known=allPeople().find(p=>p.key===waNumber(d.mobile));
  if(known){group="All";$("people-business").value="";$("people-find").value=waNumber(d.mobile);drawPeople();note.textContent="This number is already in your list. It is shown below.";return;}
  b.disabled=true;note.textContent="Saving…";
  try{const {customer}=await api("/api/admin/customers",{method:"POST",body:JSON.stringify({...d,create:true})});keepCustomer(customer);f.reset();group="All";$("people-find").value="";$("people-business").value="";drawPeople();note.textContent="Customer saved.";}
  catch(error){note.textContent="Not saved: "+error.message;}
  finally{b.disabled=false;}
 });
 $("people").addEventListener("toggle",e=>{const c=e.target.closest(".person");if(c)openPeople[e.target.open?"add":"delete"](c.dataset.key);},true);
 $("people").addEventListener("submit",async e=>{
  e.preventDefault();const f=e.target,key=f.closest(".person").dataset.key,b=f.querySelector("button"),note=f.querySelector(".admin-feedback");b.disabled=true;note.textContent="Saving…";
  try{const {customer}=await api("/api/admin/customers",{method:"POST",body:JSON.stringify({...formData(f),mobile:key})});keepCustomer(customer);drawPeople();const again=$("people").querySelector('[data-key="'+key+'"] .admin-feedback');if(again)again.textContent="Details saved.";}
  catch(error){note.textContent="Not saved: "+error.message;b.disabled=false;}
 });
 $("people").addEventListener("click",async e=>{
  const card=e.target.closest(".person");if(!card)return;const p=allPeople().find(x=>x.key===card.dataset.key);
  if(e.target.closest("[data-remind]")){ // the link opens WhatsApp; only the date is kept here
   try{const {customer}=await api("/api/admin/customers/reminded",{method:"POST",body:JSON.stringify({mobile:p.key,name:p.name})});keepCustomer(customer);drawPeople();drawHome();}catch(error){$("people-note").textContent="Reminder date was not saved: "+error.message;}
  }else if(e.target.closest("[data-order]")){
   const f=$("new-order");f.reset();f.elements.customer_name.value=p.name||p.shop;f.elements.customer_mobile.value=p.key.length===12&&p.key.startsWith("91")?p.key.slice(2):p.key;f.elements.delivery_address.value=p.last?.delivery_address||p.town;draftId="";$("new-status").textContent="";$("tab-new").click();scrollTo(0,0);
  }else if(e.target.closest("[data-remove]")){
   // a customer comes back while an order has the same number, so the orders go too
   const mine=orders.filter(o=>waNumber(o.customer_mobile)===p.key),n=mine.length;
   if(!confirm("Delete "+(p.shop||p.name)+(n?" and "+(n===1?"their 1 order":"all "+n+" of their orders")+" for ever? This cannot be brought back.":" from your customer list?")))return;
   try{for(const o of mine)await removeOrder(o);if(p.saved)await api("/api/admin/customers/remove",{method:"POST",body:JSON.stringify({mobile:p.key})});await load();$("people-note").textContent="Customer deleted.";}
   catch(error){card.querySelector(".admin-feedback").textContent="Not deleted: "+error.message;}
  }
 });
 $("todo").addEventListener("click",e=>{if(e.target.closest("[data-quiet]")){group="Quiet";$("people-find").value="";$("people-business").value="";drawPeople();$("tab-people").click();}});
 function downloadCsv(){
  const rows=[["Order","Date","Status","Customer","Mobile","Address","Bags","Print text","Order value","Received","Balance","Your cost","Deliver by"],...orders.map(o=>{const c=costOf(o),s=sums(o,c);return [o.order_number,day(o),o.status,o.customer_name,o.customer_mobile,o.delivery_address,o.items.map(i=>[i.product_name,i.colour,i.size,i.quantity].join(" ")).join("; "),o.print_text,s.total,c.advance,s.balance,c.expense,o.deliver_by||""];})];
  saveCsv("jay-shankar-orders.csv",rows);
 }
 // ---- website visitors: daily totals, loaded when the tab is opened
 const PAGE_NAMES={index:"Home",products:"Shop",product:"Bag page",catalogue:"Catalogue",printing:"Printing",calculator:"Rate calculator",cart:"Cart",track:"Track order",contact:"Contact",about:"About",menu:"Menu",account:"You",privacy:"Privacy","bag-printing-marathi":"Marathi page","bag-viewer":"3D viewer","cloth-shop-bags":"Cloth shop bags","medical-shop-bags":"Medical shop bags","sweet-shop-bags":"Sweet shop bags","grocery-shop-bags":"Grocery shop bags","wedding-gift-bags":"Wedding gift bags"};
 const FROM_NAMES={direct:"Direct or WhatsApp",google:"Google",facebook:"Facebook",instagram:"Instagram",whatsapp:"WhatsApp Web",other:"Other websites"};
 const bagName=key=>{const [id,size]=key.split(" ");return (site.bags().find(p=>p.id===id)?.name||id)+(size?" "+size:"");};
 async function drawVisits(){
  const note=$("visits-note");note.textContent="Loading visitors…";
  try{
   const {visits}=await api("/api/admin/visits"),sum=(kind,days)=>visits.filter(v=>v.kind===kind&&v.ago<days).reduce((t,v)=>t+v.count,0);
   const top=(kind,name,max)=>{const t={};visits.filter(v=>v.kind===kind).forEach(v=>{const k=name(v.name);t[k]=(t[k]||0)+v.count;});return Object.entries(t).sort((a,b)=>b[1]-a[1]).slice(0,max);};
   const recent=orders.filter(o=>o.status!=="Cancelled"&&Date.now()-new Date(o.created_at)<30*864e5).length;
   $("visits-sums").innerHTML=[["Visitors today",sum("from",1),sum("page",1)+" pages viewed"],["Last 7 days",sum("from",7),sum("page",7)+" pages viewed"],["Last 30 days",sum("from",30),sum("page",30)+" pages viewed"],["Cart opened",visits.filter(v=>v.kind==="page"&&v.name==="cart").reduce((t,v)=>t+v.count,0),"Last 30 days"],["Orders",recent,"Last 30 days"]].map(([k,v,n])=>"<div><span>"+k+"</span><b>"+v.toLocaleString("en-IN")+"</b><small>"+n+"</small></div>").join("");
   bars("visits-days",Array.from({length:14},(_,ago)=>[ago===0?"Today":ago===1?"Yesterday":new Date(Date.now()-ago*864e5).toLocaleDateString("en-IN",{timeZone:"Asia/Kolkata",day:"numeric",month:"short"}),visits.filter(v=>v.kind==="from"&&v.ago===ago).reduce((t,v)=>t+v.count,0)]));
   for(const [id,rows] of [["visits-bags",top("bag",bagName,8)],["visits-from",top("from",n=>FROM_NAMES[n]||n,6)],["visits-pages",top("page",n=>PAGE_NAMES[n]||n,8)]]){if(rows.length)bars(id,rows);else $(id).innerHTML="<li>No visits yet.</li>";}
   note.textContent="";
  }catch(error){note.textContent=error.message;}
 }
 // ---- payments: who still has to pay, oldest order first
 const sentOut=o=>o.status==="Dispatched"||o.status==="Delivered";
 const dueNow=o=>!o.cost||unrated(o,costOf(o))?0:sentOut(o)?Math.max(0,Math.round(sums(o,costOf(o)).balance*100)/100):advanceDue(o);
 function payLink(o){
  const upi=site.shop().upi,text=["नमस्कार "+o.customer_name+", जय शंकर बॅग प्रिंटिंग, अहिल्यानगर.","ऑर्डर "+o.order_number+": "+(sentOut(o)?"बाकी रक्कम ":"अ‍ॅडव्हान्स ")+money(dueNow(o))+" भरायची आठवण.",upi?"खालील लिंकवर QR कोड आणि UPI ID आहे:\n"+trackUrl(o):"कृपया सोयीनुसार लवकर भरा.","पैसे आधीच भरले असतील तर कृपया कळवा. धन्यवाद."].join("\n");
  return "https://wa.me/"+waNumber(o.customer_mobile)+"?text="+encodeURIComponent(text);
 }
 function drawDues(){
  // a payment that is being typed in is not wiped
  if($("dues-list").contains(document.activeElement)&&document.activeElement.value)return;
  const due=orders.filter(o=>dueNow(o)>0).sort((a,b)=>sentOut(b)-sentOut(a)||new Date(a.created_at)-new Date(b.created_at)),open=orders.filter(o=>sentOut(o)&&(!o.cost||unrated(o,costOf(o))));
  const box=(name,list)=>"<div><span>"+name+"</span><b>"+money(list.reduce((t,o)=>t+dueNow(o),0))+"</b><small>"+list.length+(list.length===1?" order":" orders")+"</small></div>";
  $("dues-count").textContent=due.length;$("dues-sums").innerHTML=box("Balance to collect now",due.filter(sentOut))+box("Advance to collect",due.filter(o=>!sentOut(o)));
  $("dues-list").innerHTML=(open.length?'<p class="due-note">Save the rates in Order cost to know the balance: '+open.map(o=>esc(o.customer_name+" ("+o.order_number+")")).join(", ")+'</p>':"")
   +(due.map(o=>{const c=costOf(o),s=sums(o,c),fresh=o.reminded_at&&Date.now()-new Date(o.reminded_at)<3*864e5;
    return '<article class="order-card" data-id="'+esc(o.id)+'"><div class="order-meta"><div><h3>'+esc(o.customer_name)+'</h3><p><a class="call" href="tel:'+esc(String(o.customer_mobile).replace(/[^0-9+]/g,""))+'">'+esc(o.customer_mobile)+'</a></p><p>'+esc(o.order_number)+' · '+esc(day(o))+'</p></div><div><span class="badge" data-s="'+esc(o.status)+'">'+esc(o.status)+'</span><p><b>'+(sentOut(o)?"Balance ":"Advance ")+money(dueNow(o))+'</b></p></div></div><p>Total '+money(s.total)+' · Received '+money(c.advance)+'</p>'
     +'<div class="status-row"><a class="btn'+(fresh?" ghost":"")+'" data-due-remind target="_blank" rel="noopener" href="'+esc(payLink(o))+'">'+(fresh?"Remind again":"Remind on WhatsApp")+'</a><button class="btn ghost" type="button" data-send-bill>Send bill on WhatsApp</button></div><form class="status-row due-pay"><label>Money received ₹<input name="amount" type="number" inputmode="decimal" min="0.01" max="'+Math.max(0,Math.round(s.balance*100)/100)+'" step="0.01" placeholder="'+dueNow(o)+'" required></label><button class="btn ghost">Save payment</button></form>'
     +(o.reminded_at?'<p><small>Last reminder: '+esc(day({created_at:o.reminded_at}))+'</small></p>':"")+'<p class="admin-feedback" role="status"></p></article>';}).join("")||(open.length?"":"<p>No payments to collect now.</p>"));
 }
 $("dues-list").addEventListener("click",async e=>{
  const card=e.target.closest(".order-card");if(!card)return;const o=orders.find(x=>x.id===card.dataset.id);
  if(e.target.closest("[data-send-bill]"))sendBill(o,card.querySelector(".admin-feedback"));
  else if(e.target.closest("[data-due-remind]")){ // the link opens WhatsApp; only the date is kept here
   try{o.reminded_at=(await api("/api/admin/orders/"+encodeURIComponent(o.id)+"/reminded",{method:"POST",body:"{}"})).order.reminded_at;drawDues();}
   catch(error){$("dues-note").textContent="Reminder date was not saved: "+error.message;}
  }
 });
 $("dues-list").addEventListener("submit",async e=>{
  e.preventDefault();const f=e.target,card=f.closest(".order-card"),o=orders.find(x=>x.id===card.dataset.id),c=costOf(o),amount=Number(f.elements.amount.value),b=f.querySelector("button"),note=card.querySelector(".admin-feedback");
  if(!(amount>0)||!confirm("Save "+money(amount)+" received from "+o.customer_name+"? Check your bank or cash first."))return;
  b.disabled=true;note.textContent="Saving…";
  try{
   await api("/api/admin/orders/"+encodeURIComponent(o.id)+"/cost",{method:"PATCH",body:JSON.stringify({...c,advance:Math.round((c.advance+amount)*100)/100})});
   f.reset();await load();$("dues-note").textContent=o.order_number+": "+money(amount)+" received.";
  }catch(error){b.disabled=false;note.textContent="Not saved: "+error.message;}
 });
 // ---- papers to print: quotation (order not confirmed yet), bill, and a job sheet for the workers
 const PAPER='body{font:15px/1.5 system-ui,sans-serif;max-width:740px;margin:28px auto;padding:0 18px;color:#14231b;-webkit-print-color-adjust:exact;print-color-adjust:exact}header{display:flex;justify-content:space-between;gap:16px;border-bottom:3px solid #0f5e3b;padding-bottom:14px}h1{margin:0;font-size:1.5rem;color:#0f5e3b}h2{margin:0;font-size:1.3rem}header p,.two p{margin:4px 0 0}header>div:last-child{text-align:right;flex:none}.two{display:flex;justify-content:space-between;gap:20px;flex-wrap:wrap;margin:18px 0}.two>div{flex:1 1 240px}table{width:100%;border-collapse:collapse;margin:14px 0}td,th{padding:9px 8px;border-bottom:1px solid #cfd8d2;text-align:left;vertical-align:top}th{background:#eaf3ee}.n{text-align:right;white-space:nowrap}.t td{font-weight:700}.sign{display:flex;justify-content:space-between;gap:20px;margin-top:56px}.job{border:1px solid #9fb0a6;border-radius:8px;padding:12px 16px;margin:14px 0;break-inside:avoid}.job h2 span{float:right}.print-info i{display:inline-block;width:14px;height:14px;border:1px solid #555;border-radius:50%;margin:0 5px;vertical-align:-2px}.steps span{display:inline-block;margin:6px 20px 0 0}@media print{body{margin:0 auto}}';
 function paper(title,o,info,body){
  const shop=site.shop(),w=window.open("","_blank");if(!w)return false;
  w.document.write('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+title+' '+esc(o.order_number)+'</title><style>'+PAPER+'</style><header><div><h1>Jay Shankar Bag Printing</h1><p>'+esc(shop.address)+'<br>'+esc(shop.phone)+(shop.gst?'<br>GST: '+esc(shop.gst):"")+'</p></div><div><h2>'+title+'</h2><p>'+esc(o.order_number)+'<br>'+info+'</p></div></header>'+body);
  w.document.close();w.focus();w.print();return true;
 }
 function printBill(o){
  const c=costOf(o),s=sums(o,c),quote=o.status==="Pending",open=unrated(o,c);
  const line=(k,v)=>'<tr><td colspan="3">'+k+'</td><td class="n">'+money(v)+'</td></tr>';
  return paper(quote?"Quotation":"Bill",o,"Date: "+esc(quote?day({created_at:Date.now()}):day(o))+(o.deliver_by?"<br>Delivery by: "+esc(dueDay(o)):""),
   '<div class="two"><div><b>'+(quote?"Quotation for":"Bill to")+'</b><p>'+esc(o.customer_name)+'<br>'+esc(o.customer_mobile)+'<br>'+esc(o.delivery_address)+'</p></div></div><table><tr><th>Bag</th><th class="n">Quantity</th><th class="n">Rate</th><th class="n">Amount</th></tr>'
   +o.items.map((i,n)=>'<tr><td>'+esc(i.product_name)+', '+esc(i.colour)+', '+esc(i.size)+'</td><td class="n">'+Number(i.quantity).toLocaleString("en-IN")+'</td><td class="n">'+(c.rates[n]>0?money(c.rates[n])+'</td><td class="n">'+money(c.rates[n]*Number(i.quantity)):'To be confirmed</td><td class="n">—')+'</td></tr>').join("")
   +(c.other?line("Printing / delivery",c.other):"")+(c.discount?line("Discount",-c.discount):"")+'<tbody class="t">'
   +(open?'<tr><td colspan="3">Total</td><td class="n">To be confirmed</td></tr>'+(c.advance?line("Received",c.advance):""):line("Total",s.total)+(quote&&!c.advance?"":line("Received",c.advance)+line("Balance",s.balance)))
   +'</tbody></table><p>'+(quote?"Please confirm the size, colour, print and quantity before we start the work.":"Thank you!")+'</p><div class="sign"><span></span><span>For Jay Shankar Bag Printing</span></div>');
 }
 // the same bill as a picture for WhatsApp, with a UPI code for the advance or, after that, for the balance
 function billData(o){
  const c=costOf(o),s=sums(o,c),quote=o.status==="Pending",shop=site.shop(),advance=advanceDue(o),pay=quote||o.status==="Cancelled"||!shop.upi?0:advance||Math.round(s.balance*100)/100;
  return {title:quote?"Quotation":"Bill",quote,number:o.order_number,shop,
   info:[o.order_number,"Date: "+(quote?day({created_at:Date.now()}):day(o)),o.deliver_by?"Delivery by: "+dueDay(o):""].filter(Boolean),
   to:[o.customer_name,o.customer_mobile,o.delivery_address],
   rows:o.items.map((i,n)=>[i.product_name+", "+i.colour+", "+i.size,Number(i.quantity).toLocaleString("en-IN"),money(c.rates[n]),money(c.rates[n]*Number(i.quantity))]),
   sums:[c.other&&["Printing / delivery",money(c.other)],c.discount&&["Discount","-"+money(c.discount)],["Total",money(s.total),true],...(quote&&!c.advance?[]:[["Received",money(c.advance)],["Balance",money(s.balance),true]])].filter(Boolean),
   pay:pay>0?{label:advance?"Pay the advance":"Pay the balance",amount:money(pay),upi:shop.upi,link:"upi://pay?pa="+shop.upi+"&pn="+encodeURIComponent("Jay Shankar Bag Printing")+"&am="+pay.toFixed(2)+"&cu=INR&tn="+o.order_number}:null,
   note:quote?"Please confirm the size, colour, print and quantity before we start the work.":"Thank you!"};
 }
 async function sendBill(o,note){
  if(!o.cost||unrated(o,costOf(o))){note.textContent="Fill in every rate in Order cost and press Save cost. Then send the bill.";return;}
  note.textContent="Making the bill…";
  try{
   const file=await BillImage.make(billData(o)),text=billData(o).title+" "+o.order_number+", Jay Shankar Bag Printing";
   if(navigator.canShare?.({files:[file]})){
    try{await navigator.share({files:[file],text});note.textContent="";return;}
    catch(error){if(error.name==="AbortError"){note.textContent="The bill was not sent.";return;}}
   }
   // no share menu here: keep the picture on this device and open the customer's chat
   const a=Object.assign(document.createElement("a"),{href:URL.createObjectURL(file),download:file.name});a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
   window.open("https://wa.me/"+waNumber(o.customer_mobile)+"?text="+encodeURIComponent(text),"_blank","noopener");
   note.textContent="The bill picture is saved on this device. Attach it in the customer's WhatsApp chat.";
  }catch(error){note.textContent="Bill not made: "+error.message;}
 }
 // no rates, mobile number or address: this paper goes to the workers
 function printJob(o){
  return paper("Job sheet",o,"Order date: "+esc(day(o))+(o.deliver_by?"<br><b>Ready by: "+esc(dueDay(o))+"</b>":""),
   '<p><b>Customer:</b> '+esc(o.customer_name)+'</p>'+(o.print_text?'<p><b>Print text:</b> '+esc(o.print_text)+'</p>':"")
   +o.items.map((i,n)=>'<div class="job"><h2>'+(n+1)+'. '+esc(i.product_name)+' <span>'+Number(i.quantity).toLocaleString("en-IN")+' bags</span></h2><p><b>Size:</b> '+esc(i.size)+' &nbsp; <b>Colour:</b> '+esc(i.colour)+'</p>'+printLine(i)+'<div class="steps"><span>☐ Cutting</span><span>☐ Printing</span><span>☐ Checking</span><span>☐ Packing</span></div></div>').join("")
   +'<p><b>Design:</b> '+(approved(o)?"approved by the customer on "+esc(day({created_at:o.proof.answered_at})):"NOT approved by the customer yet. Do not print.")+'</p><div class="sign"><span>Work done by: ______________</span><span>Checked by: ______________</span></div>');
 }
 function drawCost(){
  const field=(name,label,value)=>'<label>'+label+'<input name="'+name+'" type="number" inputmode="decimal" min="0" max="100000000" step="any" value="'+(value||"")+'" placeholder="0"></label>';
  $("cost-list").innerHTML=orders.length?orders.map(o=>{const c=costOf(o);return '<form class="order-card" data-id="'+esc(o.id)+'"><div class="order-meta"><div><h3>'+esc(o.order_number)+'</h3><strong>'+esc(o.customer_name)+'</strong></div><div><strong>'+esc(o.status)+'</strong><p>'+(o.cost?o.cost.auto?"Automatic quotation":"Cost saved":"Website estimate, not saved yet")+'</p></div></div>'
   +o.items.map((i,n)=>'<div class="cost-item"><span>'+esc(i.product_name)+' · '+esc(i.colour)+' · '+esc(i.size)+' · '+esc(i.quantity)+' bags</span>'+field("rate","Rate / bag ₹",c.rates[n])+'<output></output></div>').join("")
   +'<div class="cost-extra">'+field("other","Printing / delivery ₹",c.other)+field("discount","Discount ₹",c.discount)+field("advance","Received ₹",c.advance)+field("expense","Your cost ₹",c.expense)+'</div>'+(o.items.some(i=>site.standard?.keepable(i))?'<label class="keep std-keep"><input type="checkbox" name="keep"'+(o.items.some(i=>site.standard.keepable(i)&&!site.standard.rate(i.product_id,i.size,Number(i.quantity)))?" checked":"")+'>Use these rates for the next orders too</label>':"")+'<p class="cost-sum"></p><div class="status-row"><button class="btn">Save cost</button><button class="btn ghost" type="button" data-send-bill>Send bill on WhatsApp</button><a class="btn ghost" data-bill target="_blank" rel="noopener">Send as text</a></div><p class="admin-feedback" role="status"></p></form>';}).join(""):"<p>No orders yet.</p>";
  $("cost-list").querySelectorAll("form").forEach(calc);
 }
 function read(f){const v=n=>Number(f.elements[n].value)||0;return {rates:[...f.querySelectorAll('[name="rate"]')].map(i=>Number(i.value)||0),other:v("other"),discount:v("discount"),advance:v("advance"),expense:v("expense")};}
 function calc(f){
  const o=orders.find(x=>x.id===f.dataset.id),c=read(f),s=sums(o,c);
  f.querySelectorAll("output").forEach((e,n)=>{e.textContent=c.rates[n]>0?money(c.rates[n]*Number(o.items[n].quantity)):"";});
  f.querySelector(".cost-sum").innerHTML="<span>Total <b>"+totalText(o,c)+"</b></span><span>Balance <b>"+(unrated(o,c)?"—":money(s.balance))+"</b></span><span>Profit <b>"+(c.expense>0&&!unrated(o,c)?money(s.profit):"—")+"</b></span>"+(unrated(o,c)?"<small>Fill in every rate to see the full total.</small>":c.expense>0?"":"<small>Fill in Your cost to see the profit.</small>");
  const lines=o.items.map((i,n)=>(n+1)+". "+i.product_name+" - "+i.colour+", "+i.size+": "+i.quantity+(c.rates[n]>0?" x "+money(c.rates[n])+" = "+money(c.rates[n]*Number(i.quantity)):" (rate to be confirmed)"));
  const text=["Jay Shankar Bag Printing","Order: "+o.order_number,...lines,c.other?"Printing / delivery: "+money(c.other):"",c.discount?"Discount: -"+money(c.discount):"","Total: "+(unrated(o,c)?"to be confirmed":money(s.total)),c.advance?"Received: "+money(c.advance):"",unrated(o,c)?"":"Balance: "+money(s.balance)].filter(Boolean).join("\n");
  f.querySelector("[data-bill]").href="https://wa.me/"+waNumber(o.customer_mobile)+"?text="+encodeURIComponent(text);
 }
 $("cost-list").addEventListener("input",e=>{const f=e.target.closest("form");calc(f);f.querySelector(".admin-feedback").textContent="Not saved yet.";});
 $("cost-list").addEventListener("click",e=>{
  if(!e.target.closest("[data-send-bill]"))return;
  const f=e.target.closest("form"),o=orders.find(x=>x.id===f.dataset.id),note=f.querySelector(".admin-feedback"),c=costOf(o),now=read(f);
  // the customer must get the same figures that are saved here
  if(!o.cost||["other","discount","advance","expense"].some(k=>now[k]!==c[k])||now.rates.some((r,n)=>r!==c.rates[n])){note.textContent="Press Save cost first. Then send the bill.";return;}
  sendBill(o,note);
 });
 $("cost-list").addEventListener("submit",async e=>{
  e.preventDefault();const f=e.target,b=f.querySelector("button"),feedback=f.querySelector(".admin-feedback");b.disabled=true;feedback.textContent="Saving…";
  try{const {order}=await api("/api/admin/orders/"+encodeURIComponent(f.dataset.id)+"/cost",{method:"PATCH",body:JSON.stringify(read(f))});orders.find(o=>o.id===order.id).cost=order.cost;drawHome();drawOrders();drawPeople();drawDues();f.querySelector(".order-meta p").textContent="Cost saved";feedback.textContent="Cost saved.";
   if(f.elements.keep?.checked){const o=orders.find(x=>x.id===order.id);try{await site.standard.keep(o.items,o.cost.rates);feedback.textContent="Cost saved. The next orders use these rates too.";}catch(error){feedback.textContent="Cost saved. Rates not kept for the next orders: "+error.message;}}}
  catch(error){feedback.textContent="Save failed: "+error.message;}
  finally{b.disabled=false;}
 });
 const TABS={"tab-home":"home-panel","tab-pending":"orders-panel","tab-orders":"orders-panel","tab-cost":"cost-panel","tab-dues":"dues-panel","tab-people":"people-panel","tab-visits":"visits-panel","tab-new":"new-panel","tab-products":"products-panel","tab-site":"site-panel"};
 for(const id in TABS)$(id).addEventListener("click",()=>{for(const t in TABS){$(t).setAttribute("aria-selected",String(t===id));$(TABS[t]).hidden=TABS[t]!==TABS[id];}
  // both order tabs share one list: Pending only sets the status filter
  if(id==="tab-visits")drawVisits();
  if(TABS[id]==="orders-panel"){$("orders-panel").setAttribute("aria-labelledby",id);$("only").value=id==="tab-pending"?"Pending":"";$("find").value="";drawOrders();}});
 login.addEventListener("submit",async e=>{
  e.preventDefault();token=String(new FormData(login).get("token")||"").trim();
  if(!base()){showMessage("Render API URL setup pending. Add the deployed onrender.com URL in backend-config.js.");return;}
  showMessage("Checking admin access…");
  try{await api("/api/admin/orders");login.hidden=true;dashboard.hidden=false;(login.elements.keep.checked?localStorage:sessionStorage).setItem(KEY,token);await load();loadSite();}
  catch(error){token="";showMessage(error.message);}
 });
 $("new-alert").querySelector("button").addEventListener("click",async()=>{await load();$("tab-orders").click();});
 $("only").insertAdjacentHTML("beforeend",states.map(s=>"<option>"+s+"</option>").join(""));
 $("only").addEventListener("change",()=>{for(const [id,on] of [["tab-pending",$("only").value==="Pending"],["tab-orders",$("only").value!=="Pending"]])$(id).setAttribute("aria-selected",String(on));drawOrders();});$("find").addEventListener("input",drawOrders);$("period").addEventListener("change",drawHome);$("csv").addEventListener("click",downloadCsv);
 let draftId="";
 $("new-order").addEventListener("input",()=>{draftId="";});
 $("new-order").addEventListener("submit",async e=>{
  e.preventDefault();const f=e.target,d=Object.fromEntries(new FormData(f)),b=f.querySelector("button"),note=$("new-status");b.disabled=true;note.textContent="Saving…";
  // the same number is sent again on a retry, so one order is never saved twice
  draftId=draftId||"JSBP-"+Date.now().toString(36).toUpperCase()+Math.random().toString(36).slice(2,6).toUpperCase().padEnd(4,"0");
  try{
   const {order}=await api("/api/orders",{method:"POST",body:JSON.stringify({order_number:draftId,customer_name:d.customer_name,customer_mobile:d.customer_mobile,customer_email:d.customer_email.trim(),delivery_address:d.delivery_address,print_text:d.print_text,items:[{product_id:d.product_id,product_name:f.elements.product_id.selectedOptions[0].text,colour:d.colour.trim(),size:d.size.trim(),quantity:Number(d.quantity),rate:Number(d.rate)||null}]})});
   draftId="";f.reset();await load();note.textContent="Order "+order.order_number+" saved.";
  }catch(error){note.textContent="Not saved: "+error.message;}
  finally{b.disabled=false;}
 });
 list.addEventListener("change",async e=>{
  const f=e.target;if(!f.matches("[data-due]")||!f.validity.valid)return;
  const card=f.closest(".order-card"),o=orders.find(x=>x.id===card.dataset.id),note=card.querySelector(".admin-feedback");note.textContent="Saving…";
  try{const {order}=await api("/api/admin/orders/"+encodeURIComponent(o.id)+"/deliver-by",{method:"PATCH",body:JSON.stringify({deliver_by:f.value||null})});o.deliver_by=order.deliver_by;drawHome();card.querySelector("[data-status-link]").href=statusLink(o);note.textContent=o.deliver_by?"Delivery date saved: "+dueDay(o)+".":"Delivery date removed.";}
  catch(error){f.value=o.deliver_by||"";note.textContent="Date not saved: "+error.message;}
 });
 const emailLine=o=>o.customer_email?'<p data-email-line><b>Email:</b> <a class="call" href="mailto:'+esc(o.customer_email)+'">'+esc(o.customer_email)+'</a>'+(o.emailed_at?" · sent "+esc(day({created_at:o.emailed_at})):"")+'</p>':"";
 list.addEventListener("click",async e=>{
  const m=e.target.closest("[data-email]");
  if(m){
   const card=m.closest(".order-card"),o=orders.find(x=>x.id===card.dataset.id),note=card.querySelector(".admin-feedback");
   if(!o.cost||unrated(o,costOf(o))){note.textContent="Fill in every rate in Order cost and press Save cost. Then send the email.";return;}
   m.disabled=true;note.textContent="Sending…";
   try{o.emailed_at=(await api("/api/admin/orders/"+encodeURIComponent(o.id)+"/email",{method:"POST",body:"{}"})).emailed_at;card.querySelector("[data-email-line]").outerHTML=emailLine(o);note.textContent="Email sent to "+o.customer_email+".";}
   catch(error){note.textContent="Not sent: "+error.message;}
   finally{m.disabled=false;}
   return;
  }
  const p=e.target.closest("[data-print],[data-job]");
  if(p){const card=p.closest(".order-card");if(!(p.hasAttribute("data-job")?printJob:printBill)(orders.find(o=>o.id===card.dataset.id)))card.querySelector(".admin-feedback").textContent="Allow pop-ups to print.";return;}
  if(e.target.closest("[data-send-bill]")){const card=e.target.closest(".order-card");sendBill(orders.find(o=>o.id===card.dataset.id),card.querySelector(".admin-feedback"));return;}
  const b=e.target.closest("[data-save]");if(!b)return;
  const card=b.closest(".order-card"),feedback=card.querySelector(".admin-feedback"),next=b.dataset.save||card.querySelector("[data-status]").value,o=orders.find(x=>x.id===card.dataset.id);
  if(next==="Processing"&&o.status!=="Processing"&&!approved(o)&&!confirm("The customer has not approved the design yet. Start the work anyway?"))return;
  b.disabled=true;
  try{await api("/api/admin/orders/"+encodeURIComponent(card.dataset.id),{method:"PATCH",body:JSON.stringify({status:next})});await load();$("summary").textContent=card.querySelector("h3").textContent+" is now "+next+".";}
  catch(error){feedback.textContent="Update failed: "+error.message;}
  finally{b.disabled=false;}
 });
 document.getElementById("refresh").addEventListener("click",()=>{load();loadSite();});
 document.getElementById("logout").addEventListener("click",()=>{token="";sessionStorage.removeItem(KEY);localStorage.removeItem(KEY);dashboard.hidden=true;login.hidden=false;login.reset();});
 if(!base()){warning.hidden=false;login.hidden=true;}
 const saved=sessionStorage.getItem(KEY)||localStorage.getItem(KEY);
 if(saved&&base()){token=saved;login.hidden=true;dashboard.hidden=false;load();addEventListener("DOMContentLoaded",loadSite);}
})();
