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
