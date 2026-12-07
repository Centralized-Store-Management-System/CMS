# แอป Owner: ระบบ IT › วิธีเข้าระบบ › ตั้งรหัส 6 หลัก (js/applock-menu.js) ใช้ได้แม้เปิดผ่านเบราว์เซอร์ — รัน tests/applock/mock_auth.py (:8797) + tests/hr/mock.py (:8798)
import json, urllib.request
from playwright.sync_api import sync_playwright
SUPA='https://ytxbnqosenolojifeikf.supabase.co/functions/v1/'
R=[]; ERR=[]
def ok(n,c,x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ')+n, '' if c else x)
def pin(pg, code):
    for ch in code: pg.click(f'#owner-lock [data-ol="{ch}"]'); pg.wait_for_timeout(60)
with sync_playwright() as p:
    b=p.chromium.launch(); c=b.new_context(**p.devices['iPhone 13'], service_workers='block')
    c.route(SUPA+'backoffice**', lambda r: r.fulfill(response=r.fetch(url=r.request.url.replace(SUPA+'backoffice','http://127.0.0.1:8797/x'))))
    c.route('**/fonts.g*/**',lambda r:r.abort()); c.route(SUPA+'hr-position-api**',lambda r:r.fulfill(status=200,body='{"ok":true,"positions":[]}'))
    pg=c.new_page(); pg.on('pageerror',lambda e:ERR.append(str(e)[:200]))
    pg.goto('http://localhost:8767/owner.html#auth'); pg.wait_for_timeout(2000)
    ok('เปิดผ่านเบราว์เซอร์: มีแถบบอกวิธี + ทางเลือกเปิดเองที่ระบบ IT', 'วิธีเข้าระบบ' in pg.inner_text('#ol-browser'))
    pg.fill('#oc-code','owner'); pg.fill('#oc-pin','482915'); pg.click('#oc-go'); pg.wait_for_timeout(1500); pg.fill('#au-otp','123456'); pg.wait_for_timeout(3000)
    ok('หน้า วิธีเข้าระบบ มีการ์ด เข้าใช้งานด้วยรหัส 6 หลัก', pg.locator('#alm-card [data-alm="on"]').count()==1, pg.inner_text('body')[:200])
    pg.click('#alm-card [data-alm="on"]'); pg.wait_for_timeout(1500)
    ok('กดแล้วขึ้นหน้าตั้งรหัส', 'ตั้งรหัสปลดล็อกแอป Owner' in pg.inner_text('#owner-lock'))
    pin(pg,'583910'); pg.wait_for_timeout(400); pin(pg,'583910'); pg.wait_for_timeout(4000)
    ok('ตั้งรหัสสำเร็จ → การ์ดขึ้น เปิดใช้แล้ว', pg.locator('#alm-card').count()==1 and 'เปิดใช้แล้วบนเครื่องนี้' in pg.inner_text('#alm-card'), pg.inner_text('body')[:300])
    pg.close(); pg=c.new_page(); pg.on('pageerror',lambda e:ERR.append(str(e)[:200])); pg.goto('http://localhost:8767/owner.html'); pg.wait_for_timeout(2500)
    ok('ปิดแล้วเปิดใหม่ (ไม่มี session) → หน้าใส่รหัส 6 หลัก ไม่ถามชื่อผู้ใช้/Authenticator', pg.locator('#owner-lock').count()==1 and pg.locator('#oc-code').count()==0, pg.inner_text('body')[:200])
    pin(pg,'583910'); pg.wait_for_timeout(3500)
    ok('ใส่รหัสแล้วเข้าได้', pg.locator('#owner-lock').count()==0, pg.inner_text('body')[:200])
    ok('ไม่มี error', not ERR, ERR)
print(f'ผ่าน {sum(R)} / {len(R)}')
