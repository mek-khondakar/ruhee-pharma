/* Ruhee Pharma public PWA, independent of the catalogue and staff portal. */
(()=>{
 'use strict';
 const copy={
 en:{install:'Install App',title:'Install Ruhee Pharma',close:'Close',done:'Got it',intro:'Use Ruhee Pharma as an app on your home screen or desktop. No separate download or account required.',android:['Open this website in Chrome.','Open the menu (⋮), then Install and create shortcut or Add to Home screen.','Choose Install if offered and follow the prompts.'],ios:['Open this website in Safari.','Tap Share, then Add to Home Screen.','Tap Add to install.'],desktop:['Open this website in Chrome or Edge.','Look for the install icon in the address bar, or open the browser menu and choose Install page as app.','Confirm installation.'],unavailable:'If the browser does not offer installation, the website still works normally.',update:'Update available',updateInfo:'New website version is ready. Save any unfinished form before updating.',apply:'Update now',offline:'Offline — showing previously saved website content. Live requests, current stock and tracking require internet.',online:'Back online. Reload if you need fresh information.',installed:'App installed',retry:'If installation was cancelled, you can try again from the browser menu.'},
 fr:{install:'Installer l’application',title:'Installer Ruhee Pharma',close:'Fermer',done:'Compris',intro:'Utilisez Ruhee Pharma comme application sur votre écran d’accueil ou ordinateur. Aucun téléchargement séparé ni compte requis.',android:['Ouvrez ce site dans Chrome.','Ouvrez le menu (⋮), puis Installer et créer un raccourci ou Ajouter à l’écran d’accueil.','Choisissez Installer si disponible et suivez les instructions.'],ios:['Ouvrez ce site dans Safari.','Appuyez sur Partager, puis Sur l’écran d’accueil.','Appuyez sur Ajouter.'],desktop:['Ouvrez ce site dans Chrome ou Edge.','Recherchez l’icône d’installation ou choisissez Installer la page en tant qu’application dans le menu.','Confirmez l’installation.'],unavailable:'Si le navigateur ne propose pas l’installation, le site reste utilisable normalement.',update:'Mise à jour disponible',updateInfo:'Nouvelle version prête. Enregistrez tout formulaire en cours avant la mise à jour.',apply:'Mettre à jour',offline:'Hors ligne — contenu précédemment enregistré. Les demandes, stocks actuels et suivis nécessitent Internet.',online:'Connexion rétablie. Actualisez si nécessaire.',installed:'Application installée',retry:'Si vous avez annulé, réessayez depuis le menu du navigateur.'}
 };
 const l=()=>copy[document.documentElement.lang==='fr'?'fr':'en'];
 const inAppPath=document.documentElement.dataset.rpAppPath==='true'||/\/app\/(?:index\.html|products\.html)?$/.test(location.pathname);
 // The browser uses this explicit entry point to start the installation flow.
 const installRequested=inAppPath&&new URL(location.href).searchParams.get('install')==='1';
 const minimal=matchMedia('(display-mode: minimal-ui)'),overlay=matchMedia('(display-mode: window-controls-overlay)');
 const publicBase=new URL(inAppPath?'../':'./',location.href);
 const appBase=new URL('app/',publicBase);
 const publicPage=new URL(location.pathname.endsWith('products.html')?'products.html':'./',publicBase);
 const display=matchMedia('(display-mode: standalone)'), fullscreen=matchMedia('(display-mode: fullscreen)');
 let promptEvent=null, installed=false, registration=null, updating=false, offlineNote=false, backOnline=false, lastCheck=0,dismissedWorker=null,downloading=false;
 const isInstalled=()=>installed||display.matches||fullscreen.matches||minimal.matches||overlay.matches||navigator.standalone===true||document.referrer.startsWith('android-app://')||(inAppPath&&!installRequested);
 // Existing installations can migrate to the new scope; the OS may still require a one-time reinstall.
 if(!inAppPath&&isInstalled()){const next=new URL(location.pathname.endsWith('products.html')?'products.html':'./',appBase);next.search=location.search;next.hash=location.hash;location.replace(next.href);return}
 const make=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt)e.textContent=txt;return e};
 const actions=make('aside','rp-pwa-actions');actions.setAttribute('aria-label','Ruhee Pharma app');
 const install=make('button','rp-pwa-button');install.type='button';install.id='rpPwaInstall';install.hidden=isInstalled();
 // Trusted, static icon markup, no external assets.
 install.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/></svg><span></span>';
 const label=install.querySelector('span');
 const settings=make('button','rp-pwa-button rp-pwa-settings');settings.type='button';settings.id='rpPwaSettings';
 settings.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="12" cy="19" r="1.8"/></svg>';
 const controls=make('div','rp-pwa-controls');controls.append(install,settings);
 const network=make('div','rp-pwa-notice');network.id='rpPwaNetwork';network.setAttribute('role','status');network.hidden=true;
 const update=make('div','rp-pwa-notice');update.id='rpPwaUpdate';update.hidden=true;update.setAttribute('role','status');
 const updateText=make('div');const updateBtn=make('button','rp-pwa-button rp-pwa-update');updateBtn.type='button';updateBtn.id='rpPwaApplyUpdate';const dismiss=make('button','rp7-dismiss','×');dismiss.type='button';dismiss.onclick=()=>{dismissedWorker=registration?.waiting;update.hidden=true};update.append(updateText,updateBtn,dismiss);
 actions.append(network,update,controls);document.body.append(actions);
 const dialog=make('dialog','rp-pwa-dialog');dialog.id='rpPwaDialog';dialog.setAttribute('aria-labelledby','rpPwaTitle');
 const heading=make('div','rp-pwa-dialog-heading'), brand=make('img');brand.src='assets/app-icon-192.png';brand.alt='';brand.width=52;brand.height=52;
 const title=make('h2');title.id='rpPwaTitle';const close=make('button','rp-pwa-close','×');close.type='button';heading.append(brand,title,close);
 const intro=make('p'), steps=make('ol'), hint=make('p'), nativeInstall=make('button','rp-pwa-button rp-pwa-done'), done=make('button','rp-pwa-button rp-pwa-done');nativeInstall.type='button';nativeInstall.hidden=true;nativeInstall.onclick=()=>{dialog.close();askInstall()};done.type='button';dialog.append(heading,intro,steps,hint,nativeInstall,done);document.body.append(dialog);
 const settingsDialog=make('dialog','rp-pwa-dialog rp-pwa-settings-dialog');settingsDialog.id='rpPwaSettingsDialog';
 settingsDialog.setAttribute('aria-labelledby','rpPwaSettingsTitle');
 const settingsHead=make('div','rp-pwa-dialog-heading'),settingsTitle=make('h2');settingsTitle.id='rpPwaSettingsTitle';
 const settingsClose=make('button','rp-pwa-close','×');settingsClose.type='button';settingsHead.append(settingsTitle,settingsClose);
 const viewTitle=make('p','rp-pwa-view-title'),views=make('div','rp-pwa-view-options');views.setAttribute('role','group');
 const viewButtons=['auto','mobile','desktop'].map(value=>{const b=make('button','rp-pwa-button');b.type='button';b.dataset.mode=value;views.append(b);b.addEventListener('click',()=>{window.RuheeLayout?.setMode(value);render()});return b});
 const viewStatus=make('p','rp-pwa-view-status'),settingsStatus=make('p','rp-pwa-view-status');settingsStatus.setAttribute('role','status');
 const refresh=make('button','rp-pwa-button rp-pwa-menu-button'),check=make('button','rp-pwa-button rp-pwa-menu-button'),openBrowser=make('a','rp-pwa-button rp-pwa-menu-button'),share=make('button','rp-pwa-button rp-pwa-menu-button'),copyLink=make('button','rp-pwa-button rp-pwa-menu-button');
 for(const button of [refresh,check,share,copyLink])button.type='button';
 openBrowser.target='_blank';openBrowser.rel='noopener noreferrer';openBrowser.href=publicPage.href;
 const connection=make('p','rp7-status'),version=make('p','rp7-version'),download=make('button','rp-pwa-button rp-pwa-menu-button');download.type='button';const progress=make('p','rp-pwa-view-status');progress.setAttribute('role','status');settingsDialog.append(settingsHead,viewTitle,views,viewStatus,connection,version,refresh,check,download,progress,openBrowser,share,copyLink,settingsStatus);document.body.append(settingsDialog);
 const sc=()=>document.documentElement.lang==='fr'?{title:'Paramètres de l’application',view:'Affichage',auto:'Auto',mobile:'Mobile',desktop:'Ordinateur',using:'Vue actuelle :',refresh:'Actualiser',check:'Rechercher une mise à jour',browser:'Ouvrir dans le navigateur',share:'Partager le site',copyLink:'Copier le lien',save:'Enregistrez vos formulaires avant d’actualiser.',checking:'Recherche en cours…',current:'Aucune nouvelle mise à jour détectée.',available:'Mise à jour prête. Fermez les paramètres pour continuer.',failed:'Impossible de vérifier. Réessayez en ligne.',copied:'Lien copié.',shareError:'Copiez le lien depuis le navigateur.',browserHint:'Si le lien revient dans l’application, copiez-le et ouvrez Chrome.'}:{title:'App settings',view:'Display mode',auto:'Auto',mobile:'Mobile',desktop:'Desktop',using:'Current view:',refresh:'Refresh app',check:'Check for updates',browser:'Open in browser',share:'Share website',copyLink:'Copy website link',save:'Save unfinished forms before refreshing.',checking:'Checking…',current:'No new update detected.',available:'Update ready. Close settings to continue.',failed:'Unable to check. Try again online.',copied:'Link copied.',shareError:'Copy the link from your browser.',browserHint:'If the link opens the app again, copy the link and open Chrome manually.'};
 settings.onclick=()=>{settingsStatus.textContent='';render();settingsDialog.showModal()};
 settingsClose.onclick=()=>settingsDialog.close();
 settingsDialog.addEventListener('click',e=>{if(e.target===settingsDialog)settingsDialog.close()});
 refresh.onclick=()=>{if(confirm(sc().save))location.reload()};
 openBrowser.addEventListener('click',()=>{settingsStatus.textContent=sc().browserHint});
 copyLink.onclick=async()=>{try{await navigator.clipboard.writeText(publicBase.href);settingsStatus.textContent=sc().copied}catch{settingsStatus.textContent=publicBase.href}};
 share.onclick=async()=>{const url=publicBase.href;try{if(navigator.share){await navigator.share({title:'Ruhee Pharma',url});return}await navigator.clipboard.writeText(url);settingsStatus.textContent=sc().copied}catch(e){if(e.name!=='AbortError')settingsStatus.textContent=sc().shareError}};
 check.onclick=async()=>{settingsStatus.textContent=sc().checking;check.disabled=true;try{if(!registration||!navigator.onLine)throw Error();await registration.update();dismissedWorker=null;showUpdate();settingsStatus.textContent=registration.waiting?sc().available:registration.installing?sc().checking:sc().current;if(registration.installing){const worker=registration.installing;worker.addEventListener('statechange',()=>{if(worker.state==='installed'){showUpdate();settingsStatus.textContent=sc().available}else if(worker.state==='redundant')settingsStatus.textContent=sc().failed})}}catch{settingsStatus.textContent=sc().failed}finally{check.disabled=false}};
 const extra=()=>document.documentElement.lang==='fr'?{dismiss:'Masquer la mise à jour',online:'En ligne',offline:'Hors ligne',version:'Version du site 8.1 · PWA 3.1.2',download:'Enregistrer le catalogue hors ligne',preparing:'Préparation du catalogue…',saved:'Images enregistrées : ',failed:'Téléchargement indisponible. Réessayez en ligne.',update:'Mettre à jour'}:{dismiss:'Dismiss update',online:'Online',offline:'Offline',version:'Website 8.1 · PWA 3.1.2',download:'Save catalogue for offline use',preparing:'Preparing catalogue…',saved:'Images saved: ',failed:'Download unavailable. Try again online.',update:'Update now'};
 download.onclick=()=>{if(downloading||!navigator.onLine||!registration?.active)return;if(registration.waiting){dismissedWorker=null;showUpdate();settingsStatus.textContent=sc().available;return}downloading=true;progress.textContent=extra().preparing;render();registration.active.postMessage({type:'RUHEE_CACHE_CATALOGUE'});setTimeout(()=>{if(downloading){downloading=false;progress.textContent=extra().failed;render()}},120000)};
 const platform=()=>/iPhone|iPad|iPod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)?'ios':/Android/i.test(navigator.userAgent)?'android':'desktop';
 function render(){
   const c=l(),t=sc(),layout=window.RuheeLayout;settings.setAttribute('aria-label',t.title);settings.title=t.title;settingsTitle.textContent=t.title;settingsClose.setAttribute('aria-label',c.close);viewTitle.textContent=t.view;views.setAttribute('aria-label',t.view);for(const b of viewButtons){b.textContent=t[b.dataset.mode];b.setAttribute('aria-pressed',String((layout?.mode||'auto')===b.dataset.mode))}viewStatus.textContent=t.using+' '+t[layout?.view||'desktop'];refresh.textContent=t.refresh;check.textContent=t.check;openBrowser.textContent=t.browser;share.textContent=t.share;copyLink.textContent=t.copyLink;
   if(isInstalled()&&dialog.open)dialog.close();
   label.textContent=c.install;install.setAttribute('aria-label',c.install);install.hidden=isInstalled();
   nativeInstall.textContent=c.install;nativeInstall.hidden=!promptEvent||isInstalled();title.textContent=c.title;close.setAttribute('aria-label',c.close);done.textContent=c.done;intro.textContent=c.intro;
   steps.replaceChildren(...c[platform()].map(s=>make('li','',s)));hint.textContent=c.unavailable;
   updateText.textContent=c.update;updateText.title=c.updateInfo;updateBtn.textContent=c.apply;dismiss.setAttribute('aria-label',extra().dismiss);dismiss.title=extra().dismiss;connection.dataset.offline=String(!navigator.onLine||offlineNote);connection.textContent=(!navigator.onLine||offlineNote)?extra().offline:extra().online;version.textContent=extra().version;download.textContent=extra().download;download.disabled=downloading||!navigator.onLine||!registration?.active;
   network.hidden=!offlineNote&&!backOnline;network.textContent=offlineNote?c.offline:backOnline?c.online:'';
   const footer=document.getElementById('installLink');if(footer){footer.hidden=isInstalled();footer.setAttribute('aria-label',c.install)}
 }
 function showInstructions(retry=false){render();if(retry)hint.textContent=l().retry+' '+l().unavailable;if(!dialog.open)dialog.showModal()}
 async function askInstall(){if(isInstalled())return;if(!inAppPath){const target=new URL(appBase);target.searchParams.set('install','1');location.assign(target.href);return}if(!promptEvent){showInstructions();return}const pending=promptEvent;promptEvent=null;try{await pending.prompt();const result=await pending.userChoice;if(result.outcome==='accepted'){installed=true;render()}else showInstructions(true)}catch{showInstructions(true)}}
 window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();if(inAppPath){promptEvent=event;render()}});
 window.addEventListener('appinstalled',()=>{installed=true;promptEvent=null;if(dialog.open)dialog.close();render()});
 for(const mode of [display,fullscreen,minimal,overlay])mode.addEventListener?.('change',render);
 window.addEventListener('pageshow',render);
 install.addEventListener('click',askInstall);close.addEventListener('click',()=>dialog.close());done.addEventListener('click',()=>dialog.close());
 dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
 // Existing footer handler remains as a fallback if this script cannot load.
 document.addEventListener('click',e=>{if(e.target.closest?.('#installLink')){e.preventDefault();e.stopImmediatePropagation();askInstall()}},true);
 new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 const setOffline=()=>{offlineNote=true;backOnline=false;render()};
 const setOnline=()=>{if(offlineNote){offlineNote=false;backOnline=true;render();setTimeout(()=>{backOnline=false;render()},6000)}checkUpdates()};
 window.addEventListener('offline',setOffline);window.addEventListener('online',setOnline);offlineNote=!navigator.onLine;
 function showUpdate(){update.hidden=!(registration?.waiting&&navigator.serviceWorker.controller&&registration.waiting!==dismissedWorker)}
 async function checkUpdates(){if(!registration||!navigator.onLine||Date.now()-lastCheck<60000)return;lastCheck=Date.now();try{await registration.update();showUpdate()}catch{}}
 if('serviceWorker' in navigator&&window.isSecureContext){
   navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(reg=>{
     registration=reg;showUpdate();render();const watch=()=>{const worker=reg.installing;if(worker)worker.addEventListener('statechange',()=>{if(worker.state==='installed')showUpdate()})};watch();reg.addEventListener('updatefound',watch);navigator.serviceWorker.controller?.postMessage({type:'RUHEE_STATUS'});checkUpdates();
   }).catch(()=>{});
   navigator.serviceWorker.addEventListener('controllerchange',()=>{if(updating){updating=false;location.reload()}else{update.hidden=true;render()}});
   navigator.serviceWorker.addEventListener('message',e=>{if(e.data?.type==='RUHEE_OFFLINE')setOffline();if(e.data?.type==='RUHEE_CACHE_PROGRESS'){progress.textContent=extra().saved+e.data.done+' / '+e.data.total;if(e.data.finished){downloading=false;render()}}});
 }
 updateBtn.addEventListener('click',()=>{if(!registration?.waiting)return;if(!confirm(sc().save))return;updating=true;updateBtn.disabled=true;const worker=registration.waiting;worker.addEventListener('statechange',()=>{if(worker.state==='activated'&&updating){updating=false;location.reload()}});worker.postMessage({type:'RUHEE_ACTIVATE'});setTimeout(()=>{if(updating){updating=false;updateBtn.disabled=false;showUpdate()}},12000)});
 window.addEventListener('resize',render,{passive:true});
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){render();checkUpdates()}});
 render();
 if(inAppPath&&!isInstalled()&&new URL(location.href).searchParams.get('install')==='1'){const clean=new URL(location.href);clean.searchParams.delete('install');history.replaceState(history.state,'',clean);showInstructions()}
})();
