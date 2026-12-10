# บั๊ก 10 ธ.ค. 2569: หน้ารหัสปลดล็อกขึ้นตอนเปิดดรอปลิสต์ในฟอร์มพนักงาน → รายการลอยทะลุหน้ารหัส
# ขึ้นหน้ารหัสแล้ว: ปิดตัวเลือกที่เปิดค้าง (blur) · หน้าข้างหลังกด/โฟกัสไม่ได้ (inert) · ปลดล็อกแล้วกลับมาใช้ได้ ฟอร์มที่กรอกค้างยังอยู่
import os, urllib.request
here=os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(here,'..','hr','perm_roles_test.py'),encoding='utf-8').read().split("urllib.request.urlopen('http://127.0.0.1:8798/reset')")[0])
from playwright.sync_api import sync_playwright
R=[]; ERR=[]
def ok(n,c,x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ')+n, '' if c else x)
urllib.request.urlopen('http://127.0.0.1:8798/reset')
with sync_playwright() as p:
    b=p.chromium.launch(); c=b.new_context(viewport={'width':1180,'height':900}, service_workers='block')
    c.route(SUPA+'backoffice**', bo); c.route(SUPA+'*-api**',lambda r:r.fulfill(status=403,body='{"ok":false}',headers={'access-control-allow-origin':'*'}))
    c.route(SUPA+'hr-position-api**',hrapi); c.route('**/fonts.g*/**',lambda r:r.abort())
    pg=c.new_page(); pg.on('pageerror',lambda e:ERR.append(str(e)[:200]))
    pg.goto('http://localhost:8767/css/app.css'); pg.evaluate("localStorage.clear();sessionStorage.setItem('amz.tok','tok_owner')")
    pg.goto('http://localhost:8767/index.html#hr/emp'); pg.wait_for_timeout(4000)
    pg.click('.row[data-a="emp:E2"]'); pg.wait_for_timeout(600)
    pg.fill('.sheet input[data-k="nickname"]','ทดสอบล็อก') if pg.locator('.sheet input[data-k="nickname"]').count() else None
    pg.focus('.sheet select[data-org="dept"]')
    ok('ก่อนล็อก: ดรอปลิสต์ในฟอร์มถูกโฟกัสอยู่', pg.evaluate("document.activeElement.dataset.org")=='dept')
    pg.evaluate("(()=>{const el=document.createElement('div');el.id='owner-lock';document.body.appendChild(el);OWNER_PWA_LOCK.freezeBehind(el)})()")
    ok('ขึ้นหน้ารหัส: ปิดดรอปลิสต์ที่เปิดค้าง', pg.evaluate("document.activeElement===document.body||!document.activeElement.closest('.sheet')"))
    ok('ขึ้นหน้ารหัส: ฟอร์ม/หน้าข้างหลังกดไม่ได้ (inert)', pg.evaluate("!!document.querySelector('.sheet').closest('[inert]')") and pg.evaluate("!document.getElementById('owner-lock').closest('[inert]')"))
    pg.evaluate("document.getElementById('owner-lock').remove();OWNER_PWA_LOCK.unfreeze()")
    ok('ปลดล็อกแล้ว: กลับมาใช้ฟอร์มได้ และค่าที่กรอกยังอยู่', not pg.evaluate("!!document.querySelector('[inert]')") and pg.locator('.sheet').count()==1 and pg.locator('.sheet select[data-org="dept"]').input_value()==D['OPS'])
    ok('ไม่มี error', not ERR, ERR[:3]); b.close()
print(f'ผ่าน {sum(R)} / {len(R)}')
