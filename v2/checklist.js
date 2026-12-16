/* Private checklist enhancement. Native checkboxes also work without this script. */
(()=>{
 "use strict";
 for(const root of document.querySelectorAll(".interactive-checklist")){
  const checks=[...root.querySelectorAll("[data-checklist-item]")];
  const progress=root.querySelector("[data-checklist-progress]");
  const progressLine=progress?.closest(".checklist-progress");
  if(!checks.length||!progressLine)continue;
  // Announce the full sentence, not only the changing numbers.
  progressLine.setAttribute("aria-atomic","true");
  const meter=document.createElement("progress");
  meter.className="checklist-meter";
  meter.max=checks.length;
  meter.setAttribute("aria-label","Postęp przygotowania dokumentów");
  progressLine.insertAdjacentElement("afterend",meter);
  const update=()=>{
   const done=checks.filter(check=>check.checked).length;
   progress.textContent=done+" z "+checks.length;
   meter.value=done;
   root.classList.toggle("checklist-complete",done===checks.length);
  };
  checks.forEach(check=>check.addEventListener("change",update));
  root.querySelector("[data-checklist-reset]")?.addEventListener("click",()=>{
   checks.forEach(check=>check.checked=false);
   update();
   checks[0].focus();
  });
  root.querySelector("[data-checklist-print]")?.addEventListener("click",()=>window.print());
  // Match browser-restored checkbox state when returning to the guide.
  window.addEventListener("pageshow",update);
  update();
  root.setAttribute("data-checklist-ready","");
 }
})();
