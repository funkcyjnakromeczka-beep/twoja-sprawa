#!/usr/bin/env node
/** Free local-site Chromium QA and screenshots; no lead submissions, no TinyFish. */
import {spawn} from "node:child_process";
import {connect} from "node:net";
import {mkdir} from "node:fs/promises";
import {chromium} from "playwright";
const origin="http://127.0.0.1:4173";
// The preview uses Python http.server, which does not rewrite extensionless Cloudflare routes.
const localPreviewUrl=(pathname,search="",hash="")=>origin+(pathname==="/"||pathname.endsWith("/")||/\.[a-z0-9]+$/i.test(pathname)?pathname:pathname+".html")+search+hash;
const server=spawn("python3",["-m","http.server","4173","--bind","127.0.0.1","--directory","dist-preview"],{stdio:"ignore"});
// Use TCP readiness rather than an early aborted Undici HTTP fetch,
// which can trigger a Node 22 parser assertion against Python http.server.
const wait=async()=>{
 for(let i=0;i<70;i++){
  const ready=await new Promise(resolve=>{
   const socket=connect({host:"127.0.0.1",port:4173});
   socket.setTimeout(500);
   socket.once("connect",()=>{socket.destroy();resolve(true);});
   socket.once("error",()=>resolve(false));
   socket.once("timeout",()=>{socket.destroy();resolve(false);});
  });
  if(ready)return;
  await new Promise(resolve=>setTimeout(resolve,200));
 }
 throw Error("Preview server unavailable");
};
let browser;
const checks=[];
try{
 await wait();
 await mkdir("screenshots",{recursive:true});
 browser=await chromium.launch({headless:true,args:["--no-sandbox"]});
 // Six real brochure renders: verify browser-generated pages, print layout, adviser and mobile overflow.
 const brochureCases=[
  ["szkody-gornicze","Wojciech Obiegło"],
  ["swiadczenie-wspierajace","Paulina Chandrała"],
  ["renty-powypadkowe","Paulina Chandrała"],
  ["skd","Wojciech Obiegło"],
  ["kredyty-frankowe","Wojciech Obiegło"],
  ["sluzebnosc-przesylu","Wojciech Obiegło"]
 ];
 for(const [slug,advisor] of brochureCases){
  const brochurePage=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});
  try{
   const route=origin+"/plan-dzialania.html?broszura="+slug+"#broszura";
   // Remote partner logos must not block the local brochure readiness test.
   const res=await brochurePage.goto(route,{waitUntil:"domcontentloaded",timeout:30000});
   if(!res?.ok())throw Error("Brochure route failed: "+slug);
   await brochurePage.locator("body.ts-brochure-ready").waitFor({state:"attached",timeout:10000});
   const panels=brochurePage.locator(".ts-brochure-panel");
   if(await panels.count()!==6)throw Error("Brochure should have two three-panel spreads: "+slug);
   if(await brochurePage.locator(".ts-brochure-rule").count()!==4)throw Error("Brochure requires four short rules: "+slug);
   if(!await brochurePage.locator(".ts-brochure-advisor").innerText().then(x=>x.includes(advisor)))throw Error("Brochure wrong adviser: "+slug);
   if(!await brochurePage.locator(".ts-brochure-print").first().isVisible())throw Error("Print control not visible: "+slug);
   const over=await brochurePage.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
   if(over>2)throw Error("Brochure mobile overflow "+over+"px for "+slug);
   const qr=brochurePage.locator(".ts-brochure-qr-image");
   if(await qr.count()!==1)throw Error("One offline QR per brochure required: "+slug);
   await brochurePage.waitForFunction(()=>{const img=document.querySelector(".ts-brochure-qr-image");return !!img&&img.complete&&img.naturalWidth>0;},{},{timeout:10000});
   const qrLoaded=await qr.evaluate(img=>img.complete&&img.naturalWidth>0);
   if(!qrLoaded)throw Error("Brochure QR SVG is missing or unloadable: "+slug);
   await brochurePage.screenshot({path:"screenshots/broszura-"+slug+"-telefon.png",fullPage:true,animations:"disabled"});
   const pdf=await brochurePage.pdf({path:"screenshots/broszura-"+slug+"-A4.pdf",printBackground:true,preferCSSPageSize:true,format:"A4",landscape:true});
   const pageCount=(pdf.toString("latin1").match(/\/Type\s*\/Page\b/g)||[]).length;
   if(pageCount!==2)throw Error("Brochure A4 should print as 2 landscape pages, got "+pageCount+" for "+slug);
   console.log("BROCHURE_PRINT_OK "+JSON.stringify({slug,advisor,pages:pageCount,printBytes:pdf.length,mobileOverflow:over}));
  }finally{await brochurePage.close();}
 }
 const pages=[
  ["telefon-360","/",360,800],
  ["telefon-390","/",390,844],
  ["tablet-768","/",768,1024],
  ["desktop-1440","/",1440,900],
  ["ulotka-start-telefon","/start.html",390,844],
  ["ulotka-start-desktop","/start.html",1440,900],
  ["kampania-szkody-telefon","/kampanie/szkody-gornicze.html",390,844],
  ["kampania-swiadczenie-telefon","/kampanie/swiadczenie-wspierajace.html",390,844],
  ["kampania-skd-telefon","/kampanie/skd.html",390,844],
  ["kampania-skd-desktop","/kampanie/skd.html",1440,900],
  ["generator-linkow-telefon","/narzedzia/linki-kampanii.html",390,844],
  ["usluga-szkody-telefon","/uslugi/szkody-gornicze.html",390,844],
  ["usluga-swiadczenie-telefon","/uslugi/swiadczenie-wspierajace.html",390,844],
  ["usluga-renty-telefon","/uslugi/renty-powypadkowe.html",390,844],
  ["usluga-frankowicze-telefon","/uslugi/kredyty-frankowe.html",390,844],
  ["usluga-frankowicze-desktop","/uslugi/kredyty-frankowe.html",1440,900],
  ["checklista-frankowicze-telefon","/poradniki/frankowicze-lista-kontrolna.html",390,844],
  ["checklista-skd-telefon","/poradniki/skd-kredyt-pln-lista-kontrolna.html",390,844],
  ["poradnik-telefon","/poradniki/checklista-szkody-gorniczej.html",390,844],
  ["zespol-o-nas-telefon","/o-nas.html",390,844],
  ["kontakt-telefon","/kontakt.html",390,844],
  ["rekrutacja-360","/rekrutacja.html",360,800],
  ["rekrutacja-390","/rekrutacja.html",390,844],
  ["rekrutacja-desktop","/rekrutacja.html",1440,900],
  ["biblioteka-telefon","/wiedza/",390,844],
  ["biblioteka-desktop","/wiedza/",1440,900],
  ["plan-telefon","/plan-dzialania.html",390,844],
  ["plan-desktop","/plan-dzialania.html",1440,900],
  ["faq-telefon","/faq.html",390,844],
  ["faq-desktop","/faq.html",1440,900],
  ["wyszukiwarka-telefon","/szukaj.html",390,844],
  ["wyszukiwarka-desktop","/szukaj.html",1440,900],
  ["wiedza-szkody-telefon","/wiedza/drobne-pekniecia-szkody-gornicze.html",390,844],
  ["wiedza-swiadczenie-telefon","/wiedza/swiadczenie-wspierajace-2026-wzon-zus.html",390,844],
  ["wiedza-swiadczenie-dokumenty-telefon","/wiedza/swiadczenie-wspierajace-dokumenty.html",390,844],
  ["wiedza-wzon-zus-telefon","/wiedza/swiadczenie-wspierajace-wzon-zus.html",390,844],
  ["wiedza-skd-dokumenty-telefon","/wiedza/kredyt-pln-dokumenty-skd.html",390,844],
  ["wiedza-ugoda-telefon","/wiedza/ugoda-z-kopalnia-co-sprawdzic.html",390,844],
  ["wiedza-renta-dokumenty-telefon","/wiedza/renta-powypadkowa-dokumenty.html",390,844],
  ["blad-404-telefon","/404.html",390,844]
 ];
 for(const [name,path,width,height] of pages){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});
  const response=await page.goto(origin+path,{waitUntil:"domcontentloaded",timeout:30000});
  if(!response?.ok())throw Error("HTTP error on "+path);
  const logo=page.locator(".network-brand-bar");
  await logo.waitFor({state:"visible",timeout:10000});
  // Prioritise the real logos, but text fallbacks must remain legible on slow/offline devices.
  await page.waitForFunction(()=>[...document.querySelectorAll(".network-brand-logos img")].every(img=>img.complete&&img.naturalWidth>0),undefined,{timeout:5000}).catch(()=>{});
  // Lazy-loaded portraits may be below the fold. Ensure the browser requests them
  // before measuring image status; full-page screenshots alone are not a loading signal.
  await page.evaluate(()=>{
    for(const img of document.querySelectorAll(".team-spotlight img,.team-portrait-grid img,.service-persona img,.campaign-persona img,.contact-specialist-photo img")){
      img.loading="eager";
    }
  });
  await page.waitForFunction(()=>{
    const portraits=[...document.querySelectorAll(".team-spotlight img,.team-portrait-grid img,.service-persona img,.campaign-persona img,.contact-specialist-photo img")];
    return portraits.every(img=>img.complete&&img.naturalWidth>0);
  },undefined,{timeout:15000}).catch(()=>{});

  await page.screenshot({path:"screenshots/"+name+".png",fullPage:true,animations:"disabled"});
  const measured=await page.evaluate(()=>{
    const bar=document.querySelector(".network-brand-bar");
    const imgs=[...document.querySelectorAll(".network-brand-logos img")];
    return{
      viewport:document.documentElement.clientWidth,
      scrollWidth:document.documentElement.scrollWidth,
      barCount:document.querySelectorAll(".network-brand-bar").length,
      images:imgs.map(x=>({
        alt:x.alt,loaded:x.complete&&x.naturalWidth>0,
        fallbackVisible:getComputedStyle(x.parentElement.querySelector(".network-brand-fallback")).visibility==="visible",
        logoVisible:getComputedStyle(x).visibility==="visible"
      })),
      sticky:getComputedStyle(bar).position==="sticky",
      oldDuplicate:document.querySelectorAll(".agency-logos-bar").length,
      hasMain:!!document.querySelector("main"),
      hasForm:!!document.querySelector(".contact-form"),
      formChoice:document.querySelector(".contact-form select")?.value||"",
      teamImages:[...document.querySelectorAll(".team-spotlight img,.team-portrait-grid img")].map(img=>({alt:img.alt,loaded:img.complete&&img.naturalWidth>0})),
      personaImages:[...document.querySelectorAll(".service-persona img,.campaign-persona img,.contact-specialist-photo img")].map(img=>({alt:img.alt,loaded:img.complete&&img.naturalWidth>0})),
      documentHeight:document.documentElement.scrollHeight
    };
  });
  if(measured.scrollWidth>measured.viewport+2)throw Error("Horizontal overflow "+name+": "+JSON.stringify(measured));
  if(path==="/rekrutacja.html"){
    const recruitment=await page.evaluate(()=>{
      const hero=document.querySelector(".recruitment-page .subhero");
      const actions=[...document.querySelectorAll('.recruitment-page .subhero .actions a')];
      return {
        heroPresent:!!hero,duplicatePartners:document.querySelectorAll(".partner-identity-bar,.agency-logos-bar").length,
        faqCount:document.querySelectorAll(".recruitment-page #rekrutacja-faq ~ details").length,
        links:actions.map(link=>{
          const r=link.getBoundingClientRect();
          return {text:link.textContent.trim(),href:link.getAttribute("href"),width:r.width,height:r.height,
           left:r.left,right:r.right,display:getComputedStyle(link).display};
        })
      };
    });
    if(!recruitment.heroPresent||recruitment.duplicatePartners||recruitment.faqCount!==4)throw Error("Recruitment structure failed: "+JSON.stringify(recruitment));
    if(recruitment.links.length!==2||
       !recruitment.links.some(x=>x.href.startsWith("mailto:wojciech.obieglo@votum-ds.pl?"))||
       !recruitment.links.some(x=>x.href==="tel:+48796441345"))throw Error("Recruitment direct contact missing: "+JSON.stringify(recruitment));
    for(const action of recruitment.links){
      if(action.width<44||action.height<44||action.left< -2||action.right>width+2)throw Error("Recruitment CTA too small or overflowing: "+JSON.stringify(recruitment));
    }
    console.log("RECRUITMENT_VIEWPORT_OK",JSON.stringify({viewport:width,faq:recruitment.faqCount,buttons:recruitment.links.length,duplicates:recruitment.duplicatePartners}));
  }

  if(["/","/o-nas.html"].includes(path)&&(measured.teamImages.length!==2||measured.teamImages.some(img=>!img.loaded)))throw Error("Two authentic profile images not loaded on "+path+": "+JSON.stringify(measured));
  if(["/uslugi/szkody-gornicze.html","/uslugi/swiadczenie-wspierajace.html","/kampanie/szkody-gornicze.html","/kampanie/swiadczenie-wspierajace.html","/kampanie/skd.html"].includes(path)&&(measured.personaImages.length!==1||!measured.personaImages[0].loaded))throw Error("Contact portrait not loaded on "+path+": "+JSON.stringify(measured));
  if(path==="/kontakt.html"&&(measured.personaImages.length!==2||measured.personaImages.some(x=>!x.loaded)))throw Error("Both contact portraits missing "+name+": "+JSON.stringify(measured));
  if(measured.barCount!==1||measured.images.length!==2||!measured.sticky||measured.oldDuplicate)throw Error("Partner logo bar failed "+name+": "+JSON.stringify(measured));
  if(measured.images[0].alt!=="Votum Network"||measured.images[1].alt!=="Votum Scale Agency")throw Error("Wrong logos "+name);
  if(measured.images.some(img=>!(img.loaded&&img.logoVisible)&&!img.fallbackVisible))throw Error("Logo and fallback both invisible "+name);
  if(["/","/kampanie/szkody-gornicze.html","/kampanie/swiadczenie-wspierajace.html","/kampanie/skd.html","/uslugi/szkody-gornicze.html","/uslugi/swiadczenie-wspierajace.html"].includes(path)&&!measured.hasForm)throw Error("Lead form missing "+name);
  if(measured.documentHeight>height+200){
    await page.evaluate(()=>window.scrollTo(0,600));
    await page.waitForTimeout(140);
    const top=await logo.evaluate(el=>el.getBoundingClientRect().top);
    if(Math.abs(top)>2)throw Error("Partner strip not sticky after scroll: "+name+" top "+top);
  }
  if(path==="/"&&width<=650){
    // Earlier sticky-header test scrolls 600px; restore the initial viewport first.
    await page.evaluate(()=>window.scrollTo(0,0));
    await page.waitForTimeout(180);
    const headerGeometry=await page.evaluate(()=>{
      const mark=document.querySelector(".network-brand-bar")?.getBoundingClientRect();
      const head=document.querySelector(".site-header")?.getBoundingClientRect();
      const bot=document.querySelector(".chat-assistant");
      return {gap:Math.round((head?.top??0)-(mark?.bottom??0)),
        headerPosition:getComputedStyle(document.querySelector(".site-header")).position,
        idleChatVisible:bot?getComputedStyle(bot).visibility!=="hidden":false,
        heroIntersecting:!!document.querySelector(".chat-assistant.is-hero-area")};
    });
    if(Math.abs(headerGeometry.gap)>3)throw Error("Mobile homepage has blank spacer under network logos: "+JSON.stringify(headerGeometry));
    if(headerGeometry.heroIntersecting&&headerGeometry.idleChatVisible)throw Error("Mobile idle chat obstructs hero CTAs: "+JSON.stringify(headerGeometry));
    console.log("MOBILE_HERO_REFINEMENT_OK",JSON.stringify(headerGeometry));
  }
  if(path==="/kampanie/swiadczenie-wspierajace.html"){
    const logoStatus=await page.locator(".vws-service-brand").evaluate(card=>{
      const img=card.querySelector("img");
      const visibleText=card.querySelector("strong");
      return {loaded:img?.complete&&img.naturalWidth>0,
        imageHidden:img?.hidden, imageDisplay:img?getComputedStyle(img).display:null,
        cardHeight:Math.round(card.getBoundingClientRect().height),
        visibleText:!!visibleText&&getComputedStyle(visibleText).display!=="none"};
    });
    if(!logoStatus.loaded && (!logoStatus.imageHidden||logoStatus.imageDisplay!=="none"||!logoStatus.visibleText||logoStatus.cardHeight>120))
      throw Error("Unavailable logo should have compact text fallback: "+JSON.stringify(logoStatus));
    console.log("SUPPORT_LOGO_FALLBACK_OK",JSON.stringify(logoStatus));
  }
  if(width<=650&&["/uslugi/szkody-gornicze.html","/uslugi/swiadczenie-wspierajace.html"].includes(path)){
    const quick=page.locator(".mobile-service-cta");
    if(!await quick.isVisible())throw Error("Mobile contact bar not visible: "+path);
    const call=await quick.locator(".mobile-service-call").getAttribute("href");
    const wanted=path.includes("swiadczenie")?"tel:+48500171531":"tel:+48796441345";
    if(call!==wanted)throw Error("Wrong service contact number on "+path+": "+call);
    const rect=await page.evaluate(()=>{
      const a=document.querySelector(".chat-assistant .chat-toggle")?.getBoundingClientRect();
      const b=document.querySelector(".mobile-service-cta")?.getBoundingClientRect();
      return {chatBottom:a?.bottom,barTop:b?.top};
    });
    if(!rect.chatBottom||!rect.barTop||rect.chatBottom>rect.barTop+2)throw Error("Mobile CTA overlaps chatbot: "+JSON.stringify(rect));
    await quick.locator(".mobile-service-lead").click();
    await page.locator("#formularz").scrollIntoViewIfNeeded();
    await quick.waitFor({state:"hidden",timeout:6000});
    console.log("MOBILE_CTA_UI_OK",JSON.stringify({path,phone:call,overlap:false,hiddenNearForm:true}));
  }
  if(path.includes("swiadczenie-wspierajace")&&path.startsWith("/uslugi/")){
    // The logo is served by an external website; outages should not hide the brand
    // or fail an otherwise usable page. Confirm either the real image or text fallback.
    const brand=await page.locator(".vws-service-brand").evaluate(card=>{
      const img=card.querySelector("img");
      const label=card.querySelector("strong");
      return {
        loaded:img.complete&&img.naturalWidth>0,
        width:Math.round(img.getBoundingClientRect().width),
        imageHidden:img.hidden,
        imageDisplay:getComputedStyle(img).display,
        fallback:card.classList.contains("brand-fallback-active"),
        visibleText:!!label&&label.getClientRects().length>0,
        cardHeight:Math.round(card.getBoundingClientRect().height)
      };
    });
    if(brand.loaded){
      if(brand.width<130||!brand.visibleText)throw Error("Official support logo too small or missing label: "+JSON.stringify(brand));
    }else if(!brand.imageHidden||brand.imageDisplay!=="none"||!brand.fallback||!brand.visibleText||brand.cardHeight>145){
      throw Error("Official logo unavailable without accessible text fallback: "+JSON.stringify(brand));
    }
    console.log("VOTUM_WSPARCIE_BRAND_OK",JSON.stringify(brand));
  }
  if(["/poradniki/skd-kredyt-pln-lista-kontrolna.html","/poradniki/frankowicze-lista-kontrolna.html","/"].includes(path)){
    const selector=path==="/"?'.contact-form .check':'.interactive-checklist .checklist-item span';
    const contrast=await page.locator(selector).first().evaluate(el=>{
     const rgb=value=>{const m=value.match(/rgba?\(([^)]+)\)/);return m?m[1].split(",").slice(0,3).map(v=>Number(v.trim())):null;};
     const lin=c=>{const x=c/255;return x<=.04045?x/12.92:Math.pow((x+.055)/1.055,2.4)};
     const lum=c=>.2126*lin(c[0])+.7152*lin(c[1])+.0722*lin(c[2]);
     const fg=rgb(getComputedStyle(el).color);
     let node=el,bg=null;
     while(node&&!bg){const x=getComputedStyle(node).backgroundColor;if(x&&!x.includes("0, 0, 0, 0")&&!x.includes("0,0,0,0")&&!x.includes("transparent"))bg=rgb(x);node=node.parentElement;}
     bg=bg||[255,255,255];
     const a=lum(fg),b=lum(bg);
     return {ratio:Math.round((Math.max(a,b)+.05)/(Math.min(a,b)+.05)*100)/100,foreground:fg,background:bg};
    });
    if(contrast.ratio<4.5)throw Error("Checklist/form contrast below WCAG 4.5: "+JSON.stringify({path,contrast}));
    console.log("TEXT_CONTRAST_OK",JSON.stringify({path,...contrast}));
  }
  console.log("VISUAL_OK",name,JSON.stringify(measured));
  checks.push({name,...measured});
  await page.close();
 }
 // Leaflet entrypoint: no duplicate form; three prioritized flagship funnels.
 const flyerPage=await browser.newPage({viewport:{width:390,height:844}});
 await flyerPage.goto(origin+"/start.html",{waitUntil:"domcontentloaded"});
 if(await flyerPage.locator(".leaflet-option").count()!==3)throw Error("Leaflet page must show exactly three flagship paths");
 if(await flyerPage.locator('[data-contact-form]').count())throw Error("Leaflet page must not duplicate the lead form");
 for(const [card,service,contact] of [
  [".leaflet-option-support","swiadczenie-wspierajace","Świadczenie wspierające"],
  [".leaflet-option-mining","szkody-gornicze","Szkody górnicze"],
  [".leaflet-option-skd","skd","Kredyt w PLN / SKD"]
 ]){
  await flyerPage.goto(origin+"/start.html",{waitUntil:"domcontentloaded"});
  await flyerPage.locator(card+" .leaflet-main-btn").click();
  await flyerPage.waitForURL(url=>url.pathname.replace(/\.html$/,"")==="/kampanie/"+service,{waitUntil:"domcontentloaded"});
  const value=await flyerPage.locator('.contact-form select[id^="cf-service-"]').inputValue();
  if(value!==contact)throw Error("Leaflet handoff must preselect contact form: "+service+" got "+value);
  const url=new URL(flyerPage.url());
  if(url.searchParams.get("utm_source")!=="ulotka"||url.searchParams.get("utm_medium")!=="druk"||url.hash!=="#formularz")throw Error("Leaflet attribution/form anchor missing: "+url.href);
 }
 console.log("LEAFLET_UI_OK: three flagship funnels, preselected services, UTM ulotka/druk, no duplicate form");
 await flyerPage.close();
 // Direct contact links must lead to real, service-specific form anchors.
 const contactHub=await browser.newPage({viewport:{width:390,height:844}});
 await contactHub.goto(origin+"/kontakt.html",{waitUntil:"domcontentloaded"});
 const contactLinks=await contactHub.locator(".contact-specialists-grid a[href*='#formularz']").evaluateAll(els=>els.map(a=>a.getAttribute("href")));
 const expectedContact=["/kampanie/szkody-gornicze.html#formularz","/kampanie/skd.html#formularz","/uslugi/kredyty-frankowe.html#formularz","/uslugi/sluzebnosc-przesylu.html#formularz","/kampanie/swiadczenie-wspierajace.html#formularz","/uslugi/renty-powypadkowe.html#formularz"];
 for(const target of expectedContact){
  if(!contactLinks.some(h=>h.replace(/\.html(?=#|$)/,"")===target.replace(/\.html(?=#|$)/,"")))throw Error("Contact hub missing service-specific route: "+target);
  const response=await contactHub.request.get(origin+target.split("#")[0]);
  if(!response.ok()||!(await response.text()).includes('id="formularz"'))throw Error("Contact hub target has no form anchor: "+target);
 }
 if(!(await contactHub.locator('.contact-specialist-skd-mail').getAttribute("href"))?.startsWith("mailto:wojciech.obieglo@votum-ds.pl"))throw Error("SKD contact email missing");
 if(await contactHub.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth+2))throw Error("Contact hub mobile overflow");
 console.log("CONTACT_HUB_ROUTES_OK",JSON.stringify({serviceRoutes:contactLinks.length,skdEmail:true}));
 await contactHub.close();
 // Hero contact action should go to the visible on-page lead form,
 // not an unqualified generic mailbox that obscures specialist routing.
 const contactHero=await browser.newPage({viewport:{width:390,height:844}});
 await contactHero.goto(origin+"/kontakt.html",{waitUntil:"domcontentloaded"});
 const heroAction=contactHero.locator(".subhero .contact-route-links a").filter({hasText:"Zostaw kontakt"});
 if(await heroAction.count()!==1||await heroAction.getAttribute("href")!=="#formularz")throw Error("Contact hero CTA must open own form");
 await heroAction.click();
 if(new URL(contactHero.url()).hash!=="#formularz")throw Error("Contact hero CTA does not reach form");
 if(!await contactHero.locator('#formularz [data-contact-form]').count())throw Error("Contact form missing after hero CTA");
 console.log("CONTACT_HERO_CTA_OK");
 await contactHero.close();
 // Contact hero must explain the service-specific alternatives.
 const contactHint=await browser.newPage({viewport:{width:390,height:844}});
 await contactHint.goto(origin+"/kontakt.html",{waitUntil:"domcontentloaded"});
 const heroHints=contactHint.locator(".subhero .contact-hero-hint");
 const communityHint=heroHints.filter({hasText:"Wybierz grupę na Facebooku"});
 const routingHint=heroHints.filter({hasText:"Wolisz wybrać konkretną usługę?"});
 if(await communityHint.count()!==1||!await communityHint.isVisible()||
    await routingHint.count()!==1||!await routingHint.isVisible())
  throw Error("Both community and service-routing hints must be visible");
 if(await contactHint.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth+2))throw Error("Contact page mobile overflow after routing hint");
 console.log("CONTACT_HERO_HINT_OK");
 await contactHint.close();
 // New homepage information architecture: services first, real disclosure after CTA.
 const clarityMobile=await browser.newPage({viewport:{width:390,height:844}});
 await clarityMobile.goto(origin+"/",{waitUntil:"domcontentloaded"});
 // Visitors should see the local city choices immediately, without opening
 // the resource disclosure. Keep the two 44px targets accessible on mobile.
 const localQuick=clarityMobile.locator(".hero-local-shortcuts");
 if(!await localQuick.isVisible())throw Error("Local Lubin/Polkowice shortcuts not visible on mobile");
 if(await clarityMobile.locator(".hero-resource-disclosure").evaluate(el=>el.open))
  throw Error("Resource disclosure should start closed");
 const localQuickLinks=await localQuick.locator("a").evaluateAll(items=>items.map(item=>{
  const rect=item.getBoundingClientRect();
  return {href:item.getAttribute("href"),height:Math.round(rect.height),width:Math.round(rect.width)};
 }));
 if(localQuickLinks.length!==2||localQuickLinks.some(item=>item.height<44||item.width<44))
  throw Error("Local shortcut touch targets broken: "+JSON.stringify(localQuickLinks));
 // Source previews use /name.html; Cloudflare publishes extensionless /name.
 // Accept either representation while checking both destinations precisely.
 const localPaths=localQuickLinks.map(link=>link.href.replace(/\.html(?=$|[?#])/,""));
 if(localPaths[0]!=="/lokalnie/szkody-gornicze-lubin"||
    localPaths[1]!=="/lokalnie/szkody-gornicze-polkowice")
  throw Error("Local home links target the wrong cities: "+JSON.stringify(localQuickLinks));
 await localQuick.screenshot({path:"screenshots/home-hero-linki-lubin-polkowice-mobile.png",animations:"disabled"});
 console.log("VISIBLE_LOCAL_HERO_OK "+JSON.stringify(localQuickLinks));
 const positions=await clarityMobile.evaluate(()=>{
  const top=id=>{const el=document.querySelector(id);return el?.getBoundingClientRect().top+window.scrollY;};
  return {services:top("#uslugi"),team:top("#zespol"),contact:top("#kontakt")};
 });
 if(!(positions.services<positions.team&&positions.team<positions.contact))throw Error("Homepage sections out of expected order: "+JSON.stringify(positions));
 const disclosure=clarityMobile.locator("#dobierz-pomoc");
 if(await disclosure.evaluate(el=>el.open))throw Error("Homepage navigator initially should be compact");
 await clarityMobile.locator('a[href="#dobierz-pomoc"]').first().click();
 if(!await disclosure.evaluate(el=>el.open))throw Error("Anchor to navigator failed to open its details element");
 await clarityMobile.locator('[data-navigator="franki"]').click();
 const frankCTA=await clarityMobile.locator(".navigator-contact-cta").getAttribute("href");
 if(!frankCTA||!frankCTA.includes("usluga=franki"))throw Error("Frankowicze selection does not prefill appropriate contact: "+frankCTA);
 await clarityMobile.screenshot({path:"screenshots/home-clarity-navigator-mobile.png",fullPage:false,animations:"disabled"});
 await clarityMobile.close();
 const clarityDesktop=await browser.newPage({viewport:{width:1440,height:900}});
 await clarityDesktop.goto(origin+"/",{waitUntil:"domcontentloaded"});
 const gridGeometry=await clarityDesktop.locator("#uslugi .primary-services>.primary-card").evaluateAll(nodes=>nodes.map(el=>({top:Math.round(el.getBoundingClientRect().top),left:Math.round(el.getBoundingClientRect().left)})));
 if(gridGeometry.length!==6)throw Error("Expected 6 service cards, got "+gridGeometry.length);
 if(gridGeometry[0].top!==gridGeometry[1].top||gridGeometry[2].top<=gridGeometry[1].top||gridGeometry[3].top<=gridGeometry[2].top||gridGeometry.slice(3).some(el=>el.top!==gridGeometry[3].top))throw Error("2+1+3 homepage priority grid failed: "+JSON.stringify(gridGeometry));
 if(new Set(gridGeometry.slice(3).map(el=>el.left)).size!==3)throw Error("Three secondary services should occupy three columns");
 await clarityDesktop.screenshot({path:"screenshots/home-clarity-services-desktop.png",fullPage:false,animations:"disabled"});
 console.log("HOME_CLARITY_UI_OK",JSON.stringify({order:positions,franki:true,grid:6,layout:"2+1+3",skdThird:true}));

 // Performance cleanup: ensure the rendered home knowledge/FAQ cards retain
 // styling after dropping the unrelated article stylesheet.
 const homeStyleAudit=await clarityDesktop.evaluate(()=>{
  const editorial=document.querySelector(".editorial-reading");
  const hub=document.querySelector(".hub-all-link a");
  const faq=document.querySelector(".faq-explore-all a");
  return {
   stylesheetLinks:[...document.querySelectorAll('link[rel="stylesheet"]')].map(x=>x.getAttribute("href")),
   resources:performance.getEntriesByType("resource").filter(x=>x.name.includes("knowledge-articles.css")).length,
   editorialLayout:editorial?getComputedStyle(editorial).display:null,
   editorialColumns:editorial?getComputedStyle(editorial).gridTemplateColumns:null,
   hubButton:hub?getComputedStyle(hub).display:null,
   faqButton:faq?getComputedStyle(faq).display:null
  };
 });
 if(homeStyleAudit.stylesheetLinks.some(x=>x.includes("knowledge-articles.css"))||homeStyleAudit.resources)throw Error("Home still loads long-form article CSS: "+JSON.stringify(homeStyleAudit));
 if(homeStyleAudit.editorialLayout!=="grid"||!["inline-flex","flex"].includes(homeStyleAudit.hubButton)||!["inline-flex","flex"].includes(homeStyleAudit.faqButton))throw Error("Home editorial styling lost: "+JSON.stringify(homeStyleAudit));
 console.log("HOME_STYLE_BUDGET_OK",JSON.stringify(homeStyleAudit));


 // Ensure only the three secondary services are denser on phone screens.
 const serviceDensityPage=await browser.newPage({viewport:{width:390,height:844}});
 await serviceDensityPage.goto(origin+"/",{waitUntil:"domcontentloaded"});
 const cardDensity=await serviceDensityPage.locator("#uslugi .primary-services>.primary-card").evaluateAll(nodes=>nodes.map(node=>{
  const rect=node.getBoundingClientRect();
  const title=node.querySelector("h3")?.getBoundingClientRect();
  const action=node.querySelector(".more")?.getBoundingClientRect();
  const desc=node.querySelector("p");
  return {height:Math.round(rect.height),description:desc?getComputedStyle(desc).display:"",
   titleWithin:!!title&&title.bottom<=rect.bottom+2,actionWithin:!!action&&action.bottom<=rect.bottom+2};
 }));
 if(cardDensity.length!==6)throw Error("Mobile density should still show all six service cards");
 if(cardDensity.slice(0,3).some(x=>x.description==="none"))throw Error("One of the three flagship projects lost its description");
 if(cardDensity.slice(3).some(x=>x.description!=="none"||x.height>195||!x.titleWithin||!x.actionWithin)){
  throw Error("Secondary mobile cards are not compact and legible: "+JSON.stringify(cardDensity));
 }
 await serviceDensityPage.locator("#uslugi").screenshot({path:"screenshots/home-uslugi-zwarta-lista-telefon.png",animations:"disabled"});
 console.log("MOBILE_SERVICE_DENSITY_OK",JSON.stringify(cardDensity));
 // SKD must remain the third distinguished service and retain its full mobile summary.
 const ordered=await serviceDensityPage.locator("#uslugi .primary-services>.primary-card").evaluateAll(nodes=>nodes.map(node=>({href:node.getAttribute("href"),featured:node.classList.contains("skd-featured")})));
 if(!ordered[2]?.featured||!ordered[2].href.includes("/uslugi/kredyty-pln.html"))throw Error("SKD third featured card must lead to the indexable service page: "+JSON.stringify(ordered));
 if(cardDensity[2].height<215)throw Error("SKD promoted card is too compact to display its full CTA");

 await serviceDensityPage.close();

 await clarityDesktop.close();
 // Playwright interaction verification: chatbot maps scenario to corresponding form.
 const page=await browser.newPage({viewport:{width:390,height:844}});
 await page.goto(origin+"/uslugi/szkody-gornicze.html?utm_source=facebook&utm_medium=grupa&utm_campaign=lokalna",{waitUntil:"domcontentloaded"});
 await page.locator(".chat-toggle").click();
 // Mining route already selected the topic; choices remain hidden until "Zmień temat".
 if(!(await page.locator(".chat-reply-title").innerText()).includes("Szkody górnicze"))throw Error("Mining topic not preselected");
 await page.locator(".chat-stage-choice",{hasText:"Mam propozycję ugody"}).click();
 const href=await page.locator(".chat-reply-contact").getAttribute("href");
 const chosen=new URL(href,origin);
 if(chosen.searchParams.get("etap")!=="ugoda"||chosen.searchParams.get("utm_medium")!=="grupa"||chosen.searchParams.get("lead_path")!=="chatbot")throw Error("Chatbot conversion link lost case stage or campaign medium: "+href);
 await page.goto(localPreviewUrl(chosen.pathname,chosen.search),{waitUntil:"domcontentloaded"});
 const picked=await page.locator('.contact-form select[id^="cf-stage-"]').inputValue();
 if(picked!=="Otrzymałem/am propozycję ugody")throw Error("Form stage was not preselected: "+picked);
 console.log("FUNNEL_OK",JSON.stringify({url:chosen.pathname+chosen.search,stage:picked}));
 await page.close();

 // One-tap guidance for cracks vs uneven paving must reach distinct form choices.
 for(const [label,slug,expected] of [
  ["Widziałem niewielkie pęknięcia","sciany","Ściany i elewacja"],
  ["Kostka lub ogrodzenie są uszkodzone","kostka","Kostka i ogrodzenie"]
 ]){
  const guided=await browser.newPage({viewport:{width:390,height:844}});
  await guided.goto(origin+"/uslugi/szkody-gornicze.html?utm_source=ulotka&utm_medium=qr",{waitUntil:"domcontentloaded"});
  await guided.locator(".chat-toggle").click();
  // The QR entry opens the same auto-selected mining topic.
  if(!(await guided.locator(".chat-reply-title").innerText()).includes("Szkody górnicze"))throw Error("Mining QR topic not preselected");
  await guided.locator(".chat-stage-choice",{hasText:label}).click();
  const targetLink=await guided.locator(".chat-reply-contact").getAttribute("href");
  const url=new URL(targetLink,origin);
  if(url.searchParams.get("uszkodzenie")!==slug||url.searchParams.get("etap")!=="uszkodzenia")throw Error("Mining chatbot lost safe defect category: "+targetLink);
  await guided.goto(localPreviewUrl(url.pathname,url.search,url.hash),{waitUntil:"domcontentloaded"});
  const prefilled=await guided.locator('.contact-form select[id^="cf-damage-"]').inputValue();
  const stageFromChat=await guided.locator('.contact-form select[id^="cf-stage-"]').inputValue();
  if(prefilled!==expected||stageFromChat!=="Zauważyłem/am uszkodzenia")throw Error("Damage and stage not carried from chatbot: "+JSON.stringify({label,prefilled,stageFromChat}));
  console.log("MINING_CHAT_DAMAGE_OK",JSON.stringify({code:slug,choice:prefilled,stage:stageFromChat}));
  await guided.close();
 }

 // Verify that the standalone three-step guide really prepares the correct contact form.
 const guidePage=await browser.newPage({viewport:{width:390,height:844}});
 await guidePage.goto(origin+"/?utm_source=facebook&utm_medium=grupa&utm_campaign=szkody_lubin",{waitUntil:"domcontentloaded"});
 await guidePage.locator("#dobierz-pomoc > summary").click();
 await guidePage.locator('[data-navigator="szkody"]').click();
 await guidePage.locator('.navigator-stage-choice[data-stage="ugoda"]').click();
 const route=await guidePage.locator(".navigator-contact-cta").getAttribute("href");
 const selected=new URL(route,origin);
 if(selected.pathname!=="/kampanie/szkody-gornicze"||selected.searchParams.get("etap")!=="ugoda"||selected.searchParams.get("lead_path")!=="navigator"||selected.searchParams.get("utm_medium")!=="grupa")throw Error("Navigator did not pass safe stage and campaign context: "+route);
 await guidePage.locator("#dobierz-pomoc").screenshot({path:"screenshots/przewodnik-ugoda-telefon.png",animations:"disabled"});
 await guidePage.goto(localPreviewUrl(selected.pathname,selected.search,selected.hash),{waitUntil:"domcontentloaded"});
 const stageFromGuide=await guidePage.locator('.contact-form select[id^="cf-stage-"]').inputValue();
 if(stageFromGuide!=="Otrzymałem/am propozycję ugody")throw Error("Navigator stage not preselected in destination: "+stageFromGuide);
 const contextVisible=await guidePage.locator(".contact-context-notice").isVisible();
 if(!contextVisible)throw Error("Navigator stage confirmation missing in lead form");
 console.log("NAVIGATOR_OK",JSON.stringify({url:selected.pathname+selected.search,stage:stageFromGuide}));
 await guidePage.close();
 // Knowledge hub: category choice and a Polish text search must both work.
 const hubPage=await browser.newPage({viewport:{width:390,height:844}});
 await hubPage.goto(origin+"/wiedza/",{waitUntil:"domcontentloaded"});
 const allCount=await hubPage.locator(".hub-card:visible").count();
 if(allCount!==11)throw Error("Knowledge hub must show 11 articles, got "+allCount);
 await hubPage.locator('[data-hub-filter="szkody"]').click();
 const miningCount=await hubPage.locator(".hub-card:visible").count();
 if(miningCount!==3)throw Error("Knowledge category filter should show 3 mining articles, got "+miningCount);
 await hubPage.locator("#hub-search").fill("PEKNIECIA");
 const filtered=await hubPage.locator(".hub-card:visible").count();
 if(filtered<1||filtered>3)throw Error("Polish article search fails: "+filtered);
 await hubPage.locator("#hub-search").fill("niewystepujace_w_serwisie");
 if(!await hubPage.locator("#hub-empty").isVisible())throw Error("Knowledge hub no-results message missing");
 await hubPage.locator("[data-hub-reset]").click();
 if(await hubPage.locator(".hub-card:visible").count()!==11)throw Error("Reset search and filters should restore 11 articles");
 await hubPage.locator('[data-hub-filter="franki"]').click();
 const chfCards=hubPage.locator(".hub-card:visible");
 if(await chfCards.count()!==1 || !(await chfCards.first().getAttribute("href"))?.includes("/poradniki/frankowicze-lista-kontrolna"))throw Error("CHF filter must expose the existing CHF checklist");
 await hubPage.locator("[data-hub-reset]").click();
 // Six context-specific shortcuts should open the existing form with the correct service.
 const hubContactCases=[["szkody","Szkody górnicze"],["swiadczenie","Świadczenie wspierające"],["skd","Kredyt w PLN / SKD"],["renty","Renty powypadkowe"],["franki","Kredyty frankowe CHF"],["przesyl","Służebność przesyłu"]];
 if(await hubPage.locator("[data-hub-contact]").count()!==6)throw Error("Knowledge hub must expose six contact shortcuts");
 for(const [code,service] of hubContactCases){
  await hubPage.goto(origin+"/wiedza/",{waitUntil:"domcontentloaded"});
  const shortcut=hubPage.locator('[data-hub-contact="'+code+'"]');
  const href=new URL(await shortcut.getAttribute("href"),origin);
  if(href.searchParams.get("usluga")!==code||href.hash!=="#formularz")throw Error("Incorrect hub contact link: "+href);
  await shortcut.click();
  await hubPage.waitForURL(url=>url.pathname.replace(/\.html$/,"")==="/kontakt"&&url.searchParams.get("usluga")===code);
  const picked=await hubPage.locator('.contact-form select[id^="cf-service-"]').inputValue();
  if(picked!==service)throw Error("Hub contact did not select service: "+JSON.stringify({code,service,picked}));
 }
 await hubPage.goto(origin+"/wiedza/",{waitUntil:"domcontentloaded"});
 console.log("HUB_CONTACT_ROUTES_OK",JSON.stringify({routes:6,leadSubmissions:0}));
 await hubPage.screenshot({path:"screenshots/biblioteka-filtr-telefon.png",fullPage:false,animations:"disabled"});
 console.log("KNOWLEDGE_HUB_OK",JSON.stringify({all:allCount,mining:miningCount,search:filtered,empty:true}));
 await hubPage.goto(origin+"/wiedza/drobne-pekniecia-szkody-gornicze.html",{waitUntil:"domcontentloaded"});
 const textButtons=hubPage.locator(".article-reading-tools button");
 if(await textButtons.count()!==3)throw Error("Article controls: expected 3 buttons");
 await textButtons.first().click();
 if(!await hubPage.locator("main article.article.reading-large").count())throw Error("Large text toggle did not work");
 await hubPage.screenshot({path:"screenshots/poradnik-duzy-tekst.png",fullPage:false,animations:"disabled"});
 await textButtons.first().click();
 if(await hubPage.locator("main article.article.reading-large").count())throw Error("Large text toggle did not reset");
 console.log("ARTICLE_ACCESSIBILITY_OK",JSON.stringify({controls:3,largeText:true,reset:true}));
 await hubPage.close();
 // First steps plan: prefilled mining settlement scenario, progress and form handoff.
 const planPage=await browser.newPage({viewport:{width:390,height:844}});
 await planPage.goto(origin+"/plan-dzialania.html?usluga=szkody&etap=ugoda&utm_source=facebook&utm_medium=grupa&utm_campaign=wybor",{waitUntil:"domcontentloaded"});
 if(await planPage.locator("[data-plan-title]").textContent()!=="Szkody górnicze")throw Error("Plan should start with mining topic");
 if(await planPage.locator("[data-plan-checklist] input").count()!==5)throw Error("Mining agreement plan should have five steps");
 await planPage.locator("[data-plan-checklist] input").first().check();
 if((await planPage.locator("[data-plan-progress]").textContent()).trim()!=="1 z 5")throw Error("Checklist progress incorrect");
 const planTarget=new URL(await planPage.locator("[data-plan-contact]").getAttribute("href"),origin);
 if(!["/kontakt","/kontakt.html"].includes(planTarget.pathname)||planTarget.searchParams.get("usluga")!=="szkody"||planTarget.searchParams.get("etap")!=="ugoda"||planTarget.searchParams.get("lead_path")!=="plan"||planTarget.searchParams.get("utm_medium")!=="grupa")throw Error("Plan handoff broken: "+planTarget);
 await planPage.screenshot({path:"screenshots/plan-szkody-ugoda-telefon.png",fullPage:true,animations:"disabled"});
 await planPage.goto(localPreviewUrl(planTarget.pathname,planTarget.search,planTarget.hash),{waitUntil:"domcontentloaded"});
 const planFormService=await planPage.locator('.contact-form select[id^="cf-service-"]').inputValue();
 const planFormStage=await planPage.locator('.contact-form select[id^="cf-stage-"]').inputValue();
 if(planFormService!=="Szkody górnicze"||planFormStage!=="Otrzymałem/am propozycję ugody")throw Error("Plan stage not prefilled in contact form");
 const planContextVisible=await planPage.locator(".contact-context-notice").isVisible();
 if(!planContextVisible)throw Error("Plan handoff not explained in form");
 console.log("ACTION_PLAN_OK",JSON.stringify({service:planFormService,stage:planFormStage,progress:"1 z 5",context:planContextVisible}));
 await planPage.close();
 // Searchable FAQ: ensure the Polish input, category deep link and reset work.
 const faqPage=await browser.newPage({viewport:{width:390,height:844}});
 await faqPage.goto(origin+"/faq.html?temat=szkody",{waitUntil:"domcontentloaded"});
 const faqInitial=await faqPage.locator(".faq-card:visible").count();
 if(faqInitial!==6)throw Error("Filtered mining FAQ must show six entries, got "+faqInitial);
 const preselected=await faqPage.locator('[data-faq-filter="szkody"]').getAttribute("aria-pressed");
 if(preselected!=="true")throw Error("Category deep link did not select mining");
 await faqPage.locator("#faq-search").fill("PEKNIECIE");
 const faqSearch=await faqPage.locator(".faq-card:visible").count();
 if(faqSearch!==1)throw Error("Polish diacritic search should match one FAQ about cracks: "+faqSearch);
 await faqPage.locator("#faq-search").fill("brak_odpowiedzi_123");
 if(!await faqPage.locator("[data-faq-empty]").isVisible())throw Error("FAQ missing no-results state");
 await faqPage.locator("[data-faq-reset]").click();
 const faqTotal=await faqPage.locator(".faq-card").count();
 if(faqTotal!==29||await faqPage.locator(".faq-card:visible").count()!==faqTotal)throw Error("FAQ reset must show all 29 entries");
 await faqPage.locator('[data-faq-filter="franki"]').click();
 if(await faqPage.locator(".faq-card:visible").count()!==5)throw Error("CHF category must show five entries");
 await faqPage.locator('[data-faq-filter="swiadczenie"]').click();
 if(await faqPage.locator(".faq-card:visible").count()!==6)throw Error("Support category should show six entries");
 await faqPage.screenshot({path:"screenshots/faq-swiadczenie-telefon.png",fullPage:false,animations:"disabled"});
 console.log("FAQ_UI_OK",JSON.stringify({total:faqTotal,chf:5,mining:faqInitial,search:faqSearch,support:6}));
 await faqPage.close();
 // Global search — 67 local records and deep linking into the relevant expanded FAQ.
 const searchPage=await browser.newPage({viewport:{width:390,height:844}});
 await searchPage.goto(origin+"/szukaj.html?q=PEKNIECIE&temat=szkody",{waitUntil:"domcontentloaded"});
 const found=await searchPage.locator(".site-search-card").count();
 if(found<1)throw Error("Global search does not find crack-related content");
 const faqSearchResult=searchPage.locator('a.site-search-card[href*="/faq#pytanie-1-"]').first();
 if(await faqSearchResult.count()!==1)throw Error("Global search lacks question about facade cracks");
 const countLabel=await searchPage.locator("[data-search-count]").textContent();
 if(!countLabel.includes("Znaleziono:"))throw Error("Accessible search result status missing");
 await searchPage.screenshot({path:"screenshots/wyszukiwarka-pekniecia-telefon.png",fullPage:false,animations:"disabled"});
 // Ensure the public search uses the canonical URL. This preview-only
 // Python server needs the .html representation to actually open that page.
 const canonicalFaq=await faqSearchResult.getAttribute("href");
 if(!canonicalFaq.startsWith("/faq#pytanie-1-"))throw Error("Noncanonical FAQ search result: "+canonicalFaq);
 await faqSearchResult.evaluate(anchor=>{
   const url=new URL(anchor.href);
   anchor.href=url.pathname+".html"+url.search+url.hash;
 });
 // The href changed above; the original locator selector no longer matches.
 // Click the preview URL using a new locator, not the stale canonical selector.
 const previewFaqLink=searchPage.locator('a.site-search-card[href*="/faq.html#pytanie-1-"]').first();
 // Register navigation before clicking and compare parsed URL components.
 // A valid local campaign query may appear between .html and #.
 try{
  await Promise.all([
   searchPage.waitForURL(url=>url.pathname==="/faq.html"&&/^#pytanie-1-/.test(url.hash),
    {waitUntil:"domcontentloaded",timeout:15000}),
   previewFaqLink.click()
  ]);
 }catch(error){
  throw new Error("FAQ result navigation failed: current="+searchPage.url()+
   " href="+await previewFaqLink.getAttribute("href").catch(()=>"(page changed)")+
   " cause="+String(error.message).slice(0,210));
 }
 const linkedAnswer=searchPage.locator('.faq-answer[id^="pytanie-1-"]');
 await linkedAnswer.waitFor({state:"visible"});
 const linkedFaq=searchPage.locator('.faq-card:has(.faq-answer[id^="pytanie-1-"])');
 await searchPage.waitForFunction(()=>document.activeElement?.matches('.faq-card:has(.faq-answer[id^="pytanie-1-"]) summary'));
 if(!await linkedFaq.getByRole("button",{name:"Udostępnij odpowiedź"}).isVisible())throw Error("Open FAQ missing its share action");
 if(await searchPage.locator('.faq-card details:not([open]) .faq-share-button:visible').count())throw Error("Closed FAQ answers must not show sharing actions");

 const nativeFaq=await browser.newPage({viewport:{width:390,height:844},javaScriptEnabled:false});
 await nativeFaq.route("**/*",route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
 try{
  await nativeFaq.goto(searchPage.url(),{waitUntil:"domcontentloaded"});
  await nativeFaq.locator('details[open] .faq-answer[id^="pytanie-1-"]').waitFor({state:"visible"});
  if(await nativeFaq.locator(".faq-card details[open]").count()!==1)throw Error("Direct FAQ link must open only its answer without scripts");
 }finally{await nativeFaq.close();}

 await searchPage.goto(origin+"/szukaj.html",{waitUntil:"domcontentloaded"});
 await searchPage.locator("#site-search-input").fill("WZON");
 await searchPage.locator('[data-search-category="swiadczenie"]').click();
 if(await searchPage.locator(".site-search-card").count()<1)throw Error("WZON search category should have matches");
 await searchPage.locator("[data-search-reset]").click();
 const afterReset=await searchPage.locator(".site-search-card").count();
 if(afterReset!==6)throw Error("Search reset should restore the six priority service cards: "+afterReset);
 console.log("GLOBAL_SEARCH_OK",JSON.stringify({sourceCount:67,cracks:found,faqDeepLink:true,wzon:true,reset:afterReset}));
 await searchPage.close();

 // Natural Polish questions should provide genuine existing material, not an
 // empty screen. The fallback is explicitly labelled as similar matches.
 const naturalSearch=await browser.newPage({viewport:{width:390,height:844}});
 await naturalSearch.goto(origin+"/szukaj.html",{waitUntil:"domcontentloaded"});
 for(const [query,category] of [
  ["Jak uzyskać świadczenie wspierające?","Świadczenie wspierające"],
  ["Co zrobić, jeśli mam pęknięcia na ścianie?","Szkody górnicze"],
  ["Jak przygotować umowę do SKD?","Sankcja Kredytu Darmowego (SKD)"]
 ]){
  await naturalSearch.locator("#site-search-input").fill(query);
  const state=await naturalSearch.locator("[data-search-count]").innerText();
  if(!state.startsWith("Podobne materiały: "))throw Error("Natural question should disclose relaxed search: "+query+" / "+state);
  const tags=await naturalSearch.locator(".site-search-topic").allTextContents();
  if(!tags.some(tag=>tag.trim()===category))throw Error("Natural question omitted relevant topic: "+query);
 }
 await naturalSearch.locator("#site-search-input").fill("zupelnie-nieistniejace xxyzzq xxxpq");
 if(!await naturalSearch.locator("[data-search-empty]").isVisible())throw Error("Gibberish should still show no results");
 console.log("NATURAL_SEARCH_UI_OK",JSON.stringify({questions:3,relatedMatchesLabelled:true,unknownQueriesEmpty:true,actualLeadsSent:0}));
 await naturalSearch.close();

 // The knowledge hub forwards the original phrase and topic to global search.
 // Select a visible link: the no-results link is hidden if the library found a match.
 const knowledgeSearchPage=await browser.newPage({viewport:{width:390,height:844}});
 await knowledgeSearchPage.goto(origin+"/wiedza/",{waitUntil:"domcontentloaded"});
 await knowledgeSearchPage.locator("#hub-search").fill("Jak uzyskać świadczenie wspierające?");
 await knowledgeSearchPage.locator('[data-hub-filter="swiadczenie"]').click();
 const knowledgeAll=knowledgeSearchPage.locator('[data-hub-full-search]:visible').first();
 const knowledgeHref=await knowledgeAll.getAttribute("href");
 const handoffUrl=new URL(knowledgeHref,origin);
 const carried=new URLSearchParams(handoffUrl.hash.slice(1));
 if(handoffUrl.searchParams.has("q")||carried.get("szukaj")!=="Jak uzyskać świadczenie wspierające?"||handoffUrl.searchParams.get("temat")!=="swiadczenie")throw Error("Knowledge hub did not keep the entered phrase local or lost selected topic");
 // Production uses the extensionless canonical /szukaj URL. Python's
 // preview serves that exact page from /szukaj.html instead.
 const canonicalSearchURL=new URL(knowledgeHref,origin);
 if(!["/szukaj","/szukaj.html"].includes(canonicalSearchURL.pathname))throw Error("Unsupported knowledge-search target: "+canonicalSearchURL);
 await knowledgeAll.evaluate(anchor=>{
  const u=new URL(anchor.href);
  anchor.href=(u.pathname==="/szukaj"?"/szukaj.html":u.pathname)+u.search+u.hash;
 });
 // Register the navigation wait before the user action, as in production.
 await Promise.all([
  knowledgeSearchPage.waitForURL(url=>url.pathname==="/szukaj.html"&&
   !url.searchParams.has("q")&&
   url.searchParams.get("temat")==="swiadczenie",
   {waitUntil:"domcontentloaded",timeout:15000}),
  knowledgeAll.click()
 ]);
 if(await knowledgeSearchPage.locator("#site-search-input").inputValue()!=="Jak uzyskać świadczenie wspierające?"||new URL(knowledgeSearchPage.url()).hash)throw Error("Local handoff must fill search and remove the temporary fragment");
 if(await knowledgeSearchPage.locator(".site-search-card").count()<1)throw Error("Full search should show related support content from knowledge hub query");
 console.log("KNOWLEDGE_TO_GLOBAL_SEARCH_OK",JSON.stringify({questionPreserved:true,topicPreserved:true,relatedResults:true,leadsSent:0}));
 await knowledgeSearchPage.close();

 // No-result contact should retain the chosen service rather than silently
 // reverting to a generic enquiry or an unrelated adviser.
 const noResults=await browser.newPage({viewport:{width:390,height:844}});
 await noResults.goto(origin+"/szukaj.html",{waitUntil:"domcontentloaded"});
 await noResults.locator("#site-search-input").fill("niespotykane xxyzzq xxxpq");
 for(const [topic,destination] of [
  ["swiadczenie","/kampanie/swiadczenie-wspierajace#formularz"],
  ["szkody","/uslugi/szkody-gornicze#formularz"],
  ["skd","/kampanie/skd#formularz"],
  ["renty","/uslugi/renty-powypadkowe#formularz"]
 ]){
  await noResults.locator('[data-search-category="'+topic+'"]').click();
  if(!await noResults.locator("[data-search-empty]").isVisible())throw Error("Missing empty state for "+topic);
  if(await noResults.locator("[data-search-contact]").getAttribute("href")!==destination)throw Error("No-result contact routes to wrong service: "+topic);
 }
 await noResults.locator('[data-search-category="all"]').click();
 if(await noResults.locator("[data-search-contact]").getAttribute("href")!=="/kontakt")throw Error("General search should route to general contact");
 console.log("SEARCH_EMPTY_CONTEXT_CONTACT_OK",JSON.stringify({serviceRoutes:4,generalFallback:true,actualLeadsSent:0}));
 await noResults.close();

 // Mining campaign: choosing an example should prepare the form, not submit a lead.
 const damagePage=await browser.newPage({viewport:{width:390,height:844}});
 await damagePage.goto(origin+"/kampanie/szkody-gornicze.html?utm_source=ulotka&utm_medium=qr",{waitUntil:"domcontentloaded"});
 const damageLinks=damagePage.locator(".campaign-damage-pick");
 if(await damageLinks.count()!==3)throw Error("Mining campaign quick selectors missing");
 await damageLinks.nth(1).click();
 const selectedDamage=await damagePage.locator('.contact-form select[id^="cf-damage-"]').inputValue();
 if(selectedDamage!=="Kostka i ogrodzenie")throw Error("Campaign category did not preselect damage type: "+selectedDamage);
 if(new URL(damagePage.url()).hash!=="#formularz")throw Error("Quick damage action did not scroll to lead form");
 const damageVisibility=await damagePage.locator(".contact-damage-area").isVisible();
 if(!damageVisibility)throw Error("Mining damage qualifier must be visible on campaign form");
 await damagePage.screenshot({path:"screenshots/szkody-szybki-wybor-telefon.png",fullPage:false,animations:"disabled"});

 const quickCities=damagePage.locator(".contact-city-options .contact-city-choice");
 if(await quickCities.count()!==2)throw Error("Mining form needs two optional city shortcuts");
 await quickCities.nth(1).click();
 const cityInput=damagePage.locator('.contact-form input[autocomplete="address-level2"]');
 if(await cityInput.inputValue()!=="Polkowice")throw Error("Polkowice quick city option did not fill location");
 if(await quickCities.nth(1).getAttribute("aria-pressed")!=="true")throw Error("Polkowice city shortcut not visibly selected");
 await cityInput.fill("Rudna");
 if(await quickCities.nth(1).getAttribute("aria-pressed")!=="false")throw Error("Manual city entry did not clear quick selection");
 await quickCities.nth(0).click();
 if(await cityInput.inputValue()!=="Lubin")throw Error("Mining city shortcut cannot be switched");
 console.log("MINING_CITY_QUICK_OK",JSON.stringify({twoChoices:true,lastCity:"Lubin",customTownAllowed:true,realMessagesSent:0}));
 console.log("MINING_DAMAGE_UI_OK",JSON.stringify({category:selectedDamage,atForm:true,visible:damageVisibility}));
 await damagePage.close();


 // Support campaign: one tap must preselect the WZON stage without sending a lead.
 const supportStagePage=await browser.newPage({viewport:{width:390,height:844}});
 await supportStagePage.goto(origin+"/kampanie/swiadczenie-wspierajace.html?utm_source=facebook&utm_medium=grupa",{waitUntil:"domcontentloaded"});
 const supportStageButtons=supportStagePage.locator("#campaign-topics .campaign-stage-pick");
 const postDecisionButtons=supportStagePage.locator("#wybierz-sytuacje-po-decyzji .campaign-stage-pick");
 if(await supportStageButtons.count()!==3)throw Error("Three initial WZON stage buttons must remain visible");
 if(await postDecisionButtons.count()!==3)throw Error("Three post-decision WZON/ZUS cards must be visible");
 await supportStageButtons.nth(2).click();
 const supportStage=await supportStagePage.locator('.contact-form select[id^="cf-stage-"]').inputValue();
 if(supportStage!=="Mam decyzję WZON")throw Error("Support campaign did not preselect WZON decision stage: "+supportStage);
 if(new URL(supportStagePage.url()).hash!=="#formularz")throw Error("WZON stage picker must scroll to the form");
 if(!await supportStagePage.locator(".contact-stage").isVisible())throw Error("WZON stage field should be visible on campaign form");
 await supportStagePage.screenshot({path:"screenshots/swiadczenie-wybierz-etap-telefon.png",fullPage:false,animations:"disabled"});
 console.log("SUPPORT_STAGE_UI_OK",JSON.stringify({stage:supportStage,atForm:true,initialChoices:3,decisionChoices:3}));
 // Check the second group of choices in the live mobile form, without sending leads.
 for(const [position,code,expected] of [
  [0,"pierwsza-decyzja","Pierwsza decyzja WZON — chcę sprawdzić możliwość ponownego rozpatrzenia"],
  [1,"po-ponownym","Decyzja po ponownym rozpatrzeniu WZON — chcę omówić drogę sądową"],
  [2,"zus","Mam sprawę w ZUS"]
 ]){
  await supportStagePage.goto(origin+"/kampanie/swiadczenie-wspierajace.html",{waitUntil:"domcontentloaded"});
  await supportStagePage.locator("#wybierz-sytuacje-po-decyzji .campaign-stage-pick").nth(position).click();
  const afterClick=new URL(supportStagePage.url());
  const chosen=await supportStagePage.locator('.contact-form select[id^="cf-stage-"]').inputValue();
  // Same-page stage cards deliberately use a hash; the form state, not the
  // URL query, is the source of truth after an ordinary click.
  if(afterClick.hash!=="#formularz")
   throw Error("WZON post-decision shortcut did not reach form: "+afterClick.href);
  if(chosen!==expected)throw Error("Wrong WZON stage prefilled: "+JSON.stringify({expected,chosen}));
  if(!await supportStagePage.locator(".contact-stage").isVisible())
   throw Error("WZON selected stage must be visible on phone");
  // A separate deep link from an article must still initialise the exact stage.
  await supportStagePage.goto(origin+"/kampanie/swiadczenie-wspierajace.html?etap="+code+"#formularz",{waitUntil:"domcontentloaded"});
  const deepStage=await supportStagePage.locator('.contact-form select[id^="cf-stage-"]').inputValue();
  if(deepStage!==expected)throw Error("WZON article deep-link stage lost: "+JSON.stringify({code,expected,deepStage}));
 }
 await supportStagePage.screenshot({path:"screenshots/swiadczenie-decyzja-wzon-telefon.png",fullPage:false,animations:"disabled"});
 console.log("SUPPORT_DECISION_STAGE_UI_OK",JSON.stringify({verified:["pierwsza-decyzja","po-ponownym","zus"],leadSubmissions:0}));
 await supportStagePage.close();

 // Homepage flagship shortcuts must work by keyboard/touch on a small phone.
 const flagshipPage=await browser.newPage({viewport:{width:390,height:844}});
 await flagshipPage.goto(origin+"/",{waitUntil:"domcontentloaded"});
 const miningShortcut=flagshipPage.locator('.contact-service-shortcuts [data-contact-shortcut="szkody"]');
 const supportShortcut=flagshipPage.locator('.contact-service-shortcuts [data-contact-shortcut="swiadczenie"]');
 const skdShortcut=flagshipPage.locator('.contact-service-shortcuts [data-contact-shortcut="skd"]');
 if(await flagshipPage.locator(".contact-service-shortcuts [data-contact-shortcut]").count()!==6)throw Error("Form selector must expose four primary and two expanded contact shortcuts");
 await miningShortcut.click();
 let flagshipSelection=await flagshipPage.locator('.contact-form select[id^="cf-service-"]').inputValue();
 if(flagshipSelection!=="Szkody górnicze")throw Error("Home mining shortcut failed to select service");
 if(await miningShortcut.getAttribute("data-selected")!=="true")throw Error("Home mining shortcut not visibly selected");
 await supportShortcut.click();
 flagshipSelection=await flagshipPage.locator('.contact-form select[id^="cf-service-"]').inputValue();
 if(flagshipSelection!=="Świadczenie wspierające"){
   const state=await flagshipPage.evaluate(()=>({url:location.href,hash:location.hash,scrollY:scrollY,service:document.querySelector('#kontakt .contact-form select[id^="cf-service-"]')?.value,selected:[...document.querySelectorAll("[data-contact-shortcut]")].map(x=>({topic:x.getAttribute("data-contact-shortcut"),selected:x.getAttribute("data-selected")})),activeElement:document.activeElement?.id}));
   throw Error("Home support shortcut failed to select service: "+JSON.stringify(state));
 }
 if(await miningShortcut.getAttribute("data-selected")!=="false"||await supportShortcut.getAttribute("data-selected")!=="true")throw Error("Home shortcut state remains stale after switching");
 const message=await flagshipPage.locator("[data-contact-shortcut-status]").textContent();
 if(!message.includes("Świadczenie wspierające"))throw Error("Homepage shortcut selection lacks accessible feedback");
 await skdShortcut.click();
 flagshipSelection=await flagshipPage.locator('.contact-form select[id^="cf-service-"]').inputValue();
 if(flagshipSelection!=="Kredyt w PLN / SKD"){
  const state=await flagshipPage.evaluate(()=>({url:location.href,service:document.querySelector('#kontakt .contact-form select[id^="cf-service-"]')?.value,options:[...document.querySelector('#kontakt .contact-form select[id^="cf-service-"]')?.options||[]].map(o=>o.value),selected:[...document.querySelectorAll('[data-contact-shortcut]')].map(x=>({topic:x.getAttribute('data-contact-shortcut'),selected:x.getAttribute('data-selected')})),activeElement:document.activeElement?.outerHTML.slice(0,220),errors:document.querySelector('.contact-status-error')?.textContent}));
  throw Error("Home SKD shortcut failed: "+JSON.stringify(state));
 }
 if(await skdShortcut.getAttribute("data-selected")!=="true")throw Error("Home SKD shortcut not visibly selected");
 const skdPhoneRequired=await flagshipPage.locator('.contact-form input[type="tel"]').getAttribute("required");
 if(skdPhoneRequired===null)throw Error("SKD shortcut did not require callback phone");
 await flagshipPage.screenshot({path:"screenshots/home-trzy-wybory-formularz-telefon.png",fullPage:false,animations:"disabled"});
 console.log("HOME_SHORTCUT_UI_OK",JSON.stringify({choices:3,selection:flagshipSelection,callbackRequired:true,feedback:true}));
 await miningShortcut.click();
 const otherCityLink=flagshipPage.locator(".contact-city-other");
 if(!await otherCityLink.isVisible())throw Error("Manual location action should be visible on the mining form");
 await otherCityLink.click();
 const extraDetails=flagshipPage.locator(".contact-case-details");
 if(!await extraDetails.evaluate(el=>el.open))throw Error("Manual city action did not expand hidden homepage case details");
 const homeCity=flagshipPage.locator('.contact-form input[autocomplete="address-level2"]');
 if(!await homeCity.evaluate(el=>document.activeElement===el))throw Error("Manual town input did not receive focus");
 await homeCity.fill("Rudna");
 if(await flagshipPage.locator(".contact-city-choice[aria-pressed='true']").count()!==0)throw Error("Custom town incorrectly marked as Lubin/Polkowice");
 console.log("HOME_OTHER_TOWN_OK",JSON.stringify({expanded:true,focused:true,town:"Rudna",realMessagesSent:0}));
 await flagshipPage.close();


 // Compact homepage must show essential fields without duplicated contact summaries.
 const compactPage=await browser.newPage({viewport:{width:390,height:844}});
 await compactPage.goto(origin+"/?utm_source=facebook",{waitUntil:"domcontentloaded"});
 const mobileHomeBar=compactPage.locator(".mobile-contact-bar");
 await mobileHomeBar.waitFor({state:"visible",timeout:5000});
 await compactPage.locator('.contact-service-shortcuts [data-contact-shortcut="swiadczenie"]').click();
 await compactPage.locator("#kontakt").scrollIntoViewIfNeeded();
 await mobileHomeBar.waitFor({state:"hidden",timeout:5000});
 if(await compactPage.locator('#kontakt .contact-benefits').isVisible())throw Error("Homepage duplicated benefit banners should be hidden");
 if(await compactPage.locator('#kontakt .contact-people').isVisible())throw Error("Homepage duplicated phone summary should be hidden");
 if(await compactPage.locator('#kontakt .contact-guide-box').isVisible())throw Error("Guidance should be behind the optional-details disclosure");
 if(!await compactPage.locator('#kontakt .contact-advisor').isVisible())throw Error("Correct specialist must remain visible");
 for(const field of ['.contact-form input[autocomplete="given-name"]','.contact-form input[autocomplete="tel"]','.contact-form input[autocomplete="email"]']){
  if(!await compactPage.locator(field).isVisible())throw Error("Essential lead field was hidden: "+field);
 }
 const alternativePanel=compactPage.locator("#kontakt .contact-alternatives");
 // Do not blindly toggle a native <details>: earlier interactions or the
 // browser may have opened it already. Clicking an open summary closes it.
 if(!await alternativePanel.evaluate(details=>details.open)){
  await alternativePanel.locator("summary").click();
 }
 if(!await alternativePanel.evaluate(details=>details.open))throw Error("Alternative-contact panel did not open");
 const optionalPhone=compactPage.locator('#kontakt .contact-alternative-links a[href="tel:+48500171531"]');
 // Let native details layout settle before diagnosing; avoids false negatives
 // on Android-sized viewports during the summary click animation.
 await optionalPhone.waitFor({state:"visible",timeout:5000}).catch(()=>{});
 if(!await optionalPhone.isVisible()){
  const state=await compactPage.evaluate(()=>{
   const details=document.querySelector("#kontakt .contact-alternatives");
   const phone=details?.querySelector('a[href="tel:+48500171531"]');
   const links=details?.querySelector(".contact-alternative-links");
   return {expanded:details?.open,summary:details?.querySelector("summary")?.textContent,
    phoneExists:!!phone,phoneDisplay:phone?getComputedStyle(phone).display:null,
    phoneVisibility:phone?getComputedStyle(phone).visibility:null,
    linksDisplay:links?getComputedStyle(links).display:null,
    linksVisibility:links?getComputedStyle(links).visibility:null,
    parentDisplay:details?getComputedStyle(details).display:null,
    contentHeight:Math.round(links?.getBoundingClientRect().height||0)};
  });
  throw Error("Optional phone fallback missing after expanding alternatives: "+JSON.stringify(state));
 }
 for(const email of ["wojciech.obieglo@votum-ds.pl","paulina.chandrala@votum-ds.pl"]){
  await compactPage.locator('#kontakt .contact-alternative-links a[href^="mailto:'+email+'"]').waitFor({state:"visible",timeout:5000});
 }
 await compactPage.locator('#kontakt .contact-case-details > summary').click();
 if(!await compactPage.locator('#kontakt .contact-guide-box').isVisible())throw Error("Checklist must be accessible in expanded details");
 console.log("HOME_COMPACT_LEAD_OK",JSON.stringify({essentialFields:3,duplicatePhoneHidden:true,guideOptional:true,alternativeContacts:true,leadsSent:0}));
 await compactPage.close();

 // The assistant must never overlap the homepage's three-call action bar.
 // Chromium verifies the same behavior as the JS fallback for older Android.
 const mobileGuideOverlayPage=await browser.newPage({viewport:{width:390,height:844}});
 await mobileGuideOverlayPage.goto(origin+"/",{waitUntil:"domcontentloaded"});
 await mobileGuideOverlayPage.locator("#uslugi").scrollIntoViewIfNeeded();
 const guideBar=mobileGuideOverlayPage.locator(".mobile-contact-bar");
 const guideToggle=mobileGuideOverlayPage.locator(".chat-assistant .chat-toggle");
 await guideBar.waitFor({state:"visible",timeout:8000});
 await guideToggle.waitFor({state:"visible",timeout:8000});
 await guideToggle.click();
 await mobileGuideOverlayPage.locator(".chat-assistant .chat-panel").waitFor({state:"visible",timeout:5000});
 await guideBar.waitFor({state:"hidden",timeout:5000});
 await mobileGuideOverlayPage.locator(".chat-assistant .chat-close").click();
 await guideBar.waitFor({state:"visible",timeout:5000});
 if(await mobileGuideOverlayPage.locator(".chat-assistant .chat-toggle").getAttribute("aria-expanded")!=="false")
  throw Error("Closed adviser guide still advertises expanded content");
 console.log("HOME_CHAT_BAR_SYNC_OK",JSON.stringify({barHiddenWhenChatOpen:true,restoredAfterClose:true,leadsSent:0}));
 await mobileGuideOverlayPage.close();

 // Do not discard a partially completed lead when the visitor reads a checklist
 // or the privacy notice. Both resources must open in a separate browser tab.
 const preservedForm=await browser.newPage({viewport:{width:390,height:844}});
 await preservedForm.goto(origin+"/?utm_source=ulotka",{waitUntil:"domcontentloaded"});
 await preservedForm.locator('.contact-service-shortcuts [data-contact-shortcut="swiadczenie"]').click();
 const savedName=preservedForm.locator('.contact-form input[autocomplete="given-name"]');
 await savedName.fill("Testowy klient");
 await preservedForm.locator(".contact-case-details > summary").click();
 const guideURL=preservedForm.locator('.contact-form .contact-guide-box a:not(.contact-guide-plan-link)');
 if(await guideURL.getAttribute("target")!=="_blank")throw Error("Checklist link must open a new tab");
 const [guidePopup]=await Promise.all([preservedForm.waitForEvent("popup"),guideURL.click()]);
 await guidePopup.waitForLoadState("domcontentloaded");
 if(!new URL(guidePopup.url()).pathname.includes("swiadczenie-wspierajace-pierwsze-kroki"))throw Error("Checklist popup goes to wrong page");
 await guidePopup.close();
 const privacyURL=preservedForm.locator('.contact-form a[href*="polityka-prywatnosci"]');
 if(await privacyURL.getAttribute("target")!=="_blank")throw Error("Privacy link must open a new tab");
 const [privacyPopup]=await Promise.all([preservedForm.waitForEvent("popup"),privacyURL.click()]);
 await privacyPopup.waitForLoadState("domcontentloaded");
 if(!new URL(privacyPopup.url()).pathname.includes("polityka-prywatnosci"))throw Error("Privacy popup goes to wrong page");
 await privacyPopup.close();
 if(await savedName.inputValue()!=="Testowy klient")throw Error("Draft contact name disappeared after opening guidance and privacy");
 if(await preservedForm.locator('.contact-form select[id^="cf-service-"]').inputValue()!=="Świadczenie wspierające")throw Error("Service choice disappeared after reading guidance");
 console.log("CONTACT_DRAFT_PRESERVED_OK",JSON.stringify({checklist:true,privacy:true,namePreserved:true,servicePreserved:true}));
 // Checklist interactions and print layout use only assets from this local preview.
 // An external partner image must not keep the load event pending in these checks.
 const localChecklistPage=async options=>{
  const page=await browser.newPage(options);
  await page.route(url=>url.origin!==origin,route=>route.abort());
  return page;
 };
 const checklistPage=await localChecklistPage({viewport:{width:390,height:844},reducedMotion:"reduce"});
 const checklistUrl=origin+"/poradniki/frankowicze-lista-kontrolna.html";
 await checklistPage.goto(checklistUrl,{waitUntil:"load"});
 const chfFirstCheck=checklistPage.locator("[data-checklist-item]").first();
 await chfFirstCheck.check();
 if((await checklistPage.locator("[data-checklist-progress]").textContent())!=="1 z 5")throw Error("Checklist does not reflect checked item");
 await checklistPage.locator("[data-checklist-reset]").click();
 if(await chfFirstCheck.isChecked() || !await chfFirstCheck.evaluate(el=>document.activeElement===el))throw Error("Checklist reset must clear and focus first item");
 await checklistPage.close();
 const fallbackChecklist=await localChecklistPage({viewport:{width:390,height:844},javaScriptEnabled:false});
 await fallbackChecklist.goto(checklistUrl,{waitUntil:"load"});
 if(await fallbackChecklist.locator(".checklist-actions").isVisible() || await fallbackChecklist.locator(".checklist-progress").isVisible())throw Error("Inactive checklist controls must stay hidden without JS");
 await fallbackChecklist.locator("[data-checklist-item]").first().check();
 await fallbackChecklist.close();
 const damageLogPage=await localChecklistPage({viewport:{width:320,height:820},javaScriptEnabled:false});
 await damageLogPage.goto(origin+"/poradniki/checklista-szkody-gorniczej.html",{waitUntil:"load"});
 const logWrap=damageLogPage.locator(".mining-log-table-wrap");
 if(!await logWrap.evaluate(el=>el.scrollWidth<=el.clientWidth+1))throw Error("Mobile damage log must not scroll horizontally");
 if(await logWrap.locator(".mining-log-mobile-label:visible").count()!==16)throw Error("Every mobile damage log field needs a visible label");
 await damageLogPage.emulateMedia({media:"print"});
 if(await logWrap.locator("thead th:visible").count()!==4)throw Error("Damage log print table must retain four headers");
 await damageLogPage.close();


 await preservedForm.close();

 // SKD email CTA and callback must work on a phone without uploading a contract into the site.
 const skdPage=await browser.newPage({viewport:{width:390,height:844}});
 await skdPage.goto(origin+"/uslugi/kredyty-pln.html",{waitUntil:"domcontentloaded"});
 const skdBox=skdPage.locator(".skd-document-cta");
 if(!await skdBox.isVisible())throw Error("SKD email/callback CTA missing");
 const emailHref=await skdBox.locator('a.skd-email-action').getAttribute("href");
 if(!emailHref?.startsWith("mailto:wojciech.obieglo@votum-ds.pl?")||!emailHref.includes("body="))throw Error("SKD email message is not ready: "+emailHref);
 const callbackHref=await skdBox.locator("a.skd-phone-action").getAttribute("href");
 if(callbackHref!=="#formularz")throw Error("SKD callback must lead to the visible form");
 const fields=skdPage.locator(".contact-form");
 if(!await fields.isVisible())throw Error("SKD contact form missing");
 const selectedService=await fields.locator('select[id^="cf-service-"]').inputValue();
 if(selectedService!=="Kredyt w PLN / SKD")throw Error("SKD service not preselected in form");
 const advisor=await fields.locator(".contact-advisor").innerText();
 if(!advisor.includes("Wojciech")||!advisor.includes("wojciech.obieglo@votum-ds.pl"))throw Error("SKD form shows inconsistent advisor: "+advisor);
 const ctaLayout=await skdBox.locator(".skd-document-actions").evaluate(el=>({width:el.getBoundingClientRect().width,links:[...el.querySelectorAll("a")].map(a=>({width:a.getBoundingClientRect().width,height:a.getBoundingClientRect().height}))}));
 if(ctaLayout.links.some(a=>a.height<44))throw Error("SKD mobile email/contact buttons too small");
 await skdBox.screenshot({path:"screenshots/skd-umowa-i-telefon-390.png",animations:"disabled"});
 console.log("SKD_CONTRACT_CONTACT_OK",JSON.stringify({service:selectedService,email:emailHref.slice(0,54),callback:true,buttons:ctaLayout.links.length}));
 await skdPage.close();

 // Team photos must be loaded from Cloudflare's own assets, not the former Lovable host.
 for(const [route,expectedCount] of [["/",2],["/kontakt.html",2],["/o-nas.html",2],["/uslugi/szkody-gornicze.html",1],["/uslugi/swiadczenie-wspierajace.html",1],["/kampanie/szkody-gornicze.html",1],["/kampanie/swiadczenie-wspierajace.html",1]]){
  const portraitsPage=await browser.newPage({viewport:{width:390,height:844}});
  await portraitsPage.goto(origin+route,{waitUntil:"domcontentloaded"});
  const portraitSelector=[
   'img[src="/assets/wojciech-obieglo.jpg"]',
   'img[src="/assets/paulina-chandrala.jpg"]'
  ].join(",");
  const images=portraitsPage.locator(portraitSelector);
  if(await images.count()!==expectedCount)throw Error("Local team portraits missing: "+route);
  await images.evaluateAll(imgs=>imgs.forEach(img=>img.loading="eager"));
  await portraitsPage.waitForFunction(()=>[
   ...document.querySelectorAll('img[src="/assets/wojciech-obieglo.jpg"],img[src="/assets/paulina-chandrala.jpg"]')
  ].every(img=>img.complete&&img.naturalWidth>0),null,{timeout:15000});
  const info=await portraitsPage.evaluate(()=>{
   const imgs=[...document.querySelectorAll('img[src="/assets/wojciech-obieglo.jpg"],img[src="/assets/paulina-chandrala.jpg"]')];
   return {
    oldLovableImages:document.querySelectorAll('img[src*="twojasprawa-votum.lovable.app"]').length,
    portraits:imgs.map(img=>({name:img.alt,src:img.currentSrc,width:img.naturalWidth,height:img.naturalHeight}))
   };
  });
  if(info.oldLovableImages!==0)throw Error("Old Lovable portraits still load: "+route);
  if(info.portraits.some(p=>!p.src.startsWith(origin+"/assets/")))throw Error("Portraits not from first-party assets: "+JSON.stringify(info));
  console.log("FIRST_PARTY_PORTRAITS_OK",JSON.stringify({route,count:info.portraits.length,widths:info.portraits.map(p=>p.width)}));
  await portraitsPage.close();
 }


 // Printed QR entry must expose the three flagship services without duplicates.
 const leaflet=await browser.newPage({viewport:{width:390,height:844}});
 await leaflet.goto(origin+"/start.html",{waitUntil:"domcontentloaded"});
 const leafletTitles=await leaflet.locator(".leaflet-option h2").allTextContents();
 if(JSON.stringify(leafletTitles)!==JSON.stringify(["Świadczenie wspierające","Szkody górnicze","Sankcja Kredytu Darmowego"]))throw Error("Leaflet flagship order incorrect: "+JSON.stringify(leafletTitles));
 const leafletSKD=leaflet.locator(".leaflet-option-skd");
 if(!await leafletSKD.locator('a[href*="kampanie/skd.html"]').count())throw Error("Leaflet SKD callback route missing");
 if(!(await leafletSKD.locator('a[href^="mailto:"]').getAttribute("href"))?.includes("wojciech.obieglo@votum-ds.pl"))throw Error("Leaflet SKD email missing");
 if(await leaflet.locator(".leaflet-other-links a").filter({hasText:"Sankcja Kredytu Darmowego"}).count())throw Error("Duplicate SKD link in leaflet secondary services");
 if(await leaflet.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth+2))throw Error("Leaflet mobile overflow");
 console.log("LEAFLET_THREE_FLAGSHIPS_OK",JSON.stringify({titles:leafletTitles,skdEmail:true,skdCallback:true}));
 await leaflet.close();

 // A mistyped link should recover to all three flagship services in the
 // correct order, or to search, with no mobile horizontal overflow.
 const notFound=await browser.newPage({viewport:{width:390,height:844}});
 await notFound.goto(origin+"/404.html",{waitUntil:"domcontentloaded"});
 const recovery=await notFound.locator(".notfound-grid>a").evaluateAll(items=>items.map(el=>el.getAttribute("href")));
 const expectedRecovery=["/kampanie/swiadczenie-wspierajace.html","/kampanie/szkody-gornicze.html","/kampanie/skd.html"];
 if(JSON.stringify(recovery)!==JSON.stringify(expectedRecovery))throw Error("404 flagship order incorrect: "+JSON.stringify(recovery));
 if(!await notFound.locator('.notfound-actions a[href="/szukaj.html"]').count())throw Error("404 lacks full search recovery");
 if(await notFound.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth+2))throw Error("404 mobile overflow");
 console.log("404_RECOVERY_OK",JSON.stringify({flagshipOrder:recovery,search:true,mobileOverflow:false}));
 await notFound.close();

 // The third flagship project gets two persistent, accessible mobile actions.
 const skdQuick=await browser.newPage({viewport:{width:390,height:844}});
 await skdQuick.goto(origin+"/uslugi/kredyty-pln.html",{waitUntil:"domcontentloaded"});
 const skdQuickBar=skdQuick.locator(".skd-mobile-quickbar");
 if(!await skdQuickBar.isVisible())throw Error("Mobile SKD sticky lead bar missing");
 const skdMail=skdQuickBar.locator(".skd-mobile-mail");
 const skdPhone=skdQuickBar.locator(".skd-mobile-phone");
 if(!(await skdMail.getAttribute("href"))?.startsWith("mailto:wojciech.obieglo@votum-ds.pl?"))throw Error("Mobile SKD contract CTA has wrong email");
 if(await skdPhone.getAttribute("href")!=="#formularz")throw Error("Mobile SKD callback CTA does not link to contact form");
 const barMetrics=await skdQuickBar.evaluate(el=>{
   const rect=el.getBoundingClientRect();
   return {bottom:Math.round(rect.bottom),height:Math.round(rect.height),
    links:[...el.querySelectorAll("a")].map(a=>Math.round(a.getBoundingClientRect().height)),
    chatBottom:Math.round(document.querySelector(".chat-toggle")?.getBoundingClientRect().bottom||0),
    viewHeight:innerHeight,overflow:document.documentElement.scrollWidth>document.documentElement.clientWidth+2};
 });
 if(barMetrics.links.some(h=>h<44)||barMetrics.bottom>845||barMetrics.height>125||barMetrics.overflow)throw Error("Mobile SKD sticky bar geometry invalid: "+JSON.stringify(barMetrics));
 if(barMetrics.chatBottom>barMetrics.viewHeight-barMetrics.height+1)throw Error("SKD mobile bar overlaps chat launcher: "+JSON.stringify(barMetrics));
 await skdPhone.click();
 if(!skdQuick.url().endsWith("#formularz"))throw Error("SKD mobile callback did not reach form");
 const skdInput=skdQuick.locator('.contact-form input[type="tel"]');
 await skdInput.focus();
 if(await skdQuickBar.isVisible())throw Error("SKD sticky bar covers active phone input");
 await skdInput.evaluate(input=>input.blur());
 await skdQuick.screenshot({path:"screenshots/skd-szybki-kontakt-telefon.png",fullPage:false,animations:"disabled"});
 console.log("SKD_MOBILE_QUICKBAR_OK",JSON.stringify(barMetrics));
 await skdQuick.close();
 const skdDesktop=await browser.newPage({viewport:{width:1440,height:900}});
 await skdDesktop.goto(origin+"/uslugi/kredyty-pln.html",{waitUntil:"domcontentloaded"});
 if(await skdDesktop.locator(".skd-mobile-quickbar").isVisible())throw Error("SKD mobile quick bar should not appear on desktop");
 await skdDesktop.close();

 // The third featured service must also be reachable as the third primary nav item.
 const navMobile=await browser.newPage({viewport:{width:390,height:844}});
 await navMobile.goto(origin+"/",{waitUntil:"domcontentloaded"});
 const skdNavigation=navMobile.locator(".main-nav>a.nav-skd-priority");
 if(await skdNavigation.count()!==1)throw Error("Third SKD navigation item missing");
 await navMobile.locator(".mobile-menu-toggle").click();
 if(!await skdNavigation.isVisible())throw Error("SKD item inaccessible when mobile menu opens");
 await skdNavigation.click();
 if(!navMobile.url().includes("/uslugi/kredyty-pln.html"))throw Error("Mobile SKD menu points to wrong page");
 console.log("SKD_NAV_MOBILE_OK",JSON.stringify({menu:true,selected:"skd",visible:true}));
 await navMobile.close();
 const navDesktop=await browser.newPage({viewport:{width:1440,height:900}});
 await navDesktop.goto(origin+"/",{waitUntil:"domcontentloaded"});
 const navOverflow=await navDesktop.evaluate(()=>({width:document.documentElement.clientWidth,content:document.documentElement.scrollWidth,skd:!!document.querySelector('.main-nav>a.nav-skd-priority')}));
 if(!navOverflow.skd||navOverflow.content>navOverflow.width+2)throw Error("Desktop SKD navigation causes overflow: "+JSON.stringify(navOverflow));
 await navDesktop.close();


 // Organic mobile and featured-card shortcuts both open the indexable service.
 // Campaign attribution still follows the visitor between first-party pages.
 const skdQuickEntry=await browser.newPage({viewport:{width:390,height:844}});
 await skdQuickEntry.goto(origin+"/?utm_source=facebook&utm_medium=social&utm_campaign=fb_skd",{waitUntil:"domcontentloaded"});
 await skdQuickEntry.locator(".mobile-quick-nav .mobile-skd-priority").click();
 if(!/^\/uslugi\/kredyty-pln(?:\.html)?$/.test(new URL(skdQuickEntry.url()).pathname))throw Error("Mobile SKD entry must open indexable credit service");
 if(new URL(skdQuickEntry.url()).searchParams.get("utm_source")!=="facebook")throw Error("SKD quick navigation lost campaign attribution");
 if(!await skdQuickEntry.locator('.contact-form input[type="tel"]').evaluate(el=>el.required))throw Error("SKD quick navigation did not require callback");
 await skdQuickEntry.goto(origin+"/",{waitUntil:"domcontentloaded"});
 await skdQuickEntry.locator("#uslugi .skd-featured").click();
 if(!new URL(skdQuickEntry.url()).pathname.includes("/uslugi/kredyty-pln.html"))throw Error("Third SKD card should open indexable service page");
 const callbackLink=skdQuickEntry.locator(".service-hero-secondary[href='#formularz']");
 if(!await callbackLink.isVisible())throw Error("SKD service page needs a visible callback CTA");
 await callbackLink.click();
 if(new URL(skdQuickEntry.url()).hash!=="#formularz")throw Error("SKD callback CTA must reach the actual form");
 if(!await skdQuickEntry.locator('.contact-form input[type="tel"]').evaluate(el=>el.required))throw Error("SKD service form did not require callback");
 if(await skdQuickEntry.locator('.contact-form select[id^="cf-service-"]').inputValue()!=="Kredyt w PLN / SKD")throw Error("SKD service form selected the wrong service");
 console.log("SKD_HOME_FASTPATH_OK",JSON.stringify({mobileCanonicalService:true,thirdCardService:true,serviceCallbackCTA:true,utmPreserved:true,phoneRequired:true,leadsSent:0}));
 await skdQuickEntry.close();

 // Rent page conversion and both profile pages must route to the assigned advisor.
 const rentPage=await browser.newPage({viewport:{width:390,height:844}});
 await rentPage.goto(origin+"/uslugi/renty-powypadkowe.html",{waitUntil:"domcontentloaded"});
 if(!await rentPage.locator('.mobile-service-cta .mobile-service-call[href="tel:+48500171531"]').isVisible())throw Error("Mobile rent contact bar must show Paulina");
 await rentPage.locator(".chat-toggle").click();
 if(await rentPage.locator('.contact .actions a[href="tel:+48796441345"],.service-cta .actions a[href="tel:+48796441345"],.chat-actions a[href="tel:+48796441345"]').count())throw Error("Rent conversion controls still direct callers to mining number");
 if(!await rentPage.locator('.chat-actions a[href="tel:+48500171531"]').count())throw Error("Rent chatbot should automatically show Paulina's phone");
 if(await rentPage.locator('.contact-form select[id^="cf-service-"]').inputValue()!=="Renty powypadkowe")throw Error("Rent form must preselect assigned service");
 if(!await rentPage.locator('a[href^="mailto:paulina.chandrala@votum-ds.pl"]').count())throw Error("Rent CTA must offer Paulina's address");
 console.log("RENT_ADVISOR_UI_OK",JSON.stringify({phone:"500 171 531",person:"Paulina",formSelected:true,realLeadsSent:0}));
 await rentPage.close();

 // Direct fallback email stays with the correct adviser after a simulated
 // provider outage. This intercepts the request, never contacting Web3Forms.
 // A rare query with no matching document should still lead to the correct
 // adviser. Verify real Chromium rendering, explicit filter precedence and
 // a generic fallback for unknown terms; never submit personal information.
 const searchGuidePage=await browser.newPage({viewport:{width:390,height:844}});
 await searchGuidePage.goto(origin+"/szukaj.html?q=zapadlisko+xyz012",{waitUntil:"domcontentloaded"});
 const searchEmpty=searchGuidePage.locator("[data-search-empty]");
 await searchEmpty.waitFor({state:"visible",timeout:8000});
 const searchHint=searchGuidePage.locator("[data-search-suggestion]");
 const searchContact=searchGuidePage.locator("[data-search-contact]");
 const searchDirect=searchGuidePage.locator("[data-search-direct]");
 const searchPhone=searchGuidePage.locator("[data-search-direct-phone]");
 const searchEmail=searchGuidePage.locator("[data-search-direct-email]");
 if(!await searchHint.isVisible()||!((await searchHint.textContent())||"").includes("Szkody górnicze"))
  throw Error("No-result mining query did not suggest its relevant service");
 if(await searchContact.getAttribute("href")!=="/uslugi/szkody-gornicze#formularz")
  throw Error("No-result mining contact did not route to the right page");
 if(!await searchDirect.isVisible()||await searchPhone.getAttribute("href")!=="tel:+48796441345"||
   !((await searchEmail.getAttribute("href"))||"").startsWith("mailto:wojciech.obieglo@votum-ds.pl?"))
  throw Error("No-result mining query did not offer direct Wojciech phone/email");
 await searchGuidePage.locator('[data-search-category="skd"]').click();
 if(await searchContact.getAttribute("href")!=="/kampanie/skd#formularz")
  throw Error("Explicit SKD filter did not override inferred mining topic");
 if(!((await searchHint.textContent())||"").includes("Wybrany filtr:"))
  throw Error("Search suggestion did not distinguish selected filters");
 if(!await searchDirect.isVisible()||await searchPhone.getAttribute("href")!=="tel:+48796441345")
  throw Error("Explicit SKD filter should offer direct Wojciech callback");
 await searchGuidePage.locator("[data-search-reset]").click();
 if(await searchEmpty.isVisible()||await searchHint.isVisible()||await searchDirect.isVisible())
  throw Error("Search guidance did not reset to featured services");
 await searchGuidePage.locator("#site-search-input").fill("zyxznothing xyz012");
 await searchEmpty.waitFor({state:"visible",timeout:5000});
 if(await searchHint.isVisible()||await searchDirect.isVisible()||await searchContact.getAttribute("href")!=="/kontakt")
  throw Error("Unrelated query was inappropriately assigned a specialist");
 await searchGuidePage.locator('[data-search-category="swiadczenie"]').click();
 if(!await searchDirect.isVisible()||await searchPhone.getAttribute("href")!=="tel:+48500171531"||
   !((await searchEmail.getAttribute("href"))||"").startsWith("mailto:paulina.chandrala@votum-ds.pl?"))
  throw Error("Explicit supporting-benefit filter must offer direct Paulina contact");
 const crossServiceQuery="Renty powypadkowe";
 await searchGuidePage.locator("#site-search-input").fill(crossServiceQuery);
 await searchEmpty.waitFor({state:"visible",timeout:5000});
 const everywhere=searchGuidePage.locator("[data-search-everywhere]");
 await everywhere.waitFor({state:"visible",timeout:5000});
 await everywhere.click();
 if(await searchGuidePage.locator("#site-search-input").inputValue()!==crossServiceQuery)
  throw Error("Search expansion discarded the customer's query");
 await searchEmpty.waitFor({state:"hidden",timeout:5000});
 if(await searchGuidePage.locator('[data-search-category="all"]').getAttribute("aria-pressed")!=="true")
  throw Error("Search expansion did not select all services");
 if(await searchGuidePage.locator(".site-search-card").count()===0)
  throw Error("Cross-category search did not reveal available results");
 console.log("SEARCH_SCOPE_PRESERVED_OK",JSON.stringify({queryRetained:true,scope:"all",crossServiceResults:true,leadSubmissions:0}));
 console.log("SEARCH_ZERO_RESULTS_GUIDE_OK",JSON.stringify({verified:"mining, SKD, supporting benefit, reset, ambiguous topic",leadSubmissions:0}));
 await searchGuidePage.close();

 const supportFailPage=await browser.newPage({viewport:{width:390,height:844}});
 await supportFailPage.route("https://api.web3forms.com/submit",route=>route.fulfill({status:503,contentType:"application/json",body:'{"success":false}'}));
 await supportFailPage.goto(origin+"/kampanie/swiadczenie-wspierajace.html",{waitUntil:"domcontentloaded"});
 await supportFailPage.locator('.contact-form input[autocomplete="given-name"]').fill("Klient testowy");
 await supportFailPage.locator('.contact-form input[autocomplete="tel"]').fill("500 000 000");
 await supportFailPage.locator('.contact-form input[type="checkbox"]').check();
 await supportFailPage.locator('.contact-form button[type="submit"]').click();
 const supportFailLink=await supportFailPage.locator('.contact-status-error .contact-fallback-link').getAttribute("href");
 if(!supportFailLink?.startsWith("mailto:paulina.chandrala@votum-ds.pl?"))throw Error("Support fallback points at the wrong inbox: "+supportFailLink);
 if(await supportFailPage.locator('.contact-form input[autocomplete="given-name"]').inputValue()!=="Klient testowy")throw Error("Failed provider request lost the draft");
 console.log("SUPPORT_FAILURE_MAIL_OK",JSON.stringify({recipient:"Paulina",draftPreserved:true,actualMessagesSent:0}));
 await supportFailPage.close();

 // On the homepage the featured-service shortcuts set select.value directly
 // rather than firing a native change event. After a simulated Web3Forms
 // failure, both visible recovery links must follow each shortcut selection.
 const shortcutRecoveryPage=await browser.newPage({viewport:{width:390,height:844}});
 let shortcutSubmitCount=0;
 await shortcutRecoveryPage.route("https://api.web3forms.com/submit",route=>{
  shortcutSubmitCount++;
  return route.fulfill({status:503,contentType:"application/json",body:'{"success":false}'});
 });
 await shortcutRecoveryPage.goto(origin+"/",{waitUntil:"domcontentloaded"});
 await shortcutRecoveryPage.locator('.contact-service-shortcuts [data-contact-shortcut="swiadczenie"]').click();
 await shortcutRecoveryPage.locator('.contact-form input[autocomplete="given-name"]').fill("Klient testowy");
 await shortcutRecoveryPage.locator('.contact-form input[autocomplete="tel"]').fill("500 000 000");
 await shortcutRecoveryPage.locator('.contact-form input[type="checkbox"]').check();
 await shortcutRecoveryPage.locator('.contact-form button[type="submit"]').click();
 const recoveryPanel=shortcutRecoveryPage.locator(".contact-status-error");
 await recoveryPanel.waitFor({state:"visible",timeout:10000});
 const recoveryLink=recoveryPanel.locator(".contact-fallback-link");
 const recoveryPhone=recoveryPanel.locator('a[href^="tel:"]');
 for(const [shortcut,email,phone] of [
  ["swiadczenie","paulina.chandrala@votum-ds.pl","+48500171531"],
  ["szkody","wojciech.obieglo@votum-ds.pl","+48796441345"],
  ["skd","wojciech.obieglo@votum-ds.pl","+48796441345"],
  ["swiadczenie","paulina.chandrala@votum-ds.pl","+48500171531"]
 ]){
  await shortcutRecoveryPage.locator('.contact-service-shortcuts [data-contact-shortcut="'+shortcut+'"]').click();
  const href=await recoveryLink.getAttribute("href");
  if(!href?.startsWith("mailto:"+email+"?")||href.includes("&body="))throw Error("Homepage recovery email lost routing/privacy after "+shortcut+": "+href);
  if(await recoveryPhone.getAttribute("href")!=="tel:"+phone)throw Error("Homepage recovery phone stale after "+shortcut);
 }
 if(await shortcutRecoveryPage.locator('.contact-form input[autocomplete="given-name"]').inputValue()!=="Klient testowy")throw Error("Homepage shortcuts erased unsent lead");
 if(shortcutSubmitCount!==1)throw Error("Switching recovery shortcuts unexpectedly re-submitted a lead");
 console.log("HOME_RECOVERY_SHORTCUTS_OK",JSON.stringify({topics:4,privacy:"no personal info in dormant mailto",submitsBlocked:shortcutSubmitCount}));
 await shortcutRecoveryPage.close();

 // Phone-only lead: Web3Forms treats email as optional. Do not send an
 // empty email key that its provider might attempt to validate as an address.
 const phoneOnlyPage=await browser.newPage({viewport:{width:390,height:844}});
 let phoneOnlyBody=null;
 await phoneOnlyPage.route("https://api.web3forms.com/submit",async route=>{
  phoneOnlyBody=route.request().postDataJSON();
  await route.fulfill({status:200,contentType:"application/json",body:'{"success":true}'});
 });
 await phoneOnlyPage.goto(origin+"/kampanie/szkody-gornicze.html",{waitUntil:"domcontentloaded"});
 await phoneOnlyPage.locator('.contact-form input[autocomplete="given-name"]').fill("Klient testowy");
 await phoneOnlyPage.locator('.contact-form input[autocomplete="tel"]').fill("796 000 000");
 await phoneOnlyPage.locator('.contact-form input[type="checkbox"]').check();
 await phoneOnlyPage.locator('.contact-form button[type="submit"]').click();
 await phoneOnlyPage.locator(".contact-status-success").waitFor({state:"visible"});
 if(!phoneOnlyBody||Object.hasOwn(phoneOnlyBody,"email")||Object.hasOwn(phoneOnlyBody,"replyto"))throw Error("Phone-only lead sent an invalid empty email key: "+JSON.stringify(phoneOnlyBody));
 if(phoneOnlyBody.phone!=="796 000 000"||phoneOnlyBody.service!=="Szkody górnicze")throw Error("Phone-only lead lost its phone or service");
 console.log("PHONE_ONLY_PAYLOAD_OK",JSON.stringify({emailFieldOmitted:true,replytoOmitted:true,phonePreserved:true,actualMessagesSent:0}));
 await phoneOnlyPage.close();

 // Generated marketing links should be the same short canonical addresses printed on flyers.
 const generatorPage=await browser.newPage({viewport:{width:390,height:844}});
 await generatorPage.goto(origin+"/narzedzia/linki-kampanii.html",{waitUntil:"domcontentloaded"});
 const campaignSelector=generatorPage.locator('[data-campaign-builder] select[name="service"]');
 const resultLink=generatorPage.locator('[data-campaign-url]');
 // The first Facebook campaign targets support benefits; the title is an
 // editable form value, not a fixed test fixture from the former mining preset.
 // Validate that all generated links retain its normalized UTM label.
 const rawCampaign=await generatorPage.locator('[data-campaign-builder] input[name="campaign"]').inputValue();
 const expectedCampaign=String(rawCampaign).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase()
  .replace(/ł/g,"l").replace(/[^a-z0-9_-]+/g,"_").replace(/^_+|_+$/g,"").slice(0,40)||"kampania_bezplatna";
 for(const [service,expected] of [
  ["szkody","/kampanie/szkody-gornicze"],
  ["swiadczenie","/kampanie/swiadczenie-wspierajace"],
  ["skd","/kampanie/skd"],
  ["renty","/kampanie/renty-powypadkowe"],
  ["przesyl","/uslugi/sluzebnosc-przesylu"]
 ]){
  await campaignSelector.selectOption(service);
  const selected=new URL(await resultLink.inputValue());
  if(selected.pathname!==expected||selected.pathname.endsWith(".html"))throw Error("Generator canonical marketing destination is incorrect: "+service+" "+selected.href);
  if(selected.searchParams.get("utm_campaign")!==expectedCampaign)throw Error("Generator dropped configured campaign tracking label: "+service);
  if(service==="skd"){
   const postText=await generatorPage.locator("[data-campaign-post]").inputValue();
   if(!postText.includes("wojciech.obieglo@votum-ds.pl")||!postText.includes("796 441 345")||postText.includes("500 171 531"))throw Error("SKD marketing post contacts wrong advisor");
  }
 }
 console.log("CAMPAIGN_SHORT_URLS_OK",JSON.stringify({canonical:5,skdPhone:"796 441 345",realLeadsSent:0}));
 await generatorPage.close();

 // Campaign SKD: direct agreement email and phone-required callback, no external form submission.
 const skdCampaign=await browser.newPage({viewport:{width:390,height:844}});
 await skdCampaign.goto(origin+"/kampanie/skd.html?utm_source=facebook&utm_medium=post",{waitUntil:"domcontentloaded"});
 const skdCampaignService=await skdCampaign.locator('.contact-form select[id^="cf-service-"]').inputValue();
 if(skdCampaignService!=="Kredyt w PLN / SKD")throw Error("SKD campaign form selected wrong service");
 const skdCampaignPhone=skdCampaign.locator('.contact-form input[type="tel"]');
 if(!await skdCampaignPhone.evaluate(node=>node.required))throw Error("SKD campaign callback must require phone");
 const skdCampaignMail=skdCampaign.locator(".campaign-skd-email");
 if(!(await skdCampaignMail.getAttribute("href")).startsWith("mailto:wojciech.obieglo@votum-ds.pl?subject="))throw Error("SKD landing email wrong");
 if(await skdCampaign.locator('.campaign-persona a[href="tel:+48500171531"],.campaign-mobile-actions a[href="tel:+48500171531"],.contact-people a[href="tel:+48500171531"]').count())throw Error("SKD visitor-facing phone points to benefits number");
 if(!await skdCampaign.locator(".campaign-mobile-actions").isVisible())throw Error("SKD mobile CTA missing");
 await skdCampaignPhone.focus();
 if(await skdCampaign.locator(".campaign-mobile-actions").isVisible())throw Error("SKD mobile CTA covers focused input");
 console.log("SKD_CAMPAIGN_UI_OK",JSON.stringify({phoneRequired:true,mail:"wojciech.obieglo@votum-ds.pl",formSubmissions:0}));
 await skdCampaign.close();

 // No submission: validate SKD callback phone as required, even when email is provided.
 const skdPhoneForm=await browser.newPage({viewport:{width:390,height:844}});
 await skdPhoneForm.goto(origin+"/uslugi/kredyty-pln.html",{waitUntil:"domcontentloaded"});
 const skdPhoneField=skdPhoneForm.locator('.contact-form input[type="tel"]');
 const skdEmailField=skdPhoneForm.locator('.contact-form input[type="email"]');
 const skdPref=skdPhoneForm.locator('.contact-form select[id^="cf-method-"]');
 const skdType=skdPhoneForm.locator('.contact-form select[id^="cf-service-"]');
 if(!await skdPhoneField.evaluate(el=>el.required))throw Error("SKD callback phone must be required");
 await skdEmailField.fill("test@example.com");
 await skdPref.selectOption("E-mail");
 if(!await skdPhoneField.evaluate(el=>el.required))throw Error("SKD email-only route bypassed phone requirement");
 const missingSKDPhone=await skdPhoneField.evaluate(el=>({valid:el.validity.valid,message:el.validationMessage}));
 if(missingSKDPhone.valid||!missingSKDPhone.message.includes("SKD"))throw Error("SKD required-phone guidance not shown: "+JSON.stringify(missingSKDPhone));
 await skdPhoneField.fill("796 441 345");
 if(!await skdPhoneField.evaluate(el=>el.validity.valid))throw Error("Valid callback phone rejected by SKD form");
 await skdType.selectOption("Świadczenie wspierające");
 await skdPhoneField.fill("");
 if(await skdPhoneField.evaluate(el=>el.required))throw Error("Other services must retain email-only contact option");
 console.log("SKD_CALLBACK_VALIDATION_OK",JSON.stringify({skdPhoneRequired:true,otherServicesFlexible:true,realMessagesSent:0}));
 await skdPhoneForm.close();

 // SKD-to-mining homepage selection must not retain the SKD-only phone requirement.
 const switchPage=await browser.newPage({viewport:{width:390,height:844}});
 await switchPage.goto(origin+"/",{waitUntil:"domcontentloaded"});
 const quickService=switchPage.locator('.contact-form select[id^="cf-service-"]');
 const quickPhoneField=switchPage.locator('.contact-form input[type="tel"]');
 const quickEmailField=switchPage.locator('.contact-form input[type="email"]');
 await quickEmailField.fill("test@example.com");
 await quickService.selectOption("Kredyt w PLN / SKD");
 if(!await quickPhoneField.evaluate(el=>el.required))throw Error("Home SKD did not require a callback number");
 await switchPage.locator('.contact-service-shortcuts [data-contact-shortcut="szkody"]').click();
 if(await quickService.inputValue()!=="Szkody górnicze"||await quickPhoneField.evaluate(el=>el.required))throw Error("Mining shortcut kept stale SKD phone requirement");
 console.log("SERVICE_SWITCH_CONTACT_RULES_OK",JSON.stringify({from:"skd",to:"szkody",phoneOptionalWithEmail:true}));
 await switchPage.close();
 console.log("SUCCESS",checks.length,"visual routes, sticky logos, chatbot and navigator funnels. No real leads sent.");
}finally{
 if(browser)await browser.close();
 server.kill("SIGTERM");
}
