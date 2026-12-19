# Owner App › Theme › Set PIN Screen (19 ธ.ค. 2569 · เจ้าของร้าน): เลือกภาพหน้าตั้ง PIN ครั้งแรก 4 แบบ · 3 โหมด
#  เฉพาะ Owner · บันทึกผ่าน theme-api key setup_screen (ส่ง x-cms-session) · ภาพชุดเดียวกับหน้าจริง (js/setup-art.js)
# รัน: python3 tests/hr/mock.py (8798) + python3 -m http.server 8767 ที่ root repo
import json, re
from playwright.sync_api import sync_playwright
R = []; ERR = []
def ok(n, c, x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ') + n, '' if c else x)
SUPA = 'https://ytxbnqosenolojifeikf.supabase.co/functions/v1/'
BASE = 'http://localhost:8767/'
own = open('js/owner.js', encoding='utf-8').read()
ok('เมนู Theme › Set PIN Screen + เฉพาะ Owner (OC_OWNER_ONLY)', "['setupscreen', 'Set PIN Screen'" in own and re.search(r"OC_OWNER_ONLY = \[[^\]]*'setupscreen'", own))
oh = open('owner.html', encoding='utf-8').read()
ok('owner.html โหลดหน้า Log in Screen ก่อน (ใช้รายชื่อแบบร่วมกัน)', oh.index('js/owner-login-screen.js?v=') < oh.index('js/owner-setup-screen.js?v='))
STATE = {'config': {'mode': 'fixed', 'design': 'cup', 'pool': ['cup', 'forest', 'latte', 'cart', 'pastel', 'beans', 'matcha', 'night', 'sunrise', 'bakery', 'drip', 'frappe'], 'time': {s: 'cup' for s in ['morning', 'afternoon', 'evening', 'night']}}, 'version': 1, 'posts': [], 'hdr': []}
def api(route):
    rq = route.request
    STATE['hdr'].append(rq.headers.get('x-cms-session'))
    if rq.method == 'POST':
        body = json.loads(rq.post_data or '{}'); STATE['posts'].append(body); assert body.get('key') == 'setup_screen'; STATE['config'] = body['config']; STATE['version'] += 1
        return route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'config': STATE['config'], 'updated_by': 'Owner', 'updated_at': '2026-12-19T11:00:00Z', 'version': STATE['version'], 'notice': 'บันทึกแล้ว'}))
    ok_key = 'key=setup_screen' in rq.url
    route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': ok_key, 'error': 'wrong key', 'config': STATE['config'], 'version': STATE['version'], 'updated_by': None, 'updated_at': None, 'audit': []}))
def ctx(b, tok):
    c = b.new_context(viewport={'width': 1366, 'height': 900}, service_workers='block')
    c.add_init_script('window.__OS_TEST = true;')
    c.route('**/fonts.g*/**', lambda r: r.abort()); c.route('**/cdnjs.cloudflare.com/**', lambda r: r.abort()); c.route('**/cdn.jsdelivr.net/**', lambda r: r.abort())
    c.route(SUPA + '**', lambda r: api(r) if 'theme-api' in r.request.url else (r.fulfill(response=r.fetch(url=r.request.url.replace(SUPA + 'backoffice', 'http://127.0.0.1:8798/functions/v1/backoffice'))) if 'backoffice' in r.request.url else r.fulfill(status=200, content_type='application/json', body='{"ok":true,"data":{}}')))
    pg = c.new_page(); pg.on('pageerror', lambda e: ERR.append(str(e)[:200]))
    pg.goto(BASE + 'css/app.css')
    if tok: pg.evaluate(f"sessionStorage.setItem('amz.tok','{tok}')")
    return c, pg

with sync_playwright() as p:
    b = p.chromium.launch()
    c, pg = ctx(b, 'tok_owner'); pg.goto(BASE + 'owner.html#setupscreen'); pg.wait_for_timeout(4000)
    if pg.locator('.oc-land [data-land=it]').count(): pg.click('.oc-land [data-land=it]'); pg.wait_for_timeout(1500); pg.evaluate("ocGo('setupscreen')"); pg.wait_for_timeout(1500)
    ok('เมนูซ้ายมี Theme › Set PIN Screen', pg.locator('[data-oc=setupscreen]').count() == 1)
    ok('หน้า Set PIN Screen: 12 ภาพชุดเดียวกับหน้าเข้าสู่ระบบ + 4 โหมด + ลิงก์ดูตัวอย่าง', pg.locator('.oss-card').count() == 12 and pg.locator('.oss-card img[src="assets/login/forest.jpg"]').count() == 1 and pg.locator('[data-oss-mode]').count() == 4 and pg.locator('a[href="index.html?shr=cart"]').count() == 1, pg.locator('#oc-main').inner_text()[:200])
    ok('ปุ่มบันทึกปิดจนกว่าจะแก้', pg.locator('[data-oss-save]').is_disabled())
    pg.click('.oss-card:has(input[value=forest])'); pg.wait_for_timeout(200)
    pg.click('[data-oss-save]'); pg.wait_for_timeout(600)
    ok('เลือก Forest Lines → บันทึกส่ง config + session Owner', STATE['posts'] and STATE['posts'][-1]['config']['design'] == 'forest' and 'tok_owner' in STATE['hdr'], STATE['posts'][-1:])
    ok('เครื่องนี้จำค่าใหม่ทันที', json.loads(pg.evaluate("localStorage.getItem('amz.setup.screen.v1')") or '{}').get('design') == 'forest')
    pg.click('[data-oss-mode][value=daily]'); pg.wait_for_timeout(200)
    for k in ['forest', 'latte', 'cart', 'pastel', 'beans', 'matcha', 'night', 'sunrise', 'bakery', 'drip', 'frappe']: pg.click(f'.oss-card:has(input[value={k}])'); pg.wait_for_timeout(80)
    pg.click('[data-oss-save]'); pg.wait_for_timeout(300)
    ok('วันละแบบเหลือภาพเดียว → ไม่ส่ง + เตือน', len(STATE['posts']) == 1 and 'อย่างน้อย 2' in pg.locator('#oss-msg').inner_text())
    pg.click('.oss-card:has(input[value=cart])'); pg.wait_for_timeout(100); pg.click('[data-oss-save]'); pg.wait_for_timeout(600)
    ok('วันละแบบ 2 ภาพ → บันทึกได้', STATE['posts'][-1]['config']['mode'] == 'daily' and sorted(STATE['posts'][-1]['config']['pool']) == ['cart', 'cup'], STATE['posts'][-1:])
    c.close()
    c, pg = ctx(b, 'tok_hr'); pg.goto(BASE + 'owner.html#setupscreen'); pg.wait_for_timeout(3500)
    ok('ไม่ใช่ Owner = ไม่เห็นเมนู Set PIN Screen', pg.locator('[data-oc=setupscreen]').count() == 0)
    c.close(); b.close()
ok('ไม่มี error ในหน้า', not ERR, ERR[:3])
print(f'ผ่าน {sum(R)} / {len(R)}')
raise SystemExit(0 if all(R) else 1)
