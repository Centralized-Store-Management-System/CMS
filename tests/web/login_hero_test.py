# 18 ธ.ค. 2569 (เจ้าของร้าน): ออกแบบหน้าเข้าสู่ระบบหลักใหม่ (ทุกคนเข้าจากหน้านี้)
#  แต่งอย่างเดียว — id / ปุ่ม / การเข้าระบบเดิมต้องอยู่ครบ · ทุกขนาดจอไม่ล้นแนวนอน · ปุ่มที่ไฟล์อื่นเติม (Owner ปลดล็อก) ยังอยู่ในการ์ด
# รัน: python3 -m http.server 8767 ที่ root repo
import re
from playwright.sync_api import sync_playwright
R = []
def ok(n, c, x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ') + n, '' if c else x)

idx = open('index.html', encoding='utf-8').read()
ok('index.html โหลด login-hero.js ใน <head> ต่อจาก app-scope.js (แก้หน้าเดิมแวบ 18 ธ.ค. 2569)', re.search(r'js/app-scope\.js\?v=[\d.]+" data-app="backoffice"></script>\s*<script src="js/login-hero\.js\?v=', idx) and idx.index('login-hero.js') < idx.index('</head>'))
ok('ไม่ใส่ <link> CSS ของหน้า Sign in ตรงใน html (โหลดจาก login-hero.js)', 'login-hero.css' not in idx)
js = open('js/login-hero.js', encoding='utf-8').read()
ok('ไม่แตะการเข้าระบบ (ไม่เรียก doLogin / API / ไม่ wrap renderLogin)', not re.search(r'doLogin\(|API\.call|renderLogin\s*=', js))

with sync_playwright() as p:
    b = p.chromium.launch()
    for name, vp, mob in [('PC', (1440, 900), False), ('iPad', (820, 1180), True), ('มือถือ', (390, 844), True), ('มือถือเล็ก', (320, 640), True)]:
        c = b.new_context(viewport={'width': vp[0], 'height': vp[1]}, is_mobile=mob, has_touch=mob, service_workers='block', locale='th-TH', timezone_id='Asia/Bangkok')
        c.add_init_script("window.__OS_TEST=1;localStorage.setItem('amz.owner.pc.v1',JSON.stringify({v:1,salt:'a',iv:'b',ct:'c'}));localStorage.setItem('amz.owner.pc.last',String(Date.now()))")
        pg = c.new_page()
        pg.route('**/*supabase.co/**', lambda r: r.abort()); pg.route('**/fonts.g*/**', lambda r: r.abort())
        pg.goto('http://localhost:8767/index.html'); pg.wait_for_timeout(1800)
        st = pg.evaluate("""(()=>{const q=s=>document.querySelector(s);const card=q('.login-card');return {
          lh:!!q('section.login.lh'), inMain:!!(card&&card.parentElement.classList.contains('lh-main')),
          ids:!!(q('#lg-code')&&q('#lg-pin')&&q('#lg-err')&&q('.login-card [data-a=login]')),
          over:document.documentElement.scrollWidth-innerWidth, side:!!q('.lh-side'),
          hello:(q('.lh-hello')||{}).textContent||'', time:(q('.lh-time')||{}).textContent||'',
          cardVis:card?card.getBoundingClientRect().width>0:false, btnTop:q('.login-card [data-a=login]').getBoundingClientRect().bottom,
          sideH:q('.lh-side').getBoundingClientRect().height }})()""")
        ok(f'{name}: แต่งหน้า Sign in · การ์ดเดิมอยู่ในฝั่งฟอร์ม', st['lh'] and st['inMain'] and st['side'], st)
        ok(f'{name}: id / ปุ่มเข้าระบบเดิมครบ', st['ids'], st)
        ok(f'{name}: ไม่ล้นแนวนอน', st['over'] <= 0, st)
        ok(f'{name}: ปุ่ม Sign in อยู่ในจอแรก (ไม่ต้องเลื่อน)', st['btnTop'] <= vp[1], st)
        ok(f'{name}: ทักทายตามเวลา + เวลา', st['hello'].startswith('สวัสดี') and re.match(r'\d\d:\d\d', st['time']), st)
        if name == 'PC':
            ok('PC: ฝั่งภาพเต็มความสูงจอ', st['sideH'] >= vp[1] - 1, st)
            ok('PC: หน้า Sign in ลิงก์หลักไม่มีปุ่มเฉพาะ Owner (ปลดล็อก / เข้าสู่ระบบ IT · 18 ธ.ค. 2569)', pg.locator('[data-os-unlock], .login-card [data-ob], .ob-login').count() == 0)
        pg.click('.lh-eye'); ok(f'{name}: ปุ่มแสดง PIN', pg.evaluate("document.getElementById('lg-pin').type") == 'text')
        pg.click('.lh-eye'); ok(f'{name}: ปุ่มซ่อน PIN', pg.evaluate("document.getElementById('lg-pin').type") == 'password')
        pg.fill('#lg-pin', '12'); pg.press('#lg-pin', 'Enter'); pg.wait_for_timeout(300)
        ok(f'{name}: กด Enter ยังเรียกเข้าระบบเดิม (ไม่ส่งฟอร์มเปล่า)', pg.evaluate("document.getElementById('lg-err').textContent.length>0"))
        # วาดหน้า Sign in ใหม่ (เช่น ออกจากระบบ) → แต่งซ้ำไม่ซ้อน
        pg.evaluate("renderLogin('x')"); pg.wait_for_timeout(200)
        ok(f'{name}: วาดใหม่แต่งครั้งเดียว ไม่ซ้อน', pg.evaluate("document.querySelectorAll('.lh-side').length===1 && document.querySelectorAll('.lh-eye').length===1 && document.querySelectorAll('.lh-sub').length===1"))
        # หน้าตั้ง PIN ครั้งแรก (19 ธ.ค. 2569 · เจ้าของร้าน): กรอบเต็มจอเดียวกัน (LOGIN_HERO.frame · setup-hero.js) แต่ไม่ใช่การ์ดเข้าสู่ระบบ (ไม่มีคำเข้าสู่ระบบ/ปุ่มแสดง PIN)
        pg.evaluate("renderSetup('staff_x','', '')"); pg.wait_for_timeout(200)
        ok(f'{name}: หน้าตั้ง PIN ครั้งแรกใช้กรอบเต็มจอเดียวกัน ไม่แต่งเป็นหน้าเข้าสู่ระบบ', pg.locator('section.login.shr > .lh-side').count() == 1 and pg.locator('#su-code').count() == 1 and pg.locator('.shr-card .lh-sub').count() == 0 and pg.locator('.shr-card .lh-eye').count() == 0)
        c.close()
    # 5 แบบที่เจ้าของร้านเลือก (?lh=ชื่อ): ทุกแบบแต่งได้ ไม่ล้น ปุ่ม Sign in อยู่ในจอแรก
    for v, vid in [('cup', '1'), ('forest', '21'), ('latte', '11'), ('cart', '18'), ('pastel', '8'), ('beans', '31'), ('matcha', '32'), ('night', '33'), ('sunrise', '34'), ('bakery', '35'), ('drip', '36'), ('frappe', '37')]:
        for name, vp, mob in [('PC', (1366, 768), False), ('มือถือ', (360, 740), True)]:
            c = b.new_context(viewport={'width': vp[0], 'height': vp[1]}, is_mobile=mob, has_touch=mob, service_workers='block')
            pg = c.new_page(); pg.route('**/*supabase.co/**', lambda r: r.abort()); pg.route('**/fonts.g*/**', lambda r: r.abort())
            pg.goto(f'http://localhost:8767/index.html?lh={v}'); pg.wait_for_timeout(1200)
            st = pg.evaluate("({lh:(document.querySelector('.login.lh')||{}).dataset?.lh, over:document.documentElement.scrollWidth-innerWidth, btn:document.querySelector('.login-card [data-a=login]').getBoundingClientRect().bottom, ids:!!(document.querySelector('#lg-code')&&document.querySelector('#lg-pin'))})")
            ok(f'แบบ {v} {name}: แต่งได้ · ไม่ล้น · ปุ่ม Sign in ในจอแรก', st['lh'] == vid and st['over'] <= 0 and st['btn'] <= vp[1] and st['ids'], st)
            c.close()
    # ไม่เห็นหน้า Sign in เดิมแวบ: เฟรมแรกที่การ์ดโผล่ ต้องแต่งแล้ว + CSS มาแล้ว
    c = b.new_context(viewport={'width': 1366, 'height': 800}, service_workers='block')
    c.add_init_script("""window.__lhFirst = null; new MutationObserver(() => { const card = document.querySelector('#root .login-card'); if (card && !window.__lhFirst) { window.__lhFirst = 'wait'; requestAnimationFrame(() => { const sec = card.closest('section'); window.__lhFirst = { lh: !!(sec && sec.classList.contains('lh')), grid: sec ? getComputedStyle(sec).display : '' }; }); } }).observe(document, { childList: true, subtree: true });""")
    pg = c.new_page(); pg.route('**/*supabase.co/**', lambda r: r.abort()); pg.route('**/fonts.g*/**', lambda r: r.abort())
    pg.goto('http://localhost:8767/index.html'); pg.wait_for_timeout(1500)
    f = pg.evaluate('window.__lhFirst')
    ok('เฟรมแรกที่เห็นการ์ด Sign in = แบบใหม่แล้ว (ไม่เห็นหน้าเดิมแวบ)', isinstance(f, dict) and f['lh'] and f['grid'] == 'grid', f)
    # ปุ่มติดตั้งแอป → ไอคอนแอปมุมขวาบน ไม่มีข้อความ
    pg.evaluate("(() => { const e = new Event('beforeinstallprompt'); e.prompt = () => {}; e.userChoice = Promise.resolve({}); window.dispatchEvent(e); })()"); pg.wait_for_timeout(400)
    ib = pg.evaluate("(() => { const b = document.getElementById('pwa-login'); if (!b) return null; const r = b.getBoundingClientRect(); return { inSec: !!b.closest('section.login.lh'), cls: b.className, text: b.innerText.trim(), img: (b.querySelector('img') || {}).getAttribute ? b.querySelector('img').getAttribute('src') : '', label: b.getAttribute('aria-label'), right: innerWidth - r.right, top: r.top, n: document.querySelectorAll('#pwa-login').length }; })()")
    ok('ปุ่มติดตั้งแอป: ไอคอนแอปอย่างเดียว ไม่มีข้อความ · มุมขวาบน · มีคำอธิบายสำหรับโปรแกรมอ่านจอ', ib and ib['inSec'] and 'lh-install' in ib['cls'] and ib['text'] == '' and ib['img'].endswith('app-192.png') and ib['label'] and ib['right'] < 40 and ib['top'] < 40 and ib['n'] == 1, ib)
    hit = pg.evaluate("(() => { const b = document.getElementById('pwa-login').getBoundingClientRect(); const els = [...document.querySelectorAll('.login-card, .lh-chips, .lh-hello, .lh-time')]; return els.some(e => { const r = e.getBoundingClientRect(); return !(r.right < b.left || r.left > b.right || r.bottom < b.top || r.top > b.bottom); }); })()")
    ok('ปุ่มติดตั้งไม่บังการ์ด / ข้อความ', not hit)
    for k in range(1, 6):
        pg.goto(f'http://localhost:8767/index.html?pwa={k}'); pg.wait_for_timeout(700)
        pg.evaluate("(() => { const e = new Event('beforeinstallprompt'); e.prompt = () => {}; e.userChoice = Promise.resolve({}); window.dispatchEvent(e); })()"); pg.wait_for_timeout(300)
        ok(f'ปุ่มติดตั้งแบบ {k} (?pwa={k})', pg.locator(f'#pwa-login.lh-i{k}').count() == 1)
    c.close()
    # มือถือ (จอเล็กสุด 320 ถึงแนวนอน): ปุ่มติดตั้งแบบ 3 (ค่าเริ่ม) มุมขวาบน ไม่บังการ์ด / คำทักทาย / วันที่
    for w, h in [(320, 568), (390, 844), (844, 390)]:
        c = b.new_context(viewport={'width': w, 'height': h}, is_mobile=True, has_touch=True, service_workers='block'); pg = c.new_page(); pg.route('**/*supabase.co/**', lambda r: r.abort()); pg.route('**/fonts.g*/**', lambda r: r.abort())
        pg.goto('http://localhost:8767/index.html'); pg.wait_for_timeout(800)
        pg.evaluate("(() => { const e = new Event('beforeinstallprompt'); e.prompt = () => {}; e.userChoice = Promise.resolve({}); window.dispatchEvent(e); })()"); pg.wait_for_timeout(300)
        r = pg.evaluate("""(() => { const btn = document.getElementById('pwa-login'); const b = btn.getBoundingClientRect(); const c = document.querySelector('.login-card').getBoundingClientRect();
          const txt = ['.lh-eyebrow', '.lh-hello', '.lh-date'].map(q => { const rg = document.createRange(); rg.selectNodeContents(document.querySelector(q)); return rg.getBoundingClientRect(); });
          return { cls: btn.className, top: b.top < 40 && innerWidth - b.right < 30, card: b.bottom < c.top || b.left > c.right, text: txt.every(t => t.right < b.left || t.bottom < b.top || t.top > b.bottom) }; })()""")
        ok(f'มือถือ {w}×{h}: ปุ่มติดตั้งแบบ 3 มุมขวาบน ไม่บังการ์ด / คำทักทาย / วันที่', 'lh-i3' in r['cls'] and r['top'] and r['card'] and r['text'], r)
        c.close()
    # ตัวเลือกแบบ (ฟังก์ชันล้วน · window.LOGIN_HERO)
    c = b.new_context(); pg = c.new_page(); pg.route('**/*supabase.co/**', lambda r: r.abort()); pg.route('**/fonts.g*/**', lambda r: r.abort())
    pg.goto('http://localhost:8767/index.html'); pg.wait_for_timeout(800)
    t = pg.evaluate('''(() => { const H = window.LOGIN_HERO; const d = (h) => new Date(2026, 11, 18, h, 0);
      return { def: H.pick(null, d(9)), bad: H.pick({ mode: 'x', design: 'zzz' }, d(9)), fixed: H.pick({ mode: 'fixed', design: 'cart' }, d(9)),
        r0: H.pick({ mode: 'random', pool: ['latte', 'cart'] }, d(9), 0), r1: H.pick({ mode: 'random', pool: ['latte', 'cart'] }, d(9), .99),
        d1: H.pick({ mode: 'daily', pool: ['cup', 'forest'] }, new Date(2026, 11, 18, 9)), d2: H.pick({ mode: 'daily', pool: ['cup', 'forest'] }, new Date(2026, 11, 19, 9)),
        tm: ['6', '13', '18', '23', '3'].map(h => H.pick({ mode: 'time', design: 'cup', time: { morning: 'latte', afternoon: 'cart', evening: 'pastel', night: 'forest' } }, d(+h))),
        tdef: H.pick({ mode: 'time', design: 'cart', time: {} }, d(9)), pool0: H.clean({ mode: 'random', pool: ['zzz'] }).pool.length }; })()''')
    ok('ไม่มีค่า / ค่าผิด → Coffee Cup', t['def'] == 'cup' and t['bad'] == 'cup', t)
    ok('แบบเดียว → แบบที่เลือก', t['fixed'] == 'cart')
    ok('สุ่ม → อยู่ในรายการที่ติ๊ก', t['r0'] == 'latte' and t['r1'] == 'cart', t)
    ok('วันละแบบ → วันถัดไปเปลี่ยน', t['d1'] != t['d2'] and {t['d1'], t['d2']} == {'cup', 'forest'}, t)
    ok('ตามช่วงเวลา เช้า/บ่าย/เย็น/ค่ำ/ตี 3', t['tm'] == ['latte', 'cart', 'pastel', 'forest', 'forest'], t['tm'])
    ok('ช่วงเวลาไม่ได้ตั้ง → ใช้แบบหลัก · รายการสุ่มว่าง → ทุกแบบ', t['tdef'] == 'cart' and t['pool0'] == 12, t)
    c.close()
    b.close()
print(f'\nผ่าน {sum(R)} / {len(R)}')
raise SystemExit(0 if all(R) else 1)
