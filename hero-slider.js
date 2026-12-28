/* Featured catalogue packaging carousel. Published settings replace the static fallback. */
(() => {
 'use strict';
 const root=document.getElementById('heroSlider');if(!root)return;
 const art=document.getElementById('heroArt'),brand=document.getElementById('heroBrand'),stage=document.getElementById('heroStage'),link=document.getElementById('heroLink'),pack=document.getElementById('heroPack'),caption=document.getElementById('heroProduct'),prev=document.getElementById('heroPrev'),next=document.getElementById('heroNext'),pause=document.getElementById('heroPause'),status=document.getElementById('heroStatus');
 const defaults=[
  ['allerdine','Allerdine'],['clavumox-625-mg','CLAVUMOX 625 mg'],['prednicort','Prednicort'],['runate-60-mg','RUNATE 60 mg'],['xalanop','Xalanop']
 ].map(([productId,name],i)=>({productId,name,image:'assets/hero-'+(i+1)+'.webp'}));
 const standard={enabled:true,autoplay:true,interval:5,slides:defaults};
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let items=[],index=0,auto=true,interval=5000,timer=0,hover=false,focused=false,touch=null,swiped=false,animation=null,ghost=null,ghostMotion=null;
 const meta=document.createElement("div");meta.className="rp61-slide-meta";const dots=document.createElement("div");dots.className="rp61-dots";const progress=document.createElement("div");progress.className="rp61-progress";progress.setAttribute("aria-hidden","true");const bar=document.createElement("i");progress.append(bar);meta.append(dots,progress);root.append(meta);let progressAnimation;
 const lang=()=>document.documentElement.lang==='fr';
 const label=(en,fr)=>lang()?fr:en;
 function labels(){
  root.setAttribute('aria-label',label('Featured catalogue products','Produits du catalogue à découvrir'));
  prev.setAttribute('aria-label',label('Previous slide','Diapositive précédente'));next.setAttribute('aria-label',label('Next slide','Diapositive suivante'));
  pause.setAttribute('aria-label',auto?label('Pause slideshow','Mettre en pause'):label('Play slideshow','Lancer le diaporama'));
  pause.textContent=auto?'Ⅱ':'▶';pause.setAttribute('aria-pressed',String(!auto));
 }
 function schedule(){clearTimeout(timer);progressAnimation?.cancel();if(!root.hidden&&auto&&!hover&&!focused&&!document.hidden&&!reduced.matches&&items.length>1){timer=setTimeout(()=>move(1,false),interval);if(bar.animate)progressAnimation=bar.animate([{transform:"scaleX(0)"},{transform:"scaleX(1)"}],{duration:interval,fill:"forwards"});}}
 function render(direction=0){
  if(!items.length)return;
  const p=items[index],url='products.html?q='+encodeURIComponent(p.name)+'#catalogue';
  link.href=caption.href=url;link.setAttribute('aria-label',p.name+' — '+label('View in catalogue','Voir au catalogue'));
  animation?.cancel();ghostMotion?.cancel();ghost?.remove();
  if(direction&&!reduced.matches&&pack.complete&&pack.naturalWidth){ghost=pack.cloneNode(false);ghost.removeAttribute('id');ghost.className='rp-hero-ghost';ghost.alt='';ghost.setAttribute('aria-hidden','true');stage.append(ghost);const outgoing=ghost;ghostMotion=outgoing.animate([{transform:'translateX(0) scale(1)',opacity:1},{transform:'translateX('+(-direction*115)+'px) scale(.93)',opacity:0}],{duration:520,easing:'cubic-bezier(.4,0,.25,1)',fill:'forwards'});ghostMotion.finished.then(()=>outgoing.remove(),()=>outgoing.remove())}
  pack.src=p.image;pack.alt=p.name;caption.textContent=p.name+' →';status.textContent=(index+1)+' / '+items.length;
  status.setAttribute('aria-label',label('Slide ','Diapositive ')+(index+1)+' / '+items.length);
  for(const i of [-1,1]){const upcoming=items[(index+i+items.length)%items.length];if(upcoming?.image){const preload=new Image();preload.src=upcoming.image}}
  if(dots.children.length!==items.length){dots.replaceChildren();items.forEach((p,i)=>{const b=document.createElement("button");b.type="button";b.addEventListener("click",()=>{if(i===index)return;const direction=i>index?1:-1;index=i;status.setAttribute("aria-live","polite");render(direction);schedule()});dots.append(b)});}
  Array.from(dots.children).forEach((b,i)=>{b.setAttribute("aria-label",label("Slide ","Diapositive ")+(i+1)+": "+items[i].name);b.setAttribute("aria-current",String(i===index))});meta.hidden=items.length<2;
  const single=items.length<2;prev.disabled=next.disabled=pause.disabled=single;labels();
  if(direction&&!reduced.matches&&typeof pack.animate==='function')animation=pack.animate([{transform:'translateX('+direction*115+'px) scale(.93)',opacity:0},{transform:'translateX(0) scale(1)',opacity:1}],{duration:560,easing:'cubic-bezier(.2,.75,.25,1)'});
 }
 function move(direction,manual=true){if(items.length<2)return;index=(index+direction+items.length)%items.length;status.setAttribute('aria-live',manual?'polite':'off');render(direction);schedule();}
 function apply(settings,products){
  const config=settings||standard,prior=items[index]?.productId;
  const map=Array.isArray(products)?new Map(products.map(p=>[p.id,p])):null;
  items=(Array.isArray(config.slides)?config.slides:defaults).map(s=>{
   const p=map?.get(s.productId),fallback=defaults.find(x=>x.productId===s.productId);
   if(map&&!p)return null;
   return {productId:s.productId,name:p?.name||fallback?.name,image:s.image||p?.photos?.[0]};
  }).filter(p=>p?.name&&p.image);
  root.hidden=!config.enabled||!items.length;brand.hidden=!root.hidden;art.classList.toggle('has-slider',!root.hidden);
  auto=!!config.autoplay&&!reduced.matches;interval=Math.max(3,Math.min(20,Number(config.interval)||5))*1000;index=Math.max(0,items.findIndex(p=>p.productId===prior));
  if(!root.hidden)render();schedule();
 }
 prev.addEventListener('click',()=>move(-1));next.addEventListener('click',()=>move(1));pause.addEventListener('click',()=>{auto=!auto;labels();schedule()});
 root.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){hover=true;schedule()}});root.addEventListener('pointerleave',()=>{hover=false;schedule()});
 root.addEventListener('focusin',()=>{focused=true;schedule()});root.addEventListener('focusout',e=>{if(!root.contains(e.relatedTarget)){focused=false;schedule()}});
 root.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();move(e.key==='ArrowRight'?1:-1)}});
 stage.addEventListener('touchstart',e=>{touch=e.touches[0]?{x:e.touches[0].clientX,y:e.touches[0].clientY}:null;swiped=false},{passive:true});
 stage.addEventListener('touchend',e=>{if(!touch||!e.changedTouches[0])return;const dx=e.changedTouches[0].clientX-touch.x,dy=e.changedTouches[0].clientY-touch.y;touch=null;if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.2){swiped=true;move(dx<0?1:-1);setTimeout(()=>swiped=false,400)}},{passive:true});
 stage.addEventListener('touchcancel',()=>{touch=null;swiped=false},{passive:true});
 link.addEventListener('click',e=>{if(swiped){e.preventDefault();swiped=false}});
 pack.addEventListener('error',()=>{const p=items[index],fallback=defaults.find(x=>x.productId===p?.productId);if(fallback&&pack.getAttribute('src')!==fallback.image){pack.src=fallback.image;}else if(pack.getAttribute('src')!=='assets/logo.png'){pack.src='assets/logo.png';pack.alt=p?.name||'Ruhee Pharma'}},{once:false});
 new MutationObserver(labels).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 reduced.addEventListener('change',()=>{if(reduced.matches)auto=false;labels();schedule()});document.addEventListener('visibilitychange',schedule);
 window.RuheeHero={apply};apply(standard);
})();
