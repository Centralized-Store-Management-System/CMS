# Theme Forest & Roast: โหลดเมื่อ IT Control Center เลือก package "forest" เท่านั้น + ภาพ/หน้าล็อกใช้ไฟล์ของ Theme + ไม่มี error
import json, os, urllib.request
from playwright.sync_api import sync_playwright
SUPA='https://ytxbnqosenolojifeikf.supabase.co/functions/v1/'
R=[]
def ok(n,c,x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ')+n, '' if c else x)
def ctx(p, pkg):
    b=p.chromium.launch(); c=b.new_context(**p.devices['iPhone 13'], service_workers='block')
    c.route(SUPA+'backoffice**', lambda r: r.fulfill(response=r.fetch(url=r.request.url.replace(SUPA+'backoffice','http://127.0.0.1:8798/functions/v1/backoffice'))))
    rows=[] if not pkg else [{"scope_key":"m","app_key":"backoffice","surface":"web","device_class":"mobile","theme_enabled":True,"theme_package":pkg,"theme_version":"1","version":1}]
    c.route(SUPA+'it-control-center**',lambda r:r.fulfill(status=200,body=json.dumps({"ok":True,"rows":rows}),headers={'access-control-allow-origin':'*','content-type':'application/json'}))
    c.route(SUPA+'*-api**',lambda r:r.fulfill(status=403,body='{"ok":false}',headers={'access-control-allow-origin':'*'}))
    c.route('**/fonts.g*/**',lambda r:r.abort())
    return b,c
with sync_playwright() as p:
    b,c=ctx(p,'prototype'); pg=c.new_page(); pg.goto('http://localhost:8767/css/app.css'); pg.evaluate("localStorage.clear();sessionStorage.setItem('amz.tok','tok_owner')")
    pg.goto('http://localhost:8767/index.html#today'); pg.wait_for_timeout(3000)
    ok('Theme เดิม (prototype): ไม่โหลด theme-forest.css', pg.locator('link[href*="theme-forest.css"]').count()==0); b.close()
    b,c=ctx(p,'forest'); pg=c.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:150]))
    pg.goto('http://localhost:8767/css/app.css'); pg.evaluate("localStorage.clear();sessionStorage.setItem('amz.tok','tok_owner')")
    pg.goto('http://localhost:8767/index.html#today'); pg.wait_for_timeout(3500)
    ok('forest: โหลด theme-forest.css', pg.locator('link[href*="theme-forest.css"]').count()==1)
    st=pg.evaluate("({hello:getComputedStyle(document.querySelector('.hello')).backgroundImage, kpi:getComputedStyle(document.querySelector('.exec-kpi')).backgroundColor, bell:getComputedStyle(document.querySelector('#tb-bell')||document.body).fontSize})")
    ok('แถบต้อนรับเป็นภาพหน้าร้าน', 'forest/storefront.svg' in st['hello'], st['hello'][:120])
    ok('การ์ดตัวเลขพื้นขาว', st['kpi']=='rgb(255, 255, 255)', st['kpi'])
    ok('ปุ่มเสียงไม่ใช้อีโมจิ', st['bell']=='0px', st['bell'])
    pg.evaluate("localStorage.setItem('amz.applock.on','1');localStorage.setItem('amz.dev',JSON.stringify({name:'Pae',username:'mgr_pae',uid:'U1'}))")
    pg.goto('http://localhost:8767/index.html'); pg.wait_for_timeout(3000)
    bg=pg.evaluate("(()=>{const e=document.getElementById('applock');return e?getComputedStyle(e).backgroundImage:''})()")
    ok('หน้าปลดล็อกด้วย PIN ใช้ภาพของ Theme', 'forest/lock.svg' in bg, bg[:100])
    ok('ไม่มี error', not errs, errs[:3]); b.close()
    # แอป Owner: เลือก "forest" (ชื่อของหลังร้าน) ก็ต้องได้ชุดของแอป Owner (owner-theme + forest) ไม่ใช่ prototype
    b=p.chromium.launch(); c=b.new_context(viewport={'width':1180,'height':820}, service_workers='block')
    rows=[{"scope_key":"o","app_key":"owner","surface":"web","device_class":"pc","theme_enabled":True,"theme_package":"forest","theme_version":"1","version":1}]
    c.route(SUPA+'it-control-center**',lambda r:r.fulfill(status=200,body=json.dumps({"ok":True,"rows":rows}),headers={'access-control-allow-origin':'*','content-type':'application/json'}))
    c.route(SUPA+'backoffice**',lambda r:r.fulfill(status=200,body='{}')); c.route('**/fonts.g*/**',lambda r:r.abort())
    pg=c.new_page(); pg.goto('http://localhost:8767/owner.html'); pg.wait_for_timeout(2500)
    hrefs=pg.evaluate("[...document.querySelectorAll('link[rel=stylesheet]')].map(l=>l.getAttribute('href'))")
    ok('แอป Owner + forest → ใช้ชุดแอป Owner', any('owner-theme.css' in h for h in hrefs) and any('theme-forest.css' in h for h in hrefs) and not any('prototype-theme.css' in h for h in hrefs), hrefs); b.close()
ROOT=os.path.join(os.path.dirname(__file__),'..','..')
css=open(os.path.join(ROOT,'css/theme-forest.css')).read()
import re
miss=[u for u in re.findall(r'url\("\.\./(assets/forest/[^"]+)"\)',css) if not os.path.exists(os.path.join(ROOT,u))]
ok('ภาพที่ CSS อ้างมีไฟล์ครบ', not miss, miss)
print(f'ผ่าน {sum(R)} / {len(R)}')
