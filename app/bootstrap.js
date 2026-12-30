/* First visit: activate the scoped app worker, then load the requested shared website page. */
(()=>{
'use strict';
const status=document.getElementById('status'), expected=new URL('sw.js',location.href).href;
const key='ruhee-app-bootstrap:'+location.pathname;
let reloading=false;
function finish(){
 if(reloading||navigator.serviceWorker.controller?.scriptURL!==expected)return;
 reloading=true;
 try{const since=Number(sessionStorage.getItem(key));if(since&&Date.now()-since<8000){status.textContent='Please refresh the page. / Veuillez actualiser la page.';return}sessionStorage.setItem(key,String(Date.now()))}catch{}
 location.reload();
}
if(!('serviceWorker' in navigator)||!isSecureContext){status.textContent='App unavailable in this browser. Open the website instead. / Ouvrez le site web.';return}
navigator.serviceWorker.addEventListener('controllerchange',finish);
navigator.serviceWorker.register(expected,{scope:'./',updateViaCache:'none'}).then(finish).catch(()=>{status.textContent='Unable to prepare the app. Open the website and try again online. / Réessayez en ligne.'});
setTimeout(()=>{if(!reloading)status.textContent='Still preparing. Check your connection, or open the website. / Vérifiez votre connexion.'},15000);
})();
