/* Featured family artwork; existing validated product/image fields remain compatible with the server. */
(() => {
 'use strict';
 if(window.RuheeFamilies)return;
 const families=[
  {key:'runate',productId:'runate-120-mg',image:'assets/hero-4.webp',en:'RUNATE Family',fr:'Gamme RUNATE',q:'RUNATE',members:[30,60,90,120,150,180,240].map(n=>'runate-'+n+'-mg')},
  {key:'rucef',productId:'rucef-1-g',image:'assets/hero-2.webp',en:'RUCEF Family',fr:'Gamme RUCEF',q:'Rucef',members:['rucef-1-g','rucef-s-750-mg','rucef-s-1-5-g']},
  {key:'ke-cort',productId:'ke-cort-40-mg-ml',image:'assets/hero-3.webp',en:'KE-CORT Family',fr:'Gamme KE-CORT',q:'KE-CORT',members:['ke-cort-40-mg-ml','ke-cort-80-mg-2-ml']},
  {key:'eye-drops',productId:'allerdine',image:'assets/hero-5.webp',en:'Eye Drops',fr:'Collyres',category:'ophthalmology',members:['allerdine','flodex','flox','prednicort','rosopt','rumelol','tropine','xalanop']},
  {key:'amcar',productId:'amcar-10',image:'assets/hero-1.webp',en:'AMCAR Family',fr:'Gamme AMCAR',q:'AMCAR',members:['amcar-5','amcar-10','amcar-p','amcar-t']},
  {key:'sitamet',productId:'sitamet',image:'assets/hero-2.webp',en:'SITAMET & Family',fr:'SITAMET et gamme',category:'antidiabetics',members:['sitamet','dapamet','glimimet','met-500']}
 ].map(f=>({...f,art:'assets/hero-family-'+f.key+'.webp'}));
 // Marker pairs use existing allowlisted image paths, but are unique to the family presets.
 // The corresponding family artwork is resolved on the client, preserving the current backend schema.
 const slides=()=>families.map(({productId,image})=>({productId,image}));
 const legacy=['allerdine','clavumox-625-mg','prednicort','runate-60-mg','xalanop'].map((productId,i)=>({productId,image:'assets/hero-'+(i+1)+'.webp'}));
 const normalize=config=>{
  const old=config?.slides;
  const isLegacy=Array.isArray(old)&&old.length===legacy.length&&legacy.every((s,i)=>old[i].productId===s.productId&&old[i].image===s.image);
  return {...(config||{enabled:true,autoplay:true,interval:5}),slides:!Array.isArray(old)||isLegacy?slides():old.map(s=>({...s}))};
 };
 const resolve=s=>families.find(f=>f.productId===s?.productId&&f.image===s?.image);
 const preview=s=>resolve(s)?.art||s.image;
 window.RuheeFamilies={families,slides,normalize,resolve,preview};
})();
