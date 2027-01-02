/* Keep existing indexed product URLs up to date with the published catalogue. */
(async()=>{
 if(!window.RuheeBackend?.hosted)return;
 const id=location.pathname.match(/\/product-([a-z0-9-]+)\.html$/)?.[1];
 if(!id)return;
 try{
  const [catalogue,website]=await Promise.all(['/api/catalogue-full','/api/website'].map(async url=>{const r=await window.RuheeBackend.request(url);if(!r.ok)throw Error();return r.json()}));
  const p=catalogue.products.find(x=>x.id===id),name=website.config.brandName;
  const title=document.querySelector('main h1'),grid=document.querySelector('main .v5-grid'),brand=document.querySelector('header a[href="index.html"]');
  if(brand)brand.textContent=name;
  if(!p){title.textContent='Produit indisponible / Product unavailable';grid.replaceChildren();document.querySelector('main .section-head .button')?.setAttribute('href','products.html');document.querySelector('meta[name="robots"]')?.remove();const robot=document.createElement('meta');robot.name='robots';robot.content='noindex';document.head.append(robot);return}
  document.title=p.name+' | '+name;title.textContent=p.name;
  const category=catalogue.categories.find(c=>c.idx===p.category);if(category)document.querySelector('main .eyebrow').textContent=category.fr+' / '+category.en;
  grid.replaceChildren(...p.photos.map(src=>{const img=document.createElement('img');img.src=src;img.alt=p.name+' — emballage';img.loading='lazy';img.style.cssText='width:100%;object-fit:contain;max-height:400px;background:white;border-radius:14px';return img}));
 }catch{/* Preserve the offline original catalogue. */}
})();

(()=>{
 const q=s=>document.querySelector(s),doc=document.documentElement;
 const read=(k,f)=>{try{return localStorage.getItem('ruhee4-'+k)||f}catch{return f}};
 const save=(k,v)=>{try{localStorage.setItem('ruhee4-'+k,v)}catch{}};
 let lang=read('lang',navigator.language.startsWith('en')?'en':'fr');
 let theme=read('theme','system');if(!['light','dark'].includes(theme))theme=matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light';
 const cat=q('.eyebrow').textContent.split(' / '),name=q('h1').textContent;
 const header=q('header');header.className='corp-bar';
 header.innerHTML='<nav class="corp-shell corp-nav"><a href="index.html"><img src="assets/logo.png" alt="Ruhee Pharma"></a><div><button id="lng81"></button> <button id="dark81"></button></div></nav>';
 const line=document.createElement('nav');line.className='corp-breadcrumb';q('main').prepend(line);
 function draw(){
  doc.lang=lang;doc.dataset.theme=theme;
  const en=lang==='en';
  line.innerHTML='<a href="products.html">'+(en?'Products':'Produits')+'</a> / <a href="corporate-brands.html">'+(en?'Brand families':'Gammes')+'</a>';
  q('#lng81').textContent=en?'FR':'EN';q('#dark81').textContent=theme==='dark'?'☀':'☾';
  q('#dark81').ariaLabel=en?'Change theme':'Changer le thème';
  q('.eyebrow').textContent=cat[en?1:0]||cat[0];
  q('main .button').textContent=en?'View product details →':'Voir la fiche produit →';
  q('.disclaimer').textContent=en?'Verify the packaging and approved information. Confirm availability with our team.':"Vérifiez l’emballage et les informations approuvées. Confirmez la disponibilité avec notre équipe.";
  q('main .secondary').textContent=en?'Request information':'Demander des informations';
  document.querySelectorAll('main img').forEach(i=>i.alt=name);
 }
 q('#lng81').onclick=()=>{lang=lang==='fr'?'en':'fr';save('lang',lang);draw()};
 q('#dark81').onclick=()=>{theme=theme==='dark'?'light':'dark';save('theme',theme);draw()};draw();
})();
