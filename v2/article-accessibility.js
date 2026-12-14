/* Narzędzia czytania poradnika — tylko lokalnie, bez analityki i kont. */
(()=>{
 "use strict";
 const article=document.querySelector("main article.article");
 if(!article)return;
 const tools=document.createElement("div");
 tools.className="article-reading-tools";
 tools.setAttribute("role","group");
 tools.setAttribute("aria-label","Narzędzia ułatwiające czytanie i udostępnianie poradnika");
 const make=(label,callback)=>{
  const button=document.createElement("button");
  button.type="button";button.textContent=label;
  button.addEventListener("click",callback);
  tools.append(button);
  return button;
 };
 const status=document.createElement("span");
 status.className="article-reading-message";
 status.setAttribute("role","status");
 status.setAttribute("aria-live","polite");
 const grow=make("A+ Większy tekst",()=>{
  const expanded=article.classList.toggle("reading-large");
  grow.setAttribute("aria-pressed",String(expanded));
  grow.textContent=expanded?"A− Zwykły tekst":"A+ Większy tekst";
  status.textContent=expanded?"Powiększono tekst poradnika.":"Przywrócono zwykłą wielkość tekstu.";
 });
 grow.setAttribute("aria-pressed","false");
 make("Drukuj / zapisz PDF",()=>window.print());
 // A shared article URL never includes campaign parameters, search phrases
 // or arbitrary fragments. Preserve only real content sections of this article.
 const shareTarget=()=>{
  const location=window.location;
  let base=location.origin+location.pathname;
  const canonical=document.querySelector('link[rel="canonical"]')?.href;
  if(canonical){
   try{
    const parsed=new URL(canonical);
    if(parsed.origin===location.origin)base=parsed.origin+parsed.pathname;
   }catch{}
  }
  const id=(location.hash||"").slice(1);
  const target=/^[a-z0-9][a-z0-9_-]{0,100}$/i.test(id)?document.getElementById(id):null;
  const section=Boolean(target&&article.contains(target)&&target.matches("h2,h3,h4,h5,h6,section[id]")&&!target.closest("#formularz,[data-contact-form]"));
  return {url:base+(section?"#"+id:""),section,heading:section?target:null};
 };
 const copyRequests=new WeakMap();
 const copyLink=async(target,feedback,button,isCurrent)=>{
  const {url,section}=target;
  const request={};
  copyRequests.set(feedback,request);
  const stillCurrent=()=>copyRequests.get(feedback)===request&&isCurrent();
  feedback.replaceChildren();
  try{
   if(!navigator.clipboard?.writeText)throw new Error("unavailable");
   await navigator.clipboard.writeText(url);
   if(!stillCurrent())return;
   feedback.textContent=section?"Skopiowano link do wybranej sekcji poradnika.":"Skopiowano link do poradnika.";
  }catch{
   if(!stillCurrent())return;
   const label=document.createElement("label");
   label.textContent="Skopiuj link ręcznie:";
   const input=document.createElement("input");
   input.type="text";input.readOnly=true;input.value=url;input.setAttribute("aria-label",section?"Adres sekcji poradnika":"Adres poradnika");
   input.addEventListener("keydown",event=>{
    if(event.key!=="Escape")return;
    event.stopPropagation();
    feedback.replaceChildren();
    button.focus({preventScroll:true});
   });
   label.append(input);feedback.append(label);
   if(document.activeElement===button||document.activeElement===document.body){
    input.focus();input.select();
   }
  }
 };
 const copy=make("Kopiuj link",()=>{
  const target=shareTarget();
  return copyLink(target,status,copy,()=>shareTarget().url===target.url);
 });
 copy.setAttribute("aria-label","Kopiuj link do poradnika lub aktualnie wybranej sekcji");
 tools.append(status);
 article.prepend(tools);

 // Offer copying where the reader landed, including a direct URL with a
 // fragment. Leave the existing permalink and native browser history intact.
 const sectionTools=document.createElement("div");
 sectionTools.className="article-section-share";
 const sectionCopy=document.createElement("button");
 sectionCopy.type="button";
 sectionCopy.textContent="Kopiuj link do tej sekcji";
 const sectionStatus=document.createElement("span");
 sectionStatus.className="article-reading-message";
 sectionStatus.setAttribute("role","status");
 sectionTools.append(sectionCopy);
 const contents=document.querySelector("main .content-toc > summary[id]");
 if(contents){
  const back=document.createElement("a");
  back.className="article-section-contents";
  back.href="#"+contents.id;
  back.textContent="Wróć do spisu treści";
  back.addEventListener("click",event=>{
   if(event.metaKey||event.ctrlKey||event.altKey||event.shiftKey)return;
   contents.parentElement.open=true;
   // Let the native link set the URL and scroll before moving keyboard focus.
   window.requestAnimationFrame(()=>contents.focus({preventScroll:true}));
  });
  sectionTools.append(back);
 }
 sectionTools.append(sectionStatus);
 let sectionTarget=null;
 sectionCopy.addEventListener("click",()=>{
  const target=sectionTarget;
  if(target)return copyLink(target,sectionStatus,sectionCopy,()=>sectionTarget===target);
 });
 const updateSectionShare=()=>{
  if(contents&&window.location.hash==="#"+contents.id)contents.parentElement.open=true;
  const target=shareTarget();
  if(!target.heading?.querySelector(":scope > a.heading-permalink")){
   sectionTarget=null;
   sectionTools.remove();
   return;
  }
  if(sectionTarget?.heading===target.heading)return;
  sectionTarget=target;
  sectionStatus.replaceChildren();
  target.heading.after(sectionTools);
 };
 window.addEventListener("hashchange",updateSectionShare);
 updateSectionShare();
})();
