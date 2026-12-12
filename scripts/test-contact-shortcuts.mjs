#!/usr/bin/env node
// Run against the built local site or production. Never sends a lead.
import assert from "node:assert/strict";
import { chromium } from "playwright";

const origin = process.env.CONTACT_TEST_ORIGIN || "https://twoja-sprawa.pages.dev";
const launch = process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {};
const browser = await chromium.launch(launch);
const path = "/kontakt";
const cases = [
 ["szkody","Szkody górnicze","+48796441345"],
 ["swiadczenie","Świadczenie wspierające","+48500171531"],
 ["skd","Kredyt w PLN / SKD","+48796441345"],
 ["renty","Renty powypadkowe","+48500171531"],
 ["franki","Kredyty frankowe CHF","+48796441345"],
 ["przesyl","Służebność przesyłu","+48796441345"]
];
const url = origin + path + "?utm_source=facebook&utm_medium=social";
let attemptedPosts = 0;
async function protect(page) {
 await page.route("**/*",route=>{
  const request = route.request();
  if (request.method() !== "GET" && request.method() !== "HEAD") {
   if (request.isNavigationRequest() || /web3forms|\/api\/|\/submit/.test(request.url())) attemptedPosts++;
   return route.abort();
  }
  if (new URL(request.url()).origin !== new URL(origin).origin) return route.abort();
  return route.continue();
 });
}
try {
 for (const width of [360,1280]) {
  const page = await browser.newPage({viewport:{width,height:820}});
  await protect(page);
  assert.equal((await page.goto(url)).status(), 200);
  const fields = page.locator("#formularz .contact-form");
  const name = fields.locator('input[autocomplete="given-name"]');
  const service = fields.getByLabel("Wybór usługi");
  const panel = page.getByRole("navigation",{name:"Sześć tematów kontaktu"});
  let mainNavigations = 0;
  page.on("framenavigated", frame=>{if(frame===page.mainFrame()) mainNavigations++;});
  await name.fill("Test lokalny");
  for (const [code,label,phone] of cases) {
   const choice = panel.locator('[data-contact-shortcut="'+code+'"]');
   assert.equal(new URL(await choice.getAttribute("href"),url).searchParams.get("usluga"),code);
   if (code === "skd") assert.match(await choice.innerText(),/Sankcja kredytu darmowego \(SKD\)/);
   if (width === 360) await choice.click();
   else { await choice.focus(); await page.keyboard.press("Enter"); }
   assert.equal(await service.inputValue(),label);
   assert.equal(await choice.getAttribute("aria-current"),"true");
   assert.equal(await panel.locator('[aria-current="true"]').count(),1);
   const telephone=fields.locator('.contact-advisor a[href^="tel:"]');
   assert.equal(await telephone.getAttribute("href"),"tel:"+phone);
   assert.equal(await name.inputValue(),"Test lokalny");
   assert.equal(await name.evaluate(element=>element===document.activeElement),true);
   assert.match(await page.locator(".contact-topic-status").textContent(),/Wybrano:/);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth),true);
  }
  await service.selectOption("Inna sprawa");
  assert.equal(await panel.locator('[aria-current="true"]').count(),0);
  assert.equal(await page.locator(".contact-topic-status").textContent(),"");
  assert.equal(page.url(),url,"A topic click must retain attribution and not reload the form");
  assert.equal(mainNavigations,0);
  await page.close();
 }
 // Without JS, the genuine link and the correct mail/phone alternatives remain available.
 const fallback = await browser.newPage({javaScriptEnabled:false,viewport:{width:360,height:800}});
 await protect(fallback);
 await fallback.goto(origin+path);
 await fallback.getByRole("navigation",{name:"Sześć tematów kontaktu"}).getByRole("link",{name:/Świadczenie wspierające/}).click();
 await fallback.waitForURL(/usluga=swiadczenie#formularz$/);
 const phones=fallback.locator(".contact-load-fallback a[href^='tel:']");
 assert.deepEqual(await phones.evaluateAll(links=>links.map(a=>a.getAttribute("href"))),["tel:+48796441345","tel:+48500171531"]);
 assert.equal(attemptedPosts,0);
 console.log("CONTACT_SHORTCUTS_OK: six services × two widths (click + keyboard), adviser routing, selection, preserved input and campaign URL, no-JS fallback, zero submissions.");
} finally {
 await browser.close();
}
