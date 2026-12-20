# แอปพนักงานที่ติดตั้ง (iPhone): เปิดแอปไม่เห็นหน้าเข้าสู่ระบบแวบ 1–2 วิ ก่อนหน้าใส่รหัส 6 หลัก (20 ธ.ค. 2569 · เจ้าของร้าน)
#  1. เครื่องผูกรหัสปลดล็อกแล้ว + เปิดเป็นแอป: ก่อนหน้าใส่รหัสขึ้น ต้องมีพื้นปิดจอ (#applock-early) ตลอด — แม้ app-lock.js โหลดช้า 1.5 วิ
#  2. หน้าใส่รหัสขึ้นแล้ว = เอาพื้นออก · ไม่ผูกรหัส / เปิดในเบราว์เซอร์ปกติ / จากแอป Owner = ไม่ปิดจอเลย
#  ทั้ง clock.html (แอปลงเวลา) และ index.html (หลังร้าน)
# รัน: python3 -m http.server 8767 ที่ root repo
import re
from playwright.sync_api import sync_playwright
R = []; ERR = []
def ok(n, c, x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ') + n, '' if c else x)
BASE = 'http://localhost:8767/'
for f in ('clock.html', 'index.html'):
    s = open(f, encoding='utf-8').read()
    ok(f'{f}: โหลด app-lock-early.js ต่อจาก #root ก่อนสคริปต์อื่น', re.search(r'<div id="root">[^\n]*</div>\n<script src="js/app-lock-early\.js\?v=[\d.]+"></script>', s) and s.index('app-lock-early.js') < s.index('js/core.js') < s.index('js/app-lock.js'))
DEV = '{"id":"D1","secret":"s","name":"ทดสอบ","username":"staff_x","salt":"a","ph":"b","at":1}'
SNAP = "() => [!!document.getElementById('applock-early'), !!document.getElementById('applock'), !!document.querySelector('#root input, #root form, #root .login, #root section')]"
def run(b, page, dev=True, q='?app=1', slow=True):
    c = b.new_context(**p.devices['iPhone 13'], service_workers='block')
    c.route('**/fonts.g*/**', lambda r: r.abort()); c.route('**/cdn*/**', lambda r: r.abort()); c.route('**/*.supabase.co/**', lambda r: r.abort())   # ไม่ต่อเซิร์ฟเวอร์: ทดสอบเฉพาะลำดับการวาดหน้า
    if slow:
        def late(r):
            import time; time.sleep(1.5); r.continue_()
        c.route('**/js/app-lock.js*', late)
    pg = c.new_page(); pg.on('pageerror', lambda e: ERR.append(str(e)[:200]))
    pg.goto(BASE + 'css/app.css')
    pg.evaluate(f"localStorage.clear(); sessionStorage.clear(); {'localStorage.setItem(' + repr('amz.dev') + ', ' + repr(DEV) + ')' if dev else ''}")
    pg.goto(BASE + page + q, wait_until='commit')
    seq = []
    for _ in range(40):
        try: seq.append(pg.evaluate(SNAP))
        except Exception: seq.append(None)
        pg.wait_for_timeout(80)
    c.close(); return [x for x in seq if x]
with sync_playwright() as p:
    b = p.chromium.launch()
    for page in ('clock.html', 'index.html'):
        seq = run(b, page)
        leak = [s for s in seq if s[2] and not s[0] and not s[1]]
        ok(f'{page}: ผูกรหัสแล้ว + app-lock.js โหลดช้า — ไม่เห็นหน้าเข้าสู่ระบบก่อนหน้าใส่รหัส', not leak and any(s[1] for s in seq), seq[:6])
        ok(f'{page}: หน้าใส่รหัสขึ้นแล้ว เอาพื้นปิดจอออก', seq[-1][1] and not seq[-1][0], seq[-1])
        seq = run(b, page, dev=False, slow=False)
        ok(f'{page}: ยังไม่ผูกรหัส = ไม่ปิดจอ (เข้าด้วยชื่อผู้ใช้ + PIN ตามเดิม)', not any(s[0] for s in seq), seq[-1])
        seq = run(b, page, q='', slow=False)
        ok(f'{page}: เปิดในเบราว์เซอร์ปกติ = ไม่ปิดจอ', not any(s[0] for s in seq), seq[-1])
        seq = run(b, page, q='?app=1&from=owner', slow=False)
        ok(f'{page}: เปิดจากแอป Owner = ไม่ปิดจอ', not any(s[0] for s in seq), seq[-1])
    b.close()
ok('ไม่มี error ในหน้า', not ERR, ERR[:3])
print(f'ผ่าน {sum(R)} / {len(R)}')
raise SystemExit(0 if all(R) else 1)
