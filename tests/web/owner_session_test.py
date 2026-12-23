# ทางเข้า–ออกของ Owner จุดเดียว (js/owner-session.js · 18 ธ.ค. 2569 · เจ้าของร้าน)
# ตรวจทุกแถวของตารางเส้นทางในหัวไฟล์ owner-session.js + ไฟล์เก่า (owner-home / owner-moved) ต้องไม่กลับมา
# รัน: python3 tests/hr/mock.py (8798) + python3 -m http.server 8767 ที่ root repo
import os, re
from playwright.sync_api import sync_playwright
R = []; ERR = []
def ok(n, c, x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ') + n, '' if c else x)
SUPA = 'https://ytxbnqosenolojifeikf.supabase.co/functions/v1/'
BASE = 'http://localhost:8767/'

# ---------- ไฟล์เก่าต้องไม่กลับมา ----------
html = {f: open(f, encoding='utf-8').read() for f in ['index.html', 'owner.html']}
ok('ไฟล์เก่า owner-home.js / owner-moved.js ถูกลบ และไม่มีหน้าไหนโหลด', not os.path.exists('js/owner-home.js') and not os.path.exists('js/owner-moved.js')
   and not any(re.search(r'owner-(home|moved)\.js', h) for h in html.values()))
ok('owner-session.js โหลดทั้ง index.html และ owner.html (ครั้งเดียวต่อหน้า)', all(h.count('<script src="js/owner-session.js') == 1 for h in html.values()))
src = open('js/owner-session.js', encoding='utf-8').read()
ok('ทางออกของ Owner อยู่ที่ไฟล์เดียว (wrap logout + ปุ่มออกของระบบ IT)', 'logout = function' in src and "'#oc-out, #oc-out2'" in src)

def ctx(b, tok, init=''):
    c = b.new_context(viewport={'width': 1366, 'height': 900}, service_workers='block')
    c.add_init_script('window.__OS_TEST = true;' + init)
    c.route(SUPA + 'backoffice**', lambda r: r.fulfill(response=r.fetch(url=r.request.url.replace(SUPA + 'backoffice', 'http://127.0.0.1:8798/functions/v1/backoffice'))))
    c.route('**/fonts.g*/**', lambda r: r.abort()); c.route('**/cdnjs.cloudflare.com/**', lambda r: r.abort()); c.route('**/cdn.jsdelivr.net/**', lambda r: r.abort())
    c.route(SUPA + '**', lambda r: r.fulfill(status=200, content_type='application/json', body='{"ok":true,"data":{}}') if 'backoffice' not in r.request.url else r.fallback())
    pg = c.new_page(); pg.on('pageerror', lambda e: ERR.append(str(e)[:200]))
    pg.goto(BASE + 'css/app.css')
    if tok: pg.evaluate(f"sessionStorage.setItem('amz.tok','{tok}')")
    return c, pg
def go(pg, path, wait=3500): pg.goto(BASE + path); pg.wait_for_timeout(wait)
ssv = lambda pg, k: pg.evaluate(f"sessionStorage.getItem('{k}')")
path = lambda pg: pg.url.split('#')[0].split('?')[0].rsplit('/', 1)[-1]
land = lambda pg: pg.locator('.oc-land [data-land=it]').count() == 1 and pg.locator('.oc-land[data-moved]').count() == 0
loginform = lambda pg: pg.locator('#lg-code').count() > 0

with sync_playwright() as p:
    b = p.chromium.launch()
    c, pg = ctx(b, 'tok_owner'); go(pg, 'index.html', 5000)
    ok('Owner เข้าที่ลิงก์หลัก → เมนู 2 ปุ่ม (หน้าเดียวกับแอป Owner) · ยังอยู่ในระบบ', path(pg) == 'owner.html' and land(pg) and ssv(pg, 'amz.tok') == 'tok_owner', pg.url)
    ok('เครื่องจำว่าเป็นเครื่อง Owner + เลือกแล้วในแท็บนี้', pg.evaluate("localStorage.getItem('amz.ownerSeen')") == '1' and ssv(pg, 'amz.ownerHome') == '1')
    pg.click('.oc-land a[href^="index.html"]'); pg.wait_for_timeout(3500)
    ok('เมนู › จัดการร้าน → หลังร้าน (ไม่ใส่รหัสซ้ำ · ไม่เด้งกลับเมนู)', path(pg) == 'index.html' and not loginform(pg) and 'Owner Portal' in pg.title(), (pg.url, pg.title()))
    ok('เมนูซ้ายมีปุ่ม "เมนูหลัก"', pg.locator('.side [data-os-menu]').count() == 1)
    pg.click('.side [data-os-menu]'); pg.wait_for_timeout(3500)
    ok('ปุ่มเมนูหลัก → เมนู 2 ปุ่ม (ยังอยู่ในระบบ)', path(pg) == 'owner.html' and land(pg) and ssv(pg, 'amz.tok') == 'tok_owner', pg.url)
    pg.click('.oc-land [data-land=it]'); pg.wait_for_timeout(2500)
    ok('เมนู › ระบบ IT → เข้าเลย (ไม่ใส่รหัสซ้ำ)', pg.locator('.oc').count() == 1 and pg.locator('#oc-out').count() == 1)
    ok('ระบบ IT มีปุ่ม "เมนูหลัก" ในเมนูซ้าย', pg.locator('[data-os-menu]').count() == 1)
    pg.click('[data-os-menu]'); pg.wait_for_timeout(800)
    ok('ปุ่มเมนูหลักในระบบ IT → เมนู 2 ปุ่ม', land(pg))
    pg.click('.oc-land [data-land=it]'); pg.wait_for_timeout(2500)
    pg.evaluate("sessionStorage.setItem('amz.boot','x'); sessionStorage.setItem('amz.fin.access','x')")
    pg.click('#oc-out'); pg.wait_for_timeout(1000)
    ok('ออกจากระบบ IT → เมนู 2 ปุ่ม + ล้างข้อมูลในแท็บ', land(pg) and not ssv(pg, 'amz.tok') and not ssv(pg, 'amz.boot') and not ssv(pg, 'amz.fin.access') and not ssv(pg, 'amz.ownerHome'))
    c.close()

    c, pg = ctx(b, 'tok_owner'); go(pg, 'index.html?from=owner')
    ok('มาจากเมนู (?from=owner) → อยู่หลังร้าน ไม่พาไปเมนูซ้ำ', path(pg) == 'index.html' and not loginform(pg))
    pg.click('#userbox [data-a=logout]'); pg.wait_for_timeout(3500)
    ok('Owner Sign out จากจัดการร้าน → เมนู 2 ปุ่ม (ไม่ใช่หน้า Sign in)', path(pg) == 'owner.html' and land(pg), pg.url)
    ok('ออกแล้วล้างหมด: session · ข้อมูลที่โหลดไว้ · ?from=owner', not ssv(pg, 'amz.tok') and not ssv(pg, 'amz.boot') and not ssv(pg, 'amz.fromOwner') and 'from=' not in pg.url)
    c.close()

    c, pg = ctx(b, 'tok_staff'); go(pg, 'index.html')
    ok('Staff ไม่ถูกพาไปเมนู Owner · ไม่มีปุ่มเมนูหลัก', path(pg) == 'index.html' and pg.locator('[data-os-menu]').count() == 0)
    pg.evaluate("logout()"); pg.wait_for_timeout(1500)
    ok('Staff Sign out → หน้า Sign in เดิม · ชื่อแท็บกลับเป็นชื่อกลาง', path(pg) == 'index.html' and loginform(pg) and pg.title() == 'Store Operations & Workforce', pg.title())
    c.close()

    c, pg = ctx(b, 'tok_fin'); go(pg, 'index.html')
    ok('Controller ไม่ถูกพาไปเมนู Owner', path(pg) == 'index.html' and pg.locator('[data-os-menu]').count() == 0, pg.url)
    c.close()

    c, pg = ctx(b, 'tok_owner', 'window.__OS_IDLE_MS = 4000; window.__OS_WARN_MS = 2500;'); go(pg, 'index.html?from=owner', 500)
    try: pg.wait_for_selector('#os-idle', timeout=4000)
    except Exception: pass
    ok('ไม่ได้ใช้งาน → ขึ้นเตือน "ยังใช้งานอยู่ไหม" + นับถอยหลัง', pg.locator('#os-idle').count() == 1 and pg.inner_text('#os-n') != '')
    pg.click('#os-idle [data-os=stay]'); pg.wait_for_timeout(300)
    ok('กด "ใช้งานต่อ" → ยังอยู่ในระบบ', pg.locator('#os-idle').count() == 0 and ssv(pg, 'amz.tok') == 'tok_owner')
    pg.wait_for_timeout(7500)
    ok('ปล่อยไว้จนหมดเวลา → ออกจากระบบ → เมนู 2 ปุ่ม', path(pg) == 'owner.html' and land(pg) and not ssv(pg, 'amz.tok'), pg.url)
    c.close()

    c, pg = ctx(b, 'tok_staff', 'window.__OS_IDLE_MS = 1500; window.__OS_WARN_MS = 800;'); go(pg, 'index.html', 4000)
    ok('Staff ไม่ถูกจับเวลาออก (เฉพาะ Owner)', pg.locator('#os-idle').count() == 0 and ssv(pg, 'amz.tok') == 'tok_staff')
    c.close()

    c, pg = ctx(b, ''); go(pg, 'owner.html', 1500)
    ok('owner.html บนเครื่องที่ Owner ไม่เคยเข้า → "ย้ายไปลิงก์ใหม่"', 'ย้ายไปลิงก์ใหม่' in pg.inner_text('body'))
    pg.wait_for_timeout(5600)
    ok('…แล้วพาไปลิงก์หลักใน 5 วินาที', path(pg) == 'index.html', pg.url)
    c.close()
    # หน้า Sign in ลิงก์หลักไม่มีปุ่มเฉพาะ Owner (18 ธ.ค. 2569 · เจ้าของร้าน) · ส่วนอื่นเหมือนเดิม
    c, pg = ctx(b, None, "sessionStorage.setItem('amz.fromOwner','1'); localStorage.setItem('amz.ownerSeen','1'); localStorage.setItem('amz.owner.pc.v1', JSON.stringify({v:1,salt:'AAAA',iv:'AAAA',data:'AAAA',name:'Owner'})); localStorage.setItem('amz.owner.pc.last', String(Date.now()));"); go(pg, 'index.html', 2500)
    ok('หน้า Sign in ลิงก์หลัก: ไม่มีปุ่ม "เข้าสู่ระบบ IT" / "ปลดล็อก" ของ Owner (แม้มาจากแอป Owner + เครื่องมีรหัส)', loginform(pg) and pg.locator('.login-card [data-ob], .ob-login, [data-os-unlock]').count() == 0)
    c.close()
    # Owner กด Sign in → เมนู 2 ปุ่มทันที ไม่เห็นหลังร้านแวบ (18 ธ.ค. 2569 · เจ้าของร้าน · เดิมเห็นหลังร้าน ~3 วิ แล้วเด้ง)
    import json as J, urllib.parse as UP
    SAW = "if (/index\\.html$/.test(location.pathname)) new MutationObserver(() => { if (document.querySelector('#root .side, #view')) localStorage.setItem('t.sawBO', '1'); }).observe(document, { childList: true, subtree: true });"
    def signin(who, steps, init='', page='index.html'):   # steps: action → ข้อมูลที่เซิร์ฟเวอร์ตอบ (JSONP)
        c, pg = ctx(b, None, SAW + init)
        def fake(r):
            q = dict(UP.parse_qsl(r.request.url.split('?', 1)[1]))
            if q.get('action') in steps: return r.fulfill(status=200, content_type='application/javascript', body=q['callback'] + '(' + J.dumps({'ok': True, 'data': steps[q['action']]}) + ')')
            return r.fallback()
        c.route(SUPA + 'backoffice**', fake)
        go(pg, page, 2000)
        pg.fill('#lg-code', who); pg.fill('#lg-pin', '135790'); pg.click('[data-a="login"]')
        return c, pg
    sawBO = lambda pg: pg.evaluate("localStorage.getItem('t.sawBO')")
    OWN = {'token': 'tok_owner', 'role': 'owner', 'uid': '', 'code': 'owner', 'name': 'Owner'}
    c, pg = signin('owner', {'login': OWN}); pg.wait_for_timeout(4000)
    ok('Owner Sign in (PIN อย่างเดียว) → เมนู 2 ปุ่มทันที · ไม่แสดงหลังร้านก่อน', path(pg) == 'owner.html' and land(pg) and sawBO(pg) is None, (pg.url, sawBO(pg)))
    ok('…ยังอยู่ในระบบ (session เดิม) + จำชื่อผู้ใช้ไว้เหมือนเดิม', ssv(pg, 'amz.tok') == 'tok_owner' and pg.evaluate("localStorage.getItem('amz.lastCode')") == '"owner"')   # LS เก็บแบบ JSON เหมือน doLogin
    c.close()
    c, pg = signin('owner', {'login': {'auth': 'totp', 'pt': 'p1', 'name': 'Owner'}, 'auth2': OWN}); pg.wait_for_timeout(1500)
    pg.fill('#au-otp', '246813'); pg.wait_for_timeout(4000)
    ok('Owner Sign in + Authenticator → เมนู 2 ปุ่มทันที · ไม่แสดงหลังร้านก่อน', path(pg) == 'owner.html' and land(pg) and sawBO(pg) is None and ssv(pg, 'amz.tok') == 'tok_owner', pg.url)
    c.close()
    # 23 ธ.ค. 2569 (เจ้าของร้าน "หลัง log in ยังมีแว็บๆ เข้าไปเว็บหลังบ้าน ก่อนวิ่งมาที่ 2 เมนู"): owner.html#menu — เซิร์ฟเวอร์ตอบ "me" ก่อน owner-session.js โหลด
    # → ocGo ตัวเดิมวาดหน้าระบบ IT ก่อนสลับเป็นเมนู · owner-menu-early.js ต้องซ่อนไว้จนเมนูขึ้น (หน้าระบบ IT ต้องไม่ปรากฏให้เห็นเลย)
    SAWIT = "new MutationObserver(() => { const e = document.querySelector('#root>.oc'); if (e && getComputedStyle(e).visibility !== 'hidden') localStorage.setItem('t.sawIT', location.hash || '-'); }).observe(document, { childList: true, subtree: true, attributes: true });"
    c, pg = signin('owner', {'login': OWN}, SAWIT); pg.wait_for_timeout(4500)
    ok('Owner Sign in → owner.html#menu: หน้าระบบ IT ไม่แวบให้เห็นก่อนเมนู 2 ปุ่ม', path(pg) == 'owner.html' and land(pg) and pg.evaluate("localStorage.getItem('t.sawIT')") is None and pg.evaluate("document.documentElement.classList.contains('om-boot')") is False, pg.evaluate("localStorage.getItem('t.sawIT')"))
    c.close()
    c, pg = ctx(b, 'tok_owner', 'window.__OS_TEST = true;'); go(pg, 'owner.html#it', 3000)
    ok('เปิด owner.html#it ตรง (ไม่ใช่ #menu) → หน้าระบบ IT แสดงตามปกติ ไม่ถูกซ่อน', pg.locator('#root>.oc').count() == 1 and pg.evaluate("getComputedStyle(document.querySelector('#root>.oc')).visibility") == 'visible')
    c.close()
    c, pg = signin('staff_ton', {'login': {'token': 'tok_staff', 'role': 'staff', 'uid': 'u2', 'code': 'staff_ton', 'name': 'Ton'}}); pg.wait_for_timeout(4000)
    ok('Staff Sign in → หลังร้านเหมือนเดิม (ไม่ถูกพาไปเมนู Owner)', path(pg) == 'index.html' and not loginform(pg) and sawBO(pg) == '1', pg.url)
    c.close()
    # ลิงก์หลัก = ของทุกคน: แท็บที่ Owner เคยใช้ (ธง amz.fromOwner ค้าง) พนักงานต้องเข้าได้ (18 ธ.ค. 2569 · เจ้าของร้าน)
    BLOCK = 'แอป Owner ใช้ได้เฉพาะบัญชี'
    STF = {'login': {'token': 'tok_staff', 'role': 'staff', 'uid': 'u2', 'code': 'staff_ton', 'name': 'Ton'}}
    c, pg = signin('staff_ton', STF, "sessionStorage.setItem('amz.fromOwner','1'); localStorage.setItem('amz.ownerSeen','1');"); pg.wait_for_timeout(4000)
    ok('แท็บที่ Owner เคยใช้ (ธงค้าง) → พนักงาน Sign in ที่ลิงก์หลักได้ ไม่ขึ้น "แอป Owner ใช้ได้เฉพาะ…"', path(pg) == 'index.html' and not loginform(pg) and BLOCK not in pg.inner_text('body') and ssv(pg, 'amz.tok') == 'tok_staff', pg.url)
    c.close()
    c, pg = signin('staff_ton', STF, '', 'index.html?from=owner'); pg.wait_for_timeout(4000)
    ok('แอป Owner จริง (?from=owner) → พนักงานยังถูกกันเหมือนเดิม', loginform(pg) and BLOCK in pg.inner_text('body') and not ssv(pg, 'amz.tok'))
    c.close()
    b.close()
ok('ไม่มี error ในหน้า', not ERR, ERR[:3])
print(f'ผ่าน {sum(R)} / {len(R)}'); raise SystemExit(0 if all(R) else 1)
