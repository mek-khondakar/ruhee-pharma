/* Production Auth session and bounded API requests; local hosting retains its endpoints. */
(() => {
  'use strict';
  const cfg=window.RuheePublicConfig;
  const hosted=!!cfg&&location.hostname==='mek-khondakar.github.io'&&location.pathname.startsWith('/ruhee-pharma/');
  const admin=hosted&&location.pathname.endsWith('/admin.html'), key='ruhee-supabase-session';
  const read=()=>{try{return JSON.parse(sessionStorage.getItem(key)||'null')}catch{return null}};
  const write=v=>{try{if(v)sessionStorage.setItem(key,JSON.stringify(v));else sessionStorage.removeItem(key)}catch{}};
  let refreshing=null,generation=0;
  const timedFetch=(url,options={})=>{const controller=new AbortController(),signal=options.signal;const cancel=()=>controller.abort();if(signal?.aborted)cancel();else signal?.addEventListener('abort',cancel,{once:true});const timer=setTimeout(cancel,25000);return fetch(url,{...options,signal:controller.signal}).finally(()=>{clearTimeout(timer);signal?.removeEventListener('abort',cancel)})};
  async function auth(path,body,token){
    const response=await timedFetch(cfg.url+'/auth/v1/'+path,{method:'POST',headers:{apikey:cfg.key,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body||{})});
    let v;try{v=await response.json()}catch{v={}}if(!response.ok){const e=Error(v.msg||v.message||v.error_description||'Authentication failed');e.status=response.status;throw e}return v;
  }
  function store(v,prior){const s={token:v.access_token,refresh:v.refresh_token||prior?.refresh||null,expires:Date.now()+Math.max(0,(v.expires_in||3600)-60)*1000};if(!s.token)throw Error('Sign in failed');write(s);return s}
  async function session(){
    const s=read();if(!s)return null;if(Date.now()<s.expires)return s;
    if(!s.refresh){write(null);return null}
    if(!refreshing){const g=generation;refreshing=auth('token?grant_type=refresh_token',{refresh_token:s.refresh}).then(v=>g===generation?store(v,s):null).catch(e=>{if(e.status===400||e.status===401){if(g===generation)write(null);return null}throw e}).finally(()=>{refreshing=null})}
    return refreshing;
  }
  async function request(path,options={}){
    if(!hosted)return timedFetch(path,options);
    const route=String(path).replace(/^\/api\//,'');
    const s=admin?await session():null;
    return timedFetch(cfg.url+'/functions/v1/ruhee-api?route='+encodeURIComponent(route),{...options,cache:'no-store',headers:{...Object.fromEntries(new Headers(options.headers||{}).entries()),apikey:cfg.key,...(s?{Authorization:'Bearer '+s.token}:{})}});
  }
  async function login(email,password){
    const v=await auth('token?grant_type=password',{email,password});generation++;store(v);
    try{const r=await request('/api/enterprise/me');const actor=await r.json();if(!r.ok)throw Error('This email is not authorized for the Ruhee Pharma workspace.');return actor}catch(e){write(null);throw e}
  }
  async function signup(email,password){
    if(typeof password!=='string'||password.length<12)throw Error('Use at least 12 characters.');
    await auth('signup?redirect_to='+encodeURIComponent(location.origin+'/ruhee-pharma/admin.html'),{email,password});
  }
  async function logout(){generation++;const s=read();write(null);try{if(s?.token)await auth('logout',{},s.token)}catch{}}
  if(admin&&location.hash.includes('access_token=')){
    const params=new URLSearchParams(location.hash.slice(1)),token=params.get('access_token'),seconds=Number(params.get('expires_in')||3600);
    history.replaceState(history.state,'',location.pathname+location.search);
    if(token&&Number.isFinite(seconds)&&seconds>60)store({access_token:token,refresh_token:params.get('refresh_token'),expires_in:Math.min(seconds,3600)});
  }
  // Reuse the same key for a retry of the exact same form body; no contact information is stored on disk.
  const submissions=new Map();
  function submission(route,body){
    const fingerprint=JSON.stringify(body),previous=submissions.get(route);
    const id=previous?.fingerprint===fingerprint?previous.id:crypto.randomUUID();
    submissions.set(route,{id,fingerprint});return {...body,submissionId:id};
  }
  const complete=route=>submissions.delete(route);
  window.RuheeBackend={hosted,request,login,signup,logout,submission,complete};
})();
