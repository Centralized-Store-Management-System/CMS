# แอป Owner: หน้าปลดล็อก → "เข้าด้วยชื่อผู้ใช้ + PIN" ต้องไปหน้าเข้าสู่ระบบจริง + ทิ้ง session (บั๊ก 11 ธ.ค. 2569: เดิมกดแล้วเข้าหน้าหลัก/หน้าเดิมต่อได้)
# ต้องรัน tests/applock/mock_auth.py (:8797) + tests/hr/mock.py (:8798) + http.server :8767
from playwright.sync_api import sync_playwright
SUPA='https://ytxbnqosenolojifeikf.supabase.co/functions/v1/'
R=[]
def ok(n,c,x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ')+n, '' if c else x)
def code(pg,s):
    for d in s: pg.click(f'#owner-lock [data-ol="{d}"]'); pg.wait_for_timeout(60)
with sync_playwright() as p:
    b=p.chromium.launch()
    c=b.new_context(**p.devices['iPhone 13'], service_workers='block')
    c.route(SUPA+'backoffice**', lambda r: r.fulfill(response=r.fetch(url=r.request.url.replace(SUPA+'backoffice','http://127.0.0.1:8797/x'))))
    c.route('**/fonts.g*/**',lambda r:r.abort()); c.route(SUPA+'hr-position-api**',lambda r:r.fulfill(status=200,body='{"ok":true,"positions":[]}'))
    pg=c.new_page(); pg.goto('http://localhost:8767/owner.html?src=app'); pg.wait_for_timeout(2000)
    pg.fill('#oc-code','owner'); pg.fill('#oc-pin','482915'); pg.click('#oc-go'); pg.wait_for_timeout(1500); pg.fill('#au-otp','123456'); pg.wait_for_timeout(3500)
    code(pg,'135790'); pg.wait_for_timeout(300); code(pg,'135790'); pg.wait_for_timeout(3000)
    ok('ตั้งรหัสปลดล็อกแล้ว (มีกุญแจในเครื่อง)', pg.evaluate("!!localStorage.getItem('amz.owner.pwa.v2')"))
    pg.close()
    # เปิดแอปใหม่ (แท็บใหม่ = sessionStorage ใหม่)
    pg=c.new_page(); pg.goto('http://localhost:8767/owner.html?src=app'); pg.wait_for_timeout(2500)
    ok('เปิดแอป: ขึ้นหน้าปลดล็อก', pg.locator('#owner-lock').count()==1)
    pg.get_by_text('เข้าด้วยชื่อผู้ใช้ + PIN', exact=True).click(); pg.wait_for_timeout(1500)
    ok('กด "เข้าด้วยชื่อผู้ใช้ + PIN" → หน้าเข้าสู่ระบบ', pg.locator('#oc-code').count()==1 and pg.locator('#owner-lock').count()==0)
    ok('ไม่ใช่หน้าหลักที่กดเข้าต่อได้', pg.locator('.oc-land').count()==0)
    ok('ไม่มี session ค้าง', pg.evaluate("!sessionStorage.getItem('amz.it.tok') && !sessionStorage.getItem('amz.tok') && !sessionStorage.getItem('amz.owner.unlocked')"))
    ok('กุญแจ 6 หลักยังอยู่ (ไม่ได้กดลืมรหัส)', pg.evaluate("!!localStorage.getItem('amz.owner.pwa.v2')"))
    pg.fill('#oc-code','owner'); pg.fill('#oc-pin','482915'); pg.click('#oc-go'); pg.wait_for_timeout(1500)
    if pg.locator('#au-otp').count(): pg.fill('#au-otp','123456'); pg.wait_for_timeout(3000)
    ok('เข้าด้วยชื่อผู้ใช้ + PIN ได้ และไม่ชวนตั้งรหัสซ้ำ', 'ตั้งรหัสปลดล็อกแอป Owner' not in pg.inner_text('body') and pg.locator('#oc-code').count()==0)
    pg.close()
    pg=c.new_page(); pg.goto('http://localhost:8767/owner.html?src=app'); pg.wait_for_timeout(2500)
    code(pg,'135790'); pg.wait_for_timeout(3000)
    ok('ใส่รหัส 6 หลักยังเข้าได้ตามเดิม', pg.locator('#owner-lock').count()==0 and pg.evaluate("!!sessionStorage.getItem('amz.it.tok')"))
print(f'ผ่าน {sum(R)} / {len(R)}')
