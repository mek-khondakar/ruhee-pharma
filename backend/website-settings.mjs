import fs from 'node:fs';
import path from 'node:path';

const DEFAULTS=JSON.parse(fs.readFileSync(new URL('./website-defaults.json',import.meta.url),'utf8'));
const exact=(obj,keys)=>obj&&typeof obj==='object'&&!Array.isArray(obj)&&Object.keys(obj).length===keys.length&&keys.every(k=>Object.hasOwn(obj,k));
const str=(v,min,max)=>typeof v==='string'&&v.trim().length>=min&&v.length<=max&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(v);
export function websiteSettings({db,DATA,PUBLIC,json,body,audit}){
  db.exec(`CREATE TABLE IF NOT EXISTS website_settings(singleton INTEGER PRIMARY KEY CHECK(singleton=1),draft TEXT NOT NULL,published TEXT NOT NULL,draft_revision INTEGER NOT NULL,published_revision INTEGER NOT NULL,updated TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS website_revisions(revision INTEGER PRIMARY KEY,record TEXT NOT NULL,at TEXT NOT NULL,actor TEXT NOT NULL);`);
  const now=()=>new Date().toISOString();
  db.prepare('INSERT OR IGNORE INTO website_settings VALUES(1,?,?,0,0,?)').run(JSON.stringify(DEFAULTS),JSON.stringify(DEFAULTS),now());
  db.prepare('INSERT OR IGNORE INTO website_revisions VALUES(0,?,?,?)').run(JSON.stringify(DEFAULTS),now(),'system');
  const withSlider=v=>({...v,heroSlider:Object.hasOwn(v,"heroSlider")?v.heroSlider:structuredClone(DEFAULTS.heroSlider)});
  const get=()=>db.prepare('SELECT * FROM website_settings WHERE singleton=1').get();
  function state(){const r=get();return {draft:withSlider(JSON.parse(r.draft)),published:withSlider(JSON.parse(r.published)),draftRevision:r.draft_revision,publishedRevision:r.published_revision,updated:r.updated,history:db.prepare('SELECT revision,at,actor FROM website_revisions ORDER BY revision DESC LIMIT 25').all()}}
  const photo=v=>typeof v==='string'&&((/^assets\/[A-Za-z0-9_.-]+\.(?:png|jpg|jpeg|webp)$/.test(v)&&fs.existsSync(path.join(PUBLIC,v)))||(/^\/media\/[a-f0-9]{64}\.(?:png|jpg|webp)$/.test(v)&&fs.existsSync(path.join(DATA,'media',path.basename(v)))));
  function validate(v){
    if(!v||typeof v!=='object'||Array.isArray(v))return false;v=withSlider(v);
    const s=v.heroSlider;
    if(!exact(s,['enabled','autoplay','interval','slides'])||typeof s.enabled!=='boolean'||typeof s.autoplay!=='boolean'||!Number.isInteger(s.interval)||s.interval<3||s.interval>20||!Array.isArray(s.slides)||s.slides.length<1||s.slides.length>10||!s.slides.every(x=>exact(x,['productId','image'])&&typeof x.productId==='string'&&/^[a-z0-9][a-z0-9-]{1,78}$/.test(x.productId)&&photo(x.image))||new Set(s.slides.map(x=>x.productId)).size!==s.slides.length)return false;
    if(!exact(v,Object.keys(DEFAULTS)))return false;
    if(!str(v.brandName,1,80)||!str(v.address,1,240)||!str(v.phone,4,40)||!/^\+?[0-9 ()-]+$/.test(v.phone)||(typeof v.whatsapp!=='string'||!/^[0-9]{7,15}$/.test(v.whatsapp))||!str(v.email,3,150)||!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(v.email))return false;
    if(!photo(v.logo)||!photo(v.heroImage)||!['brandColor','navyColor','darkBrandColor'].every(k=>/^#[a-fA-F0-9]{6}$/.test(v[k]))||!Number.isInteger(v.radius)||v.radius<4||v.radius>32)return false;
    if(!exact(v.sections,Object.keys(DEFAULTS.sections))||!Object.values(v.sections).every(b=>typeof b==='boolean')||!exact(v.copy,['fr','en']))return false;
    return ['fr','en'].every(l=>exact(v.copy[l],Object.keys(DEFAULTS.copy[l]))&&Object.values(v.copy[l]).every(s=>str(s,1,1800)));
  }
  async function route(req,res,p,method,actor){
    if(p==='/api/website'&&method==='GET'){const r=get();json(res,200,{config:withSlider(JSON.parse(r.published)),revision:r.published_revision});return true}
    if(p!=='/api/website/admin')return false;
    if(!actor){json(res,401,{error:'Sign in required'});return true}
    if(actor.role!=='admin'){json(res,403,{error:'Administrator access required'});return true}
    if(method==='GET'){json(res,200,state());return true}
    if(method!=='POST'){json(res,405,{error:'Method not allowed'});return true}
    const b=await body(req,300000),r=get();
    if(b.revision!==r.draft_revision){json(res,409,{error:'Another edit was saved. Reload before saving again.'});return true}
    if(b.action==='save'){
      if(b.config&&typeof b.config==='object'&&!Array.isArray(b.config)&&!Object.hasOwn(b.config,'heroSlider'))b.config.heroSlider=withSlider(JSON.parse(r.draft)).heroSlider;
      if(!validate(b.config)){json(res,400,{error:'Invalid settings. Check email, phone, image, colors and every required text field.'});return true}
      db.prepare('UPDATE website_settings SET draft=?,draft_revision=draft_revision+1,updated=? WHERE singleton=1').run(JSON.stringify(b.config),now());audit('website_draft_saved',actor.user);
    }else if(b.action==='publish'){
      if(!validate(JSON.parse(r.draft))){json(res,400,{error:'Draft validation failed'});return true}
      db.exec('BEGIN IMMEDIATE');try{const next=r.published_revision+1;db.prepare('INSERT INTO website_revisions VALUES(?,?,?,?)').run(next,r.draft,now(),actor.user);db.prepare('UPDATE website_settings SET published=draft,published_revision=?,draft_revision=draft_revision+1,updated=? WHERE singleton=1').run(next,now());audit('website_published',String(next));db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e}
    }else if(b.action==='restore'){
      const old=Number.isInteger(b.from)&&db.prepare('SELECT record FROM website_revisions WHERE revision=?').get(b.from);
      if(!old){json(res,404,{error:'Revision not found'});return true}
      db.prepare('UPDATE website_settings SET draft=?,draft_revision=draft_revision+1,updated=? WHERE singleton=1').run(old.record,now());audit('website_revision_restored_to_draft',String(b.from));
    }else{json(res,400,{error:'Unknown action'});return true}
    json(res,200,state());return true;
  }
  return {route,publicConfig:()=>withSlider(JSON.parse(get().published))};
}
