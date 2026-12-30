/* Public PWA viewport repair. Native browser responsive behavior remains the default outside the app. */
(()=>{
'use strict';
const root=document.documentElement;
const native=window.matchMedia.bind(window);
const app=()=>native('(display-mode: standalone)').matches||native('(display-mode: fullscreen)').matches||navigator.standalone===true;
const supported=['auto','mobile','desktop'], key='ruhee-pwa-layout-v2-'+(app()||root.dataset.rpAppPath==='true'?'app':'browser');
let mode='auto';try{const saved=localStorage.getItem(key);if(supported.includes(saved))mode=saved}catch{}
const queries=new Map(), mediaRules=new Map();
let effective=0, lastRaw=0;
function screenSize(){
 const s=window.screen, width=Number(s?.width)||window.innerWidth, height=Number(s?.height)||window.innerHeight;
 // On mobile devices screen.width normally reflects the device CSS width, not a requested desktop viewport.
 return {width,height,short:Math.min(width,height)};
}
function handheld(){
 const s=screenSize(), touch=navigator.maxTouchPoints>0||native('(any-pointer: coarse)').matches;
 return touch&&(s.short<=600||(/Android|iPhone|iPod/i.test(navigator.userAgent)&&s.short<=800)||
   (s.width<=1000&&s.height>s.width*1.35&&native('(pointer:coarse)').matches));
}
function target(raw){
 const s=screenSize();
 if(mode==='desktop')return Math.max(raw,980);
 if(mode==='mobile'||(mode==='auto'&&app()&&handheld())){
   if(raw<=560)return raw;
   if(s.width<=600)return Math.min(raw,s.width);
   // A desktop-mode UA can itself report a virtual screen. Prefer a phone-width fallback in portrait.
   if(handheld()&&s.height>s.width)return 430;
   if(handheld()&&s.short<=600)return Math.min(raw,Math.max(s.short,430));
   return Math.min(raw,480);
 }
 return raw;
}
function rewrite(query,width){return query.replace(/\(\s*(min|max)-width\s*:\s*(\d+(?:\.\d+)?)px\s*\)/gi,(_,op,n)=>((op==='min'?width>=+n:width<=+n)?'(min-width: 0px)':'(min-width: 100000px)'))}
function syncRules(){
 for(const sheet of document.styleSheets){
   let rules;try{rules=sheet.cssRules}catch{continue}
   walk(rules);
 }
 function walk(rules){for(const r of rules){
   if(r instanceof CSSMediaRule){
     let source=mediaRules.get(r)||r.media.mediaText;
     if(/\b(?:min|max)-width\s*:/i.test(source)){
       mediaRules.set(r,source);
       const wanted=effective===lastRaw?source:rewrite(source,effective);
       if(r.media.mediaText!==wanted)r.media.mediaText=wanted;
     }
   }
   if(r.cssRules)walk(r.cssRules);
 }}
}
function sync(){
 const raw=window.innerWidth||root.clientWidth;
 if(!raw)return;
 lastRaw=raw;effective=target(raw);
 const ratio=raw/effective;
 // Only apply zoom when the selected layout differs from the actual browser viewport.
 root.style.zoom=effective===raw?'':String(ratio);root.style.setProperty('--rp-view-height',Math.floor(window.innerHeight/ratio)+'px');
 root.dataset.rpScaled=String(effective!==raw);
 root.dataset.rpView=effective<=800?'mobile':'desktop';
 root.dataset.rpViewMode=mode;
 syncRules();
 for(const [query,entry] of queries){
   const next=effective===raw?native(query).matches:native(rewrite(query,effective)).matches;
   if(next!==entry.matches){entry.matches=next;entry.dispatchEvent(new Event('change'))}
 }
}
function media(query){
 if(!/\b(?:min|max)-width\s*:/i.test(query))return native(query);
 if(!queries.has(query)){
   const entry=new EventTarget();
   entry.media=query;entry.matches=native(rewrite(query,effective||window.innerWidth)).matches;
   queries.set(query,entry);
 }
 return queries.get(query);
}
function setMode(next){if(!supported.includes(next))return;mode=next;try{localStorage.setItem(key,next)}catch{}sync()}
window.RuheeLayout={media,setMode,get mode(){return mode},get view(){return root.dataset.rpView||'desktop'},get isApp(){return app()}};
sync();
window.addEventListener('resize',sync,{passive:true});
window.addEventListener('orientationchange',sync,{passive:true});
window.addEventListener('pageshow',sync);
native('(display-mode: standalone)').addEventListener?.('change',sync);
document.addEventListener('DOMContentLoaded',sync,{once:true});
})();
