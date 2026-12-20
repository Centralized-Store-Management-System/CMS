# เปิด/รีเฟรช (F5) ที่ลิงก์ #fin ไม่เห็นหน้า Today แวบก่อนหน้า Finance (20 ธ.ค. 2569 · เจ้าของร้าน "แอบมีบัก ตอน F5" · HR Controller)
#  1. ระหว่างที่หน้าหลังร้านวาด Today ไปก่อน เนื้อหาต้องถูกซ่อน (html.fin-hold) จนวาด Finance แล้ว
#  2. วาด Finance แล้ว = เลิกซ่อน · ลิงก์อื่น (#today) ไม่ซ่อนเลย · ไม่มีสิทธิ์ Finance = เลิกซ่อนแสดงหน้าปกติ
# รัน: python3 tests/hr/mock.py (8798) + python3 -m http.server 8767 ที่ root repo
import json, re
from playwright.sync_api import sync_playwright
R = []; ERR = []
def ok(n, c, x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ') + n, '' if c else x)
SUPA = 'https://ytxbnqosenolojifeikf.supabase.co/functions/v1/'
BASE = 'http://localhost:8767/'
idx = open('index.html', encoding='utf-8').read()
ok('index.html โหลด fin-boot-hold.js ใน <head>', re.search(r'<script src="js/fin-boot-hold\.js\?v=[\d.]+"></script>[\s\S]*</head>', idx))
FIN_OK = [True]
def api(r):
    u = r.request.url
    if 'backoffice' in u: return r.fulfill(response=r.fetch(url=u.replace(SUPA + 'backoffice', 'http://127.0.0.1:8798/functions/v1/backoffice')))
    if 'finance-api' in u and 'action=session' in u:
        if not FIN_OK[0]: return r.fulfill(status=403, content_type='application/json', body=json.dumps({'ok': False, 'error': 'ไม่มีสิทธิ์'}))
        return r.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'actor': {'displayName': 'X', 'role': 'viewer', 'ref': 'u:F1', 'cmsRole': 'verifier'}, 'company': {'name': 'C'}, 'perms': []}))
    return r.fulfill(status=200, content_type='application/json', body='{"ok":true,"data":{}}')
SNAP = "() => [(typeof S !== 'undefined' && S.route && S.route.mod) || '-', document.documentElement.classList.contains('fin-hold'), (document.querySelector('#view') || {}).childElementCount || 0, document.querySelector('#view') ? getComputedStyle(document.querySelector('#view').firstElementChild || document.body).visibility : '']"
def watch(pg, n=40):
    out = []
    for _ in range(n):
        try: out.append(pg.evaluate(SNAP))
        except Exception: out.append(['err', False, 0, ''])
        pg.wait_for_timeout(100)
    return out
with sync_playwright() as p:
    b = p.chromium.launch()
    c = b.new_context(viewport={'width': 1366, 'height': 820}, service_workers='block')
    c.route(SUPA + '**', api); c.route('**/fonts.g*/**', lambda r: r.abort()); c.route('**/cdn*/**', lambda r: r.abort())
    pg = c.new_page(); pg.on('pageerror', lambda e: ERR.append(str(e)[:200]))
    pg.goto(BASE + 'css/app.css'); pg.evaluate("sessionStorage.setItem('amz.tok','tok_fin')")
    pg.goto(BASE + 'index.html?app=hr#fin'); pg.wait_for_timeout(4000)
    pg.reload(wait_until='commit'); seq = watch(pg)
    shown_today = [s for s in seq if s[0] not in ('fin', '-', 'err') and s[2] and not s[1]]
    ok('รีเฟรชที่ #fin: ไม่เห็นหน้าอื่น (Today) แวบก่อน Finance', not shown_today, seq[:12])
    ok('สุดท้ายอยู่หน้า Finance และเลิกซ่อนเนื้อหา', seq[-1][0] == 'fin' and not seq[-1][1], seq[-1])
    pg.goto(BASE + 'index.html?app=hr#today'); pg.reload(); pg.wait_for_timeout(1500)
    ok('ลิงก์อื่น (#today) ไม่ซ่อนเนื้อหา', not pg.evaluate("document.documentElement.classList.contains('fin-hold')"))
    c.close()
    # ไม่มีสิทธิ์ Finance: เลิกซ่อนแล้วแสดงหน้าปกติ (ไม่ค้างวงหมุน)
    FIN_OK[0] = False
    c = b.new_context(viewport={'width': 1366, 'height': 820}, service_workers='block')
    c.route(SUPA + '**', api); c.route('**/fonts.g*/**', lambda r: r.abort()); c.route('**/cdn*/**', lambda r: r.abort())
    pg = c.new_page(); pg.on('pageerror', lambda e: ERR.append(str(e)[:200]))
    pg.goto(BASE + 'css/app.css'); pg.evaluate("sessionStorage.setItem('amz.tok','tok_staff')")
    pg.goto(BASE + 'index.html#fin'); pg.wait_for_timeout(3000)
    ok('ไม่มีสิทธิ์ Finance: ไม่ค้างหน้าว่าง (เลิกซ่อนภายใน 3 วิ)', not pg.evaluate("document.documentElement.classList.contains('fin-hold')"))
    c.close(); b.close()
ok('ไม่มี error ในหน้า', not ERR, ERR[:3])
print(f'ผ่าน {sum(R)} / {len(R)}')
raise SystemExit(0 if all(R) else 1)
