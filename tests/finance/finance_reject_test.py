# 14 ธ.ค. 2569 (เจ้าของร้าน): "เพิ่ม Reject / ยกเลิก ใน Flow อนุมัติ · ปัจจุบันมีแต่ส่งกลับไปแก้ไข · มีผลกับทุกลำดับอนุมัติของ Finance ทุกหน้าจอ"
#  ทุกขั้นอนุมัติ = อนุมัติ · ส่งกลับ (แก้แล้วส่งใหม่) · ไม่อนุมัติ (ปิดเรื่องถาวร ต้องมีเหตุผล)
#  คำขอเบิก · เคลียร์ (Owner / ผู้ตรวจสุดท้าย) · เอกสาร/บิล · รับ-จ่ายเงิน · สมุดรายวัน · เงินเดือน (Finance ตรวจ) · แบบภาษี · ตัดจำหน่ายสินทรัพย์
# รัน: python3 tests/hr/mock.py (8798) + python3 -m http.server 8767 ที่ root repo
import json
from playwright.sync_api import sync_playwright
SUPA = 'https://ytxbnqosenolojifeikf.supabase.co/functions/v1/'
R = []; ERR = []; POSTS = []
def ok(n, c, x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ') + n, '' if c else x)
rd = lambda p: open(p, encoding='utf-8').read()
rj, idx, mig = rd('supabase/functions/finance-api/reject.ts'), rd('supabase/functions/finance-api/index.ts'), rd('supabase/migrations/20261214_finance_reject.sql')
assets, pay, tax, flow = rd('supabase/functions/finance-api/assets.ts'), rd('supabase/functions/finance-api/payroll.ts'), rd('supabase/functions/finance-api/tax.ts'), rd('supabase/functions/finance-api/expense-flow.ts')

# ---------- เซิร์ฟเวอร์ ----------
for act, fn in [('document.reject', 'rejectDocument'), ('expense-clearance.reject', 'rejectClearance'), ('journal.reject-final', 'rejectJournalFinal'), ('tax.reject', 'rejectFiling')]:
    ok(f'API {act} ลงทะเบียนแล้ว', f'"{act}": RJ.{fn}' in idx)
ok('ไม่อนุมัติต้องมีเหตุผล (≥ 3 ตัวอักษร)', 'note.length < 3) fail(400, "กรุณาระบุเหตุผลที่ไม่อนุมัติ")' in rj)
ok('ทุกจุดบันทึก approval_events "rejected" + audit "reject"', rj.count('"rejected", note, rid)') >= 5 and rj.count('audit(tx, u, "reject"') == 4)
ok('เอกสาร: เฉพาะที่รออนุมัติ → voided + เหตุผลขึ้นต้น "ไม่อนุมัติ:" (รายงานทุกหน้าไม่นับเอกสารยกเลิกอยู่แล้ว)', 'r.status !== "pending_review") fail(409' in rj and "status = 'voided'" in rj and 'REJECT_PREFIX = "ไม่อนุมัติ: "' in rj)
ok('เคลียร์: ขั้นตรวจเคลียร์ = Finance Controller / Owner · ขั้นปิดงาน = Owner + แยกหน้าที่ (15 ธ.ค. 2569)', 'c.status === "pending_owner_review") await needClearanceChecker(tx, u, [c.submitted_by])' in rj and 'needOwner(u)' in rj and 'closeBlocked(u, c)' in rj)
ok('เคลียร์ไม่อนุมัติ: ไม่ลงบัญชี · เอกสาร voided · ยกเลิก 50 ทวิ ที่ออกไว้ · แจ้งยอดที่ต้องคืน', "status = 'rejected'" in rj and 'update finance.wht_certificates set status = \'voided\'' in rj and 'refund_due' in rj and 'postEntry' not in rj)
ok('Finance Controller (verifier) ไม่อนุมัติคำขอ/เคลียร์ได้ (ไม่จำกัดรายการเขียนแล้ว · ตรวจในฟังก์ชัน · 16 ธ.ค. 2569)', '"expense-clearance.reject": ' in idx and 'verifier: [' not in idx)
ok('สมุดรายวัน: ไม่อนุมัติแยกจาก "ส่งกลับ" (journal.reject เดิม = กลับเป็นร่าง)', "status = 'rejected'" in rj and '"journal.reject": J.rejectJournal' in idx)
ok('แบบภาษีที่ไม่อนุมัติ จัดทำใหม่ในงวดเดียวกันได้', '!["preparing", "rejected"].includes(ex.status)' in tax and "set status = 'preparing', return_amount" in tax)
ok('ตัดจำหน่ายสินทรัพย์: Finance ตรวจ / Owner อนุมัติ มี reject → สินทรัพย์กลับเป็นใช้งาน', assets.count('body.decision === "reject"') == 2 and 'rej ? "rejected" : "returned"' in assets)
ok('เงินเดือน: Finance ตรวจ มี reject → ชุดนี้ปิด HR ส่งชุดใหม่ได้ + HR เห็นเหตุผล', 'body.decision === "reject" ? "reject"' in pay and "status = 'rejected', checked_by = null" in pay and 'status: "rejected", reject_note' in pay)
ok('ฐานข้อมูล: สถานะ rejected ของเคลียร์ · สมุดรายวัน · แบบภาษี · ตัดจำหน่าย', mig.count(",'rejected']))") == 4)
ok('หน้าเบิก–เคลียร์: แยก "ไม่อนุมัติ" จาก "ยกเลิก" (ผู้เบิกยกเลิกเอง) + ปุ่มตามสิทธิ์ขั้นนั้น', 'rejected: stage === "cancelled" && r.last_doc_action === "rejected"' in flow and 'reject_request:' in flow and 'reject_clearance:' in flow)
for f, need in [('modules/finance/js/fin-pages-main.js', ['doc-reject', 'je-rejectfinal', "'pay-reject', r.id, 'ไม่อนุมัติ'"]), ('modules/finance/js/fin-pages-docs.js', ['reject-doc', '>ไม่อนุมัติ</button>`']),
                ('modules/finance/js/fin-pages-acct.js', ['reject-final']), ('modules/finance/js/fin-pages-tax.js', ["data-f=\"reject\"", "tax.reject"]),
                ('modules/finance/js/fin-pages-assets.js', ['checkrej', 'approverej']), ('modules/finance/js/fin-pages-paydocs.js', ['data-ck="reject"', "decision: 'reject'"])]:
    s = rd(f); ok('หน้าจอ ' + f.split('/')[-1] + ': มีปุ่มไม่อนุมัติ', all(x in s for x in need), [x for x in need if x not in s])

# ---------- UI (ตัวจำลอง Finance) ----------
H = {'access-control-allow-origin': '*'}
ST = {'stage': 'request_review', 'rejected': False}
def item():
    st = ST['stage']
    d = {'id': 'doc1', 'document_type': 'expense', 'document_number': 'EXP-202612-0014', 'document_date': '2026-12-14', 'status': 'voided' if ST['rejected'] else ('pending_review' if st == 'request_review' else 'approved'),
         'subtotal': 1000, 'vat_total': 0, 'wht_total': 0, 'grand_total': 1000, 'reference': 'HomePro', 'branch_code': 'B0001', 'department': '', 'created_by': 'u:S', 'created_by_name': 'Pae'}
    c = None if st == 'request_review' else {'id': 'c1', 'status': 'rejected' if ST['rejected'] else ('owner_approved' if st == 'verify' else 'pending_owner_review'), 'actual_paid_amount': 1000, 'actual_expense_amount': 1000, 'refund_amount': 0, 'payment_date': '2026-12-14', 'payment_method': 'cash', 'submitted_by': 'u:S'}
    acts = {k: False for k in ['edit_request', 'submit_request', 'attach_request', 'approve_request', 'return_request', 'reject_request', 'clear', 'approve_clearance', 'return_clearance', 'verify', 'verifier_return', 'reject_clearance', 'wht_create', 'wht_edit', 'tax_invoice_edit']}
    if not ST['rejected']:
        if st == 'request_review': acts.update(approve_request=True, return_request=True, reject_request=True)
        if st == 'clear_review': acts.update(approve_clearance=True, return_clearance=True, reject_clearance=True)
        if st == 'verify': acts.update(verify=True, verifier_return=True, reject_clearance=True)
    it = {'id': 'doc1', 'stage': 'cancelled' if ST['rejected'] else st, 'title': 'น้ำยาล้างพื้น', 'payee': 'HomePro', 'rejected': ST['rejected'], 'reject_note': 'ซื้อซ้ำกับรายการเดิม' if ST['rejected'] else None}
    return {'item': it, 'document': d, 'clearance': c, 'lines': [{'line_no': 1, 'description': 'น้ำยาล้างพื้น', 'line_total': 1000, 'vat_amount': 0, 'vat_rate': 0, 'wht_rate': 0, 'account_code': '5404'}],
            'files': [{'id': 'f1', 'file_category': 'payment_evidence', 'original_name': 'slip.jpg', 'size_bytes': 1000, 'stage': 'clearance'}] if c else [], 'events': [], 'actions': acts, 'pay_accounts': [], 'own': False, 'wht': []}
APPROVALS = {'documents': [{'id': 'd9', 'document_date': '2026-12-14', 'document_number': 'BIL-202612-0003', 'document_type': 'bill', 'branch_code': 'B0001', 'department': '', 'partner_name': 'ร้าน A', 'grand_total': 500, 'created_by': 'u:X'}],
  'payments': [{'id': 'p1', 'payment_date': '2026-12-14', 'payment_type': 'disbursement', 'document_number': 'BIL-202612-0001', 'method': 'cash', 'amount': 300, 'created_by': 'u:X'}], 'to_pay': [],
  'journals': [{'id': 'j1', 'journal_date': '2026-12-14', 'journal_number': 'JV-202612-00005', 'description': 'ปรับปรุง', 'total_debit': 100, 'created_by': 'u:X', 'source_type': 'manual', 'branch_code': '', 'department': ''}], 'filings': []}
FILINGS = [{'id': 'f1', 'form_code': 'PP30', 'tax_period': '2026-11', 'due_date': '2026-12-23', 'return_amount': 37.29, 'status': 'review', 'line_count': 3, 'totals': {'vat_output': 70, 'vat_input': 32.71}, 'prepared_by': 'u:X'}]
def fin(r):
    q = r.request
    if q.method == 'OPTIONS': return r.fulfill(status=200, headers={**H, 'access-control-allow-headers': '*'})
    J = lambda d: r.fulfill(status=200, content_type='application/json', headers=H, body=json.dumps({'ok': True, 'data': d}))
    if q.method == 'POST':
        b = json.loads(q.post_data or '{}'); POSTS.append(b)
        return J({'id': 'x', 'status': 'rejected'})
    if 'action=session' in q.url:
        caps = {'admin': True, 'approve': True, 'write': True, 'request': True, 'read': True, 'verify': True}
        return J({'company': {'name': 'PJD', 'environment': 'uat', 'vatRegistered': False}, 'actor': {'displayName': 'Owner', 'role': 'owner', 'ref': 'owner'}, 'capabilities': caps})
    if 'action=expense-flow-item' in q.url: return J(item())
    if 'action=approvals' in q.url: return J(APPROVALS)
    if 'action=filings' in q.url: return J({'items': FILINGS})
    if 'action=expense-flow' in q.url: return J({'counts': {'todo': 0}, 'items': []})
    return J({'items': []})
def ctx(p, b):
    c = b.new_context(viewport={'width': 1366, 'height': 900}, service_workers='block')
    c.route(SUPA + 'backoffice**', lambda r: r.fulfill(response=r.fetch(url=r.request.url.replace(SUPA + 'backoffice', 'http://127.0.0.1:8798/functions/v1/backoffice'))))
    c.route('**/fonts.g*/**', lambda r: r.abort()); c.route('**/cdnjs.cloudflare.com/**', lambda r: r.abort())
    c.route(SUPA + 'hr-position-api**', lambda r: r.fulfill(status=200, body='{"ok":true,"positions":[]}'))
    c.route(SUPA + 'finance-api**', fin)
    pg = c.new_page(); pg.on('pageerror', lambda e: ERR.append(str(e)[:200])); return c, pg
def go(pg, h):
    pg.goto('http://localhost:8767/css/app.css'); pg.evaluate("sessionStorage.setItem('amz.tok','tok_owner')")
    pg.goto('http://localhost:8767/index.html' + h); pg.wait_for_timeout(3500)
def last(action): return next((x for x in reversed(POSTS) if x.get('action') == action), None)
def answer(pg, text):
    pg.wait_for_selector('#fmAskOk', timeout=5000)
    msg = pg.inner_text('.fm-ask-msg')
    if text is not None: pg.fill('#fmAskIn', text)
    pg.click('#fmAskOk'); pg.wait_for_timeout(1000); return msg
with sync_playwright() as p:
    b = p.chromium.launch()
    # 1. คำขอเบิกรอ Owner อนุมัติ
    c, pg = ctx(p, b); go(pg, '#fin/expflow/doc1')
    btns = pg.locator('.ff-act .ff-btns button').all_inner_texts()
    ok('คำขอเบิก: ปุ่ม อนุมัติวงเงิน · ส่งกลับให้แก้ · ไม่อนุมัติ', btns == ['อนุมัติวงเงิน', 'ส่งกลับให้แก้', 'ไม่อนุมัติ'], btns)
    pg.click('[data-do=reject-request]'); pg.wait_for_selector('#fmAskOk')
    ok('ไม่อนุมัติ: ถามเหตุผล + บอกว่าปิดเรื่องถาวร ต่างจากส่งกลับ', 'ปิดเรื่องนี้ถาวร' in pg.inner_text('.fm-ask-msg') and 'ส่งกลับ' in pg.inner_text('.fm-ask-msg'))
    pg.click('#fmAskOk'); pg.wait_for_timeout(400)
    ok('ไม่กรอกเหตุผล → ไม่ส่ง', last('document.reject') is None)
    answer(pg, 'ซื้อซ้ำกับรายการเดิม')
    ok('ส่ง document.reject พร้อมเหตุผล', (last('document.reject') or {}).get('note') == 'ซื้อซ้ำกับรายการเดิม' and (last('document.reject') or {}).get('document_id') == 'doc1', last('document.reject'))
    c.close()
    # 2. Owner ตรวจเคลียร์ / ผู้ตรวจสุดท้าย
    for st, label in [('clear_review', 'Owner ตรวจเคลียร์'), ('verify', 'ผู้ตรวจสุดท้าย')]:
        ST['stage'] = st; c, pg = ctx(p, b); go(pg, '#fin/expflow/doc1')
        ok(f'{label}: มีปุ่มไม่อนุมัติ คู่กับส่งกลับให้แก้', pg.locator('[data-do=reject-clearance]').count() == 1 and 'ส่งกลับให้แก้' in pg.inner_text('.ff-act'))
        pg.click('[data-do=reject-clearance]'); answer(pg, 'ไม่ใช่ค่าใช้จ่ายของบริษัท')
        ok(f'{label}: ส่ง expense-clearance.reject', (last('expense-clearance.reject') or {}).get('clearance_id') == 'c1', last('expense-clearance.reject'))
        POSTS.clear(); c.close()
    # 3. รายการที่ไม่อนุมัติแล้ว
    ST.update(stage='clear_review', rejected=True); c, pg = ctx(p, b); go(pg, '#fin/expflow/doc1')
    t = pg.inner_text('#fmContent')
    ok('รายการที่ไม่อนุมัติ: ป้าย "ไม่อนุมัติ" + เหตุผล + แจ้งคืนเงินที่จ่ายไป', 'ไม่อนุมัติ — ปิดเรื่องแล้ว' in t and 'ซื้อซ้ำกับรายการเดิม' in t and 'ต้องคืนเงิน' in t and '1,000.00' in t, t[:300])
    ok('รายการที่ไม่อนุมัติ: ไม่มีปุ่มทำต่อ', pg.locator('[data-do]').count() == 0)
    c.close(); ST.update(rejected=False)
    # 4. หน้า รออนุมัติ
    c, pg = ctx(p, b); go(pg, '#fin/approvals')
    row = pg.locator('[data-act=doc-approve]').locator('xpath=ancestor::td').inner_text()
    ok('รออนุมัติ › เอกสาร: ไม่อนุมัติ · ส่งกลับ · อนุมัติ', 'ไม่อนุมัติ' in row and 'ส่งกลับ' in row and 'อนุมัติ' in row, row)
    ok('รออนุมัติ › รับ/จ่ายเงิน: ปุ่ม "ไม่อนุมัติ" (เดิม ปฏิเสธ)', pg.locator('[data-act=pay-reject]').inner_text() == 'ไม่อนุมัติ')
    ok('รออนุมัติ › สมุดรายวัน: ไม่อนุมัติ · ส่งกลับ · ลงบัญชี', pg.locator('[data-act=je-rejectfinal]').count() == 1 and pg.locator('[data-act=je-reject]').inner_text() == 'ส่งกลับ')
    pg.click('[data-act=doc-reject]'); answer(pg, 'ราคาสูงเกิน')
    ok('รออนุมัติ › เอกสาร ไม่อนุมัติ → document.reject', (last('document.reject') or {}).get('document_id') == 'd9')
    pg.click('[data-act=je-rejectfinal]'); answer(pg, 'บันทึกผิดบัญชี')
    ok('รออนุมัติ › สมุดรายวัน ไม่อนุมัติ → journal.reject-final', (last('journal.reject-final') or {}).get('journal_id') == 'j1')
    c.close()
    # 5. แบบภาษี
    c, pg = ctx(p, b); go(pg, '#fin/filings')
    ok('แบบภาษีรอตรวจ: ไม่อนุมัติ · ส่งกลับ · อนุมัติ', pg.locator('[data-f=reject]').count() == 1 and pg.locator('[data-f=return]').inner_text() == 'ส่งกลับ')
    pg.click('[data-f=reject]'); answer(pg, 'ยอดยังไม่ครบเดือน')
    ok('แบบภาษี ไม่อนุมัติ → tax.reject', (last('tax.reject') or {}).get('filing_id') == 'f1')
    c.close(); b.close()
ok('ไม่มี error ในหน้า', not ERR, ERR[:3])
print(f'ผ่าน {sum(R)} / {len(R)}')
raise SystemExit(0 if all(R) else 1)
