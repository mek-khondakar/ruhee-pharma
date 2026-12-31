/* Public UX: image resilience and optional per-tab draft recovery. No permanent personal storage. */
(()=>{
'use strict';
const root=document.documentElement,fr=()=>root.lang==='fr',tr=(en,other)=>fr()?other:en;
const logo=new URL('assets/logo.png',location.href).href;
const tracked=new WeakMap();
function observeImage(img){
 if(!img.matches('.product-photo img,#detailImage,.rp-cart-line img'))return;
 const source=img.getAttribute('src');if(!source||tracked.get(img)===source)return;
 tracked.set(img,source);
 const holder=img.closest('.product-photo,#galleryImage')||img;
 holder.classList.add('rp7-loading');holder.classList.remove('rp7-unavailable');img.classList.remove('rp7-image-missing');
 const done=()=>holder.classList.remove('rp7-loading');
 const fail=()=>{done();if(img.getAttribute('src')===logo)return;holder.classList.add('rp7-unavailable');holder.dataset.imageStatus=tr('Image unavailable','Image indisponible');img.classList.add('rp7-image-missing');tracked.set(img,logo);img.src=logo};
 img.onload=done;img.onerror=fail;
 if(img.complete){if(img.naturalWidth)done();else fail()}
}
function scanImages(){document.querySelectorAll('.product-photo img,#detailImage,.rp-cart-line img').forEach(observeImage)}
const storeKey='ruhee7-tab-draft-';
const storage={get:key=>{try{return JSON.parse(sessionStorage.getItem(storeKey+key)||'null')}catch{return null}},set:(k,v)=>{try{sessionStorage.setItem(storeKey+k,JSON.stringify(v))}catch{}},clear:k=>{try{sessionStorage.removeItem(storeKey+k)}catch{}}};
const forms=new WeakMap();
function clear(k){storage.clear(k);document.querySelectorAll('[data-rp7-draft="'+k+'"] input').forEach(x=>x.checked=false)}
window.RuheeDrafts={clear};
function setupDraft(form,key){
 if(!form||forms.has(form))return;
 const fields=()=>[...form.querySelectorAll('input:not([type=checkbox]):not([type=hidden]),textarea')].filter(x=>x.name||x.id);
 const id=x=>x.name||x.id;
 const old=storage.get(key);
 const row=document.createElement('div');row.className='rp7-draft';row.dataset.rp7Draft=key;
 const label=document.createElement('label'),check=document.createElement('input'),caption=document.createElement('span'),clearBtn=document.createElement('button');
 check.type='checkbox';check.checked=!!old;
 clearBtn.type='button';clearBtn.className='button secondary small';
 label.append(check,caption);row.append(label,clearBtn);
 const before=form.querySelector('.hero-actions')||form.querySelector('button[type=submit]')?.parentElement;
 if(before&&before!==form)form.insertBefore(row,before.parentElement===form?before:form.lastElementChild);else form.append(row);
 if(old?.values)for(const field of fields())if(!field.value&&typeof old.values[id(field)]==='string')field.value=old.values[id(field)].slice(0,Math.max(0,field.maxLength)||1000);
 function save(){if(!check.checked)return;storage.set(key,{values:Object.fromEntries(fields().map(x=>[id(x),x.value]))})}
 check.onchange=()=>check.checked?save():storage.clear(key);
 clearBtn.onclick=()=>{clear(key);check.checked=false};
 form.addEventListener('input',save);form.addEventListener('change',save);
 form.addEventListener('reset',()=>clear(key));
 const localize=()=>{caption.textContent=tr('Save draft in this tab','Garder le brouillon dans cet onglet');label.title=tr('Keep draft in this tab until closed','Conserver le brouillon dans cet onglet jusqu’à sa fermeture');clearBtn.textContent=tr('Forget draft','Effacer le brouillon');clearBtn.title=tr('Remove the saved draft; keep the current form fields','Supprimer le brouillon enregistré sans effacer les champs actuels');};
 forms.set(form,{localize});localize()
}
function scan(){scanImages();setupDraft(document.querySelector('#enquiryForm'),'contact');setupDraft(document.querySelector('.rp-cart-form'),'quote')}
let queued=false;const schedule=()=>{if(queued)return;queued=true;queueMicrotask(()=>{queued=false;scan()})};
new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['src']});
new MutationObserver(()=>{document.querySelectorAll('#enquiryForm,.rp-cart-form').forEach(f=>forms.get(f)?.localize());document.querySelectorAll('.rp7-unavailable').forEach(x=>x.dataset.imageStatus=tr('Image unavailable','Image indisponible'))}).observe(root,{attributes:true,attributeFilter:['lang']});
scan();
})();
