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

/* Uses the existing authenticated staff session; owner/admin only. */
async function renderWebsiteEditor(root){
  const state=await api('website/admin'),d=state.draft;
  let dirty=false,pendingUploads=0,saving=false,save,publish;
  function syncActions(){if(save)save.disabled=saving||pendingUploads>0;if(publish)publish.disabled=saving||dirty||pendingUploads>0}
  const summary=card('Website customization','Edit the public website in English and French. Save a draft, then publish it when ready. The active site will not change until publication.');
  summary.append(el('p','Published revision '+state.publishedRevision+' · Draft revision '+state.draftRevision));
  const preview=el('div',undefined,'e-custom-preview');const logo=el('img');logo.src=d.logo;logo.alt=d.brandName;
  const name=el('h3',d.brandName),hero=el('p',d.copy.en.heroLine1+' '+d.copy.en.heroLine2);
  preview.style.borderColor=d.brandColor;preview.style.borderRadius=d.radius+'px';preview.append(logo,name,hero);
  summary.append(preview);root.append(summary);
  const editor=el('form',undefined,'e-form'),groups=el('div',undefined,'e-form');editor.inert=true;
  editor.append(groups);root.append(editor);
  const section=(heading,description)=>{const a=card(heading,description);groups.append(a);return a};
  const identity=section('Brand and contact','Changes apply to the homepage, catalogue, contact links and quotation preparation.');
  for(const [label,key] of [['Company name','brandName'],['Email address','email'],['Phone number','phone'],['WhatsApp (digits with country code)','whatsapp'],['Office address','address']])identity.append(input(label,key,d[key],{type:key==='email'?'email':'text'}));
  const media=section('Logo and hero artwork','Use an approved PNG, JPEG or WebP image up to 2 MB.');
  for(const [label,key] of [['Website logo','logo'],['Hero background image','heroImage']]){
    const field=input(label,key,d[key]);field.querySelector('input').readOnly=true;
    const image=el('img');image.className='e-media-preview';image.src=d[key];image.alt=label;
    const file=el('input');file.type='file';file.accept='image/png,image/jpeg,image/webp';
    media.append(field,image,file,btn('Upload '+label.toLowerCase(),async()=>{
      const selected=file.files[0];if(!selected||selected.size>2000000||!['image/png','image/jpeg','image/webp'].includes(selected.type))throw Error('Choose a PNG, JPEG or WebP file under 2 MB.');
      pendingUploads++;syncActions();try{const bytes=new Uint8Array(await selected.arrayBuffer());let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
      const r=await E('media',{data:btoa(binary)});field.querySelector('input').value=r.url;image.src=r.url;changed();msg('Image uploaded. Save the draft to use it.');}finally{pendingUploads--;syncActions()}
    }));
  }
  const slider=section('Homepage medicine slider','Choose which catalogue products appear in the hero, in what order, and how quickly they rotate. Changes become public only after Save draft and Publish.');
  const familyAPI=window.RuheeFamilies;
  const sliderState=familyAPI.normalize(d.heroSlider);
  const allProducts=await E('products').catch(()=>[]);
  const sliderProducts=new Map(allProducts.map(p=>[p.id,p]));
  const checkField=(label,value)=>{const w=el('label',undefined,'e-check'),b=el('input');b.type='checkbox';b.checked=value;w.append(b,el('span',label));slider.append(w);return b};
  const sliderEnabled=checkField('Show medicine slider on homepage',sliderState.enabled);
  const sliderAuto=checkField('Automatically rotate slides',sliderState.autoplay);
  const intervalField=input('Seconds between slides (3–20)','heroInterval',String(sliderState.interval),{type:'number',min:3,max:20});slider.append(intervalField);
  const slideList=el('div',undefined,'e-hero-slides');slider.append(slideList);
  const statusSlider=el('p');slider.append(statusSlider);
  function paintSlides(){
    slideList.replaceChildren();statusSlider.textContent=sliderState.slides.length+' / 10 slides. Archived or removed products are automatically skipped on the public site.';
    sliderState.slides.forEach((slide,index)=>{
      const row=el('article',undefined,'e-item e-hero-slide');row.append(el('h3','Slide '+(index+1)));
      const choices=allProducts.filter(p=>!p.archived||p.id===slide.productId).map(p=>[p.id,p.name+(p.archived?' (archived)':'')]);if(!sliderProducts.has(slide.productId))choices.unshift([slide.productId,slide.productId+' (existing)']);
      const picker=select('Catalogue product','heroProduct'+index,choices,slide.productId);row.append(picker);
      const productSelect=picker.querySelector('select');const picture=el('img');picture.className='e-media-preview';picture.src=familyAPI.preview(slide);picture.alt=familyAPI.resolve(slide)?.en||sliderProducts.get(slide.productId)?.name||slide.productId;
      const preset=familyAPI.families.find(f=>f.productId===slide.productId);const imageOptions=[...new Set([slide.image,...(preset?[preset.image]:[]),...(sliderProducts.get(slide.productId)?.photos||[])])];
      const imagePicker=select('Slide image','heroImage'+index,imageOptions.map((url,i)=>[url,familyAPI.resolve({productId:slide.productId,image:url})?.en||(i===0?'Current slide image':'Catalogue image '+i)]),slide.image);row.append(imagePicker,picture);
      productSelect.onchange=()=>{const selected=sliderProducts.get(productSelect.value);if(!selected?.photos?.length||selected.archived){msg('Choose an active product with an approved image.');paintSlides();return}if(sliderState.slides.some((x,i)=>i!==index&&x.productId===selected.id)){msg('This product already has a slide. Choose another one.');paintSlides();return}slide.productId=selected.id;slide.image=selected.photos[0];changed();paintSlides()};
      imagePicker.querySelector('select').onchange=e=>{slide.image=e.target.value;picture.src=familyAPI.preview(slide);picture.alt=familyAPI.resolve(slide)?.en||sliderProducts.get(slide.productId)?.name||slide.productId;changed()};
      const file=el('input');file.type='file';file.accept='image/png,image/jpeg,image/webp';file.setAttribute('aria-label','Upload image for slide '+(index+1));
      const uploadMessage=el('p','','e-hero-message');uploadMessage.setAttribute('role','status');
      const upload=btn('Upload slide image',async()=>{
        const selected=file.files[0];if(!selected||selected.size>2000000||!['image/png','image/jpeg','image/webp'].includes(selected.type)){uploadMessage.textContent='Choose a PNG, JPEG or WebP file under 2 MB.';return}
        const productId=slide.productId;pendingUploads++;syncActions();uploadMessage.textContent='Uploading…';
        try{
          const bytes=new Uint8Array(await selected.arrayBuffer());let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
          const r=await E('media',{data:btoa(binary)});
          if(!sliderState.slides.includes(slide)||slide.productId!==productId){msg('Slide changed during upload. Choose the image again for the current slide.');return}
          slide.image=r.url;changed();paintSlides();msg('Slide image uploaded. Save the draft to use it.');
        }catch(e){uploadMessage.textContent=e.message||'Upload failed. Try again.';msg(uploadMessage.textContent)}
        finally{pendingUploads--;syncActions()}
      });row.append(file,upload,uploadMessage);
      const buttons=el('div',undefined,'e-hero-actions');
      const up=btn('Move up',()=>{[sliderState.slides[index-1],sliderState.slides[index]]=[sliderState.slides[index],sliderState.slides[index-1]];changed();paintSlides()});up.disabled=index===0;
      const down=btn('Move down',()=>{[sliderState.slides[index+1],sliderState.slides[index]]=[sliderState.slides[index],sliderState.slides[index+1]];changed();paintSlides()});down.disabled=index===sliderState.slides.length-1;
      const remove=btn('Remove slide',()=>{sliderState.slides.splice(index,1);changed();paintSlides()});remove.disabled=sliderState.slides.length===1;buttons.append(up,down,remove);row.append(buttons);slideList.append(row);
    });
    addSlide.disabled=sliderState.slides.length>=10||!allProducts.some(p=>!p.archived&&p.photos?.length&&!sliderState.slides.some(s=>s.productId===p.id));
  }
  const addSlide=el('button','Add slide','button secondary');addSlide.type='button';addSlide.onclick=()=>{if(sliderState.slides.length>=10)return;const p=allProducts.find(p=>!p.archived&&p.photos?.length&&!sliderState.slides.some(s=>s.productId===p.id));if(!p)return;sliderState.slides.push({productId:p.id,image:p.photos[0]});changed();paintSlides()};
  const resetFamilies=el('button','Use six featured product families','button secondary');resetFamilies.type='button';resetFamilies.onclick=()=>{sliderState.slides=familyAPI.slides();changed();paintSlides()};const slideTools=el('div',undefined,'e-hero-tools');slideTools.append(addSlide,resetFamilies);slider.append(slideTools);paintSlides();
  if(!allProducts.length)slider.append(el('p','Product choices unavailable. Existing slide selections are preserved; refresh to try again.'));
  const style=section('Appearance','Choose light and dark accent colors and the corner radius.');
  for(const [label,key] of [['Primary color','brandColor'],['Navy color','navyColor'],['Dark mode accent','darkBrandColor']])style.append(input(label,key,d[key],{type:'color'}));
  style.append(input('Corner radius (4–32 px)','radius',String(d.radius),{type:'number',min:4,max:32}));
  const visibility=section('Optional homepage sections','Core navigation, catalogue and Contact remain available.');
  for(const [key,value] of Object.entries(d.sections)){
    const wrapper=el('label',undefined,'e-check');const box=el('input');box.name='section.'+key;box.type='checkbox';box.checked=value;wrapper.append(box,el('span',key.replaceAll('-',' ')));visibility.append(wrapper);
  }
  const copy=section('Bilingual page copy','Search for a field, then edit both language versions. Functional and safety messages are not editable here.');
  const filter=el('input');filter.type='search';filter.placeholder='Find a text field…';filter.setAttribute('aria-label','Filter editable copy');copy.append(filter);
  const copyGroups=[];
  for(const key of Object.keys(d.copy.en)){
    const box=el('details',undefined,'e-copy-field');box.append(el('summary',key.replace(/([A-Z])/g,' $1')));
    box.append(input('English','copy.en.'+key,d.copy.en[key],{area:true}),input('Français','copy.fr.'+key,d.copy.fr[key],{area:true}));
    copy.append(box);copyGroups.push({key,box});
  }
  filter.oninput=()=>copyGroups.forEach(({key,box})=>{box.hidden=!key.toLowerCase().includes(filter.value.trim().replace(/\s/g,'').toLowerCase())});
  const actions=card('Save and publish');
  save=el('button','Save draft','button');save.type='submit';
  publish=btn('Publish saved draft',async()=>{
    if(saving||pendingUploads)throw Error('Wait for current work to finish.');
    if(dirty)throw Error('Save your edits before publishing.');
    if(!confirm('Publish this saved draft to the public website?'))return;
    saving=true;syncActions();editor.inert=true;try{await api('website/admin',{action:'publish',revision:state.draftRevision});await success('Website published.')}finally{saving=false;editor.inert=false;syncActions()}
  });
  function changed(){dirty=true;syncActions();name.textContent=editor.elements.brandName.value||d.brandName;hero.textContent=editor.elements['copy.en.heroLine1'].value+' '+editor.elements['copy.en.heroLine2'].value;logo.src=editor.elements.logo.value;preview.style.borderColor=editor.elements.brandColor.value;preview.style.borderRadius=editor.elements.radius.value+'px'}
  editor.addEventListener('input',e=>{if(e.target!==filter&&e.target.type!=='file')changed()});
  editor.addEventListener('change',e=>{if(e.target.type!=='file'&&e.target!==filter)changed()});
  editor.onsubmit=async e=>{e.preventDefault();if(saving||pendingUploads){msg('Wait for image uploads or saving to finish.');return}saving=true;syncActions();editor.inert=true;try{
    const v=structuredClone(d),fd=new FormData(editor);
    for(const k of ['brandName','email','phone','whatsapp','address','logo','heroImage','brandColor','navyColor','darkBrandColor'])v[k]=String(fd.get(k));
    v.heroSlider={enabled:sliderEnabled.checked,autoplay:sliderAuto.checked,interval:Number(fd.get('heroInterval')),slides:sliderState.slides.map(x=>({...x}))};
    v.radius=Number(fd.get('radius'));for(const k of Object.keys(v.sections))v.sections[k]=fd.has('section.'+k);
    for(const l of ['fr','en'])for(const k of Object.keys(v.copy[l]))v.copy[l][k]=String(fd.get('copy.'+l+'.'+k));
    await api('website/admin',{action:'save',revision:state.draftRevision,config:v});await success('Draft saved. Publish when ready.');
  }catch(e){msg(e.message)}finally{saving=false;editor.inert=false;syncActions()}};
  actions.append(save,publish);editor.append(actions);
  const history=card('Publication history','Restore a previous published revision to draft, review it, then publish. Older versions remain available.');
  for(const r of state.history){const line=item('Revision '+r.revision,r.at+' · '+r.actor);
    line.append(btn('Restore to draft',async()=>{if(saving||pendingUploads)throw Error('Wait for current work to finish.');if(!confirm('Replace the current draft with revision '+r.revision+'?'))return;await api('website/admin',{action:'restore',revision:state.draftRevision,from:r.revision});await success('Previous revision restored to draft.');}));history.append(line)}
  root.append(history);editor.inert=false;syncActions();
}


