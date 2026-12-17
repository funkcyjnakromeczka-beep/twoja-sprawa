/* A tiny, local Polish intent classifier: weighted n-gram nearest examples.
   All training phrases are invented. Neither inputs nor predictions leave this browser. */
const examples = {
  "szkody:-1":["po wstrząsie zacinają się drzwi","drzwi nie pasują do framugi po tąpnięciu","od wstrząsu nie domyka się okno","po tąpnięciu zarysowała się podłoga"],
  "szkody:0":["pęka ściana przy oknie","pęknięcia ścian elewacji","rysa na ścianie domu","jak zrobić zdjęcie rysy","pęknięty mur w domu","szkody górnicze pęknięcia"],
  "szkody:1":["zapada się kostka brukowa","krzywe ogrodzenie po szkodzie górniczej","zniszczona kostka przez kopalnię","nierówne podwórko kostka"],
  "szkody:2":["zgłosiłem szkodę do kopalni","wysłałem zgłoszenie szkody górniczej","czekam na odpowiedź kopalni"],
  "szkody:3":["kopalnia proponuje ugodę","mam ugodę z kopalnią","projekt ugody za szkody górnicze"],
  "szkody:4":["kopalnia odmówiła wypłaty","odmowa uznania szkody górniczej","kopalnia odrzuciła zgłoszenie"],
  "swiadczenie:0":["jak zacząć świadczenie wspierające","pierwszy wniosek WZON","chodzenie o kuli","potrzebuję pomocy przy wchodzeniu po schodach","pomoc przy schodach","pomoc przy ubieraniu","pomoc przy zakupach","kwestionariusz samooceny WZON","jak opisać codzienną pomoc","potrzebuję wsparcia przy wchodzeniu na piętro","sam nie wejdę na piętro bez pomocy","bliscy pomagają mi robić większe zakupy","ktoś musi mi robić cięższe zakupy","potrzebuję pomocy z ubraniem się"],
  "swiadczenie:1":["czekam na decyzję WZON","nie dostałem jeszcze decyzji WZON","wniosek o punkty już złożony"],
  "swiadczenie:2":["mam decyzję WZON","dostałem decyzję o punktach","otrzymałem punktację WZON"],
  "swiadczenie:3":["mam sprawę w ZUS","wniosek do ZUS o świadczenie wspierające","wyrównanie świadczenia wspierającego z ZUS"],
  "swiadczenie:4":["odwołanie od decyzji WZON","dostałem za mało punktów","punktacja WZON za niska","jak ponownie rozpatrzyć decyzję WZON","WZON przyznał mi niewiele punktów","przyszło pismo z WZON i mało punktów","zbyt niska liczba punktów WZON"],
  "skd:0":["sankcja kredytu darmowego","jakie dokumenty do SKD","mam umowę kredytu gotówkowego","kredyt konsumencki w PLN","gdzie wysłać umowę kredytu SKD","czy mogę sprawdzić umowę kredytu gotówkowego","prowizja od pożyczki gotówkowej","bank doliczył prowizję do kredytu gotówkowego","kredyt gotówkowy z prowizją doliczoną do pożyczki"],
  "skd:1":["spłaciłem kredyt gotówkowy SKD","SKD po spłacie kredytu","kredyt konsumencki został spłacony"],
  "renty:-1":["renta powypadkowa","waloryzacja renty po wypadku","czy da się podnieść rentę","chcę podwyższyć rentę powypadkową","za niska renta wypłacana przez ubezpieczyciela"],
  "franki:0":["spłacam franki","umowa kredytu frankowego","mam kredyt CHF","kredyt hipoteczny we frankach","dokumenty do kredytu frankowego"],
  "franki:1":["spłaciłem kredyt CHF","spłacony kredyt we frankach","franki zostały spłacone","zamknięty kredyt frankowy","zamknąłem kredyt we frankach kilka lat temu"],
  "franki:2":["bank proponuje ugodę frankową","mam ugodę kredytu CHF","propozycja ugody banku za franki"],
  "przesyl:0":["na działce stoi słup","słup energetyczny na moim gruncie","linia przesyłowa nad działką","gazociąg na mojej działce","służebność przesyłu","linia wysokiego napięcia na działce"],
  "przesyl:1":["mam umowę służebności przesyłu","wpis w księdze wieczystej służebność przesyłu","mam dokumenty za słup na działce"]
};
const stop = new Set("a aby albo ale bo by czy co do dla gdy i ich jak jakie jaka jest jeżeli lub ma mam mi mnie moj moja moje mojej mojego na nad nie o od po pod przy sie to tym u w we z za ze że prosze chcialbym chcialabym chcem chcę mozna moge pan pani podpowiedz".split(" "));
const normalize = text => String(text).toLocaleLowerCase("pl").normalize("NFD").replace(/\p{M}/gu,"").replace(/ł/g,"l");
const words = text => normalize(text).split(/[^a-z]+/).filter(w=>w.length>=2&&!stop.has(w));
function features(list) {
  const result=new Map();
  const add=(key,weight)=>result.set(key,Math.max(weight,result.get(key)||0));
  for (const word of list) {
    add("w:"+word,2.4);
    if(word.length>=4){
      if(word.length>=5)add("p:"+word.slice(0,5),1.3);
      for(let i=0;i<word.length-2;i++)add("n:"+word.slice(i,i+3),0.38);
    }
  }
  for(let i=1;i<list.length;i++)add("b:"+list[i-1]+" "+list[i],1.2);
  return result;
}
const fitted=Object.entries(examples).flatMap(([label,phrases])=>phrases.map(phrase=>({
 label, vector:features(words(phrase))
})));
const df=new Map();
for(const {vector} of fitted)for(const feature of vector.keys())df.set(feature,1+(df.get(feature)||0));
const idf=feature=>Math.max(1,1+Math.log((fitted.length+1)/(1+(df.get(feature)||0))));
function weighted(vector){
 const values=new Map([...vector].map(([key,v])=>[key,v*(df.has(key)?idf(key):1.6)]));
 return {values,norm:Math.hypot(...values.values())};
}
const training=fitted.map(({label,vector})=>({label,...weighted(vector)}));
const reject = kind => ({kind});
const stageCues={
 "szkody:1":/kostk|ogrodzen|podwork/,
 "szkody:2":/zglosil|czekam|wyslal/,
 "szkody:3":/ugod/,
 "szkody:4":/odmow|odrzuc/,
 "swiadczenie:1":/czekam|jeszcze|juz zloz/,
 "swiadczenie:2":/dostal|decyzj|punktac|otrzym/,
 "swiadczenie:3":/\bzus\b|wyrownan/,
 "swiadczenie:4":/odwol|malo punkt|niewiele punkt|za malo|za nisk|zbyt nisk|ponown/,
 "skd:1":/splac/,
 "franki:1":/splac|zamkn/,
 "franki:2":/ugod/,
 "przesyl:1":/umow|dokument|ksiedz|ksiege|wpis/
};
const explicitTopics=[
 /\b(wzon|ppw)\b|swiadczeni\w* wspieraj/,
 /\bskd\b|sankcj\w* kredyt/,
 /\bchf\b|frankow/,
 /szkod\w* gornicz|kopalni/,
 /sluzebnos\w* przesyl/,
 /rent\w* powypadkow/
];
export function classifyQuestion(input) {
 if(typeof input!=="string"||input.length>240)return reject("unknown");
 if(/[@]|(?:\d[\s()+-]*){7,}/u.test(input)||/\b(?:pesel|dow[oó]d osobisty|numer karty)\b/i.test(input))return reject("private");
 if(/(?:pożar|zawal[aie]|zagrożenie życia|ulatnia się gaz|nie oddycha)/iu.test(input))return reject("unknown");
 const plain=normalize(input);
 if(explicitTopics.filter(pattern=>pattern.test(plain)).length>1)return reject("unknown");
 const list=words(input);
 if(!list.length||list.length>29)return reject("unknown");
 const q=weighted(features(list));
 if(!q.norm)return reject("unknown");
 const ranked=new Map();
 for(const entry of training){
  let dot=0;
  for(const [key,value] of q.values)dot+=value*(entry.values.get(key)||0);
  const score=dot/q.norm/entry.norm;
  if(score>(ranked.get(entry.label)||0))ranked.set(entry.label,score);
 }
 const top=[...ranked].sort((a,b)=>b[1]-a[1]);
 if(!top.length||top[0][1]<(list.length===1?.7:.35))return reject("unknown");
 const [best,score]=top[0];
 const [topic,stage]=best.split(":");
 if(best==="szkody:-1"&&!/wstrzas|tapnie|kopaln|gornicz/.test(plain))return reject("unknown");
 // Shopping itself is not a request about support with daily activities.
 if(topic==="swiadczenie"&&/zakup/.test(plain)&&
    !/wzon|swiadczeni|pomoc|pomag|wsparc|samodziel|z opiekun|nie (moge|dam|potrafie|jestem w stanie)|(?:corka|syn|maz|zona|blisc).{0,16}musi/.test(plain))return reject("unknown");
 const rival=top.find(([label])=>!label.startsWith(topic+":"));
 if(rival&&score-rival[1]<.078)return reject("unknown");
 const anotherStage=top.find(([label])=>label!==best&&label.startsWith(topic+":"));
 const stageIsClear=(!anotherStage||score-anotherStage[1]>=.07)&&(!stageCues[best]||stageCues[best].test(plain));
 return {kind:"known",topic,stage:stageIsClear?Number(stage):-1};
}

// Follow-ups use only a known topic in memory and a small set of local actions.
// They cannot provide an address, write to another system or submit any form.
const followUpActions=[
 ["guide",/^(?:pokaz |otworz |daj |poprosze )?(?:liste (?:dokumentow|krokow)|checkliste|poradnik|dokumenty)$|^(?:jakie|ktore) dokumenty(?: przygotowac| zebrac)?$/],
 ["form",/^(?:(?:pokaz|otworz|daj|poprosze) )?(?:formularz(?: kontaktowy)?|link do formularza)$|^(?:gdzie|jak) (?:zostawic kontakt|wypelnic formularz)$/],
 ["phone",/^(?:(?:pokaz|daj|podaj|poprosze) )?(?:kontakt|telefon|numer(?: telefonu)?)$|^(?:jak sie skontaktowac|do kogo zadzwonic|z kim porozmawiac)$/],
 ["brochure",/^(?:(?:pokaz|otworz|daj|poprosze) )?(?:broszure|broszura|wersje do wydruku|pdf)$|^(?:chce wydrukowac|jak wydrukowac)$/],
];
const followUpStages={
 swiadczenie:[[/^(?:co z )?odwolani(?:em|e)$|^(?:jak sie odwolac|za malo punktow)$/,4],[/^(?:co z )?(?:zus|wyrownaniem)$|^jak zlozyc wniosek do zus$/,3]],
 szkody:[[/^(?:co z )?(?:ugoda|propozycja ugody)$|^czy podpisac ugode$/,3],[/^(?:co jesli )?(?:odmowili|odrzucili)$|^mam odmowe$/,4]],
 franki:[[/^(?:co z )?ugoda$|^czy podpisac ugode$/,2]],
};
export function interpretQuestion(input, activeTopic=""){
 const result=classifyQuestion(input);
 if(typeof input!=="string"||input.length>240||result.kind==="private")return result;
 const phrase=normalize(input).replace(/[^a-z ]/g," ").replace(/\s+/g," ").trim().replace(/^(?:a |i |w takim razie |to )+/,"").replace(/ (?:prosze|dziekuje)$/,"");
 const active=Object.keys(examples).some(key=>key.startsWith(activeTopic+":"))?activeTopic:"";
 const matchedAction=followUpActions.find(([,pattern])=>pattern.test(phrase));
 if(matchedAction)return active?{kind:"action",action:matchedAction[0],topic:active}:{kind:"needs-topic",action:matchedAction[0]};
 if(phrase.split(" ").length<=8){
  const contextual=(followUpStages[active]||[]).find(([pattern])=>pattern.test(phrase));
  if(contextual)return {kind:"known",topic:active,stage:contextual[1]};
 }
 return result;
}
