# หน้าตั้ง PIN ครั้งแรก (19 ธ.ค. 2569 · js/setup-hero.js): คอม = ภาพครึ่งจอ + ขั้นตอน 1-2-3 + ติ๊กกติกา PIN
#   มือถือ/ไอแพด = การ์ดรูปบน + แป้นตัวเลข → ส่ง setupPin ด้วยช่องเดิม · คำต้อนรับสุ่ม · ป้าย Portal ตาม ?app=
# รัน: python3 -m http.server 8767 ที่ root repo (ไม่ต้องใช้ mock หลังร้าน — จำลอง setupPin เอง)
import json, re
from playwright.sync_api import sync_playwright
R = []; ERR = []
def ok(n, c, x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ') + n, '' if c else x)
BASE = 'http://localhost:8767/'
CALLS = []
def bo(route):
    u = route.request.url
    m = re.search(r'callback=([\w$.]+)', u); cb = m.group(1) if m else ''
    q = dict(x.split('=', 1) for x in u.split('?', 1)[1].split('&') if '=' in x) if '?' in u else {}
    act = q.get('action', '')
    if act == 'setupPin':
        CALLS.append(q)
        body = {'ok': False, 'error': 'รหัสเปิดใช้งานหมดอายุ'} if q.get('setup') == '999999' else {'ok': True, 'data': {'token': 't1', 'role': 'staff', 'perms': [], 'name': 'ทดสอบ'}}
    else:
        body = {'ok': False, 'error': 'x'}
    route.fulfill(status=200, content_type='application/javascript', body=f'{cb}({json.dumps(body)})' if cb else json.dumps(body))
def page(p, b, dev=None, path='index.html'):
    c = b.new_context(**(p.devices[dev] if dev else {'viewport': {'width': 1440, 'height': 900}}), service_workers='block')
    for u in ('**/fonts.g*/**', '**/cdnjs.cloudflare.com/**', '**/cdn.jsdelivr.net/**', '**/static.line-scdn.net/**'): c.route(u, lambda r: r.abort())
    c.route('https://ytxbnqosenolojifeikf.supabase.co/**', bo)
    pg = c.new_page(); pg.on('pageerror', lambda e: ERR.append(str(e)[:200]))
    pg.goto(BASE + path); pg.wait_for_timeout(2500)
    pg.evaluate("renderSetup('h_tester', '', '')"); pg.wait_for_timeout(400)
    return c, pg

with sync_playwright() as p:
    b = p.chromium.launch()
    # ---------- คอม ----------
    c, pg = page(p, b, path='index.html?app=hr')
    ok('คอม: แบบ 1 ภาพครึ่งจอ + การ์ดฟอร์ม', pg.locator('.shr.shr-pc .shr-hero svg').count() == 1 and pg.locator('.shr-pc .shr-body #su-code').count() == 1)
    hb, bb = pg.locator('.shr-hero').bounding_box(), pg.locator('.shr-body').bounding_box()
    ok('คอม: ภาพอยู่ซ้าย ฟอร์มอยู่ขวา', hb['x'] < bb['x'] and hb['width'] > 500, (hb, bb))
    w = pg.inner_text('.shr-hw')
    from_list = pg.evaluate('SETUP_HERO.WELCOME.map(x => x[0])')
    ok('คำต้อนรับมาจากรายการสุ่ม (6 แบบ)', len(from_list) == 6 and any(x in w for x in from_list), w)
    ok('ป้าย Portal ตามแอป (?app=hr)', 'HR Controller Portal' in w)
    ok('ขั้นตอน 1-2-3 · เริ่มที่ขั้น 1', pg.locator('.shr-steps li').count() == 3 and pg.locator('.shr-steps li.on').get_attribute('data-s') == '1')
    pg.fill('#su-setup', '123123'); pg.wait_for_timeout(100)
    ok('กรอกชื่อ + รหัสเปิดใช้งานครบ → ขั้น 2', pg.locator('.shr-steps li.on').get_attribute('data-s') == '2')
    pg.fill('#su-pin', '123456'); pg.wait_for_timeout(100)
    ok('PIN เลขเรียง: ติ๊ก "ครบ 6 หลัก" แต่ไม่ติ๊ก "ไม่ใช่เลขเรียง"', pg.locator('.shr-rules li[data-r=six].ok').count() == 1 and pg.locator('.shr-rules li[data-r=plain].ok').count() == 0)
    pg.fill('#su-pin', '482916'); pg.fill('#su-pin2', '482916'); pg.wait_for_timeout(100)
    ok('PIN ดี + ตรงกัน: ติ๊กครบ 3 ข้อ', pg.locator('.shr-rules li.ok').count() == 3)
    ok('ช่อง/ปุ่มเดิมยังอยู่ (ไม่แตะการเข้าระบบ)', all(pg.locator(s).count() == 1 for s in ('#su-code', '#su-setup', '#su-pin', '#su-pin2', '[data-a="doSetup"]', '[data-a="backLogin"]')))
    c.close()
    # ---------- มือถือ ----------
    for dev in ('iPhone 13', 'iPad (gen 7)'):
        CALLS.clear()
        c, pg = page(p, b, dev)
        pg.evaluate("bootstrap = async () => {}")   # ไม่ต้องโหลดข้อมูลหลังร้านจริงในชุดทดสอบนี้
        ok(f'{dev}: แบบ 3 การ์ดรูปบน + ป้าย Staff Portal', pg.locator('.shr.shr-mob .shr-hero svg').count() == 1 and 'Staff Portal' in pg.inner_text('.shr-hw'))
        ok(f'{dev}: ขั้น 1 เห็นชื่อผู้ใช้/รหัสเปิดใช้งาน · ซ่อนช่อง PIN', pg.locator('#su-code').is_visible() and not pg.locator('#su-pin').is_visible())
        pg.tap('[data-shr="next"]'); pg.wait_for_timeout(150)
        ok(f'{dev}: ยังไม่กรอกรหัส → ไม่ไปต่อ + บอกเหตุ', not pg.locator('.shr-pad').is_visible() and 'รหัสเปิดใช้งาน' in pg.inner_text('#lg-err'))
        pg.fill('#su-setup', '123123'); pg.tap('[data-shr="next"]'); pg.wait_for_timeout(150)
        ok(f'{dev}: ขั้น 2 แป้นตัวเลข 10 ปุ่ม + ลบ', pg.locator('.shr-pad').is_visible() and pg.locator('.shr-keys [data-k]').count() == 11)
        for k in '111111': pg.tap(f'.shr-keys [data-k="{k}"]')
        pg.wait_for_timeout(150)
        ok(f'{dev}: เลขซ้ำ → ไม่รับ ล้างให้ใหม่', pg.input_value('#su-pin') == '' and 'เลขเรียง' in pg.inner_text('#lg-err'))
        for k in '482916': pg.tap(f'.shr-keys [data-k="{k}"]')
        pg.wait_for_timeout(300)
        ok(f'{dev}: ใส่ซ้ำ', 'อีกครั้ง' in pg.inner_text('.shr-padt'))
        for k in '482916': pg.tap(f'.shr-keys [data-k="{k}"]')
        pg.wait_for_timeout(1200)
        ok(f'{dev}: ครบ → ส่ง setupPin ด้วยค่าเดิม', CALLS and CALLS[-1].get('pin') == '482916' and CALLS[-1].get('pin2') == '482916' and CALLS[-1].get('setup') == '123123', CALLS[-1:])
        ok(f'{dev}: หน้า "พร้อมใช้งานแล้ว"', pg.locator('.shr-done').count() == 1 and 'พร้อมใช้งานแล้ว' in pg.inner_text('.shr-done'))
        if dev == 'iPhone 13': pg.screenshot(path='/tmp/setup_m.png')
        c.close()
    # เซิร์ฟเวอร์ปฏิเสธ → กลับขั้น 1
    c, pg = page(p, b, 'iPhone 13')
    pg.fill('#su-setup', '999999'); pg.tap('[data-shr="next"]')
    for k in '482916': pg.tap(f'.shr-keys [data-k="{k}"]')
    pg.wait_for_timeout(300)
    for k in '482916': pg.tap(f'.shr-keys [data-k="{k}"]')
    pg.wait_for_timeout(1500)
    ok('รหัสหมดอายุ → แจ้งเหตุ + กลับขั้นกรอกรหัส', 'หมดอายุ' in pg.inner_text('#lg-err') and pg.locator('#su-setup').is_visible(), pg.inner_text('#lg-err'))
    c.close(); b.close()
js = open('js/setup-hero.js', encoding='utf-8').read()
ok('ไม่ใช้ชื่อ Café Amazon บนหน้าเว็บ', not re.search(r'caf[eé]\s*amazon', re.sub(r'/\*.*?\*/|//.*', '', js, flags=re.S), re.I))
ok('index.html โหลดหลัง app.js', re.search(r'js/app\.js\?v=[^"]+"></script>\s*<script src="js/setup-hero\.js\?v=', open('index.html', encoding='utf-8').read()) is not None)
ok('ไม่มี error ในหน้า', not ERR, ERR[:3])
print(f'ผ่าน {sum(R)} / {len(R)}')
raise SystemExit(0 if all(R) else 1)
