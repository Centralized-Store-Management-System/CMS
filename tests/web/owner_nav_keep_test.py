# แอป Owner: กดเมนูท้ายแถบแล้วเมนูไม่ดีดกลับ (20 ธ.ค. 2569 · เจ้าของร้าน: "กด Mascot แสดงหน้าถูกต้อง แต่เมนูดีดกลับ")
# ต้นเหตุ: ocShell() วาดทั้งหน้าใหม่ → แถบเมนูล่าง (มือถือ) กลับไปต้นแถบ · แก้ที่ js/owner-nav-keep.js
# รัน: python3 tests/hr/mock.py (8798) + python3 -m http.server 8767 ที่ root repo
import re
from playwright.sync_api import sync_playwright
R = []; ERR = []
def ok(n, c, x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ') + n, '' if c else x)
SUPA = 'https://ytxbnqosenolojifeikf.supabase.co/functions/v1/'
oh = open('owner.html', encoding='utf-8').read()
ok('owner.html โหลด owner-nav-keep.js ต่อจาก owner-nav-fold.js', re.search(r'owner-nav-fold\.js\?v=[\d.]+"></script>\s*<script src="js/owner-nav-keep\.js\?v=', oh))
ST = """() => { const s = document.querySelector('.oc-side'), a = s.querySelector('a[aria-current=page]'), sr = s.getBoundingClientRect(), ar = a.getBoundingClientRect();
  return { view: a.dataset.oc, left: s.scrollLeft, top: s.scrollTop, inX: ar.left >= sr.left - 1 && ar.right <= sr.right + 1, inY: ar.top >= sr.top - 1 && ar.bottom <= sr.bottom + 1 }; }"""
def open_owner(b, dev):
    kw = dict(p.devices[dev]) if dev else {'viewport': {'width': 1366, 'height': 640}}
    c = b.new_context(**kw, service_workers='block')
    c.route('**/fonts.g*/**', lambda r: r.abort()); c.route('**/cdnjs.cloudflare.com/**', lambda r: r.abort()); c.route('**/cdn.jsdelivr.net/**', lambda r: r.abort())
    c.route(SUPA + '**', lambda r: r.fulfill(response=r.fetch(url=r.request.url.replace(SUPA + 'backoffice', 'http://127.0.0.1:8798/functions/v1/backoffice'))) if 'backoffice' in r.request.url
            else r.fulfill(status=200, content_type='application/json', body='{"ok":true,"config":{"on":true,"size":"m","react":true},"data":{}}'))
    pg = c.new_page(); pg.on('pageerror', lambda e: ERR.append(str(e)[:200]))
    pg.goto('http://localhost:8767/css/app.css'); pg.evaluate("sessionStorage.setItem('amz.tok','tok_owner')")
    pg.goto('http://localhost:8767/owner.html#it'); pg.wait_for_timeout(3500)
    if pg.locator('.oc-land [data-land=it]').count(): pg.evaluate("document.querySelector('.oc-land [data-land=it]').click()"); pg.wait_for_timeout(2000)
    return c, pg
go = lambda pg, k: (pg.evaluate(f"document.querySelector('.oc-side a[data-oc={k}]').click()"), pg.wait_for_timeout(1800))
with sync_playwright() as p:
    b = p.chromium.launch()
    c, pg = open_owner(b, 'iPhone 13')
    s0 = pg.evaluate(ST)
    ok('มือถือ: แถบเมนูล่างเลื่อนซ้าย-ขวาได้ (เมนูยาวกว่าจอ)', pg.evaluate("() => { const s = document.querySelector('.oc-side'); return s.scrollWidth > s.clientWidth + 100; }"))
    pg.evaluate("document.querySelector('.oc-side').scrollLeft = 99999"); pg.wait_for_timeout(200)
    go(pg, 'mascot'); s1 = pg.evaluate(ST)
    ok('มือถือ: กด Mascot (ท้ายแถบ) = หน้า Mascot + เมนูยังอยู่ในจอ ไม่ดีดกลับต้นแถบ', s1['view'] == 'mascot' and s1['left'] > 200 and s1['inX'], s1)
    go(pg, 'loginscreen'); s2 = pg.evaluate(ST)
    ok('มือถือ: กดเมนูข้างกันต่อ = แถบไม่ดีดกลับต้นแถบ (เลื่อนแค่ให้เมนูที่กดอยู่ในจอ)', s2['view'] == 'loginscreen' and s2['inX'] and s2['left'] > 200, (s1, s2))   # เมนู Theme ยาวขึ้น (Weather · Unlock) ระยะเลื่อนจึงต่างกันได้
    pg.evaluate("location.hash = '#home'"); pg.wait_for_timeout(1800); s3 = pg.evaluate(ST)
    ok('มือถือ: ไปหน้าต้นแถบ (Home) = เลื่อนให้ Home อยู่ในจอ', s3['view'] == 'home' and s3['inX'], s3)
    c.close()
    c, pg = open_owner(b, None)
    go(pg, 'mascot'); d1 = pg.evaluate(ST)
    ok('คอม: เมนูซ้าย กดเมนูท้ายรายการ = เมนูของหน้านั้นอยู่ในจอ', d1['view'] == 'mascot' and d1['inY'], d1)
    c.close(); b.close()
ok('ไม่มี error ในหน้า', not ERR, ERR[:3])
print(f'ผ่าน {sum(R)} / {len(R)}')
raise SystemExit(0 if all(R) else 1)
