# ไอคอนแอปบนหน้าจอโฮม + Owner App › Theme › App Icon (23 ธ.ค. 2569 · เจ้าของร้าน
#   "สร้าง icon app ให้สวยงาม มีหลายแบบ เปลี่ยนได้ อยู่ใน it > theme ทุกแอพ รวมถึง controller")
#  1. แต่ละหน้าเปลี่ยน manifest / apple-touch-icon / favicon / รูปไอคอนบนหน้า ตามแบบของแอปนั้น · แบบเดิม = ไม่แตะ
#  2. Controller ที่เปิดหลังร้าน (controller-portal สลับ manifest) = ไอคอนของแอป Controller · ค่าจากเซิร์ฟเวอร์ทับค่าในเครื่อง
#  3. หน้าตั้งค่าเฉพาะ Owner: 13 แบบ × 5 แอป · ใช้แบบเดียวกันทุกแอป · บันทึก key app_icons
# รัน: python3 tests/hr/mock.py (8798) + python3 -m http.server 8767 ที่ root repo
import json, urllib.request
from playwright.sync_api import sync_playwright
R = []; ERR = []
def ok(n, c, x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ') + n, '' if c else x)
SUPA = 'https://ytxbnqosenolojifeikf.supabase.co/functions/v1/'
BASE = 'http://localhost:8767/'
STATE = {'config': {}, 'posts': []}
def api(route):
    rq = route.request; u = rq.url
    J = lambda o, s=200: route.fulfill(status=s, content_type='application/json', body=json.dumps(o))
    if 'theme-api' in u:
        if rq.method == 'POST':
            body = json.loads(rq.post_data or '{}'); STATE['posts'].append(body)
            return J({'ok': True, 'config': body['config'], 'updated_by': 'Owner', 'updated_at': '2026-12-23T01:00:00Z', 'version': 2, 'notice': 'บันทึกแล้ว'})
        cfg = STATE['config'] if 'app_icons' in u else ({'on': False} if 'login_mascot' in u else {})
        return J({'ok': True, 'config': cfg, 'version': 1, 'updated_by': None, 'updated_at': None})
    if 'backoffice' in u: return route.fulfill(response=route.fetch(url=u.replace(SUPA + 'backoffice', 'http://127.0.0.1:8798/functions/v1/backoffice')))
    return J({'ok': True, 'data': {}})
def ctx(b, ls=None, tok=None, dev='iPhone 13'):
    kw = dict(p.devices[dev]) if dev else {'viewport': {'width': 1366, 'height': 820}}
    c = b.new_context(**kw, service_workers='block')
    c.route('**/fonts.g*/**', lambda r: r.abort()); c.route('**/cdn*/**', lambda r: r.abort()); c.route(SUPA + '**', api)
    pg = c.new_page(); pg.on('pageerror', lambda e: ERR.append(str(e)[:200]))
    pg.goto(BASE + 'css/app.css'); pg.evaluate('localStorage.clear(); sessionStorage.clear()')
    if ls is not None: pg.evaluate(f"localStorage.setItem('amz.appicon.v1', {json.dumps(json.dumps(ls))})")
    if tok: pg.evaluate(f"sessionStorage.setItem('amz.tok','{tok}')")
    return c, pg
HEAD = "(() => ({ man: document.querySelector('link[rel=manifest]').getAttribute('href'), apple: (document.querySelector('link[rel=apple-touch-icon]') || {getAttribute: () => ''}).getAttribute('href'), fav: (document.querySelector('link[rel=icon]') || {getAttribute: () => ''}).getAttribute('href'), imgs: [...document.querySelectorAll('img[src*=\"icons/\"]')].map(i => i.getAttribute('src')) }))()"
def fetch_ok(path):
    try: return urllib.request.urlopen(BASE + path).status == 200
    except Exception: return False
with sync_playwright() as p:
    b = p.chromium.launch()
    # 1) ค่าเริ่ม = ไอคอนเดิม ไม่แตะอะไร
    STATE['config'] = {}
    c, pg = ctx(b); pg.goto(BASE + 'owner.html'); pg.wait_for_timeout(1500); h = pg.evaluate(HEAD)
    ok('แบบเดิม: manifest / ไอคอนของแอป Owner ไม่เปลี่ยน', h['man'] == 'owner.webmanifest' and h['apple'] == 'icons/owner-apple.png' and h['fav'] == 'icons/owner-192.png', h); c.close()
    # 2) Owner = เขียวทอง (ค่าในเครื่อง + เซิร์ฟเวอร์ตรงกัน)
    STATE['config'] = {'apps': {'owner': 'royal', 'staff': 'latte', 'clock': 'matcha', 'fin': 'noir', 'hr': 'berry'}}
    c, pg = ctx(b, ls=STATE['config']); pg.goto(BASE + 'owner.html'); pg.wait_for_timeout(1500); h = pg.evaluate(HEAD)
    ok('Owner: manifest + iPhone + favicon = แบบเขียวทอง ตั้งแต่เปิดหน้า', h['man'] == 'icons/set/royal/owner.webmanifest' and h['apple'] == 'icons/set/royal/owner-apple.png' and h['fav'] == 'icons/set/royal/owner-192.png', h)
    ok('ไฟล์ manifest / ไอคอนของแบบเปิดได้จริง', all(fetch_ok(x) for x in (h['man'], h['apple'], h['fav'])))
    m = pg.evaluate("fetch(document.querySelector('link[rel=manifest]').href).then(r => r.json()).then(j => ({ start: new URL(j.start_url, document.querySelector('link[rel=manifest]').href).pathname, icon: new URL(j.icons[1].src, document.querySelector('link[rel=manifest]').href).pathname }))")
    ok('manifest ของแบบชี้หน้าแอปเดิม (owner.html) + ไอคอน 512 ของแบบ', m['start'] == '/owner.html' and m['icon'] == '/icons/set/royal/owner-512.png', m)
    c.close()
    # 3) ค่าเซิร์ฟเวอร์ทับค่าในเครื่อง
    c, pg = ctx(b, ls={'apps': {'owner': 'cream'}}); pg.goto(BASE + 'owner.html', wait_until='domcontentloaded')
    first = pg.evaluate(HEAD)['man']; pg.wait_for_timeout(1500); h = pg.evaluate(HEAD)
    ok('เปิดหน้า = ค่าในเครื่องทันที แล้วเปลี่ยนตามเซิร์ฟเวอร์ + จำไว้', first == 'icons/set/cream/owner.webmanifest' and h['man'] == 'icons/set/royal/owner.webmanifest' and 'royal' in pg.evaluate("localStorage.getItem('amz.appicon.v1')"), (first, h)); c.close()
    # 4) หลังร้าน (Staff Portal) + Controller สลับ manifest
    c, pg = ctx(b, ls=STATE['config']); pg.goto(BASE + 'index.html'); pg.wait_for_timeout(1500); h = pg.evaluate(HEAD)
    ok('หลังร้าน: แบบของ Staff Portal (ลาเต้)', h['man'] == 'icons/set/latte/manifest.webmanifest' and h['apple'] == 'icons/set/latte/app-apple.png', h)
    pg.evaluate("document.querySelector('link[rel=manifest]').setAttribute('href', 'finance-controller.webmanifest')"); pg.wait_for_timeout(200); h = pg.evaluate(HEAD)
    ok('Controller เปิดหลังร้าน (manifest ของ Finance) = ไอคอน Finance Controller แบบดำทอง ทั้ง manifest + iPhone', h['man'] == 'icons/set/noir/finance-controller.webmanifest' and h['apple'] == 'icons/set/noir/ctrl-fin-apple.png', h)
    pi = pg.evaluate("PWA_ICON.icon()")
    ok('ไฟล์อื่นที่อ่านชื่อ manifest ยังรู้ว่าเป็นแอป Finance', pi == 'icons/ctrl-fin-192.png', pi); c.close()
    # 5) หน้าแอป Controller + ลงเวลา + Staff Portal (รูปบนหน้ากำลังเปิด)
    for page, man, img in (('hr-controller.html', 'icons/set/berry/hr-controller.webmanifest', 'icons/set/berry/ctrl-hr-192.png'), ('finance-controller.html', 'icons/set/noir/finance-controller.webmanifest', 'icons/set/noir/ctrl-fin-192.png'), ('clock.html', 'icons/set/matcha/clock.webmanifest', None), ('staff-portal.html', 'icons/set/latte/staff-portal.webmanifest', 'icons/set/latte/app-192.png')):
        c, pg = ctx(b, ls=STATE['config']); pg.route('**/' + page.replace('.html', '') + '*', lambda r: r.continue_()); pg.goto(BASE + page + '?stay=1'); pg.wait_for_timeout(700); h = pg.evaluate(HEAD)
        ok(f'{page}: manifest + รูปไอคอนตามแบบของแอปนั้น', h['man'] == man and (img is None or all(img.rsplit('-', 1)[0] in x for x in h['imgs'])), h); c.close()
    c, pg = ctx(b); pg.goto(BASE + 'hr-controller.html?stay=1'); pg.wait_for_timeout(1500); h = pg.evaluate(HEAD)
    ok('เครื่องใหม่เปิดลิงก์ติดตั้งแอป HR Controller = ไอคอนจากเซิร์ฟเวอร์ (iPhone + manifest)', h['man'] == 'icons/set/berry/hr-controller.webmanifest' and h['apple'] == 'icons/set/berry/ctrl-hr-apple.png', h); c.close()
    # 6) หน้าตั้งค่าเฉพาะ Owner
    STATE['config'] = {}; STATE['posts'].clear()
    c, pg = ctx(b, tok='tok_owner', dev=None); pg.goto(BASE + 'owner.html#appicon'); pg.wait_for_timeout(3500)
    own = open('js/owner.js', encoding='utf-8').read()
    ok('เมนู Theme › App Icon เฉพาะ Owner', "['appicon', 'App Icon'" in own and "'appicon', 'claude'" in own)
    ok('หน้า App Icon: 5 แอป × 13 แบบ · ใช้แบบเดียวกันทุกแอป 13 แบบ · ตัวอย่างหน้าจอโฮม 5 ไอคอน', pg.locator('.oai [data-oai-style]').count() == 65 and pg.locator('.oai [data-oai-all]').count() == 13 and pg.locator('.oai .oai-hi').count() == 5, pg.locator('.oai [data-oai-style]').count())
    pg.click('[data-oai-all="midnight"]'); pg.click('[data-oai-app="fin"][data-oai-style="ocean"]'); pg.wait_for_timeout(100)
    src = pg.evaluate("[...document.querySelectorAll('.oai-hi img')].map(i => i.getAttribute('src'))")
    ok('ตัวอย่างหน้าจอโฮมเปลี่ยนตาม (ไม่ถูกแบบปัจจุบันทับ)', src[0] == 'icons/set/midnight/owner-192.png' and src[3] == 'icons/set/ocean/ctrl-fin-192.png', src)
    broken = pg.evaluate("Promise.all([...document.querySelectorAll('.oai img')].map(i => i.decode().then(() => 0, () => 1))).then(a => a.reduce((x, y) => x + y, 0))")
    ok('รูปทุกแบบในหน้าตั้งค่าโหลดได้', broken == 0, broken)
    pg.click('[data-oai-save]'); pg.wait_for_timeout(800)
    post = STATE['posts'][-1] if STATE['posts'] else {}
    ok('บันทึก key app_icons ค่าครบ 5 แอป', post.get('key') == 'app_icons' and post['config']['apps'] == {'owner': 'midnight', 'staff': 'midnight', 'clock': 'midnight', 'fin': 'ocean', 'hr': 'midnight'}, post)
    h = pg.evaluate(HEAD)
    ok('บันทึกแล้วไอคอนของแอป Owner เปลี่ยนทันที', h['man'] == 'icons/set/midnight/owner.webmanifest', h)
    pg.set_viewport_size({'width': 390, 'height': 844}); pg.wait_for_timeout(300)
    ok('มือถือ: หน้าไม่ล้นจอด้านข้าง', pg.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"))
    c.close()
    b.close()
ok('ไม่มี error ของหน้าเว็บ', not ERR, ERR[:3])
print(f'ผ่าน {sum(R)} / {len(R)}')
raise SystemExit(0 if all(R) else 1)
