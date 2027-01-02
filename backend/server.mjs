import http from 'node:http';
import {enterprise} from './enterprise.mjs';
import {websiteSettings} from './website-settings.mjs';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {DatabaseSync,backup} from 'node:sqlite';
import {fileURLToPath} from 'node:url';
const ROOT=path.dirname(fileURLToPath(import.meta.url)), PUBLIC=path.resolve(ROOT,'..'), DATA=process.env.RUHEE_DATA_DIR||path.join(ROOT,'private-data');
fs.mkdirSync(DATA,{recursive:true,mode:0o700});
const db=new DatabaseSync(path.join(DATA,'ruhee.sqlite'));
db.exec("PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS requests(reference TEXT PRIMARY KEY, code_hash TEXT NOT NULL, payload TEXT NOT NULL, status TEXT NOT NULL, updated TEXT NOT NULL); CREATE TABLE IF NOT EXISTS catalogue(id TEXT PRIMARY KEY, metadata TEXT NOT NULL); CREATE TABLE IF NOT EXISTS audit(id INTEGER PRIMARY KEY, at TEXT, action TEXT, target TEXT);");
const source=fs.readFileSync(path.join(PUBLIC,'products.html'),'utf8');
const base=JSON.parse(source.match(/<script[^>]*id="siteData"[^>]*>([\s\S]*?)<\/script>/)[1]).products;
const validIds=new Set(base.map(x=>x.id));
const states=['received','reviewing','quoted','fulfilled','closed'];
const sessions=new Map(), attempts=new Map();
const adminPassword=process.env.RUHEE_ADMIN_PASSWORD||'';
const secure=process.env.RUHEE_HTTPS==='1';
if(process.env.NODE_ENV==='production'&&(!secure||adminPassword.length<12||!process.env.RUHEE_OWNER_TOTP))throw Error('Production requires HTTPS, a strong owner password and owner TOTP.');
const pepper=crypto.randomBytes(32), adminHash=crypto.scryptSync(adminPassword,pepper,64);
const now=()=>new Date().toISOString(), hash=v=>crypto.createHash('sha256').update(v).digest('hex');
function limit(key,n,ms){const t=Date.now();let a=attempts.get(key);if(!a||a.until<t){a={count:0,until:t+ms};attempts.set(key,a)}return ++a.count<=n}
setInterval(()=>{const t=Date.now();for(const [k,v] of attempts)if(v.until<t)attempts.delete(k);for(const [k,v] of sessions)if(v.expires<t)sessions.delete(k)},60000).unref();
const audit=(a,t)=>db.prepare('INSERT INTO audit(at,action,target) VALUES(?,?,?)').run(now(),a,t);
function json(res,status,obj){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(obj))}
function actor(req){const token=(req.headers.cookie||'').match(/(?:^|;\s*)ruhee_admin=([a-f0-9]+)/)?.[1];const a=token&&sessions.get(hash(token));return a&&a.expires>Date.now()&&ent.isStaffActive(a)?{user:a.user,role:a.role}:null}
function sameOrigin(req){const origin=req.headers.origin;if(!origin)return req.headers['sec-fetch-site']!=='cross-site';try{return new URL(origin).host===req.headers.host}catch{return false}}
function validateText(v,max,min=0){return typeof v==='string'&&v.trim().length>=min&&v.length<=max}
async function body(req,max=30000){let raw='',size=0;for await(const c of req){size+=c.length;if(size>max)throw Error('large');raw+=c}return JSON.parse(raw)}
function cookie(res,token,seconds){res.setHeader('Set-Cookie','ruhee_admin='+token+'; Path=/api; HttpOnly; SameSite=Strict; Max-Age='+seconds+(secure?'; Secure':''))}
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.webmanifest':'application/manifest+json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.xml':'application/xml','.txt':'text/plain; charset=utf-8'};
const ent=enterprise({db,DATA,PUBLIC,base,validIds,now,hash,audit,json,body,validateText});
const settings=websiteSettings({db,DATA,PUBLIC,json,body,audit});
db.exec('CREATE TABLE IF NOT EXISTS owner_auth(singleton INTEGER PRIMARY KEY CHECK(singleton=1),last_step INTEGER NOT NULL); INSERT OR IGNORE INTO owner_auth VALUES(1,-1);');
const server=http.createServer(async(req,res)=>{
res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','strict-origin-when-cross-origin');res.setHeader('X-Frame-Options','DENY');res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=()');if(secure)res.setHeader('Strict-Transport-Security','max-age=31536000');res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self' mailto:; worker-src 'self'");
try{const u=new URL(req.url,'http://localhost'), p=u.pathname, method=req.method, ip=req.socket.remoteAddress;
if(p.startsWith('/api/')){
 if(method!=='GET'&&!sameOrigin(req))return json(res,403,{error:'origin'});
 if(p==='/api/health'&&method==='GET')return json(res,200,{service:'ruhee5',version:'5.2',adminConfigured:adminPassword.length>=12});
 if(p==='/api/catalogue'&&method==='GET')return json(res,200,ent.publicProducts());
 if(p==='/api/requests'&&method==='POST'){
 if(!limit(ip+':request',10,3600000))return json(res,429,{error:'rate'});
 const b=await body(req);
 if(!validateText(b.name,150,2)||!validateText(b.company,150,2)||!validateText(b.email,150,3)||!/^\S+@\S+\.\S+$/.test(b.email)||!validateText(b.message||'',1000)||!Array.isArray(b.items)||!b.items.length||b.items.length>100||!b.items.every(x=>ent.catalogue().some(p=>p.id===x.id)&&Number.isInteger(x.quantity)&&x.quantity>=1&&x.quantity<=10000)||new Set(b.items.map(x=>x.id)).size!==b.items.length)return json(res,400,{error:'invalid request'});
 const reference='RP-'+crypto.randomBytes(6).toString('hex').toUpperCase(),code=crypto.randomBytes(16).toString('hex');
 db.prepare('INSERT INTO requests VALUES(?,?,?,?,?)').run(reference,hash(code),JSON.stringify({name:b.name.trim(),company:b.company.trim(),email:b.email.trim(),message:(b.message||'').trim(),items:b.items}), 'received',now());audit('request_received',reference);ent.queue('request_received',reference);
 return json(res,201,{reference,code});
 }
 if(p==='/api/track'&&method==='POST'){if(!limit(ip+':track',60,3600000))return json(res,429,{error:'rate'});const b=await body(req);if(!validateText(b.reference,30,1)||!validateText(b.code,50,1))return json(res,400,{error:'invalid'});const r=db.prepare('SELECT code_hash,status,updated FROM requests WHERE reference=?').get(b.reference.trim().toUpperCase());if(!r||!crypto.timingSafeEqual(Buffer.from(r.code_hash),Buffer.from(hash(b.code.trim()))))return json(res,404,{error:'not found'});return json(res,200,{status:r.status,updated:r.updated,...ent.trackDetails(b.reference.trim().toUpperCase())})}
 if(p==='/api/admin/login'&&method==='POST'){
 if(!limit(ip+':login',8,900000))return json(res,429,{error:'Try later'});const b=await body(req);let a=null;
 if((!b.username||b.username==='owner')&&adminPassword.length>=12&&validateText(b.password,200,1)&&crypto.timingSafeEqual(adminHash,crypto.scryptSync(b.password,pepper,64))){if(process.env.RUHEE_OWNER_TOTP){const step=ent.verifyOTP(process.env.RUHEE_OWNER_TOTP,b.code,db.prepare('SELECT last_step FROM owner_auth WHERE singleton=1').get().last_step);if(step>=0){db.prepare('UPDATE owner_auth SET last_step=? WHERE singleton=1').run(step);a={user:'owner',role:'admin'}}}else a={user:'owner',role:'admin'}}
 else if(typeof b.username==='string')a=ent.loginStaff(b.username,b.password,b.code);
 if(!a)return json(res,401,{error:'Invalid credentials or authenticator code'});const token=crypto.randomBytes(32).toString('hex');sessions.set(hash(token),{...a,expires:Date.now()+3600000});cookie(res,token,3600);audit('login',a.user);return json(res,200,a)
 }
 if(['/api/partner','/api/partner-track','/api/inquiry'].includes(p)&&method==='POST'&&!limit(ip+':'+p,20,3600000))return json(res,429,{error:'rate'});
 if(await settings.route(req,res,p,method,actor(req)))return;
 if(await ent.route(req,res,p,method,actor(req)))return;
 const a=actor(req);if(!a)return json(res,401,{error:'Sign in required'});
 if(p!=='/api/admin/logout'&&a.role!=='admin'&&!(a.role==='sales'&&p==='/api/admin/requests'))return json(res,403,{error:'Role not authorized'});
 if(p==='/api/admin/logout'&&method==='POST'){const token=(req.headers.cookie||'').match(/ruhee_admin=([a-f0-9]+)/)?.[1];if(token)sessions.delete(hash(token));cookie(res,'',0);return json(res,200,{ok:true})}
 if(p==='/api/admin/requests'&&method==='GET')return json(res,200,db.prepare('SELECT reference,payload,status,updated FROM requests ORDER BY updated DESC LIMIT 500').all().map(r=>({...r,payload:JSON.parse(r.payload)})));
 if(p==='/api/admin/requests'&&method==='POST'){const b=await body(req);if(!validateText(b.reference,30,1)||!states.includes(b.status))return json(res,400,{error:'invalid'});const r=db.prepare('UPDATE requests SET status=?,updated=? WHERE reference=?').run(b.status,now(),b.reference);if(!r.changes)return json(res,404,{error:'not found'});audit('request_status:'+b.status,b.reference);ent.queue('request_status',b.reference,{status:b.status});return json(res,200,{ok:true})}
 if(p==='/api/admin/catalogue'&&method==='GET')return json(res,200,ent.allProducts());
 if(p==='/api/admin/catalogue'&&method==='POST'){const b=await body(req);if(!validIds.has(b.id)||!['unknown','available','unavailable'].includes(b.stock))return json(res,400,{error:'invalid'});const m={id:b.id,stock:b.stock};for(const k of ['manufacturer','origin','packSize','dosageForm']){if(!validateText(b[k]||'',150))return json(res,400,{error:'invalid'});m[k]=(b[k]||'').trim()}db.prepare('INSERT INTO catalogue VALUES(?,?) ON CONFLICT(id) DO UPDATE SET metadata=excluded.metadata').run(b.id,JSON.stringify(m));const pp=ent.allProducts().find(p=>p.id===b.id);if(pp){delete pp.archived;db.prepare('UPDATE products SET record=? WHERE id=?').run(JSON.stringify({...pp,...m}),b.id)}audit('catalogue_updated',b.id);return json(res,200,{ok:true})}
 if(p==='/api/admin/audit'&&method==='GET')return json(res,200,db.prepare('SELECT at,action,target FROM audit ORDER BY id DESC LIMIT 100').all());
 if(p==='/api/admin/backup'&&method==='POST'){const name='backup-'+Date.now()+'.sqlite';await backup(db,path.join(DATA,name));audit('backup_created',name);return json(res,200,{file:name})}
 return json(res,404,{error:'not found'});
}
if(method!=='GET'&&method!=='HEAD')return json(res,405,{error:'method'});if(ent.handleMedia(req,res,p))return;const pm=p.match(/^\/product-([a-z0-9-]+)\.html$/);if(pm){const pp=ent.catalogue().find(x=>x.id===pm[1]);if(!pp)return json(res,404,{error:'Product unavailable'});const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-cache'});if(method==='HEAD')return res.end();return res.end('<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(pp.name)+' | '+esc(settings.publicConfig().brandName)+'</title><link rel="stylesheet" href="/style.css"><link rel="stylesheet" href="/corporate.css?v=8"></head><body><header></header><main class="section container"><p class="eyebrow">Catalogue / Catalogue</p><h1>'+esc(pp.name)+'</h1><div class="v5-grid">'+pp.photos.map(x=>'<img src="/'+esc(x.replace(/^\//,''))+'" alt="'+esc(pp.name)+'" loading="lazy">').join('')+'</div><p class="disclaimer">Veuillez confirmer les informations et la disponibilité auprès de Ruhee Pharma.</p><a class="button" href="/products.html#product/'+esc(pp.id)+'">Fiche interactive / Product details</a> <a class="button secondary" href="/index.html#contact">Contact</a></main><script src="/product-live.js"></script></body></html>')}
const relative=decodeURIComponent(p==='/'?'/index.html':p==='/app/'?'/app/index.html':p).replace(/^\/+/,''), file=path.resolve(PUBLIC,relative);
const allowed=/^(?:corporate-(?:about|brands|quality|distribution|news|careers|partners)\.html|index\.html|products\.html|admin\.html|offline\.html|app\/(?:corporate-(?:about|brands|quality|distribution|news|careers|partners)\.html|index\.html|products\.html|bootstrap\.js|sw\.js)|(?:product-live|corporate-data|home-split|app-1|app-2|public-enterprise|glass-nav|site-customization|hero-slider|admin-enterprise|admin-customization|ruhee-api-config|ruhee-api-client|sw|pwa|pwa-layout|ux7|corporate|hero-families|contact-motion|v6-ui|premium-ui)\.js|(?:style|split|enterprise|glass-nav|pwa|ux7|corporate|contact-motion|v6-ui|premium-ui)\.css|manifest\.webmanifest|robots\.txt|sitemap\.xml|assets\/[a-zA-Z0-9_.-]+)$/;
if(!allowed.test(relative))return json(res,404,{error:'not found'});if(!file.startsWith(PUBLIC+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return json(res,404,{error:'not found'});res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':p.includes('/assets/')?'public, max-age=31536000, immutable':'no-cache'});if(method==='HEAD')return res.end();fs.createReadStream(file).pipe(res);
}catch(e){console.error('Request failed:',e.message);if(!res.headersSent)json(res,400,{error:'Request could not be processed'});else res.end()}});
server.listen(Number(process.env.PORT||8080),process.env.HOST||'127.0.0.1',()=>console.log('Ruhee Pharma 5.2 on http://'+(process.env.HOST||'127.0.0.1')+':'+(process.env.PORT||8080)));
