/**
 * Editorially curated adjacent journeys between published, indexable pages.
 * Excludes draft/noindex guides as recommended destinations. No runtime JS.
 * The category-specific links are not legal advice or eligibility assessments.
 */
import {PAGE_PATHS} from "./page-navigation.mjs";
import {shouldIndexRoute} from "./seo-policy.mjs";

const refs=Object.freeze({
 szkody:["uslugi/szkody-gornicze.html","lokalnie/szkody-gornicze-lubin.html","lokalnie/szkody-gornicze-polkowice.html","wiedza/drobne-pekniecia-szkody-gornicze.html","faq.html"],
 swiadczenie:["uslugi/swiadczenie-wspierajace.html","wiedza/swiadczenie-wspierajace-2026-wzon-zus.html","wiedza/swiadczenie-wspierajace-dokumenty.html","faq.html"],
 skd:["uslugi/kredyty-pln.html","wiedza/kredyt-pln-dokumenty-skd.html","faq.html"],
 renty:["uslugi/renty-powypadkowe.html","uslugi/wypadki-przy-pracy.html","faq.html"],
 franki:["uslugi/kredyty-frankowe.html","plan-dzialania.html","faq.html"],
 przesyl:["uslugi/sluzebnosc-przesylu.html","wiedza/sluzebnosc-przesylu-slup-na-dzialce.html","faq.html"]
});
const groups=Object.freeze({
 "uslugi/szkody-gornicze.html":"szkody",
 "lokalnie/szkody-gornicze-lubin.html":"szkody",
 "lokalnie/szkody-gornicze-polkowice.html":"szkody",
 "wiedza/drobne-pekniecia-szkody-gornicze.html":"szkody",
 "wiedza/szkody-gornicze-drobne-pekniecia.html":"szkody",
 "wiedza/ugoda-z-kopalnia-co-sprawdzic.html":"szkody",
 "poradniki/checklista-szkody-gorniczej.html":"szkody",
 "uslugi/swiadczenie-wspierajace.html":"swiadczenie",
 "wiedza/swiadczenie-wspierajace-2026-wzon-zus.html":"swiadczenie",
 "wiedza/swiadczenie-wspierajace-dokumenty.html":"swiadczenie",
 "wiedza/swiadczenie-wspierajace-wzon-zus.html":"swiadczenie",
 "poradniki/swiadczenie-wspierajace-pierwsze-kroki.html":"swiadczenie",
 "uslugi/kredyty-pln.html":"skd",
 "wiedza/kredyt-pln-dokumenty-skd.html":"skd",
 "poradniki/skd-kredyt-pln-lista-kontrolna.html":"skd",
 "uslugi/renty-powypadkowe.html":"renty",
 "uslugi/wypadki-przy-pracy.html":"renty",
 "uslugi/wypadki-komunikacyjne.html":"renty",
 "uslugi/wypadki-w-rolnictwie.html":"renty",
 "wiedza/renta-powypadkowa-dokumenty.html":"renty",
 "wiedza/wypadek-przy-pracy-pierwsze-kroki.html":"renty",
 "poradniki/renta-powypadkowa-dokumenty.html":"renty",
 "uslugi/kredyty-frankowe.html":"franki",
 "poradniki/frankowicze-lista-kontrolna.html":"franki",
 "uslugi/sluzebnosc-przesylu.html":"przesyl",
 "wiedza/sluzebnosc-przesylu-slup-na-dzialce.html":"przesyl",
 "poradniki/sluzebnosc-przesylu-dzialka.html":"przesyl"
});
const titles=Object.freeze({
 "uslugi/szkody-gornicze.html":"Szkody górnicze — zakres pomocy",
 "lokalnie/szkody-gornicze-lubin.html":"Szkody górnicze w Lubinie",
 "lokalnie/szkody-gornicze-polkowice.html":"Szkody górnicze w Polkowicach",
 "wiedza/drobne-pekniecia-szkody-gornicze.html":"Drobne pęknięcia — co dokumentować?",
 "uslugi/swiadczenie-wspierajace.html":"Świadczenie wspierające — WZON i ZUS",
 "wiedza/swiadczenie-wspierajace-2026-wzon-zus.html":"Świadczenie wspierające w 2026 roku",
 "uslugi/kredyty-pln.html":"Kredyty PLN — analiza pod kątem SKD",
 "uslugi/renty-powypadkowe.html":"Renty powypadkowe i waloryzacja",
 "uslugi/wypadki-przy-pracy.html":"Wypadek przy pracy — informacje",
 "uslugi/kredyty-frankowe.html":"Kredyty frankowe — CHF",
 "uslugi/sluzebnosc-przesylu.html":"Służebność przesyłu — urządzenia na działce",
 "wiedza/kredyt-pln-dokumenty-skd.html":"Dokumenty do analizy SKD",
 "wiedza/sluzebnosc-przesylu-slup-na-dzialce.html":"Słup na działce — od czego zacząć?",
 "wiedza/swiadczenie-wspierajace-dokumenty.html":"Jak przygotować kwestionariusz samooceny WZON?",
 "plan-dzialania.html":"Materiały do przygotowania pierwszej rozmowy",
 "faq.html":"Najczęstsze pytania i odpowiedzi",
});
const heading=Object.freeze({
 szkody:"Szkody górnicze — dalsze informacje",
 swiadczenie:"Świadczenie wspierające — dalsze informacje",
 skd:"Kredyt PLN i SKD — dalsze informacje",
 renty:"Renty i sprawy powypadkowe — dalsze informacje",
 franki:"Kredyty frankowe — dalsze informacje",
 przesyl:"Służebność przesyłu — dalsze informacje"
});
// Keep the two actions distinct: read an existing answer or start contact.
const answers=Object.freeze({
 szkody:["pytanie-2-co-fotografowac-przy-podejrzeniu-szkod-gorniczych","Co fotografować przy podejrzeniu szkód?"],
 swiadczenie:["pytanie-7-czym-rozni-sie-decyzja-wzon-od-decyzji-zus","Czym różnią się decyzje WZON i ZUS?"],
 skd:["pytanie-17-jakie-dokumenty-przygotowac-do-analizy-skd","Jakie dokumenty przygotować do analizy SKD?"],
 renty:["pytanie-14-jakie-dokumenty-moga-pomoc-w-analizie-renty","Co przygotować do rozmowy o rencie?"],
 franki:["pytanie-28-dokumenty-kredytu-chf","Co przygotować do analizy kredytu CHF?"],
 przesyl:["pytanie-20-co-przygotowac-gdy-przez-dzialke-przebiega-linia-energetyczn","Co przygotować, gdy linia biegnie przez działkę?"]
});
const refAnswers=Object.freeze({
 "wiedza/ugoda-z-kopalnia-co-sprawdzic.html":["pytanie-5-na-co-zwrocic-uwage-przed-podpisaniem-ugody-z-kopalnia","Co sprawdzić przed podpisaniem ugody z kopalnią?"],
 "wiedza/swiadczenie-wspierajace-2026-wzon-zus.html":["pytanie-11-co-jesli-nie-zgadzam-sie-z-punktacja-wzon","Co zrobić, jeśli nie zgadzasz się z punktacją WZON?"]
});
const specialist=group=>["swiadczenie","renty"].includes(group)?"Paulina Chandrała":"Wojciech Obiegło";
export function relatedNextSteps(path,group){
 const casePage=path.startsWith("uslugi/wypadki-")?path:
   path==="wiedza/wypadek-przy-pracy-pierwsze-kroki.html"?"uslugi/wypadki-przy-pracy.html":null;
 const local=path.startsWith("lokalnie/szkody-gornicze-")?path:null;
 const caseVariant=path==="wiedza/ugoda-z-kopalnia-co-sprawdzic.html"?"?etap=ugoda":
   ["wiedza/drobne-pekniecia-szkody-gornicze.html","wiedza/szkody-gornicze-drobne-pekniecia.html"].includes(path)?"?etap=uszkodzenia&amp;uszkodzenie=sciany":"";
 const route=casePage||local?"/v2/"+(casePage||local)+"#formularz":
   caseVariant?"/v2/uslugi/szkody-gornicze.html"+caseVariant+"#formularz":
   "/v2/kontakt.html?usluga="+group+"#formularz";
 const [id,label]=refAnswers[path]||answers[group];
 return {route,person:casePage?"Wojciech Obiegło":specialist(group),faq:"/v2/faq.html?temat="+group+"#"+id,label};
}
const miningCommunity=Object.freeze({
 url:"https://www.facebook.com/groups/1023966800026919/",
 title:"Szkody górnicze w Lubinie, Polkowicach i okolicy"
});
const supportCommunity=Object.freeze({
 url:"https://www.facebook.com/groups/twojasprawa.swiadczenia.renty",
 title:"Świadczenie wspierające i renty powypadkowe"
});
const communities=Object.freeze({
 "lokalnie/szkody-gornicze-lubin.html":miningCommunity,
 "lokalnie/szkody-gornicze-polkowice.html":miningCommunity,
 "wiedza/drobne-pekniecia-szkody-gornicze.html":miningCommunity,
 "wiedza/swiadczenie-wspierajace-2026-wzon-zus.html":supportCommunity,
 "wiedza/swiadczenie-wspierajace-dokumenty.html":supportCommunity,
 "wiedza/renta-powypadkowa-dokumenty.html":supportCommunity
});
function communityPanel(path){
 const group=communities[path];
 if(!group)return "";
 return '<aside class="related-community" aria-label="Grupa tematyczna na Facebooku">'+
  '<div><h2>'+group.title+'</h2>'+
  '<p>W publicznej grupie możesz zadać ogólne pytanie. Nie publikuj adresu, danych osobowych ani skanów dokumentów.</p></div>'+
  '<a href="'+group.url+'" rel="external">Zobacz grupę na Facebooku <span aria-hidden="true">↗</span></a></aside>';
}
export const RELATED_GROUPS=groups;
export const RELATED_REFS=refs;
export function appendRelatedContent(markup,path){
 const group=groups[path];
 if(!group)return {html:markup,changes:[]};
 if(markup.includes('class="related-content-links"'))return {html:markup,changes:[]};
 // Prefer a genuinely contextual editorial link already visible in the local
 // mining guide. Repeating the same destination in the automated panel would
 // create a redundant link rather than a useful additional recommendation.
 const target=refs[group].filter(p=>{
  if(p===path||p==="faq.html")return false;
  if(path.startsWith("lokalnie/")&&p==="wiedza/drobne-pekniecia-szkody-gornicze.html"
    &&markup.includes('href="/v2/'+p+'"'))return false;
  return true;
 }).slice(0,3).concat("faq.html");
 if(target.length<2)throw new Error("Insufficient curated links: "+path);
 const changes=[];
 for(const p of target){
  if(!PAGE_PATHS.includes(p)||!shouldIndexRoute("/"+p))
   throw new Error("Draft, missing or noindex destination: "+path+" -> "+p);
  if(!titles[p])throw new Error("Missing public link label: "+p);
  if(p!=="faq.html")changes.push({kind:"curated-related-link",detail:path+" -> "+p});
 }
 const next=relatedNextSteps(path,group);
 const links=target.map(p=>p==="faq.html"
  ?'<li><a href="'+next.faq+'" class="related-answer">'+next.label+' <span aria-hidden="true">↗</span></a></li>'
  :'<li><a href="/v2/'+p+(p==="plan-dzialania.html"?"?broszura=kredyty-frankowe#broszura":"")+'">'+titles[p]+' <span aria-hidden="true">↗</span></a></li>').join("");
 const panel='<aside class="related-content-links" aria-label="Powiązane zatwierdzone materiały">'+
  '<h2>'+heading[group]+'</h2>'+
  '<p>Przeczytaj odpowiedź na konkretne pytanie albo wybierz kontakt w tej sprawie.</p>'+
  '<ul>'+links+'</ul>'+
  '<div class="related-next-step"><div><strong>Chcesz omówić swoją sprawę?</strong>'+
  '<p>Opiekun: '+next.person+'. Dokumentów nie musisz wysyłać na początek.</p></div>'+
  '<a href="'+next.route+'" class="related-contact">Przejdź do formularza <span aria-hidden="true">↗</span></a></div></aside>';
 changes.push({kind:"related-contextual-answer",detail:path+" -> "+next.faq});
 changes.push({kind:"related-contextual-contact",detail:path+" -> "+next.route});
 // Keep the return-to-top control as the last element of the main content.
 const returnTop=/<p class="content-return-top">/;
 let html=markup;
 const mainOpen=/<main\b[^>]*>/i.exec(html),mainEnd=html.indexOf("</main>",mainOpen?.index??0);
 if(!mainOpen||mainEnd<mainOpen.index)throw new Error("Missing main for "+path);
 const inMain=html.slice(mainOpen.index,mainEnd),relative=returnTop.exec(inMain);
 const insert=relative?mainOpen.index+relative.index:mainEnd;
 html=html.slice(0,insert)+panel+communityPanel(path)+html.slice(insert);
 if(communities[path])changes.push({kind:"community-link",detail:path+" -> "+communities[path].url});
 if(!html.includes('href="/v2/related-content.css"'))
  html=html.replace("</head>",'<link rel="stylesheet" href="/v2/related-content.css"></head>');
 changes.push({kind:"related-panel",detail:path+" ("+target.length+" links)"});
 return {html,changes};
}
