/* Public website PWA. No admin pages, authentication, API responses or POSTs cached. */
const CACHE='ruhee62-public-v628-pwa';
const ROOT=new URL('./',self.location.href);
const PREFIX=ROOT.pathname;
const SHELL=['index.html','products.html','offline.html','manifest.webmanifest','pwa.css?v=2','pwa.js?v=2','pwa-layout.js?v=2','style.css?v=6.2.6','split.css?v=6.2.0','glass-nav.css?v=6.2.4','contact-motion.css?v=6.2.0','v6-ui.css?v=6.2.0','premium-ui.css?v=6.2.0','premium-ui.css?v=6.2.2','ruhee-api-config.js?v=6.2.0','ruhee-api-client.js?v=6.2.0','home-split.js?v=6.2.0','app-1.js?v=6.2.0','app-2.js?v=6.2.0','public-enterprise.js?v=6.2.0','glass-nav.js?v=6.2.5','hero-families.js?v=6.2.0','hero-slider.js?v=6.2.0','site-customization.js?v=6.2.0','contact-motion.js?v=6.2.0','v6-ui.js?v=6.2.1','premium-ui.js?v=6.2.0','premium-ui.js?v=6.2.1','assets/logo.png','assets/app-icon-192.png','assets/app-icon-512.png','assets/app-icon-maskable.png','assets/apple-touch-icon.png','assets/ruhee-team-hd.webp','assets/ruhee-distribution-hd.webp','assets/scene-3.webp','assets/warehouse-illustration.webp',...['runate','rucef','ke-cort','eye-drops','amcar','sitamet'].map(x=>'assets/hero-family-'+x+'.webp')];
const shellURLs=SHELL.map(x=>new URL(x,ROOT).href);
const shellPaths=new Set(shellURLs.map(x=>new URL(x).pathname));
const offlineClients=new Set();
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(shellURLs))));
// Do not forcibly replace an open version: activate when old clients close, or after explicit update.
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>(key.startsWith('ruhee51-live-')||key.startsWith('ruhee62-public-'))&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener('message',event=>{
 const source=event.source;
 if(!source?.url||!source.url.startsWith(ROOT.href))return;
 if(event.data?.type==='RUHEE_ACTIVATE')event.waitUntil(self.skipWaiting());
 if(event.data?.type==='RUHEE_STATUS'&&offlineClients.has(source.id))source.postMessage({type:'RUHEE_OFFLINE'});
});
function eligible(request,url){
 if(request.method!=='GET'||url.origin!==ROOT.origin||!url.pathname.startsWith(PREFIX))return false;
 const path=url.pathname.slice(PREFIX.length);
 if(path.startsWith('assets/'))return !url.search && /\.(?:png|jpe?g|webp|svg|ico|woff2?|avif)$/i.test(path);
 if(path===''||path==='index.html'||path==='products.html')return request.mode==='navigate'||!url.search;
 if(/^product-[a-z0-9-]+\.html$/.test(path))return request.mode==='navigate';
 return shellPaths.has(url.pathname)&&shellURLs.includes(url.href);
}
function navigationFallback(cache,url){
 const path=url.pathname.slice(PREFIX.length);
 if(path===''||path==='index.html')return cache.match(new URL('index.html',ROOT).href);
 if(path==='products.html')return cache.match(new URL('products.html',ROOT).href);
 return cache.match(new URL('offline.html',ROOT).href);
}
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url);
 if(!eligible(request,url))return;
 event.respondWith((async()=>{
   const cache=await caches.open(CACHE);
   try{
     const response=await fetch(request);
     if(response.ok&&response.type!=='opaque'&&!response.headers.get('cache-control')?.includes('no-store')){
       // Cache only generic page shells, not arbitrary query-string navigation or private content.
       const isNav=request.mode==='navigate';
       const isGeneric=url.pathname===PREFIX||url.pathname===PREFIX+'index.html'||url.pathname===PREFIX+'products.html';
       if(!isNav||isGeneric&&!url.search||/^product-[a-z0-9-]+\.html$/.test(url.pathname.slice(PREFIX.length))&&!url.search){
         try{await cache.put(request,response.clone())}catch{}
       }
     }
     return response;
   }catch{
     const id=event.resultingClientId||event.clientId;
     if(id){if(offlineClients.size>100)offlineClients.clear();offlineClients.add(id);const client=await self.clients.get(id);client?.postMessage({type:'RUHEE_OFFLINE'})}
     const hit=await cache.match(request);if(hit)return hit;
     if(request.mode==='navigate')return await navigationFallback(cache,url)||new Response('Offline. Please reconnect.',{status:503,headers:{'Content-Type':'text/plain;charset=utf-8'}});
     return Response.error();
   }
 })());
});
