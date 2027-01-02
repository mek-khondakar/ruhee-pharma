/* Public, published settings only. Static deployments retain their original design. */
(() => {
  'use strict';
  if(location.protocol==='file:')return;
  const home=document.body.classList.contains('corporate-home');
  const api=async p=>{const r=await window.RuheeBackend.request('/api/'+p,{cache:'no-store'});if(!r.ok)throw Error('Backend unavailable');return r.json()};
  const text=(s,v)=>document.querySelectorAll(s).forEach(e=>e.textContent=v);
  let publications=[],catalogue=null;
  const previousLocalize=localize;
  function apply(c){
    window.RuheeSite=c;
    Object.assign(dictionary.fr,c.copy.fr);Object.assign(dictionary.en,c.copy.en);
    const root=document.documentElement;
    root.style.setProperty('--radius',c.radius+'px');
    function appearance(){
      const dark=root.dataset.theme==='dark';
      root.style.setProperty('--brand',dark?c.darkBrandColor:c.brandColor);
      root.style.setProperty('--brand-ink',dark?c.darkBrandColor:c.brandColor);
      root.style.setProperty('--navy',dark?'#04111d':c.navyColor);
    }
    new MutationObserver(appearance).observe(root,{attributes:true,attributeFilter:['data-theme']});
    appearance();
    function branding(){
      document.title=document.title.replaceAll('Ruhee Pharma',c.brandName);
      text('[data-site-name]',c.brandName);text('[data-site-address]',c.address);
      document.querySelectorAll('img[src="assets/logo.png"],img[data-site-logo]').forEach(img=>{img.dataset.siteLogo='';img.src=c.logo;img.alt=c.brandName});
      document.querySelectorAll('.hero-art .scene').forEach(img=>img.src=c.heroImage);
      document.querySelector('.header .logo')?.setAttribute('aria-label',c.brandName);
      document.querySelectorAll('a[href^="mailto:"]').forEach(a=>{if(a.closest('#contact,.footer')){a.href='mailto:'+c.email;a.textContent=c.email}});
      document.querySelectorAll('a[href^="tel:"]').forEach(a=>{a.href='tel:'+c.phone.replace(/[^+0-9]/g,'');a.textContent=c.phone});
      document.querySelectorAll('a[href^="https://wa.me/"]').forEach(a=>{a.href='https://wa.me/'+c.whatsapp});
      document.querySelectorAll('#contact a[data-i="map"]').forEach(a=>a.href='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(c.address));
      if(home)for(const [id,enabled] of Object.entries(c.sections)){
        const section=document.getElementById(id);if(section)section.hidden=!enabled;
        document.querySelectorAll('#navlinks a[href="#'+id+'"]').forEach(a=>a.hidden=!enabled);
      }
    }
    function showPublications(){
      const container=document.getElementById('publicContent');if(!home||!container||!publications.length)return;
      container.closest("article").hidden=false;container.replaceChildren(...publications.map(p=>{
        const article=document.createElement('article');article.className='v5-panel';
        const h=document.createElement('h3'),body=document.createElement('p');h.textContent=lang==='fr'?(p.titleFr||'').replace(/^\[\w+\] /,''):p.titleEn.replace(/^\[\w+\] /,'');body.textContent=lang==='fr'?p.bodyFr:p.bodyEn;article.append(h,body);return article;
      }));
    }
    localize=function(){previousLocalize();branding();appearance();showPublications()};
    localize();
    if(home)window.RuheeHero?.apply(c.heroSlider,catalogue||undefined);
  }
  api('website').then(async ({config})=>{
    if(!config||!config.copy)return;
    if(home){
      const [full,pubs]=await Promise.all([api('catalogue-full').catch(()=>null),api('content').catch(()=>[])]);if(full){
      const grid=document.getElementById('categoryGrid'),template=grid.querySelector('[data-category-index]');
      const original=[...grid.querySelectorAll('[data-category-index]')];
      catsFr.splice(0,catsFr.length,...full.categories.map(c=>c.fr));catsEn.splice(0,catsEn.length,...full.categories.map(c=>c.en));
      counts.splice(0,counts.length,...full.categories.map(c=>full.products.filter(p=>p.category===c.idx).length));
      grid.replaceChildren(...full.categories.map((c,i)=>{
        const a=(original[i]||template).cloneNode(true);
        a.dataset.categoryIndex=String(i);if(!original[i])a.href='products.html?category='+i;return a
      }));
      document.getElementById('totalProducts').textContent=full.products.length;
      document.querySelector('.stats .stat:nth-child(2) strong').textContent=counts.filter(Boolean).length;
      catalogue=full.products;}publications=pubs;window.dispatchEvent(new CustomEvent('ruhee8',{detail:{items:catalogue,posts:pubs}}));
      for(const [id,action] of [['partnerReg6','register'],['partnerTrack6','partnerTrack'],['inquiry6','inquiry']]){
        const b=document.getElementById(id);if(b)b.onclick=()=>location.assign('products.html?action='+action);
      }
    }
    apply(config);
  }).catch(()=>{});
})();

