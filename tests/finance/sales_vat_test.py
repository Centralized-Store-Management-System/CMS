# 15 ธ.ค. 2569 (เจ้าของร้าน · ภ.พ.30 พ.ย. เป็นแค่ทดสอบระบบ)
#  1. ภาษีขายจากยอดขายหน้าร้าน (สมุดรายวันยอดขายสิ้นเดือน) ต้องขึ้นในรายงานภาษีขาย + ภ.พ.30
#     เดิม: ลง Cr 2100 ภาษีขายในบัญชี แต่ไม่มีแถวใน tax_transactions → แบบ ภ.พ.30 ขาดภาษีขายทั้งหมด
#  2. Owner ยกเลิกการอนุมัติแบบภาษีที่ "ยังไม่ได้ยื่น" ได้ (กลับรายการบัญชี ไม่ลบ) แล้วจัดทำใหม่
#  3. หน้าแบบภาษีเตือนเมื่อมีรายการภาษีลงบัญชีเพิ่มหลังจัดทำ/อนุมัติแบบ
# รัน: python3 tests/hr/mock.py (8798) + python3 -m http.server 8767 ที่ root repo
import json
from playwright.sync_api import sync_playwright
SUPA = 'https://ytxbnqosenolojifeikf.supabase.co/functions/v1/'
R = []; ERR = []; POSTS = []
def ok(n, c, x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ') + n, '' if c else x)
rd = lambda p: open(p, encoding='utf-8').read()
mig, tax, idx = rd('supabase/migrations/20261215_sales_output_vat.sql'), rd('supabase/functions/finance-api/tax.ts'), rd('supabase/functions/finance-api/index.ts')
ui = rd('modules/finance/js/fin-pages-tax.js')

# ---------- ฐานข้อมูล ----------
ok('รายการภาษีผูกสมุดรายวันได้ (ไม่มีเอกสาร) + ต้องมีอย่างใดอย่างหนึ่ง', 'alter column document_id drop not null' in mig and 'journal_entry_id uuid references finance.journal_entries' in mig and 'check (document_id is not null or journal_entry_id is not null)' in mig)
ok('กันซ้ำ: 1 สมุดรายวัน = ภาษีขาย 1 แถว', 'unique index if not exists tax_transactions_journal_uq' in mig and 'on conflict (journal_entry_id, tax_type)' in mig)
ok('ลงบัญชียอดขาย → สร้างภาษีขาย (ฐาน = บัญชีรายได้ · ภาษี = 2100) สถานะรอยื่น', "je.status = 'posted'" in mig and "a.system_key = 'vat_output'" in mig and "a.account_type = 'revenue'" in mig and "'PP30', 'reviewed'" in mig)
ok('ทำงานตอน commit (บรรทัดสมุดรายวันครบแล้ว) ทุกช่องทางที่ลงบัญชี', 'create constraint trigger trg_journal_entries_sales_vat' in mig and 'deferrable initially deferred' in mig)
ok('กลับรายการ/ไม่อนุมัติยอดขาย → ลบภาษีขายที่ยังไม่ได้อยู่ในแบบ', "'reversed'" in mig and 'delete from finance.tax_transactions where journal_entry_id = je.id' in mig and 'tax_filing_lines' in mig)
ok('ยอดขายที่ลงบัญชีไปแล้วถูกเติมย้อนหลัง', "select finance.sales_vat_sync(id) from finance.journal_entries where source_type = 'sales' and status = 'posted'" in mig)
ok('ฟังก์ชันปิดสิทธิ์ anon/authenticated + search_path ว่าง', mig.count("set search_path = ''") == 2 and 'revoke all on function finance.sales_vat_sync' in mig)

# ---------- เซิร์ฟเวอร์ ----------
ok('รายงานภาษี: left join เอกสาร + สมุดรายวัน (แถวยอดขายไม่หาย)', 'left join finance.documents d on d.id = t.document_id left join finance.journal_entries je on je.id = t.journal_entry_id' in tax)
ok('แถวยอดขาย: เลขที่/วันที่/สาขาจากสมุดรายวัน · ลูกค้า "ขายปลีก" · ใบกำกับอย่างย่อ', 'coalesce(d.document_number, je.journal_number)' in tax and 'coalesce(d.branch_code, je.branch_code' in tax and 'SALES_PARTY = "ขายปลีก (ลูกค้าทั่วไป)"' in tax and "then 'abbreviated'" in tax)
ok('ภ.พ.30 ใช้รายการภาษีชุดเดียวกับรายงาน (ภาษีขายจากยอดขายเข้าแบบ)', "tax_type in ('vat_output','vat_input')" in tax)
ok('API tax.cancel-approved ลงทะเบียน', '"tax.cancel-approved": T.cancelApprovedFiling' in idx)
ok('ยกเลิกการอนุมัติ: Owner เท่านั้น · ต้องมีเหตุผล · เฉพาะ approved (ยื่นแล้วห้าม)', 'u.role !== "owner") fail(403, "ยกเลิกการอนุมัติแบบภาษีได้เฉพาะ Owner")' in tax and 'กรุณาระบุเหตุผลที่ยกเลิกการอนุมัติ' in tax and 'f.status !== "approved"' in tax and 'ต้องยื่นแบบเพิ่มเติมที่กรมสรรพากร' in tax)
ok('ยกเลิกการอนุมัติ: กลับรายการบัญชีปิดภาษี (ไม่ลบ) · รายการภาษีกลับเป็นรอยื่น · แบบเป็นไม่อนุมัติ (จัดทำใหม่ได้)', 'reverseEntry(tx, u, f.journal_entry_id' in tax and "set status = 'reviewed' where status = 'filed'" in tax and "set status = 'rejected', journal_entry_id = null" in tax and 'audit(tx, u, "cancel_approved"' in tax)
ok('รายการแบบภาษีมีจำนวนรายการภาษีที่ยังไม่อยู่ในแบบ (late_count)', 'as late_count' in tax)

# ---------- UI ----------
H = {'access-control-allow-origin': '*'}
FILINGS = [{'id': 'f1', 'form_code': 'PP30', 'tax_period': '2026-11', 'due_date': '2026-12-23', 'return_amount': 22.47, 'status': 'approved', 'line_count': 1, 'late_count': 5,
            'totals': {'vat_output': 0, 'vat_input': 22.47, 'net': -22.47}, 'prepared_by': 'owner'}]
REPORT = {'period': '2026-11', 'items': [
    {'id': 't1', 'tax_type': 'vat_output', 'document_number': 'JV-202611-00010', 'document_date': '2026-11-30', 'reference': 'ยอดขายหน้าร้าน + เดลิเวอรี่ (ใบกำกับภาษีอย่างย่อ · สรุปจากปิดยอดรายวัน)', 'branch_code': 'B0001', 'department': '', 'partner_name': 'ขายปลีก (ลูกค้าทั่วไป)', 'tax_base': 33968.22, 'tax_rate': 7, 'tax_amount': 2377.78, 'status': 'reviewed', 'tax_invoice_type': 'abbreviated'}],
    'totals': {'sales_base': 33968.22, 'vat_output': 2377.78, 'purchase_base': 0, 'vat_input': 0, 'vat_net': 2377.78, 'pnd3': 0, 'pnd53': 0, 'wht_received': 0}}
def fin(r):
    q = r.request
    if q.method == 'OPTIONS': return r.fulfill(status=200, headers={**H, 'access-control-allow-headers': '*'})
    J = lambda d: r.fulfill(status=200, content_type='application/json', headers=H, body=json.dumps({'ok': True, 'data': d}))
    if q.method == 'POST':
        b = json.loads(q.post_data or '{}'); POSTS.append(b)
        return J({'id': 'f1', 'status': 'rejected', 'reversal_journal': 'JV-202611-00020'})
    if 'action=session' in q.url:
        caps = {'admin': True, 'approve': True, 'write': True, 'request': True, 'read': True, 'verify': True}
        return J({'company': {'name': 'PJD', 'environment': 'uat', 'vatRegistered': True}, 'actor': {'displayName': 'Owner', 'role': 'owner', 'ref': 'owner'}, 'capabilities': caps})
    if 'action=filings' in q.url: return J({'items': FILINGS})
    if 'action=tax-report' in q.url: return J(REPORT)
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
with sync_playwright() as p:
    b = p.chromium.launch()
    c, pg = ctx(p, b); go(pg, '#fin/vat')
    t = pg.inner_text('#fmV')
    ok('รายงานภาษีขาย: แถวยอดขายหน้าร้าน (ขายปลีก · อย่างย่อ) ภาษีขาย 2,377.78', 'ขายปลีก (ลูกค้าทั่วไป)' in t and '2,377.78' in t and '33,968.22' in t and 'JV-202611-00010' in t, t[:400])
    c.close()
    c, pg = ctx(p, b); go(pg, '#fin/filings')
    t = pg.inner_text('#fmContent')
    ok('แบบที่อนุมัติแล้ว: เตือนมีรายการภาษีใหม่ 5 รายการ → ยกเลิกการอนุมัติแล้วจัดทำใหม่', 'มีรายการภาษีใหม่ 5 รายการ' in t and 'ยกเลิกการอนุมัติแล้วจัดทำใหม่' in t, t[:500])
    ok('Owner: ปุ่ม "ยกเลิกการอนุมัติ" คู่กับ "บันทึกว่ายื่นแล้ว"', pg.locator('[data-f=unapprove]').count() == 1 and pg.locator('[data-f=filed]').count() == 1)
    pg.click('[data-f=unapprove]'); pg.wait_for_selector('#fmAskOk', timeout=5000)
    ok('ถามเหตุผล + บอกว่าใช้เมื่อยังไม่ได้ยื่น และกลับรายการบัญชีให้ (ไม่ลบ)', 'ยังไม่ได้ยื่น' in pg.inner_text('.fm-ask-msg') and 'ไม่ลบ' in pg.inner_text('.fm-ask-msg'))
    pg.click('#fmAskOk'); pg.wait_for_timeout(400)
    ok('ไม่กรอกเหตุผล → ไม่ส่ง', last('tax.cancel-approved') is None)
    pg.fill('#fmAskIn', 'ทดสอบระบบ ยังไม่ได้ยื่นจริง'); pg.click('#fmAskOk'); pg.wait_for_timeout(1200)
    ok('ส่ง tax.cancel-approved พร้อมเหตุผล', (last('tax.cancel-approved') or {}).get('filing_id') == 'f1' and (last('tax.cancel-approved') or {}).get('note') == 'ทดสอบระบบ ยังไม่ได้ยื่นจริง', last('tax.cancel-approved'))
    c.close()
    FILINGS[0].update(status='submitted', receipt_reference='RD-1'); c, pg = ctx(p, b); go(pg, '#fin/filings')
    ok('ยื่นแล้ว: ไม่มีปุ่มยกเลิกการอนุมัติ และไม่เตือน', pg.locator('[data-f=unapprove]').count() == 0 and 'มีรายการภาษีใหม่' not in pg.inner_text('#fmContent'))
    c.close(); b.close()
ok('ไม่มี error ในหน้า', not ERR, ERR[:3])
print(f'ผ่าน {sum(R)} / {len(R)}')
raise SystemExit(0 if all(R) else 1)
