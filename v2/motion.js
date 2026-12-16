/* Progressive enhancement: accessible, low-cost scroll reveals and navigation. */
(()=>{'use strict';const reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const sections=[...document.querySelectorAll('.motion-section')];
if(!reduce&&'IntersectionObserver' in window){const observer=new IntersectionObserver(entries=>{for(const entry of entries){if(entry.isIntersecting){entry.target.classList.add('motion-visible');observer.unobserve(entry.target);}}},{threshold:.08,rootMargin:'0px 0px -30px 0px'});for(const section of sections){section.classList.add('motion-ready');observer.observe(section);}}
const header=document.querySelector('.site-header');if(header){let busy=false;const update=()=>{header.classList.toggle('is-scrolled',window.scrollY>32);busy=false;};window.addEventListener('scroll',()=>{if(!busy){busy=true;requestAnimationFrame(update);}},{passive:true});update();}
const nav=document.querySelector('.main-nav');const trigger=document.querySelector('.mobile-menu-toggle');if(nav&&trigger){
  const navMore=nav.querySelector("details.nav-more");
  const isMenuOpen=()=>trigger.getAttribute("aria-expanded")==="true";
  const setMenu=open=>{
    nav.classList.toggle("nav-open",open);
    trigger.setAttribute("aria-expanded",String(open));
    trigger.setAttribute("aria-label",open?"Zamknij menu":"Otwórz menu");
    if(!open&&navMore)navMore.open=false;
  };
  setMenu(false);
  trigger.addEventListener("click",()=>setMenu(!isMenuOpen()));
  document.addEventListener("focusin",event=>{
    if(isMenuOpen()&&!nav.contains(event.target)&&!trigger.contains(event.target))setMenu(false);
  });
  nav.addEventListener("click",e=>{if(e.target.closest("a"))setMenu(false);});
  document.addEventListener("pointerdown",e=>{
    if(!nav.contains(e.target)&&!trigger.contains(e.target))setMenu(false);
    else if(navMore?.open&&!navMore.contains(e.target))navMore.open=false;
  });
  document.addEventListener("keydown",event=>{
    if(event.key!=="Escape"||event.defaultPrevented)return;
    const target=event.target;
    const inMenu=nav.contains(target)||trigger.contains(target);
    if(navMore?.open){
      navMore.open=false;
      if(inMenu){
        event.preventDefault();
        if(navMore.contains(target))navMore.querySelector("summary")?.focus();
        return;
      }
    }
    if(!isMenuOpen())return;
    setMenu(false);
    // Escape outside the navigation can dismiss it without taking focus
    // or preventing the default behavior of another control.
    if(inMenu){event.preventDefault();trigger.focus();}
  });
  window.addEventListener("resize",()=>{if(window.innerWidth>760&&isMenuOpen())setMenu(false);});
}
// Open native disclosures for hash links without requiring extra clicks.
const revealTarget=(hash=window.location.hash)=>{
  if(!hash)return;
  let id;try{id=decodeURIComponent(hash.slice(1));}catch{return;}
  const target=document.getElementById(id);if(!target)return;
  let node=target,changed=false;
  while(node&&node!==document.body){
    if(node instanceof HTMLDetailsElement&&!node.open){node.open=true;changed=true;}
    node=node.parentElement;
  }
  if(changed){requestAnimationFrame(()=>target.scrollIntoView({block:"start"}));}
};
// Same-hash links must reopen their disclosure even if the hash itself does not change.
document.addEventListener("click",event=>{
  const link=event.target?.closest?.("a[href]");
  if(!link||event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||link.target==="_blank"||link.hasAttribute("download"))return;
  let destination;
  try{destination=new URL(link.href,window.location.href);}catch{return;}
  if(destination.origin===window.location.origin
     &&destination.pathname===window.location.pathname
     &&destination.search===window.location.search
     &&destination.hash){
    revealTarget(destination.hash);
  }
},true);
window.addEventListener("hashchange",()=>revealTarget());
revealTarget();
})();
