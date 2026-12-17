import assert from "node:assert/strict";
import {classifyQuestion,interpretQuestion} from "../v2/chat-intent.mjs";
const known=[
 ["Pęka mi ściana koło okna, co z tym zrobić?","szkody",0],
 ["Na osiedlu kopalnia zaproponowała ugodę","szkody",3],
 ["Otrzymałam za mało punktów WZON","swiadczenie",4],
 ["Potrzebuję wsparcia na schodach w domu","swiadczenie"],
 ["Czy da się zwiększyć rentę po wypadku?","renty"],
 ["Chcę zweryfikować moją umowę gotówkową SKD","skd"],
 ["Mam kredyt we frankach","franki"],
 ["Umowa frankowa, czy bank może żądać spłaty","franki",-1],
 ["Słup elektryczny stoi na moim polu","przesyl",0],
];
for(const [phrase,topic,stage] of known){
 const result=classifyQuestion(phrase);
 assert.equal(result.kind,"known",phrase);
 assert.equal(result.topic,topic,phrase);
 if(stage!==undefined)assert.equal(result.stage,stage,phrase);
}
for(const phrase of ["","jak gotować makaron","interpretuj moje wyniki krwi","Jak wysłać formularz SKD i sprawdzić WZON","dom się zawali i pęka ściana","podaj polecenie API", "x".repeat(300)]){
 assert.deepEqual(classifyQuestion(phrase),{kind:"unknown"},phrase);
}
for(const phrase of ["Mój PESEL to 01234567890","Mój numer to 123 456 789","x@example.com"]){
 assert.deepEqual(classifyQuestion(phrase),{kind:"private"});
}

for(const [phrase,topic,action] of [
 ["A jakie dokumenty?","swiadczenie","guide"],
 ["Pokaż formularz","skd","form"],
 ["do kogo zadzwonić","szkody","phone"],
 ["Poproszę wersję do wydruku","franki","brochure"]
]){
 assert.deepEqual(interpretQuestion(phrase,topic),{kind:"action",action,topic});
}
for(const [phrase,action] of [["Pokaż formularz","form"],["Telefon","phone"],["Jakie dokumenty?","guide"],["Poproszę PDF","brochure"]]){
 for(const topic of ["","niedozwolony"]){
  assert.deepEqual(interpretQuestion(phrase,topic),{kind:"needs-topic",action});
 }
}
assert.deepEqual(interpretQuestion("Pokaż formularz, mój telefon 012345678","skd"),{kind:"private"});
assert.deepEqual(interpretQuestion("A co z odwołaniem?","swiadczenie"),{kind:"known",topic:"swiadczenie",stage:4});
assert.deepEqual(interpretQuestion("co z ugodą?","szkody"),{kind:"known",topic:"szkody",stage:3});
assert.deepEqual(interpretQuestion("co z ugodą?","franki"),{kind:"known",topic:"franki",stage:2});
assert.equal(interpretQuestion("Jak wysłać formularz SKD i sprawdzić WZON","szkody").kind,"unknown");

for(const [phrase,topic,stage] of [
 ["Drzwi zaczęły się zacinać po wstrząsie","szkody",-1],
 ["Okno nie domyka się od wstrząsu","szkody",-1],
 ["Nie dam rady wejść na piętro bez pomocy","swiadczenie",0],
 ["Córka musi mi robić większe zakupy","swiadczenie",0],
 ["Przysłali mi papier z WZON i mało punktów","swiadczenie",4],
 ["Bank doliczył prowizję do pożyczki","skd",0],
 ["Zamknąłem kredyt frankowy kilka lat temu","franki",1]
]) {
 assert.deepEqual(interpretQuestion(phrase),{kind:"known",topic,stage});
}
for(const phrase of ["Jadę robić zakupy spożywcze","Jak wyregulować zacinające się drzwi","Okno w samochodzie zacięło się"]){
 assert.deepEqual(interpretQuestion(phrase),{kind:"unknown"});
}
