#!/usr/bin/env node
/* Test lokalnej bazy FAQ: wyszukiwanie po polsku, siedem kategorii, reset i brak danych sieciowych. */
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {runInNewContext} from "node:vm";
const js=await readFile("v2/faq.js","utf8");
const html=await readFile("v2/faq.html","utf8");
class MockNode{
 constructor(textContent="",data={}){this.textContent=textContent;this.dataset=data;this.events={};this.attrs={};this.value="";this.hidden=false;}
 addEventListener(k,fn){this.events[k]=fn;}
 querySelector(selector){
  if(selector==="summary")return this.summary??=new MockNode(this.textContent);
  return selector===".faq-answer"?{textContent:this.textContent}:null;
 }
 setAttribute(k,v){this.attrs[k]=v;}
 focus(){this.focused=true;}
 scrollIntoView(){this.revealed=true;}
}
const cards=[
 new MockNode("Szkody: pęknięcia ścian i elewacji",{faqCategory:"szkody"}),
 new MockNode("Świadczenie: decyzja WZON i ZUS, 70 punktów",{faqCategory:"swiadczenie"}),
 new MockNode("Renta powypadkowa — waloryzacja",{faqCategory:"renty"}),
 new MockNode("Kredyt PLN i SKD",{faqCategory:"skd"}),
 new MockNode("Służebność przesyłu na działce",{faqCategory:"przesyl"}),
 new MockNode("Kredyty frankowe CHF i ugoda z bankiem",{faqCategory:"franki"}),
 new MockNode("Kontakt i bezpieczeństwo danych",{faqCategory:"kontakt"})
];
const categories=["all","szkody","swiadczenie","renty","skd","przesyl","franki","kontakt"];
const filters=categories.map(k=>new MockNode(k,{faqFilter:k}));
const search=new MockNode(),count=new MockNode(),empty=new MockNode(),reset=new MockNode(),everywhere=new MockNode();
const clearPhrase=new MockNode(),controls=new MockNode(),staticHint=new MockNode();
controls.hidden=true;
const selectors={"[data-faq-clear-phrase]":clearPhrase,"[data-faq-search-controls]":controls,"[data-faq-static-hint]":staticHint,"#faq-search":search,"[data-faq-count]":count,"[data-faq-empty]":empty,"[data-faq-reset]":reset,"[data-faq-everywhere]":everywhere};
const root={querySelector:s=>selectors[s],querySelectorAll:s=>s==="[data-faq-filter]"?filters:s==="[data-faq-category]"?cards:[]};
runInNewContext(js,{document:{querySelector:s=>s==="[data-faq-hub]"?root:null},window:{location:{search:"?temat=all"}},String,URLSearchParams});
assert.equal(count.textContent,"Widoczne: 7 pytań");
assert.equal(controls.hidden,false);
assert.equal(staticHint.hidden,true);
assert.equal(reset.hidden,true);
filters.find(x=>x.dataset.faqFilter==="szkody").events.click();
assert.equal(cards.filter(x=>!x.hidden).length,1);
assert.equal(cards[0].hidden,false);
assert.equal(filters[1].attrs["aria-pressed"],"true");
search.value="PEKNIECIA";search.events.input();
assert.equal(cards.filter(x=>!x.hidden).length,1,"Polish diacritic normalization must work");
search.value="elewacji pekniecia";search.events.input();
assert.equal(cards.filter(x=>!x.hidden).length,1,"Multiword lookup must ignore word order");
search.value="987654-no-match";search.events.input();
assert.equal(cards.every(x=>x.hidden),true);
assert.equal(empty.hidden,false);
assert.equal(clearPhrase.hidden,false);
clearPhrase.events.click();
assert.equal(search.value,"");
assert.equal(search.focused,true);
assert.equal(filters[1].attrs["aria-pressed"],"true");
assert.equal(cards.filter(x=>!x.hidden).length,1);
assert.equal(clearPhrase.hidden,true);
assert.equal(reset.hidden,false);
reset.events.click();
assert.equal(search.value,"");
assert.equal(search.focused,true);
assert.equal(cards.filter(x=>!x.hidden).length,7);
assert.equal(filters[0].attrs["aria-pressed"],"true");
assert.equal(count.textContent,"Widoczne: 7 pytań");
assert.equal(everywhere.hidden,true);
filters.find(x=>x.dataset.faqFilter==="szkody").events.click();
search.value="waloryzacja";search.events.input();
assert.equal(empty.hidden,false);
assert.equal(everywhere.hidden,false,"There is a relevant answer outside the current category");
let usedEnter=false;
search.events.keydown({key:"Enter",preventDefault(){usedEnter=true;}});
assert.equal(usedEnter,true,"Enter should point to the offered wider search");
assert.equal(everywhere.focused,true);
assert.equal(everywhere.revealed,true);
assert.equal(search.value,"waloryzacja");
assert.equal(filters[1].attrs["aria-pressed"],"true");

everywhere.events.click();
assert.equal(search.value,"waloryzacja","Expand the scope without clearing the visitor’s question");
assert.equal(cards[2].summary.focused,true,"Expanding focuses the first matching question");
assert.equal(cards[2].summary.revealed,true,"Expanding reveals the focused question");
assert.equal(filters[0].attrs["aria-pressed"],"true");
assert.equal(cards.filter(x=>!x.hidden).length,1);
assert.equal(cards[2].hidden,false);
assert.equal(empty.hidden,true);
assert.equal(everywhere.hidden,true);
filters.find(x=>x.dataset.faqFilter==="szkody").events.click();
search.value="987654-no-match";search.events.input();
assert.equal(empty.hidden,false);
assert.equal(everywhere.hidden,true,"No suggested action when broadening cannot help");
search.events.keydown({key:"Enter",preventDefault(){throw Error("Enter consumed with no results in any topic");}});
assert.ok(html.includes('data-faq-everywhere aria-controls="faq-list" hidden'));
assert.equal((html.match(/class="faq-card"/g)||[]).length,29);
assert.equal((html.match(/data-faq-filter="/g)||[]).length,8);
assert.ok(html.includes('aria-live="polite"'));
assert.ok(html.includes('data-faq-reset hidden'));
assert.ok(html.includes('data-faq-search-controls hidden'));
assert.ok(html.includes('data-faq-static-hint>'));
assert.ok(js.includes('replaceAll("ł","l")'));
assert.ok(!/\bfetch\s*\(|localStorage|sessionStorage|XMLHttpRequest/.test(js));
console.log("FAQ_OK: 29 pytań, 7 kategorii, usuwanie polskich znaków, brak wyników, reset i zero śledzenia.");

assert.ok(html.includes('class="query-field"')&&html.includes('href="#faq-hub-title"'));
assert.ok(html.includes('aria-hidden="true"><svg'));
