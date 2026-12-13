/* Copy only displayed business mailboxes; never read the contact form. */
(()=>{
 "use strict";
 for(const card of document.querySelectorAll(".theme-contact .contact-specialist")){
  const link=card.querySelector(".contact-specialist-email[href^='mailto:']");
  const heading=card.querySelector("h3")?.textContent?.trim();
  const address=link?.getAttribute("href")?.slice(7);
  if(!heading||!address||!/^[a-z0-9._+%-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(address))continue;
  const actions=document.createElement("div");
  actions.className="contact-email-copy";
  const button=document.createElement("button");
  button.type="button";
  button.textContent="Kopiuj e-mail";
  button.setAttribute("aria-label","Kopiuj e-mail: "+heading);
  const status=document.createElement("span");
  status.className="contact-email-status";
  status.setAttribute("role","status");
  const fallback=document.createElement("input");
  fallback.type="text";
  fallback.readOnly=true;
  fallback.value=address;
  fallback.hidden=true;
  fallback.setAttribute("aria-label","Adres e-mail do skopiowania: "+heading);
  fallback.addEventListener("keydown",event=>{
   if(event.key!=="Escape")return;
   event.stopPropagation();
   fallback.hidden=true;
   status.textContent="";
   button.focus();
  });
  let active=false;
  button.addEventListener("click",async()=>{
   if(active)return;
   active=true;
   fallback.hidden=true;
   status.textContent="";
   try{
    if(navigator.clipboard?.writeText){
     try{
      await navigator.clipboard.writeText(address);
      status.textContent="Adres skopiowany.";
      return;
     }catch{}
    }
    fallback.hidden=false;
    status.textContent="Skopiuj adres ręcznie.";
    if(document.activeElement===button||document.activeElement===document.body){
     fallback.focus();
     fallback.select();
    }
   }finally{active=false;}
  });
  actions.append(button,status,fallback);
  link.insertAdjacentElement("afterend",actions);
 }
})();
