/* Featured catalogue packaging carousel. Published settings replace the static fallback. */
(() => {
 'use strict';
 const root=document.getElementById('heroSlider');if(!root)return;
 const art=document.getElementById('heroArt'),brand=document.getElementById('heroBrand'),stage=document.getElementById('heroStage'),link=document.getElementById('heroLink'),pack=document.getElementById('heroPack'),caption=document.getElementById('heroProduct'),status=document.getElementById('heroStatus');
 const familyAPI=window.RuheeFamilies;
 const defaults=familyAPI.families.map(f=>({productId:f.productId,name:f.en,image:f.art,family:f}));
 const standard=familyAPI.normalize(null);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let items=[],index=0,auto=true,interval=5000,timer=0,hover=false,focused=false,touch=null,swiped=false,animation=null,ghost=null,ghostMotion=null,captionMotion=null;
 const meta=document.createElement("div");meta.className="rp61-slide-meta";const dots=document.createElement("div");dots.className="rp61-dots";const progress=document.createElement("div");progress.className="rp61-progress";progress.setAttribute("aria-hidden","true");const bar=document.createElement("i");progress.append(bar);meta.append(dots,progress);root.append(meta);let progressAnimation;
 const lang=()=>document.documentElement.lang==='fr';
 const label=(en,fr)=>lang()?fr:en;
 function labels(){
  root.setAttribute('aria-label',label('Featured catalogue products','Produits du catalogue à découvrir'));

 }
 function schedule(){clearTimeout(timer);progressAnimation?.cancel();if(!root.hidden&&auto&&!hover&&!focused&&!document.hidden&&!reduced.matches&&items.length>1){timer=setTimeout(()=>move(1,false),interval);if(bar.animate)progressAnimation=bar.animate([{transform:"scaleX(0)"},{transform:"scaleX(1)"}],{duration:interval,fill:"forwards"});}}
 function render(direction=0){
  if(!items.length)return;
  const p=items[index],name=p.family?(lang()?p.family.fr:p.family.en):p.name,url='products.html?'+(p.family?.category?'category='+encodeURIComponent(p.family.category):'q='+encodeURIComponent(p.family?.q||name))+'#catalogue';
  link.href=caption.href=url;link.setAttribute('aria-label',name+' — '+label('View in catalogue','Voir au catalogue'));
  animation?.cancel();ghostMotion?.cancel();ghost?.remove();
  if(direction&&!reduced.matches&&pack.complete&&pack.naturalWidth){ghost=pack.cloneNode(false);ghost.removeAttribute('id');ghost.className='rp-hero-ghost'+(pack.classList.contains('rp-family-pack')?' rp-family-pack':'');ghost.alt='';ghost.setAttribute('aria-hidden','true');stage.append(ghost);const outgoing=ghost;ghostMotion=outgoing.animate([{transform:'translateX(0) scale(1)',opacity:1},{transform:'translateX('+(-direction*115)+'px) scale(.93)',opacity:0}],{duration:900,easing:'cubic-bezier(.4,0,.25,1)',fill:'forwards'});ghostMotion.finished.then(()=>outgoing.remove(),()=>outgoing.remove())}
  pack.classList.toggle('rp-family-pack',!!p.family);pack.src=p.image;pack.alt=p.family?name+' — '+label('catalogue illustration','illustration du catalogue'):name;captionMotion?.cancel();caption.textContent=name;if(direction&&!reduced.matches&&typeof caption.animate==='function'){captionMotion=caption.animate([{opacity:0,transform:'translateX('+(direction*18)+'px) translateY(5px) scale(.97)',filter:'blur(2px)'},{opacity:1,transform:'translateX(0) translateY(0) scale(1)',filter:'blur(0px)'}],{duration:850,easing:'cubic-bezier(.2,.75,.25,1)'});}status.textContent=(index+1)+' / '+items.length;
  status.setAttribute('aria-label',label('Slide ','Diapositive ')+(index+1)+' / '+items.length);
  for(const i of [-1,1]){const upcoming=items[(index+i+items.length)%items.length];if(upcoming?.image){const preload=new Image();preload.src=upcoming.image}}
  if(dots.children.length!==items.length){dots.replaceChildren();items.forEach((p,i)=>{const b=document.createElement("button");b.type="button";b.addEventListener("click",()=>{if(i===index)return;const direction=i>index?1:-1;index=i;status.setAttribute("aria-live","polite");render(direction);schedule()});dots.append(b)});}
  Array.from(dots.children).forEach((b,i)=>{b.setAttribute("aria-label",label("Slide ","Diapositive ")+(i+1)+": "+(items[i].family?(lang()?items[i].family.fr:items[i].family.en):items[i].name));b.setAttribute("aria-current",String(i===index))});meta.hidden=items.length<2;
  labels();
  if(direction&&!reduced.matches&&typeof pack.animate==='function')animation=pack.animate([{transform:'translateX('+direction*115+'px) scale(.93)',opacity:0},{transform:'translateX(0) scale(1)',opacity:1}],{duration:950,easing:'cubic-bezier(.2,.75,.25,1)'});
 }
 function move(direction,manual=true){if(items.length<2)return;index=(index+direction+items.length)%items.length;status.setAttribute('aria-live',manual?'polite':'off');render(direction);schedule();}
 function apply(settings,products){
  const config=familyAPI.normalize(settings),prior=items[index]?.productId;
  const map=Array.isArray(products)?new Map(products.map(p=>[p.id,p])):null;
  items=config.slides.map(s=>{
   const family=familyAPI.resolve(s),p=map?.get(s.productId);
   if(family&&(!map||family.members.every(id=>map.has(id))))return {productId:s.productId,name:family.en,image:family.art,family};
   if(map&&!p)return null;
   // Do not promote archived members in a fixed group illustration.
   return {productId:s.productId,name:p?.name||s.productId,image:family?p?.photos?.[0]:s.image||p?.photos?.[0]};
  }).filter(p=>p?.name&&p.image);
  root.hidden=!config.enabled||!items.length;brand.hidden=!root.hidden;art.classList.toggle('has-slider',!root.hidden);
  auto=!!config.autoplay&&!reduced.matches;interval=Math.max(3,Math.min(20,Number(config.interval)||5))*1000;index=Math.max(0,items.findIndex(p=>p.productId===prior));
  if(!root.hidden)render();schedule();
 }
 root.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){hover=true;schedule()}});root.addEventListener('pointerleave',()=>{hover=false;schedule()});
 root.addEventListener('focusin',()=>{focused=true;schedule()});root.addEventListener('focusout',e=>{if(!root.contains(e.relatedTarget)){focused=false;schedule()}});
 root.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();move(e.key==='ArrowRight'?1:-1)}});
 stage.addEventListener('touchstart',e=>{touch=e.touches[0]?{x:e.touches[0].clientX,y:e.touches[0].clientY}:null;swiped=false},{passive:true});
 stage.addEventListener('touchend',e=>{if(!touch||!e.changedTouches[0])return;const dx=e.changedTouches[0].clientX-touch.x,dy=e.changedTouches[0].clientY-touch.y;touch=null;if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.2){swiped=true;move(dx<0?1:-1);setTimeout(()=>swiped=false,400)}},{passive:true});
 stage.addEventListener('touchcancel',()=>{touch=null;swiped=false},{passive:true});
 link.addEventListener('click',e=>{if(swiped){e.preventDefault();swiped=false}});
 pack.addEventListener('error',()=>{const p=items[index],fallback=defaults.find(x=>x.productId===p?.productId);if(fallback&&pack.getAttribute('src')!==fallback.image){pack.src=fallback.image;}else if(pack.getAttribute('src')!=='assets/logo.png'){pack.src='assets/logo.png';pack.alt=p?.name||'Ruhee Pharma'}},{once:false});
 new MutationObserver(()=>{if(!root.hidden)render();schedule()}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 reduced.addEventListener('change',()=>{if(reduced.matches)auto=false;labels();schedule()});document.addEventListener('visibilitychange',schedule);
 window.RuheeHero={apply};apply(standard);
})();

