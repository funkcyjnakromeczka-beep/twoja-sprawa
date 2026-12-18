#!/usr/bin/env node
/* Test biblioteki wiedzy, bez sieci i bez rzeczywistych użytkowników. */
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {runInNewContext} from "node:vm";
import {addGuideReadingEstimates,guideReadingMinutes} from "./guide-reading-estimates.mjs";
const js=await readFile("v2/knowledge-hub.js","utf8");
const html=await readFile("v2/wiedza/index.html","utf8");
const readGuide=path=>readFile("v2/"+path,"utf8");
const annotated=await addGuideReadingEstimates(html,readGuide);
const minutes=[...annotated.matchAll(/class="hub-reading-time">Około (\d+) min czytania/g)].map(m=>Number(m[1]));
assert.equal(minutes.length,11);
assert.ok(minutes.every(n=>n>0)&&new Set(minutes).size>1,"Distinct guide lengths produce distinct estimates");
assert.equal(await addGuideReadingEstimates(annotated,()=>{throw Error("Idempotent estimates should not reload sources");}),annotated);
assert.equal(guideReadingMinutes("<article><p>Próba</p><nav>"+(" link".repeat(900))+"</nav></article>"),1);
assert.equal(guideReadingMinutes("<main>Poza poradnikiem</main>"),0);
class Node{
 constructor(textContent="",dataset={}){this.textContent=textContent;this.dataset=dataset;this.events={};this.attrs={};this.value="";this.hidden=false;}
 addEventListener(type,fn){this.events[type]=fn;}
 setAttribute(key,val){this.attrs[key]=val;}
 focus(){this.focused=true;}
 scrollIntoView(){this.revealed=true;}
}
const cards=[
 new Node("Szkody górnicze — Pęknięcia elewacji", {hubCategory:"szkody",hubKeywords:"kostka brukowa"}),
 new Node("Świadczenie wspierające WZON decyzja", {hubCategory:"swiadczenie",hubKeywords:"kwestionariusz WZON"}),
 new Node("Kredyty PLN SKD umowa", {hubCategory:"skd"}),
 new Node("Renta powypadkowa", {hubCategory:"renty",hubKeywords:"waloryzacja renty"})
];
cards[0].textContent+=" Około 3 min czytania.";
cards[0].querySelector=()=>({textContent:"Około 3 min czytania."});
const input=new Node(),status=new Node(),empty=new Node(),reset=new Node(),clearPhrase=new Node();
const searchControls=new Node(),staticHint=new Node();
searchControls.hidden=true;
const fullSearch=[new Node(),new Node()];
empty.querySelector=selector=>selector==="[data-hub-full-search]"?fullSearch[0]:null;
const expand=new Node(),emptyContact=new Node(),emptyMessage=new Node();
const filters=["all","szkody","swiadczenie","skd","renty"].map(k=>new Node(k,{hubFilter:k}));
const quickTopics=["pęknięcia","ugoda","decyzja WZON","renta","dokumenty SKD","słup"].map(q=>new Node(q,{hubQuickQuery:q}));
const hub={
 querySelector:selector=>({"[data-hub-search-controls]":searchControls,"[data-hub-static-hint]":staticHint,"#hub-search":input,"[data-hub-count]":status,"#hub-empty":empty,"[data-hub-reset]":reset,"[data-hub-clear-phrase]":clearPhrase,"[data-hub-expand]":expand,"[data-hub-empty-contact]":emptyContact,"[data-hub-empty-message]":emptyMessage})[selector]||null,
 querySelectorAll:selector=>selector==="[data-hub-filter]"?filters:selector==="[data-hub-category]"?cards:selector==="[data-hub-full-search]"?fullSearch:selector==="[data-hub-quick-query]"?quickTopics:[]
};
runInNewContext(js,{document:{querySelector:sel=>sel==="[data-knowledge-hub]"?hub:null},String,URLSearchParams});
assert.equal(status.textContent,"Widoczne: 4 artykuły");
assert.equal(searchControls.hidden,false);
assert.equal(staticHint.hidden,true);
assert.ok(html.includes("data-hub-search-controls hidden"));
assert.equal(cards.filter(x=>!x.hidden).length,4);
// Suggested topics narrow the article list, without routing users to a form.
let prevented=false;
quickTopics[0].events.click({button:0,preventDefault(){prevented=true;}});
assert.equal(prevented,true);
assert.equal(input.value,"pęknięcia");
assert.equal(input.focused,undefined,"Topic activation should not focus the text field");
assert.equal(cards[0].focused,true);
assert.equal(cards[0].revealed,true);
assert.equal(status.textContent,"Widoczne: 1 artykuł");
assert.equal(quickTopics[0].attrs["data-active"],"true");
assert.equal(filters[0].attrs["aria-pressed"],"true");
quickTopics[1].events.click({button:0,ctrlKey:true,preventDefault(){throw Error("Modified click intercepted");}});
reset.events.click();
assert.equal(status.textContent,"Widoczne: 4 artykuły");
// Everyday-language aliases map to the right reviewed guide, not to random pages.
for(const [query,index] of [["kostka brukowa",0],["kwestionariusz WZON",1],["waloryzacja renty",3]]){
 input.value=query;input.events.input();
 assert.equal(cards.filter(x=>!x.hidden).length,1,"Alias should return one guide: "+query);
 assert.equal(cards[index].hidden,false,"Alias routed to wrong guide: "+query);
}
reset.events.click();
// Questions and inflected forms are a fallback; exact aliases keep precedence.
for(const [query,index] of [["Jak przygotować kwestionariusz WZON?",1],["Jak sprawdzić pęknięcie elewacji?",0],["Czy mogę sprawdzić waloryzację renty?",3],["Jak sprawdzić umowę SKD?",2]]){
 input.value=query;input.events.input();
 assert.equal(cards.filter(x=>!x.hidden).length,1,"Question should match one guide: "+query);
 assert.equal(cards[index].hidden,false,"Question routed to wrong topic: "+query);
 assert.equal(status.textContent,"Podobne materiały: 1 artykuł");
}
input.value="czytania";input.events.input();
assert.ok(cards.every(x=>x.hidden),"Reading time is a label, not a search keyword");
input.value="WZON kosmiczny";input.events.input();
assert.ok(cards.every(x=>x.hidden),"Unrelated meaningful term must not be discarded");
input.value="Jak?";input.events.input();
assert.ok(cards.every(x=>x.hidden),"Question words alone must not trigger arbitrary matches");
reset.events.click();
filters.find(x=>x.dataset.hubFilter==="szkody").events.click();
assert.equal(status.textContent,"Widoczne: 1 artykuł");
assert.equal(cards[0].hidden,false);
assert.equal(cards[1].hidden,true);
input.value="PEKNIECIA";
input.events.input();
assert.equal(cards[0].hidden,false,"Searching without Polish accents should match");
input.value="elewacji pekniecia";
input.events.input();
assert.equal(cards[0].hidden,false,"Search should match reversed words without accents");
input.value="NIE MA";
input.events.input();
assert.equal(cards.every(x=>x.hidden),true);
assert.equal(empty.hidden,false);
for(const link of fullSearch){
 const target=new URL(link.href,"https://twoja-sprawa.pages.dev");
 assert.equal(target.pathname,"/szukaj");
 assert.equal(target.searchParams.get("temat"),"szkody");
 assert.equal(target.searchParams.has("q"),false,"Typed phrase must not enter the request query");
 assert.equal(new URLSearchParams(target.hash.slice(1)).get("szukaj"),"NIE MA");
}
assert.equal(reset.hidden,false);
assert.equal(expand.hidden,true,"No guaranteed expansion when the whole library has no matches");
assert.equal(emptyContact.hidden,false);
assert.equal(emptyContact.href,"/v2/kontakt.html?usluga=szkody#formularz");
assert.ok(emptyContact.textContent.includes("Wojciechem"));
assert.equal(clearPhrase.hidden,false);
input.focused=false;
clearPhrase.events.click();
assert.equal(input.value,"");
assert.equal(input.focused,true,"Clearing the phrase returns to search");
assert.equal(clearPhrase.hidden,true);
assert.equal(reset.hidden,false,"Full reset remains available with a selected category");
assert.equal(filters[1].attrs["aria-pressed"],"true","Clearing the phrase preserves category");
assert.equal(status.textContent,"Widoczne: 1 artykuł");
for(const link of fullSearch){
 const target=new URL(link.href,"https://twoja-sprawa.pages.dev");
 assert.equal(target.searchParams.get("temat"),"szkody");
 assert.equal(target.hash,"","Cleared phrase must not persist in handoff");
}

input.value="Jak przygotować kwestionariusz WZON?";input.events.input();
assert.equal(empty.hidden,false);
assert.equal(expand.hidden,false,"An inflected match in another category should reveal widening");
assert.equal(emptyContact.hidden,true,"Do not point at the previous category adviser when useful articles exist");
assert.ok(emptyMessage.textContent.includes("w innych tematach"));
expand.events.click();
assert.equal(input.value,"Jak przygotować kwestionariusz WZON?");
assert.equal(cards[1].hidden,false);
assert.equal(cards[1].focused,true,"Widening search moves focus to the first result");
assert.equal(cards[1].revealed,true);
assert.equal(empty.hidden,true);
assert.equal(expand.hidden,true);
assert.equal(emptyContact.hidden,true);
assert.equal(filters[0].attrs["aria-pressed"],"true");
filters.find(x=>x.dataset.hubFilter==="swiadczenie").events.click();
input.value="nieznany xyz";input.events.input();
assert.equal(emptyContact.hidden,false);
assert.equal(emptyContact.href,"/v2/kontakt.html?usluga=swiadczenie#formularz");
assert.ok(emptyContact.textContent.includes("Pauliną"));
assert.equal(expand.hidden,true);
filters[0].events.click();
assert.equal(emptyContact.hidden,true,"No adviser guessing with all topics selected");
assert.equal(input.value,"nieznany xyz");
reset.events.click();
assert.equal(input.value,"");
assert.equal(input.focused,true);
assert.equal(cards.filter(x=>!x.hidden).length,4);
assert.equal(filters[0].attrs["aria-pressed"],"true");
assert.ok(fullSearch.every(x=>x.href==="/szukaj"),"Reset should clear carried query and category");
input.value="";
input.events.input();
filters[0].events.click();
assert.equal(cards.filter(x=>!x.hidden).length,4);
assert.ok(html.includes('role="status" aria-live="polite"'));
assert.ok(html.includes('aria-controls="hub-results"'));
assert.equal((html.match(/<a class="hub-card(?:\s|")/g)||[]).length,11);
assert.equal((html.match(/data-hub-full-search/g)||[]).length,2);
const allAliases=[...html.matchAll(/<a class="hub-card[^>]*data-hub-keywords="([^"]+)"/g)].map(x=>x[1]);
assert.equal(allAliases.length,11,"All article cards need curated plain-language synonyms");
assert.ok(allAliases.every(x=>x.length<170),"Search aliases should stay concise");
assert.ok(html.includes('class="hub-search-hint"'),"Guide search aliases must be discoverable");
const quickMarkup=html.match(/<div class="hub-quick-topics"[\s\S]*?<\/div>/)?.[0]||"";
assert.equal((quickMarkup.match(/data-hub-quick-query=/g)||[]).length,6,"Six popular-topic links must exist");
assert.equal((quickMarkup.match(/href="\/v2\/wiedza\//g)||[]).length,6,"Each suggested topic must work without JS");
assert.ok(quickMarkup.includes('aria-label="Popularne tematy poradników"'));
assert.ok((await readFile("v2/knowledge-hub.css","utf8")).includes(".hub-quick-topics a:focus-visible"),
 "Quick links need visible keyboard focus");

// The directory must stay distinct from the client-filterable article hub
// and use real, indexable service and local mining URLs.
const directory=html.match(/<section class="hub-services-index"[\s\S]*?<\/section>/)?.[0]||"";
assert.ok(directory.includes('id="hub-services-index-title"'),"Visible service directory title missing");
assert.equal((directory.match(/class="hub-service-directory"/g)||[]).length,1);
assert.equal((directory.match(/class="hub-local-directory"/g)||[]).length,1);
const canonicalTargets=[
 "uslugi/szkody-gornicze",
 "uslugi/swiadczenie-wspierajace",
 "uslugi/kredyty-pln",
 "uslugi/renty-powypadkowe",
 "uslugi/kredyty-frankowe",
 "uslugi/sluzebnosc-przesylu",
 "lokalnie/szkody-gornicze-lubin",
 "lokalnie/szkody-gornicze-polkowice"
];
const links=[...directory.matchAll(/href="(\/v2\/[^"]+)"/g)].map(m=>m[1]);
assert.equal(links.length,8,"Exactly six services and two local mining routes must appear");
for(const slug of canonicalTargets){
 assert.equal(links.filter(x=>x==="/v2/"+slug+".html").length,1,slug+" absent or duplicated");
}
assert.ok(!directory.includes("schema.org")&&!directory.includes("utm_")&&!directory.includes("access_key"));
assert.ok(html.indexOf('class="hub-services-index"')<html.indexOf('data-knowledge-hub'),
 "Service directory should precede article search and stay visible independent of filters");


const readingPaths=html.match(/<section class="hub-reading-paths"[\s\S]*?<\/section>/)?.[0]||"";
assert.ok(readingPaths.includes('aria-labelledby="hub-reading-paths-title"'),"Reading paths need an accessible heading");
assert.equal((readingPaths.match(/class="hub-reading-card"/g)||[]).length,6,"Six thematic reading paths required");
assert.equal((readingPaths.match(/<ol>/g)||[]).length,6,"Each path needs an ordered, practical checklist");
const readingHrefs=[...readingPaths.matchAll(/href="([^"]+)"/g)].map(([,url])=>url.replaceAll("&amp;","&"));
assert.equal(readingHrefs.length,19,"Thirteen reading links and six direct contact shortcuts");
const directContacts=[...readingPaths.matchAll(/data-hub-contact="([^"]+)" href="([^"]+)"/g)];
assert.deepEqual(directContacts.map(m=>m[1]),["szkody","swiadczenie","skd","renty","franki","przesyl"]);
for(const [,code,href] of directContacts)assert.equal(href,"/v2/kontakt.html?usluga="+code+"#formularz");
assert.ok(readingHrefs.includes("/v2/wiedza/swiadczenie-wspierajace-dokumenty.html#przygotowanie-przed-ocena"),
 "WZON reading path must link directly to the preparation guide");
for(const dest of [
"/v2/wiedza/drobne-pekniecia-szkody-gornicze.html",
"/v2/uslugi/szkody-gornicze.html",
"/v2/wiedza/swiadczenie-wspierajace-2026-wzon-zus.html#sciezka-po-decyzji-wzon",
"/v2/uslugi/swiadczenie-wspierajace.html",
"/v2/uslugi/kredyty-pln.html",
"/v2/wiedza/kredyt-pln-dokumenty-skd.html#tresc-lista-dokumentow-na-poczatek",
"/v2/wiedza/renta-powypadkowa-dokumenty.html",
"/v2/uslugi/renty-powypadkowe.html",
"/v2/poradniki/frankowicze-lista-kontrolna.html",
"/v2/uslugi/kredyty-frankowe.html#ugoda-chf",
"/v2/wiedza/sluzebnosc-przesylu-slup-na-dzialce.html",
"/v2/uslugi/sluzebnosc-przesylu.html"
])assert.equal(readingHrefs.filter(x=>x===dest).length,1,"Missing or duplicate first-step link: "+dest);
assert.ok(html.indexOf('class="hub-services-index"')<html.indexOf('class="hub-reading-paths"')&&
 html.indexOf('class="hub-reading-paths"')<html.indexOf('data-knowledge-hub'),
 "First-step cards must remain visible before search filters, without JavaScript");
assert.ok(!readingPaths.includes("<form")&&!readingPaths.includes("type=\"submit\"")&&!readingPaths.includes("data-contact-form"),
 "Reading paths must not collect sensitive information");
const pathCss=await readFile("v2/knowledge-hub.css","utf8");
assert.ok(pathCss.includes(".hub-reading-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))")&&pathCss.includes("@media(max-width:950px)")&&
 pathCss.includes(".hub-reading-actions a:focus-visible"),
 "First-step cards need responsive layout and visible keyboard focus");

console.log("OK: hub filters, accent-insensitive search, no results, reset, keyboard controls and 11 article cards.");

// Three direct jump links and the same six visual topics as the homepage.
const jumps=html.match(/<nav class="hub-jump-links"[\s\S]*?<\/nav>/)?.[0]||"";
assert.equal((jumps.match(/<a href="#/g)||[]).length,3);
for(const [,id] of jumps.matchAll(/href="#([^"]+)"/g))assert.ok(html.includes('id="'+id+'"'));
assert.equal((directory.match(/class="hub-topic-icon"/g)||[]).length,6);
assert.equal((html.match(/class="hub-article-top"/g)||[]).length,11);
assert.ok(pathCss.includes(".hub-jump-links a:focus-visible")&&pathCss.includes(".hub-article-top"));
console.log("HUB_VISUAL_NAV_OK: 3 jump links, 6 topic icons, 11 article icons.");

// Escape clears only the typed phrase and keeps the selected topic.
reset.events.click();
const miningFilter=filters.find(x=>x.dataset.hubFilter==="szkody");
miningFilter.events.click();
input.value="brak dopasowania";
input.events.input();
assert.ok(cards.every(x=>x.hidden));
const shouldNotClear=()=>{throw Error("Escape consumed during composition or with modifiers");};
input.events.keydown({key:"Escape",isComposing:true,preventDefault:shouldNotClear});
input.events.keydown({key:"Escape",ctrlKey:true,preventDefault:shouldNotClear});
assert.equal(input.value,"brak dopasowania");
let escaped=false;
input.focused=false;
input.events.keydown({key:"Escape",preventDefault(){escaped=true;}});
assert.equal(escaped,true);
assert.equal(input.value,"");
assert.equal(miningFilter.attrs["aria-pressed"],"true");
assert.deepEqual(cards.map(x=>x.hidden),[false,true,true,true]);
assert.equal(input.focused,false,"Do not move focus from the active input");
input.events.keydown({key:"Escape",preventDefault(){throw Error("Empty Escape consumed");}});

// Enter moves focus to the next visible search action, without navigation.
let enters=0;
const pressEnter=()=>input.events.keydown({key:"Enter",preventDefault(){enters++;}});
input.value="WZON";
input.events.input();
assert.equal(expand.hidden,false);
expand.focused=false;
pressEnter();
assert.equal(expand.focused,true);
assert.equal(expand.revealed,true);
assert.equal(input.value,"WZON");
assert.equal(miningFilter.attrs["aria-pressed"],"true");
input.value="absolutnie niepasujacy tekst";
input.events.input();
assert.equal(expand.hidden,true);
fullSearch[0].focused=false;
pressEnter();
assert.equal(fullSearch[0].focused,true);
assert.equal(fullSearch[0].revealed,true);
assert.equal(input.value,"absolutnie niepasujacy tekst");
assert.equal(enters,2);
assert.equal(miningFilter.attrs["aria-pressed"],"true");
