# 18 ธ.ค. 2569 (เจ้าของร้าน): ออกแบบหน้าเข้าสู่ระบบหลักใหม่ (ทุกคนเข้าจากหน้านี้)
#  แต่งอย่างเดียว — id / ปุ่ม / การเข้าระบบเดิมต้องอยู่ครบ · ทุกขนาดจอไม่ล้นแนวนอน · ปุ่มที่ไฟล์อื่นเติม (Owner ปลดล็อก) ยังอยู่ในการ์ด
# รัน: python3 -m http.server 8767 ที่ root repo
import re
from playwright.sync_api import sync_playwright
R = []
def ok(n, c, x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ') + n, '' if c else x)

idx = open('index.html', encoding='utf-8').read()
ok('index.html โหลด login-hero.js ต่อจาก owner-session.js', re.search(r'js/owner-session\.js\?v=[\d.]+"></script>\s*<script src="js/login-hero\.js\?v=', idx))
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
            ok('PC: ปุ่ม Owner ปลดล็อก (owner-session.js) ยังอยู่ในการ์ด', pg.locator('.login-card [data-os-unlock]').count() == 1)
        pg.click('.lh-eye'); ok(f'{name}: ปุ่มแสดง PIN', pg.evaluate("document.getElementById('lg-pin').type") == 'text')
        pg.click('.lh-eye'); ok(f'{name}: ปุ่มซ่อน PIN', pg.evaluate("document.getElementById('lg-pin').type") == 'password')
        pg.fill('#lg-pin', '12'); pg.press('#lg-pin', 'Enter'); pg.wait_for_timeout(300)
        ok(f'{name}: กด Enter ยังเรียกเข้าระบบเดิม (ไม่ส่งฟอร์มเปล่า)', pg.evaluate("document.getElementById('lg-err').textContent.length>0"))
        # วาดหน้า Sign in ใหม่ (เช่น ออกจากระบบ) → แต่งซ้ำไม่ซ้อน
        pg.evaluate("renderLogin('x')"); pg.wait_for_timeout(200)
        ok(f'{name}: วาดใหม่แต่งครั้งเดียว ไม่ซ้อน', pg.evaluate("document.querySelectorAll('.lh-side').length===1 && document.querySelectorAll('.lh-eye').length===1 && document.querySelectorAll('.lh-sub').length===1"))
        # หน้าตั้ง PIN ครั้งแรกไม่แต่ง (ไม่มี .login-card)
        pg.evaluate("renderSetup('staff_x','', '')"); pg.wait_for_timeout(200)
        ok(f'{name}: หน้าตั้ง PIN ครั้งแรกหน้าตาเดิม', pg.locator('.lh-side').count() == 0 and pg.locator('#su-code').count() == 1)
        c.close()
    # 5 แบบที่เจ้าของร้านเลือก (?lh=ชื่อ): ทุกแบบแต่งได้ ไม่ล้น ปุ่ม Sign in อยู่ในจอแรก
    for v, vid in [('cup', '1'), ('forest', '21'), ('latte', '11'), ('cart', '18'), ('pastel', '8')]:
        for name, vp, mob in [('PC', (1366, 768), False), ('มือถือ', (360, 740), True)]:
            c = b.new_context(viewport={'width': vp[0], 'height': vp[1]}, is_mobile=mob, has_touch=mob, service_workers='block')
            pg = c.new_page(); pg.route('**/*supabase.co/**', lambda r: r.abort()); pg.route('**/fonts.g*/**', lambda r: r.abort())
            pg.goto(f'http://localhost:8767/index.html?lh={v}'); pg.wait_for_timeout(1200)
            st = pg.evaluate("({lh:(document.querySelector('.login.lh')||{}).dataset?.lh, over:document.documentElement.scrollWidth-innerWidth, btn:document.querySelector('.login-card [data-a=login]').getBoundingClientRect().bottom, ids:!!(document.querySelector('#lg-code')&&document.querySelector('#lg-pin'))})")
            ok(f'แบบ {v} {name}: แต่งได้ · ไม่ล้น · ปุ่ม Sign in ในจอแรก', st['lh'] == vid and st['over'] <= 0 and st['btn'] <= vp[1] and st['ids'], st)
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
    ok('ช่วงเวลาไม่ได้ตั้ง → ใช้แบบหลัก · รายการสุ่มว่าง → ทุกแบบ', t['tdef'] == 'cart' and t['pool0'] == 5, t)
    c.close()
    b.close()
print(f'\nผ่าน {sum(R)} / {len(R)}')
raise SystemExit(0 if all(R) else 1)
