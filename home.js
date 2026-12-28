'use strict';
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
function saved(k,v){try{return v===undefined?localStorage.getItem(k):localStorage.setItem(k,v)}catch{return null}}
const preferred=(navigator.languages||[navigator.language||'']).map(x=>x.toLowerCase().split('-')[0]).find(x=>x==='fr'||x==='en')||'fr';
let lang=['fr','en'].includes(saved('ruhee4-lang'))?saved('ruhee4-lang'):preferred;
let theme=['system','light','dark'].includes(saved('ruhee4-theme'))?saved('ruhee4-theme'):'system';
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),systemDark=matchMedia('(prefers-color-scheme: dark)');
let toastTimer; const t=k=>dictionary[lang][k]??k;
function applyTheme(){const effective=theme==='system'?(systemDark.matches?'dark':'light'):theme;document.documentElement.dataset.theme=effective;const b=$('#themeButton');b.textContent=theme==='system'?'◐':theme==='light'?'☀':'☾';b.title=t('theme')+': '+t(theme);b.setAttribute('aria-label',b.title)}
function localizeCategories(){$$('[data-category-index]').forEach(a=>{const i=Number(a.dataset.categoryIndex),count=CATEGORY_COUNTS[i];a.querySelector('.category-name').textContent=CATEGORY_NAMES[lang][i];a.querySelector('.category-count').textContent=count?count+' '+t(count===1?'one':'many'):t('coming')})}
function localize(){document.documentElement.lang=lang;document.title=lang==='fr'?'Ruhee Pharma | Importation et distribution pharmaceutique · Kinshasa':'Ruhee Pharma | Pharmaceutical Import & Distribution · Kinshasa';$$('[data-i]').forEach(n=>n.textContent=t(n.dataset.i));$$('[data-lang]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.lang===lang)));$('#menuButton').setAttribute('aria-label',t('menu'));$('#backTop').setAttribute('aria-label',t('top'));localizeCategories();applyTheme()}
function notify(message){const n=$('#toast');n.textContent=message;n.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>n.hidden=true,4500)}
$('#themeButton').addEventListener('click',()=>{theme=['system','light','dark'][(['system','light','dark'].indexOf(theme)+1)%3];saved('ruhee4-theme',theme);applyTheme();notify(t('theme')+': '+t(theme))});
systemDark.addEventListener('change',applyTheme);
$$('[data-lang]').forEach(b=>b.addEventListener('click',()=>{lang=b.dataset.lang;saved('ruhee4-lang',lang);localize()}));
const closeMenu=()=>{$('#navlinks').classList.remove('open');$('#menuButton').setAttribute('aria-expanded','false');$('#menuButton').textContent='☰'};
$('#menuButton').addEventListener('click',()=>{const active=$('#navlinks').classList.toggle('open');$('#menuButton').setAttribute('aria-expanded',String(active));$('#menuButton').textContent=active?'×':'☰'});
$$('.navlinks a').forEach(a=>a.addEventListener('click',closeMenu));document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu()});document.addEventListener('click',e=>{if(!e.target.closest('.header'))closeMenu()});
$('#enquiryForm').addEventListener('submit',e=>{e.preventDefault();const name=$('#enquiryName').value.trim(),company=$('#enquiryCompany').value.trim(),email=$('#enquiryEmail').value.trim(),subject=$('#enquirySubject').value.trim(),message=$('#enquiryMessage').value.trim();const body=t('name')+': '+name+'\n'+t('company')+': '+company+'\nEmail: '+email+'\n'+t('subject')+': '+subject+'\n\n'+message;const url=e.submitter?.dataset.method==='wa'?'https://wa.me/243902845534?text='+encodeURIComponent(body):'mailto:ruheepharma7@gmail.com?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);if(e.submitter?.dataset.method==='wa')window.open(url,'_blank','noopener,noreferrer');else location.href=url;notify(t('formOpened'))});
$('#backTop').addEventListener('click',()=>window.scrollTo({top:0,behavior:reduced.matches?'auto':'smooth'}));
function onScroll(){$('#backTop').hidden=scrollY<400;let active='#top';for(const id of ['about','services','contact'])if(document.getElementById(id).getBoundingClientRect().top<145)active='#'+id;$$('.navlinks a').forEach(a=>{const yes=a.getAttribute('href')===active;a.classList.toggle('active',yes);if(yes)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')})}
window.addEventListener('scroll',onScroll,{passive:true});
$('#year').textContent=new Date().getFullYear();localize();onScroll();
const subject=new URLSearchParams(location.search).get('product');if(subject){$('#enquirySubject').value=subject.slice(0,150);$('#enquiryMessage').value=t('enquiryDefault')+' '+subject.slice(0,150)+'.';if(location.hash==='#contact')requestAnimationFrame(()=>$('#contact').scrollIntoView())}
