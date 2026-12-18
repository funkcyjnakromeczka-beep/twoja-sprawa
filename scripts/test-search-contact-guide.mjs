#!/usr/bin/env node
/** Offline regression: a zero-result search offers only a cautious relevant adviser route.
 *  No network, Web3Forms posts, storage, geolocation or client data exposure. */
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {runInNewContext} from "node:vm";

const ui=await readFile("v2/site-search.js","utf8");
const page=await readFile("v2/szukaj.html","utf8");
const style=await readFile("v2/site-search.css","utf8");
assert.ok(page.includes('data-search-more aria-controls="search-results" hidden'),"The results expander needs a non-script-safe default and a labelled target");
assert.ok(page.includes('data-search-suggestion hidden'),"Search no-result suggestion placeholder missing");
assert.ok(page.includes('data-search-direct hidden'),"Search no-result direct contact container missing");
assert.ok(page.includes('data-search-everywhere hidden'),"Scope-expansion button must exist only for filtered no-results");
assert.ok(page.includes('data-search-direct-phone')&&page.includes('data-search-direct-email'),"Direct adviser phone and email links missing");
assert.ok(style.includes(".search-page .search-topic-suggestion[hidden]"),"Hidden search suggestion must remain hidden");
assert.ok(style.includes(".search-page .search-topic-direct[hidden]"),"Direct adviser actions must respect hidden state");
assert.ok(style.includes(".search-page .search-expand-scope[hidden]"),"Scope-expansion button must respect hidden state");
assert.ok(ui.includes('contactByTopic[suggestedTopic]'),"Search contact must use the selected or inferred category");
assert.ok(!/\bfetch\s*\(|XMLHttpRequest|localStorage|sessionStorage|sendBeacon/.test(ui),"The search assistant must not track or transmit search phrases");

class MockNode{
 constructor(){this.dataset={};this.events={};this.attributes={};this.children=[];this.value="";this.hidden=false;this.textContent="";this.href="";}
 addEventListener(name,fn){const previous=this.events[name];this.events[name]=previous?(event=>{previous(event);fn(event);}):fn;}
 setAttribute(name,value){this.attributes[name]=value;}
 replaceChildren(...items){this.children=[...items];}
 append(...items){this.children.push(...items);}
 getAttribute(name){return this.attributes[name]??null;}
 get firstElementChild(){return this.children[0]||null;}
 focus(){this.focused=true;}
 scrollIntoView(){this.revealed=true;}
}
const tabs=["all","szkody","swiadczenie","renty","skd","franki","przesyl","inne"].map(category=>{
 const node=new MockNode();node.dataset.searchCategory=category;return node;
});
const input=new MockNode(),results=new MockNode(),counter=new MockNode(),
 empty=new MockNode(),suggestion=new MockNode(),contact=new MockNode(),
 direct=new MockNode(),call=new MockNode(),email=new MockNode(),
 everywhere=new MockNode(),reset=new MockNode(),fallback=new MockNode(),more=new MockNode();
const emptyTitle=new MockNode(),emptyDescription=new MockNode();
const selectorMap={
 "[data-search-empty-title]":emptyTitle,"[data-search-empty-description]":emptyDescription,
 "#site-search-input":input,"[data-search-results]":results,
 "[data-search-count]":counter,"[data-search-empty]":empty,
 "[data-search-suggestion]":suggestion,"[data-search-contact]":contact,
 "[data-search-direct]":direct,"[data-search-direct-phone]":call,
 "[data-search-direct-email]":email,"[data-search-everywhere]":everywhere,
 "[data-search-reset]":reset,"[data-search-fallback]":fallback,"[data-search-more]":more
};
const host=new MockNode();
host.querySelector=selector=>selectorMap[selector]||null;
const popular=new MockNode();popular.setAttribute("href","?q=renta+specjalna");
host.querySelectorAll=selector=>selector==="[data-search-category]"?tabs:
 selector.startsWith(".search-hints")?[popular]:[];
const normalize=value=>String(value||"").toLocaleLowerCase("pl-PL").normalize("NFD").replace(/\p{M}/gu,"").replaceAll("ł","l").replace(/[^a-z0-9]+/g," ").trim().replace(/\s+/g," ");
const many=Array.from({length:32},(_,i)=>({id:"page:fixture-"+i,category:"szkody",href:"/v2/lokalnie/example"+i+".html",title:"Materiał "+i,description:"Opis artykułu"}));
const engine={
 normalize,entries:[],categories:tabs.map(x=>x.dataset.searchCategory),
 search:(phrase,category)=>phrase==="szerokie pytanie"&&category==="all"?many:phrase==="renta specjalna"&&category==="all"
  ?[{id:"page:example",category:"renty",href:"/v2/uslugi/renty-powypadkowe.html",title:"Renty powypadkowe",description:"Materiały o rentach"}]:[]
};
const window={location:{search:""},TwojaSprawaSearch:engine};
const document={querySelector:selector=>selector==="[data-site-search]"?host:null,createElement:()=>new MockNode()};
runInNewContext(ui,{window,document,URLSearchParams,String,Object,Boolean});

assert.equal(host.dataset.searchReady,"true","Local search must initialize without real requests");
assert.equal(fallback.hidden,true,"Interactive search replaces the no-script fallback");
assert.equal(empty.hidden,true,"No-results message should not appear before a query");
assert.equal(suggestion.hidden,true,"Suggestion must not appear before any query");
assert.equal(direct.hidden,true,"Adviser shortcuts must not appear before a query");
assert.equal(everywhere.hidden,true,"Scope-expansion button must not appear before a query");
assert.equal(contact.href,"/kontakt");
tabs.find(x=>x.dataset.searchCategory==="szkody").events.click();
input.value="poprzednia fraza";input.events.input();
popular.events.click({ctrlKey:true,preventDefault(){throw Error("Modified click must remain a native link");}});
assert.equal(input.value,"poprzednia fraza");
let intercepted=false;
popular.events.click({button:0,preventDefault(){intercepted=true;}});
assert.equal(intercepted,true);
assert.equal(input.value,"renta specjalna");
assert.equal(tabs[0].attributes["aria-pressed"],"true");
assert.equal(results.firstElementChild.focused,true);
assert.equal(window.location.search,"","Popular topic should not change the page address");
reset.events.click();

const check=(phrase,contactPath,topic,recipient="",phone="")=>{
 input.value=phrase;input.events.input();
 assert.equal(empty.hidden,false,"Unmatched phrase should display no-results message: "+phrase);
 assert.equal(contact.href,contactPath,"No-results contact sent visitor to wrong adviser: "+phrase);
 assert.equal(suggestion.hidden,!topic,"Unexpected suggestion visibility: "+phrase);
 if(topic)assert.ok(suggestion.textContent.includes(topic),"Suggested topic not explained: "+phrase);
 assert.ok(!contact.href.includes("?q="),"Customer phrase must not travel in a contact URL");
 assert.equal(direct.hidden,!topic,"Direct adviser actions must only appear for a known topic");
 if(topic){
  assert.equal(call.href,"tel:"+phone,"Incorrect adviser phone for "+phrase);
  assert.ok(email.href.startsWith("mailto:"+recipient+"?subject="),"Incorrect adviser email for "+phrase);
  assert.ok(!decodeURIComponent(email.href).includes(phrase),"Raw search phrase must not be copied into email links");
  assert.ok(!email.href.includes("&body="),"An empty enquiry must not preload search text as private email body");
 }
};
for(const [phrase,path,label,recipient,phone] of [
 ["kopalnia zapadlisko xyzz99","/uslugi/szkody-gornicze#formularz","Szkody górnicze","wojciech.obieglo@votum-ds.pl","+48796441345"],
 ["mam 65 punktów ośrodek xxy9","/kampanie/swiadczenie-wspierajace#formularz","Świadczenie wspierające","paulina.chandrala@votum-ds.pl","+48500171531"],
 ["waloryzacja po wypadku xyz012","/uslugi/renty-powypadkowe#formularz","Renty i wypadki","paulina.chandrala@votum-ds.pl","+48500171531"],
 ["kredyt gotówkowy RRSO xyz012","/kampanie/skd#formularz","Sankcja Kredytu Darmowego","wojciech.obieglo@votum-ds.pl","+48796441345"],
 ["frankowicz CHF xyz012","/uslugi/kredyty-frankowe#formularz","CHF","wojciech.obieglo@votum-ds.pl","+48796441345"],
 ["gazociąg służebność xyz012","/uslugi/sluzebnosc-przesylu#formularz","Służebność przesyłu","wojciech.obieglo@votum-ds.pl","+48796441345"],
 ["nieznany temat xyz012","/kontakt","","",""]
 ])check(phrase,path,label,recipient,phone);

// Ambiguous terms cannot be treated as a confident classification.
check("frankowicz skd xyz012","/kontakt","");
assert.equal(suggestion.textContent,"","Ambiguous service hint should be cleared");
assert.equal(direct.hidden,true,"Ambiguous query must not imply an adviser");
const rentTab=tabs.find(tab=>tab.dataset.searchCategory==="renty");
rentTab.events.click();
assert.equal(rentTab.attributes["aria-pressed"],"true");
assert.equal(contact.href,"/uslugi/renty-powypadkowe#formularz","Explicit visitor filter must override a vague phrase");
assert.equal(direct.hidden,false,"Explicit service filter should offer a direct call");
assert.equal(call.href,"tel:+48500171531","Rents filter must contact Paulina");
assert.ok(suggestion.textContent.startsWith("Wybrany filtr:"),"Explicit category must be labeled as selected, not guessed");
assert.equal(everywhere.hidden,true,"A globally unmatched phrase should not offer an empty result list");
const preservedQuery="renta specjalna";
input.value=preservedQuery;input.events.input();
assert.equal(empty.hidden,false,"Fixture should have no results under a restricted category");
assert.equal(everywhere.hidden,false,"Show all-topic results only when they exist");
assert.equal(contact.hidden,true,"Do not point at the filtered adviser when there are results elsewhere");
assert.equal(direct.hidden,true);
assert.match(emptyTitle.textContent,/innych tematach/);
assert.match(emptyDescription.textContent,/bez ponownego wpisywania/);
everywhere.events.click();
assert.equal(input.value,preservedQuery,"Expanding search scope must not erase the visitor's question");
assert.equal(results.children[0].focused,true,"Scope expansion leads to the first result");
assert.equal(tabs[0].attributes["aria-pressed"],"true","Scope-expansion must activate all topics");
assert.equal(empty.hidden,true,"An available all-category result must dismiss no-result guidance");
assert.equal(everywhere.hidden,true,"Scope-expansion must hide after changing scope");
assert.equal(results.children.length,1,"Wider scope must show relevant documents");
assert.equal(results.children[0].href,"/uslugi/renty-powypadkowe","Result should have the canonical public route");
reset.events.click();
assert.equal(input.value,"");
assert.equal(input.focused,true,"Reset should return keyboard focus to the search input");
assert.equal(empty.hidden,true);
assert.equal(suggestion.hidden,true);
assert.equal(direct.hidden,true,"Reset must hide specialist phone and email");
assert.equal(contact.href,"/kontakt","Reset must clear specialist targeting");
assert.equal(contact.hidden,false,"Relevant fallback remains available after resetting");
assert.equal(tabs[0].attributes["aria-pressed"],"true");
assert.equal(more.hidden,true,"The homepage selection does not need a more button");
input.value="szerokie pytanie";input.events.input();
assert.equal(results.children.length,12,"Start with a short batch");
assert.equal(more.hidden,false);
assert.match(counter.textContent,/32 wyniki · pokazano 12 z 32/);
const firstResult=results.children[0];
more.events.click();
assert.equal(input.value,"szerokie pytanie");
assert.equal(results.children.length,24);
assert.equal(results.children[0],firstResult,"Expanding preserves existing result nodes");
assert.equal(results.children[12].focused,true,"Focus moves to the first newly shown result");
more.events.click();
assert.equal(results.children.length,32);
assert.equal(results.children[24].focused,true,"Focus remains useful when the more button disappears");
assert.equal(more.hidden,true);
assert.equal(new Set(results.children.map(result=>result.href)).size,32);
assert.equal(counter.textContent,"Znaleziono: 32 wyniki");
input.value="renta specjalna";input.events.input();
assert.equal(results.children.length,1);assert.equal(more.hidden,true);
input.value="szerokie pytanie";input.events.input();
assert.equal(results.children.length,12,"Changing search resets the batch");
rentTab.events.click();assert.equal(more.hidden,true);assert.equal(results.children.length,0);
tabs[0].events.click();assert.equal(results.children.length,12,"Changing filter resets the batch");
reset.events.click();assert.equal(more.hidden,true);
console.log("SEARCH_CONTACT_GUIDE_OK: specialist routes, ambiguous fallback, all-category search preserving query, privacy and reset.");

reset.events.click();
const miningTab=tabs.find(x=>x.dataset.searchCategory==="szkody");
miningTab.events.click();
let handled=0;
const enter=()=>input.events.keydown({key:"Enter",preventDefault(){handled++;}});
input.value="renta specjalna";input.events.input();
everywhere.focused=false;
enter();
assert.equal(everywhere.focused,true);
assert.equal(everywhere.revealed,true);
assert.equal(input.value,"renta specjalna");
assert.equal(miningTab.attributes["aria-pressed"],"true");
input.value="bez dopasowania xyz012";input.events.input();
contact.focused=false;
enter();
assert.equal(contact.focused,true);
assert.equal(contact.revealed,true);
assert.equal(input.value,"bez dopasowania xyz012");
assert.equal(miningTab.attributes["aria-pressed"],"true");
assert.equal(window.location.search,"");
assert.equal(handled,2);
