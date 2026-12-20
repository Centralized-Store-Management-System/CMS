# Monthly P&L / Cost Insights: ได้ข้อผิดพลาด (403 ไม่มีสิทธิ์ / 500) ต้องไม่ยิง finance-api ซ้ำเองทุกครั้งที่วาดหน้า (20 ธ.ค. 2569)
# หลักฐานจริง 19 ธ.ค. 2569: แท็บเดียวยิง pnl-month 9,570 ครั้ง + cost-insights 840 ครั้งใน 2 ชม. (ได้ 403 วนไม่หยุด)
# ยังต้อง: แสดงข้อความ + ปุ่ม "ลองใหม่" · กดแล้วยิงใหม่ 1 ครั้ง · ได้ข้อมูลปกติแล้วหน้ายังทำงาน
import json
from playwright.sync_api import sync_playwright
SUPA = 'https://ytxbnqosenolojifeikf.supabase.co/functions/v1/'
R = []
def ok(n, c, x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ') + n, '' if c else x)

def run(hash_, action, status=403):
    N = {'n': 0}
    def fin(r):
        req = r.request
        if req.method == 'OPTIONS': return r.fulfill(status=200, headers={'access-control-allow-origin': '*', 'access-control-allow-headers': '*'})
        if 'action=' + action + '&' in req.url or req.url.endswith('action=' + action): N['n'] += 1
        r.fulfill(status=status, body=json.dumps({'ok': False, 'error': 'ไม่มีสิทธิ์'}), headers={'access-control-allow-origin': '*', 'content-type': 'application/json'})
    with sync_playwright() as p:
        b = p.chromium.launch(); c = b.new_context(viewport={'width': 1280, 'height': 800}, service_workers='block')
        c.route(SUPA + 'backoffice**', lambda r: r.fulfill(response=r.fetch(url=r.request.url.replace(SUPA + 'backoffice', 'http://127.0.0.1:8798/functions/v1/backoffice'))))
        c.route('**/fonts.g*/**', lambda r: r.abort()); c.route('**/cdnjs.cloudflare.com/**', lambda r: r.abort())
        c.route(SUPA + 'hr-position-api**', lambda r: r.fulfill(status=200, body='{"ok":true,"positions":[]}', headers={'access-control-allow-origin': '*'}))
        c.route(SUPA + 'finance-api**', fin)
        pg = c.new_page(); pg.goto('http://localhost:8767/css/app.css'); pg.evaluate("sessionStorage.setItem('amz.tok','tok_owner')")
        pg.goto('http://localhost:8767/index.html' + hash_); pg.wait_for_timeout(4000)
        first = N['n']
        # วาดหน้าใหม่หลายครั้ง (เหมือนข้อมูลอื่นโหลดเสร็จ / นาฬิกาเดิน) — ต้องไม่ยิงเพิ่ม
        for _ in range(5): pg.evaluate('App.render()'); pg.wait_for_timeout(300)
        pg.wait_for_timeout(1500)
        after = N['n']
        txt = pg.inner_text('body')
        btn = pg.locator('button:has-text("ลองใหม่")')
        has_btn = btn.count() > 0
        if has_btn: btn.first.click(); pg.wait_for_timeout(1500)
        retry = N['n']
        b.close()
    return first, after, has_btn, retry, 'ไม่มีสิทธิ์' in txt

for name, h, act in (('Monthly P&L', '#acct/pnlm', 'pnl-month'), ('Cost Insights', '#acct/insights', 'cost-insights')):
    for st in (403, 500):
        f, a, btn, rt, msg = run(h, act, st)
        ok(f'{name} {st}: โหลดครั้งแรกยิง 1 ครั้ง', f == 1, f)
        ok(f'{name} {st}: วาดหน้าใหม่ไม่ยิงซ้ำ', a == f, (f, a))
        ok(f'{name} {st}: แสดงข้อความ + ปุ่มลองใหม่', msg and btn, (msg, btn))
        ok(f'{name} {st}: กดลองใหม่ = ยิงใหม่ 1 ครั้ง', rt == a + 1, (a, rt))
print(f'ผ่าน {sum(R)} / {len(R)}')
import sys; sys.exit(0 if all(R) else 1)
