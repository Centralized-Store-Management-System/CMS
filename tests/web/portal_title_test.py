# 15 ธ.ค. 2569 (เจ้าของร้าน): เปิด Owner กับพนักงานสองแท็บแล้วแยกไม่ออก (ชื่อแท็บ "Café Amazon Back Office" เหมือนกัน)
#  1. ชื่อแท็บ: Owner = "Owner Portal · Administrator for Owner" · คนอื่น = "Staff Portal · Store Operations & Workforce"
#  2. ไม่มีคำว่า Café Amazon บนหน้าเว็บ (ชื่อแท็บ · ค่าเริ่มต้นชื่อร้าน · ป้ายต่างๆ) — คอมเมนต์ในโค้ดไม่นับ
# รัน: python3 tests/hr/mock.py (8798) + python3 -m http.server 8767 ที่ root repo
import glob, re
from playwright.sync_api import sync_playwright
R = []; ERR = []
def ok(n, c, x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ') + n, '' if c else x)

# ---------- ไม่มี Café Amazon ในข้อความที่แสดงผล ----------
PAT = re.compile(r'caf[eé]\s*amazon|amazon\s*caf[eé]', re.I)
bad = []
for f in glob.glob('*.html') + glob.glob('js/*.js') + glob.glob('modules/*/*.html') + glob.glob('modules/*/js/*.js') + glob.glob('*.webmanifest'):
    for i, line in enumerate(open(f, encoding='utf-8'), 1):
        s = line.strip()
        if s.startswith(('//', '/*', '*', '<!--')): continue
        code = re.sub(r'/\*.*?\*/', '', re.sub(r'(^|[^:])//.*$', r'\1', line))
        if PAT.search(code): bad.append(f'{f}:{i}')
ok('ไม่มีคำว่า Café Amazon ในหน้าเว็บ / สคริปต์ (นอกคอมเมนต์)', not bad, bad[:10])
idx, own, clk = (open(f, encoding='utf-8').read() for f in ('index.html', 'owner.html', 'clock.html'))
ok('index.html โหลด portal-title.js ต่อจาก alert.js', re.search(r'js/alert\.js\?v=[\d.]+"></script>\s*<script src="js/portal-title\.js\?v=', idx))
ok('แท็บ Owner app = Owner Portal · แอปลงเวลา = Staff Portal', '<title>Owner Portal · Administrator for Owner</title>' in own and '<title>Staff Portal · Time Clock</title>' in clk)
core = open('js/core.js', encoding='utf-8').read()
ok("ชื่อร้านค่าเริ่มต้น = Store Operations & Workforce", "shopName: 'Store Operations & Workforce'" in core)

# ---------- ชื่อแท็บตาม Role ----------
SUPA = 'https://ytxbnqosenolojifeikf.supabase.co/functions/v1/'
def page(b, tok):
    c = b.new_context(viewport={'width': 1366, 'height': 900}, service_workers='block')
    c.route(SUPA + 'backoffice**', lambda r: r.fulfill(response=r.fetch(url=r.request.url.replace(SUPA + 'backoffice', 'http://127.0.0.1:8798/functions/v1/backoffice'))))
    c.route('**/fonts.g*/**', lambda r: r.abort()); c.route('**/cdnjs.cloudflare.com/**', lambda r: r.abort())
    c.route(SUPA + '**', lambda r: r.fulfill(status=200, content_type='application/json', body='{"ok":true,"data":{}}') if 'backoffice' not in r.request.url else r.fallback())
    pg = c.new_page(); pg.on('pageerror', lambda e: ERR.append(str(e)[:200]))
    pg.goto('http://localhost:8767/css/app.css')
    if tok: pg.evaluate(f"sessionStorage.setItem('amz.tok','{tok}')")
    pg.goto('http://localhost:8767/index.html'); pg.wait_for_timeout(3500)
    return c, pg
with sync_playwright() as p:
    b = p.chromium.launch()
    c, pg = page(b, 'tok_owner'); t = pg.title(); s = pg.inner_text('#sb-shop')
    ok('Owner: แท็บ "Owner Portal · Administrator for Owner" + ใต้ชื่อระบบ Administrator for Owner', t.replace(re.match(r'^(\(\d+\) )?', t).group(0), '') == 'Owner Portal · Administrator for Owner' and s.startswith('Administrator for Owner'), (t, s))
    pg.evaluate("renderNav(App && App.cur || 'dash')"); pg.wait_for_timeout(200)
    ok('Owner: วาดเมนูซ้ำ ป้ายไม่ซ้อน', pg.inner_text('#sb-shop').count('Administrator for Owner') == 1, pg.inner_text('#sb-shop'))
    c.close()
    for tok, nm in (('tok_staff', 'Staff'), ('tok_hr', 'HR'), ('tok_admin', 'Admin')):
        c, pg = page(b, tok); t = pg.title()
        ok(f'{nm}: แท็บ "Staff Portal · Store Operations & Workforce" + ป้าย Staff Portal', t.endswith('Staff Portal · Store Operations & Workforce') and pg.inner_text('#sb-shop').startswith('Staff Portal'), (t, pg.inner_text('#sb-shop')))
        c.close()
    c, pg = page(b, None)
    ok('ยังไม่เข้าระบบ: แท็บ Store Operations & Workforce · ไม่มี Café Amazon', pg.title() == 'Store Operations & Workforce' and 'Amazon' not in pg.inner_text('body'), (pg.title(), pg.inner_text('body')[:200]))
    c.close(); b.close()
ok('ไม่มี error ในหน้า', not ERR, ERR[:3])
print(f'ผ่าน {sum(R)} / {len(R)}')
raise SystemExit(0 if all(R) else 1)
