# หน้าตั้ง PIN ครั้งแรก (js/setup-hero.js รุ่น 2 · 19 ธ.ค. 2569): ทุกอุปกรณ์ขั้นตอนเดียวกัน
#   ขั้น 1 ชื่อผู้ใช้ + รหัสเปิดใช้งาน 6 ช่อง → ขั้น 2 PIN 6 ช่อง + ใส่อีกครั้ง + ติ๊กกติกา → ส่ง setupPin ด้วยช่องเดิม → พร้อมใช้งาน
#   คอม = ภาพซ้าย การ์ดขวา · มือถือ/ไอแพด = การ์ดรูปบน · ป้าย "Log in & Password Management" · คำต้อนรับสุ่ม
# รัน: python3 -m http.server 8767 ที่ root repo (จำลอง setupPin เอง)
import json, re
from playwright.sync_api import sync_playwright
R = []; ERR = []
def ok(n, c, x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ') + n, '' if c else x)
BASE = 'http://localhost:8767/'
CALLS = []
THEME = {'config': {'mode': 'fixed', 'design': 'cup', 'pool': ['cup', 'beans', 'leaf', 'latte']}}
def theme(route):
    route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'key': 'setup_screen', 'config': THEME['config'], 'version': 1}))
def bo(route):
    u = route.request.url
    m = re.search(r'callback=([\w$.]+)', u); cb = m.group(1) if m else ''
    q = dict(x.split('=', 1) for x in u.split('?', 1)[1].split('&') if '=' in x) if '?' in u else {}
    if q.get('action') == 'setupPin':
        CALLS.append(q)
        body = {'ok': False, 'error': 'รหัสเปิดใช้งานหมดอายุ'} if q.get('setup') == '999999' else {'ok': True, 'data': {'token': 't1', 'role': 'staff', 'perms': [], 'name': 'ทดสอบ'}}
    else:
        body = {'ok': False, 'error': 'x'}
    route.fulfill(status=200, content_type='application/javascript', body=f'{cb}({json.dumps(body)})' if cb else json.dumps(body))
def page(p, b, dev=None, path='index.html'):
    c = b.new_context(**(p.devices[dev] if dev else {'viewport': {'width': 1440, 'height': 900}}), service_workers='block')
    for u in ('**/fonts.g*/**', '**/cdnjs.cloudflare.com/**', '**/cdn.jsdelivr.net/**', '**/static.line-scdn.net/**'): c.route(u, lambda r: r.abort())
    c.route('https://ytxbnqosenolojifeikf.supabase.co/**', bo)
    c.route('https://ytxbnqosenolojifeikf.supabase.co/functions/v1/theme-api**', theme)
    pg = c.new_page(); pg.on('pageerror', lambda e: ERR.append(str(e)[:200]))
    pg.goto(BASE + path); pg.wait_for_timeout(2500)
    pg.evaluate("bootstrap = async () => {}")
    pg.evaluate("renderSetup('h_tester', '', '')"); pg.wait_for_timeout(400)
    return c, pg
def boxes(pg, sel): return pg.eval_on_selector(sel, 'i => [...i.parentNode.querySelectorAll("span")].map(s => s.textContent).join("|")')

with sync_playwright() as p:
    b = p.chromium.launch()
    for dev in (None, 'iPhone 13', 'iPad (gen 7)'):
        name = dev or 'คอม'
        CALLS.clear()
        c, pg = page(p, b, dev, 'index.html?app=hr')
        ok(f'{name}: เต็มจอแบบหน้าเข้าสู่ระบบ (ภาพ + การ์ด)', pg.locator('#root section.login.lh.shr > .lh-side').count() == 1 and pg.locator('#root section.login.lh.shr > .lh-main > .login-card.shr-card').count() == 1)
        cb = pg.locator('.shr-card').bounding_box(); vw = pg.viewport_size['width']
        ok(f'{name}: การ์ดอยู่ในจอทั้งใบ', cb and cb['x'] >= 0 and cb['x'] + cb['width'] <= vw + 1, cb)
        if dev is None:
            sb = pg.locator('.lh-side').bounding_box()
            ok('คอม: ภาพซ้ายเต็มความสูง การ์ดขวา', sb['x'] < cb['x'] and sb['height'] >= 800, (sb, cb))
        w = pg.inner_text('.lh-side')
        ok(f'{name}: ป้าย Log in & Password Management (ไม่ใช่ชื่อ Portal)', 'Log in & Password Management' in w and 'Portal' not in w, w)
        ok(f'{name}: ภาพค่าเริ่ม Coffee Cup (ชุดเดียวกับหน้าเข้าสู่ระบบ)', pg.locator('section.login.shr').get_attribute('data-shr-key') == 'cup' and pg.locator('section.login.shr').get_attribute('data-lh') == '1')
        ok(f'{name}: หน้าเข้าสู่ระบบไม่มาแต่งซ้ำ (ไม่มีนาฬิกา/คำเข้าสู่ระบบ)', pg.locator('.shr-card .lh-sub').count() == 0 and 'เข้าสู่ระบบด้วยชื่อผู้ใช้' not in pg.inner_text('.shr-card'))
        ok(f'{name}: คำต้อนรับมาจากรายการสุ่ม', any(x in pg.inner_text('.lh-hello') for x in pg.evaluate('SETUP_HERO.WELCOME.map(x => x[0])')))
        ok(f'{name}: ขั้น 1 ยืนยันตัวตน · รหัสเปิดใช้งาน 6 ช่อง · ยังไม่เห็นช่อง PIN', pg.inner_text('.shr-card h2') == 'ยืนยันตัวตน' and pg.locator('#su-setup').evaluate('i => i.parentNode.querySelectorAll("span").length') == 6 and not pg.locator('.shr-otp:has(#su-pin)').is_visible())
        ok(f'{name}: ยังไม่ครบ = ปุ่มถัดไปกดไม่ได้', pg.locator('[data-shr="next"]').is_disabled())
        pg.locator('#su-setup').focus(); pg.keyboard.type('12a3123')
        ok(f'{name}: พิมพ์รหัส → กล่องแสดงเลข (ตัดตัวอักษรทิ้ง)', boxes(pg, '#su-setup') == '1|2|3|1|2|3', boxes(pg, '#su-setup'))
        pg.locator('[data-shr="next"]').click(); pg.wait_for_timeout(200)
        ok(f'{name}: ขั้น 2 ตั้ง PIN 6 หลักของคุณ · ขั้น 1 ติ๊กถูก', pg.inner_text('.shr-card h2') == 'ตั้ง PIN 6 หลักของคุณ' and pg.locator('.shr-steps li[data-s="1"].done').count() == 1 and pg.locator('.shr-steps li[data-s="2"].on').count() == 1)
        ok(f'{name}: PIN ใหม่ + ใส่อีกครั้ง อย่างละ 6 ช่อง · ปุ่มยังกดไม่ได้', pg.locator('.shr-otp:has(#su-pin) span').count() == 6 and pg.locator('.shr-otp:has(#su-pin2) span').count() == 6 and pg.locator('[data-a="doSetup"]').is_disabled())
        pg.locator('#su-pin').focus(); pg.keyboard.type('111111'); pg.wait_for_timeout(100)
        ok(f'{name}: เลขซ้ำ → ติ๊กครบ 6 หลัก แต่ไม่ผ่านเลขเรียง/ซ้ำ + บอกเหตุ', pg.locator('.shr-rules li[data-r=six].ok').count() == 1 and pg.locator('.shr-rules li[data-r=plain].ok').count() == 0 and 'เลขเรียง' in pg.inner_text('#lg-err'))
        ok(f'{name}: PIN ซ่อนเป็นจุด', boxes(pg, '#su-pin') == '•|•|•|•|•|•')
        pg.fill('#su-pin', ''); pg.locator('#su-pin').focus(); pg.keyboard.type('482916'); pg.wait_for_timeout(100)
        ok(f'{name}: PIN ใช้ได้ → ข้ามไปช่องใส่อีกครั้งเอง', pg.evaluate('document.activeElement.id') == 'su-pin2')
        pg.locator('#su-pin2').focus(); pg.keyboard.type('482911'); pg.wait_for_timeout(100)
        ok(f'{name}: ไม่ตรงกัน → บอกเหตุ ปุ่มกดไม่ได้', 'ไม่ตรงกัน' in pg.inner_text('#lg-err') and pg.locator('[data-a="doSetup"]').is_disabled())
        pg.fill('#su-pin2', ''); pg.locator('#su-pin2').focus(); pg.keyboard.type('482916'); pg.wait_for_timeout(500)
        ok(f'{name}: ตรงกัน → ติ๊กครบ 3 ข้อ ปุ่มกดได้', pg.locator('.shr-rules li.ok').count() == 3 and pg.locator('[data-a="doSetup"]').is_enabled())
        if dev is None: pg.screenshot(path='/tmp/setup_pc.png')
        if dev == 'iPhone 13': pg.screenshot(path='/tmp/setup_m.png')
        if dev == 'iPad (gen 7)': pg.screenshot(path='/tmp/setup_ipad.png')
        pg.locator('[data-a="doSetup"]').click(); pg.wait_for_timeout(1200)
        ok(f'{name}: ส่ง setupPin ด้วยค่าเดิม', CALLS and CALLS[-1].get('pin') == '482916' and CALLS[-1].get('pin2') == '482916' and CALLS[-1].get('setup') == '123123' and CALLS[-1].get('code') == 'h_tester', CALLS[-1:])
        ok(f'{name}: หน้า "พร้อมใช้งานแล้ว"', pg.locator('.shr-done').count() == 1 and 'พร้อมใช้งานแล้ว' in pg.inner_text('.shr-done'))
        c.close()
    # Owner ตั้งภาพที่ Theme › Set PIN Screen → หน้าตั้ง PIN เปลี่ยนตาม (และจำไว้ใช้ครั้งหน้า) · แยกจากหน้าเข้าสู่ระบบ
    THEME['config'] = {'mode': 'fixed', 'design': 'forest', 'pool': ['cup', 'forest', 'latte', 'cart', 'pastel']}
    c, pg = page(p, b); pg.wait_for_timeout(800)
    ok('Theme: แบบเดียว = Forest Lines → เปลี่ยนภาพตาม + จำค่าไว้', pg.locator('section.login.shr').get_attribute('data-lh') == '21' and 'forest' in (pg.evaluate("localStorage.getItem('amz.setup.screen.v1')") or ''))
    pg.evaluate("renderSetup('x', '', '')"); pg.wait_for_timeout(300)
    ok('Theme: เปิดใหม่ใช้ค่าที่จำไว้ทันที (ไม่กระพริบ)', pg.locator('section.login.shr').get_attribute('data-lh') == '21')
    c.close()
    THEME['config'] = {'mode': 'fixed', 'design': 'cup', 'pool': ['cup', 'forest', 'latte', 'cart', 'pastel']}
    # ลิงก์ดูตัวอย่างจากหน้าตั้งค่า ?shr=cart → เปิดหน้าตั้ง PIN ด้วยแบบนั้น
    c = b.new_context(viewport={'width': 1440, 'height': 900}, service_workers='block')
    for u in ('**/fonts.g*/**', '**/cdnjs.cloudflare.com/**', '**/cdn.jsdelivr.net/**'): c.route(u, lambda r: r.abort())
    c.route('https://ytxbnqosenolojifeikf.supabase.co/**', bo); c.route('https://ytxbnqosenolojifeikf.supabase.co/functions/v1/theme-api**', theme)
    pg = c.new_page(); pg.goto(BASE + 'index.html?shr=cart'); pg.wait_for_timeout(3500)
    ok('ดูตัวอย่าง ?shr=cart → หน้าตั้ง PIN แบบ Coffee Cart', pg.locator('section.login.shr').get_attribute('data-lh') == '18' and pg.locator('#su-code').count() == 1)
    pg.screenshot(path='/tmp/setup_cart.png')
    c.close()
    # เซิร์ฟเวอร์ปฏิเสธ → กลับขั้น 1 พร้อมเหตุ · ย้อนกลับเองได้
    c, pg = page(p, b, 'iPhone 13')
    pg.locator('#su-setup').focus(); pg.keyboard.type('999999'); pg.locator('[data-shr="next"]').click()
    pg.locator('#su-pin').focus(); pg.keyboard.type('482916'); pg.keyboard.type('482916'); pg.wait_for_timeout(100)
    pg.locator('[data-a="doSetup"]').click(); pg.wait_for_timeout(1500)
    ok('รหัสหมดอายุ → แจ้งเหตุ + กลับขั้นยืนยันตัวตน + ล้างรหัส', 'หมดอายุ' in pg.inner_text('#lg-err') and pg.inner_text('.shr-card h2') == 'ยืนยันตัวตน' and pg.input_value('#su-setup') == '', pg.inner_text('#lg-err'))
    pg.locator('#su-setup').focus(); pg.keyboard.type('123123'); pg.keyboard.press('Enter'); pg.wait_for_timeout(200)
    pg.locator('[data-shr="prev"]').click(); pg.wait_for_timeout(100)
    ok('Enter ไปขั้น 2 · ปุ่ม ‹ แก้ชื่อผู้ใช้ กลับขั้น 1', pg.inner_text('.shr-card h2') == 'ยืนยันตัวตน')
    c.close(); b.close()
js = open('js/setup-hero.js', encoding='utf-8').read()
ok('ไม่ใช้ชื่อ Café Amazon บนหน้าเว็บ', not re.search(r'caf[eé]\s*amazon', re.sub(r'/\*.*?\*/|//.*', '', js, flags=re.S), re.I))
ok('index.html โหลดหน้าตั้ง PIN หลัง app.js', re.search(r'js/app\.js\?v=[^"]+"></script>\s*<script src="js/setup-hero\.js\?v=', open('index.html', encoding='utf-8').read()) is not None)
ok('ไม่มี error ในหน้า', not ERR, ERR[:3])
print(f'ผ่าน {sum(R)} / {len(R)}')
raise SystemExit(0 if all(R) else 1)
