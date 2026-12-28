import base64,hashlib,hmac,http.cookiejar,json,os,struct,subprocess,tempfile,time,urllib.request,urllib.error
from pathlib import Path
root=Path(__file__).resolve().parents[1]
with tempfile.TemporaryDirectory() as t:
 env={**os.environ,'RUHEE_DATA_DIR':t,'RUHEE_ADMIN_PASSWORD':'TestOnly-Owner-Password-2026','PORT':'8767'}
 proc=subprocess.Popen(['node','server.mjs'],cwd=root,env=env,stdout=subprocess.PIPE,stderr=subprocess.PIPE)
 def session():return urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
 owner=session();staff=session();public=session()
 def req(op,url,data=None,expect=200):
  r=urllib.request.Request('http://127.0.0.1:8767'+url,data=None if data is None else json.dumps(data).encode(),headers={'Content-Type':'application/json'})
  try:
   with op.open(r,timeout=5) as v:code=v.status;raw=v.read()
  except urllib.error.HTTPError as e:code=e.code;raw=e.read()
  assert code==expect,(url,code,raw[:500])
  return json.loads(raw) if url.startswith('/api') else raw
 def E(key,data=None,expect=200,op=owner):return req(op,'/api/enterprise/'+key,data,expect)
 def otp(secret):
  key=base64.b32decode(secret);h=hmac.new(key,struct.pack('>Q',int(time.time())//30),hashlib.sha1).digest();off=h[-1]&15;return f'{(struct.unpack(">I",h[off:off+4])[0]&0x7fffffff)%1000000:06d}'
 try:
  for _ in range(150):
   try:req(public,'/api/health');break
   except OSError:
    if proc.poll() is not None:raise RuntimeError(proc.stderr.read().decode())
    time.sleep(.1)
  orig=req(public,'/api/catalogue-full');assert len(orig['products'])==39 and len(orig['categories'])==9
  E('products',expect=401,op=public)
  req(owner,'/api/admin/login',{'username':'owner','password':'TestOnly-Owner-Password-2026'})
  assert E('me')['role']=='admin'
  cat=E('categories',{'fr':'TEST Synthétique','en':'TEST Synthetic'})['idx'];assert cat==9
  img=next((root.parent/'assets').glob('*.png'));media=E('media',{'data':base64.b64encode(img.read_bytes()).decode()},201)['url'];assert req(public,media)==img.read_bytes()
  product={'id':'test-product-only','name':'Synthetic test product','category':cat,'photos':[media],'manufacturer':'Test only','origin':'','packSize':'','dosageForm':'','composition':''}
  E('products',product);assert len(req(public,'/api/catalogue-full')['products'])==40
  E('products',{**product,'name':'Synthetic edited'});assert b'Synthetic edited' in req(public,'/product-test-product-only.html')
  E('inventory',{'id':product['id'],'delta':12,'reason':'Synthetic opening count'});E('inventory',{'id':product['id'],'delta':-13,'reason':'Too much'},400);assert E('inventory',{'id':product['id'],'delta':-2,'reason':'Synthetic outgoing'})['quantity']==10
  quote=req(public,'/api/requests',{'name':'Test','company':'Test clinic','email':'test@example.invalid','items':[{'id':product['id'],'quantity':2}]},201)
  ref=quote['reference'];d=E('documents',{'reference':ref,'currency':'USD','lines':[{'id':product['id'],'unitMinor':150}]});assert d['totalMinor']==300
  E('shipments',{'reference':ref,'status':'dispatched','carrier':'Synthetic carrier','tracking':'TEST-ONLY'})
  tr=req(public,'/api/track',quote);assert tr['document']['totalMinor']==300 and tr['shipment']['status']=='dispatched'
  E('products',{'id':product['id'],'action':'archive'});assert len(req(public,'/api/catalogue-full')['products'])==39;req(public,'/product-test-product-only.html',expect=404)
  E('products',{'id':product['id'],'action':'restore'});assert len(req(public,'/api/catalogue-full')['products'])==40
  partner=req(public,'/api/partner',{'name':'Test','company':'Test Co','email':'test@example.invalid'},201);E('partners',{'reference':partner['reference'],'status':'approved'});assert req(public,'/api/partner-track',partner)['status']=='approved'
  inquiry=req(public,'/api/inquiry',{'name':'Test','email':'test@example.invalid','topic':'quality','message':'Synthetic test only'},201);E('inquiries',{'reference':inquiry['reference'],'status':'closed'})
  c=E('content',{'kind':'news','titleFr':'Test privé','titleEn':'Test private','bodyFr':'Texte test','bodyEn':'Test text','published':False});assert not req(public,'/api/content')
  E('content',{'id':c['id'],'kind':'news','titleFr':'Test publié','titleEn':'Test published','bodyFr':'Texte test','bodyEn':'Test text','published':True});assert len(req(public,'/api/content'))==1
  st=E('staff',{'username':'stock-test','role':'inventory','password':'TestOnly-Staff-Password'})
  req(staff,'/api/admin/login',{'username':'stock-test','password':'TestOnly-Staff-Password','code':'000000'},401)
  code=otp(st['secret']);req(staff,'/api/admin/login',{'username':'stock-test','password':'TestOnly-Staff-Password','code':code});assert E('me',op=staff)['role']=='inventory'
  E('staff',expect=403,op=staff);E('products',product,403,staff);E('inventory',op=staff)
  req(staff,'/api/admin/requests',expect=403);req(staff,'/api/website/admin',expect=403)
  E('staff',{'username':'stock-test','action':'disable'});E('me',expect=401,op=staff)
  events=E('outbox');assert len(events)>=5;E('outbox',{'id':events[0]['id'],'action':'dispatch'},503);E('outbox',{'id':events[0]['id'],'action':'acknowledge'})
  assert len(E('export')['products'])==40
  backup=req(owner,'/api/admin/backup',{});assert (Path(t)/backup['file']).is_file()
  print('PASS: original catalogue, category CRUD, media upload, product add/edit/archive/restore, stock adjustments and negative-stock rejection, RFQ, pro forma totals, shipment tracking, partner approval/tracking, support, content drafts/publishing, TOTP role login and role denial, disabled staff invalidation, outbox, ERP JSON export, backup.')
 finally:
  proc.terminate();proc.wait(timeout=5)
