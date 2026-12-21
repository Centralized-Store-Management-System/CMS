# Theme หน้าปลดล็อกแอป (มือถือ / iPad) + Owner App › Theme › Unlock Screen (20 ธ.ค. 2569 · เจ้าของร้าน
#   "ทำ theme ปลดล็อค pin app สำหรับ mobile ipad iphone android · วอลเปเปอร์ แบ่ง app owner, staff, controller · รูปแบบ pin · นำรูปมาใส่ได้เองตามอุปกรณ์")
#  1. หน้ารหัส #applock ได้วอลเปเปอร์ + ปุ่มรหัสตามแอป (Staff / Finance / HR จากชื่อผู้ใช้ที่ผูกเครื่อง) · ตัวหนังสือสีเข้มบนพื้นสว่าง
#  2. รูปของร้าน: ใช้รูปของอุปกรณ์นั้น · ไม่มี = รูปที่ใกล้ที่สุด · คอม = หน้ารหัสเดิม · ไม่แตะการปลดล็อก
#  3. หน้าตั้งค่าเฉพาะ Owner: เลือกแอป/วอลเปเปอร์/ปุ่ม · อัปโหลดรูป (ครอปเป็น JPG) · บันทึก key unlock_screen
# รัน: python3 tests/hr/mock.py (8798) + python3 -m http.server 8767 ที่ root repo
import os, json, re, base64
from playwright.sync_api import sync_playwright
R = []; ERR = []
def ok(n, c, x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ') + n, '' if c else x)
SUPA = 'https://ytxbnqosenolojifeikf.supabase.co/functions/v1/'
BASE = 'http://localhost:8767/'
AB = 'https://ytxbnqosenolojifeikf.supabase.co/storage/v1/object/public/theme-assets/unlock/'
for f in ('index.html', 'clock.html', 'owner.html'):
    s = open(f, encoding='utf-8').read()
    ok(f'{f}: โหลด unlock-theme.js', 'js/unlock-theme.js?v=' in s)
own = open('js/owner.js', encoding='utf-8').read()
ok('เมนู Theme › Unlock Screen เฉพาะ Owner', "['unlock', 'Unlock Screen'" in own and re.search(r"OC_OWNER_ONLY = \[[^\]]*'unlock'", own) and 'js/owner-unlock.js?v=' in open('owner.html', encoding='utf-8').read())
STATE = {'config': {}, 'posts': [], 'uploads': []}
def api(route):
    rq = route.request; u = rq.url
    J = lambda o, s=200: route.fulfill(status=s, content_type='application/json', body=json.dumps(o))
    if 'theme-api' in u:
        if rq.method == 'POST':
            body = json.loads(rq.post_data or '{}')
            if body.get('action') == 'upload':
                STATE['uploads'].append({k: body[k] for k in ('key', 'id', 'pose')} | {'jpeg': body['data'].startswith('data:image/jpeg')})
                return J({'ok': True, 'url': AB + f"{body['id']}-{body['pose']}-0123456789ab.jpg"})
            STATE['posts'].append(body)
            return J({'ok': True, 'config': body['config'], 'updated_by': 'Owner', 'updated_at': '2026-12-20T16:00:00Z', 'version': 2, 'notice': 'บันทึกแล้ว'})
        cfg = STATE['config'] if 'unlock_screen' in u else ({'on': False} if 'login_mascot' in u else {})
        return J({'ok': True, 'config': cfg, 'version': 1, 'updated_by': None, 'updated_at': None, 'audit': []})
    if 'backoffice' in u: return route.fulfill(response=route.fetch(url=u.replace(SUPA + 'backoffice', 'http://127.0.0.1:8798/functions/v1/backoffice')))
    return J({'ok': True, 'data': {}})
def ctx(b, dev='iPhone 13', tok=None, ls=None):
    kw = dict(p.devices[dev]) if dev else {'viewport': {'width': 1366, 'height': 820}}
    c = b.new_context(**kw, service_workers='block')
    c.route('**/fonts.g*/**', lambda r: r.abort()); c.route('**/cdn*/**', lambda r: r.abort()); c.route('**/storage/v1/object/**', lambda r: r.fulfill(status=200, content_type='image/png', body=base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==')))
    c.route(SUPA + '**', api)
    pg = c.new_page(); pg.on('pageerror', lambda e: ERR.append(str(e)[:200]))
    pg.goto(BASE + 'css/app.css'); pg.evaluate('localStorage.clear(); sessionStorage.clear()')
    for k, v in (ls or {}).items(): pg.evaluate(f'localStorage.setItem({json.dumps(k)}, {json.dumps(v if isinstance(v, str) else json.dumps(v))})')
    if tok: pg.evaluate(f"sessionStorage.setItem('amz.tok','{tok}')")
    return c, pg
DEV = lambda u: {'id': 'D1', 'secret': 's', 'name': 'สมชาย', 'username': u, 'salt': 'a', 'ph': 'b', 'at': 1}
LOCK = """() => { const l = document.getElementById('applock'); if (!l) return null; const b = l.querySelector('.al-pad button:not(.al-t)');
  return { cls: l.className, bg: l.style.background, deco: l.querySelectorAll(':scope > .ut-deco').length, color: getComputedStyle(l).color,
    bbg: getComputedStyle(b).backgroundColor, bbd: getComputedStyle(b).borderTopWidth, logo: getComputedStyle(l.querySelector('.al-logo')).display, hi: l.querySelector('.al-hi').textContent }; }"""
CFG = {'apps': {'staff': {'mode': 'fixed', 'picks': ['gold'], 'pad': 'ring'}, 'fin': {'mode': 'fixed', 'picks': ['mist'], 'pad': 'tile', 'avatar': False},
                'hr': {'mode': 'fixed', 'picks': ['u:uabcd12'], 'pad': 'sheet'}},
       'uploads': [{'id': 'uabcd12', 'name': 'หน้าร้าน', 'files': {'iphone': AB + 'uabcd12-iphone-0123456789ab.jpg'}}]}
with sync_playwright() as p:
    b = p.chromium.launch()
    # 1) Staff: ดำทอง + วงกลมเส้น (เซิร์ฟเวอร์ตอบค่าเดียวกับที่จำในเครื่อง)
    STATE['config'] = CFG
    c, pg = ctx(b, ls={'amz.dev': DEV('staff_somchai'), 'amz.unlock.v1': CFG}); pg.goto(BASE + 'clock.html?app=1'); pg.wait_for_timeout(1500)
    g = pg.evaluate(LOCK)
    ok('Staff: หน้ารหัสใช้วอลเปเปอร์ดำทอง + ปุ่มวงกลมเส้น', g and 'ut-pad-ring' in g['cls'] and 'ut-gold' in g['cls'] and '17, 17, 17' in g['bg'] + 'x' or (g and '#111' in g['bg']), g)
    ok('ปุ่มแบบวงกลมเส้น = พื้นใส มีเส้นขอบ', g and g['bbg'] in ('rgba(0, 0, 0, 0)', 'transparent') and g['bbd'] not in ('0px', ''), g)
    ok('คำทักทายตามช่วงเวลา (ไม่ใช่ "สวัสดี" เฉยๆ) + ชื่อเดิม', g and g['hi'].endswith('สมชาย') and not g['hi'].startswith('สวัสดี สมชาย'), g and g['hi'])
    ok('จำพื้นล่าสุดให้หน้าปิดจอตอนเปิดแอป (app-lock-early)', '#111' in (pg.evaluate("localStorage.getItem('amz.unlock.last')") or ''))
    c.close()
    # 2) Finance Controller (ชื่อผู้ใช้ f_): ภูเขาหมอก (พื้นสว่าง) + สี่เหลี่ยมมน + ไม่แสดงรูปโปรไฟล์
    c, pg = ctx(b, ls={'amz.dev': DEV('f_finance'), 'amz.unlock.v1': CFG}); pg.goto(BASE + 'index.html?app=1'); pg.wait_for_timeout(1800)
    g = pg.evaluate(LOCK)
    ok('Finance Controller: ภูเขาหมอก (2 ชั้น) + สี่เหลี่ยมมน', g and 'ut-pad-tile' in g['cls'] and g['deco'] == 2, g)
    ok('พื้นสว่าง = ตัวหนังสือสีเข้ม', g and 'ut-ink-d' in g['cls'] and g['color'] == 'rgb(31, 45, 39)', g)
    ok('ปิดรูปโปรไฟล์ได้', g and g['logo'] == 'none', g)
    c.close()
    # 3) HR Controller: รูปของร้าน (มีแค่ iPhone) บน iPad = ใช้รูปที่ใกล้ที่สุด + แผ่นด้านล่าง
    c, pg = ctx(b, dev='iPad Pro 11', ls={'amz.dev': DEV('h_hr'), 'amz.unlock.v1': CFG}); pg.goto(BASE + 'index.html?app=1'); pg.wait_for_timeout(1800)
    g = pg.evaluate(LOCK)
    ok('HR Controller บน iPad: รูปของร้าน (ไม่มีรูป iPad = ใช้รูป iPhone) + แผ่นด้านล่าง', g and 'uabcd12-iphone' in g['bg'] and 'ut-pad-sheet' in g['cls'], g)
    c.close()
    # 4) คอม = หน้ารหัสเดิม · ยังไม่ตั้งค่า = หน้าตาเดิม (ป่าใบไม้)
    c, pg = ctx(b, dev=None, ls={'amz.dev': DEV('staff_somchai'), 'amz.unlock.v1': CFG}); pg.goto(BASE + 'clock.html?app=1'); pg.wait_for_timeout(1500)
    g = pg.evaluate(LOCK)
    ok('คอม: หน้ารหัสเดิม (ไม่แต่ง)', g and 'ut' not in g['cls'].split(), g)
    c.close()
    STATE['config'] = {}
    c, pg = ctx(b, ls={'amz.dev': DEV('staff_x')}); pg.goto(BASE + 'clock.html?app=1'); pg.wait_for_timeout(1800)
    g = pg.evaluate(LOCK)
    ok('ยังไม่ตั้งค่า (ป่าใบไม้ + กระจกฝ้า) = ไม่แต่งทับ ใช้หน้าตาเดิม/Theme ของระบบ', g and 'ut' not in g['cls'].split() and not g['bg'], g)
    # ปลดล็อกยังทำงาน: กดรหัส 6 หลักได้ (ปุ่มไม่ถูกบัง)
    for k in '123456': pg.click(f'#applock .al-pad button:has-text("{k}")')
    ok('กดปุ่มรหัสได้ครบ 6 หลัก (ชั้นวอลเปเปอร์ไม่บังปุ่ม)', pg.evaluate("document.querySelectorAll('#applock .al-dots i.on').length") == 6 or pg.evaluate("!!document.querySelector('#applock .al-spin')"))
    c.close()
    # 4b) แอป Owner บนมือถือ (#owner-lock): หินอ่อน + แคปซูล · พื้นเขียวเดิมด้านล่างหาย
    STATE['config'] = {'apps': {'owner': {'mode': 'fixed', 'picks': ['marble'], 'pad': 'pill'}}}
    c, pg = ctx(b, ls={'amz.unlock.v1': STATE['config']}); pg.goto(BASE + 'owner.html'); pg.wait_for_timeout(2000)
    pg.evaluate("OWNER_PWA_LOCK.pad({ title: 'ปลดล็อก', sub: 'ใส่รหัส', onCode: () => true })"); pg.wait_for_timeout(400)
    o = pg.evaluate("(() => { const l = document.getElementById('owner-lock'); return { cls: l.className, before: getComputedStyle(l, '::before').display, t: getComputedStyle(l.querySelector('.ol-t')).color, br: getComputedStyle(l.querySelector('.ol-pad button:not(.ol-x)')).borderTopLeftRadius }; })()")
    ok('แอป Owner บนมือถือ: หินอ่อน (ตัวหนังสือเข้ม) + ปุ่มแคปซูล · ไม่มีพื้นเขียวเดิม', 'ut-pad-pill' in o['cls'] and 'ut-ink-d' in o['cls'] and o['before'] == 'none' and o['t'] == 'rgb(31, 45, 39)' and o['br'] != '50%', o)
    c.close()
    # 4c) มี Theme Forest ของระบบ (ตั้งหน้ารหัสด้วย !important) — แบบที่ Owner เลือกต้องชนะ (21 ธ.ค. 2569 · เจ้าของร้าน "ไม่เห็นเหมือน" · ภูเขาหมอก + แผ่นด้านล่าง)
    STATE['config'] = {'apps': {'owner': {'mode': 'fixed', 'picks': ['mist'], 'pad': 'sheet'}, 'staff': {'mode': 'fixed', 'picks': ['mist'], 'pad': 'sheet'}}}
    for page, sel, tt in (('owner.html', '#owner-lock', '.ol-t'), ('clock.html?app=1', '#applock', '.al-hi')):
        c, pg = ctx(b, ls={'amz.unlock.v1': STATE['config'], 'amz.dev': DEV('staff_somchai')}); pg.goto(BASE + page); pg.wait_for_timeout(1500)
        pg.evaluate("(() => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'css/theme-forest.css'; document.head.appendChild(l); })()"); pg.wait_for_timeout(500)
        if sel == '#owner-lock': pg.evaluate("OWNER_PWA_LOCK.pad({ title: 'ปลดล็อกแอป Owner', sub: 'ใส่รหัส 6 หลัก', onCode: () => true })")
        pg.wait_for_timeout(500)
        f = pg.evaluate(f"(() => {{ const l = document.querySelector('{sel}'), cs = getComputedStyle(l); return {{ img: cs.backgroundImage.slice(0, 80), t: getComputedStyle(l.querySelector('{tt}')).color, padbg: getComputedStyle(l.querySelector('{sel} ' + ('{sel}' === '#applock' ? '.al-pad' : '.ol-pad'))).backgroundColor }}; }})()")
        ok(f'{page}: ชนะ Theme Forest — พื้นภูเขาหมอก (ไม่ใช่ลายใบไม้) · หัวข้อสีเข้มอ่านได้ · แผ่นปุ่มสีขาว', 'forest/lock.svg' not in f['img'] and 'linear-gradient' in f['img'] and f['t'] == 'rgb(31, 45, 39)' and f['padbg'].startswith('rgba(255, 255, 255'), f)
        # แผ่นด้านล่าง ต้องชิดขอบล่าง เต็มความกว้าง มุมบนโค้ง มุมล่างตรง (21 ธ.ค. 2569 · เจ้าของร้าน "ทำไมไม่อยู่ด้านล่างแบบในรูป")
        pc = '.al-pad' if sel == '#applock' else '.ol-pad'
        d = pg.evaluate(f"(() => {{ const p = document.querySelector('{sel} {pc}').getBoundingClientRect(), cs = getComputedStyle(document.querySelector('{sel} {pc}')), t = document.querySelector('{sel} {tt}').getBoundingClientRect(); return {{ b: Math.round(innerHeight - p.bottom), l: Math.round(p.left), w: Math.round(p.width), vw: innerWidth, tl: cs.borderTopLeftRadius, bl: cs.borderBottomLeftRadius, gap: Math.round(p.top - t.bottom) }}; }})()")
        ok(f'{page}: แผ่นปุ่มชิดขอบล่าง เต็มจอ มุมบนโค้ง · ไม่ทับหัวข้อ', abs(d['b']) <= 1 and d['l'] == 0 and d['w'] == d['vw'] and d['tl'] != '0px' and d['bl'] == '0px' and d['gap'] > 0, d)
        if os.environ.get('SHOT'): pg.screenshot(path=f"/tmp/sheet-{sel[1:]}.png")
        c.close()
    # 5) หน้าตั้งค่า (Owner)
    STATE['config'] = {}
    c, pg = ctx(b, dev=None, tok='tok_owner'); pg.goto(BASE + 'owner.html#unlock'); pg.wait_for_timeout(3500)
    ok('Owner เห็นหน้า Unlock Screen: 4 แอป · 20 วอลเปเปอร์ · 6 ปุ่ม · ตัวอย่าง', pg.locator('.oul [data-oul-app]').count() == 4 and pg.locator('.oul [data-oul-pick]').count() == 20 and pg.locator('.oul [data-oul-pad]').count() == 6 and pg.locator('.oul .oul-ph').count() == 1)
    pg.click('[data-oul-app="owner"]'); pg.click('[data-oul-pick="gold"]'); pg.click('[data-oul-pad="ring"]')
    pg.click('[data-oul-app="staff"]'); pg.click('[data-oul-mode="daily"]'); pg.click('[data-oul-pick="latte"]'); pg.click('[data-oul-pick="beans"]')
    pg.click('[data-oul-upadd]'); pg.wait_for_timeout(200)
    pg.evaluate("""async () => { const cv = document.createElement('canvas'); cv.width = 400; cv.height = 300; const x = cv.getContext('2d'); x.fillStyle = '#c96'; x.fillRect(0, 0, 400, 300);
      const blob = await new Promise(r => cv.toBlob(r, 'image/png')); const f = new File([blob], 'shop.png', { type: 'image/png' });
      const inp = document.querySelector('[data-oul-file="0"][data-oul-dev="iphone"]'); const dt = new DataTransfer(); dt.items.add(f); inp.files = dt.files; inp.dispatchEvent(new Event('change', { bubbles: true })); }""")
    pg.wait_for_timeout(1500)
    up = STATE['uploads'][-1] if STATE['uploads'] else {}
    ok('อัปโหลดรูปของร้าน: ครอปเป็น JPG ส่ง key unlock_screen + อุปกรณ์', up.get('key') == 'unlock_screen' and up.get('pose') == 'iphone' and up.get('jpeg'), up)
    pg.click('[data-oul-pick^="u:"]'); pg.wait_for_timeout(100)
    pg.click('[data-oul-save]'); pg.wait_for_timeout(800)
    post = STATE['posts'][-1] if STATE['posts'] else {}
    cf = post.get('config', {})
    ok('บันทึก: Owner = ดำทอง/วงกลมเส้น · Staff = วันละแบบ 4 แบบ (รวมรูปของร้าน)', post.get('key') == 'unlock_screen' and cf['apps']['owner']['picks'] == ['gold'] and cf['apps']['owner']['pad'] == 'ring'
       and cf['apps']['staff']['mode'] == 'daily' and len(cf['apps']['staff']['picks']) == 4 and cf['apps']['staff']['picks'][-1].startswith('u:') and cf['uploads'][0]['files']['iphone'].startswith(AB), cf)
    pg.click('[data-oul-app="hr"]'); pg.check('[data-oul-same]'); pg.click('[data-oul-save]'); pg.wait_for_timeout(800)
    cf = STATE['posts'][-1]['config']
    ok('"ใช้แบบของแท็บนี้กับทุกแอป" = ทุกแอปเหมือนแท็บที่เปิด', all(cf['apps'][k] == cf['apps']['hr'] for k in ('owner', 'staff', 'fin')), cf['apps'])
    c.close()
    c, pg = ctx(b, dev=None, tok='tok_hr'); pg.goto(BASE + 'owner.html#unlock'); pg.wait_for_timeout(3000)
    ok('ไม่ใช่ Owner = ไม่เห็นเมนู Unlock Screen', pg.locator('[data-oc=unlock]').count() == 0)
    c.close(); b.close()
ok('ไม่มี error ในหน้า', not ERR, ERR[:3])
print(f'ผ่าน {sum(R)} / {len(R)}')
raise SystemExit(0 if all(R) else 1)
