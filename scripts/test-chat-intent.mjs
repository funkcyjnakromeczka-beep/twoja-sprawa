import assert from "node:assert/strict";
import {classifyQuestion} from "../v2/chat-intent.mjs";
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
