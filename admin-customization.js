/* Uses the existing authenticated staff session; owner/admin only. */
async function renderWebsiteEditor(root){
  const state=await api('website/admin'),d=state.draft;
  let dirty=false;
  const summary=card('Website customization','Edit the public website in English and French. Save a draft, then publish it when ready. The active site will not change until publication.');
  summary.append(el('p','Published revision '+state.publishedRevision+' · Draft revision '+state.draftRevision));
  const preview=el('div',undefined,'e-custom-preview');const logo=el('img');logo.src=d.logo;logo.alt=d.brandName;
  const name=el('h3',d.brandName),hero=el('p',d.copy.en.heroLine1+' '+d.copy.en.heroLine2);
  preview.style.borderColor=d.brandColor;preview.style.borderRadius=d.radius+'px';preview.append(logo,name,hero);
  summary.append(preview);root.append(summary);
  const editor=el('form',undefined,'e-form'),groups=el('div',undefined,'e-form');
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
      const selected=file.files[0];if(!selected||selected.size>2000000)throw Error('Choose a PNG, JPEG or WebP file under 2 MB.');
      const bytes=new Uint8Array(await selected.arrayBuffer());let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
      const r=await E('media',{data:btoa(binary)});field.querySelector('input').value=r.url;image.src=r.url;changed();msg('Image uploaded. Save the draft to use it.');
    }));
  }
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
  const save=el('button','Save draft','button');save.type='submit';
  const publish=btn('Publish saved draft',async()=>{
    if(dirty)throw Error('Save your edits before publishing.');
    if(!confirm('Publish this saved draft to the public website?'))return;
    await api('website/admin',{action:'publish',revision:state.draftRevision});await success('Website published.');
  });
  function changed(){dirty=true;publish.disabled=true;name.textContent=editor.elements.brandName.value||d.brandName;hero.textContent=editor.elements['copy.en.heroLine1'].value+' '+editor.elements['copy.en.heroLine2'].value;logo.src=editor.elements.logo.value;preview.style.borderColor=editor.elements.brandColor.value;preview.style.borderRadius=editor.elements.radius.value+'px'}
  editor.addEventListener('input',e=>{if(e.target!==filter&&e.target.type!=='file')changed()});
  editor.addEventListener('change',e=>{if(e.target.type!=='file'&&e.target!==filter)changed()});
  editor.onsubmit=async e=>{e.preventDefault();save.disabled=true;try{
    const v=structuredClone(d),fd=new FormData(editor);
    for(const k of ['brandName','email','phone','whatsapp','address','logo','heroImage','brandColor','navyColor','darkBrandColor'])v[k]=String(fd.get(k));
    v.radius=Number(fd.get('radius'));for(const k of Object.keys(v.sections))v.sections[k]=fd.has('section.'+k);
    for(const l of ['fr','en'])for(const k of Object.keys(v.copy[l]))v.copy[l][k]=String(fd.get('copy.'+l+'.'+k));
    await api('website/admin',{action:'save',revision:state.draftRevision,config:v});await success('Draft saved. Publish when ready.');
  }catch(e){msg(e.message);save.disabled=false}};
  actions.append(save,publish);editor.append(actions);
  const history=card('Publication history','Restore a previous published revision to draft, review it, then publish. Older versions remain available.');
  for(const r of state.history){const line=item('Revision '+r.revision,r.at+' · '+r.actor);
    line.append(btn('Restore to draft',async()=>{if(!confirm('Replace the current draft with revision '+r.revision+'?'))return;await api('website/admin',{action:'restore',revision:state.draftRevision,from:r.revision});await success('Previous revision restored to draft.');}));history.append(line)}
  root.append(history);
}
