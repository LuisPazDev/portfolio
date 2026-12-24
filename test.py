"""Run after npm run build. LIVE=1 checks the deployed URL."""
import os,csv
from pathlib import Path
from playwright.sync_api import sync_playwright
url='https://luispazdev.github.io/portfolio/'
engine=os.getenv('ENGINE','chromium')
with sync_playwright() as p:
 opts={}
 if engine=='chromium' and os.getenv('CHROMIUM_PATH'):opts['executable_path']=os.environ['CHROMIUM_PATH']
 if os.getenv('TEST_PROXY'):opts['proxy']={'server':os.environ['TEST_PROXY']}
 b=getattr(p,engine).launch(**opts)
 for w in map(int,os.getenv('WIDTHS','320 390 768 1280').split()):
  a=b.new_page(viewport={'width':w,'height':900},ignore_https_errors=bool(os.getenv('LOCAL_TEST_PROXY_CA')))
  errors=[]
  a.on('pageerror',lambda e:errors.append(str(e)))
  a.set_default_timeout(50000)
  if not os.getenv('LIVE'):
   def local(r):
    f=r.request.url[len(url):] or 'index.html'
    if f in ['index.html','style.css','folio.js','mark.svg','portrait.png','ledger.jpg','people.jpg','monitor.jpg','motion.webp','easyshoes.jpg','pizzapp.jpg','portrait.jpg','sample.csv']:r.fulfill(path=f)
    else:r.fulfill(status=404)
   a.route(url+'**',local)
  a.goto(url)
  L=a.locator
  box=L('article:visible')
  def check(name):
   assert a.evaluate('document.documentElement.scrollWidth<=innerWidth'),(name,w)
   if os.getenv('SHOTS'):a.screenshot(path=f'/tmp/{name}{w}.jpg',full_page=True)
  def download():
   with a.expect_download() as d:box.locator('a.download').click()
   return list(csv.reader(Path(d.value.path()).open()))
  L('.tabs').wait_for()
  assert a.evaluate('Array.from(document.images).every(i=>i.naturalWidth>0)')
  check('ledger')
  total=box.locator('strong')
  assert total.inner_text()=='$465.50'
  inputs=box.locator('input')
  inputs.nth(2).click()
  assert total.inner_text()=='$465.50'
  inputs.nth(1).click()
  assert total.inner_text()=='$475.50'
  inputs.nth(0).click()
  assert total.inner_text()=='$574.50'
  if engine=='chromium':
   data=download()
   assert len(data)==4 and data[2][2]=='350.00'
  box.locator('button').click()
  assert total.inner_text()=='$465.50'
  L('a[href="#contacts"]').click()
  assert box.locator('details').count()==9
  box.locator('summary').first.click()
  check('crm')
  box.get_by_text('Passed',exact=True).click()
  assert box.locator('details').count()==15
  if engine=='chromium':
   data=download()
   assert len(data)==16 and all(x[4]=='Passed' for x in data[1:])
  box.get_by_text('All',exact=True).click()
  assert box.locator('details').count()==24
  L('a[href="#orders"]').click()
  if not os.getenv('LIVE'):
   a.route('**/api/catalog',lambda r:r.abort(),times=1)
   box.locator('.verify').click()
   box.get_by_text('Could not verify',exact=False).wait_for()
  box.locator('.verify').click()
  a.wait_for_function("document.querySelector('article:not([hidden]) [role=status]').textContent.includes('Total verified') || document.querySelector('article:not([hidden]) [role=status]').textContent.includes('Could not')")
  assert '$196.00' in box.inner_text(),box.inner_text()
  check('order')
  box.locator('select').last.select_option('3')
  assert '$196.00' not in box.inner_text()
  box.locator('.verify').click()
  box.get_by_text('3 × $98.00 = $294.00').wait_for()
  box.locator('summary').click()
  assert '29400' in box.locator('pre').inner_text()
  assert not errors,errors
  print('PASS',engine,w,flush=True)
  a.close()
 b.close()
