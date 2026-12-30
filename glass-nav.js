(() => {
  'use strict';
  const nav=document.querySelector('#navlinks'); if(!nav)return;
  const header=nav.closest('header'), menu=document.querySelector('#menuButton'), bottom=document.querySelector('#rp61Menu');
  const more=nav.querySelector('details'), summary=more?.querySelector('summary'), moreList=more?.querySelector('div');
  const primary=[...nav.querySelectorAll(':scope > a')], extra=[...(moreList?.querySelectorAll('a')||[])], entries=[...primary,...extra];
  const isHome=document.body.classList.contains('corporate-home'), fallback=nav.querySelector(isHome?'[data-i="home"]':'[data-i="products"]');
  const narrow=(window.RuheeLayout?.media('(max-width:800px)')||matchMedia('(max-width:800px)')), reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const marker=document.createElement('span'); marker.className='glass-indicator'; marker.setAttribute('aria-hidden','true'); nav.prepend(marker);
  nav.classList.add('rp-v4');
  const mobile=document.createElement('div');mobile.className='rp-v4-content';mobile.hidden=true;
  const head=document.createElement('div');head.className='rp-v4-head';
  const logo=document.createElement('img');logo.src=header.querySelector('.logo img').getAttribute('src');logo.alt='Ruhee Pharma';
  const close=document.createElement('button');close.type='button';close.className='rp-v4-close';close.textContent='×';
  head.append(logo,close);mobile.append(head);nav.append(mobile);
  const shape=document.createElementNS('http://www.w3.org/2000/svg','svg');
  shape.setAttribute('class','rp-v4-shape');shape.setAttribute('viewBox','0 0 1000 1000');shape.setAttribute('preserveAspectRatio','none');shape.setAttribute('aria-hidden','true');shape.setAttribute('focusable','false');
  shape.innerHTML='<defs><clipPath id="rp-v4-clip" clipPathUnits="objectBoundingBox"><path d="M .08 0 H .94 C .995 0 1 .035 .979 .075 C .93 .21 .905 .35 .905 .51 C .905 .69 .94 .83 .985 .95 C 1 .985 .988 1 .95 1 H .08 Q 0 1 0 .945 V .055 Q 0 0 .08 0 Z"/></clipPath><linearGradient id="rp-v4-fill" x1="0" y1="0" x2="1" y2="1"><stop offset="0" class="rp-v4-stop-top"/><stop offset=".43" class="rp-v4-stop-mid"/><stop offset="1" class="rp-v4-stop-bottom"/></linearGradient></defs><path d="M 80 0 H 940 C 995 0 1000 35 979 75 C 930 210 905 350 905 510 C 905 690 940 830 985 950 C 1000 985 988 1000 950 1000 H 80 Q 0 1000 0 945 V 55 Q 0 0 80 0 Z"/>';
  nav.prepend(shape);
  const icons={home:'<path d="m3 10 9-7 9 7v11H3zM9 21v-7h6v7"/>',products:'<circle cx="10" cy="10" r="6.5"/><path d="m15.5 15.5 5 5"/>',about:'<circle cx="9" cy="8" r="3"/><path d="M2 21v-3a6 6 0 0 1 12 0v3M16 5a3 3 0 0 1 0 6m1 3h1a4 4 0 0 1 4 4v3"/>',services:'<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>',contact:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',network5:'<path d="M2 5h13v12H2zM15 9h4l3 4v4h-7"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>',b2bTitle:'<path d="M3 7 12 3l9 4v10l-9 4-9-4V7zm0 0 9 4 9-4m-9 4v10"/>',resources5:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 4 3c-1 .5-1 1-1 2m0 3h.01"/>'};
  for(const a of entries){const path=icons[a.dataset.i];if(path)a.style.setProperty('--rp-v4-icon','url("data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+path+'</svg>')+'")');}
  const local=entries.filter(a=>a.getAttribute('href').startsWith('#')).map(a=>({a,section:document.getElementById(a.hash.slice(1))})).filter(x=>x.section&&x.section.id!=='top');
  let current=fallback, frame=0, lockedUntil=0, pendingTimer=0, motion=null, last=null, lastOpener=menu;
  function closeMore(restore=false){if(more?.open){more.open=false;if(restore)summary?.focus();}}
  function closeMobile(restore=false){if(nav.classList.contains('open'))menu?.click();if(restore)lastOpener?.focus();}
  function targetFor(a){return narrow.matches?a:(extra.includes(a)?summary:a);}
  function rectStyle(r){return {transform:'translate3d('+r.x+'px,'+r.y+'px,0)',width:r.width+'px',height:r.height+'px'};}
  function elastic(from,to){
    const a=from.x+from.width/2,b=to.x+to.width/2,d=Math.abs(b-a),w=Math.max(from.width,to.width)+Math.min(d*.42,96);
    return [rectStyle(from),rectStyle({x:(a+b)/2-w/2,y:(from.y+to.y)/2,width:w,height:(from.height+to.height)/2}),rectStyle(to)];
  }
  function clearMarker(){motion?.cancel();motion=null;last=null;nav.classList.remove('glass-ready');}
  function paint(animate=true){
    const target=!narrow.matches&&more?.open?summary:targetFor(current);
    if(!target||target.hidden||!target.getClientRects().length||!nav.getClientRects().length){clearMarker();return;}
    const base=narrow.matches?mobile:nav;
    const b=base.getBoundingClientRect(),r=target.getBoundingClientRect();
    const z=Number(document.documentElement.style.zoom)||1;
    const to={x:(r.left-b.left)/z-base.clientLeft+base.scrollLeft,y:(r.top-b.top)/z-base.clientTop+base.scrollTop,width:r.width/z,height:r.height/z};
    if(last&&Object.keys(to).every(k=>Math.abs(to[k]-last[k])<.25)&&nav.classList.contains('glass-ready'))return;
    const style=getComputedStyle(marker),m=new DOMMatrixReadOnly(style.transform==='none'?undefined:style.transform);
    // For the floating menu use untransformed offset geometry, avoiding wobble feedback.
    if(narrow.matches){to.x=target.offsetLeft;to.y=target.offsetTop;to.width=target.offsetWidth;to.height=target.offsetHeight;}
    if(last&&Object.keys(to).every(k=>Math.abs(to[k]-last[k])<.25)&&nav.classList.contains('glass-ready'))return;
    const from=last?{x:m.m41,y:m.m42,width:parseFloat(style.width),height:parseFloat(style.height)}:to, first=!last;
    motion?.cancel();motion=null;last=to;Object.assign(marker.style,rectStyle(to));
    nav.classList.add('glass-ready');
    if(animate&&!first&&!reduced.matches&&marker.animate)motion=marker.animate(narrow.matches?[rectStyle(from),rectStyle(to)]:elastic(from,to),{duration:narrow.matches?360:460,easing:'cubic-bezier(.22,.75,.28,1)'});
  }
  function select(a){current=a||fallback;entries.forEach(link=>{link.classList.toggle('active',link===current);if(link===current)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');});more?.classList.toggle('active',extra.includes(current));paint();}
  function sync(){frame=0;if(performance.now()<lockedUntil){paint();return;}let active=fallback,best=-Infinity;const line=(header?.getBoundingClientRect().bottom||76)+70;for(const {a,section} of local){const top=section.getBoundingClientRect().top;if(!section.hidden&&!a.hidden&&top<=line&&top>=best){best=top;active=a;}}select(active);}
  function schedule(){if(!frame)frame=requestAnimationFrame(sync);}
  function lock(a){lockedUntil=performance.now()+1150;select(a);clearTimeout(pendingTimer);pendingTimer=setTimeout(schedule,1200);}
  function localize(){close.setAttribute('aria-label',document.documentElement.lang==='fr'?'Fermer le menu':'Close menu');paint(false);}
  function mobileState(){const open=narrow.matches&&nav.classList.contains('open');bottom?.setAttribute('aria-expanded',String(open));bottom?.setAttribute('aria-controls','navlinks');if(!open){closeMore();clearMarker();}requestAnimationFrame(()=>paint(false));}
  function layout(){
    clearMarker();closeMore();
    if(narrow.matches){mobile.hidden=false;more.hidden=true;mobile.prepend(marker);for(const a of entries)mobile.append(a);}
    else{mobile.hidden=true;more.hidden=false;nav.prepend(marker);for(const a of primary)nav.insertBefore(a,more);for(const a of extra)moreList.append(a);if(nav.classList.contains('open'))menu?.click();}
    mobileState();schedule();
  }
  close.addEventListener('click',()=>closeMobile(true));
  menu?.addEventListener('click',e=>{if(e.isTrusted)lastOpener=menu;});
  // Existing bottom button invokes menuButton.click(); stop the original outside-click handler from closing it.
  bottom?.addEventListener('click',e=>{lastOpener=bottom;e.stopPropagation();});
  nav.addEventListener('click',e=>{const a=e.target.closest('a');if(!a||!entries.includes(a))return;closeMore();if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;if(a.getAttribute('href').startsWith('#'))lock(a);});
  more?.addEventListener('toggle',()=>paint());
  document.addEventListener('click',e=>{if(more?.open&&!more.contains(e.target))closeMore();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(more?.open)closeMore(more.contains(document.activeElement));if(narrow.matches&&nav.classList.contains('open'))closeMobile(true);}},true);
  function resetLock(){lockedUntil=0;schedule();}
  window.addEventListener('wheel',resetLock,{passive:true});window.addEventListener('touchstart',resetLock,{passive:true});window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',()=>{paint(false);schedule();},{passive:true});window.addEventListener('hashchange',schedule);window.addEventListener('pageshow',()=>{closeMore();resetLock();});
  narrow.addEventListener('change',layout);new MutationObserver(mobileState).observe(menu,{attributes:true,attributeFilter:['aria-expanded']});
  new MutationObserver(localize).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  if('ResizeObserver'in window){const ro=new ResizeObserver(()=>paint(false));ro.observe(nav);entries.forEach(a=>ro.observe(a));}
  if(document.fonts)document.fonts.ready.then(()=>paint(false));
  layout();localize();sync();
})();
