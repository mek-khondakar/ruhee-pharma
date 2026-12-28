/* GitHub Pages uses the hosted Supabase API; local Node hosting retains its original APIs. */
(() => {
  'use strict';
  const cfg=window.RuheePublicConfig;
  const hosted=!!cfg&&location.hostname==='mek-khondakar.github.io'&&location.pathname.startsWith('/ruhee-pharma/');
  const key='ruhee-supabase-session';
  const read=()=>{try{return JSON.parse(sessionStorage.getItem(key)||'null')}catch{return null}};
  const write=v=>{try{if(v)sessionStorage.setItem(key,JSON.stringify(v));else sessionStorage.removeItem(key)}catch{}};
  function session(){const s=read();if(!s||Date.now()>=s.expires){write(null);return null}return s}
  async function auth(path,body,token){
    const response=await fetch(cfg.url+'/auth/v1/'+path,{method:'POST',headers:{apikey:cfg.key,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body||{})});
    let v;try{v=await response.json()}catch{v={}}if(!response.ok)throw Error(v.msg||v.message||v.error_description||'Authentication failed');return v;
  }
  async function request(path,options={}){
    if(!hosted)return fetch(path,options);
    const route=String(path).replace(/^\/api\//,'');
    const s=session();
    return fetch(cfg.url+'/functions/v1/ruhee-api?route='+encodeURIComponent(route),{...options,cache:'no-store',headers:{...Object.fromEntries(new Headers(options.headers||{}).entries()),apikey:cfg.key,...(s?{Authorization:'Bearer '+s.token}:{})}});
  }
  async function login(email,password){
    const v=await auth('token?grant_type=password',{email,password});
    if(!v.access_token)throw Error('Sign in failed');
    write({token:v.access_token,expires:Date.now()+Math.max(0,(v.expires_in||3600)-30)*1000});
    try{const r=await request('/api/enterprise/me');const actor=await r.json();if(!r.ok)throw Error('This email is not authorized for the Ruhee Pharma workspace.');return actor}catch(e){write(null);throw e}
  }
  async function signup(email,password){
    // The password is submitted directly to Supabase Auth over TLS, never to GitHub.
    if(typeof password!=='string'||password.length<12)throw Error('Use at least 12 characters.');
    await auth('signup?redirect_to='+encodeURIComponent(location.origin+'/ruhee-pharma/admin.html'),{email,password});
  }
  async function logout(){const s=session();try{if(s)await auth('logout',{},s.token)}catch{}finally{write(null)}}
  if(hosted&&location.pathname.endsWith('/admin.html')&&location.hash.includes('access_token=')){
    const params=new URLSearchParams(location.hash.slice(1)),token=params.get('access_token'),seconds=Number(params.get('expires_in')||3600);
    history.replaceState(history.state,'',location.pathname+location.search);
    if(token&&Number.isFinite(seconds)&&seconds>30)write({token,expires:Date.now()+Math.min(seconds-30,3600)*1000});
  }
  window.RuheeBackend={hosted,request,login,signup,logout};
})();
