# ยอดสมุดรายวัน = ผลต่อกำไรขาดทุน + จ่ายจริง/เงินคืน · ชื่อที่มาภาษาไทยครบ · เดือนที่ยังไม่ปิด · ตารางการ์ดบนมือถือ (18 ธ.ค. 2569 · เจ้าของร้าน)
# EXP-202612-0032: จ่าย 2,100 คืน 300 → เดบิต 2,100 แต่ค่าใช้จ่าย 1,800 — ภาพรวมเคยแสดง 2,100 + ที่มา "expense_clearance"
# รัน: python3 tests/hr/mock.py (8798) + python3 -m http.server 8767 ที่ root repo
import json, re, glob
from playwright.sync_api import sync_playwright
R = []; ERR = []
def ok(n, c, x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ') + n, '' if c else x)
rd = lambda p: open(p, encoding='utf-8').read()
core, main, acct = rd('modules/finance/js/fin-core.js'), rd('modules/finance/js/fin-pages-main.js'), rd('modules/finance/js/fin-pages-acct.js')
# ---------- ชื่อที่มาครบทุกชนิดที่เซิร์ฟเวอร์สร้าง ----------
srv = ''.join(rd(f) for f in glob.glob('supabase/functions/finance-api/*.ts'))
kinds = set(re.findall(r'source_type:\s*"([a-z_]+)"', srv)) | set(re.findall(r"source_type\s*=\s*'([a-z_]+)'", srv))
src_block = re.search(r'source: \{(.*?)\},\n', core, re.S).group(1)
keys = set(re.findall(r'([a-z_]+):\s*\'', src_block))
ok('ชื่อที่มา (L.source) ครบทุกชนิดที่ finance-api สร้าง', kinds and kinds <= keys, sorted(kinds - keys))
ok('มี เคลียร์ค่าใช้จ่าย · ยอดขาย · เงินเดือน · จ่ายเงินเดือน · ค่าเสื่อมราคา', all(k in keys for k in ['expense_clearance', 'sales', 'payroll', 'payroll_payment', 'depreciation']))
ok('เซิร์ฟเวอร์: ภาพรวม + สมุดรายวันส่ง pl_expense / pl_revenue / clr_paid / clr_refund (ไฟล์เดียว je-amounts.ts)',
   'jeAmountCols(sql)' in rd('supabase/functions/finance-api/reports.ts') and 'jeAmountCols(sql)' in rd('supabase/functions/finance-api/journals.ts'))
ok('สมุดรายวันที่ยังไม่ลงบัญชี (ร่าง/รอตรวจ) ใช้ยอดรวมเดิม', "x.status === 'posted' || x.status === 'reversed' ? F.jeAmount(x) : money(x.total_debit)" in acct)

SUPA = 'https://ytxbnqosenolojifeikf.supabase.co/functions/v1/'
H = {'access-control-allow-origin': '*'}
RECENT = [
  {'journal_number': 'JV-202612-00017', 'journal_date': '2026-12-17', 'description': 'เคลียร์ค่าใช้จ่าย EXP-202612-0032 (ใบเสร็จ 3 ใบ)', 'total_debit': 2100, 'source_type': 'expense_clearance', 'branch_code': 'B0001', 'pl_expense': 1800, 'pl_revenue': 0, 'clr_paid': 2100, 'clr_refund': 300},
  {'journal_number': 'JV-202612-00014', 'journal_date': '2026-12-17', 'description': 'เคลียร์ EXP-202612-0029', 'total_debit': 500, 'source_type': 'expense_clearance', 'branch_code': 'B0001', 'pl_expense': 467.29, 'pl_revenue': 0, 'clr_paid': 500, 'clr_refund': 0},
  {'journal_number': 'JV-202612-00011', 'journal_date': '2026-12-16', 'description': 'เคลียร์ EXP-202612-0022', 'total_debit': 5555, 'source_type': 'expense_clearance', 'branch_code': 'B0001', 'pl_expense': 5555, 'pl_revenue': 0, 'clr_paid': 5555, 'clr_refund': 0},
  {'journal_number': 'JV-202612-00009', 'journal_date': '2026-12-15', 'description': 'กลับรายการ', 'total_debit': 5000, 'source_type': 'reversal', 'branch_code': 'B0001', 'pl_expense': -5000, 'pl_revenue': 0, 'clr_paid': None, 'clr_refund': None},
  {'journal_number': 'JV-202611-00020', 'journal_date': '2026-11-30', 'description': 'ยอดขายเดือน พ.ย.', 'total_debit': 22000, 'source_type': 'sales', 'branch_code': 'B0001', 'pl_expense': 0, 'pl_revenue': 20500, 'clr_paid': None, 'clr_refund': None},
  {'journal_number': 'JV-202612-00003', 'journal_date': '2026-12-05', 'description': 'จ่ายเงินเดือน พ.ย.', 'total_debit': 21977.5, 'source_type': 'payroll_payment', 'branch_code': '', 'pl_expense': 0, 'pl_revenue': 0, 'clr_paid': None, 'clr_refund': None},
]
def fin(r):
    q = r.request
    if q.method == 'OPTIONS': return r.fulfill(status=200, headers={**H, 'access-control-allow-headers': '*'})
    J = lambda d: r.fulfill(status=200, content_type='application/json', headers=H, body=json.dumps({'ok': True, 'data': d}))
    if 'action=session' in q.url:
        return J({'company': {'name': 'PJD', 'environment': 'uat', 'vatRegistered': True}, 'actor': {'displayName': 'Authority_Pae', 'role': 'owner', 'ref': 'owner'},
                  'capabilities': {'admin': True, 'approve': True, 'write': True, 'request': True, 'read': True, 'verify': True}})
    if 'action=summary' in q.url:
        m = __import__('datetime').date.today().strftime('%Y-%m')
        return J({'kpi': {'revenue_mtd': 0, 'expense_mtd': 23111, 'profit_mtd': -23111, 'cash': 2410.51, 'ar': 0, 'ap': 0, 'vat_due': 1223.26, 'wht_due': 76.23},
                  'series': [{'month': '2026-10', 'revenue': 100, 'expense': 500}, {'month': '2026-11', 'revenue': 22000, 'expense': 18000}, {'month': m, 'revenue': 0, 'expense': 17000}],
                  'pending': {}, 'filings': [], 'recent': RECENT, 'setup': {'accounts': 60, 'periods': 12}})
    if 'action=journals' in q.url: return J({'items': [dict(x, id='j%d' % i, status='posted') for i, x in enumerate(RECENT)] + [{'id': 'jd', 'journal_number': 'JV-D', 'journal_date': '2026-12-18', 'description': 'ร่าง', 'total_debit': 999, 'source_type': 'manual', 'status': 'draft'}]})
    return J({'items': [], 'counts': {}})
def ctx(b, w):
    c = b.new_context(viewport={'width': w, 'height': 1000}, service_workers='block')
    c.route(SUPA + 'backoffice**', lambda r: r.fulfill(response=r.fetch(url=r.request.url.replace(SUPA + 'backoffice', 'http://127.0.0.1:8798/functions/v1/backoffice'))))
    c.route('**/fonts.g*/**', lambda r: r.abort()); c.route('**/cdnjs.cloudflare.com/**', lambda r: r.abort())
    c.route(SUPA + 'hr-position-api**', lambda r: r.fulfill(status=200, body='{"ok":true,"positions":[]}'))
    c.route(SUPA + 'finance-api**', fin)
    pg = c.new_page(); pg.on('pageerror', lambda e: ERR.append(str(e)[:200]))
    pg.goto('http://localhost:8767/css/app.css'); pg.evaluate("sessionStorage.setItem('amz.tok','tok_owner')")
    return c, pg
with sync_playwright() as p:
    b = p.chromium.launch()
    for w, name in [(1366, 'PC'), (390, 'มือถือ')]:
        c, pg = ctx(b, w); pg.goto('http://localhost:8767/index.html?from=owner#fin/dashboard'); pg.wait_for_timeout(4000)
        rows = pg.locator('.fm-panel:has(h2:text("รายการบัญชีล่าสุด")) tbody tr')
        t0 = rows.nth(0).inner_text() if rows.count() else ''
        ok(f'{name}: EXP-0032 แสดง 1,800.00 (ค่าใช้จ่าย) + "จ่าย 2,100.00 · คืน 300.00" ไม่ใช่ 2,100', '1,800.00' in t0 and 'จ่าย 2,100.00 · คืน 300.00' in t0 and 'ค่าใช้จ่าย' in t0, t0)
        ok(f'{name}: ที่มาเป็นภาษาไทย "เคลียร์ค่าใช้จ่าย" ไม่มีรหัสอังกฤษ', 'เคลียร์ค่าใช้จ่าย' in t0 and 'expense_clearance' not in pg.inner_text('.fm-panel:has(h2:text("รายการบัญชีล่าสุด"))'))
        alltxt = pg.inner_text('.fm-panel:has(h2:text("รายการบัญชีล่าสุด"))')
        ok(f'{name}: มี VAT (467.29 จ่าย 500) · กลับรายการ (ลดค่าใช้จ่าย) · ยอดขาย (รายได้) · จ่ายเงินเดือน (ไม่กระทบกำไรขาดทุน)',
           '467.29' in alltxt and 'จ่าย 500.00' in alltxt and 'ลดค่าใช้จ่าย' in alltxt and 'รายได้' in alltxt and '20,500.00' in alltxt and 'ไม่กระทบกำไรขาดทุน' in alltxt and '21,977.50' in alltxt)
        ok(f'{name}: ยอดตรงกับค่าใช้จ่ายเต็มจำนวน (5,555.00) ไม่ขึ้นบรรทัด "จ่าย" ซ้ำ', 'จ่าย 5,555.00' not in alltxt)
        ok(f'{name}: กราฟติดดาวเดือนนี้ + หมายเหตุ "ยังไม่ปิดเดือน"', 'ยังไม่ปิดเดือน' in pg.inner_text('.fm-chart-note') and '*' in pg.inner_text('.fm-bar-labels'))
        if w < 500:
            ok('มือถือ: รายการบัญชีล่าสุดเป็นการ์ด (ไม่มีหัวตาราง) ไม่ล้นจอ', pg.locator('.fm-panel:has(h2:text("รายการบัญชีล่าสุด")) table.cards').count() == 1
               and pg.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"))
            pg.locator('.fm-panel:has(h2:text("รายการบัญชีล่าสุด"))').screenshot(path='/tmp/je_mobile.png')
        else:
            ok('PC: ยังเป็นตาราง (มีหัวตาราง)', pg.locator('.fm-panel:has(h2:text("รายการบัญชีล่าสุด")) thead').is_visible())
        c.close()
    c, pg = ctx(b, 390); pg.goto('http://localhost:8767/index.html?from=owner#fin/journals'); pg.wait_for_timeout(4000)
    txt = pg.inner_text('#fmJList') if pg.locator('#fmJList').count() else ''
    ok('สมุดรายวัน: ยอดแบบเดียวกัน (1,800.00 · จ่าย 2,100.00 · คืน 300.00) + ร่างใช้ยอดรวมเดิม (999.00)', '1,800.00' in txt and 'คืน 300.00' in txt and '999.00' in txt, txt[:300])
    ok('สมุดรายวัน: ตัวกรองที่มามี "เคลียร์ค่าใช้จ่าย"', 'เคลียร์ค่าใช้จ่าย' in pg.inner_text('#fmJSrc'))
    c.close(); b.close()
ok('ไม่มี error ในหน้า', not ERR, ERR[:3])
print(f'ผ่าน {sum(R)} / {len(R)}'); raise SystemExit(0 if all(R) else 1)
