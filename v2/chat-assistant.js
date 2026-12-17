/* Twoja Sprawa — przewodnik; opcjonalne dopasowanie pytań odbywa się w przeglądarce. */
(() => {
  "use strict";
  const script=document.currentScript;
  const base=script?.getAttribute("data-base")||"/v2/";
  const releasePath=pathname=>window.location.pathname.startsWith("/"+"v2/")?pathname:pathname.replace(/\.html$/,"");
  // Zachowaj źródło kampanii wejściowej, gdy użytkownik przechodzi przez przewodnik.
  const incoming=new URLSearchParams(window.location.search);
 const inferredAIReferrer=(()=>{
  try {
    const host=new URL(document.referrer).hostname.toLowerCase();
    // Exact hostname matching: never infer visits from lookalikes or arbitrary URLs.
    const trusted={
      // Google references are a generic source, not proof of Search vs Maps or paid vs organic.
      "google.com":"google","www.google.com":"google","google.pl":"google","www.google.pl":"google","maps.google.com":"google","maps.google.pl":"google",
      // Recognize only exact social-platform hosts, never a specific post or account.
      "facebook.com":"facebook",
      "www.facebook.com":"facebook",
      "m.facebook.com":"facebook",
      "l.facebook.com":"facebook",
      "lm.facebook.com":"facebook",
      "web.facebook.com":"facebook",
      "instagram.com":"instagram",
      "www.instagram.com":"instagram",
      "l.instagram.com":"instagram",
      "tiktok.com":"tiktok",
      "www.tiktok.com":"tiktok",
      "vm.tiktok.com":"tiktok",
      "vt.tiktok.com":"tiktok",
      "chatgpt.com":"chatgpt.com","www.chatgpt.com":"chatgpt.com","chat.openai.com":"chatgpt.com",
      "perplexity.ai":"perplexity.ai","www.perplexity.ai":"perplexity.ai",
      "claude.ai":"claude.ai","www.claude.ai":"claude.ai",
      "gemini.google.com":"gemini.google.com",
      "copilot.microsoft.com":"copilot.microsoft.com",
      "grok.com":"grok.com","www.grok.com":"grok.com"
    };
    return Object.prototype.hasOwnProperty.call(trusted,host)?trusted[host]:"";
  } catch { return ""; }
 })();
  const allowedSources=new Set(["facebook","instagram","tiktok","google","chatgpt.com","perplexity.ai","claude.ai","gemini.google.com","copilot.microsoft.com","grok.com","ulotka","plakat","qr","polecenie","organiczne","strona","inne","broszura"]);
  const requestedSource=(incoming.get("utm_source")||"").toLowerCase().trim();
  const source=allowedSources.has(requestedSource)?requestedSource:(!requestedSource&&inferredAIReferrer?inferredAIReferrer:"strona");
  const validAttribution=value=>/^[a-z0-9_-]{1,40}$/.test(value);
  const requestedCampaign=(incoming.get("utm_campaign")||"").toLowerCase().trim();
  const campaign=validAttribution(requestedCampaign)?requestedCampaign:"wybor_uslugi";
  const requestedContent=(incoming.get("utm_content")||"").toLowerCase().trim();
  const contentSuffix=validAttribution(requestedContent)?"&utm_content="+encodeURIComponent(requestedContent):"";
  const originalMedium=(incoming.get("utm_medium")||"").toLowerCase().trim();
  const medium=validAttribution(originalMedium)?originalMedium:"chatbot";
  // Oddzielnie identyfikujemy asystenta, nie nadpisując źródłowego kanału kampanii.
  const params="?utm_source="+encodeURIComponent(source)+"&utm_medium="+encodeURIComponent(medium)+"&utm_campaign="+encodeURIComponent(campaign)+contentSuffix+"&lead_path=chatbot";
  const topics=[
    {
      key:"szkody",name:"Szkody górnicze",short:"Lubin, Polkowice i okolice",phone:"796 441 345",tel:"+48796441345",
      service:"szkody-gornicze.html",checklist:"checklista-szkody-gorniczej.html",form:"kampanie/szkody-gornicze.html"+params,
      intro:"Analizujemy m.in. pęknięcia ścian, elewacji i nierówności kostki w rejonie Lubina i Polkowic. Sama lokalizacja nie przesądza o przyczynie uszkodzeń.",
      stages:[
        ["Widziałem niewielkie pęknięcia","Zrób zdjęcie z bliska i ujęcie całej ściany. Zapisz, kiedy po raz pierwszy zauważono uszkodzenie.","uszkodzenia","sciany"],
        ["Kostka lub ogrodzenie są uszkodzone","Zrób fotografie nierówności, ogrodzenia i otoczenia oraz zanotuj, czy zmiany postępują.","uszkodzenia","kostka"],
        ["Zgłosiłem szkodę do kopalni","Zachowaj zgłoszenie, potwierdzenie i odpowiedzi przedsiębiorcy górniczego. Przydadzą się do indywidualnej analizy.","zgloszona"],
        ["Mam propozycję ugody","Nie zakładaj, że propozycja obejmuje wszystkie szkody. Przed podpisaniem warto dokładnie przeanalizować jej zakres i skutki.","ugoda"],
        ["Otrzymałem odmowę","Zachowaj treść odmowy, wcześniejszą korespondencję i zdjęcia. Można przeanalizować argumentację oraz dostępne możliwości działania.","odmowa"]
      ]
    },
    {
      key:"swiadczenie",name:"Świadczenie wspierające",short:"WZON, decyzje, ZUS",phone:"500 171 531",tel:"+48500171531",
      service:"swiadczenie-wspierajace.html",checklist:"swiadczenie-wspierajace-pierwsze-kroki.html",form:"kampanie/swiadczenie-wspierajace.html"+params,
      intro:"Pomagamy uporządkować etap sprawy przed WZON lub ZUS. O uprawnieniu do świadczenia rozstrzygają właściwe organy, nie chatbot.",
      stages:[
        ["Dopiero planuję wniosek","Zacznij od ustalenia etapu postępowania i informacji o codziennym funkcjonowaniu. Nie przesyłaj w czacie diagnoz ani dokumentacji medycznej.","wniosek"],
        ["Czekam na decyzję WZON","Zachowaj potwierdzenie złożenia wniosku i przychodzącą korespondencję. W razie otrzymania decyzji zanotuj datę jej doręczenia.","oczekiwanie"],
        ["Mam decyzję WZON","Sprawdź liczbę punktów oraz pouczenie o dostępnych działaniach i terminach. Sam wynik nie przesądza automatycznie o wypłacie świadczenia.","decyzja"],
        ["Mam sprawę w ZUS","Warto ustalić, czy wniosek został złożony i jakie pisma już otrzymano. Ewentualne wyrównanie zależy od przepisów, terminów i sytuacji.","zus"],
        ["Chcę sprawdzić odwołanie","Zachowaj decyzję wraz z pouczeniem i dokładną datę doręczenia. Dalszy tryb i termin trzeba sprawdzić w konkretnej sprawie.","odwolanie"]
      ]
    },
    {
      key:"skd",name:"Sankcja Kredytu Darmowego (SKD)",short:"Sprawdzenie umowy kredytowej",phone:"796 441 345",tel:"+48796441345",
      service:"kredyty-pln.html",checklist:"skd-kredyt-pln-lista-kontrolna.html",form:"kampanie/skd.html"+params,alias:"skd",
      intro:"Wyślij kopię umowy kredytowej na wojciech.obieglo@votum-ds.pl i pozostaw numer telefonu. Nie każdy kredyt podlega sankcji kredytu darmowego. Możesz dołączyć pełną umowę bez zasłaniania danych; przed wysłaniem sprawdź adres odbiorcy.",
      stages:[
        ["Nadal spłacam kredyt","Zachowaj umowę, aneksy i harmonogram. Istotne mogą być rodzaj kredytu, koszty i daty.","splata"],
        ["Kredyt został spłacony","Zachowaj umowę i potwierdzenia spłaty. Możliwości działania zależą od rodzaju umowy i obowiązujących terminów.","splacony"],
        ["Spłata nastąpiła przed terminem","Przygotuj potwierdzenie daty spłaty i rozliczenie kosztów od kredytodawcy.","wczesniejsza"],
        ["Kredytodawca odmówił uznania SKD","Zachowaj odpowiedź kredytodawcy, swoje oświadczenie i potwierdzenie jego doręczenia.","odmowa"]
      ]
    },
    {
      key:"renty",name:"Renty powypadkowe",short:"Wysokość renty i waloryzacja",phone:"500 171 531",tel:"+48500171531",
      service:"renty-powypadkowe.html",checklist:"renta-powypadkowa-dokumenty.html",alias:"renty",
      intro:"Można przeanalizować wysokość renty wypłacanej przez ubezpieczyciela i zmiany potrzeb lub możliwości zarobkowych. Nie obiecujemy podwyższenia świadczenia.",
      stages:[
        ["Chcę sprawdzić podwyższenie renty","Przygotuj informacje o obecnej wysokości renty, wcześniejszych decyzjach i zmianach kosztów lub dochodów.","podwyzszenie"],
        ["Nie otrzymuję jeszcze renty","Zapisz datę wypadku i zbierz korespondencję z ubezpieczycielem oraz informacje o utraconych dochodach i dodatkowych kosztach.","nowa"],
        ["Ubezpieczyciel odmówił","Zachowaj odmowę wraz z uzasadnieniem i zanotuj datę otrzymania pisma.","odmowa"],
        ["Mam propozycję ugody lub kapitalizacji","Przygotuj propozycję i ostatnią decyzję o wysokości renty. Przed podpisaniem warto omówić wpływ ugody na przyszłe wypłaty.","ugoda"]
      ]
    },
    {
      key:"franki",name:"Pomoc frankowiczom — CHF",short:"Kredyty frankowe, ugody z bankiem",phone:"796 441 345",tel:"+48796441345",
      service:"kredyty-frankowe.html",checklist:"frankowicze-lista-kontrolna.html",alias:"franki",
      intro:"Wstępna analiza aktywnych i spłaconych kredytów indeksowanych lub denominowanych do CHF. Możliwości działania zależą od treści umowy i indywidualnych okoliczności.",
      stages:[
        ["Nadal spłacam kredyt CHF","Zachowaj umowę, aneksy i harmonogram. Warto zebrać historię spłat i korespondencję z bankiem.","aktywny"],
        ["Kredyt CHF został spłacony","Przygotuj dokumenty spłaty i umowę. Samo zakończenie kredytu nie przesądza o możliwości dochodzenia roszczeń.","splacony"],
        ["Bank proponuje ugodę","Przed podpisaniem poznaj skutki rozliczenia, saldo i ewentualne zrzeczenie się innych roszczeń.","ugoda"],
        ["Moja sprawa jest już prowadzona","Przygotuj najnowsze pisma i zanotuj, kto prowadzi sprawę oraz jakie terminy wskazano w korespondencji.","postepowanie"]
      ]
    },
    {
      key:"przesyl",name:"Służebność przesyłu",short:"Urządzenia na działce",phone:"796 441 345",tel:"+48796441345",
      service:"sluzebnosc-przesylu.html",checklist:"sluzebnosc-przesylu-dzialka.html",alias:"przesyl",
      intro:"Pomoc zaczyna się od sprawdzenia, z jakiej podstawy przedsiębiorca korzysta z nieruchomości. Obecność urządzeń nie oznacza automatycznie należnego wynagrodzenia.",
      stages:[
        ["Na działce stoi słup lub przebiega linia","Zachowaj numer działki i zdjęcia urządzeń. Sprawdź, czy istnieją umowy albo wpisy w księdze wieczystej.","urzadzenia"],
        ["Chcę sprawdzić dokumenty lub umowę","Przygotuj informacje o rodzaju urządzeń i dostępnych dokumentach. Można przeanalizować ich znaczenie.","dokumenty"],
        ["Operator przedstawił propozycję umowy","Zachowaj projekt umowy, mapę przebiegu instalacji oraz proponowane warunki korzystania z działki.","propozycja"],
        ["Operator odmówił lub kwestionuje roszczenia","Zbierz swoje zgłoszenie, odpowiedź operatora oraz potwierdzenia doręczenia pism.","odmowa"]
      ]
    }
  ];
  const stageResources={
    "szkody:sciany":["Zobacz, jak sfotografować pęknięcie","poradniki/checklista-szkody-gorniczej.html#mining-video-title"],
    "szkody:kostka":["Otwórz dziennik obserwacji uszkodzeń","poradniki/checklista-szkody-gorniczej.html#dziennik-szkody"],
    "szkody:ugoda":["Co sprawdzić w ugodzie z kopalnią","wiedza/ugoda-z-kopalnia-co-sprawdzic.html#lista-kontrolna-title"],
    "szkody:odmowa":["Co sprawdzić po odmowie kopalni","wiedza/ugoda-z-kopalnia-co-sprawdzic.html#odmowa-kopalni-title"],
    "swiadczenie:wniosek":["Jak przygotować notatki dla WZON","wiedza/swiadczenie-wspierajace-dokumenty.html#przygotowanie-przed-ocena-title"],
    "swiadczenie:decyzja":["Co zrobić po decyzji WZON","wiedza/swiadczenie-wspierajace-2026-wzon-zus.html#decyzja-wzon-title"],
    "swiadczenie:odwolanie":["Zobacz ścieżki po decyzji WZON","wiedza/swiadczenie-wspierajace-2026-wzon-zus.html#sciezka-po-decyzji-title"],
    "swiadczenie:oczekiwanie":["Co przygotować przed oceną WZON","wiedza/swiadczenie-wspierajace-dokumenty.html#przygotowanie-przed-ocena-title"],
    "swiadczenie:zus":["Co sprawdzić przed kontaktem z ZUS","poradniki/swiadczenie-wspierajace-pierwsze-kroki.html#support-checklist"],
    "szkody:zgloszona":["Dokumenty do rozmów z kopalnią","wiedza/ugoda-z-kopalnia-co-sprawdzic.html#dokumenty-ugoda"],
    "skd:splata":["Lista dokumentów do analizy SKD","wiedza/kredyt-pln-dokumenty-skd.html#tresc-lista-dokumentow-na-poczatek"],
    "skd:splacony":["Co sprawdzić po spłacie kredytu","poradniki/skd-kredyt-pln-lista-kontrolna.html#skd-guide-stage"],
    "skd:wczesniejsza":["Jak odróżnić wcześniejszą spłatę od SKD","wiedza/kredyt-pln-dokumenty-skd.html#splata-skd-title"],
    "skd:odmowa":["Co zachować po odmowie","poradniki/skd-kredyt-pln-lista-kontrolna.html#skd-guide-stage"],
    "renty:nowa":["Jakie dokumenty zebrać po wypadku","wiedza/renta-powypadkowa-dokumenty.html#renta-dokumenty-wypadek"],
    "renty:podwyzszenie":["Co sprawdzić przy podwyższeniu renty","wiedza/renta-powypadkowa-dokumenty.html#renta-podwyzszenie"],
    "renty:odmowa":["Dokumenty po odmowie ubezpieczyciela","wiedza/renta-powypadkowa-dokumenty.html#renta-odmowa-ugoda"],
    "renty:ugoda":["Co zachować przed rozmową o ugodzie","wiedza/renta-powypadkowa-dokumenty.html#renta-odmowa-ugoda"],
    "franki:ugoda":["Co sprawdzić przed ugodą z bankiem","poradniki/frankowicze-lista-kontrolna.html#guide-ugoda"],
    "franki:default":["Lista dokumentów kredytu CHF","poradniki/frankowicze-lista-kontrolna.html#checklist-title"],
    "przesyl:dokumenty":["Jak sprawdzić dokumenty działki","wiedza/sluzebnosc-przesylu-slup-na-dzialce.html#dokumenty-dzialki"],
    "przesyl:default":["Jak przygotować się do rozmowy o działce","poradniki/sluzebnosc-przesylu-dzialka.html#guide-list"]
  };
  const root=document.createElement("aside");
  root.className="chat-assistant";
  root.setAttribute("aria-label","Automatyczny przewodnik po usługach Twoja Sprawa");
  const toggle=document.createElement("button");
  toggle.type="button";toggle.className="chat-toggle";
  toggle.textContent="Zapytaj o pomoc";
  toggle.setAttribute("aria-expanded","false");
  toggle.setAttribute("aria-controls","ts-help-panel");
  const panel=document.createElement("div");
  panel.id="ts-help-panel";panel.className="chat-panel";
  panel.setAttribute("role","region");
  panel.setAttribute("aria-label","Przewodnik po usługach");
  panel.hidden=true;
  const header=document.createElement("div");header.className="chat-header";
  const title=document.createElement("strong");title.textContent="Wybierz właściwą pomoc";
  const close=document.createElement("button");close.className="chat-close";close.type="button";
  close.textContent="×";close.setAttribute("aria-label","Zamknij przewodnik");
  header.append(title,close);
  const content=document.createElement("div");content.className="chat-content";
  const intro=document.createElement("p");intro.className="chat-intro";
  intro.setAttribute("role","status");
  intro.textContent="Automatyczny przewodnik, nie czat na żywo. Wybierz temat i etap sprawy. Bez podawania danych osobowych.";
  const label=document.createElement("strong");label.className="chat-choose-label";label.textContent="1. Czego dotyczy Twoja sprawa?";
  const buttons=document.createElement("div");buttons.className="chat-choices";buttons.id="ts-help-topics";buttons.setAttribute("role","group");buttons.setAttribute("aria-label","Kategorie spraw");
  const reply=document.createElement("div");reply.className="chat-reply";reply.setAttribute("aria-live","polite");
  content.append(intro,label,buttons,reply);
  const actions=document.createElement("div");actions.className="chat-actions";
  const phone=document.createElement("a");phone.href="tel:+48796441345";phone.textContent="☎ Wojciech · 796 441 345";
  const contact=document.createElement("a");contact.href=releasePath(new URL(base+"kontakt.html",window.location.origin).pathname)+"#formularz";contact.textContent="✉ Zostaw kontakt";
  const emailAction=document.createElement("a");
  emailAction.className="chat-email-action";
  emailAction.href="mailto:wojciech.obieglo@votum-ds.pl?subject="+encodeURIComponent("Zapytanie — Twoja Sprawa");
  emailAction.textContent="✉ Napisz do Wojciecha";
  actions.append(phone,contact,emailAction);
  panel.append(header,content,actions);
  root.append(toggle,panel);
  document.body.append(root);
  const directEntry=document.getElementById("zapytaj");
  let returnTo=toggle;
  const setOpen=(open,focus=true)=>{
    const hadFocusInside=panel.contains(document.activeElement);
    const opening=open&&panel.hidden;
    panel.hidden=!open;root.classList.toggle("is-open",open);
    toggle.setAttribute("aria-expanded",String(open));
    directEntry?.setAttribute("aria-expanded",String(open));
    // Keep homepage call shortcuts from covering the open guide on older
    // mobile browsers without CSS :has(). No analytics or user data sent.
    if(typeof window.CustomEvent==="function"&&typeof document.dispatchEvent==="function"){
      document.dispatchEvent(new window.CustomEvent("twoja-sprawa:chat-visibility",{detail:{open}}));
    }
    if(opening){
      // Re-read the live service on each open, never a previous conversation.
      const topic=pageTopic();
      if(topic)choose(topic);
      panel.scrollTop=0;
      loadQuestionMode();
    }else if(!open)clearQuestionMode();
    if(focus){if(open)close.focus();else returnTo.focus();}
    else if(!open&&hadFocusInside)returnTo.focus({preventScroll:true});
    if(!open){
      if(directEntry&&window.location.hash==="#zapytaj"){
        try{
          const address=new URL(window.location.href);
          address.hash="";
          window.history.replaceState(window.history.state,"",address.href);
        }catch{}
      }
      returnTo=toggle;
    }
  };
  toggle.addEventListener("click",()=>setOpen(panel.hidden));
  close.addEventListener("click",()=>setOpen(false));
  root.addEventListener("keydown",event=>{
    if(event.key!=="Escape"||panel.hidden||event.defaultPrevented||event.isComposing)return;
    event.preventDefault();
    event.stopPropagation();
    setOpen(false);
  });
  document.addEventListener("pointerdown",event=>{
    if(!panel.hidden&&!root.contains(event.target)&&!directEntry?.contains(event.target))setOpen(false,false);
  });
  const mk=(tag,className,text)=>{
    const el=document.createElement(tag);if(className)el.className=className;
    if(text)el.textContent=text;return el;
  };
  const advisorName=topic=>["swiadczenie","renty"].includes(topic.key)?"Paulina":"Wojciech";
  const callLabel=topic=>advisorName(topic)==="Paulina"?"Zadzwoń do Pauliny":"Zadzwoń do Wojciecha";
  const destination=(topic,stageCode="",damageCode="")=>{
    const target=topic.form ? base+topic.form+"#formularz" : base+"kontakt.html"+params+"&usluga="+encodeURIComponent(topic.alias||topic.key)+"#formularz";
    const address=new URL(target,window.location.origin);
    if(stageCode&&topic.stages.some(stage=>stage[2]===stageCode))address.searchParams.set("etap",stageCode);
    if(topic.key==="szkody"&&["sciany","kostka"].includes(damageCode))address.searchParams.set("uszkodzenie",damageCode);
    return releasePath(address.pathname)+address.search+address.hash;
  };
  const choose=(topic,interactive=false,initialStage=-1)=>{
    agentTopic=topic.key;
    syncQuestionTopic();
    clearAgentAction();
    reply.hidden=false;
    for(const b of buttons.querySelectorAll("button"))b.setAttribute("aria-pressed",String(b.dataset.topic===topic.key));
    reply.replaceChildren();
    const heading=mk("h3","chat-reply-title",topic.name);heading.setAttribute("tabindex","-1");
    const changeTopic=mk("button","chat-change-topic","Zmień temat");changeTopic.type="button";changeTopic.setAttribute("aria-controls","ts-help-topics");changeTopic.setAttribute("aria-expanded","false");label.hidden=true;buttons.hidden=true;
    changeTopic.addEventListener("click",()=>{
      label.hidden=false;buttons.hidden=false;changeTopic.setAttribute("aria-expanded","true");
      const selected=[...buttons.querySelectorAll("button")].find(b=>b.dataset.topic===topic.key);
      selected?.focus({preventScroll:true});
      selected?.scrollIntoView({block:"center",behavior:"auto"});
    });
    const advisor=mk("p","chat-advisor-note","Kontakt w tej sprawie — "+advisorName(topic));
    const summary=mk("p","chat-topic-intro",topic.intro);
    const prompt=mk("strong","chat-followup-title","2. Na jakim etapie jesteś?");
    const stages=mk("div","chat-stage-choices");
    const answer=mk("p","chat-stage-answer","Wybierz sytuację, aby zobaczyć ogólną wskazówkę.");
    answer.setAttribute("role","status");
    const reference=mk("div","chat-stage-guide-links");
    reference.setAttribute("role","group");
    reference.setAttribute("aria-label","Poradnik dla wybranego etapu");
    reference.hidden=true;
    const material=mk("a","chat-stage-guide");
    material.hidden=true;
    const alongside=mk("a","chat-stage-guide-new-tab","Otwórz w nowej karcie");
    alongside.target="_blank";
    alongside.rel="noopener noreferrer";
    alongside.setAttribute("aria-label","Otwórz poradnik w nowej karcie, pozostawiając czat tutaj");
    reference.append(material,alongside);
    // Broad questions about an agreement, for instance, say nothing about
    // whether it is still being repaid. Only a button selects those stages.
    const canPrefillFromQuestion=topic.key==="szkody"||topic.key==="swiadczenie";
    const stageActions=[];
    for(const [question,text,stageCode,damageCode] of topic.stages){
      const btn=mk("button","chat-stage-choice",question);btn.type="button";
      btn.setAttribute("aria-pressed","false");
      const applyStage=(move)=>{
        const selected=move||canPrefillFromQuestion;
        for(const item of stages.querySelectorAll("button"))item.setAttribute("aria-pressed",String(selected&&item===btn));
        answer.textContent=text;
        const guide=stageResources[topic.key+":"+(damageCode||stageCode)]||stageResources[topic.key+":default"];
        if(guide){
          const address=new URL(base+guide[1],window.location.origin);
          const href=releasePath(address.pathname)+address.hash;
          material.href=href;
          material.textContent=guide[0];
          alongside.href=href;
        }else{
          material.removeAttribute?.("href");
          material.textContent="";
          alongside.removeAttribute?.("href");
        }
        material.hidden=!guide;
        reference.hidden=!guide;
        if(!selected)return;
        form.href=destination(topic,stageCode,damageCode);
        form.textContent="Przejdź do formularza z wybranym etapem ↗";
        contact.href=form.getAttribute("href");
        contact.textContent="✉ Zostaw kontakt — etap wybrany";
        if(move)answer.scrollIntoView({block:"nearest",behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});
      };
      stageActions.push(applyStage);
      btn.addEventListener("click",()=>applyStage(true));
      stages.append(btn);
    }
    const links=mk("div","chat-reply-links");
    const form=mk("a","chat-reply-contact","Zostaw kontakt ↗");form.href=destination(topic);
    const details=mk("a","chat-reply-detail","Przeczytaj o usłudze");details.href=releasePath(new URL(base+"uslugi/"+topic.service,window.location.origin).pathname);
    const checklist=mk("a","chat-reply-checklist","Lista kroków przed rozmową");checklist.href=releasePath(new URL(base+"poradniki/"+topic.checklist,window.location.origin).pathname);
    if(topic.key==="skd"){
      const mail=mk("a","chat-reply-email","Wyślij umowę do analizy SKD e-mailem ↗");
      mail.href="mailto:wojciech.obieglo@votum-ds.pl?subject="+encodeURIComponent("Umowa kredytowa do analizy SKD")+"&body="+encodeURIComponent("Dzień dobry,\nProszę o wstępną analizę załączonej umowy kredytowej pod kątem SKD.\nMój numer telefonu: [wpisz numer]\nPełną umowę dołączę do wiadomości jako załącznik.");
      links.append(mail);
    }
    const brochureSlug={szkody:"szkody-gornicze",swiadczenie:"swiadczenie-wspierajace",skd:"skd",renty:"renty-powypadkowe",franki:"kredyty-frankowe",przesyl:"sluzebnosc-przesylu"}[topic.key];
    const brochure=mk("a","chat-reply-brochure","Broszura A4 do wydruku");brochure.href=releasePath(new URL(base+"plan-dzialania.html",window.location.origin).pathname)+"?broszura="+encodeURIComponent(brochureSlug)+"#broszura";
    links.append(form,details,checklist,brochure);
    const caution=mk("small","chat-caution","Wybrany etap możesz zmienić w formularzu. Otwarcie formularza nie wysyła zgłoszenia. Wskazówki nie gwarantują wyniku.");
    if(topic.stages[initialStage]){
      const firstStep=mk("div","chat-first-step");
      firstStep.append(mk("strong","","Pierwszy krok"),answer,reference);
      reply.append(heading,firstStep,changeTopic,advisor,summary,prompt,stages,links,caution);
    }else{
      reply.append(heading,changeTopic,advisor,summary,prompt,stages,answer,reference,links,caution);
    }
    addShortcuts();
    phone.href="tel:"+topic.tel;phone.textContent="☎ Zadzwoń: "+topic.phone;
    contact.href=destination(topic);contact.textContent="✉ Zostaw kontakt";
    // Bezpośredni e-mail do właściwej osoby — również gdy formularz Web3Forms nie działa.
    const advisorEmail=advisorName(topic)==="Paulina"
      ?"paulina.chandrala@votum-ds.pl":"wojciech.obieglo@votum-ds.pl";
    const emailSubject=topic.key==="skd"?"Umowa kredytowa do analizy SKD":"Zapytanie Twoja Sprawa: "+topic.name;
    const skdEmailBody=topic.key==="skd"
      ?"Dzień dobry,\nProszę o wstępną analizę dołączonej pełnej umowy kredytu w PLN pod kątem SKD.\nMój numer telefonu: [wpisz numer]\nUmowę dołączę jako załącznik.":"";
    emailAction.href="mailto:"+advisorEmail+"?subject="+encodeURIComponent(emailSubject)
      +(skdEmailBody?"&body="+encodeURIComponent(skdEmailBody):"");
    emailAction.textContent=topic.key==="skd"?"✉ Wyślij umowę e-mailem":"✉ Napisz e-mail";
    if(interactive){heading.focus({preventScroll:true});heading.scrollIntoView({block:"start",behavior:"auto"});}
    stageActions[initialStage]?.(false);
    emailAction.setAttribute("aria-label",topic.key==="skd"?"Wyślij umowę e-mailem do Wojciecha — dołącz pełną umowę SKD":("Napisz e-mail do "+(advisorName(topic)==="Paulina"?"Pauliny":"Wojciecha")+" w sprawie usługi „"+topic.name+"”"));
  };
  for(const topic of topics){
    const rank=topics.indexOf(topic);
    const btn=mk("button",rank<3?"chat-choice-featured"+(rank===2?" chat-choice-skd":""):"",topic.name);
    btn.type="button";btn.dataset.topic=topic.key;
    btn.setAttribute("aria-pressed","false");
    btn.title=topic.short;
    btn.append(mk("small","chat-choice-caption",topic.short));
    btn.addEventListener("click",()=>{
      const action=pendingAction;
      pendingAction="";
      if(questionState){
        questionState.input.value="";
        questionState.status.textContent="";
        questionState.examples.open=false;
      }
      choose(topic,!action);
      if(action)showAgentAction(action,topic);
    });
    buttons.append(btn);
  }
  const defaultActions=[phone,contact,emailAction].map(link=>[link,link.getAttribute("href"),link.textContent]);
  let questionState,questionLoading=false,agentTopic="",pendingAction="";
  // The questions module can finish loading after a stage was clicked.
  // Enhance the existing answer in place so the user's choice survives.
  const addShortcuts=()=>{
    if(!questionState||!agentTopic||reply.querySelector(".chat-agent-shortcuts"))return;
    const topic=byKey(agentTopic);
    const change=reply.querySelector(".chat-change-topic");
    const shortcuts=mk("div","chat-agent-shortcuts");
    shortcuts.setAttribute("role","group");
    shortcuts.setAttribute("aria-label","Skróty do następnego kroku");
    for(const [action,labelText] of [
      ["guide","Lista dokumentów"],["form","Formularz"],["phone","Telefon"],["brochure","Broszura A4"]
    ]){
      const button=mk("button","",labelText);
      button.type="button";
      button.addEventListener("click",()=>showAgentAction(action,topic,button));
      shortcuts.append(button);
    }
    const another=mk("button","chat-question-submit chat-next-question","Zadaj kolejne pytanie");
    another.type="button";
    another.addEventListener("click",putQuestionInFocus);
    change.before(shortcuts);
    change.after(another);
  };
  const putQuestionInFocus=()=>{
    questionState.input.focus({preventScroll:true});
    questionState.input.scrollIntoView({block:"center",behavior:"auto"});
  };
  const clearAgentAction=()=>{
    if(!questionState)return;
    questionState.action.replaceChildren();
    questionState.action.hidden=true;
  };
  const syncQuestionTopic=()=>{
    if(!questionState)return;
    const topic=topics.find(item=>item.key===agentTopic);
    questionState.context.hidden=!topic;
    questionState.contextLabel.textContent=topic?topic.name:"";
    const call=questionState.contextCall;
    if(topic){
      call.href="tel:"+topic.tel;
      call.textContent=advisorName(topic)+" · "+topic.phone;
      call.setAttribute("aria-label",call.textContent+" — "+callLabel(topic));
    }else{
      call.removeAttribute("href");
      call.removeAttribute("aria-label");
      call.textContent="";
    }
    questionState.input.setAttribute("aria-describedby",topic?"ts-chat-context ts-chat-privacy":"ts-chat-privacy");
  };
  const resetChoice=()=>{
    agentTopic="";
    syncQuestionTopic();
    reply.hidden=true;
    reply.replaceChildren();
    for(const [link,href,text] of defaultActions){
      link.href=href;link.textContent=text;link.removeAttribute("aria-label");
    }
    for(const button of buttons.querySelectorAll("button"))button.setAttribute("aria-pressed","false");
    label.hidden=false;
    buttons.hidden=false;
  };
  const clearQuestionMode=()=>{
    pendingAction="";
    if(agentTopic)resetChoice();
    if(!questionState)return;
    questionState.input.value="";
    questionState.status.textContent="";
    questionState.examples.open=false;
    clearAgentAction();
  };
  const showAgentAction=(action,topic,trigger=null)=>{
    const choice={
      guide:["Lista kroków i dokumentów",".chat-reply-checklist"],
      form:["Formularz dla wybranego tematu",".chat-reply-contact"],
      phone:[callLabel(topic),"phone"],
      brochure:["Broszura do wydruku",".chat-reply-brochure"]
    }[action];
    if(!choice)return false;
    const source=choice[1]==="phone"?phone:reply.querySelector(choice[1]);
    const href=source?.getAttribute("href");
    if(!href)return false;
    const result=questionState.action;
    const title=mk("h3","chat-reply-title",choice[0]);
    title.setAttribute("tabindex","-1");
    const detail=mk("p","chat-agent-action-detail",topic.name+(action==="form"?". Otwarcie nie wysyła zgłoszenia.":"."));
    const link=mk("a","chat-agent-link",source.textContent);
    link.href=href;
    const again=mk("button","chat-question-submit chat-next-question","Zadaj kolejne pytanie");
    again.type="button";
    again.addEventListener("click",putQuestionInFocus);
    const back=mk("button","chat-agent-back","Wróć do odpowiedzi");
    back.type="button";
    back.addEventListener("click",()=>{
      clearAgentAction();
      reply.hidden=false;
      const target=trigger&&reply.contains(trigger)?trigger:reply.querySelector(".chat-reply-title");
      target?.focus({preventScroll:true});
      target?.scrollIntoView({block:"start",behavior:"auto"});
    });
    result.replaceChildren(title,detail,link,back,again);
    reply.hidden=true;
    result.hidden=false;
    title.focus({preventScroll:true});
    title.scrollIntoView({block:"start",behavior:"auto"});
    return true;
  };
  const loadQuestionMode=()=>{
    if(questionState||questionLoading||!script?.src)return;
    questionLoading=true;
    intro.textContent="Ładuję pole pytania. Nie musisz czekać: możesz wybrać temat z listy.";
    const scriptUrl=new URL(script.src);
    const sheet=mk("link");
    sheet.rel="stylesheet";
    sheet.href=new URL("chat-conversation.css",scriptUrl).href;
    const readyStyles=new Promise((resolve,reject)=>{
      sheet.addEventListener("load",resolve,{once:true});
      sheet.addEventListener("error",reject,{once:true});
    });
    document.head.append(sheet);
    Promise.all([import(new URL("chat-intent.mjs",scriptUrl).href),readyStyles]).then(([{interpretQuestion}])=>{
      const box=mk("form","chat-question-form");
      const questionLabel=mk("label","chat-question-label","Zadaj pytanie");
      questionLabel.htmlFor="ts-chat-question";
      const field=mk("input","chat-question-input");
      field.id="ts-chat-question";
      field.type="text";
      field.maxLength=240;
      field.required=true;
      field.autocomplete="off";
      field.placeholder="Np. pęka ściana przy oknie";
      field.enterKeyHint="send";
      field.setAttribute("aria-describedby","ts-chat-privacy");
      const submit=mk("button","chat-question-submit","Zapytaj");
      submit.type="submit";
      const hint=mk("small","chat-question-hint","Pomocnik AI dobiera odpowiedź z poradnika. Nie wysyła pytania na serwer. Nie wpisuj danych osobowych ani medycznych. To nie jest porada w indywidualnej sprawie.");
      hint.id="ts-chat-privacy";
      const status=mk("p","chat-question-status");
      status.setAttribute("role","status");
      const row=mk("div","chat-question-row");
      row.append(field,submit);
      const examples=mk("details","chat-question-examples");
      const exampleButtons=mk("div","chat-question-example-buttons");
      examples.append(mk("summary","","Przykładowe pytania"),exampleButtons);
      const context=mk("div","chat-question-context");
      context.hidden=true;
      const contextLabel=mk("span","");
      contextLabel.id="ts-chat-context";
      const contextCall=mk("a","chat-context-call");
      const reset=mk("button","","Zmień");
      reset.setAttribute("aria-label","Zmień temat i zacznij od nowa");
      reset.type="button";
      reset.addEventListener("click",()=>{
        clearQuestionMode();
        status.textContent="Poprzedni temat został wyczyszczony. Możesz zadać nowe pytanie.";
        putQuestionInFocus();
      });
      context.append(contextLabel,contextCall,reset);
      box.append(context,questionLabel,row,hint,examples,status);
      const action=mk("section","chat-agent-action");
      action.hidden=true;
      action.setAttribute("aria-label","Następny krok");
      const ask=question=>{
        const phrase=question.trim();
        if(!phrase){
          field.value="";
          status.textContent="Wpisz pytanie albo wybierz przykładowe.";
          field.focus({preventScroll:true});
          return;
        }
        const match=interpretQuestion(phrase,agentTopic);
        const topic=match.topic?topics.find(item=>item.key===match.topic):null;
        pendingAction="";
        clearAgentAction();
        if(match.kind==="action"&&topic&&showAgentAction(match.action,topic)){
          field.value="";
          examples.open=false;
          status.textContent="";
          return;
        }
        if(match.kind!=="known"||!topic){
          if(match.kind==="needs-topic"&&match.action){
            resetChoice();
            pendingAction=match.action;
            field.value="";
            examples.open=false;
            status.textContent="Wybierz temat, aby zobaczyć "+({guide:"listę dokumentów",phone:"właściwy numer telefonu",form:"formularz",brochure:"broszurę do wydruku"})[match.action]+".";
            label.tabIndex=-1;
            label.focus({preventScroll:true});
            status.scrollIntoView({block:"start",behavior:"auto"});
            return;
          }
          status.textContent=match.kind==="private"
            ?"Usuń dane osobowe i wpisz tylko ogólne pytanie."
            :match.kind==="needs-topic"
             ?"Najpierw wybierz temat albo opisz ogólnie, czego dotyczy sprawa."
             :"Nie udało się rozpoznać jednego tematu. Wpisz krótsze pytanie albo wybierz usługę z listy.";
          if(match.kind==="private")field.value="";
          if(match.kind==="unknown"&&agentTopic){
            // Do not guess a new topic, but keep the last confirmed choice for a clear follow-up.
            status.textContent+=" Poprzedni temat pozostaje wybrany.";
            reply.hidden=true;
            label.hidden=false;
            buttons.hidden=false;
          }else{
            resetChoice();
          }
          field.focus({preventScroll:true});
          return;
        }
        field.value="";
        examples.open=false;
        status.textContent="Dopasowano temat: "+topic.name+". Możesz dopytać o dokumenty, formularz lub telefon.";
        choose(topic,true,match.stage);
      };
      for(const question of [
        "Pęka ściana przy oknie","Mam decyzję WZON","Jakie dokumenty do SKD?",
        "Chcę podwyższyć rentę powypadkową","Spłaciłem kredyt CHF","Na działce stoi słup"
      ]){
        const button=mk("button","",question);
        button.type="button";
        button.addEventListener("click",()=>ask(question));
        exampleButtons.append(button);
      }
      box.addEventListener("submit",event=>{event.preventDefault();ask(field.value);});
      intro.textContent="Automatyczny pomocnik. Zadaj pytanie albo wybierz temat.";
      intro.after(box,action);
      questionState={input:field,status,examples,action,context,contextLabel,contextCall};
      syncQuestionTopic();
      addShortcuts();
    }).catch(()=>{
      intro.textContent="Pole pytania jest niedostępne. Nadal możesz wybrać temat z listy albo skorzystać z kontaktu.";
      sheet.remove();
    }).finally(()=>{questionLoading=false;});
  };
  const url=window.location.pathname;
  const chosenInForm=(new URLSearchParams(window.location.search).get("usluga")||"").toLowerCase();
  const chosenTopic=topics.find(t=>(t.alias||t.key)===chosenInForm);
  const byKey=key=>topics.find(topic=>topic.key===key);
  const routeTopic=[
    ["swiadczenie-wspierajace","swiadczenie"],
    ["szkody-gornicze","szkody"],
    ["ugoda-z-kopalnia","szkody"],
    ["kampanie/skd","skd"],
    ["kredyty-pln","skd"],
    ["renty-powypadkowe","renty"],
    ["kredyty-frankowe","franki"],
    ["sluzebnosc-przesylu","przesyl"]
  ].find(([route])=>url.includes(route));
  const pageTopic=()=>{
    const current=document.querySelector?.(".contact-form select[data-contact-topic]");
    if(current)return byKey(current.getAttribute("data-contact-topic"));
    const plan=document.querySelector?.("[data-plan-root]");
    if(plan)return byKey(plan.querySelector('[data-plan-service][aria-pressed="true"]')?.dataset.planService);
    return routeTopic?byKey(routeTopic[1]):chosenTopic;
  };
  // On narrow screens, the form should remain unobstructed while the assistant is closed.
  const contactArea=document.getElementById("formularz")||document.getElementById("kontakt");
  const videoArea=document.getElementById("filmy");
  // The homepage hero already contains two prominent service paths and a mobile
  // contact bar. Hide the idle chat bubble there to avoid blocking the cards.
  if(directEntry){
    directEntry.href="#zapytaj";
    directEntry.setAttribute("aria-controls",panel.id);
    directEntry.setAttribute("aria-expanded",String(!panel.hidden));
    const openFromLink=()=>{returnTo=directEntry;setOpen(true);};
    directEntry.addEventListener("click",event=>{
      if(event.metaKey||event.ctrlKey||event.altKey||event.shiftKey||event.button!==0)return;
      event.preventDefault();
      openFromLink();
    });
    const checkHash=()=>{if(window.location.hash==="#zapytaj")openFromLink();};
    window.addEventListener("hashchange",checkHash);
    if(window.location.hash==="#zapytaj"&&document.readyState!=="complete"){
      // Initial native fragment focus runs after deferred scripts; open after it.
      window.addEventListener("load",()=>window.requestAnimationFrame(checkHash),{once:true});
    }else{
      checkHash();
    }
  }
  const homeHero=document.querySelector?.("body.premium-v2 .hero-glamour");
  if(homeHero)root.classList.toggle("is-hero-area",true);
  for(const [target,className] of [[contactArea,"is-contact-area"],[videoArea,"is-video-area"],[homeHero,"is-hero-area"]]){
    if(!target||!("IntersectionObserver" in window))continue;
    const observer=new IntersectionObserver(entries=>{
      root.classList.toggle(className,Boolean(entries[0]?.isIntersecting));
    },{threshold:0,rootMargin:"0px 0px -50px 0px"});
    observer.observe(target);
  }
})();
