# หน้า Accounting › Monthly P&L (js/pnl-month.js) ในหลังร้านจริง — mock หลังร้าน tests/hr/mock.py (:8798) + finance-api จำลอง
# ตรวจ: เมนูย่อยขึ้นสำหรับ Owner · โหลดข้อมูล · ทุกสาขา/สาขาเดียว · ช่องกรอก · บันทึกส่งค่าที่กรอก · ปิดเดือนส่ง snapshot · มือถือไม่ล้นจอ
import json
from playwright.sync_api import sync_playwright
SUPA = 'https://ytxbnqosenolojifeikf.supabase.co/functions/v1/'
R = []; ERR = []; POSTS = []
def ok(n, c, x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ') + n, '' if c else x)

FIX = {
  'month': '2026-11', 'current': False, 'past': True, 'vat_registered': False,
  'manual_codes': ['5201', '5202', '5301', '5302', '5303'], 'system_groups': ['salary', 'cogs', 'franchise', 'amort'],
  'finance': [
    {'branch_code': 'B0001', 'department': 'MGR Shop', 'account_code': '5301', 'account_name': 'ค่าไฟฟ้า', 'pnl_group': 'occupancy', 'state': 'posted', 'amount': 3000, 'n': 1},
    {'branch_code': 'B0001', 'department': 'MGR Shop', 'account_code': '5602', 'account_name': 'วัสดุสิ้นเปลือง', 'pnl_group': 'operating', 'state': 'posted', 'amount': 400, 'n': 1},
    {'branch_code': 'B0001', 'department': 'MGR Shop', 'account_code': '5501', 'account_name': 'การตลาดของร้าน', 'pnl_group': 'selling', 'state': 'pending', 'amount': 700, 'n': 1},
    {'branch_code': '', 'department': 'HR', 'account_code': '5602', 'account_name': 'วัสดุสิ้นเปลือง', 'pnl_group': 'operating', 'state': 'posted', 'amount': 900, 'n': 1},
  ],
  'unclassified': [{'document_number': 'EXP-202611-0005', 'branch_code': 'B0001', 'department': '', 'description': 'Vv', 'amount': 3738.32, 'account_code': ''}],
  'sales': [{'branch_code': 'B0001', 'days': 2, 'dates': ['2026-11-15', '2026-11-19'], 'cups': 400, 'cash': 8000, 'qr': 19280, 'card': 9066, 'delivery': 0, 'other': 0, 'over_short': 0, 'store': 36346}],
  'payroll': {'closed': 0, 'total': 0}, 'saved': [], 'prev_manual': [{'branch_code': 'B0001', 'manual': {'5201': 20000}}],
  'history': [{'month': '2026-10', 'branch_code': 'B0001', 'status': 'closed', 'totals': {'profit': 5000}}], 'drift': [],
}
def fin(r):
    req = r.request
    if req.method == 'OPTIONS': return r.fulfill(status=200, headers={'access-control-allow-origin': '*', 'access-control-allow-headers': '*'})
    if req.method == 'POST':
        body = json.loads(req.post_data or '{}'); POSTS.append(body)
        return r.fulfill(status=200, content_type='application/json', headers={'access-control-allow-origin': '*'}, body=json.dumps({'ok': True, 'data': {'ok': True}}))
    if 'action=pnl-month' in req.url:
        return r.fulfill(status=200, content_type='application/json', headers={'access-control-allow-origin': '*'}, body=json.dumps({'ok': True, 'data': FIX}))
    return r.fulfill(status=403, content_type='application/json', headers={'access-control-allow-origin': '*'}, body='{"ok":false,"error":"no"}')

def ctx(p, b, dev=None):
    c = b.new_context(**(p.devices[dev] if dev else {'viewport': {'width': 1366, 'height': 900}}), service_workers='block')
    c.route(SUPA + 'backoffice**', lambda r: r.fulfill(response=r.fetch(url=r.request.url.replace(SUPA + 'backoffice', 'http://127.0.0.1:8798/functions/v1/backoffice'))))
    c.route('**/fonts.g*/**', lambda r: r.abort()); c.route(SUPA + 'hr-position-api**', lambda r: r.fulfill(status=200, body='{"ok":true,"positions":[]}'))
    c.route(SUPA + 'finance-api**', fin)
    pg = c.new_page(); pg.on('pageerror', lambda e: ERR.append(str(e)[:200])); return c, pg
def login(pg, tok, hash_):
    pg.goto('http://localhost:8767/css/app.css'); pg.evaluate(f"sessionStorage.setItem('amz.tok','{tok}')")
    pg.goto('http://localhost:8767/index.html' + hash_); pg.wait_for_timeout(3500)

with sync_playwright() as p:
    b = p.chromium.launch()
    c, pg = ctx(p, b); login(pg, 'tok_owner', '#acct/pnlm')
    pg.evaluate("S.month='2026-11'; S.branch=''; App.render()"); pg.wait_for_timeout(1500)
    # ---- หน้าการ์ด (ค่าเริ่มต้น) ----
    ok('การ์ด: แถบเดือน + กำไรรวม + การ์ดสาขา', pg.locator('.pnlc-months button').count() == 6 and pg.locator('.pnlc-hero').count() == 1 and pg.locator('.pnlc-card').count() >= 1, pg.inner_text('#view')[:300])
    pg.click('.pnlc-card .pnlc-tap'); pg.wait_for_timeout(500)
    ok('แตะการ์ด → กางรายการรายรับ/รายจ่าย', pg.locator('.pnlc-detail').count() == 1)
    pg.click('.pnlc-detail [data-a^="pnlmEntry:"].btn'); pg.wait_for_timeout(600)
    ok('ปุ่มกรอก → เปิดหน้ากรอก (sheet) ของสาขานั้น', pg.locator('.pnlc-sheet .pnlc-sec').count() == 1)
    ok('หน้ากรอก: ค่าไฟมีใบเบิกแล้ว → ล็อก ไม่มีช่อง', pg.locator('.pnlc-in[data-k="5301"]').count() == 0 and pg.locator('.pnlc-sec li.lock').count() == 1)
    pg.click('[data-prev^="B0001:5201"]'); pg.wait_for_timeout(200)
    ok('ปุ่ม "เดือนก่อน … ใช้ค่านี้" เติมตัวเลข', pg.locator('.pnlc-in[data-k="5201"]').input_value() == '20,000')
    pg.fill('.pnlc-in[data-k="5302"]', 'abc'); pg.click('[data-x="save"]'); pg.wait_for_timeout(400)
    ok('ใส่ตัวอักษร → แจ้งเตือน ไม่บันทึก', 'ตัวเลขไม่ถูกต้อง' in pg.inner_text('#pnlc-err') and not [x for x in POSTS if x.get('action') == 'pnl.save'])
    pg.fill('.pnlc-in[data-k="5302"]', '650'); pg.fill('.pnlc-in[data-k="other"]', '1,200')
    ok('ยอดรวมในหัวสาขาคำนวณทันที', pg.inner_text('[data-sum="B0001"]') == '23,650', pg.inner_text('[data-sum="B0001"]'))
    pg.click('[data-x="save"]'); pg.wait_for_timeout(1000)
    sv0 = [x for x in POSTS if x.get('action') == 'pnl.save']
    ok('บันทึกจากหน้ากรอก → pnl.save ค่าถูกต้อง (ตัดลูกน้ำ)', sv0 and sv0[-1]['manual'] == {'5201': 20000, '5302': 650} and sv0[-1]['other_income'] == 1200, sv0)
    POSTS.clear()
    pg.evaluate("ACT.pnlmFull('')"); pg.wait_for_timeout(800)
    body = pg.inner_text('#view')
    ok('Owner: เปิด Accounting › Monthly P&L ได้', 'กำไรย้อนหลัง' in body, body[:300])
    ok('ทุกสาขา: แสดงหมวดรายรับ + เงินเดือน + Back Office', 'รายรับ' in body and '8 · Back Office' in body, body[:600])
    ok('แจ้งยอดขายยังไม่โอนจนกว่าจะปิดเดือน', 'ยังไม่โอนเข้างบ' in body)
    ok('แสดงรายการที่ยังไม่ระบุหมวด', 'EXP-202611-0005' in body)
    ok('ทุกสาขา: ไม่มีช่องกรอก', pg.locator('.pnlm-in').count() == 0)
    ok('ทุกสาขา: มีปุ่มเลือกสาขาเพื่อกรอกค่าเช่า/ค่าไฟ (หาเจอง่าย)', pg.locator('[data-a="pnlmBr:B0001"]').count() == 1 and 'กรอกค่าเช่า' in pg.inner_text('#view'))
    pg.click('[data-a="pnlmBr:B0001"]'); pg.wait_for_timeout(800)
    ok('กดปุ่มสาขา → เข้าหน้าสาขานั้น มีช่องกรอก', pg.evaluate('S.branch') == 'B0001' and pg.locator('.pnlm-in').count() > 0)
    ok('สาขาเดียว: มีช่องกรอกค่าเช่า (ค่าเดือนก่อน) + รายได้อื่น', pg.locator('.pnlm-in[data-k="5201"]').input_value() == '20000' and pg.locator('.pnlm-in[data-k="other"]').count() == 1)
    ok('ค่าไฟมาจาก Finance → ไม่มีช่องกรอกค่าไฟ', pg.locator('.pnlm-in[data-k="5301"]').count() == 0 and 'ค่าไฟฟ้า' in pg.inner_text('#view'))
    pg.fill('.pnlm-in[data-k="other"]', '500'); pg.click('[data-a="pnlmSave"]'); pg.wait_for_timeout(1200)
    sv = [x for x in POSTS if x.get('action') == 'pnl.save']
    ok('บันทึก → ส่ง pnl.save พร้อมค่าที่กรอก', sv and sv[-1]['manual'].get('5201') == 20000 and sv[-1]['other_income'] == 500 and sv[-1]['branch_code'] == 'B0001', sv)
    pg.click('[data-a="pnlmClose"]'); pg.wait_for_timeout(1500)
    ok('งวดเงินเดือนยังไม่ปิด → ปิดเดือนไม่ได้', not [x for x in POSTS if x.get('action') == 'pnl.close'] and 'ยังไม่ปิด' in pg.inner_text('#toast'))
    pg.evaluate("S.t.payroll = S.t.employees.map(e => ({ id: '2026-11_' + e.id, period: '2026-11', empId: e.id, status: 'ปิดงวดแล้ว', base: 15000, absentDed: 0, lateDed: 0, otPay: 0, holPay: 0, allowance: 0, bonus: 0, employerSso: 750, branch: e.branch || '', branchSplit: '' })); S.rev++; App.render()")
    pg.wait_for_timeout(800)
    pg.click('[data-a="pnlmClose"]'); pg.wait_for_timeout(1500)
    btn = pg.locator('[data-a="pnlmClose"]')
    ok('ปิดเดือน: แตะครั้งแรกขอยืนยัน (ยังไม่ส่ง)', not [x for x in POSTS if x.get('action') == 'pnl.close'])
    if btn.count(): btn.click(); pg.wait_for_timeout(1500)
    cl = [x for x in POSTS if x.get('action') == 'pnl.close']
    ok('ยืนยันแล้ว → ส่ง pnl.close พร้อม snapshot + ยอดตรวจ', cl and cl[-1]['snapshot']['sales']['store_gross'] == 36346 and abs(cl[-1]['snapshot']['finance_deduct'] - 3400) < 0.01 and len(cl[-1]['snapshot']['lines']) > 3, cl[-1] if cl else POSTS)
    c.close()
    c, pg = ctx(p, b, 'iPhone 13'); login(pg, 'tok_owner', '#acct/pnlm')
    pg.evaluate("S.month='2026-11'; S.branch=''; App.render()"); pg.wait_for_timeout(1500)
    wide = "document.documentElement.scrollWidth <= window.innerWidth + 1"
    ok('มือถือ: หน้าการ์ดไม่ล้นจอ', pg.evaluate(wide), pg.evaluate("[document.documentElement.scrollWidth, window.innerWidth]"))
    pg.click('.pnlc-card .pnlc-tap'); pg.wait_for_timeout(400); pg.click('.pnlc-detail [data-a^="pnlmEntry:"].btn'); pg.wait_for_timeout(500)
    ok('มือถือ: หน้ากรอกไม่ล้นจอ ช่องกรอกสูงพอแตะ', pg.evaluate(wide) and pg.evaluate("document.querySelector('.pnlc-in').getBoundingClientRect().height >= 40"))
    pg.screenshot(path='/tmp/pnlc_sheet.png')
    pg.evaluate("closeSheet(); ACT.pnlmFull('B0001')"); pg.wait_for_timeout(600)
    ok('มือถือ: งบเต็มไม่ล้นจอ', pg.evaluate(wide))
    c.close()
    c, pg = ctx(p, b); login(pg, 'tok_mgrhr', '#acct/pnlm'); pg.wait_for_timeout(500)
    ok('Manager: ไม่เห็นเมนู Monthly P&L', 'กำไรย้อนหลัง' not in pg.inner_text('body'))
    c.close()
    ok('ไม่มี error', not ERR, ERR)
print(f'ผ่าน {sum(R)} / {len(R)}')
