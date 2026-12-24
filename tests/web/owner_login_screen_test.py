# Owner App › Theme › Log in Screen (18 ธ.ค. 2569 · เจ้าของร้าน): เลือกภาพหน้าเข้าสู่ระบบหลัก 5 แบบ · 4 โหมด
#  เมนูกลุ่ม Theme เฉพาะ Owner · บันทึกผ่าน theme-api key login_screen (ส่ง x-cms-session) · หน้าเข้าสู่ระบบอ่านค่าแล้วเปลี่ยนภาพ
#  รายชื่อแบบตรงกัน 3 ที่ (login-hero.js · owner-login-screen.js · theme-api/login-screen.js) · ภาพตัวอย่างครบ
# รัน: python3 tests/hr/mock.py (8798) + python3 -m http.server 8767 ที่ root repo
import json, os, re
from playwright.sync_api import sync_playwright
R = []; ERR = []
def ok(n, c, x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ') + n, '' if c else x)
SUPA = 'https://ytxbnqosenolojifeikf.supabase.co/functions/v1/'
BASE = 'http://localhost:8767/'

keys = lambda src: re.findall(r"key: '([a-z]+)'", src)
hero, page = open('js/login-hero.js', encoding='utf-8').read(), open('js/owner-login-screen.js', encoding='utf-8').read()
cfg = open('supabase/functions/theme-api/login-screen.js', encoding='utf-8').read()
srv = re.findall(r'"([a-z]+)"', re.search(r'KEYS = \[([^\]]+)\]', cfg).group(1))
ok('รายชื่อแบบตรงกัน 3 ที่ (หน้าเข้าสู่ระบบ · หน้าตั้งค่า · เซิร์ฟเวอร์)', keys(hero) == keys(page) == srv == ['cup', 'forest', 'latte', 'cart', 'pastel', 'beans', 'matcha', 'night', 'sunrise', 'bakery', 'drip', 'frappe'], (keys(hero), keys(page), srv))
ok('ภาพตัวอย่างครบทุกแบบ (assets/login/*.jpg)', all(os.path.exists(f'assets/login/{k}.jpg') for k in srv))
own = open('js/owner.js', encoding='utf-8').read()
ok('เมนู Theme › Log in Screen + เฉพาะ Owner (OC_OWNER_ONLY)', "[null, 'Theme']" in own and "['loginscreen', 'Log in Screen'" in own and re.search(r"OC_OWNER_ONLY = \[[^\]]*'loginscreen'", own))
ok('owner.html โหลด owner-login-screen.js', 'js/owner-login-screen.js?v=' in open('owner.html', encoding='utf-8').read())
mig = open('supabase/migrations/20261218100000_theme_settings.sql', encoding='utf-8').read()
ok('ตาราง Theme กลาง (เผื่อระบบอื่น): RLS เปิด + ปิดสิทธิ์ anon/authenticated', mig.count('enable row level security') == 2 and 'revoke all on public.theme_settings from anon, authenticated' in mig and 'key text primary key' in mig)

STATE = {'config': {'mode': 'fixed', 'design': 'cup', 'pool': ['cup', 'forest', 'latte', 'cart', 'pastel', 'beans', 'matcha', 'night', 'sunrise', 'bakery', 'drip', 'frappe'], 'time': {s: 'cup' for s in ['morning', 'afternoon', 'evening', 'night']}}, 'version': 1, 'posts': [], 'hdr': []}
def api(route):
    rq = route.request
    STATE['hdr'].append(rq.headers.get('x-cms-session'))
    if rq.method == 'POST':
        body = json.loads(rq.post_data or '{}'); STATE['posts'].append(body); assert body.get('key') == 'login_screen'; STATE['config'] = body['config']; STATE['version'] += 1
        return route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'config': STATE['config'], 'updated_by': 'Authority_Pae', 'updated_at': '2026-12-18T08:00:00Z', 'version': STATE['version'], 'notice': 'บันทึกแล้ว'}))
    STATE.setdefault('gets', []).append(rq.url)
    if STATE.get('hold') is not None: return STATE['hold'].append(route)  # พักคำตอบไว้ ให้ชุดทดสอบปล่อยเอง (ไม่แข่งเวลา)
    reply(route)
def reply(route):
    route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'config': STATE['config'], 'version': STATE['version'], 'updated_by': None, 'updated_at': None, 'audit': []}))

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
    c, pg = ctx(b, 'tok_owner'); pg.goto(BASE + 'owner.html#loginscreen'); pg.wait_for_timeout(4000)
    if pg.locator('.oc-land [data-land=it]').count(): pg.click('.oc-land [data-land=it]'); pg.wait_for_timeout(1500); pg.evaluate("location.hash='#loginscreen'"); pg.wait_for_timeout(300); pg.evaluate("ocGo('loginscreen')"); pg.wait_for_timeout(1500)
    ok('เมนูซ้ายมีกลุ่ม Theme › Log in Screen', pg.locator('.oc-navgroup', has_text='Theme').count() == 1 and pg.locator('[data-oc=loginscreen]').count() == 1)
    ok('หน้า Log in Screen แสดง 12 แบบ + 4 โหมด', pg.locator('.ols-card').count() == 12 and pg.locator('[data-ols-mode]').count() == 4, pg.locator('#oc-main').inner_text()[:200])
    ok('ปุ่มบันทึกปิดอยู่จนกว่าจะแก้', pg.locator('[data-ols-save]').is_disabled())
    pg.click('.ols-card:has(input[value=cart])'); pg.wait_for_timeout(200)
    ok('เลือก Coffee Cart → ปุ่มบันทึกเปิด', pg.locator('.ols-card.on input[value=cart]').count() == 1 and not pg.locator('[data-ols-save]').is_disabled())
    pg.click('[data-ols-save]'); pg.wait_for_timeout(600)
    ok('บันทึก → ส่ง config + session Owner', STATE['posts'] and STATE['posts'][-1]['config']['design'] == 'cart' and STATE['posts'][-1]['config']['mode'] == 'fixed' and 'tok_owner' in STATE['hdr'], STATE['posts'][-1:])
    ok('เครื่องนี้จำค่าใหม่ทันที', json.loads(pg.evaluate("localStorage.getItem('amz.login.screen.v1')") or '{}').get('design') == 'cart')
    pg.click('[data-ols-mode][value=random]'); pg.wait_for_timeout(200)
    for k in ['forest', 'latte', 'cart', 'pastel', 'beans', 'matcha', 'night', 'sunrise', 'bakery', 'drip', 'frappe']: pg.click(f'.ols-card:has(input[value={k}])'); pg.wait_for_timeout(80)
    ok('โหมดสุ่มเหลือแบบเดียว → บันทึกไม่ได้ (ต้อง ≥ 2)', pg.locator('[data-ols-pool]:checked').count() == 1)
    pg.click('[data-ols-save]'); pg.wait_for_timeout(300)
    ok('…ขึ้นข้อความเตือน ไม่ส่งเซิร์ฟเวอร์', len(STATE['posts']) == 1 and 'อย่างน้อย 2' in pg.locator('#ols-msg').inner_text())
    pg.click('.ols-card:has(input[value=latte])'); pg.wait_for_timeout(100); pg.click('[data-ols-save]'); pg.wait_for_timeout(500)
    ok('สุ่ม 2 แบบ → บันทึกได้', STATE['posts'][-1]['config']['mode'] == 'random' and sorted(STATE['posts'][-1]['config']['pool']) == ['cup', 'latte'], STATE['posts'][-1])
    pg.click('[data-ols-mode][value=time]'); pg.wait_for_timeout(200)
    pg.select_option('[data-ols-slot=evening]', 'cart'); pg.wait_for_timeout(150); pg.click('[data-ols-save]'); pg.wait_for_timeout(500)
    ok('ตามช่วงเวลา: ตั้งเย็น = Coffee Cart', STATE['posts'][-1]['config']['mode'] == 'time' and STATE['posts'][-1]['config']['time']['evening'] == 'cart')
    c.close()

    # IT Manager (ไม่ใช่ Owner) ไม่เห็นเมนู
    own_only = re.search(r"OC_OWNER_ONLY = \[([^\]]*)\]", own).group(1)
    ok('IT Manager ไม่เห็น/เปิดตรงไม่ได้ (อยู่ใน OC_OWNER_ONLY)', 'loginscreen' in own_only)

    # หน้าเข้าสู่ระบบอ่านค่าจากเซิร์ฟเวอร์
    STATE['config'] = {'mode': 'fixed', 'design': 'pastel', 'pool': [], 'time': {}}
    c, pg = ctx(b, None); pg.goto(BASE + 'index.html'); pg.wait_for_timeout(2500)
    ok('หน้าเข้าสู่ระบบ: ครั้งแรกใช้ค่าเริ่ม แล้วเปลี่ยนเป็นแบบที่ Owner ตั้ง (Pastel)', pg.evaluate("document.querySelector('.login.lh').dataset.lh") == '8' and pg.locator('.lh-bg .lh-blob').count() == 4)
    pg.goto(BASE + 'index.html'); pg.wait_for_timeout(300)
    ok('เปิดครั้งต่อไปใช้ค่าที่จำไว้ทันที (ไม่กระพริบ)', pg.evaluate("document.querySelector('.login.lh').dataset.lh") == '8')
    pg.goto(BASE + 'index.html?lh=cart'); pg.wait_for_timeout(1500)
    ok('?lh=cart ดูตัวอย่างได้ ไม่สนค่าที่ตั้ง', pg.evaluate("document.querySelector('.login.lh').dataset.lh") == '18')
    STATE['config'] = {'mode': 'fixed', 'design': 'latte'}
    # พักคำตอบเซิร์ฟเวอร์ไว้จนพิมพ์เสร็จ (เดิมรอ 150 ms แล้วหวังว่าพิมพ์ทันก่อนคำตอบมา — ล้มแบบสุ่มบน CI)
    STATE['hold'] = []
    pg.goto(BASE + 'index.html'); pg.wait_for_selector('#lg-code'); pg.fill('#lg-code', 'staff_x')
    for _ in range(100):
        if STATE['hold']: break
        pg.wait_for_timeout(100)
    held, STATE['hold'] = STATE['hold'], None
    for r in held: reply(r)
    for _ in range(80):  # รอจนหน้าจำค่าใหม่ (ไม่ใช้ wait_for_function — ติด CSP unsafe-eval)
        if (json.loads(pg.evaluate("localStorage.getItem('amz.login.screen.v1') || '{}'")) or {}).get('design') == 'latte': break
        pg.wait_for_timeout(100)
    pg.wait_for_timeout(300)
    ok('กำลังพิมพ์อยู่ → ไม่เปลี่ยนภาพกลางคัน (ใช้รอบหน้า)', pg.evaluate("document.querySelector('.login.lh').dataset.lh") == '8' and json.loads(pg.evaluate("localStorage.getItem('amz.login.screen.v1')"))['design'] == 'latte')
    c.close()
    b.close()
ok('ไม่มี error ในหน้า', not ERR, ERR[:3])
print(f'\nผ่าน {sum(R)} / {len(R)}')
raise SystemExit(0 if all(R) else 1)
