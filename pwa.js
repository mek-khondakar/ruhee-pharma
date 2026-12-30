/* Ruhee Pharma public PWA, independent of the catalogue and staff portal. */
(()=>{
 'use strict';
 const copy={
 en:{install:'Install App',title:'Install Ruhee Pharma',close:'Close',done:'Got it',intro:'Use Ruhee Pharma as an app on your home screen or desktop. No separate download or account required.',android:['Open this website in Chrome.','Open the menu (⋮), then Install and create shortcut or Add to Home screen.','Choose Install if offered and follow the prompts.'],ios:['Open this website in Safari.','Tap Share, then Add to Home Screen.','Tap Add to install.'],desktop:['Open this website in Chrome or Edge.','Look for the install icon in the address bar, or open the browser menu and choose Install page as app.','Confirm installation.'],unavailable:'If the browser does not offer installation, the website still works normally.',update:'Update available',updateInfo:'New website version is ready. Save any unfinished form before updating.',apply:'Update now',offline:'Offline — showing previously saved website content. Live requests, current stock and tracking require internet.',online:'Back online. Reload if you need fresh information.',installed:'App installed',retry:'If installation was cancelled, you can try again from the browser menu.'},
 fr:{install:'Installer l’application',title:'Installer Ruhee Pharma',close:'Fermer',done:'Compris',intro:'Utilisez Ruhee Pharma comme application sur votre écran d’accueil ou ordinateur. Aucun téléchargement séparé ni compte requis.',android:['Ouvrez ce site dans Chrome.','Ouvrez le menu (⋮), puis Installer et créer un raccourci ou Ajouter à l’écran d’accueil.','Choisissez Installer si disponible et suivez les instructions.'],ios:['Ouvrez ce site dans Safari.','Appuyez sur Partager, puis Sur l’écran d’accueil.','Appuyez sur Ajouter.'],desktop:['Ouvrez ce site dans Chrome ou Edge.','Recherchez l’icône d’installation ou choisissez Installer la page en tant qu’application dans le menu.','Confirmez l’installation.'],unavailable:'Si le navigateur ne propose pas l’installation, le site reste utilisable normalement.',update:'Mise à jour disponible',updateInfo:'Nouvelle version prête. Enregistrez tout formulaire en cours avant la mise à jour.',apply:'Mettre à jour',offline:'Hors ligne — contenu précédemment enregistré. Les demandes, stocks actuels et suivis nécessitent Internet.',online:'Connexion rétablie. Actualisez si nécessaire.',installed:'Application installée',retry:'Si vous avez annulé, réessayez depuis le menu du navigateur.'}
 };
 const l=()=>copy[document.documentElement.lang==='fr'?'fr':'en'];
 const display=matchMedia('(display-mode: standalone)'), fullscreen=matchMedia('(display-mode: fullscreen)');
 let promptEvent=null, installed=false, registration=null, updating=false, offlineNote=false, backOnline=false, lastCheck=0;
 const isInstalled=()=>installed||display.matches||fullscreen.matches||navigator.standalone===true;
 const make=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt)e.textContent=txt;return e};
 const actions=make('aside','rp-pwa-actions');actions.setAttribute('aria-label','Ruhee Pharma app');
 const install=make('button','rp-pwa-button');install.type='button';install.id='rpPwaInstall';
 // Trusted, static icon markup, no external assets.
 install.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/></svg><span></span>';
 const label=install.querySelector('span');
 const network=make('div','rp-pwa-notice');network.id='rpPwaNetwork';network.setAttribute('role','status');network.hidden=true;
 const update=make('div','rp-pwa-notice');update.id='rpPwaUpdate';update.hidden=true;update.setAttribute('role','status');
 const updateText=make('div');const updateBtn=make('button','rp-pwa-button rp-pwa-update');updateBtn.type='button';updateBtn.id='rpPwaApplyUpdate';update.append(updateText,updateBtn);
 actions.append(network,update,install);document.body.append(actions);
 const dialog=make('dialog','rp-pwa-dialog');dialog.id='rpPwaDialog';dialog.setAttribute('aria-labelledby','rpPwaTitle');
 const heading=make('div','rp-pwa-dialog-heading'), brand=make('img');brand.src='assets/app-icon-192.png';brand.alt='';brand.width=52;brand.height=52;
 const title=make('h2');title.id='rpPwaTitle';const close=make('button','rp-pwa-close','×');close.type='button';heading.append(brand,title,close);
 const intro=make('p'), steps=make('ol'), hint=make('p'), done=make('button','rp-pwa-button rp-pwa-done');done.type='button';dialog.append(heading,intro,steps,hint,done);document.body.append(dialog);
 const platform=()=>/iPhone|iPad|iPod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)?'ios':/Android/i.test(navigator.userAgent)?'android':'desktop';
 function render(){
   const c=l();label.textContent=c.install;install.setAttribute('aria-label',c.install);install.hidden=isInstalled();
   title.textContent=c.title;close.setAttribute('aria-label',c.close);done.textContent=c.done;intro.textContent=c.intro;
   steps.replaceChildren(...c[platform()].map(s=>make('li','',s)));hint.textContent=c.unavailable;
   updateText.textContent=c.update+' — '+c.updateInfo;updateBtn.textContent=c.apply;
   network.hidden=!offlineNote&&!backOnline;network.textContent=offlineNote?c.offline:backOnline?c.online:'';
   const footer=document.getElementById('installLink');if(footer){footer.hidden=isInstalled();footer.setAttribute('aria-label',c.install)}
 }
 function showInstructions(retry=false){render();if(retry)hint.textContent=l().retry+' '+l().unavailable;if(!dialog.open)dialog.showModal()}
 async function askInstall(){if(isInstalled())return;if(!promptEvent){showInstructions();return}const pending=promptEvent;promptEvent=null;try{await pending.prompt();const result=await pending.userChoice;if(result.outcome==='accepted'){installed=true;render()}else showInstructions(true)}catch{showInstructions(true)}}
 window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();promptEvent=event;render()});
 window.addEventListener('appinstalled',()=>{installed=true;promptEvent=null;if(dialog.open)dialog.close();render()});
 display.addEventListener?.('change',render);fullscreen.addEventListener?.('change',render);
 install.addEventListener('click',askInstall);close.addEventListener('click',()=>dialog.close());done.addEventListener('click',()=>dialog.close());
 dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
 // Existing footer handler remains as a fallback if this script cannot load.
 document.addEventListener('click',e=>{if(e.target.closest?.('#installLink')){e.preventDefault();e.stopImmediatePropagation();askInstall()}},true);
 new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 const setOffline=()=>{offlineNote=true;backOnline=false;render()};
 const setOnline=()=>{if(offlineNote){offlineNote=false;backOnline=true;render();setTimeout(()=>{backOnline=false;render()},6000)}checkUpdates()};
 window.addEventListener('offline',setOffline);window.addEventListener('online',setOnline);offlineNote=!navigator.onLine;
 function showUpdate(){if(registration?.waiting&&navigator.serviceWorker.controller)update.hidden=false}
 async function checkUpdates(){if(!registration||!navigator.onLine||Date.now()-lastCheck<60000)return;lastCheck=Date.now();try{await registration.update();showUpdate()}catch{}}
 if('serviceWorker' in navigator&&window.isSecureContext){
   navigator.serviceWorker.register('./sw.js').then(reg=>{
     registration=reg;showUpdate();const watch=()=>{const worker=reg.installing;if(worker)worker.addEventListener('statechange',()=>{if(worker.state==='installed')showUpdate()})};watch();reg.addEventListener('updatefound',watch);navigator.serviceWorker.controller?.postMessage({type:'RUHEE_STATUS'});checkUpdates();
   }).catch(()=>{});
   navigator.serviceWorker.addEventListener('controllerchange',()=>{if(updating){updating=false;location.reload()}else{update.hidden=true}});
   navigator.serviceWorker.addEventListener('message',e=>{if(e.data?.type==='RUHEE_OFFLINE')setOffline()});
 }
 updateBtn.addEventListener('click',()=>{if(!registration?.waiting)return;updating=true;updateBtn.disabled=true;registration.waiting.postMessage({type:'RUHEE_ACTIVATE'});setTimeout(()=>{if(updating){updating=false;updateBtn.disabled=false}},12000)});
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')checkUpdates()});
 render();
})();
