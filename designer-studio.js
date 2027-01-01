// Bag Studio controls: live preview, reset, logo removal and transparent PNG artwork export.
(()=>{
 const $=id=>document.getElementById(id);
 const front=$("brand-text"),back=$("back-brand-text"),logo=$("brand-logo");
 const size=$("logo-size"),sizeOut=$("logo-size-value");
 const status=$("artwork-status"),logoStatus=$("logo-status");
 const controls=["print-ink","print-font","logo-size"];
 function refresh(){
  if(size&&sizeOut)sizeOut.textContent=size.value+"%";
  if(front&&$("front-count"))$("front-count").textContent=front.value.length;
  if(back&&$("back-count"))$("back-count").textContent=back.value.length;
  if(window.updateBag3D)window.updateBag3D();
 }
 controls.forEach(id=>$(id)?.addEventListener("input",refresh));
 [front,back].forEach(el=>el?.addEventListener("input",refresh));
 $("remove-logo")?.addEventListener("click",()=>{
  if(logo)logo.value="";
  if(logo)delete logo.dataset.preview;
  window.dispatchEvent(new CustomEvent("bagstudio:remove-logo"));
  if($("remove-logo"))$("remove-logo").disabled=true;
  if(logoStatus)logoStatus.textContent="Logo removed. Your text preview is still saved.";
  refresh();
 });
 logo?.addEventListener("change",()=>{
  const has=!!(logo.files&&logo.files[0]);
  if($("remove-logo"))$("remove-logo").disabled=!has;
 });
 $("reset-design")?.addEventListener("click",()=>{
  if(front)front.value="";
  if(back)back.value="THANK YOU";
  if(logo){logo.value="";delete logo.dataset.preview;}
  window.dispatchEvent(new CustomEvent("bagstudio:remove-logo"));
  if($("print-ink"))$("print-ink").value="auto";
  if($("print-font"))$("print-font").value="Sign";
  if(size)size.value="100";
  $("preview-front")?.click();
  if($("remove-logo"))$("remove-logo").disabled=true;
  if(logoStatus)logoStatus.textContent="Studio reset. Add your brand name or logo to begin.";
  if(status)status.textContent="Design reset. Your bag preview is ready.";
  refresh();
 });
 $("download-artwork")?.addEventListener("click",()=>{
  const canvas=window.bagArtwork?.();
  if(!canvas){if(status)status.textContent="Type your shop name or add a logo first.";return;}
  canvas.toBlob(blob=>{
   if(!blob){if(status)status.textContent="PNG export failed. Please try again.";return;}
   const url=URL.createObjectURL(blob),a=document.createElement("a");
   a.download="jay-shankar-bag-design.png";a.href=url;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);
   if(status)status.textContent="PNG artwork downloaded. Share this file with the printing team for final approval.";
  },"image/png");
 });
 refresh();
})();
