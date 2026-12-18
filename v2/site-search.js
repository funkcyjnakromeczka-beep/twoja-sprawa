/* UI wyszukiwania dla Twoja Sprawa: wyłącznie lokalne dane, zero śledzenia. */
(()=>{
 "use strict";
 const host=document.querySelector("[data-site-search]");
 const engine=window.TwojaSprawaSearch;
 if(!host||!engine)return;
 const input=host.querySelector("#site-search-input");
 const results=host.querySelector("[data-search-results]");
 const counter=host.querySelector("[data-search-count]");
 const empty=host.querySelector("[data-search-empty]");
 const emptyTitle=host.querySelector("[data-search-empty-title]");
 const emptyDescription=host.querySelector("[data-search-empty-description]");
 const emptyContact=host.querySelector("[data-search-contact]");
 const emptyChat=host.querySelector("[data-search-chat]");
 const emptySuggestion=host.querySelector("[data-search-suggestion]");
 const emptyDirect=host.querySelector("[data-search-direct]");
 const emptyPhone=host.querySelector("[data-search-direct-phone]");
 const emptyMail=host.querySelector("[data-search-direct-email]");
 const searchEverywhere=host.querySelector("[data-search-everywhere]");
 const reset=host.querySelector("[data-search-reset]");
 const clearPhrase=host.querySelector("[data-search-clear-phrase]");
 const more=host.querySelector("[data-search-more]");
 const jump=host.querySelector("[data-search-jump-results]");
 const tabs=[...host.querySelectorAll("[data-search-category]")];
 if(!input||!results||!counter||!empty||!reset||!tabs.length)return;
 const contactByTopic={
  szkody:"/v2/uslugi/szkody-gornicze.html#formularz",
  swiadczenie:"/v2/kampanie/swiadczenie-wspierajace.html#formularz",
  renty:"/v2/uslugi/renty-powypadkowe.html#formularz",
  skd:"/v2/kampanie/skd.html#formularz",
  franki:"/v2/uslugi/kredyty-frankowe.html#formularz",
  przesyl:"/v2/uslugi/sluzebnosc-przesylu.html#formularz"
 };
 const labels={szkody:"Szkody górnicze",swiadczenie:"Świadczenie wspierające",renty:"Renty i wypadki",skd:"Sankcja Kredytu Darmowego (SKD)",franki:"Pomoc frankowiczom — CHF",przesyl:"Służebność przesyłu",inne:"Pozostałe materiały"};
 // Conservative, local-only signposting for an otherwise empty results page.
 // Distinctive words only; ties and unknown terms never guess a service.
 const topicRoots={
  szkody:["kopaln","gornicz","zapadlisk","pekniec","peknie","osiadan","rys","kostk"],
  swiadczenie:["wzon","wspieraj","niepelnos","punktow","punktac"],
  renty:["rent","powypad","waloryzac","wypad","uszczerb"],
  skd:["skd","sankcj","rrso","gotowkow","konsumenck","pln"],
  franki:["frank","chf","walutow","indeksowan"],
  przesyl:["sluzebn","przesyl","slup","gazociag","energetyczn"]
 };
 const inferTopic=phrase=>{
  const words=engine.normalize(phrase).split(" ").filter(Boolean);
  if(!words.length)return "";
  const ranking=Object.entries(topicRoots).map(([key,roots])=>({
   key,score:words.filter(word=>roots.some(root=>word.startsWith(root))).length
  })).sort((a,b)=>b.score-a.score);
  return ranking[0].score>0&&ranking[0].score>ranking[1].score?ranking[0].key:"";
 };
 const publicHref=href=>{
  // Browser search data keeps source /v2/*.html paths to match the build.
  // Visitors should receive canonical extensionless Cloudflare Pages links.
  if(!href.startsWith("/v2/"))return href;
  return href.replace(/^\/v2(?=\/)/,"").replace(/\.html(?=$|[?#])/,"");
 };

 // Ready-to-browse six principal services when no query has been entered.
 // Use indexed pages rather than duplicating titles and descriptions in JS.
 const featuredIds=[
  "page:v2/uslugi/szkody-gornicze.html",
  "page:v2/uslugi/swiadczenie-wspierajace.html",
  "page:v2/uslugi/kredyty-pln.html",
  "page:v2/uslugi/renty-powypadkowe.html",
  "page:v2/uslugi/kredyty-frankowe.html",
  "page:v2/uslugi/sluzebnosc-przesylu.html"
 ];
 const featured=featuredIds.map(id=>engine.entries.find(entry=>entry.id===id)).filter(Boolean);
 let category="all";
 const params=new URLSearchParams(window.location.search);
 const hash=window.location.hash||"";
 const handoff=hash.startsWith("#szukaj=")?new URLSearchParams(hash.slice(1)).get("szukaj"):null;
 const initial=(handoff??params.get("q")??"").slice(0,120);
 // Consume only the local handoff; old public search links keep working.
 if(handoff!==null){
  try{window.history.replaceState(window.history.state,"",window.location.pathname+window.location.search);}catch{}
 }
 const queryCat=(params.get("temat")||"").toLowerCase().trim();
 if(engine.categories.includes(queryCat))category=queryCat;
 input.value=initial;
 const pageSize=12;
 let visibleLimit=pageSize;
 const render=({appendFrom=0}={})=>{
  const phrase=input.value.trim();
  const browsing=!phrase;
  const matched=browsing
   ?(category==="all"?featured:engine.entries.filter(entry=>entry.category===category))
   :engine.search(phrase,category,100);
  const count=matched.length;
  const visible=matched.slice(0,visibleLimit);
  const suffix=count===1?"wynik":[2,3,4].includes(count%10)&&![12,13,14].includes(count%100)?"wyniki":"wyników";
  const heading=browsing
   ?(category==="all"?"Wybierz temat: ":"Materiały w kategorii: ")
   :(matched.some(item=>item.similar)?"Podobne materiały: ":"Znaleziono: ");
  counter.textContent=heading+count+" "+suffix+(count>visible.length?" · pokazano "+visible.length+" z "+count:"");
  if(more)more.hidden=count<=visible.length;
  if(!appendFrom)results.replaceChildren();
  let firstNewCard;
  for(const item of visible.slice(appendFrom)){
   const card=document.createElement("a");
   card.href=publicHref(item.href);
   card.className="site-search-card";
   card.dataset.resultCategory=item.category;
   const path=String(item.id);
   const type=path.startsWith("faq:")?"faq":path.includes("/uslugi/")?"service":path.includes("/wiedza/")||path.includes("/poradniki/")?"guide":path.includes("/lokalnie/")?"local":path.includes("/kampanie/")||path.includes("/kontakt.html")?"contact":path.includes("/plan-dzialania.html")?"planner":"info";
   card.dataset.resultType=type;
   const typeLabels={faq:"Pytanie i odpowiedź",service:"Usługa",guide:"Poradnik",local:"Informacje lokalne",contact:"Kontakt i zgłoszenie",planner:"Broszury i plan",info:"Informacje"};
   const meta=document.createElement("div");meta.className="site-search-meta";
   const tag=document.createElement("span");tag.className="site-search-tag";tag.textContent=typeLabels[type];
   meta.append(tag);
   if(item.category!=="inne"){const topic=document.createElement("span");topic.className="site-search-topic";topic.textContent=labels[item.category]||"Informacje";meta.append(topic);}
   const title=document.createElement("h3");title.textContent=item.title;
   const desc=document.createElement("span");desc.className="site-search-description";desc.textContent=item.description;
   const tail=document.createElement("span");tail.className="site-search-cta";tail.textContent="Otwórz materiał ↗";
   card.append(meta,title,desc,tail);
   results.append(card);
   firstNewCard??=card;
  }
  if(appendFrom)firstNewCard?.focus();
  // No-results messaging is only meaningful after an actual search.
  empty.hidden=matched.length!==0||browsing;
  // Do not suggest the selected topic's adviser if the query has material elsewhere.
  const widerMatches=!empty.hidden&&category!=="all"&&engine.search(phrase,"all",1).length>0;
  if(emptyTitle)emptyTitle.textContent=widerMatches?"Są materiały w innych tematach.":"Nie znaleziono takiego materiału.";
  if(emptyDescription)emptyDescription.textContent=widerMatches?"Pokaż je bez ponownego wpisywania pytania.":"Wpisz inne słowo albo skorzystaj z bezpośredniego kontaktu.";
  const inferredTopic=!browsing&&matched.length===0&&category==="all"?inferTopic(phrase):"";
  const suggestedTopic=category!=="all"?category:inferredTopic;
  const guided=Boolean(contactByTopic[suggestedTopic]);
  if(emptyContact){
   emptyContact.hidden=widerMatches;
   emptyContact.href=publicHref(contactByTopic[suggestedTopic]||"/v2/kontakt.html");
   emptyContact.textContent=guided?"Przejdź do kontaktu — "+labels[suggestedTopic]:"Przejdź do kontaktu";
  }
  if(emptySuggestion){
   emptySuggestion.hidden=empty.hidden||!guided||widerMatches;
   emptySuggestion.textContent=!guided?"":category==="all"
    ?"Wstępna podpowiedź na podstawie użytych słów: "+labels[suggestedTopic]+". To nie jest ocena Twojej sprawy ani gwarancja świadczenia."
    :"Wybrany filtr: "+labels[suggestedTopic]+". Możesz skontaktować się bezpośrednio w tym temacie.";
  }
  // Show one-tap contact only for a known or explicitly selected topic.
  // Never copy the visitor's query into a telephone or email URL.
  if(emptyDirect&&emptyPhone&&emptyMail){
   emptyDirect.hidden=empty.hidden||!guided||widerMatches;
   if(!emptyDirect.hidden){
    const support=suggestedTopic==="swiadczenie"||suggestedTopic==="renty";
    const adviser=support?"Paulina":"Wojciech";
    const phone=support?"500 171 531":"796 441 345";
    emptyPhone.href=support?"tel:+48500171531":"tel:+48796441345";
    emptyPhone.textContent="Zadzwoń do "+(support?"Pauliny":"Wojciecha")+": "+phone;
    emptyMail.href="mailto:"+(support?"paulina.chandrala@votum-ds.pl":"wojciech.obieglo@votum-ds.pl")
     +"?subject="+encodeURIComponent("Zapytanie Twoja Sprawa: "+labels[suggestedTopic]);
    emptyMail.textContent="Napisz e-mail do "+(support?"Pauliny":"Wojciecha");
   }
  }
  // A query under a narrow filter may have relevant results elsewhere.
  // Offer a one-tap scope change while retaining the visitor's exact phrase.
  if(searchEverywhere)searchEverywhere.hidden=!widerMatches;
  syncEmptyChat();
  reset.hidden=!phrase&&category==="all";
  if(clearPhrase)clearPhrase.hidden=input.value.length===0;
  if(jump)jump.hidden=!phrase||matched.length===0;
  for(const tab of tabs)tab.setAttribute("aria-pressed",String(tab.dataset.searchCategory===category));
 };
 const syncEmptyChat=()=>{
  if(!emptyChat)return;
  const wider=searchEverywhere?.hidden===false;
  emptyChat.hidden=empty.hidden||wider||document.getElementById("zapytaj")?.getAttribute("href")!=="#zapytaj";
  if(emptyDescription&&!empty.hidden&&!wider)emptyDescription.textContent=emptyChat.hidden
   ?"Wpisz inne słowo albo skorzystaj z bezpośredniego kontaktu."
   :"Spróbuj innego hasła, zapytaj pomocnika lub skontaktuj się z nami.";
 };
 const restart=()=>{visibleLimit=pageSize;render();};
 // Fixed public examples still have usable URLs for opening in another tab.
 for(const link of host.querySelectorAll('.search-hints a[href^="?q="]')){
  const sample=new URLSearchParams(link.getAttribute("href")).get("q");
  if(!sample)continue;
  link.addEventListener("click",event=>{
   if(event.defaultPrevented||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||(event.button!==undefined&&event.button!==0))return;
   event.preventDefault();
   category="all";input.value=sample.slice(0,120);restart();
   (results.firstElementChild||input).focus();
  });
 }
 const focusResults=()=>{
  if(!input.value.trim()||!results.firstElementChild)return false;
  const first=results.firstElementChild;
  first.focus({preventScroll:true});
  first.scrollIntoView({block:"start",behavior:"instant"});
  return true;
 };
 jump?.addEventListener("click",focusResults);
 input.addEventListener("input",restart);
 const clearSearchPhrase=()=>{
  input.value="";
  restart();
  input.focus();
 };
 input.addEventListener("keydown",event=>{
  if(event.defaultPrevented||event.key!=="Enter"||event.isComposing||event.keyCode===229||
     event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
  if(focusResults()){event.preventDefault();return;}
  if(!input.value.trim()||empty.hidden)return;
  const next=searchEverywhere&&!searchEverywhere.hidden?searchEverywhere:emptyContact;
  if(!next||next.hidden)return;
  event.preventDefault();
  next.focus({preventScroll:true});
  next.scrollIntoView({block:"center",behavior:"instant"});
 });
 input.addEventListener("keydown",event=>{
  if(event.defaultPrevented||event.key!=="Escape"||event.isComposing||event.keyCode===229||
     event.altKey||event.ctrlKey||event.metaKey||event.shiftKey||!input.value.length)return;
  event.preventDefault();
  clearSearchPhrase();
 });
 clearPhrase?.addEventListener("click",clearSearchPhrase);
 more?.addEventListener("click",()=>{
  const appendFrom=visibleLimit;
  visibleLimit+=pageSize;
  render({appendFrom});
 });
 searchEverywhere?.addEventListener("click",()=>{
  category="all";restart();
  (results.firstElementChild||input).focus();
 });
 tabs.forEach(tab=>tab.addEventListener("click",()=>{
  category=tab.dataset.searchCategory;
  restart();
 }));
 reset.addEventListener("click",()=>{
  category="all";input.value="";restart();input.focus();
 });
 render();
 // The deferred chat assistant is initialized after the search script.
 if(emptyChat)window.addEventListener("DOMContentLoaded",syncEmptyChat,{once:true});
 // Reveal interactive controls only after the local search engine
 // successfully populated results; otherwise show the static service links.
 host.dataset.searchReady="true";
 const staticFallback=host.querySelector("[data-search-fallback]");
 if(staticFallback)staticFallback.hidden=true;
})();
