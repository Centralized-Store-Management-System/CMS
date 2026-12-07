# หลังร้าน: My Account › "เข้าใช้งานด้วยรหัส 6 หลัก" (js/applock-menu.js) — mock หลังร้าน tests/hr/mock.py (:8798)
from playwright.sync_api import sync_playwright
SUPA='https://ytxbnqosenolojifeikf.supabase.co/functions/v1/'
R=[]; ERR=[]
def ok(n,c,x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ')+n, '' if c else x)
def ctx(p,b,dev=None):
    c=b.new_context(**(p.devices[dev] if dev else {'viewport':{'width':1366,'height':900}}), service_workers='block')
    c.route(SUPA+'backoffice**', lambda r: r.fulfill(response=r.fetch(url=r.request.url.replace(SUPA+'backoffice','http://127.0.0.1:8798/functions/v1/backoffice'))))
    c.route('**/fonts.g*/**',lambda r:r.abort()); c.route(SUPA+'hr-position-api**',lambda r:r.fulfill(status=200,body='{"ok":true,"positions":[]}')); c.route(SUPA+'finance-api**',lambda r:r.fulfill(status=403,body='{"ok":false}'))
    pg=c.new_page(); pg.on('pageerror',lambda e:ERR.append(str(e)[:200])); return c,pg
def login(pg,tok):
    pg.goto('http://localhost:8767/css/app.css'); pg.evaluate(f"sessionStorage.setItem('amz.tok','{tok}')"); pg.goto('http://localhost:8767/index.html#today'); pg.wait_for_timeout(3500)
with sync_playwright() as p:
    b=p.chromium.launch()
    c,pg=ctx(p,b,'iPhone 13'); login(pg,'tok_mgrhr')
    pg.evaluate("ACT.myAccount()"); pg.wait_for_timeout(1500)
    ok('มือถือ: My Account มีปุ่ม ตั้งรหัส 6 หลัก', pg.locator('.sheet [data-a="appLockOn"]').count()==1, pg.inner_text('.sheet')[:200] if pg.locator('.sheet').count() else '')
    pg.click('.sheet [data-a="appLockOn"]'); pg.wait_for_timeout(5000)
    ok('กดแล้วโหลดใหม่ → ขึ้นหน้าตั้งรหัสปลดล็อกทันที', pg.locator('#al-c1').count()==1, pg.inner_text('body')[:200])
    pg.fill('#al-c1','583910'); pg.fill('#al-c2','583910'); pg.click('[data-al-save]'); pg.wait_for_timeout(2500)
    ok('ตั้งรหัสแล้วเก็บกุญแจเครื่อง', pg.evaluate("!!localStorage.getItem('amz.dev')"))
    n0 = len(ERR); pg.evaluate("ACT.myAccount()"); pg.wait_for_timeout(1200); pg.click('.sheet [data-a="logout"]'); pg.wait_for_timeout(2500)
    ok('Sign out (เครื่องที่ตั้งรหัสแล้ว) ไม่ error · กลับหน้าใส่รหัส 6 หลัก', len(ERR) == n0 and pg.locator('#applock').count() == 1, ERR[n0:])
    c.close()
    c,pg=ctx(p,b); login(pg,'tok_mgrhr'); pg.evaluate("ACT.myAccount()"); pg.wait_for_timeout(1500)
    ok('PC: บอกว่าใช้ได้บนมือถือ ไม่มีปุ่ม', pg.locator('.sheet [data-a="appLockOn"]').count()==0 and 'ใช้ได้บนมือถือ' in pg.inner_text('.sheet'))
    c.close()
    ok('ไม่มี error', not ERR, ERR)
print(f'ผ่าน {sum(R)} / {len(R)}')
