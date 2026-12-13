#!/usr/bin/env node
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {toPublicRoute} from "./public-routes.mjs";
const cases=[
 ["/","/"],
 ["/wiedza/","/wiedza/"],
 ["/plan-dzialania.html","/plan-dzialania"],
 ["/kontakt.html","/kontakt"],
 ["/o-nas.html","/o-nas"],
 ["/uslugi/szkody-gornicze.html","/uslugi/szkody-gornicze"],
 ["/uslugi/swiadczenie-wspierajace.html","/uslugi/swiadczenie-wspierajace"],
 ["/wiedza/drobne-pekniecia-szkody-gornicze.html","/wiedza/drobne-pekniecia-szkody-gornicze"],
 ["/lokalnie/szkody-gornicze-lubin.html","/lokalnie/szkody-gornicze-lubin"],
 ["/404.html","/404"],
 ["/kampanie/skd.html","/kampanie/skd"],
 ["/kampanie/swiadczenie-wspierajace.html","/kampanie/swiadczenie-wspierajace"]
];
for(const [source,expected] of cases)assert.equal(toPublicRoute(source),expected);
for(const invalid of ["", "uslugi/a.html", "/kontakt.html?utm=x", "/kontakt.html#formularz", null]){
 assert.throws(()=>toPublicRoute(invalid),TypeError);
}
console.log("OK: 12 canonical Cloudflare routes without HTML extensions and 5 invalid cases.");

// A stale URL should offer full search before the featured service links.
const notFound=await readFile(new URL("../v2/404.html",import.meta.url),"utf8");
const recovery=notFound.match(/<nav class="notfound-actions notfound-quick"[^>]*>([\s\S]*?)<\/nav>/)?.[1];
assert.ok(recovery,"Missing early 404 recovery navigation");
assert.equal(recovery.match(/href="([^"]+)"/)?.[1],"/v2/szukaj.html");
for(const href of ["/v2/szukaj.html","/v2/","/v2/plan-dzialania.html#brochure-library-heading","/v2/wiedza/","/v2/kontakt.html"]){
 assert.equal(notFound.split('href="'+href+'"').length-1,1,"404 recovery missing or duplicated: "+href);
}
console.log("OK: 404 offers search first and retains distinct recovery links.");
