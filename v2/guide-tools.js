/* Guide actions: print and share; no analytics, cookies or external requests. */
(() => {
 "use strict";
 const article=document.querySelector(".guide-article");
 if(!article)return;
 const controls=document.createElement("div");
 controls.className="guide-tools";
 controls.setAttribute("role","group");
 controls.setAttribute("aria-label","Narzędzia poradnika");
 const printButton=document.createElement("button");
 printButton.type="button";
 printButton.className="btn secondary";
 printButton.textContent="Wydrukuj / zapisz jako PDF";
 printButton.addEventListener("click",()=>window.print());
 controls.append(printButton);
 const heading=article.querySelector("h1");
 const shareButton=document.createElement("button");
 shareButton.type="button";
 shareButton.className="btn secondary";
 const pageUrl=new URL(window.location.href);
 const canonical=document.querySelector('link[rel="canonical"]');
 if(canonical){
  const publicUrl=new URL(canonical.href);
  if(publicUrl.origin===pageUrl.origin)pageUrl.pathname=publicUrl.pathname;
 }
 pageUrl.search="";
 pageUrl.hash="";
 const shareData={title:heading?.textContent?.trim()||document.title,url:pageUrl.href};
 const nativeShare=typeof navigator.share==="function"&&
  (typeof navigator.canShare!=="function"||navigator.canShare(shareData));
 shareButton.textContent=nativeShare?"Udostępnij poradnik":"Kopiuj link do poradnika";
 const message=document.createElement("span");
 message.className="guide-copy-status";
 message.setAttribute("role","status");
 const fallback=document.createElement("label");
 fallback.className="guide-copy-fallback";
 fallback.hidden=true;
 fallback.textContent="Skopiuj zaznaczony adres:";
 const input=document.createElement("input");
 input.type="text";
 input.readOnly=true;
 input.value=shareData.url;
 fallback.append(input);
 input.addEventListener("keydown",event=>{
  if(event.key!=="Escape")return;
  fallback.hidden=true;
  shareButton.focus();
 });
 let sharing=false;
 shareButton.addEventListener("click",async()=>{
  if(sharing)return;
  sharing=true;
  fallback.hidden=true;
  message.textContent="";
  try{
   if(nativeShare){
    try{
     await navigator.share(shareData);
     return;
    }catch(error){if(error?.name==="AbortError")return;}
   }
   if(navigator.clipboard?.writeText){
    try{
     await navigator.clipboard.writeText(shareData.url);
     message.textContent="Link skopiowany. Możesz go wkleić do wiadomości lub posta.";
     return;
    }catch{}
   }
   fallback.hidden=false;
   input.focus();
   input.select();
  }finally{sharing=false;}
 });
 controls.append(shareButton,message,fallback);
 if(heading)heading.insertAdjacentElement("afterend",controls);
})();
