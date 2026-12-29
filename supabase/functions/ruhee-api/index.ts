import {defaults} from './defaults.js';
import {assets} from './assets.js';
import {emailConfig,buildEmails,deliverEmail} from './email.js';
const BASE=Deno.env.get('SUPABASE_URL')||'';
const SERVICE=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')||Object.values(JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS')||'{}'))[0]||'';
const ORIGIN='https://mek-khondakar.github.io';
const enc=encodeURIComponent;
const now=()=>new Date().toISOString();
const hex=b=>Array.from(b,x=>x.toString(16).padStart(2,'0')).join('');
const random=n=>hex(crypto.getRandomValues(new Uint8Array(n)));
const hash=async s=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))));
const str=(s,min,max)=>typeof s==='string'&&s.trim().length>=min&&s.length<=max&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(s);
const email=s=>str(s,3,150)&&/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(s);
const safeId=s=>typeof s==='string'&&/^[a-z0-9][a-z0-9-]{1,78}$/.test(s);
const roles=['admin','sales','inventory','editor'];
const exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
class HttpError extends Error {constructor(status,message){super(message);this.status=status}}
const fail=(status,message)=>{throw new HttpError(status,message)};
const check=(yes,message='Invalid request')=>{if(!yes)fail(400,message)};
const allowed=(a,...r)=>{if(!a)fail(401,'Sign in required');if(a.role!=='admin'&&!r.includes(a.role))fail(403,'Role not authorized')};
const apiHeaders=()=>({apikey:SERVICE,Authorization:'Bearer '+SERVICE,'Content-Type':'application/json'});
async function db(path,method='GET',value,prefer=''){
 const r=await fetch(BASE+'/rest/v1/'+path,{method,headers:{...apiHeaders(),...(prefer?{Prefer:prefer}:{})},...(value===undefined?{}:{body:JSON.stringify(value)})});
 if(!r.ok){console.error('Database request failed',r.status,path.split('?')[0]);fail(503,'Database operation unavailable')}
 if(r.status===204)return null;const raw=await r.text();return raw?JSON.parse(raw):null;
}
const rpc=(name,b)=>db('rpc/'+name,'POST',b);
const list=async(kind)=>{let all=[];for(let offset=0;;offset+=500){const batch=await db('rp_records?kind=eq.'+enc(kind)+'&select=id,record&order=id.asc&limit=500&offset='+offset);all.push(...batch);if(batch.length<500)break;if(offset>=20000)fail(503,'Record limit reached; contact administrator')}return all.map(x=>({id:x.id,...x.record}))};
const get=async(kind,id)=>{const rows=await db('rp_records?kind=eq.'+enc(kind)+'&id=eq.'+enc(id)+'&select=record&limit=1');return rows[0]?.record||null};
const put=(kind,id,record)=>db('rp_records?on_conflict=kind,id','POST',{kind,id,record,updated:now()},'resolution=merge-duplicates,return=minimal');
const insertOnce=async(kind,id,record)=>{const rows=await db('rp_records?on_conflict=kind,id','POST',{kind,id,record,updated:now()},'resolution=ignore-duplicates,return=representation');return Array.isArray(rows)&&rows.length>0};
const audit=(action,target)=>put('audit',crypto.randomUUID(),{at:now(),action,target});
const mailSettings=()=>emailConfig(k=>Deno.env.get(k));
async function dispatchEmail(r){
 const cfg=mailSettings();if(!cfg)return {configured:false,status:'pending'};
 if(!['inquiry_received','request_received'].includes(r.event))return {configured:true,status:'unsupported'};
 const record=await get(r.event==='inquiry_received'?'inquiry':'request',r.reference);
 const names=new Map(r.event==='request_received'?(await products()).map(p=>[p.id,p.name]):[]);
 const messages=buildEmails(r.event,r.reference,record,names,cfg);
 if(!messages.length)return {configured:true,status:'unsupported'};
 const delivery={...(r.delivery||{})},day=Math.floor(Date.now()/86400000),hour=Math.floor(Date.now()/3600000);
 for(const m of messages){
  if(['accepted','unknown','sending'].includes(delivery[m.kind]?.status))continue;
  if(!await rpc('rp_rate',{p_key:'mail:attempt:'+r.id+':'+m.kind,p_bucket:hour,p_max:1}))continue;
  if(!await rpc('rp_rate',{p_key:'mail:daily',p_bucket:day,p_max:250})){delivery[m.kind]={status:'quota'};continue}
  if(m.kind==='customer'&&!await rpc('rp_rate',{p_key:'mail:customer:'+await hash(m.to.toLowerCase()),p_bucket:day,p_max:3})){delivery[m.kind]={status:'rate_limited'};continue}
  delivery[m.kind]={status:'sending',at:now()};await put('outbox',r.id,{...r,delivery,status:'pending'});
  delivery[m.kind]={...await deliverEmail(cfg,m),at:now()};await put('outbox',r.id,{...r,delivery,status:'pending'});
 }
 const status=messages.every(m=>delivery[m.kind]?.status==='accepted')?'accepted':'pending';
 await put('outbox',r.id,{...r,delivery,status});return {configured:true,status};
}
async function queue(event,reference,payload={},once=false){
 const id=once?'submission-'+reference:crypto.randomUUID(),record={id,event,reference,payload,status:'pending',at:now()};if(once){if(!await insertOnce('outbox',id,record))return}else await put('outbox',id,record);
 if(mailSettings()&&['inquiry_received','request_received'].includes(event)){
  const work=dispatchEmail(record).catch(()=>console.error('Email queue dispatch failed'));
  if(typeof EdgeRuntime!=='undefined'&&typeof EdgeRuntime.waitUntil==='function')EdgeRuntime.waitUntil(work);else await work;
 }
}
async function getActor(req){
 const token=req.headers.get('Authorization');
 if(!token||!token.startsWith('Bearer '))return null;
 const r=await fetch(BASE+'/auth/v1/user',{headers:{apikey:SERVICE,Authorization:token}});
 if(!r.ok)return null;
 const u=await r.json();if(!u.id||!u.email_confirmed_at||!email(u.email))return null;
 const staff=await get('staff',u.email.toLowerCase());
 if(!staff?.active||!roles.includes(staff.role))return null;
 return {user:u.email.toLowerCase(),role:staff.role,owner:!!staff.owner};
}
const photo=v=>typeof v==='string'&&(assets.has(v)||v.startsWith(BASE+'/storage/v1/object/public/ruhee-media/')&&/^[a-f0-9]{64}\.(png|jpg|webp)$/.test(v.slice((BASE+'/storage/v1/object/public/ruhee-media/').length)));
const withSlider=v=>({...v,heroSlider:Object.hasOwn(v,"heroSlider")?v.heroSlider:structuredClone(defaults.heroSlider)});
function validSlider(s){return exact(s,['enabled','autoplay','interval','slides'])&&typeof s.enabled==='boolean'&&typeof s.autoplay==='boolean'&&Number.isInteger(s.interval)&&s.interval>=3&&s.interval<=20&&Array.isArray(s.slides)&&s.slides.length>=1&&s.slides.length<=10&&s.slides.every(x=>exact(x,['productId','image'])&&safeId(x.productId)&&photo(x.image))&&new Set(s.slides.map(x=>x.productId)).size===s.slides.length}
function validateConfig(v){
 if(!v||typeof v!=='object'||Array.isArray(v))return false;
 v=withSlider(v);if(!validSlider(v.heroSlider))return false;
 return exact(v,Object.keys(defaults))&&str(v.brandName,1,80)&&str(v.address,1,240)&&str(v.phone,4,40)&&/^\+?[0-9 ()-]+$/.test(v.phone)&&typeof v.whatsapp==='string'&&/^[0-9]{7,15}$/.test(v.whatsapp)&&email(v.email)&&photo(v.logo)&&photo(v.heroImage)&&['brandColor','navyColor','darkBrandColor'].every(k=>typeof v[k]==='string'&&/^#[a-fA-F0-9]{6}$/.test(v[k]))&&Number.isInteger(v.radius)&&v.radius>=4&&v.radius<=32&&exact(v.sections,Object.keys(defaults.sections))&&Object.values(v.sections).every(b=>typeof b==='boolean')&&exact(v.copy,['fr','en'])&&['fr','en'].every(l=>exact(v.copy[l],Object.keys(defaults.copy[l]))&&Object.values(v.copy[l]).every(s=>str(s,1,1800)));
}
async function site(){return (await db('rp_website?singleton=eq.1&select=*'))[0]}
async function siteState(){const r=await site();return {draft:withSlider(r.draft),published:withSlider(r.published),draftRevision:r.draft_revision,publishedRevision:r.published_revision,updated:r.updated,history:await db('rp_revisions?select=revision,at,actor&order=revision.desc&limit=25')}}
async function stock(){const r=await db('rp_stock?select=product,qty,n&limit=10000');return new Map(r.map(x=>[x.product,{qty:Number(x.qty),n:x.n}]))}
async function products(isPublic=false){const [p,q]=await Promise.all([list('product'),stock()]);return p.filter(x=>!isPublic||!x.archived).map(x=>{const v=q.get(x.id)||{qty:0,n:0};const r={...x,stock:v.n?(v.qty>0?'available':'unavailable'):(x.stock||'unknown')};if(isPublic){delete r.archived;delete r.quantity}else r.quantity=v.qty;return r})}
const categories=async()=> (await list('category')).map(({id,...x})=>x).sort((a,b)=>a.idx-b.idx);
const visibleContent=async()=> (await list('content')).filter(x=>x.published===true);
const readBody=async(req)=>{const limit=3500000;const count=Number(req.headers.get('content-length')||0);check(count<=limit,'Request too large');const text=await req.text();check(text.length<=limit,'Request too large');try{return JSON.parse(text)}catch{fail(400,'Invalid JSON')}};
async function rate(req,route,maximum){
 const bucket=Math.floor(Date.now()/3600000),ip=req.headers.get('cf-connecting-ip')||req.headers.get('x-forwarded-for')?.split(',')[0]?.trim()||'shared';
 const key=route+':'+await hash(ip);
 if(!await rpc('rp_rate',{p_key:key,p_bucket:bucket,p_max:maximum}))fail(429,'Please try again later');
 // A bounded overall submission ceiling also protects the free plan.
 if(!await rpc('rp_rate',{p_key:route+':global',p_bucket:bucket,p_max:maximum*100}))fail(429,'Please try again later');
}
const withoutHash=({code_hash,...r})=>r;
const reference=prefix=>prefix+'-'+random(8).toUpperCase();
async function submission(prefix,b){
 const id=b.submissionId;
 if(id===undefined)return {ref:reference(prefix),code:random(16),once:false};
 check(typeof id==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(id),'Invalid submission identifier');
 const {submissionId,...data}=b, canonical=JSON.stringify(Object.keys(data).sort().map(k=>[k,data[k]])), source=prefix+':'+id+':'+canonical;
 return {ref:prefix+'-'+(await hash('reference:'+source)).slice(0,32).toUpperCase(),code:(await hash('tracking:'+source)).slice(0,32),once:true};
}
async function persistSubmission(kind,s,record,event){if(s.once)await insertOnce(kind,s.ref,record);else await put(kind,s.ref,record);await queue(event,s.ref,{},s.once)}

async function publicRoute(route,method,b,req){
 if(method==='GET'){
  if(route==='health')return {service:'ruhee5',version:'5.2',adminConfigured:true,backend:'supabase',emailConfigured:!!mailSettings()};
  if(route==='website'){const r=await site();return {config:withSlider(r.published),revision:r.published_revision}}
  if(route==='catalogue-full')return {products:await products(true),categories:await categories()};
  if(route==='catalogue')return products(true);
  if(route==='content')return visibleContent();
 }
 if(method==='POST'&&['requests','partner','inquiry','track','partner-track'].includes(route)){
  await rate(req,route,route.includes('track')?60:10);
  if(route==='track'||route==='partner-track'){
   check(str(b.reference,1,50)&&str(b.code,1,100));const kind=route==='track'?'request':'partner',ref=b.reference.trim().toUpperCase(),r=await get(kind,ref);
   if(!r||r.code_hash!==await hash(b.code.trim()))fail(404,'Not found');
   if(kind==='partner')return {reference:ref,status:r.status,at:r.at};
   return {status:r.status,updated:r.updated,document:await get('document',ref),shipment:await get('shipment',ref)};
  }
  check(str(b.name,2,150)&&email(b.email),'Valid name and email required');
  if(route==='requests'){
   check(str(b.company,2,150)&&str(b.message||'',0,1000)&&Array.isArray(b.items)&&b.items.length>0&&b.items.length<=100);
   const ids=new Set((await products(true)).map(x=>x.id));
   check(b.items.every(x=>x&&ids.has(x.id)&&Number.isInteger(x.quantity)&&x.quantity>=1&&x.quantity<=10000)&&new Set(b.items.map(x=>x.id)).size===b.items.length,'Invalid request items');
   const sub=await submission('RP',b),{ref,code}=sub;
   await persistSubmission('request',sub,{reference:ref,code_hash:await hash(code),payload:{name:b.name.trim(),company:b.company.trim(),email:b.email.trim(),message:(b.message||'').trim(),items:b.items.map(x=>({id:x.id,quantity:x.quantity}))},status:'received',updated:now()},'request_received');return {reference:ref,code};
  }
  if(route==='partner'){check(str(b.company,2,150)&&str(b.message||'',0,1000));const sub=await submission('PT',b),{ref,code}=sub;await persistSubmission('partner',sub,{reference:ref,code_hash:await hash(code),record:{name:b.name,company:b.company,email:b.email,message:b.message||''},status:'pending',at:now()},'partner_received');return {reference:ref,code}}
  check(['quality','careers','feedback','news','general'].includes(b.topic)&&str(b.message,5,1000));const sub=await submission('IN',b),{ref}=sub;await persistSubmission('inquiry',sub,{reference:ref,record:{topic:b.topic,name:b.name,email:b.email,message:b.message},status:'received',at:now()},'inquiry_received');return {reference:ref};
 }
 return undefined;
}
async function adminRoute(route,method,b,a){
 if(!a)fail(401,'Sign in required');
 const read=method==='GET',write=method==='POST';
 if(route==='enterprise/me'&&read)return a;
 if(route==='admin/logout'&&write)return {ok:true}; // browser revokes the Supabase Auth session
 if(route==='website/admin'){
  allowed(a);
  if(read)return siteState();
  check(write&&Number.isInteger(b.revision)&&['save','publish','restore'].includes(b.action));
  if(b.action==='save'){check(b.config&&typeof b.config==='object'&&!Array.isArray(b.config),'Invalid settings');if(!Object.hasOwn(b.config,'heroSlider'))b.config.heroSlider=withSlider((await site()).draft).heroSlider;check(validateConfig(b.config),'Invalid settings. Check all required fields and slider.');}
  if(b.action==='publish')check(validateConfig((await site()).draft),'Draft validation failed');
  if(b.action==='restore')check(Number.isInteger(b.from));
  const v=await rpc('rp_change_website',{p_action:b.action,p_revision:b.revision,p_config:b.action==='save'?b.config:null,p_from:b.action==='restore'?b.from:null,p_actor:a.user});
  if(v.error)fail(v.status,v.error);return siteState();
 }
 if(route==='admin/audit'&&read){allowed(a);return (await list('audit')).sort((x,y)=>y.at.localeCompare(x.at)).slice(0,100)}
 if(route==='admin/requests'){allowed(a,'sales');if(read)return (await list('request')).map(withoutHash).sort((x,y)=>y.updated.localeCompare(x.updated)).slice(0,500);
  if(write){const r=await get('request',b.reference);check(r&&['received','reviewing','quoted','fulfilled','closed'].includes(b.status));await put('request',b.reference,{...r,status:b.status,updated:now()});await queue('request_status',b.reference,{status:b.status});await audit('request_status',b.reference);return {ok:true}}
 }
 if(route==='admin/backup'&&write){allowed(a);const groups=['product','category','request','partner','inquiry','document','shipment','content','outbox','audit'];const values=await Promise.all(groups.map(list));return {file:'ruhee-backup-'+Date.now()+'.json',backup:{version:'5.2',at:now(),website:await siteState(),websiteRevisions:await db('rp_revisions?select=*&order=revision.asc'),staff:await list('staff'),stock:await db('rp_stock?select=*'),data:Object.fromEntries(groups.map((k,i)=>[k,values[i].map(withoutHash)]))}}}
 if(!route.startsWith('enterprise/'))fail(404,'Not found');
 const key=route.slice(11);
 if(key==='overview'&&read){const p=await products(true);return {products:p.length,requests:['admin','sales'].includes(a.role)?(await list('request')).length:null,partners:['admin','sales'].includes(a.role)?(await list('partner')).length:null,stockTracked:['admin','inventory'].includes(a.role)?(await stock()).size:null,queued:a.role==='admin'?(await list('outbox')).filter(x=>x.status==='pending').length:null}}
 const access={products:['editor','inventory'],categories:['editor'],media:['editor'],inventory:['inventory'],partners:['sales'],inquiries:['sales'],documents:['sales'],shipments:['sales'],content:['editor'],staff:[],outbox:[],export:[]};
 if(!Object.hasOwn(access,key))fail(404,'Not found');allowed(a,...access[key]);
 if(key==='products'){
  if(read)return products();
  allowed(a,'editor');check(write&&safeId(b.id));const old=await get('product',b.id);
  if(['archive','restore'].includes(b.action)){check(old,'Product not found');await put('product',b.id,{...old,archived:b.action==='archive'});await audit('product_'+b.action,b.id);return {ok:true}}
  check(str(b.name,2,150)&&Number.isInteger(b.category)&&(await categories()).some(c=>c.idx===b.category)&&Array.isArray(b.photos)&&b.photos.length>=1&&b.photos.length<=6&&b.photos.every(photo),'Name, category and approved images required');
  const record={...(old||{}),id:b.id,name:b.name.trim(),category:b.category,photos:b.photos,stock:old?.stock||'unknown',archived:old?.archived||false};for(const k of ['manufacturer','origin','packSize','dosageForm','composition']){check(str(b[k]||'',0,250));record[k]=(b[k]||'').trim()}
  await put('product',b.id,record);await audit('product_saved',b.id);return {ok:true};
 }
 if(key==='categories'){if(read)return categories();check(write&&str(b.fr,2,80)&&str(b.en,2,80));const c=await categories(),idx=b.idx===undefined?c.length:b.idx;check(Number.isInteger(idx)&&idx>=0&&idx<=c.length);await put('category',String(idx),{idx,fr:b.fr.trim(),en:b.en.trim()});await audit('category_saved',String(idx));return {idx}}
 if(key==='media'&&write){
  check(typeof b.data==='string'&&b.data.length<=2800000,'Image exceeds 2 MB');let bytes;try{bytes=Uint8Array.from(atob(b.data),c=>c.charCodeAt(0))}catch{fail(400,'Invalid image')}
  const magic=hex(bytes.slice(0,8));let ext=magic==='89504e470d0a1a0a'?'png':magic.startsWith('ffd8ff')?'jpg':hex(bytes.slice(0,4))==='52494646'&&hex(bytes.slice(8,12))==='57454250'?'webp':'';
  check(ext&&bytes.length<=2000000,'Approved PNG, JPEG or WebP required');
  const n=hex(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)))+'.'+ext;
  const r=await fetch(BASE+'/storage/v1/object/ruhee-media/'+n,{method:'POST',headers:{...apiHeaders(),'Content-Type':ext==='jpg'?'image/jpeg':'image/'+ext,'x-upsert':'true','cache-control':'31536000'},body:bytes});
  if(!r.ok)fail(503,'Image upload unavailable');await audit('media_uploaded',n);return {url:BASE+'/storage/v1/object/public/ruhee-media/'+n};
 }
 if(key==='inventory'){if(read){const [p,q]=await Promise.all([products(),stock()]);return p.map(x=>({id:x.id,name:x.name,...(q.get(x.id)||{qty:0,n:0})}))}
  check(write&&safeId(b.id)&&Number.isSafeInteger(b.delta)&&b.delta!==0&&Math.abs(b.delta)<=1000000&&str(b.reason,3,200));
  const v=await rpc('rp_adjust_stock',{p_product:b.id,p_delta:b.delta,p_reason:b.reason,p_actor:a.user});if(v.error)fail(v.status,v.error);await queue('inventory_adjusted',b.id,{delta:b.delta});return v;
 }
 if(key==='staff'){
  if(read)return (await list('staff')).map(({username,role,active,owner})=>({username,role,active,owner}));
  check(write&&email(b.username));const id=b.username.toLowerCase(),old=await get('staff',id);if(old?.owner)fail(403,'Owner account cannot be changed here');
  if(b.action==='disable'){check(old);await put('staff',id,{...old,active:false});await audit('staff_disabled',id);return {ok:true}}
  check(roles.includes(b.role),'Select a role');await put('staff',id,{username:id,role:b.role,active:true,owner:false});await audit('staff_authorized',id);return {ok:true};
 }
 if(key==='partners'||key==='inquiries'){const kind=key==='partners'?'partner':'inquiry';if(read)return (await list(kind)).map(withoutHash);const r=await get(kind,b.reference);check(write&&r&&(key==='partners'?['pending','approved','declined']:['received','reviewing','closed']).includes(b.status));await put(kind,b.reference,{...r,status:b.status});await audit(kind+'_status',b.reference);return {ok:true}}
 if(key==='documents'){
  if(read)return list('document');const r=await get('request',b.reference);check(write&&r&&['CDF','USD','EUR'].includes(b.currency)&&Array.isArray(b.lines));const items=r.payload.items;
  check(b.lines.length===items.length&&items.every(i=>b.lines.some(l=>l.id===i.id&&Number.isSafeInteger(l.unitMinor)&&l.unitMinor>=0&&l.unitMinor<=1000000000)),'Quote every item');
  const names=new Map((await products()).map(p=>[p.id,p.name]));const lines=items.map(i=>({...i,name:names.get(i.id)||i.id,unitMinor:b.lines.find(l=>l.id===i.id).unitMinor}));const totalMinor=lines.reduce((s,l)=>s+l.quantity*l.unitMinor,0);check(Number.isSafeInteger(totalMinor));
  const record={reference:b.reference,number:'PF-'+b.reference.slice(3),currency:b.currency,lines,totalMinor,issued:now(),label:'Pro forma — not a tax invoice'};await put('document',b.reference,record);await put('request',b.reference,{...r,status:'quoted',updated:now()});await queue('proforma_created',b.reference);await audit('proforma_created',b.reference);return record;
 }
 if(key==='shipments'){if(read)return list('shipment');check(write&&await get('document',b.reference)&&['preparing','dispatched','delivered','cancelled'].includes(b.status)&&str(b.carrier||'',0,100)&&str(b.tracking||'',0,100));const r={reference:b.reference,status:b.status,carrier:b.carrier||'',tracking:b.tracking||'',updated:now()};await put('shipment',b.reference,r);await queue('shipment_status',b.reference,{status:b.status});await audit('shipment_status',b.reference);return r}
 if(key==='content'){if(read)return list('content');check(write&&['news','job','document','policy','company'].includes(b.kind)&&str(b.titleFr,2,150)&&str(b.titleEn,2,150)&&str(b.bodyFr,2,3000)&&str(b.bodyEn,2,3000));const id=b.id||random(8);check(safeId(id));await put('content',id,{id,kind:b.kind,titleFr:b.titleFr,titleEn:b.titleEn,bodyFr:b.bodyFr,bodyEn:b.bodyEn,published:b.published===true});await audit('content_saved',id);return {id}}
 if(key==='outbox'){if(read)return (await list('outbox')).sort((x,y)=>y.at.localeCompare(x.at)).slice(0,500);const r=await get('outbox',String(b.id));check(write&&r);if(b.action==='dispatch'){if(!mailSettings())fail(503,'Email service is not activated. Configure verified sender and server secrets.');check(['inquiry_received','request_received'].includes(r.event),'No email template for this event');const result=await dispatchEmail(r);await audit('notification_attempt',r.id);return result;}check(b.action==='acknowledge');await put('outbox',String(b.id),{...r,status:'acknowledged'});await audit('notification_acknowledged',String(b.id));return {ok:true}}
 if(key==='export'&&read)return {products:await products(),categories:await categories(),inventory:await db('rp_stock?select=*'),documents:await list('document'),shipments:await list('shipment')};
 fail(404,'Not found');
}
export async function handle(req){
 const origin=req.headers.get('Origin'),headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','Vary':'Origin','X-Content-Type-Options':'nosniff','Access-Control-Allow-Origin':ORIGIN,'Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info','Access-Control-Allow-Methods':'GET, POST, OPTIONS'};
 const respond=(v,status=200)=>new Response(JSON.stringify(v),{status,headers});
 if(origin&&origin!==ORIGIN)return respond({error:'Origin not allowed'},403);
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
 if(!['GET','POST'].includes(req.method))return respond({error:'Method not allowed'},405);
 try{
  const route=new URL(req.url).searchParams.get('route')||'health';
  if(!/^[a-z0-9/-]{1,80}$/.test(route))fail(400,'Invalid route');
  const b=req.method==='POST'?await readBody(req):null;
  const v=await publicRoute(route,req.method,b,req);
  if(v!==undefined)return respond(v);
  return respond(await adminRoute(route,req.method,b,await getActor(req)));
 }catch(e){if(e instanceof HttpError)return respond({error:e.message},e.status);console.error('Request failed',e?.name||'error');return respond({error:'Request could not be processed'},500)}
}
Deno.serve(handle);

