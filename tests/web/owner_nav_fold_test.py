# เมนูซ้ายแอป Owner ย่อ/ขยายเป็นกลุ่ม (js/owner-nav-fold.js · 18 ธ.ค. 2569 · เจ้าของร้าน: "เมนูยาวมากแล้ว")
#  ค่าเริ่มขยายเฉพาะกลุ่มของหน้าที่เปิด · แตะหัวกลุ่มย่อ/ขยาย · จำในเครื่อง · กลุ่มของหน้าปัจจุบันไม่ถูกซ่อน · มือถือไม่ยุ่ง
# รัน: python3 tests/hr/mock.py (8798) + python3 -m http.server 8767 ที่ root repo
from playwright.sync_api import sync_playwright
R = []; ERR = []
def ok(n, c, x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ') + n, '' if c else x)
SUPA = 'https://ytxbnqosenolojifeikf.supabase.co/functions/v1/'
BASE = 'http://localhost:8767/'
def ctx(b, w, h, mob=False):
    c = b.new_context(viewport={'width': w, 'height': h}, is_mobile=mob, has_touch=mob, service_workers='block')
    c.add_init_script('window.__OS_TEST = true;')
    c.route('**/fonts.g*/**', lambda r: r.abort()); c.route('**/cdnjs.cloudflare.com/**', lambda r: r.abort()); c.route('**/cdn.jsdelivr.net/**', lambda r: r.abort())
    c.route(SUPA + '**', lambda r: r.fulfill(response=r.fetch(url=r.request.url.replace(SUPA + 'backoffice', 'http://127.0.0.1:8798/functions/v1/backoffice'))) if 'backoffice' in r.request.url else r.fulfill(status=200, content_type='application/json', body='{"ok":true,"data":{},"config":{"mode":"fixed","design":"cup"}}'))
    pg = c.new_page(); pg.on('pageerror', lambda e: ERR.append(str(e)[:200]))
    pg.goto(BASE + 'css/app.css'); pg.evaluate("sessionStorage.setItem('amz.tok','tok_owner')")
    return c, pg
def enter(pg, view):
    pg.goto(BASE + 'owner.html'); pg.wait_for_timeout(3500)
    if pg.locator('.oc-land [data-land=it]').count(): pg.click('.oc-land [data-land=it]'); pg.wait_for_timeout(1500)
    pg.evaluate(f"ocGo('{view}')"); pg.wait_for_timeout(1200)
vis = lambda pg, k: pg.locator(f'.oc-side a[data-oc={k}]').is_visible()
head = lambda pg, name: pg.locator('.oc-side .oc-navgroup.onf', has_text=name)
with sync_playwright() as p:
    b = p.chromium.launch()
    c, pg = ctx(b, 1440, 900); enter(pg, 'control')
    ok('ทุกหัวกลุ่มกดย่อ/ขยายได้', pg.locator('.oc-side .oc-navgroup.onf').count() >= 4, pg.locator('.oc-side .oc-navgroup').count())
    ok('ค่าเริ่ม: ขยายเฉพาะกลุ่มของหน้าที่เปิด (Setup) · กลุ่มอื่นย่อ', vis(pg, 'control') and vis(pg, 'devices') and not vis(pg, 'dash') and not vis(pg, 'loginscreen'))
    ok('หัวกลุ่มเป็นแถวเมนูแบบ Finance (ไอคอน + ชื่อ + ลูกศร) · เมนูย่อยเยื้อง', head(pg, 'Theme').locator('.onf-ico svg').count() == 1 and head(pg, 'Theme').locator('.onf-chev').count() == 1 and pg.locator('.oc-side a.onf-child[data-oc=control]').count() == 1)
    head(pg, 'Theme').click(); pg.wait_for_timeout(200)
    ok('แตะ Theme → ขยาย', vis(pg, 'loginscreen') and head(pg, 'Theme').get_attribute('aria-expanded') == 'true')
    head(pg, 'Setup').click(); pg.wait_for_timeout(200)
    # 24 ธ.ค. 2569 (เจ้าของร้าน "System Health กดกลับ ย่อไม่ได้"): กลุ่มของหน้าที่เปิดอยู่ต้องย่อได้
    ok('ย่อกลุ่มของหน้าที่เปิดอยู่ได้ (Setup ขณะอยู่หน้า IT Control Center)', not vis(pg, 'control') and head(pg, 'Setup').get_attribute('aria-expanded') == 'false')
    pg.evaluate("ocGo('control')"); pg.wait_for_timeout(1200)
    ok('หน้าเดิมวาดเมนูใหม่ (รีเฟรชข้อมูล) → ยังย่อตามที่กดไว้ ไม่เด้งกลับ', not vis(pg, 'control'))
    pg.click('.oc-side a[data-oc=loginscreen]'); pg.wait_for_timeout(1500)
    ok('เปลี่ยนหน้าแล้ว (เมนูวาดใหม่) ยังจำ Theme ขยาย', vis(pg, 'loginscreen'))
    ok('…และ Setup ที่ย่อไว้ถูกย่อ (ไม่ใช่หน้าปัจจุบันแล้ว)', not vis(pg, 'control'))
    head(pg, 'System Health').press('Enter'); pg.wait_for_timeout(200)
    ok('กด Enter บนหัวกลุ่มได้ (คีย์บอร์ด)', vis(pg, 'dash'))
    pg.reload(); pg.wait_for_timeout(3500)
    if pg.locator('.oc-land [data-land=it]').count(): pg.click('.oc-land [data-land=it]'); pg.wait_for_timeout(1500)
    pg.evaluate("ocGo('home')"); pg.wait_for_timeout(1200)
    ok('เปิดใหม่ยังจำ (เก็บในเครื่อง)', vis(pg, 'dash') and vis(pg, 'loginscreen') and not vis(pg, 'control'))
    pg.evaluate("ocGo('devices')"); pg.wait_for_timeout(1200)
    ok('ไปหน้าในกลุ่มที่ย่อไว้ (จากทางอื่น) → กลุ่มนั้นขยายให้เห็นเมนูของหน้าที่เปิด', vis(pg, 'devices') and vis(pg, 'control'))
    head(pg, 'System Health').click(); pg.wait_for_timeout(200); head(pg, 'System Health').click(); pg.wait_for_timeout(200)
    ok('กดหัวกลุ่มซ้ำ ย่อ ↔ ขยาย สลับได้ทุกครั้ง', vis(pg, 'dash'))
    c.close()
    c, pg = ctx(b, 390, 844, True); enter(pg, 'control')
    ok('มือถือ: แถบเมนูล่างไม่ถูกซ่อน', pg.locator('.oc-side a.onf-hide').count() == 0 or all(pg.locator(f'.oc-side a[data-oc={k}]').evaluate('e=>getComputedStyle(e).display') != 'none' for k in ['home', 'it', 'dash']))
    c.close(); b.close()
ok('ไม่มี error ในหน้า', not ERR, ERR[:3])
print(f'\nผ่าน {sum(R)} / {len(R)}')
raise SystemExit(0 if all(R) else 1)
