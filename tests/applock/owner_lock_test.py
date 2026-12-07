# แอป Owner บนมือถือ: เปิดผ่านเบราว์เซอร์ขึ้นแถบวิธีติดตั้ง · เปิดจากไอคอน (?src=app) ชวนตั้งรหัสปลดล็อกหลังเข้าระบบ — ต้องรัน tests/applock/mock_auth.py (:8797) + tests/hr/mock.py (:8798)
import json, urllib.request
from playwright.sync_api import sync_playwright
SUPA='https://ytxbnqosenolojifeikf.supabase.co/functions/v1/'
R=[]
def ok(n,c,x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ')+n, '' if c else x)
def ctx(p,b):
    c=b.new_context(**p.devices['iPhone 13'], service_workers='block')
    c.route(SUPA+'backoffice**', lambda r: r.fulfill(response=r.fetch(url=r.request.url.replace(SUPA+'backoffice','http://127.0.0.1:8797/x'))))
    c.route('**/fonts.g*/**',lambda r:r.abort()); c.route(SUPA+'hr-position-api**',lambda r:r.fulfill(status=200,body='{"ok":true,"positions":[]}'))
    return c, c.new_page()
with sync_playwright() as p:
    b=p.chromium.launch()
    c,pg=ctx(p,b); pg.goto('http://localhost:8767/owner.html'); pg.wait_for_timeout(2000)
    ok('มือถือเปิดผ่านเบราว์เซอร์: ขึ้นแถบบอกวิธีติดตั้ง', pg.locator('#ol-browser').count()==1 and 'เปิดเป็นเว็บแอป' in pg.inner_text('#ol-browser'))
    pg.click('#ol-browser button'); ok('ปิดแถบได้', pg.locator('#ol-browser').count()==0); c.close()
    c,pg=ctx(p,b); pg.goto('http://localhost:8767/owner.html?src=app'); pg.wait_for_timeout(2000)
    ok('เปิดจากไอคอน (?src=app): ไม่ขึ้นแถบ + ไปหน้าเข้าระบบครั้งแรก', pg.locator('#ol-browser').count()==0 and pg.locator('#oc-code').count()==1)
    pg.fill('#oc-code','owner'); pg.fill('#oc-pin','482915'); pg.click('#oc-go'); pg.wait_for_timeout(1500); pg.fill('#au-otp','123456'); pg.wait_for_timeout(3500)
    ok('หลังเข้าระบบ + Authenticator → ชวนตั้งรหัสปลดล็อก', 'ตั้งรหัสปลดล็อกแอป Owner' in pg.inner_text('body'))
    c.close()
    c=b.new_context(viewport={'width':1366,'height':900}, service_workers='block'); pg=c.new_page(); pg.goto('http://localhost:8767/owner.html?src=app'); pg.wait_for_timeout(1500)
    ok('PC: ไม่ขึ้นแถบ และไม่เข้าโหมดแอป', pg.locator('#ol-browser').count()==0 and pg.evaluate("sessionStorage.getItem('amz.appmode')") is None)
print(f'ผ่าน {sum(R)} / {len(R)}')
