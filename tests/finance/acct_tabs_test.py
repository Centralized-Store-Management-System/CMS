# Accounting ในหลังร้าน: ถอดแท็บ Expenses + P&L เดิม (12 ธ.ค. 2569 · เจ้าของร้าน: รายจ่ายวิ่งผ่าน Finance แล้ว)
# เหลือ Daily Sales (+ Monthly P&L สำหรับ Owner) · ลิงก์จาก Today/Dashboard ไป Monthly P&L · ไม่มีปุ่มบันทึกรายจ่ายที่ไหนในหลังร้าน
from playwright.sync_api import sync_playwright
SUPA = 'https://ytxbnqosenolojifeikf.supabase.co/functions/v1/'
R = []; ERR = []
def ok(n, c, x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ') + n, '' if c else x)
src = {f: open(f, encoding='utf-8').read() for f in ['js/mod-acct.js', 'js/report-export.js', 'js/mod-today.js', 'js/mod-dash.js']}
ok('ไม่มีโค้ดหน้าบันทึกรายจ่ายหลังร้าน', not any(k in src['js/mod-acct.js'] for k in ['pExp', 'openExp', 'syncExpenseToFinance', "label: 'Expenses'"]))
ok('ไม่มีรายงาน export ของแท็บที่ถอด', "R['acct/exp']" not in src['js/report-export.js'])
ok('ลิงก์กำไรขาดทุนชี้ Monthly P&L', '#acct/pnl"' not in src['js/mod-dash.js'] and "#acct/pnl'" not in src['js/mod-today.js'])
def run(tok, dev=None):
    with sync_playwright() as p:
        b = p.chromium.launch()
        c = b.new_context(**(p.devices[dev] if dev else {'viewport': {'width': 1366, 'height': 900}}), service_workers='block')
        c.route(SUPA + 'backoffice**', lambda r: r.fulfill(response=r.fetch(url=r.request.url.replace(SUPA + 'backoffice', 'http://127.0.0.1:8798/functions/v1/backoffice'))))
        c.route('**/fonts.g*/**', lambda r: r.abort()); c.route('**/cdnjs.cloudflare.com/**', lambda r: r.abort())
        c.route(SUPA + '**', lambda r: r.fulfill(status=200, content_type='application/json', headers={'access-control-allow-origin': '*'}, body='{"ok":true,"data":{}}') if 'backoffice' not in r.request.url else r.fallback())
        pg = c.new_page(); pg.on('pageerror', lambda e: ERR.append(str(e)[:200]))
        pg.goto('http://localhost:8767/css/app.css'); pg.evaluate(f"sessionStorage.setItem('amz.tok','{tok}')")
        pg.goto('http://localhost:8767/index.html#acct/sales'); pg.wait_for_timeout(3500)
        subs = pg.evaluate("(MODS.find(m=>m.key==='acct')||{subs:[]}).subs.map(s=>s.key)")
        tabs = pg.evaluate("[...document.querySelectorAll('a,button')].map(a=>a.textContent.trim()).filter(t=>/^(Daily Sales|Expenses|P&L|Monthly P&L)$/.test(t))")
        txt = pg.inner_text('body')
        pg.goto('http://localhost:8767/index.html#acct/exp'); pg.wait_for_timeout(1200)
        bad = pg.locator('[data-a="newExp"]').count()
        r = (subs, tabs, txt, bad); c.close(); b.close(); return r
for tok, who, want in [('tok_owner', 'Owner', ['sales', 'pnlm']), ('tok_mgrhr', 'Manager', ['sales'])]:
    for dev in [None, 'iPhone 13']:
        subs, tabs, txt, bad = run(tok, dev); w = who + (' มือถือ' if dev else '')
        ok(f'{w}: แท็บ Accounting ที่เห็น = {want}', [t for t in tabs] == [{'sales': 'Daily Sales', 'pnlm': 'Monthly P&L'}[k] for k in want] or (who == 'Manager' and tabs in ([], ['Daily Sales'])), tabs)
        ok(f'{w}: ไม่เห็นแท็บ Expenses / P&L เดิม', 'Expenses' not in tabs and 'P&L' not in tabs, tabs)
        ok(f'{w}: เปิด #acct/exp เดิมไม่เจอฟอร์มบันทึกรายจ่าย', bad == 0)
ok('ไม่มี error', not ERR, ERR)
print(f'ผ่าน {sum(R)} / {len(R)}')
