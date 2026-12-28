const CACHE='ruhee51-live-v3';
const ROOT=new URL('./',self.location.href).pathname;
const SHELL=['./index.html','./products.html','./home-split.js','./split.css','./glass-nav.css','./glass-nav.js','./site-customization.js','./style.css','./app-1.js','./app-2.js','./public-enterprise.js'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('ruhee51-live-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||!u.pathname.startsWith(ROOT)||u.pathname.startsWith(ROOT+'preview-5.1/')||u.pathname.includes('/api/')||u.pathname.includes('admin'))return;e.respondWith(fetch(e.request).then(r=>{if(r.ok){const copy=r.clone();caches.open(CACHE).then(c=>c.put(e.request,copy))}return r}).catch(()=>caches.match(e.request).then(r=>r||(e.request.mode==='navigate'?caches.match(u.pathname.endsWith('products.html')?'./products.html':'./index.html'):Response.error()))))});
