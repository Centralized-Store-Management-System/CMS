# ตัวการ์ตูนบนการ์ดหน้าเข้าสู่ระบบ + Owner App › Theme › Mascot (19 ธ.ค. 2569 · เจ้าของร้าน
#   "Gif เคลื่อนไหวนี้ … เพิ่มไปหน้า index … จัดวางบนที่กรอก user มุมขวา … โดยไม่บังอย่างอื่น")
#  1. ยืนบนช่อง Username ชิดขวา (เท้าแตะขอบบนช่อง) · ไม่ทับชื่อระบบ หัวข้อ ข้อความใต้หัวข้อ ช่องกรอก ปุ่ม — ทุกขนาดจอ
#  2. ท่าดีใจเมื่อแตะ · ส่ายตัวเมื่อเข้าไม่ผ่าน · ลดการเคลื่อนไหว = ภาพนิ่ง · Owner ปิด = ไม่แสดง · ไม่ขึ้นบนหน้าตั้ง PIN
#  3. หน้าตั้งค่าเฉพาะ Owner · บันทึก theme-api key login_mascot
# รัน: python3 tests/hr/mock.py (8798) + python3 -m http.server 8767 ที่ root repo
import json, re
from playwright.sync_api import sync_playwright
R = []; ERR = []
def ok(n, c, x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ') + n, '' if c else x)
SUPA = 'https://ytxbnqosenolojifeikf.supabase.co/functions/v1/'
BASE = 'http://localhost:8767/'
idx, own, oh = (open(f, encoding='utf-8').read() for f in ('index.html', 'js/owner.js', 'owner.html'))
ok('index.html โหลด login-mascot.js ต่อจาก login-hero.js', re.search(r'js/login-hero\.js\?v=[\d.]+"></script>\s*<script src="js/login-mascot\.js\?v=', idx))
ok('เมนู Theme › Mascot เฉพาะ Owner + owner.html โหลดหน้า', "['mascot', 'Mascot'" in own and re.search(r"OC_OWNER_ONLY = \[[^\]]*'mascot'", own) and 'js/owner-mascot.js?v=' in oh)
STATE = {'config': {'on': True, 'size': 'm', 'react': True}, 'posts': []}
def api(route):
    rq = route.request
    if rq.method == 'POST':
        body = json.loads(rq.post_data or '{}'); STATE['posts'].append(body); STATE['config'] = body['config']
        return route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'config': STATE['config'], 'updated_by': 'Owner', 'updated_at': '2026-12-19T13:00:00Z', 'version': 2, 'notice': 'บันทึกแล้ว'}))
    cfg = STATE['config'] if 'key=login_mascot' in rq.url else {'mode': 'fixed', 'design': 'cup'}
    route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'config': cfg, 'version': 1, 'updated_by': None, 'updated_at': None, 'audit': []}))
def ctx(b, dev=None, tok=None, motion='no-preference'):
    kw = dict(p.devices[dev]) if dev else {'viewport': {'width': 1366, 'height': 820}}
    c = b.new_context(**kw, service_workers='block', reduced_motion=motion)
    c.route('**/fonts.g*/**', lambda r: r.abort()); c.route('**/cdnjs.cloudflare.com/**', lambda r: r.abort()); c.route('**/cdn.jsdelivr.net/**', lambda r: r.abort())
    c.route(SUPA + '**', lambda r: api(r) if 'theme-api' in r.request.url else (r.fulfill(response=r.fetch(url=r.request.url.replace(SUPA + 'backoffice', 'http://127.0.0.1:8798/functions/v1/backoffice'))) if 'backoffice' in r.request.url else r.fulfill(status=200, content_type='application/json', body='{"ok":true,"data":{}}')))
    pg = c.new_page(); pg.on('pageerror', lambda e: ERR.append(str(e)[:200]))
    pg.goto(BASE + 'css/app.css')
    if tok: pg.evaluate(f"sessionStorage.setItem('amz.tok','{tok}')")
    return c, pg
BOX = """() => { const c = document.querySelector('.login-card'), m = document.querySelector('.lm'); if (!m || m.hidden) return null;
  const R = e => { const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom }; };
  const txt = e => { const g = document.createRange(); g.selectNodeContents(e); return [...g.getClientRects()].map(x => ({ l: x.left, t: x.top, r: x.right, b: x.bottom })); };
  const hit = (a, b) => a.l < b.r - 1 && b.l < a.r - 1 && a.t < b.b - 1 && b.t < a.b - 1;
  const mi = R(m.querySelector('img')), inp = R(document.querySelector('#lg-code'));
  const parts = [...txt(c.querySelector('.brand b')), ...txt(c.querySelector('h2')), ...txt(c.querySelector('.lh-sub')), ...txt(c.querySelector('label[for=lg-code]'))];
  const inside = { l: mi.l, t: mi.t, r: mi.r, b: mi.b - 6 };   // เท้าแตะช่อง 5px ได้
  return { h: Math.round(mi.b - mi.t), feet: Math.round(mi.b - inp.t), right: Math.round(inp.r - mi.r), overlapText: parts.some(x => hit(inside, x)),
    overlapInput: hit(inside, inp), overlapPin: hit(mi, R(document.querySelector('#lg-pin'))), inCard: mi.r <= R(c).r && mi.t >= R(c).t };
}"""
with sync_playwright() as p:
    b = p.chromium.launch()
    for name, dev in [('คอม', None), ('iPhone 13', 'iPhone 13'), ('iPhone SE', 'iPhone SE'), ('iPad', 'iPad (gen 7)'), ('Android เล็ก', 'Galaxy S8')]:
        c, pg = ctx(b, dev); pg.goto(BASE + 'index.html'); pg.wait_for_timeout(2500)
        bx = pg.evaluate(BOX)
        ok(f'{name}: ยืนบนช่อง Username ชิดขวา · ไม่ทับข้อความ/ช่องกรอก/PIN', bx and 0 <= bx['feet'] <= 6 and 0 <= bx['right'] <= 12 and not bx['overlapText'] and not bx['overlapInput'] and not bx['overlapPin'] and bx['inCard'] and bx['h'] >= 64, bx)
        if name == 'คอม':
            ok('ภาพปกติเคลื่อนไหว (idle) · ไม่รับโฟกัส/อ่านหน้าจอ', pg.locator('.lm img').get_attribute('src').endswith('idle.webp') and pg.locator('.lm').get_attribute('aria-hidden') == 'true')
            pg.click('.lm img'); pg.wait_for_timeout(200)
            ok('แตะตัว = ท่าดีใจ แล้วกลับท่าปกติ', pg.locator('.lm img').get_attribute('src').endswith('cheer.webp'))
            pg.wait_for_timeout(2200)
            ok('… 2 วิ กลับท่าปกติ', pg.locator('.lm img').get_attribute('src').endswith('idle.webp'))
            pg.fill('#lg-code', 'nobody'); pg.fill('#lg-pin', '000000'); pg.click('[data-a=login]'); pg.wait_for_timeout(1800)
            ok('เข้าไม่ผ่าน = ส่ายตัว', 'lm-shake' in (pg.locator('.lm').get_attribute('class') or ''), (pg.locator('#lg-err').inner_text(), pg.locator('.lm').get_attribute('class')))
            ok('ช่อง Username / PIN ยังกดได้ (ตัวการ์ตูนไม่บัง)', pg.evaluate("() => { const i = document.querySelector('#lg-code').getBoundingClientRect(); return document.elementFromPoint(i.right - 12, i.top + i.height / 2) === document.querySelector('#lg-code'); }"))
        c.close()
    c, pg = ctx(b, motion='reduce'); pg.goto(BASE + 'index.html'); pg.wait_for_timeout(2000)
    ok('ผู้ใช้ตั้งลดการเคลื่อนไหว = ภาพนิ่ง', pg.locator('.lm img').get_attribute('src').endswith('still.webp')); c.close()
    c, pg = ctx(b); pg.goto(BASE + 'index.html?shr=cup'); pg.wait_for_timeout(2000)
    ok('หน้าตั้ง PIN ครั้งแรก ไม่มีตัวการ์ตูน', pg.locator('.lm').count() == 0); c.close()
    STATE['config'] = {'on': False, 'size': 'm', 'react': True}
    c, pg = ctx(b); pg.goto(BASE + 'index.html'); pg.wait_for_timeout(2500)
    ok('Owner ปิดใน Theme = ไม่แสดง (โหลดค่าจากเซิร์ฟเวอร์แล้วเอาออก)', pg.locator('.lm').count() == 0 and json.loads(pg.evaluate("localStorage.getItem('amz.login.mascot.v1')") or '{}').get('on') is False)
    pg.reload(); pg.wait_for_timeout(600)
    ok('เปิดครั้งต่อไปไม่แวบขึ้น (จำค่าในเครื่อง)', pg.locator('.lm').count() == 0); c.close()
    STATE['config'] = {'on': True, 'size': 'm', 'react': True}
    c, pg = ctx(b, tok='tok_owner'); pg.goto(BASE + 'owner.html#mascot'); pg.wait_for_timeout(4000)
    if pg.locator('.oc-land [data-land=it]').count(): pg.click('.oc-land [data-land=it]'); pg.wait_for_timeout(1500); pg.evaluate("ocGo('mascot')"); pg.wait_for_timeout(1500)
    ok('Owner: เมนู Theme › Mascot + ตัวอย่างการ์ด + ท่าปกติ/ท่าดีใจ', pg.locator('[data-oc=mascot]').count() == 1 and pg.locator('.oma-card .oma-m').count() == 1 and pg.locator('.oma-poses img').count() == 2, pg.locator('#oc-main').inner_text()[:200])
    ok('ปุ่มบันทึกปิดจนกว่าจะแก้', pg.locator('[data-oma-save]').is_disabled())
    pg.click('.oma-sz label:has(input[value=l])'); pg.wait_for_timeout(150); pg.click('.oma-sw:has(input[data-oma=react])'); pg.wait_for_timeout(150)
    pg.click('[data-oma-save]'); pg.wait_for_timeout(600)
    ok('เลือกใหญ่ + ปิดทักทาย → บันทึก key login_mascot', STATE['posts'] and STATE['posts'][-1] == {'key': 'login_mascot', 'config': {'on': True, 'size': 'l', 'react': False}}, STATE['posts'][-1:])
    c.close()
    c, pg = ctx(b, tok='tok_hr'); pg.goto(BASE + 'owner.html#mascot'); pg.wait_for_timeout(3500)
    ok('ไม่ใช่ Owner = ไม่เห็นเมนู Mascot', pg.locator('[data-oc=mascot]').count() == 0); c.close()
    b.close()
ok('ไม่มี error ในหน้า', not ERR, ERR[:3])
print(f'ผ่าน {sum(R)} / {len(R)}')
raise SystemExit(0 if all(R) else 1)
