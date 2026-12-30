/* Shared public cart access, no private data persisted by this module. */
(()=>{
'use strict';
const root=document.documentElement, productPage=document.body.classList.contains('catalogue-page');
const lang=(en,fr)=>root.lang==='fr'?fr:en;
const count=()=>{try{const b=JSON.parse(localStorage.getItem('ruhee5-request')||'{}');return Object.values(b).filter(x=>Number.isInteger(x)&&x>0).length}catch{return 0}};
const cart=document.createElement(productPage?'button':'a');cart.className='rp-cart-access';cart.id='rpCartAccess';
if(productPage){cart.type='button';cart.addEventListener('click',()=>show5('rfq'))}else cart.href='products.html?action=rfq';
const glyph=document.createElement('span');glyph.className='rp-cart-glyph';glyph.setAttribute('aria-hidden','true');glyph.textContent='🛒';
const label=document.createElement('span');label.className='rp-cart-label';
const badge=document.createElement('span');badge.className='rp-cart-count';
cart.append(glyph,label,badge);const narrow=(window.RuheeLayout?.media('(max-width:800px)')||matchMedia('(max-width:800px)'));function place(){if(narrow.matches)document.body.append(cart);else document.querySelector('.header .tools .language').after(cart)}narrow.addEventListener('change',place);place();
let previous=-1;
function update(){const n=count();label.textContent=lang('Cart','Panier');badge.textContent=String(n);cart.setAttribute('aria-label',lang('Request cart','Panier de demande')+' ('+n+')');if(previous>=0&&n>previous&&!matchMedia('(prefers-reduced-motion: reduce)').matches){cart.animate?.([{transform:'scale(1)'},{transform:'scale(1.10)'},{transform:'scale(1)'}],{duration:420})}previous=n;const mobile=document.getElementById('mobileRFQ');if(mobile)mobile.setAttribute('aria-label',lang('Request cart','Panier de demande')+' ('+n+')')}
window.addEventListener('storage',update);window.addEventListener('pageshow',update);document.addEventListener('ruhee:cart',update);new MutationObserver(update).observe(root,{attributes:true,attributeFilter:['lang']});update();
if(!productPage)return;
const search=document.getElementById('searchInput'),suggest=document.createElement('div');suggest.className='rp-search-suggest';suggest.hidden=true;search.closest('.field').after(suggest);
function showSuggestions(){const q=search.value.trim();suggest.replaceChildren();if(!q){suggest.hidden=true;return}const hits=products.filter(p=>matches(p,q)||near(normalize(p.name),normalize(q))).slice(0,5);for(const p of hits){const btn=document.createElement('button');btn.type='button';btn.className='button secondary';btn.textContent=productName(p);btn.onclick=()=>{search.value=productName(p);search.dispatchEvent(new Event('input',{bubbles:true}));suggest.hidden=true};suggest.append(btn)}suggest.hidden=!hits.length}
search.addEventListener('input',showSuggestions);search.addEventListener('focus',showSuggestions);search.addEventListener('keydown',e=>{if(e.key==='Escape'||e.key==='Enter')suggest.hidden=true});document.addEventListener('click',e=>{if(!suggest.contains(e.target)&&e.target!==search)suggest.hidden=true});
const viewedKey='ruhee6-viewed',recentWrap=document.createElement('section');recentWrap.className='rp-viewed';recentWrap.hidden=true;document.getElementById('productGrid').after(recentWrap);
function viewed(){try{return JSON.parse(localStorage.getItem(viewedKey)||'[]')}catch{return []}}
function renderViewed(){recentWrap.replaceChildren();const ids=viewed();const hits=ids.map(id=>products.find(p=>p.id===id)).filter(Boolean).slice(0,6);recentWrap.hidden=!hits.length;if(!hits.length)return;const h=document.createElement('h3');h.textContent=lang('Recently viewed','Consultés récemment');const list=document.createElement('div');list.className='rp-viewed-list';for(const p of hits){const b=document.createElement('button');b.className='button secondary';b.type='button';b.textContent=productName(p);b.onclick=()=>openProduct(p);list.append(b)}recentWrap.append(h,list)}
const oldOpen=openProduct;openProduct=function(p,...args){if(p){try{localStorage.setItem(viewedKey,JSON.stringify([p.id,...viewed().filter(id=>id!==p.id)].slice(0,6)))}catch{}renderViewed()}return oldOpen(p,...args)};
new MutationObserver(renderViewed).observe(root,{attributes:true,attributeFilter:['lang']});renderViewed();
})();
