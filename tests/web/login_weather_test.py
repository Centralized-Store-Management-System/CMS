# ลูกเล่นสภาพอากาศ / เทศกาล + คำทักทาย บนฝั่งภาพหน้าเข้าสู่ระบบ + Owner App › Theme › Weather Effects (20 ธ.ค. 2569 · เจ้าของร้าน
#   "ฝั่งที่เป็นอาร์ตเวิร์ก … หิมะตก … ฝนตก โดยไม่บดบังพื้นหลัง เฉพาะหน้า Index" · "default เป็นสภาพอากาศภาคใต้ … ปุ่มไม่ต้องใหญ่ … จางๆ กลืนไปกับพื้นหลัง"
#   "Random การทักทายพนักงานไปแต่ละวัน … แต่ละช่วงเวลา" · "ไม่ต้องระบุตัวพนักงาน")
#  1. ลูกเล่นอยู่ในฝั่งภาพเท่านั้น (คอม = ซ้าย · มือถือ = แถบบน) · ไม่ทับการ์ด · กดทะลุได้ · ลดการเคลื่อนไหว = นิ่ง · ไม่ขึ้นบนหน้าตั้ง PIN
#  2. ลำดับ เทศกาล → อากาศของพื้นที่ (wx-api) → กลางคืน/ลมหนาว · ปิด = ไม่มี · ?lw= ดูตัวอย่าง
#  3. คำทักทาย: คำจาก AI ของช่วงเวลา → ไม่มีใช้คำติดระบบ · วันละแบบเหมือนกันทั้งวัน · คำที่ Owner เพิ่ม
#  4. ปุ่มหมุดเล็ก (≤ 24px) จาง · กด = ถามตำแหน่ง → อากาศตรงที่อยู่ · กดอีกครั้งกลับ
#  5. หน้าตั้งค่าเฉพาะ Owner · บันทึก theme-api key login_weather · ลบคำ AI = wx-api ban
# รัน: python3 tests/hr/mock.py (8798) + python3 -m http.server 8767 ที่ root repo
import json, re, subprocess
from playwright.sync_api import sync_playwright
R = []; ERR = []
def ok(n, c, x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ') + n, '' if c else x)
SUPA = 'https://ytxbnqosenolojifeikf.supabase.co/functions/v1/'
BASE = 'http://localhost:8767/'
idx, own, oh = (open(f, encoding='utf-8').read() for f in ('index.html', 'js/owner.js', 'owner.html'))
ok('index.html โหลด login-weather.js ต่อจาก login-mascot.js', re.search(r'js/login-mascot\.js\?v=[\d.]+"></script>\s*<script src="js/login-weather\.js\?v=', idx))
ok('เมนู Theme › Weather Effects เฉพาะ Owner + owner.html โหลดหน้า', "['weather', 'Weather Effects'" in own and re.search(r"OC_OWNER_ONLY = \[[^\]]*'weather'", own) and 'js/owner-weather.js?v=' in oh)
STATE = {'config': {}, 'wx': None, 'greet': {}, 'posts': [], 'wxposts': [], 'here': 0}
def api(route):
    rq = route.request; u = rq.url
    J = lambda o, s=200: route.fulfill(status=s, content_type='application/json', body=json.dumps(o))
    if 'wx-api' in u:
        if rq.method == 'POST': STATE['wxposts'].append(json.loads(rq.post_data or '{}')); return J({'ok': True, 'notice': 'ลบคำนี้แล้ว'})
        if 'action=here' in u: STATE['here'] += 1; STATE['hereurl'] = u; return J({'ok': True, 'wx': {'kind': 'cloud', 'cond': 3, 't': 'เมฆเป็นส่วนมาก', 'temp': 31}})
        if 'action=admin' in u: return J({'ok': True, 'day': '2026-12-20', 'slot': 'morning', 'slots': {'morning': {'lines': ['เช้านี้สดชื่น สู้ๆ นะ', 'เปิดร้านด้วยรอยยิ้ม']}}, 'wx': None, 'ban': [], 'status': {'tmd': False, 'ai': True}})
        return J({'ok': True, 'day': STATE.get('day', '2026-12-20'), 'wx': STATE['wx'], 'greet': STATE['greet']})
    if 'theme-api' in u:
        if rq.method == 'POST':
            body = json.loads(rq.post_data or '{}'); STATE['posts'].append(body)
            return J({'ok': True, 'config': body['config'], 'updated_by': 'Owner', 'updated_at': '2026-12-20T03:00:00Z', 'version': 2, 'notice': 'บันทึกแล้ว'})
        cfg = STATE['config'] if 'key=login_weather' in u else ({'on': False} if 'login_mascot' in u else {'mode': 'fixed', 'design': 'cup'})
        return J({'ok': True, 'config': cfg, 'version': 1, 'updated_by': None, 'updated_at': None, 'audit': []})
    if 'backoffice' in u: return route.fulfill(response=route.fetch(url=u.replace(SUPA + 'backoffice', 'http://127.0.0.1:8798/functions/v1/backoffice')))
    return J({'ok': True, 'data': {}})
def ctx(b, dev=None, tok=None, motion='no-preference', clock=None, geo=False):
    kw = dict(p.devices[dev]) if dev else {'viewport': {'width': 1366, 'height': 820}}
    if geo: kw.update(geolocation={'latitude': 13.7563, 'longitude': 100.5018}, permissions=['geolocation'])
    c = b.new_context(**kw, service_workers='block', reduced_motion=motion, timezone_id='Asia/Bangkok')   # ผู้ใช้อยู่ไทย (CI เป็น UTC)
    c.route('**/fonts.g*/**', lambda r: r.abort()); c.route('**/cdnjs.cloudflare.com/**', lambda r: r.abort()); c.route('**/cdn.jsdelivr.net/**', lambda r: r.abort())
    c.route(SUPA + '**', api)
    if clock: c.add_init_script(f"(() => {{ const T = new Date('{clock}').getTime(), D = Date, o = D.now(); class F extends D {{ constructor(...a) {{ if (a.length) super(...a); else super(T + (D.now() - o)); }} static now() {{ return T + (D.now() - o); }} }} window.Date = F; }})()")
    pg = c.new_page(); pg.on('pageerror', lambda e: ERR.append(str(e)[:200]))
    pg.goto(BASE + 'css/app.css')
    if tok: pg.evaluate(f"sessionStorage.setItem('amz.tok','{tok}')")
    else: pg.evaluate("localStorage.clear()")
    return c, pg
GEOM = """() => { const s = document.querySelector('.lh-side'), l = document.querySelector('.lw-fx'), c = document.querySelector('.login-card'), h = document.querySelector('.lw-here button');
  if (!l) return null; const r = x => { const b = x.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; };
  return { side: r(s), fx: r(l), card: r(c), n: l.children.length, fx_name: l.dataset.fx || '', pe: getComputedStyle(l).pointerEvents, inside: s.contains(l),
    here: h ? r(h) : null, hereOp: h ? +getComputedStyle(h).opacity : null, greet: (document.querySelector('.lw-greet') || {}).textContent || '',
    anim: l.firstElementChild ? getComputedStyle(l.firstElementChild).animationName : '' }; }"""
def overlap(a, b): return not (a[2] <= b[0] or b[2] <= a[0] or a[3] <= b[1] or b[3] <= a[1])
with sync_playwright() as p:
    b = p.chromium.launch()
    # 1) 20 ธ.ค. = คริสต์มาส → หิมะ (ทุกจอ) · อยู่ในฝั่งภาพ · ไม่ทับการ์ด
    for dev in (None, 'iPhone 13', 'Pixel 7'):
        c, pg = ctx(b, dev, clock='2026-12-20T10:00:00+07:00'); pg.goto(BASE + 'index.html'); pg.wait_for_timeout(2500)
        g = pg.evaluate(GEOM); name = dev or 'คอม'
        ok(f'{name}: ลูกเล่นหิมะ (คริสต์มาส) อยู่ใน .lh-side', g and g['fx_name'] == 'snow' and g['n'] > 10 and g['inside'], g)
        ok(f'{name}: ชั้นลูกเล่นกดทะลุได้ · ไม่ทับการ์ดเข้าสู่ระบบ', g and g['pe'] == 'none' and (not overlap(g['fx'], g['card']) or dev), g and (g['fx'], g['card']))
        ok(f'{name}: ปุ่มหมุดเล็ก ≤ 24px · จาง · ไม่ทับการ์ด · อยู่ในฝั่งภาพ', g and g['here'] and g['here'][2] - g['here'][0] <= 24 and g['hereOp'] < .6 and not overlap(g['here'], g['card']) and g['here'][1] >= g['side'][1] and g['here'][3] <= g['side'][3], g and (g['here'], g['card'], g['side']))
        ok(f'{name}: มีคำทักทาย (คำติดระบบเมื่อยังไม่มีคำจาก AI)', g and len(g['greet']) > 4, g and g['greet'])
        c.close()
    # 2) อากาศของพื้นที่ (ไม่มีเทศกาล) · คำจาก AI ของช่วงเวลา · ป้ายอุณหภูมิ
    STATE.update(wx={'kind': 'rain', 'cond': 6, 't': 'ฝนปานกลาง', 'temp': 27, 'region': 'south'}, greet={'morning': ['คำทักทายเช้าจาก AI นะ'], 'noon': ['เที่ยงนี้สู้ๆ จาก AI']}, day='2027-06-15', config={'temp': True})
    c, pg = ctx(b, clock='2027-06-15T09:00:00+07:00'); pg.goto(BASE + 'index.html'); pg.wait_for_timeout(2500)
    g = pg.evaluate(GEOM)
    ok('อากาศภาคใต้ฝนตก → ลูกเล่นฝน', g and g['fx_name'] == 'rain', g and g['fx_name'])
    ok('คำทักทายช่วงเช้าจาก AI + ป้ายอุณหภูมิ', g and g['greet'].startswith('คำทักทายเช้าจาก AI นะ') and '27° ฝนปานกลาง · ภาคใต้' in g['greet'], g and g['greet'])
    # ปุ่มหมุด: กด → ถามตำแหน่ง (ไม่อนุญาต) → ข้อความสั้นๆ ไม่เปลี่ยนลูกเล่น
    pg.click('.lw-here button'); pg.wait_for_timeout(1200)
    ok('ไม่อนุญาตตำแหน่ง = แจ้งสั้นๆ ยังเป็นอากาศภาคใต้', pg.evaluate(GEOM)['fx_name'] == 'rain' and STATE['here'] == 0 and 'ตำแหน่ง' in pg.inner_text('.lw-here span'), pg.inner_text('.lw-here span'))
    c.close()
    c, pg = ctx(b, clock='2027-06-15T09:00:00+07:00', geo=True); pg.goto(BASE + 'index.html'); pg.wait_for_timeout(2000)
    pg.click('.lw-here button'); pg.wait_for_timeout(1500)
    g = pg.evaluate(GEOM)
    ok('อนุญาตตำแหน่ง → อากาศตรงที่อยู่ (เมฆ) + ข้อความเล็กข้างปุ่ม', g['fx_name'] == 'cloud' and STATE['here'] == 1 and '31°' in pg.inner_text('.lw-here span') and 'ตรงที่คุณอยู่' in pg.inner_text('.lw-here span'), (g['fx_name'], pg.inner_text('.lw-here span')))
    ok('ส่งพิกัดแค่ทศนิยม 2 ตำแหน่ง (ไม่ส่งพิกัดละเอียด)', re.search(r'lat=13\.76&lon=100\.50$', STATE.get('hereurl', '')), STATE.get('hereurl'))
    pg.click('.lw-here button'); pg.wait_for_timeout(500)
    ok('กดอีกครั้ง = กลับอากาศภาคใต้', pg.evaluate(GEOM)['fx_name'] == 'rain' and pg.get_attribute('.lw-here button', 'aria-pressed') == 'false')
    c.close()
    # 3) ไม่มีข้อมูลอากาศ: กลางคืน = ดาว · ปิด = ไม่มี · เลือกเอง · ?lw= ดูตัวอย่าง · ปิดคำทักทาย
    STATE.update(wx=None, greet={}, config={})
    c, pg = ctx(b, clock='2027-06-15T23:00:00+07:00'); pg.goto(BASE + 'index.html'); pg.wait_for_timeout(2000)
    ok('ไม่มีข้อมูลอากาศตอนกลางคืน = ดาว', pg.evaluate(GEOM)['fx_name'] == 'night'); c.close()
    STATE['config'] = {'mode': 'off'}
    c, pg = ctx(b, clock='2026-12-20T10:00:00+07:00'); pg.goto(BASE + 'index.html'); pg.wait_for_timeout(2000)
    g = pg.evaluate(GEOM)
    ok('Owner ปิด = ไม่มีลูกเล่น ไม่มีปุ่มหมุด', g['n'] == 0 and not g['here'], g); c.close()
    STATE['config'] = {'mode': 'fixed', 'fixed': 'songkran', 'greet': 'off'}
    c, pg = ctx(b, clock='2026-12-20T10:00:00+07:00'); pg.goto(BASE + 'index.html'); pg.wait_for_timeout(2000)
    g = pg.evaluate(GEOM)
    ok('เลือกเองแบบเดียว (สงกรานต์) · ปิดคำทักทาย · ไม่มีปุ่มหมุดนอกโหมดอัตโนมัติ', g['fx_name'] == 'songkran' and g['greet'] == '' and not g['here'], g); c.close()
    STATE['config'] = {}
    c, pg = ctx(b); pg.goto(BASE + 'index.html?lw=loy'); pg.wait_for_timeout(2000)
    ok('?lw=loy ดูตัวอย่างลอยกระทง', pg.evaluate(GEOM)['fx_name'] == 'loy'); c.close()
    # 4) ลดการเคลื่อนไหว = นิ่ง · หน้าตั้ง PIN ไม่มีลูกเล่น
    c, pg = ctx(b, motion='reduce', clock='2026-12-20T10:00:00+07:00'); pg.goto(BASE + 'index.html'); pg.wait_for_timeout(2000)
    ok('ลดการเคลื่อนไหว = ไม่มีการเคลื่อนไหว', pg.evaluate(GEOM)['anim'] in ('none', ''), pg.evaluate(GEOM)['anim']); c.close()
    c, pg = ctx(b); pg.goto(BASE + 'index.html?shr=cup'); pg.wait_for_timeout(2000)
    ok('หน้าตั้ง PIN ครั้งแรก ไม่มีลูกเล่น', pg.locator('.lw-fx').count() == 0 and pg.locator('.lw-here').count() == 0); c.close()
    # 5) วันละแบบ: วันเดียวกัน (ช่วงเดียวกัน) ได้คำเดิม · คำที่ Owner เพิ่มอยู่ในรายการ · เทศกาลตรงกับเซิร์ฟเวอร์ทุกวัน 2026–2031
    c, pg = ctx(b); pg.goto(BASE + 'index.html'); pg.wait_for_timeout(1500)
    d = pg.evaluate("""() => { const W = LOGIN_WEATHER, c = W.clean({ extra: [{ slot: 'all', text: 'คำของเจ้าของร้านนะ' }] });
      return [W.greetOf(c, 'rain', new Date(2027, 5, 15, 8), null), W.greetOf(c, 'rain', new Date(2027, 5, 15, 10, 30), null), W.poolOf(c, 'rain', 'morning', null).includes('คำของเจ้าของร้านนะ'),
        W.poolOf(W.clean({ ai: false }), 'rain', 'morning', { morning: ['จาก AI นะครับ'] }).includes('จาก AI นะครับ')]; }""")
    ok('วันละแบบ: ช่วงเดียวกันทั้งวันได้คำเดิม · คำที่ Owner เพิ่มอยู่ในรายการ · ปิด AI = ไม่ใช้คำ AI', d[0] == d[1] and d[2] and not d[3], d)
    days = pg.evaluate("""() => { const o = []; for (let t = Date.UTC(2026, 0, 1); t < Date.UTC(2032, 0, 1); t += 864e5) { const x = new Date(t); o.push(LOGIN_WEATHER.festOf(x.getUTCFullYear(), x.getUTCMonth() + 1, x.getUTCDate())); } return o.join(','); }""")
    srv = subprocess.run(['node', '--input-type=module', '-e', "import * as L from './supabase/functions/wx-api/logic.js'; const o=[]; for (let t = Date.UTC(2026,0,1); t < Date.UTC(2032,0,1); t += 864e5) { const x = new Date(t); o.push(L.festOf(x.getUTCFullYear(), x.getUTCMonth()+1, x.getUTCDate())); } process.stdout.write(o.join(','))"], capture_output=True, text=True).stdout
    ok('เทศกาลหน้าเว็บ = เซิร์ฟเวอร์ ทุกวัน 2026–2031', days == srv and len(srv) > 1000)
    c.close()
    # 6) หน้าตั้งค่า (Owner)
    c, pg = ctx(b, tok='tok_owner'); pg.goto(BASE + 'owner.html#weather'); pg.wait_for_timeout(4000)
    ok('Owner เห็นหน้า Weather Effects + คำจาก AI ของวันนี้', pg.locator('.owx').count() == 1 and 'เช้านี้สดชื่น สู้ๆ นะ' in pg.inner_text('.owx'))
    ok('ยังไม่เชื่อมกรมอุตุฯ = แจ้งชัดว่าใช้เทศกาล/ฤดูกาลแทน', 'ยังไม่ได้เชื่อมกรมอุตุฯ' in pg.inner_text('.owx'))
    pg.select_option('[data-owx="region"]', 'south_w')
    pg.fill('[data-owx-newtext]', 'ขอให้วันนี้เป็นวันที่ดีนะ'); pg.click('[data-owx-add]'); pg.wait_for_timeout(200)
    pg.click('[data-owx-save]'); pg.wait_for_timeout(800)
    post = STATE['posts'][-1] if STATE['posts'] else {}
    ok('บันทึก key login_weather พร้อมพื้นที่ + คำที่เพิ่มเอง', post.get('key') == 'login_weather' and post['config']['region'] == 'south_w' and {'slot': 'all', 'text': 'ขอให้วันนี้เป็นวันที่ดีนะ'} in post['config']['extra'], post)
    pg.click('[data-owx-ban="เช้านี้สดชื่น สู้ๆ นะ"]'); pg.wait_for_timeout(800)
    ok('ลบคำจาก AI = wx-api ban', STATE['wxposts'] and STATE['wxposts'][-1] == {'action': 'ban', 'text': 'เช้านี้สดชื่น สู้ๆ นะ'}, STATE['wxposts'])
    c.close()
    c, pg = ctx(b, tok='tok_hr'); pg.goto(BASE + 'owner.html#weather'); pg.wait_for_timeout(3500)
    ok('ไม่ใช่ Owner = ไม่เห็นเมนู Weather Effects', pg.locator('[data-oc=weather]').count() == 0); c.close()
    b.close()
ok('ไม่มี error ในหน้า', not ERR, ERR[:3])
print(f'ผ่าน {sum(R)} / {len(R)}')
raise SystemExit(0 if all(R) else 1)
