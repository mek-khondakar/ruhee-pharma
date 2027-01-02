"""Isolated SQLite regression. No real credentials or records."""
import os, json, tempfile, subprocess, time, urllib.request, urllib.error, http.cookiejar, copy
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
def session():return urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
with tempfile.TemporaryDirectory() as tmp:
 env={**os.environ,'RUHEE_DATA_DIR':tmp,'RUHEE_ADMIN_PASSWORD':'Synthetic-Test-Only-123!','PORT':'8768'}
 def start():
  p=subprocess.Popen(['node','server.mjs'],cwd=ROOT,env=env,stdout=subprocess.PIPE,stderr=subprocess.PIPE)
  for _ in range(60):
   try:
    with urllib.request.urlopen('http://127.0.0.1:8768/api/health',timeout=1):return p
   except OSError:
    if p.poll() is not None:raise RuntimeError(p.stderr.read().decode())
    time.sleep(.1)
  p.terminate();raise RuntimeError('Server failed to start')
 def req(op,p,data=None,status=200,headers=None):
  r=urllib.request.Request('http://127.0.0.1:8768'+p,data=None if data is None else json.dumps(data).encode(),headers={'Content-Type':'application/json',**(headers or {})})
  try:
   with op.open(r,timeout=5) as resp: code,raw=resp.status,resp.read()
  except urllib.error.HTTPError as e:code,raw=e.code,e.read()
  assert code==status,(p,code,raw[:500])
  return json.loads(raw) if p.startswith('/api/') else raw
 public,owner=session(),session();proc=start()
 try:
  original=req(public,'/api/website')
  assert original['config']['brandName']=='Ruhee Pharma' and original['revision']==0
  req(public,'/api/website/admin',status=401)
  req(public,'/api/website/admin',{'action':'publish','revision':0},status=401)
  req(owner,'/api/admin/login',{'username':'owner','password':env['RUHEE_ADMIN_PASSWORD']})
  initial=req(owner,'/api/website/admin')
  cfg=copy.deepcopy(initial['draft']);cfg.update(brandName='Synthetic Pharmacy Test',email='test@example.invalid',phone='+243 123 456 789',whatsapp='243123456789',address='Test address',brandColor='#123456',radius=12)
  cfg['copy']['en']['heroLine1']='Synthetic title only'
  cfg['copy']['fr']['heroLine1']='Titre synthétique'
  cfg['sections']['network']=False
  assert len(original['config']['heroSlider']['slides'])==5
  cfg['heroSlider']['slides'].reverse();cfg['heroSlider']['interval']=8;cfg['heroSlider']['autoplay']=False
  for invalid in [None,{'enabled':True,'autoplay':True,'interval':1,'slides':cfg['heroSlider']['slides']},{**cfg['heroSlider'],'slides':[]},{**cfg['heroSlider'],'slides':[cfg['heroSlider']['slides'][0]]*2},{**cfg['heroSlider'],'slides':[{'productId':'allerdine','image':'https://evil.invalid/a.png'}]}]:
   bad=copy.deepcopy(cfg);bad['heroSlider']=invalid;req(owner,'/api/website/admin',{'action':'save','revision':0,'config':bad},400)
  bad=copy.deepcopy(cfg);bad['logo']='https://evil.invalid/x.png'
  req(owner,'/api/website/admin',{'action':'save','revision':0,'config':bad},400)
  bad=copy.deepcopy(cfg);bad['brandColor']='red; background:url(x)'
  req(owner,'/api/website/admin',{'action':'save','revision':0,'config':bad},400)
  req(owner,'/api/website/admin',{'action':'save','revision':0,'config':cfg},403,{'Origin':'https://evil.invalid'})
  draft=req(owner,'/api/website/admin',{'action':'save','revision':0,'config':cfg})
  assert draft['draft']==cfg and draft['draftRevision']==1
  assert req(public,'/api/website')==original
  req(owner,'/api/website/admin',{'action':'publish','revision':0},409)
  pub=req(owner,'/api/website/admin',{'action':'publish','revision':1})
  assert pub['publishedRevision']==1 and req(public,'/api/website')['config']==cfg
  restored=req(owner,'/api/website/admin',{'action':'restore','revision':pub['draftRevision'],'from':0})
  assert restored['draft']==original['config'] and req(public,'/api/website')['config']==cfg
  req(owner,'/api/website/admin',{'action':'restore','revision':restored['draftRevision'],'from':999},404)
  for uri in ['/backend/server.mjs','/backend/website-defaults.json','/backend/private-data/ruhee.sqlite','/.env','/README.md']:
   req(public,uri,status=404)
  for page in ['/','/products.html','/admin.html','/site-customization.js','/admin-customization.js','/glass-nav.js','/hero-slider.js']:
   assert req(public,page)
  # Check the public PWA shell and the separate /app/ bootstrap on the local server.
  resources = {
   'text/javascript': ('pwa.js?v=3.1.2', 'pwa-layout.js?v=7.0', 'ux7.js?v=7.0','product-live.js','corporate.js?v=8','corporate-data.js?v=8',
                       'hero-families.js?v=6.2.0', 'contact-motion.js?v=7.0',
                       'v6-ui.js?v=6.2.1', 'premium-ui.js?v=6.2.1', 'premium-ui.js?v=6.2.0',
                       'sw.js', 'app/bootstrap.js', 'app/sw.js'),
   'text/css': ('pwa.css?v=8.1.1', 'ux7.css?v=7.0','corporate.css?v=8', 'contact-motion.css?v=6.2.0',
                'v6-ui.css?v=6.2.0', 'premium-ui.css?v=6.2.2', 'premium-ui.css?v=6.2.0'),
   'text/html': ('offline.html', 'app/', 'app/index.html', 'app/products.html'),
   'application/manifest+json': ('manifest.webmanifest',),
  }
  for mime, paths in resources.items():
   for path in paths:
    filename = 'app/index.html' if path == 'app/' else path.partition('?')[0]
    expected = (ROOT.parent / filename).read_bytes()
    assert expected, filename
    for method in ('GET', 'HEAD'):
     request = urllib.request.Request('http://127.0.0.1:8768/'+path, method=method)
     with public.open(request, timeout=5) as response:
      assert response.status == 200 and response.geturl() == request.full_url, (path, method)
      assert response.headers.get_content_type() == mime, path
      assert response.headers.get('Cache-Control') == 'no-cache', path
      assert response.headers.get('X-Content-Type-Options') == 'nosniff', path
      assert response.read() == (expected if method == 'GET' else b''), (path, method)
  for script in ('pwa.js', 'pwa-layout.js', 'ux7.js'):
   assert req(public, '/'+script)
  for uri in ('/package.json', '/app/admin.html', '/pwa.js.bak', '/app/other.js',
              '/other.css', '/backend%2Fserver.mjs', '/assets/%2e%2e%2fbackend/server.mjs'):
   req(public, uri, status=404)
  req(public, '/pwa.js?v=3.1.2', {}, status=405)
  assert b'glass-nav.js' in req(public,'/') and b'class="topbar"' not in req(public,'/')
  assert b'id="siteData"' not in req(public,'/') and b'id="siteData"' in req(public,'/products.html')
  assert len(req(public,'/api/catalogue-full')['products'])==39
  proc.terminate();proc.wait(timeout=5);proc=start()
  assert req(public,'/api/website')['config']==cfg
  req(owner,'/api/website/admin',status=401)
  req(owner,'/api/admin/login',{'username':'owner','password':env['RUHEE_ADMIN_PASSWORD']})
  state=req(owner,'/api/website/admin');assert state['draft']==original['config'] and state['published']==cfg and len(state['history'])==2
  req(owner,'/api/website/admin',{'action':'publish','revision':state['draftRevision']})
  assert req(public,'/api/website')['config']==original['config']
  req(owner,'/api/admin/logout',{});req(owner,'/api/website/admin',status=401)
  print('PASS: authenticated website editing, validation, cross-origin rejection, stale revision rejection, draft isolation, publish, history restore, SQLite persistence across restart, private-file protection, original split catalogue, sign-out.')
 finally:
  proc.terminate();proc.wait(timeout=5)
