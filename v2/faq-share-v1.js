/* Twoja Sprawa FAQ: samodzielny moduł udostępniania bez analityki i bez cookies. */
(()=>{
 "use strict";
 const root=document.getElementById("faq-list");
 if(!root)return;
 const cards=[...root.querySelectorAll(".faq-card")];
 for(const card of cards){
  // Współistnieje ze starszym i nowszym faq.js — nigdy nie dubluje przycisków.
  if(card.querySelector(".faq-share-tools"))continue;
  const id=card.querySelector(".faq-answer")?.id;
  if(!/^pytanie-[0-9]+-[a-z0-9-]+$/.test(id||""))continue;
  const details=card.querySelector("details");
  if(!details)continue;
  const panel=document.createElement("div");
  panel.className="faq-share-tools";
  const action=document.createElement("button");
  action.type="button";
  action.className="faq-share-button";
  action.textContent="Udostępnij odpowiedź";
  const feedback=document.createElement("span");
  feedback.className="faq-share-feedback";
  feedback.setAttribute("role","status");
  feedback.setAttribute("aria-live","polite");
  panel.append(action,feedback);
  details.append(panel);
  let pending=null;
  details.addEventListener("toggle",()=>{
   if(!details.open){
    pending=null;
    feedback.replaceChildren();
   }
  });
  action.addEventListener("click",async()=>{
   if(pending)return;
   const request={};
   pending=request;
   const current=()=>pending===request&&details.open&&!card.hidden;
   const title=card.querySelector("summary")?.textContent?.trim()||"Twoja Sprawa — odpowiedź";
   const link=new URL(window.location.pathname,window.location.origin);
   link.hash=id;
   const url=link.href;
   feedback.replaceChildren();
   try{
    if(typeof navigator.share==="function"){
     try{
      await navigator.share({title,url});
      if(current())feedback.textContent="Otwarto systemowe udostępnianie.";
      return;
     }catch(error){if(error?.name==="AbortError")return;}
    }
    if(!current())return;
    if(navigator.clipboard?.writeText){
     try{
      await navigator.clipboard.writeText(url);
      if(current())feedback.textContent="Link do odpowiedzi skopiowany.";
      return;
     }catch{}
    }
    if(!current())return;
    const field=document.createElement("input");
    field.type="text";field.value=url;field.readOnly=true;
    field.className="faq-share-copy";
    field.setAttribute("aria-label","Adres odpowiedzi do ręcznego skopiowania");
    field.addEventListener("keydown",event=>{
     if(event.key!=="Escape")return;
     event.preventDefault();
     event.stopPropagation();
     feedback.replaceChildren();
     action.focus({preventScroll:true});
    });
    feedback.textContent="Skopiuj adres z pola poniżej:";
    feedback.append(field);
    if(document.activeElement===action){field.focus();field.select();}
   }finally{
    if(pending===request)pending=null;
   }
  });
 }
})();
