/* Direct enquiries use the existing protected Support inbox; external apps remain optional. */
(() => {
 'use strict';
 const form=document.getElementById('enquiryForm');
 if(!form)return;
 const byId=id=>document.getElementById(id);
 const direct=byId('directSend'), status=byId('directContactStatus'), overlay=form.querySelector('.contact-transfer');
 const inputs=['enquiryName','enquiryCompany','enquiryEmail','enquirySubject','enquiryMessage'].map(byId);
 const buttons=[...form.querySelectorAll('button[type=submit]')];
 const copy={
 en:{send:'Send message',note:'Send directly to Ruhee Pharma’s professional inbox. Your contact details and message are stored for follow-up. Do not include personal medical information.',sending:'Sending your message…',success:'Message received!',receipt:'Your message was received by Ruhee Pharma’s support inbox. Reference: ',error:'Delivery could not be confirmed. Your message is still here. Please wait before retrying, or use Email or WhatsApp.',rate:'Too many requests. Please wait before retrying.',invalid:'Please check the form and try again.',offline:'Direct sending is unavailable in this preview. Use Email or WhatsApp.'},
 fr:{send:'Envoyer le message',note:'Envoyez directement votre demande à la boîte professionnelle de Ruhee Pharma. Vos coordonnées et votre message sont conservés pour le suivi. N’incluez pas de données médicales personnelles.',sending:'Envoi de votre message…',success:'Message reçu !',receipt:'Votre message a été reçu dans la boîte professionnelle de Ruhee Pharma. Référence : ',error:'Réception non confirmée. Votre message reste ici. Patientez avant de réessayer, ou utilisez Email ou WhatsApp.',rate:'Trop de demandes. Patientez avant de réessayer.',invalid:'Vérifiez le formulaire et réessayez.',offline:'Envoi direct indisponible dans cet aperçu. Utilisez Email ou WhatsApp.'}
 };
 let state='idle', result='', ref='';
 const tr=k=>copy[document.documentElement.lang==='fr'?'fr':'en'][k];
 const refresh=()=>{
   byId('directSendLabel').textContent=tr('send');byId('directContactNote').textContent=tr('note');
   overlay.querySelector('.transfer-copy').textContent=tr(state==='success'?'success':'sending');
   if(result){status.hidden=false;status.textContent=tr(result)+(result==='receipt'?ref:'');status.classList.toggle('is-error',result!=='receipt')}
 };
 const setResult=(kind,reference='')=>{result=kind;ref=reference;status.hidden=!kind;refresh()};
 new MutationObserver(refresh).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 const ready=location.protocol!=='file:'&&!!window.RuheeBackend;
 const syncOnline=()=>{if(state==='idle')direct.disabled=!ready||!navigator.onLine};window.addEventListener('online',syncOnline);window.addEventListener('offline',syncOnline);syncOnline();refresh();if(!ready)setResult('offline');
 const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
 form.addEventListener('submit',async e=>{
   if(e.submitter&&e.submitter!==direct)return; // existing mailto and WhatsApp paths unchanged
   e.preventDefault();e.stopImmediatePropagation();
   if(!ready||!navigator.onLine||state!=='idle')return;
   const [name,company,email,subject,message]=inputs.map(x=>x.value.trim());
   if(name.length<2||!subject||message.length<5){setResult('invalid');return}
   const body={topic:'general',name,email,message:'Subject: '+subject+(company?'\nCompany: '+company:'')+'\n\n'+message};
   if(body.message.length>1000){setResult('invalid');return}
   state='sending';setResult('');form.classList.add('is-sending');overlay.hidden=false;overlay.querySelector('.transfer-icon').textContent='➤';refresh();
   form.setAttribute('aria-busy','true');for(const b of buttons)b.disabled=true;for(const i of inputs)i.readOnly=true;
   const controller=new AbortController(), timeout=setTimeout(()=>controller.abort(),18000);
   try{
     const request=window.RuheeBackend.request('/api/inquiry',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(window.RuheeBackend.submission('inquiry',body)),signal:controller.signal});
     const [response]=await Promise.all([request,reduced()?Promise.resolve():wait(650)]);
     if(!response.ok){setResult(response.status===429?'rate':response.status===400?'invalid':'error');return}
     const data=await response.json();
     if(typeof data.reference!=='string'||!/^IN-[A-Z0-9]+$/i.test(data.reference))throw Error('Missing receipt');
     window.RuheeBackend.complete('inquiry');state='success';form.classList.add('is-success');overlay.querySelector('.transfer-icon').textContent='✓';setResult('receipt',data.reference);form.reset();window.RuheeDrafts?.clear('contact');
     if(!reduced())await wait(900);
   }catch{setResult('error')}
   finally{clearTimeout(timeout);state='idle';form.classList.remove('is-sending','is-success');overlay.hidden=true;form.removeAttribute('aria-busy');for(const b of buttons)b.disabled=false;for(const i of inputs)i.readOnly=false;syncOnline();refresh();status.focus?.({preventScroll:true})}
 },true);
})();

