/* Minor UI enhancements, with no changes to catalogue or enquiry persistence. */
(()=>{
'use strict';
const root=document.documentElement,home=document.body.classList.contains('corporate-home');
const tr=(en,fr)=>root.lang==='fr'?fr:en;
const icons={home:'<path d="m3 10 9-7 9 7v10H3z"/><path d="M9 20v-7h6v7"/>',search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',cart:'<path d="M2 3h3l3 12h11l3-9H6"/><circle cx="9" cy="20" r="1"/><circle cx="19" cy="20" r="1"/>',saved:'<path d="M20.8 8.6c0 4.3-8.8 9.7-8.8 9.7S3.2 12.9 3.2 8.6C3.2 3.4 9.4 3 12 7c2.6-4 8.8-3.6 8.8 1.6Z"/>',menu:'<path d="M4 6h16M4 12h16M4 18h16"/>'};
function icon(key){return '<svg class="rp61-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[key]+'</svg>'}
const bar=document.querySelector('.v5-bottom'),mobile=document.getElementById('mobileRFQ');
const glyph=document.querySelector('.rp-cart-glyph');if(glyph)glyph.innerHTML=icon('cart');
if(bar){Array.from(bar.children).forEach((a,i)=>{const b=a.querySelector('b');if(b)b.innerHTML=icon(['home','search','cart','saved','menu'][i])});
bar.children[home?0:1]?.setAttribute('aria-current','page');
const b=mobile.querySelector('b');b.className='rp61-mobile-cart';const badge=document.createElement('span');badge.className='rp61-mobile-badge';b.append(badge);
const label=mobile.querySelector('span[data-i]');label.removeAttribute('data-i');label.dataset.rp61='cart';
const search=bar.children[1];if(!home)search.addEventListener('click',()=>{requestAnimationFrame(()=>document.getElementById('searchInput')?.focus({preventScroll:true}))});
if(!home)document.getElementById('rp61Saved').addEventListener('click',e=>{e.preventDefault();show5('saved')});
document.getElementById('rp61Menu').addEventListener('click',()=>document.getElementById('menuButton').click());
function refresh(){let n=0;try{n=Object.values(JSON.parse(localStorage.getItem('ruhee5-request')||'{}')).filter(x=>Number.isInteger(x)&&x>0).length}catch{}badge.textContent=n;badge.hidden=!n;mobile.setAttribute('aria-label',tr('Request cart','Panier de demande')+' ('+n+')')}
document.addEventListener('ruhee:cart',refresh);window.addEventListener('storage',refresh);window.addEventListener('pageshow',refresh);refresh();}
function localize(){const labels={creditPrefix:tr('Developed by','Développé par'),cart:tr('Cart','Panier'),saved:tr('Saved','Favoris'),menu:'Menu',team:tr('Illustrative team image supplied for the website.','Image d’équipe fournie à titre d’illustration.'),truck:tr('Illustrative transport image supplied for the website.','Image de transport fournie à titre d’illustration.'),warehouse:tr('Illustrative image — not a photograph of Ruhee Pharma premises.','Image d’illustration — ne représente pas les locaux de Ruhee Pharma.')};document.querySelectorAll('[data-rp61]').forEach(e=>{e.textContent=labels[e.dataset.rp61]});}
new MutationObserver(localize).observe(root,{attributes:true,attributeFilter:['lang']});localize();
const header=document.querySelector('.header');function scroll(){header?.classList.toggle('rp61-scrolled',scrollY>15)}addEventListener('scroll',scroll,{passive:true});scroll();
if('IntersectionObserver'in window&&!matchMedia('(prefers-reduced-motion: reduce)').matches){const observer=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){e.target.classList.add('rp61-in');observer.unobserve(e.target)}},{threshold:.15});document.querySelectorAll('.section-head,.rp61-warehouse,.stats').forEach(e=>observer.observe(e))}
})();
