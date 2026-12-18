/* Biblioteka wiedzy — lokalna wyszukiwarka kart, zero cookies, zero API. */
(()=>{
 "use strict";
 const hub=document.querySelector("[data-knowledge-hub]");
 if(!hub)return;
 const input=hub.querySelector("#hub-search");
 const searchControls=hub.querySelector("[data-hub-search-controls]");
 const staticHint=hub.querySelector("[data-hub-static-hint]");
 const count=hub.querySelector("[data-hub-count]");
 const empty=hub.querySelector("#hub-empty");
 const emptyMessage=hub.querySelector("[data-hub-empty-message]");
 const clearPhrase=hub.querySelector("[data-hub-clear-phrase]");
 const clear=hub.querySelector("[data-hub-reset]");
 const expand=hub.querySelector("[data-hub-expand]");
 const contact=hub.querySelector("[data-hub-empty-contact]");
 const advisers={szkody:"Wojciechem",swiadczenie:"Pauliną",renty:"Pauliną",skd:"Wojciechem",franki:"Wojciechem",przesyl:"Wojciechem"};
 const fullSearch=[...hub.querySelectorAll("[data-hub-full-search]")];
 const buttons=[...hub.querySelectorAll("[data-hub-filter]")];
 const quickTopics=[...hub.querySelectorAll("[data-hub-quick-query]")];
 const cards=[...hub.querySelectorAll("[data-hub-category]")];
 if(!input||!count||!empty||!cards.length)return;
 let category="all";
 // Preserve exact word search as the first choice. Polish inflections and
 // conversational words are considered only when it produces no results.
 const normalize=value=>String(value||"").toLocaleLowerCase("pl-PL").normalize("NFD").replace(/\p{M}/gu,"").replaceAll("ł","l").replace(/[^a-z0-9]+/g," ").trim().replace(/\s+/g," ");
 const questionWords=new Set(["jak","czy","co","kiedy","gdzie","ile","mam","masz","chce","chcesz","moge","mozna","jest","sa","oraz","dla","przy","przed","potrzebuje","prosze","przygotowac","sprawdzic","uzyskac","otrzymac","zrobic","robic","powinienem","powinnam","sie","nie","wiem","moj","moja","moje","jakie","jakich","jakiego","ktore","ktory","ktora"]);
 const wordRoot=word=>word.length>=6?word.slice(0,5):word.length===5?word.slice(0,4):word;
 const cardIndex=cards.map(card=>{
  const readingTime=card.querySelector?.(".hub-reading-time")?.textContent;
  const text=readingTime?card.textContent.replace(readingTime," "):card.textContent;
  return {card,searchable:normalize(text+" "+(card.dataset.hubKeywords||""))};
 });
 const update=()=>{
  const terms=normalize(input.value.trim()).split(" ").filter(Boolean);
  const scope=cardIndex.filter(row=>category==="all"||row.card.dataset.hubCategory===category);
  const matchesLiteral=row=>terms.every(term=>row.searchable.includes(term));
  const literal=scope.filter(matchesLiteral);
  const roots=[...new Set(terms.filter(word=>word.length>=3&&!questionWords.has(word)).map(wordRoot))];
  // Require every meaningful term to match, so an unrelated query never
  // produces a recommendation solely because one generic word happens to fit.
  const matchesRelated=row=>roots.length>0&&roots.every(root=>row.searchable.split(" ").some(word=>word.startsWith(root)));
  const related=terms.length&&literal.length===0?scope.filter(matchesRelated):[];
  const similar=literal.length===0&&related.length>0;
  const matches=new Set((similar?related:literal).map(row=>row.card));
  for(const card of cards)card.hidden=!matches.has(card);
  const shown=matches.size;
  const form=shown===1?"artykuł":shown>=2&&shown<=4?"artykuły":"artykułów";
  count.textContent=(similar?"Podobne materiały: ":"Widoczne: ")+shown+" "+form;
  empty.hidden=shown!==0;
  const widerMatches=shown===0&&terms.length>0&&category!=="all"&&
   cardIndex.some(row=>row.card.dataset.hubCategory!==category&&(matchesLiteral(row)||matchesRelated(row)));
  if(expand)expand.hidden=!widerMatches;
  if(emptyMessage)emptyMessage.textContent=widerMatches
   ?"Są pasujące poradniki w innych tematach. Pokaż je bez ponownego wpisywania pytania."
   :"Nie znaleziono pasującego poradnika w bibliotece. Możesz poszukać w całym serwisie, także w FAQ.";
  if(contact){
   const known=Object.prototype.hasOwnProperty.call(advisers,category);
   contact.hidden=shown!==0||!known||widerMatches;
   contact.href=known?"/v2/kontakt.html?usluga="+category+"#formularz":"/v2/kontakt.html#formularz";
   contact.textContent=known?"Zostaw kontakt — rozmowa z "+advisers[category]:"Zostaw kontakt";
  }
  const phrase=input.value.trim();
  for(const link of fullSearch){
   const params=new URLSearchParams();
   if(category!=="all")params.set("temat",category);
   // A fragment stays in the browser; the typed phrase must not become an HTTP query.
   const handoff=phrase?"#"+new URLSearchParams({szukaj:phrase}).toString():"";
   link.href="/szukaj"+(params.size?"?"+params.toString():"")+handoff;
  }
  if(clearPhrase)clearPhrase.hidden=input.value==="";
  if(clear)clear.hidden=!input.value.trim()&&category==="all";
  for(const link of quickTopics){
   const active=category==="all"&&normalize(link.dataset.hubQuickQuery)===normalize(input.value.trim());
   link.setAttribute("data-active",String(active));
  }
 };
 // Explicit topic shortcuts should take readers to the cards, not reopen
 // the mobile keyboard. Keep manual typing and the reset action unchanged.
 const focusResults=preferredHref=>{
  const visible=cards.filter(card=>!card.hidden);
  const target=(preferredHref&&visible.find(card=>card.href===preferredHref))||visible[0];
  if(!target){input.focus();return;}
  target.focus({preventScroll:true});
  target.scrollIntoView({block:"start",behavior:"instant"});
 };
 buttons.forEach(button=>button.addEventListener("click",()=>{
  category=button.dataset.hubFilter||"all";
  for(const other of buttons)other.setAttribute("aria-pressed",String(other===button));
  update();
 }));
 // The links also work without scripts: their href opens the reviewed article.
 // Intercept only an ordinary click; modified clicks still open the source.
 quickTopics.forEach(link=>link.addEventListener("click",event=>{
  if(event.defaultPrevented||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||(event.button!==undefined&&event.button!==0))return;
  event.preventDefault();
  category="all";
  for(const button of buttons)button.setAttribute("aria-pressed",String(button.dataset.hubFilter==="all"));
  input.value=link.dataset.hubQuickQuery||"";
  update();
  focusResults(link.href);
 }));
 if(expand)expand.addEventListener("click",()=>{
  category="all";
  for(const button of buttons)button.setAttribute("aria-pressed",String(button.dataset.hubFilter==="all"));
  update();focusResults();
 });
 input.setAttribute("enterkeyhint","search");
 input.addEventListener("input",update);
 input.addEventListener("keydown",event=>{
  if(event.defaultPrevented||event.isComposing||event.keyCode===229||
     event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
  if(event.key==="Escape"&&input.value!==""){
   event.preventDefault();
   input.value="";
   update();
   return;
  }
  if(event.key!=="Enter"||!normalize(input.value))return;
  event.preventDefault();
  update();
  if(!empty.hidden){
   const next=expand&&!expand.hidden?expand:empty.querySelector("[data-hub-full-search]");
   if(next){
    next.focus({preventScroll:true});
    next.scrollIntoView({block:"center",behavior:"instant"});
    return;
   }
  }
  focusResults();
 });
 if(clearPhrase)clearPhrase.addEventListener("click",()=>{
  input.value="";update();input.focus();
 });
 if(clear)clear.addEventListener("click",()=>{
  input.value="";category="all";
  for(const b of buttons)b.setAttribute("aria-pressed",String(b.dataset.hubFilter==="all"));
  update();input.focus();
 });
 update();
 if(searchControls)searchControls.hidden=false;
 if(staticHint)staticHint.hidden=true;
})();