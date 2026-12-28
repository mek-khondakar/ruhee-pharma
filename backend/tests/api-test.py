import os,tempfile,subprocess,time,json,urllib.request,urllib.error,http.cookiejar
from pathlib import Path
with tempfile.TemporaryDirectory() as tmp:
 env={**os.environ,'RUHEE_DATA_DIR':tmp,'RUHEE_ADMIN_PASSWORD':'TestOnly-Password-2026','PORT':'8766'}
 p=subprocess.Popen(['node','server.mjs'],env=env,stdout=subprocess.PIPE,stderr=subprocess.PIPE,cwd=Path(__file__).resolve().parents[1])
 jar=http.cookiejar.CookieJar();opener=urllib.request.build_opener(urllib.request.HTTPCookieProcessor(jar))
 def req(url,data=None,expected=200):
  r=urllib.request.Request('http://127.0.0.1:8766'+url,data=None if data is None else json.dumps(data).encode(),headers={'Content-Type':'application/json'})
  try:
   with opener.open(r,timeout=3) as v: code=v.status; result=v.read()
  except urllib.error.HTTPError as e:code=e.code;result=e.read()
  assert code==expected,(url,code,result[:200])
  return json.loads(result) if url.startswith('/api') else result
 try:
  for i in range(40):
   try:req('/api/health');break
   except (OSError,urllib.error.URLError):time.sleep(.1)
  assert b'Ruhee Pharma' in req('/')
  assert b'Rucef 1 g' in req('/product-rucef-1-g.html')
  req('/api/admin/requests',expected=401)
  form={'name':'Test user','company':'Test clinic','email':'test@example.invalid','message':'Synthetic test only','items':[{'id':'rucef-1-g','quantity':2}]}
  req('/api/requests',{**form,'items':[{'id':'nonexistent','quantity':2}]},400)
  v=req('/api/requests',form,201)
  assert req('/api/track',v)['status']=='received'
  req('/api/track',{**v,'code':'wrong'},404)
  req('/api/admin/login',{'password':'wrong'},401)
  req('/api/admin/login',{'password':'TestOnly-Password-2026'})
  assert len(req('/api/admin/requests'))==1
  req('/api/admin/requests',{'reference':v['reference'],'status':'quoted'})
  assert req('/api/track',v)['status']=='quoted'
  req('/api/admin/catalogue',{'id':'rucef-1-g','stock':'available','manufacturer':'SYNTHETIC TEST'})
  assert next(x for x in req('/api/catalogue') if x['id']=='rucef-1-g')['manufacturer']=='SYNTHETIC TEST'
  assert len(req('/api/admin/catalogue'))==39
  assert len(req('/api/admin/audit'))>=3
  name=req('/api/admin/backup',{})['file'];assert (Path(tmp)/name).stat().st_size>0
  req('/api/admin/logout',{});req('/api/admin/requests',expected=401)
  print('PASS: HTTP serving, product page, protected routes, invalid requests, RFQ submission, private tracking, admin login/status, inventory metadata, audit, SQLite backup and logout.')
 finally:p.terminate();p.wait(timeout=5)
