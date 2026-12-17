# 17 ธ.ค. 2569 (เจ้าของร้าน): ลิงก์เดียวเข้าได้ทุกคน — เข้าระบบแล้วพาไป Portal ของตำแหน่งเอง
#  Finance Controller → index.html?app=fin + ป้าย Finance Controller Portal + ไม่มีปุ่มระบบ IT
#  Staff เปิดลิงก์แอป Controller → Staff Portal (ตัด ?app= ออก · ไม่ออกจากระบบ) · Owner = Owner Portal
# รัน: python3 tests/hr/mock.py (8798) + python3 -m http.server 8767 ที่ root repo
from playwright.sync_api import sync_playwright
R = []; ERR = []
def ok(n, c, x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ') + n, '' if c else x)
SUPA = 'https://ytxbnqosenolojifeikf.supabase.co/functions/v1/'
def page(b, tok, path, oh=False):
    c = b.new_context(viewport={'width': 1366, 'height': 900}, service_workers='block')
    if oh: c.add_init_script('window.__OH_TEST = true')
    c.route(SUPA + 'backoffice**', lambda r: r.fulfill(response=r.fetch(url=r.request.url.replace(SUPA + 'backoffice', 'http://127.0.0.1:8798/functions/v1/backoffice'))))
    c.route('**/fonts.g*/**', lambda r: r.abort()); c.route('**/cdnjs.cloudflare.com/**', lambda r: r.abort()); c.route('**/cdn.jsdelivr.net/**', lambda r: r.abort())
    c.route(SUPA + '**', lambda r: r.fulfill(status=200, content_type='application/json', body='{"ok":true,"data":{}}') if 'backoffice' not in r.request.url else r.fallback())
    pg = c.new_page(); pg.on('pageerror', lambda e: ERR.append(str(e)[:200]))
    pg.goto('http://localhost:8767/css/app.css')
    pg.evaluate(f"sessionStorage.setItem('amz.tok','{tok}')")
    pg.goto('http://localhost:8767/' + path); pg.wait_for_timeout(3500)
    return c, pg
with sync_playwright() as p:
    b = p.chromium.launch()
    c, pg = page(b, 'tok_fin', 'index.html?from=owner')
    ok('Finance Controller เข้าจากลิงก์หลัก → URL ?app=fin', 'app=fin' in pg.url and 'from=owner' not in pg.url, pg.url)
    ok('ป้าย/แท็บ = Finance Controller Portal (ไม่ใช่ Staff Portal)', 'Finance Controller Portal' in pg.title() and pg.inner_text('#sb-shop') == 'Finance Controller Portal', (pg.title(), pg.inner_text('#sb-shop')))
    ok('Controller ไม่เห็นปุ่มเข้าสู่ระบบ IT', pg.evaluate("[...document.querySelectorAll('.side [data-ob]')].every(e => getComputedStyle(e).display === 'none')"))
    c.close()
    c, pg = page(b, 'tok_staff', 'index.html?app=fin')
    ok('Staff เปิดลิงก์แอป Finance Controller → Staff Portal (ตัด ?app= · ยังอยู่ในระบบ)', 'app=' not in pg.url and pg.title().endswith('Staff Portal · Store Operations & Workforce') and pg.evaluate("!!S.me"), (pg.url, pg.title()))
    c.close()
    c, pg = page(b, 'tok_owner', 'index.html?app=fin')
    ok('Owner เปิดลิงก์แอป Finance Controller → Owner Portal (ตัด ?app= · ป้ายไม่ค้างเป็น Controller)', 'app=' not in pg.url and 'Owner Portal' in pg.title() and 'Controller' not in pg.inner_text('#sb-shop'), (pg.url, pg.title(), pg.inner_text('#sb-shop')))
    c.close()
    c, pg = page(b, 'tok_owner', 'index.html', oh=True)
    ok('Owner เข้าจากลิงก์หลัก → หน้าเลือก 2 ปุ่ม (จัดการร้าน · ระบบ IT)', pg.is_visible('#oh-wrap') and pg.locator('[data-oh=it]').get_attribute('href') == 'owner.html#it')
    pg.click('[data-oh=shop]'); pg.wait_for_timeout(200)
    ok('กดจัดการร้าน → อยู่ Owner Portal (?from=owner)', not pg.is_visible('#oh-wrap') and 'from=owner' in pg.url, pg.url)
    pg.reload(); pg.wait_for_timeout(3000)
    ok('รีเฟรช → ไม่ถามซ้ำ', not pg.is_visible('#oh-wrap'))
    c.close()
    c, pg = page(b, 'tok_owner', 'index.html?from=owner', oh=True)
    ok('มาจากแอป Owner (?from=owner) → ไม่ถาม', not pg.is_visible('#oh-wrap'))
    c.close()
    c, pg = page(b, 'tok_fin', 'index.html', oh=True)
    ok('Controller ไม่เห็นหน้าเลือก', not pg.is_visible('#oh-wrap'))
    c.close()
    c, pg = page(b, 'tok_owner', 'index.html')
    ok('Owner = Owner Portal (URL ไม่เปลี่ยน)', 'app=' not in pg.url and 'Owner Portal' in pg.title(), (pg.url, pg.title()))
    c.close(); b.close()
ok('ไม่มี error ในหน้า', not ERR, ERR[:3])
print(f'ผ่าน {sum(R)} / {len(R)}')
raise SystemExit(0 if all(R) else 1)
