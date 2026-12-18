/* FAQ SuccessTree: wyszukiwanie i filtrowanie lokalne, bez cookies / analityki / wysyłania danych. */
(()=>{
 "use strict";
 const root=document.querySelector("[data-faq-hub]");
 if(!root)return;
 const search=root.querySelector("#faq-search");
 const searchControls=root.querySelector("[data-faq-search-controls]");
 const staticHint=root.querySelector("[data-faq-static-hint]");
 const count=root.querySelector("[data-faq-count]");
 const empty=root.querySelector("[data-faq-empty]");
 const clearPhrase=root.querySelector("[data-faq-clear-phrase]");
 const reset=root.querySelector("[data-faq-reset]");
 const printActions=root.querySelector("[data-faq-print-actions]");
 const printButton=root.querySelector("[data-faq-print]");
 const printScope=root.querySelector("[data-faq-print-scope]");
 const searchEverywhere=root.querySelector("[data-faq-everywhere]");
 const filters=[...root.querySelectorAll("[data-faq-filter]")];
 const cards=[...root.querySelectorAll("[data-faq-category]")];
 if(!search||!count||!empty||!filters.length||!cards.length)return;
 let current="all";
 const normalize=value=>String(value||"").toLowerCase("pl-PL").normalize("NFD").replace(/\p{M}/gu,"").replaceAll("ł","l");
 const refresh=()=>{
  const query=normalize(search.value.trim()).split(/\s+/).filter(Boolean);
  let visible=0,otherMatches=false;
  for(const card of cards){
   const category=current==="all"||card.dataset.faqCategory===current;
   // Przyciski udostępniania nie mogą wpływać na wyniki wyszukiwarki FAQ.
   const searchable=normalize((card.querySelector(".faq-tag")?.textContent||"")+" "+(card.querySelector("summary")?.textContent||"")+" "+(card.querySelector(".faq-answer")?.textContent||""));
   const text=query.every(term=>searchable.includes(term));
   card.hidden=!(category&&text);
   if(!card.hidden)visible++;
   else if(!category&&text)otherMatches=true;
  }
  count.textContent="Widoczne: "+visible+" "+(visible===1?"pytanie":visible>=2&&visible<=4?"pytania":"pytań");
  empty.hidden=visible>0;
  if(printActions&&printButton)printActions.hidden=visible===0;
  if(printScope){
   const label=filters.find(button=>button.dataset.faqFilter===current)?.textContent?.trim();
   printScope.textContent="Temat: "+(current==="all"?"wszystkie kategorie":label||"wszystkie kategorie");
  }
  if(searchEverywhere)searchEverywhere.hidden=visible>0||!query.length||!otherMatches;
  if(clearPhrase)clearPhrase.hidden=search.value==="";
  reset.hidden=current==="all"&&!search.value.trim();
 };
 const choose=category=>{
  current=category;
  for(const button of filters)button.setAttribute("aria-pressed",String(button.dataset.faqFilter===current));
  refresh();
 };
 filters.forEach(button=>button.addEventListener("click",()=>choose(button.dataset.faqFilter)));
 search.addEventListener("input",refresh);
 const clearSearchPhrase=()=>{search.value="";refresh();search.focus();};
 clearPhrase?.addEventListener("click",clearSearchPhrase);
 const firstVisibleQuestion=()=>cards.find(card=>!card.hidden)?.querySelector("summary");
 const reveal=target=>{
  target.focus({preventScroll:true});
  target.scrollIntoView({block:"center",behavior:"instant"});
 };
 search.addEventListener("keydown",event=>{
  if(event.defaultPrevented||event.isComposing||event.keyCode===229||
     event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
  if(event.key==="Enter"&&search.value.trim()){
   const next=firstVisibleQuestion()||(searchEverywhere&&!searchEverywhere.hidden?searchEverywhere:null);
   if(!next)return;
   event.preventDefault();
   reveal(next);
  }else if(event.key==="Escape"&&search.value){
   event.preventDefault();
   clearSearchPhrase();
  }
 });
 printButton?.addEventListener("click",()=>window.print());
 // Starsze przeglądarki nie pokazują zamkniętych odpowiedzi przez ::details-content.
 // Na czas wydruku otwórz tylko widoczne karty i potem przywróć ich stan.
 const openedForPrint=new Set();
 if(!window.CSS?.supports?.("selector(details::details-content)")){
  window.addEventListener?.("beforeprint",()=>{
   for(const card of cards){
    if(card.hidden)continue;
    const details=card.querySelector("details");
    if(details&&!details.open){openedForPrint.add(details);details.open=true;}
   }
  });
  window.addEventListener?.("afterprint",()=>{
   for(const details of openedForPrint)details.open=false;
   openedForPrint.clear();
  });
 }
 searchEverywhere?.addEventListener("click",()=>{
  choose("all");
  const first=firstVisibleQuestion();
  if(first)reveal(first);
  else search.focus();
 });
 reset.addEventListener("click",()=>{
  search.value="";
  choose("all");
  search.focus();
 });
 const requested=(new URLSearchParams(window.location.search).get("temat")||"").toLowerCase().trim();
 const known=filters.map(button=>button.dataset.faqFilter);
 if(requested!=="all"&&known.includes(requested))choose(requested);
 else refresh();
 if(searchControls)searchControls.hidden=false;
 if(staticHint)staticHint.hidden=true;
 // Udostępnianie pojedynczych odpowiedzi bez konta, cookies i zewnętrznego API.
 // W odnośniku pomijamy parametry UTM oraz pozostałe dane z aktualnego URL.
 for(const card of cards){
  const id=card.querySelector(".faq-answer")?.id;
  if(!/^pytanie-[0-9]+-[a-z0-9-]+$/.test(id||""))continue;
  const details=card.querySelector("details");
  if(!details)continue;
  const share= document.createElement("button");
  share.type="button";share.className="faq-share-button";
  share.textContent="Udostępnij odpowiedź";
  const feedback=document.createElement("span");
  feedback.className="faq-share-feedback";feedback.setAttribute("role","status");
  feedback.setAttribute("aria-live","polite");
  const holder=document.createElement("div");holder.className="faq-share-tools";
  const back=document.createElement("button");
  back.type="button";back.className="faq-share-button";
  back.textContent="Wróć do wyszukiwania pytań";
  back.addEventListener("click",()=>{
   search.focus({preventScroll:true});
   search.scrollIntoView({block:"center",behavior:"instant"});
  });
  holder.append(share,back,feedback);details.append(holder);
  let pending=null;
  details.addEventListener("toggle",()=>{
   if(!details.open){
    pending=null;
    feedback.replaceChildren();
   }
  });
  share.addEventListener("click",async()=>{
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
     share.focus({preventScroll:true});
    });
    feedback.textContent="Skopiuj adres z pola poniżej:";
    feedback.append(field);
    if(document.activeElement===share){field.focus();field.select();}
   }finally{
    if(pending===request)pending=null;
   }
  });
 }
 // Direct links from the global search open the exact answer instead of a closed accordion.
 const revealLinkedQuestion=(initial=false)=>{
  const hash=(window.location.hash||"").slice(1);
  if(!/^pytanie-[0-9]+-[a-z0-9-]+$/.test(hash))return;
  const card=document.getElementById(hash)?.closest(".faq-card");
  if(!card||!root.contains(card))return;
  if(card.hidden){search.value="";choose(card.dataset.faqCategory);}
  const details=card.querySelector?.("details");
  if(!details)return;
  details.open=true;
  const focusQuestion=()=>{
   details.querySelector("summary")?.focus({preventScroll:true});
   card.scrollIntoView({block:"start",behavior:"instant"});
  };
  if(initial&&document.readyState!=="complete"){
   // The browser finishes its own fragment navigation after deferred scripts.
   // Do not steal focus if the reader starts interacting while assets load.
   window.addEventListener("load",()=>{
    if(window.location.hash==="#"+hash&&details.open&&!card.hidden&&document.activeElement===document.body)focusQuestion();
   },{once:true});
  }else focusQuestion();
 };
 window.addEventListener?.("hashchange",()=>revealLinkedQuestion());
 revealLinkedQuestion(true);
})();
