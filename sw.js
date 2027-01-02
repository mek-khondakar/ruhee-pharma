/* Shared website/app worker. The app has its own scope and reads the same public source.
   Do not cache authentication, API responses, staff pages, or user submissions. */
const IS_APP=new URL(self.location.href).pathname.endsWith('/app/sw.js');
const ROOT=new URL(IS_APP?'../':'./',self.location.href), APP=new URL('app/',ROOT);
const PREFIX=ROOT.pathname, APP_PREFIX=APP.pathname;
const CACHE=IS_APP?'ruhee63-app-v811':'ruhee62-public-v811';
const PHOTOS=["assets/product-allerdine-1.webp","assets/product-amcar-10-1.webp","assets/product-amcar-5-1.webp","assets/product-amcar-p-1.webp","assets/product-amcar-t-1.webp","assets/product-clavumox-1-2-g-1.webp","assets/product-clavumox-1000-mg-1.webp","assets/product-clavumox-457-mg-1.webp","assets/product-clavumox-625-mg-1.webp","assets/product-dapamet-1.webp","assets/product-fixe-200-1.webp","assets/product-fixe-400-1.webp","assets/product-flodex-1.webp","assets/product-flox-1.webp","assets/product-glimimet-1.webp","assets/product-ke-cort-40-mg-ml-1.webp","assets/product-ke-cort-80-mg-2-ml-1.webp","assets/product-met-500-1.webp","assets/product-norplaq-75-1.webp","assets/product-prednicort-1.webp","assets/product-robo-plus-1.webp","assets/product-rosopt-1.webp","assets/product-rucef-1-g-1.webp","assets/product-rucef-1-g-2.webp","assets/product-rucef-1-g-3.webp","assets/product-rucef-s-1-5-g-1.webp","assets/product-rucef-s-1-5-g-2.webp","assets/product-rucef-s-1-5-g-3.webp","assets/product-rucef-s-750-mg-1.webp","assets/product-rucef-s-750-mg-2.webp","assets/product-rucef-s-750-mg-3.webp","assets/product-rumelol-1.webp","assets/product-runate-120-mg-1.jpg","assets/product-runate-150-mg-1.jpg","assets/product-runate-180-mg-1.jpg","assets/product-runate-240-mg-1.jpg","assets/product-runate-30-mg-1.jpg","assets/product-runate-60-mg-1.jpg","assets/product-runate-90-mg-1.jpg","assets/product-runather-dp-1.webp","assets/product-runather-junior-1.webp","assets/product-sitamet-1.webp","assets/product-tropine-1.webp","assets/product-xalanop-1.webp","assets/product-xtra-cool-40-1.webp"];
const DETAILS=['product-rucef-s-1-5-g.html','product-rucef-1-g.html','product-rucef-s-750-mg.html','product-clavumox-1-2-g.html','product-clavumox-625-mg.html','product-clavumox-1000-mg.html','product-clavumox-457-mg.html','product-runate-30-mg.html','product-runate-60-mg.html','product-runate-90-mg.html','product-runate-120-mg.html','product-runate-150-mg.html','product-runate-180-mg.html','product-runate-240-mg.html','product-allerdine.html','product-flodex.html','product-flox.html','product-prednicort.html','product-rosopt.html','product-rumelol.html','product-tropine.html','product-xalanop.html','product-ke-cort-40-mg-ml.html','product-ke-cort-80-mg-2-ml.html','product-dapamet.html','product-sitamet.html','product-glimimet.html','product-met-500.html','product-amcar-t.html','product-amcar-p.html','product-amcar-5.html','product-amcar-10.html','product-norplaq-75.html','product-fixe-200.html','product-fixe-400.html','product-xtra-cool-40.html','product-robo-plus.html','product-runather-dp.html','product-runather-junior.html',];
const SHELL=['product-live.js','style.css','ruhee-api-config.js','ruhee-api-client.js','corporate-about.html','corporate-brands.html','corporate-quality.html','corporate-distribution.html','corporate-news.html','corporate-careers.html','corporate-partners.html','corporate-data.js?v=8','corporate.js?v=8','corporate.css?v=8','index.html','products.html','offline.html','ux7.css?v=7.0.1','ux7.js?v=7.0.1','manifest.webmanifest','pwa.css?v=8.1.1','pwa.js?v=3.1.2','pwa-layout.js?v=7.0','style.css?v=6.2.7','split.css?v=6.2.0','glass-nav.css?v=6.2.4','contact-motion.css?v=6.2.0','v6-ui.css?v=6.2.0','premium-ui.css?v=6.2.0','premium-ui.css?v=6.2.2','ruhee-api-config.js?v=6.2.0','ruhee-api-client.js?v=6.2.0','home-split.js?v=6.2.0','app-1.js?v=7.0','app-2.js?v=7.0','public-enterprise.js?v=6.2.0','glass-nav.js?v=6.2.5','hero-families.js?v=6.2.0','hero-slider.js?v=6.2.0','site-customization.js?v=6.2.0','contact-motion.js?v=7.0','v6-ui.js?v=6.2.1','premium-ui.js?v=6.2.0','premium-ui.js?v=6.2.1','assets/logo.png','assets/app-icon-192.png','assets/app-icon-512.png','assets/app-icon-maskable.png','assets/apple-touch-icon.png','assets/ruhee-team-hd.webp','assets/ruhee-distribution-hd.webp','assets/scene-3.webp','assets/warehouse-illustration.webp',...['runate','rucef','ke-cort','eye-drops','amcar','sitamet'].map(x=>'assets/hero-family-'+x+'.webp')];
const shellURLs=SHELL.map(x=>new URL(x,ROOT).href), shellPaths=new Set(shellURLs.map(x=>new URL(x).pathname));
const offlineClients=new Set();
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(async cache=>{await cache.addAll(shellURLs);await Promise.allSettled(DETAILS.map(p=>cache.add(new URL(p,ROOT).href)))})));
// Carry forward downloaded catalogue images from the preceding scoped cache.
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const keys=await caches.keys();
 const previous=IS_APP?['ruhee63-app-v810','ruhee63-app-v703','ruhee63-app-v702','ruhee63-app-v701']:['ruhee62-public-v810','ruhee62-public-v703','ruhee62-public-v702','ruhee62-public-v701'];
 for(const key of previous.filter(k=>keys.includes(k))){
  const [old,next]=await Promise.all([caches.open(key),caches.open(CACHE)]);
  for(const path of PHOTOS){
   const url=new URL(path,ROOT).href;
   try{const image=await old.match(url);if(image&&!await next.match(url))await next.put(url,image)}catch{}
  }
 }
 await Promise.all(keys.filter(key=>key!==CACHE&&(IS_APP?key.startsWith('ruhee63-app-'):(key.startsWith('ruhee51-live-')||key.startsWith('ruhee62-public-')))).map(key=>caches.delete(key)));
 await self.clients.claim();
})()));
self.addEventListener('message',event=>{
 const source=event.source;
 if(!source?.url||!source.url.startsWith(IS_APP?APP.href:ROOT.href))return;
 if(event.data?.type==='RUHEE_CACHE_CATALOGUE')event.waitUntil(cacheCatalogue(source));
 if(event.data?.type==='RUHEE_ACTIVATE')event.waitUntil(self.skipWaiting());
 if(event.data?.type==='RUHEE_STATUS'&&offlineClients.has(source.id))source.postMessage({type:'RUHEE_OFFLINE'});
});
let caching=null;
async function cacheCatalogue(source){
 const send=(done,total,finished)=>source.postMessage({type:'RUHEE_CACHE_PROGRESS',done,total,finished});
 if(caching){await caching.catch(()=>{});const cache=await caches.open(CACHE);let done=0;for(const path of PHOTOS)if(await cache.match(new URL(path,ROOT).href))done++;send(done,PHOTOS.length,true);return}
 caching=(async()=>{const cache=await caches.open(CACHE);let done=0;for(let i=0;i<PHOTOS.length;i+=5){await Promise.all(PHOTOS.slice(i,i+5).map(async path=>{const key=new URL(path,ROOT).href;try{if(!await cache.match(key)){const response=await fetch(key);if(!response.ok||!/^image\//i.test(response.headers.get('Content-Type')||'')||response.headers.get('cache-control')?.includes('no-store'))return;await cache.put(key,response)}done++}catch{}}));send(done,PHOTOS.length,false)}send(done,PHOTOS.length,true)})();
 try{await caching}catch{send(0,PHOTOS.length,true)}finally{caching=null}
}
const isProduct=path=>/^product-[a-z0-9-]+\.html$/.test(path);
const isPage=path=>['corporate-about.html','corporate-brands.html','corporate-quality.html','corporate-distribution.html','corporate-news.html','corporate-careers.html','corporate-partners.html','','index.html','products.html','offline.html'].includes(path)||isProduct(path);
const isAsset=path=>path.startsWith('assets/')&&/\.(?:png|jpe?g|webp|svg|ico|woff2?|avif)$/i.test(path);
function route(request,url){
 if(request.method!=='GET'||url.origin!==ROOT.origin||!url.pathname.startsWith(PREFIX))return null;
 const inApp=url.pathname.startsWith(APP_PREFIX);
 if(inApp&&!IS_APP)return null;
 if(IS_APP&&!inApp&&request.mode==='navigate')return null; // public link remains outside app navigation
 const path=url.pathname.slice((inApp?APP_PREFIX:PREFIX).length);
 const mapped=new URL(path||'index.html',ROOT);mapped.search=url.search;
 const navigation=request.mode==='navigate';
 if(isPage(path)&&(navigation||(!inApp&&!url.search)))return {mapped,path,navigation,transform:inApp&&navigation,proxied:inApp};
 if(isAsset(path)&&(inApp||!url.search))return {mapped,path,navigation:false,transform:false,proxied:inApp};
 if(shellPaths.has(mapped.pathname)&&(inApp||shellURLs.includes(mapped.href)))return {mapped,path,navigation:false,transform:false,proxied:inApp};
 // A static product detail page can load this shared public script.
 if(inApp&&['product-live.js','translations.js'].includes(path))return {mapped,path,navigation:false,transform:false,proxied:true};
 return null;
}
async function forApp(response){
 if(!response||!response.ok)return response;
 const type=response.headers.get('Content-Type')||'';
 if(!/text\/html/i.test(type))return response;
 let html=await response.text();
 html=html.replace(/<html\b/i,'<html data-rp-app-path="true"')
  .replace(/<link\b[^>]*\brel=["']manifest["'][^>]*>/gi,'')
  .replace(/<meta\b[^>]*\bname=["']robots["'][^>]*>/gi,'')
  .replace(/<head\b[^>]*>/i,m=>m+'<meta name="robots" content="noindex,follow"><link rel="manifest" href="../manifest.webmanifest">')
  .replace(/href="admin\.html"/g,'href="../admin.html" target="_blank" rel="noopener"');
 return new Response(html,{status:response.status,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}});
}
function navigationFallback(cache,path){
 const file=path===''||path==='index.html'?'index.html':path==='products.html'?'products.html':'offline.html';
 return cache.match(new URL(file,ROOT).href);
}
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url),r=route(request,url);
 if(!r)return;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE),key=r.mapped.href;
  const render=response=>r.transform?forApp(response):response;
  try{
   // App paths are virtual aliases for public files, not duplicate content.
   const response=await fetch(r.proxied?r.mapped.href:request);
   if(response.ok&&r.navigation){const id=event.resultingClientId||event.clientId;if(id)offlineClients.delete(id)}
   if(response.ok&&response.type!=='opaque'&&!response.headers.get('cache-control')?.includes('no-store')){
    const safe=r.navigation?!url.search:!url.search||shellURLs.includes(key);
    if(safe)try{await cache.put(key,response.clone())}catch{}
   }
   return await render(response);
  }catch{
   const id=event.resultingClientId||event.clientId;
   if(id){if(offlineClients.size>100)offlineClients.clear();offlineClients.add(id);const client=await self.clients.get(id);client?.postMessage({type:'RUHEE_OFFLINE'})}
   const hit=await cache.match(key);if(hit)return await render(hit);
   if(r.navigation)return await render(await navigationFallback(cache,r.path))||new Response('Offline. Please reconnect.',{status:503,headers:{'Content-Type':'text/plain;charset=utf-8'}});
   return Response.error();
  }
 })());
});
