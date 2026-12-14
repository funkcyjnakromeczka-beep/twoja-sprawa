/* Guide actions: print and share; no analytics, cookies or external requests. */
(() => {
 "use strict";
 const article=document.querySelector(".guide-article");
 if(!article)return;
 const log=article.querySelector("#dziennik-szkody");
 const printLog=log?.querySelector("[data-mining-log-print]");
 if(printLog){
  const values=[];
  const root=document.documentElement;
  const clearValues=()=>{
   root.removeAttribute("data-mining-log-print-values");
   for(const node of values.splice(0))node.remove();
  };
  const clear=()=>{
   root.removeAttribute("data-mining-log-printing");
   clearValues();
  };
  const prepareValues=()=>{
   clearValues();
   for(const field of log.querySelectorAll("input,textarea")){
    const value=document.createElement("span");
    value.className="mining-log-print-value";
    value.textContent=field.value;
    field.after(value);
    values.push(value);
   }
   root.setAttribute("data-mining-log-print-values","");
  };
  window.addEventListener("beforeprint",prepareValues);
  window.addEventListener("afterprint",clear);
  printLog.hidden=false;
  printLog.addEventListener("click",()=>{
   root.setAttribute("data-mining-log-printing","");
   try{window.print();}catch{clear();}
  });
 }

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
 fallback.textContent="Skopiuj adres poradnika:";
 const input=document.createElement("input");
 input.type="text";
 input.readOnly=true;
 input.value=shareData.url;
 fallback.append(input);
 input.addEventListener("keydown",event=>{
  if(event.key!=="Escape")return;
  fallback.hidden=true;
  message.textContent="";
  shareButton.focus();
 });
 let sharing=false;
 shareButton.addEventListener("click",async()=>{
  if(sharing)return;
  sharing=true;
  const startingFocus=document.activeElement;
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
   if(document.activeElement===startingFocus){
    input.focus();
    input.select();
   }else{
    message.textContent="Skopiuj adres ręcznie z pola pod przyciskiem udostępniania.";
   }
  }finally{sharing=false;}
 });
 controls.append(shareButton,message,fallback);
 if(heading)heading.insertAdjacentElement("afterend",controls);
})();
