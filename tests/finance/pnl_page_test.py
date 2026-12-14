# หน้า Accounting › Monthly P&L + Payroll › ส่งเงินเดือนให้ Finance — ในหลังร้านจริง (mock หลังร้าน tests/hr/mock.py :8798 + finance-api จำลอง)
# กติกา 12 ธ.ค. 2569: รายรับจากปิดยอดรายวัน · รายจ่ายทั้งหมดจาก Finance หลังอนุมัติ · HR กดส่งเงินเดือน · Owner สร้างรายการสิ้นเดือน · ปิดเดือน
import json, copy
from playwright.sync_api import sync_playwright
SUPA = 'https://ytxbnqosenolojifeikf.supabase.co/functions/v1/'
R = []; ERR = []; POSTS = []
def ok(n, c, x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ') + n, '' if c else x)

def fx(row): return {'department': '', 'n': 1, 'source_type': 'document', **row}
BASE = {
  'month': '2026-11', 'current': False, 'past': True, 'vat_registered': False, 'manual_codes': [], 'system_groups': [],
  'finance': [
    fx({'branch_code': 'B0001', 'account_code': '5201', 'account_name': 'ค่าเช่าพื้นที่', 'pnl_group': 'occupancy', 'account_type': 'expense', 'state': 'posted', 'amount': 20000}),
    fx({'branch_code': 'B0001', 'account_code': '5301', 'account_name': 'ค่าไฟฟ้า', 'pnl_group': 'occupancy', 'account_type': 'expense', 'state': 'posted', 'amount': 3000}),
    fx({'branch_code': 'B0001', 'account_code': '5602', 'account_name': 'วัสดุสิ้นเปลือง', 'pnl_group': 'operating', 'account_type': 'expense', 'state': 'posted', 'amount': 400}),
    fx({'branch_code': 'B0001', 'account_code': '5501', 'account_name': 'การตลาดของร้าน', 'pnl_group': 'selling', 'account_type': 'expense', 'state': 'pending', 'amount': 700}),
    fx({'branch_code': '', 'department': 'HR', 'department_no': 'D04', 'account_code': '5904', 'account_name': 'เครื่องเขียน', 'pnl_group': 'operating', 'account_type': 'expense', 'state': 'posted', 'amount': 900}),
    fx({'branch_code': '', 'department': 'IT Advance', 'department_no': 'D05', 'account_code': '5303', 'account_name': 'อินเทอร์เน็ต', 'pnl_group': 'occupancy', 'account_type': 'expense', 'state': 'posted', 'amount': 1200}),
  ],
  'unclassified': [{'document_number': 'EXP-202611-0005', 'branch_code': 'B0001', 'department': '', 'description': 'Vv', 'amount': 3738.32, 'account_code': ''}],
  'sales': [{'branch_code': 'B0001', 'days': 30, 'dates': [], 'cups': 400, 'cash': 8000, 'qr': 19280, 'card': 9066, 'delivery': 0, 'other': 0, 'over_short': 0, 'store': 36346}],
  'payroll': {'closed': 3, 'total': 3, 'sent': 'not_sent'}, 'month_end': {},
  'recurring': [{'id': 'r1', 'active': True, 'document_id': 'd1', 'document_number': 'BIL-202610-0001', 'document_type': 'bill', 'branch_code': 'B0001', 'grand_total': 20000, 'reference': 'ค่าเช่า', 'codes': '5201', 'this_month': 'BIL-202611-0001|posted'}],
  'depts': {}, 'dept_names': {'D04': 'HR', 'D05': 'IT Advance'}, 'saved': [], 'prev_manual': [], 'history': [{'month': '2026-10', 'branch_code': 'B0001', 'status': 'closed', 'totals': {'profit': 5000}}], 'drift': [],
}
STATE = {'fix': copy.deepcopy(BASE), 'pay': {'month': '2026-11', 'closed': 3, 'total': 3, 'status': 'not_sent', 'entries': []}}
H = {'access-control-allow-origin': '*'}
EVID = {'month': '2026-11', 'status': 'pending', 'snapshot': True, 'sent_by': 'HR จอย', 'sent_at': '2026-12-01T03:00:00Z',
  'entries': [{'journal_number': 'JV-202611-00009', 'status': 'pending_review', 'branch_code': 'B0001', 'total': 30000}],
  'data': {'people': [{'empId': 'E1', 'code': 'E001', 'name': 'สมชาย ใจดี', 'position': 'บาริสต้า', 'branch': 'B0001', 'workDays': 22, 'workMin': 10560, 'lateMin': 5, 'otMin': 60, 'absent': 0, 'unpaid': 0, 'paidLeave': 0}],
    'ot': [{'date': '2026-11-03', 'empId': 'E1', 'branch': 'B0001', 'startTime': '17:00', 'endTime': '18:00', 'minutes': 60, 'otOk': 60, 'status': 'อนุมัติ', 'reason': 'ปิดร้าน', 'decidedBy': 'Mgr แนน', 'decidedAt': '2026-11-04T09:00:00Z'}],
    'leaves': [], 'fixes': [], 'attendance': [{'date': '2026-11-03', 'empId': 'E1', 'branch': 'B0001', 'inTime': '08:00', 'outTime': '18:00', 'workMin': 540, 'lateMin': 0, 'otMin': 60, 'otOk': 60, 'otStatus': 'อนุมัติ', 'decidedBy': 'Mgr แนน'}],
    'units': [{'branch_code': 'B0001', 'total': 30000}]}}
def fin(r):
    req = r.request
    if req.method == 'OPTIONS': return r.fulfill(status=200, headers={**H, 'access-control-allow-headers': '*'})
    if req.method == 'POST':
        body = json.loads(req.post_data or '{}')
        if 'action=payroll.send' in req.url: body['action'] = 'payroll.send'
        POSTS.append(body)
        data = {'ok': True}
        if body.get('action') == 'payroll.send':
            STATE['pay'] = {**STATE['pay'], 'status': 'pending', 'entries': [{'journal_number': 'JV-202611-00009', 'status': 'pending_review', 'branch_code': 'B0001', 'total': 30000}]}
            data = {'month': '2026-11', 'status': 'pending', 'entries': STATE['pay']['entries'], 'total': 30000}
        if body.get('action') == 'month-end.create': data = {'month': '2026-11', 'created': 3, 'skipped': []}
        if body.get('action') == 'payroll.check': EVID['status'] = 'checked' if body.get('decision') == 'ok' else 'returned'; data = {'status': EVID['status']}
        return r.fulfill(status=200, content_type='application/json', headers=H, body=json.dumps({'ok': True, 'data': data}))
    if 'action=payroll-status' in req.url: return r.fulfill(status=200, content_type='application/json', headers=H, body=json.dumps({'ok': True, 'data': STATE['pay']}))
    if 'action=payroll-evidence' in req.url: return r.fulfill(status=200, content_type='application/json', headers=H, body=json.dumps({'ok': True, 'data': EVID}))
    if 'action=session' in req.url: return r.fulfill(status=200, content_type='application/json', headers=H, body=json.dumps({'ok': True, 'data': {'company': {'name': 'PJD', 'environment': 'production'}, 'me': {'displayName': 'บัญชี', 'role': 'accountant'}, 'actor': {'displayName': 'บัญชี', 'role': STATE.get('role', 'accountant'), 'ref': 'u:acc'}, 'capabilities': {'approve': True}}}))
    if 'action=summary' in req.url or 'action=expense-flow' in req.url: return r.fulfill(status=200, content_type='application/json', headers=H, body=json.dumps({'ok': True, 'data': {}}))
    if 'action=pnl-month' in req.url: return r.fulfill(status=200, content_type='application/json', headers=H, body=json.dumps({'ok': True, 'data': STATE['fix']}))
    return r.fulfill(status=403, content_type='application/json', headers=H, body='{"ok":false,"error":"no"}')

def ctx(p, b, dev=None):
    c = b.new_context(**(p.devices[dev] if dev else {'viewport': {'width': 1366, 'height': 900}}), service_workers='block')
    c.route(SUPA + 'backoffice**', lambda r: r.fulfill(response=r.fetch(url=r.request.url.replace(SUPA + 'backoffice', 'http://127.0.0.1:8798/functions/v1/backoffice'))))
    c.route('**/fonts.g*/**', lambda r: r.abort()); c.route(SUPA + 'hr-position-api**', lambda r: r.fulfill(status=200, body='{"ok":true,"positions":[]}'))
    c.route('**/cdnjs.cloudflare.com/**', lambda r: r.abort())
    c.route(SUPA + 'finance-api**', fin)
    pg = c.new_page(); pg.on('pageerror', lambda e: ERR.append(str(e)[:200])); return c, pg
def login(pg, tok, hash_):
    pg.goto('http://localhost:8767/css/app.css'); pg.evaluate(f"sessionStorage.setItem('amz.tok','{tok}')")
    pg.goto('http://localhost:8767/index.html' + hash_); pg.wait_for_timeout(3500)
def show(pg):
    pg.evaluate("PNLM.P.full=false; PNLM.P.open=null; delete PNLM.P.data['2026-11']; S.month='2026-11'; S.branch=''; App.render()"); pg.wait_for_timeout(1200)

with sync_playwright() as p:
    b = p.chromium.launch()
    c, pg = ctx(p, b); login(pg, 'tok_owner', '#acct/pnlm'); show(pg)
    v = pg.inner_text('#view')
    ok('การ์ด: แถบเดือน + กำไรรวม + การ์ดสาขา', pg.locator('.pnlc-months button').count() == 6 and pg.locator('.pnlc-hero').count() == 1 and pg.locator('.pnlc-card').count() >= 1, v[:300])
    ok('ขั้นตอนปิดเดือน: เงินเดือน / รายการสิ้นเดือน / อนุมัติ', pg.locator('.pnlc-flow').count() >= 1 and 'รอ HR กดส่งให้ Finance' in v and 'รายการสิ้นเดือน' in v)
    ok('ไม่มีช่องกรอกเองแล้ว', pg.locator('.pnlc-in, .pnlm-in').count() == 0)
    ok('บิลประจำเดือนแสดงสถานะเดือนนี้', 'บิลประจำเดือน' in v and 'BIL-202611-0001' in v)
    ok('ยอดที่ยังไม่เข้า Finance แสดงเป็นประมาณการ', 'ยังไม่เข้า Finance' in v)
    ok('Back Office เป็นการ์ดแยก ไม่ปันเข้าสาขา', pg.locator('.pnlc-bo').count() == 1 and 'Back Office' in v and 'กำไรสาขารวม' in v and '×' not in v, v[:600])
    pg.click('.pnlc-bo .pnlc-tap'); pg.wait_for_timeout(400)
    bd = pg.inner_text('.pnlc-bo .pnlc-detail')
    ok('การ์ด Back Office: แยกแผนก HR / IT Advance', 'HR' in bd and 'IT Advance' in bd and pg.locator('.pnlc-bo .pnlc-dept').count() >= 2 and bd.index('IT Advance') < bd.index('D04 · HR'), bd[:300])
    pg.screenshot(path='/tmp/pnl_bo.png', full_page=True)
    pg.click('.pnlc-bo .pnlc-tap'); pg.wait_for_timeout(300)
    pg.click('.pnlc-card .pnlc-tap'); pg.wait_for_timeout(400)
    d = pg.inner_text('.pnlc-detail')
    ok('แตะการ์ด → รายจ่ายจาก Finance + ประมาณการ + รออนุมัติ แยกกัน', 'รายจ่าย (จาก Finance)' in d and 'ประมาณการ' in d and 'รออนุมัติ' in d, d[:400])
    ok('ปุ่มบันทึกค่าใช้จ่ายพาไป Finance', pg.locator('.pnlc-detail a[href="#fin/expflow"]').count() == 1)
    pg.click('[data-a="pnlmCloseAll"]'); pg.wait_for_timeout(500)
    ok('ปิดเดือนตอนยังไม่ครบ → บอกสิ่งที่ขาด ไม่ส่ง', not [x for x in POSTS if x.get('action') == 'pnl.close'] and 'ยังทำไม่ครบ' in pg.inner_text('#toast'))
    pg.click('[data-a="pnlmMonthEnd"]'); pg.wait_for_timeout(300)
    ok('สร้างรายการสิ้นเดือน: แตะครั้งแรกขอยืนยัน', not [x for x in POSTS if x.get('action') == 'month-end.create'])
    pg.click('[data-a="pnlmMonthEnd"]'); pg.wait_for_timeout(800)
    ok('ยืนยันแล้ว → month-end.create เดือนที่เลือก', [x for x in POSTS if x.get('action') == 'month-end.create' and x.get('month') == '2026-11'])
    # ทุกอย่างอนุมัติแล้ว → ปิดเดือนได้
    STATE['fix']['payroll'] = {'closed': 3, 'total': 3, 'sent': 'posted'}
    STATE['fix']['month_end'] = {'B0001': {'stock': 'posted', 'amort': 'posted', 'sales': 'posted'}}
    STATE['fix']['finance'] = [x for x in STATE['fix']['finance'] if x['state'] != 'pending'] + [fx({'branch_code': 'B0001', 'account_code': '5101', 'account_name': 'เงินเดือนพื้นฐาน', 'pnl_group': 'salary', 'account_type': 'expense', 'state': 'posted', 'amount': 30000, 'source_type': 'payroll'})]
    STATE['fix']['unclassified'] = []
    show(pg)
    ok('ครบแล้ว: ขั้นตอนเป็นเครื่องหมายถูก', pg.locator('.pnlc-flow li.ok').count() >= 3, pg.inner_text('#view')[:500])
    pg.click('[data-a="pnlmCloseAll"]'); pg.wait_for_timeout(800)
    btn = pg.locator('[data-a="pnlmCloseAll"]')
    if btn.count(): btn.click(); pg.wait_for_timeout(1200)
    cl = [x for x in POSTS if x.get('action') == 'pnl.close']
    br = [x for x in cl if x.get('branch_code') == 'B0001']; bo = [x for x in cl if x.get('back_office') is True]
    ok('ปิดเดือน → pnl.close พร้อม snapshot (ไม่มีบรรทัดประมาณการ) + ยอดตรวจ', br and br[-1]['snapshot']['sales']['store_gross'] == 36346
       and not any(l.get('est') for l in br[-1]['snapshot']['lines']) and abs(br[-1]['snapshot']['finance_deduct'] - 53400) < 0.01, br[-1] if br else POSTS[-3:])
    ok('ปิดเดือน Back Office ด้วย (แยกแผนกใน snapshot)', bo and 'branch_code' not in bo[-1] and all(l.get('dept') for l in bo[-1]['snapshot']['lines'] if l['group'] == 'bo')
       and abs(bo[-1]['snapshot']['finance_deduct'] - 2100) < 0.01, bo[-1] if bo else cl)
    show(pg)
    ok('Export: แถบ Excel / PDF ขึ้นในหน้านี้', pg.locator('#rx-bar [data-rx="xlsx"]').count() == 1 and pg.locator('#rx-bar [data-rx="pdf"]').count() == 1)
    rep = pg.evaluate("JSON.stringify(ReportExport.R['acct/pnlm']('2026-11').sheets.map(s=>s.name))")
    ok('Export: แผ่นสรุปตามหมวด + รายการตามรหัส', 'สรุปตามหมวด' in rep and 'รายการ' in rep, rep)
    with pg.expect_popup() as pop: pg.click('#rx-bar [data-rx="pdf"]')
    pdfpg = pop.value; pdfpg.wait_for_timeout(600)
    ok('PDF: เปิดเอกสารงบกำไรขาดทุนแบบทางการ', 'งบกำไรขาดทุนรายเดือน' in pdfpg.inner_text('body'), pdfpg.inner_text('body')[:200])
    pdfpg.close()
    c.close()
    # ---- มือถือ ----
    STATE['fix'] = copy.deepcopy(BASE)
    c, pg = ctx(p, b, 'iPhone 13'); login(pg, 'tok_owner', '#acct/pnlm'); show(pg)
    wide = "document.documentElement.scrollWidth <= window.innerWidth + 1"
    ok('มือถือ: หน้าการ์ดไม่ล้นจอ', pg.evaluate(wide), pg.evaluate("[document.documentElement.scrollWidth, window.innerWidth]"))
    pg.click('.pnlc-card .pnlc-tap'); pg.wait_for_timeout(400)
    ok('มือถือ: กางรายการไม่ล้นจอ', pg.evaluate(wide))
    pg.screenshot(path='/tmp/pnlc_flow.png', full_page=True)
    pg.evaluate("ACT.pnlmFull('B0001')"); pg.wait_for_timeout(600)
    ok('มือถือ: งบเต็มไม่ล้นจอ', pg.evaluate(wide))
    c.close()
    # ---- HR: ส่งเงินเดือนให้ Finance ----
    c, pg = ctx(p, b); login(pg, 'tok_hr', '#pay')
    pg.evaluate("S.month='2026-11'; App.render()"); pg.wait_for_timeout(1500)
    ok('Payroll: HR เห็นกล่องส่งเงินเดือนให้ Finance', pg.locator('.pf-box').count() == 1 and 'ยังไม่ส่ง Finance' in pg.inner_text('.pf-box'), pg.inner_text('#view')[:300])
    pg.click('[data-a="pfSend"]'); pg.wait_for_timeout(300)
    ok('ส่ง: แตะครั้งแรกขอยืนยัน', not [x for x in POSTS if x.get('action') == 'payroll.send'])
    pg.click('[data-a="pfSend"]'); pg.wait_for_timeout(1500)
    ok('ยืนยัน → payroll.send เดือนที่เลือก (ไม่ส่งตัวเลขจากหน้าเว็บ)', [x for x in POSTS if x.get('action') == 'payroll.send' and x.get('month') == '2026-11' and set(x.keys()) <= {'action', 'month'}])
    ok('หลังส่ง: สถานะรอ Finance ตรวจ + เลขที่รายการ', 'รอ Finance ตรวจ' in pg.inner_text('.pf-box') and 'JV-202611-00009' in pg.inner_text('.pf-box'), pg.inner_text('.pf-box'))
    ok('Payroll: ปุ่ม PDF / Excel เอกสารประกอบ', pg.locator('[data-a="pfDoc:pdf"]').count() == 1 and pg.locator('[data-a="pfDoc:xlsx"]').count() == 1)
    with pg.expect_popup() as pop: pg.click('[data-a="pfDoc:pdf"]')
    d = pop.value; d.wait_for_timeout(700); t = d.inner_text('body')
    ok('PDF เอกสารประกอบ: หัวเรื่อง + OT + ผู้อนุมัติ + ลงเวลารายวัน + ช่องเซ็น', all(k in t for k in ['เอกสารประกอบการจ่ายเงินเดือน', 'คำขอ OT และผู้อนุมัติ', 'Mgr แนน', 'บันทึกลงเวลารายวัน', 'ผู้ตรวจสอบ (Finance)']), t[:500])
    ok('PDF เอกสารประกอบ: บอกว่าเป็นสำเนาที่ HR ส่ง', 'HR จอย' in t)
    d.screenshot(path='/tmp/paydoc_pdf.png', full_page=True); d.close()
    c.close()
    # ---- Finance › เอกสารประกอบเงินเดือน ----
    for dev in [None, 'iPhone 13']:
        c, pg = ctx(p, b, dev); login(pg, 'tok_owner', '#fin/paydocs'); pg.wait_for_timeout(2500)
        pg.evaluate("document.querySelector('#pdM') && (document.querySelector('#pdM').value='2026-11', document.querySelector('#pdM').dispatchEvent(new Event('change',{bubbles:true})))"); pg.wait_for_timeout(1200)
        v = pg.inner_text('#view')
        ok(f'Finance{" มือถือ" if dev else ""}: หน้าเอกสารประกอบ สถานะ + OT + ผู้อนุมัติ + เลขที่รายการ', 'เอกสารประกอบเงินเดือน' in v and 'รอ Finance ตรวจ' in v and 'Mgr แนน' in v and 'JV-202611-00009' in v, v[:600])
        ok(f'Finance{" มือถือ" if dev else ""}: ไม่ล้นจอ', pg.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"))
        if dev: pg.screenshot(path='/tmp/paydocs_fin_m.png', full_page=True)
        else:
            with pg.expect_popup() as pop: pg.click('[data-pd="pdf"]')
            ok('Finance: ปุ่ม PDF เปิดเอกสาร', 'เอกสารประกอบการจ่ายเงินเดือน' in pop.value.inner_text('body')); pop.value.close()
            # ขั้น Finance ตรวจ (14 ธ.ค. 2569): ฝ่ายบัญชีเห็นปุ่มตรวจ → ยืนยัน → payroll.check
            ok('Finance (บัญชี): เห็นปุ่ม "ตรวจแล้ว · ส่งให้ Owner" + "ตีกลับให้ HR"', pg.locator('[data-ck="ok"]').count() == 1 and pg.locator('[data-ck="return"]').count() == 1)
            pg.click('[data-ck="ok"]'); pg.wait_for_timeout(400)
            okb = pg.locator('.fm-modal .fm-btn-primary, .fm-dialog .fm-btn-primary, [data-ok]').last
            if okb.count(): okb.click()
            pg.wait_for_timeout(1200)
            ck = [x for x in POSTS if x.get('action') == 'payroll.check']
            ok('ตรวจแล้ว → ส่ง payroll.check (decision ok · เดือนที่เลือก)', ck and ck[-1].get('decision') == 'ok' and ck[-1].get('month') == '2026-11', POSTS[-2:])
            ok('หลังตรวจ: สถานะ "Finance ตรวจแล้ว · รอ Owner อนุมัติ"', 'Finance ตรวจแล้ว' in pg.inner_text('#view'), pg.inner_text('#view')[:300])
            EVID['status'] = 'pending'
        c.close()
    c, pg = ctx(p, b); login(pg, 'tok_staff', '#pay'); pg.wait_for_timeout(300)
    ok('Staff: ไม่เห็นกล่องส่งเงินเดือน', pg.locator('.pf-box').count() == 0)
    c.close()
    c, pg = ctx(p, b); login(pg, 'tok_mgrhr', '#acct/pnlm'); pg.wait_for_timeout(500)
    ok('Manager: ไม่เห็นเมนู Monthly P&L', pg.locator('.pnlc-hero').count() == 0)
    c.close()
    ok('ไม่มี error', not ERR, ERR)
print(f'ผ่าน {sum(R)} / {len(R)}')
