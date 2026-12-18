/* Filter only the public list on this page. No form, storage or network. */
(()=>{
 "use strict";
 const filter=document.querySelector("[data-local-place-filter]");
 const list=document.querySelector("[data-local-places]");
 const input=filter?.querySelector("input");
 const status=filter?.querySelector("[data-local-place-status]");
 const other=filter?.querySelector("[data-local-place-other]");
 if(!input||!status||!list)return;
 // Copied place names can include surrounding quotes or separators.
 const normal=value=>value.toLocaleLowerCase("pl-PL").normalize("NFD").replace(/\p{M}/gu,"").replaceAll("ł","l").replace(/[\p{P}\s]+/gu," ").trim();
 const values=[...list.querySelectorAll("li")].map(li=>[li,normal(li.textContent)]);
 if(!values.length)return;
 const reset=document.createElement("button");
 reset.type="button";
 reset.className="local-place-reset";
 reset.textContent="Wyczyść";
 reset.setAttribute("aria-label","Wyczyść wyszukiwanie miejscowości");
 reset.setAttribute("aria-controls",list.id);
 const controls=document.createElement("div");
 controls.className="local-place-controls";
 input.before(controls);
 controls.append(input,reset);
 const refresh=()=>{
  reset.hidden=input.value==="";
  const placeQuery=normal(input.value).replace(/^(?:(?:wies|solectwo|miejscowosc)(?: +|$))+/u,"");
  const terms=placeQuery.split(" ").filter(Boolean);
  let count=0;
  for(const [li,name] of values){
   const match=terms.every(term=>name.includes(term));
   li.hidden=!match;
   if(match)count++;
  }
  if(other)other.hidden=count!==0;
  status.textContent=count===0?"Nie znaleziono takiej nazwy w wykazie.":"Wyniki: "+count+" z "+values.length;
 };
 const clearPlace=()=>{
  input.value="";
  input.focus({preventScroll:true});
  refresh();
 };
 reset.addEventListener("click",clearPlace);
 input.addEventListener("keydown",event=>{
  if(event.defaultPrevented||event.isComposing||event.keyCode===229||
     event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
  if(event.key==="Escape"&&input.value){
   event.preventDefault();
   clearPlace();
  }else if(event.key==="Enter"&&input.value.trim()&&other&&!other.hidden){
   event.preventDefault();
   other.focus({preventScroll:true});
   other.scrollIntoView({block:"center",behavior:"instant"});
  }
 });
 input.addEventListener("input",refresh);
 window.addEventListener("pageshow",refresh);
 const reveal=()=>{
  if(["#miejscowosci","#wykaz-miejscowosci"].includes(window.location.hash)){
   const details=filter.closest("details");
   if(details)details.open=true;
  }
 };
 window.addEventListener("hashchange",reveal);
 refresh();reveal();
 filter.hidden=false;
})();
