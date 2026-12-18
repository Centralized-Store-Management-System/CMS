# ล็อก Owner ด้วยรหัส 6 หลักบน PC (owner-session.js · 18 ธ.ค. 2569 · เจ้าของร้าน)
#  ออกจากระบบ (ยังไม่หมดเวลา) → หน้าใส่รหัส 6 หลัก → เมนู 2 ปุ่ม · หมดเวลา / ไม่ใช้งาน 30 นาที → แบบเดิม (ชื่อผู้ใช้ + PIN + Authenticator)
#  มือถือใช้ owner-pwa-lock.js เดิม — ไฟล์นี้ต้องไม่ทำงานบนมือถือ
# รัน: python3 tests/applock/mock_auth.py (8797) + python3 tests/hr/mock.py (8798) + python3 -m http.server 8767
from playwright.sync_api import sync_playwright
R = []; ERR = []
def ok(n, c, x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ') + n, '' if c else x)
SUPA = 'https://ytxbnqosenolojifeikf.supabase.co/functions/v1/'
BASE = 'http://localhost:8767/'
def ctx(b, init='', device=None):
    kw = dict(device) if device else {'viewport': {'width': 1366, 'height': 900}}
    c = b.new_context(**kw, service_workers='block')
    c.add_init_script("window.__OS_TEST = true; localStorage.setItem('amz.ownerSeen','1');" + init)
    c.route(SUPA + 'backoffice**', lambda r: r.fulfill(response=r.fetch(url=r.request.url.replace(SUPA + 'backoffice', 'http://127.0.0.1:8797/x'))))
    c.route('**/fonts.g*/**', lambda r: r.abort()); c.route('**/cdnjs.cloudflare.com/**', lambda r: r.abort()); c.route('**/cdn.jsdelivr.net/**', lambda r: r.abort())
    c.route(SUPA + '**', lambda r: r.fulfill(status=200, content_type='application/json', body='{"ok":true,"data":{}}') if 'backoffice' not in r.request.url else r.fallback())
    pg = c.new_page(); pg.on('pageerror', lambda e: ERR.append(str(e)[:200]))
    return c, pg
def code(pg, s):
    for d in s: pg.click(f'#owner-lock [data-ol="{d}"]'); pg.wait_for_timeout(40)
def full_login(pg):
    pg.click('.oc-land [data-land=it]'); pg.wait_for_timeout(800)
    pg.fill('#oc-code', 'owner'); pg.fill('#oc-pin', '482915'); pg.click('#oc-go'); pg.wait_for_timeout(1500)
    if pg.locator('#au-otp').count(): pg.fill('#au-otp', '123456'); pg.wait_for_timeout(2500)
lock = lambda pg: pg.locator('#owner-lock').count() == 1
title = lambda pg: pg.inner_text('#owner-lock .ol-t') if lock(pg) else ''
land = lambda pg: pg.locator('.oc-land [data-land=it]').count() == 1
ls = lambda pg, k: pg.evaluate(f"localStorage.getItem('{k}')")
with sync_playwright() as p:
    b = p.chromium.launch()
    c, pg = ctx(b); pg.goto(BASE + 'owner.html'); pg.wait_for_timeout(2500)
    ok('PC เครื่องใหม่: หน้าเมนู 2 ปุ่ม ไม่มีหน้าใส่รหัส', land(pg) and not lock(pg))
    full_login(pg)
    ok('เข้าเต็มขั้นครั้งแรก → ชวนตั้งรหัส 6 หลักของ PC เครื่องนี้ (มีปุ่ม "ไว้ทีหลัง")', 'PC เครื่องนี้' in title(pg) and 'ไว้ทีหลัง' in pg.inner_text('#owner-lock'), title(pg))
    code(pg, '135790'); pg.wait_for_timeout(200); code(pg, '135790'); pg.wait_for_timeout(2500)
    ok('ตั้งรหัสแล้ว: กุญแจเครื่องเข้ารหัสในเครื่อง (ไม่มีรหัสตัวจริง)', not lock(pg) and ls(pg, 'amz.owner.pc.v1') and '135790' not in (ls(pg, 'amz.owner.pc.v1') or ''))
    ok('ไม่แตะกุญแจของแอปมือถือ', ls(pg, 'amz.owner.pwa.v2') is None)
    pg.click('#oc-out'); pg.wait_for_timeout(1200)
    ok('กดออกจากระบบ (ยังไม่หมดเวลา) → หน้าใส่รหัส 6 หลักบนหน้าเมนู', land(pg) and 'ปลดล็อก' in title(pg) and not pg.evaluate("sessionStorage.getItem('amz.it.tok')"), title(pg))
    code(pg, '111111'); pg.wait_for_timeout(2500)
    ok('รหัสผิด → แจ้งเหลือกี่ครั้ง ยังล็อก', lock(pg) and 'ไม่ถูกต้อง' in pg.inner_text('#owner-lock .ol-msg'))
    code(pg, '135790'); pg.wait_for_timeout(2500)
    ok('รหัสถูก → เข้าระบบใหม่ อยู่หน้าเมนู 2 ปุ่ม (ไม่ถามชื่อผู้ใช้ / Authenticator)', not lock(pg) and land(pg) and pg.evaluate("!!sessionStorage.getItem('amz.it.tok')") and pg.evaluate("OC.me && OC.me.role") == 'owner')
    pg.click('.oc-land [data-land=it]'); pg.wait_for_timeout(1500)
    pg.reload(); pg.wait_for_timeout(2500)
    ok('มี session อยู่แล้วกดรีเฟรช → ไม่มีกล่องปิดจอค้าง', pg.locator('#owner-lock').count() == 0)
    pg.goto(BASE + 'owner.html'); pg.wait_for_timeout(2500)
    ok('จากเมนูกดระบบ IT → เข้าเลย ไม่ใส่รหัส', pg.locator('#oc-out').count() == 1 and pg.locator('#oc-code').count() == 0)
    pg.click('#oc-out'); pg.wait_for_timeout(1200)
    pg.get_by_text('เข้าด้วยชื่อผู้ใช้ + PIN', exact=True).click(); pg.wait_for_timeout(600)
    ok('เลือก "เข้าด้วยชื่อผู้ใช้ + PIN" → ปิดหน้ารหัส ไม่เด้งกลับ', not lock(pg) and land(pg))
    pg.wait_for_timeout(800); ok('…ยังไม่เด้งหน้ารหัสซ้ำ', not lock(pg))
    c.close()

    # หมดเวลา: ไม่ได้ใช้เกิน 30 นาที (ปิดเบราว์เซอร์แล้วกลับมา) → แบบเดิม
    c, pg = ctx(b); pg.goto(BASE + 'owner.html'); pg.wait_for_timeout(1500)
    full_login(pg); code(pg, '135790'); pg.wait_for_timeout(200); code(pg, '135790'); pg.wait_for_timeout(2500)
    pg.click('#oc-out'); pg.wait_for_timeout(1000)
    pg.evaluate("localStorage.setItem('amz.owner.pc.last', String(Date.now() - 31*60*1000))")
    pg2 = c.new_page(); pg2.on('pageerror', lambda e: ERR.append(str(e)[:200])); pg2.goto(BASE + 'owner.html'); pg2.wait_for_timeout(2500)
    ok('หมดเวลา: ไม่มีกล่องปิดจอค้าง', pg2.locator('#owner-lock').count() == 0)
    ok('ไม่ได้ใช้งานเกิน 30 นาที → ไม่มีหน้ารหัส (ต้องเข้าเต็มขั้น)', land(pg2) and not lock(pg2) and ls(pg2, 'amz.owner.pc.strict') == '1')
    full_login(pg2)
    ok('เข้าเต็มขั้นแล้ว → ใช้รหัสเดิมต่อได้ (ไม่ชวนตั้งใหม่ · ยกเลิกสถานะหมดเวลา)', not lock(pg2) and ls(pg2, 'amz.owner.pc.strict') is None and ls(pg2, 'amz.owner.pc.v1'))
    pg2.click('#oc-out'); pg2.wait_for_timeout(1200)
    ok('…ออกอีกครั้ง → หน้าใส่รหัส 6 หลัก', 'ปลดล็อก' in title(pg2))
    code(pg2, '135790'); pg2.wait_for_timeout(2500)
    c.close()

    # ออกอัตโนมัติเพราะไม่ใช้งาน → แบบเดิม
    c, pg = ctx(b); pg.goto(BASE + 'owner.html'); pg.wait_for_timeout(1500)
    full_login(pg); code(pg, '135790'); pg.wait_for_timeout(200); code(pg, '135790'); pg.wait_for_timeout(2500)
    pg.evaluate("document.getElementById('os-idle') || 0"); pg.evaluate("window.__x = 1")
    pg.click('#oc-out'); pg.wait_for_timeout(800); code(pg, '135790'); pg.wait_for_timeout(2500)
    c.close()
    c, pg = ctx(b, 'window.__OS_IDLE_MS = 3000; window.__OS_WARN_MS = 1500;'); pg.goto(BASE + 'owner.html'); pg.wait_for_timeout(1000)
    pg.evaluate("localStorage.setItem('amz.owner.pc.v1', JSON.stringify({v:1,salt:'AAAA',iv:'AAAA',data:'AAAA',name:'Owner'}))")
    full_login(pg); pg.wait_for_timeout(6000)
    ok('ไม่ได้ใช้งานจนออกอัตโนมัติ → ไม่มีหน้ารหัส ต้องเข้าเต็มขั้น', land(pg) and not lock(pg) and ls(pg, 'amz.owner.pc.strict') == '1', (land(pg), title(pg), ls(pg, 'amz.owner.pc.strict')))
    c.close()

    # ลิงก์หลัก = ของทุกคน: ไม่มีปุ่มปลดล็อกของ Owner แม้เครื่องมีรหัส (เจ้าของร้าน 18 ธ.ค. 2569) · owner.html?unlock=1 ยังใช้ได้
    c, pg = ctx(b, "localStorage.setItem('amz.owner.pc.v1', JSON.stringify({v:1,salt:'AAAA',iv:'AAAA',data:'AAAA',name:'Owner'})); localStorage.setItem('amz.owner.pc.last', String(Date.now()));")
    pg.goto(BASE + 'index.html'); pg.wait_for_timeout(2500)
    ok('หน้า Sign in ลิงก์หลัก: ไม่มีปุ่ม "Owner: ปลดล็อกด้วยรหัส 6 หลัก" (เครื่องมีรหัส) · ฟอร์มเดิมอยู่', pg.locator('[data-os-unlock]').count() == 0 and pg.locator('#lg-code').count() == 1)
    pg.goto(BASE + 'owner.html?unlock=1'); pg.wait_for_timeout(2500)
    ok('owner.html?unlock=1 → หน้าเมนู + หน้าใส่รหัส', land(pg) and 'ปลดล็อก' in title(pg))
    pg.get_by_text('ลืมรหัส', exact=True).click(); pg.wait_for_timeout(500)
    ok('ลืมรหัส → ลบรหัสในเครื่อง ปิดหน้ารหัส', not lock(pg) and ls(pg, 'amz.owner.pc.v1') is None)
    c.close()
    c, pg = ctx(b); pg.goto(BASE + 'index.html'); pg.wait_for_timeout(2500)
    ok('เครื่องที่ไม่มีรหัส Owner: หน้า Sign in ไม่มีปุ่มปลดล็อก', pg.locator('[data-os-unlock]').count() == 0)
    c.close()

    # Sign out ฝั่งจัดการร้าน (index) → เมนู + หน้ารหัส
    c, pg = ctx(b); pg.goto(BASE + 'owner.html'); pg.wait_for_timeout(1500)
    full_login(pg); code(pg, '135790'); pg.wait_for_timeout(200); code(pg, '135790'); pg.wait_for_timeout(2500)
    pg.goto(BASE + 'index.html?from=owner'); pg.wait_for_timeout(3500)
    ok('จากเมนูไปจัดการร้าน → เข้าเลย', pg.locator('#userbox [data-a=logout]').count() == 1)
    seen = []
    pg.on('domcontentloaded', lambda: seen.append(pg.evaluate("!!document.getElementById('owner-lock') && !!document.querySelector('#root .oc-land')") if pg.url.split('?')[0].endswith('owner.html') else None))
    pg.click('#userbox [data-a=logout]')
    pg.wait_for_timeout(150)
    ok('กด Sign out → ปิดจอทันที ไม่เห็นหน้า Sign in แวบ', pg.evaluate("!!document.getElementById('owner-lock')") or pg.url.split('?')[0].endswith('owner.html'))
    pg.wait_for_load_state('domcontentloaded'); 
    ok('โหลดหน้าเมนูเสร็จ (DOMContentLoaded) หน้ารหัสคลุมอยู่แล้ว ไม่เห็นเมนูแวบ', pg.evaluate("!!document.getElementById('owner-lock')"), seen)
    pg.wait_for_timeout(3300)
    ok('Sign out ฝั่งจัดการร้าน → เมนู 2 ปุ่ม + หน้าใส่รหัส 6 หลัก', pg.url.split('?')[0].endswith('owner.html') and land(pg) and 'ปลดล็อก' in title(pg), (pg.url, title(pg)))
    code(pg, '135790'); pg.wait_for_timeout(2500)
    ok('…รหัสถูก → เมนู (เข้าระบบแล้ว) · กดจัดการร้าน เข้าเลย', land(pg) and not lock(pg))
    pg.click('.oc-land a[href^="index.html"]'); pg.wait_for_timeout(3500)
    ok('…จัดการร้านไม่ถามรหัส', pg.locator('#userbox [data-a=logout]').count() == 1 and pg.locator('#lg-code').count() == 0)
    c.close()

    # มือถือ: ไม่ใช้ล็อกของ PC
    c, pg = ctx(b, '', p.devices['iPhone 13']); pg.goto(BASE + 'owner.html'); pg.wait_for_timeout(2000)
    full_login(pg); pg.wait_for_timeout(1000)
    ok('มือถือ (เบราว์เซอร์): ไม่ชวนตั้งรหัสแบบ PC · ไม่สร้างกุญแจ PC', 'PC เครื่องนี้' not in (title(pg)) and ls(pg, 'amz.owner.pc.v1') is None)
    c.close(); b.close()
ok('ไม่มี error ในหน้า', not ERR, ERR[:3])
print(f'ผ่าน {sum(R)} / {len(R)}'); raise SystemExit(0 if all(R) else 1)
