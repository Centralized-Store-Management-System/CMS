# 14 ธ.ค. 2569 (เจ้าของร้าน): ใบกำกับภาษีตอนเคลียร์ + ส่งออก PDF รายงานภาษี
# (15 ธ.ค. 2569: ส่วนใบกำกับใบเดียวนี้ใช้กับเอกสารที่มีหัก ณ ที่จ่าย · ไม่มีหัก = ใบเสร็จหลายใบ)
#  1. ฟอร์มเคลียร์ (เอกสารมี VAT) ต้องเลือกชนิดใบกำกับ: เต็มรูป (เลขที่ + วันที่) / อย่างย่อ / ไม่มี — กันลืม
#  2. Owner / ฝ่ายบัญชี ตรวจแล้วแก้ชนิด–เลขที่–วันที่ ได้จนกว่าจะปิดงาน
#  3. ใบกำกับเต็มรูปเท่านั้นที่ขอคืนภาษีซื้อ · อย่างย่อ / ไม่มี = VAT เป็นค่าใช้จ่ายเต็มจำนวน (ฝั่งเซิร์ฟเวอร์)
#  4. รายงานภาษีซื้อ–ขาย และภาษีหัก ณ ที่จ่าย ส่งออก PDF / Excel (เลขที่ + วันที่ใบกำกับในรายงานภาษีซื้อ)
# รัน: python3 tests/hr/mock.py (8798) + python3 -m http.server 8767 ที่ root repo
import json, re, subprocess
from playwright.sync_api import sync_playwright
SUPA = 'https://ytxbnqosenolojifeikf.supabase.co/functions/v1/'
R = []; ERR = []; POSTS = []
def ok(n, c, x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ') + n, '' if c else x)

# ---------- 0. เซิร์ฟเวอร์: ตรวจโค้ด + ฟังก์ชันจริง (Node ตัด type) ----------
ti = open('supabase/functions/finance-api/tax-invoice.ts', encoding='utf-8').read()
clr = open('supabase/functions/finance-api/expense-clearances.ts', encoding='utf-8').read()
docs = open('supabase/functions/finance-api/documents.ts', encoding='utf-8').read()
idx = open('supabase/functions/finance-api/index.ts', encoding='utf-8').read()
tax = open('supabase/functions/finance-api/tax.ts', encoding='utf-8').read()
js = r'''
const fail = (s: number, m: string) => { const e: any = new Error(m); e.status = s; throw e; };
const text = (v: unknown, m = 500) => String(v ?? '').trim().slice(0, m);
const num = (v: unknown) => Number(v || 0);
const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
const date = (v: unknown, l: string) => { const s = text(v, 10); if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) fail(400, l + ' ไม่ถูกต้อง'); return s; };
const oneOf = (v: unknown, list: readonly string[], l: string) => { const s = text(v, 40); if (!list.includes(s)) fail(400, l + ' ไม่ถูกต้อง'); return s; };
const todayBangkok = () => '2026-12-14';
const CAN = { write: ['owner'] }; const EXPENSE_DOCS = ['expense']; const audit = () => {}; const db = () => null; const uuid = (v: unknown) => v;
type Tx = any; type User = any;
''' + re.sub(r'^import .*$', '', ti, flags=re.M) + r'''
const r: any = {};
const tryP = (b: any, req: boolean) => { try { return parseTaxInvoice(b, req, '2026-12-14'); } catch (e: any) { return 'ERR ' + e.status + ' ' + e.message; } };
const tryV = (b: any, req: boolean) => { try { return parseVendor(b, req); } catch (e: any) { return 'ERR ' + e.status + ' ' + e.message; } };
r.full = tryP({ tax_invoice_type: 'full', tax_invoice_no: 'IV-001', tax_invoice_date: '2026-12-10' }, true);
r.fullNoNo = tryP({ tax_invoice_type: 'full', tax_invoice_date: '2026-12-10' }, true);
r.fullDraft = tryP({ tax_invoice_type: 'full' }, false);
r.future = tryP({ tax_invoice_type: 'full', tax_invoice_no: 'x', tax_invoice_date: '2026-12-20' }, true);
r.abbr = tryP({ tax_invoice_type: 'abbreviated', tax_invoice_no: 'ignored' }, true);
r.missing = tryP({}, true);
r.missingDraft = tryP({}, false);
r.bad = tryP({ tax_invoice_type: 'xx' }, true);
r.claim = [claimsInputVat(true, 70, 'full', true), claimsInputVat(true, 70, 'abbreviated', true), claimsInputVat(true, 70, 'none', false),
  claimsInputVat(true, 70, null, true), claimsInputVat(true, 70, null, false), claimsInputVat(false, 70, 'full', true), claimsInputVat(true, 0, 'full', true)];
r.v = tryV({ vendor_name: 'บริษัท โฮม โปรดักส์ เซ็นเตอร์ จำกัด (มหาชน)', vendor_tax_id: '0107-5440-00094', vendor_branch: '' }, true);
r.vbr = tryV({ vendor_name: 'x', vendor_tax_id: '0107544000094', vendor_branch: '00012' }, true);
r.vshort = tryV({ vendor_name: 'x', vendor_tax_id: '12345' }, true);
r.vnone = tryV({}, true); r.vdraft = tryV({}, false); r.vbadbr = tryV({ vendor_name: 'x', vendor_tax_id: '0107544000094', vendor_branch: 'ab' }, true);
r.split = splitVat([{ gross: 1000, wht_rate: 0 }], 7);
r.split2 = splitVat([{ gross: 1070, wht_rate: 3 }, { gross: 535, wht_rate: 0 }], 7);
console.log(JSON.stringify(r));
'''
import os, shutil, tempfile
_f = os.path.join(tempfile.mkdtemp(), 'ti_test.ts'); open(_f, 'w', encoding='utf-8').write(js)
# CI ใช้ Node 20 (ไม่ตัด type) → รันด้วย Deno ถ้ามี · ในเครื่องใช้ Node ที่ตัด type ได้
_cmd = ['deno', 'run', '--quiet', _f] if shutil.which('deno') else ['node', _f]
out = subprocess.run(_cmd, capture_output=True, text=True)
try: T = json.loads(out.stdout.strip().splitlines()[-1])
except Exception: T = {}; print(out.stderr[:800])
ok('เต็มรูป: เก็บเลขที่ + วันที่', T.get('full') == {'type': 'full', 'no': 'IV-001', 'date': '2026-12-10'}, T.get('full'))
ok('เต็มรูปไม่มีเลขที่ (ส่งเคลียร์) → 400', str(T.get('fullNoNo', '')).startswith('ERR 400') and 'เลขที่' in str(T.get('fullNoNo')), T.get('fullNoNo'))
ok('บันทึกร่าง: เลือกเต็มรูปแล้วยังไม่กรอกเลขที่ได้', T.get('fullDraft') == {'type': 'full', 'no': None, 'date': None}, T.get('fullDraft'))
ok('วันที่ใบกำกับเกินวันนี้ → 400', str(T.get('future', '')).startswith('ERR 400'), T.get('future'))
ok('อย่างย่อ: ไม่เก็บเลขที่', T.get('abbr') == {'type': 'abbreviated', 'no': None, 'date': None}, T.get('abbr'))
ok('ส่งเคลียร์โดยไม่เลือกชนิด → 400 · ร่างไม่บังคับ', str(T.get('missing', '')).startswith('ERR 400') and T.get('missingDraft') == {'type': None, 'no': None, 'date': None}, (T.get('missing'), T.get('missingDraft')))
ok('ชนิดไม่ถูกต้อง → 400', str(T.get('bad', '')).startswith('ERR 400'), T.get('bad'))
ok('ขอคืนภาษีซื้อ: เต็มรูป ✓ · อย่างย่อ ✗ · ไม่มี ✗ · ยังไม่ระบุ (ปิดงานเคลียร์) ✗ · ยังไม่ระบุ (บิลเดิม) ✓ · ไม่จด VAT ✗ · ไม่มี VAT ✗',
   T.get('claim') == [True, False, False, False, True, False, False], T.get('claim'))
ok('ผู้ขาย: ตัดขีด/ช่องว่างเลขภาษี · ไม่ระบุสาขา = สำนักงานใหญ่ 00000', isinstance(T.get('v'), dict) and T['v'].get('taxId') == '0107544000094' and T['v'].get('branch') == '00000', T.get('v'))
ok('ผู้ขาย: สาขา 00012 · เลขภาษีไม่ครบ 13 หลัก → 400 · สาขาไม่ใช่ตัวเลข → 400', isinstance(T.get('vbr'), dict) and T['vbr'].get('branch') == '00012' and str(T.get('vshort', '')).startswith('ERR 400') and str(T.get('vbadbr', '')).startswith('ERR 400'), (T.get('vbr'), T.get('vshort'), T.get('vbadbr')))
ok('ผู้ขาย: เต็มรูปตอนส่งต้องกรอก · ร่างไม่บังคับ', str(T.get('vnone', '')).startswith('ERR 400') and T.get('vdraft') is None, (T.get('vnone'), T.get('vdraft')))
ok('แยก VAT จากยอดเดิม 1,000 → ค่าใช้จ่าย 934.58 + VAT 65.42 (รวมเท่าเดิม)', T.get('split', {}).get('subtotal') == 934.58 and T['split'].get('vat') == 65.42 and T['split'].get('grand') == 1000, T.get('split'))
ok('แยก VAT หลายบรรทัด + หัก ณ ที่จ่ายคิดจากฐานก่อน VAT: 1,070 (3%) + 535 → ฐาน 1,500 · VAT 105 · หัก 30 · สุทธิ 1,575', T.get('split2', {}).get('subtotal') == 1500 and T['split2'].get('vat') == 105 and T['split2'].get('wht') == 30 and T['split2'].get('grand') == 1575, T.get('split2'))
ok('ปิดงาน: ใบกำกับเต็มรูปต้องมีผู้ขาย (เลขผู้เสียภาษี) → 409', 'c.tax_invoice_type === "full" && !c.partner_tax_id) fail(409' in clr)
ok('ไม่ได้ติ๊ก VAT ตอนขอเบิก แต่ได้ใบเต็มรูป → แยก VAT ให้ · มีหนังสือ 50 ทวิ ต้องยกเลิกก่อน · อัตราจาก company_tax_profiles', 'ensureVatSplit' in ti and 'company_tax_profiles' in ti and 'ยกเลิกหนังสือก่อน' in ti)
ok('ผู้ขายใหม่ → สร้างคู่ค้า (นิติบุคคล = ภ.ง.ด.53) แล้วผูกกับเอกสาร · มีอยู่แล้วใช้ของเดิม', 'insert into finance.partners' in ti and 'startsWith("0") ? "pnd53" : "pnd3"' in ti and 'update finance.documents set partner_id' in ti)
ok('ปิดงานเคลียร์ใช้กติกาเข้ม (เต็มรูปเท่านั้น)', 'claimsInputVat(u.vatRegistered, vat, c.tax_invoice_type, true)' in clr)
ok('ปิดงานเคลียร์: มี VAT แต่ยังไม่ระบุชนิดใบกำกับ → 409', '!c.tax_invoice_type) fail(409' in clr)
ok('ปิดงานเคลียร์: เต็มรูปแต่ไม่มีเลขที่/วันที่ → 409', 'c.tax_invoice_type === "full" && (!c.tax_invoice_no || !c.tax_invoice_date)) fail(409' in clr)
ok('ส่งเคลียร์บังคับชนิดใบกำกับเมื่อเอกสารมี VAT (บริษัทจด VAT)', 'applyTaxInvoice(tx, u, documentId, body, submit && num(doc.vat_total) > 0, rid, submit)' in clr)
ok('ภาษีซื้อเข้ารายงานเฉพาะที่ขอคืนได้ (claimVat)', 'if (claimVat) await tx`insert into finance.tax_transactions' in clr)
ok('บิลผู้ขายลงบัญชีตรง: อย่างย่อ / ไม่มี = ไม่ขอคืน (ยังไม่ระบุ = แบบเดิม)', docs.count('claimsInputVat(u.vatRegistered, vat, doc.tax_invoice_type, false)') == 2)
ok('API แก้ใบกำกับ: expense-clearance.tax-invoice เฉพาะ Owner / ผู้อนุมัติ / ฝ่ายบัญชี / Finance Controller (ตรวจเคลียร์ · 15 ธ.ค. 2569) — Manager/Staff ไม่ได้', '"expense-clearance.tax-invoice": setTaxInvoice' in idx and 'CAN.write' in ti and 'u.role !== "verifier"' in ti
   and all('expense-clearance.tax-invoice' not in l for l in idx.split('const limitedWrites')[1].split('};')[0].split('\n') if l.strip().startswith(('manager:', 'staff:'))))
ok('API แก้ใบกำกับ: ปิดงานแล้วแก้ไม่ได้ + เก็บประวัติ (audit ก่อน/หลัง)', 'ปิดงานและลงบัญชีแล้ว' in ti and '"set_tax_invoice"' in ti and 'before' in ti)
ok('รายงานภาษีส่งเลขที่ + วันที่ใบกำกับ', 'd.tax_invoice_no, d.tax_invoice_date' in tax)

# ---------- UI ----------
H = {'access-control-allow-origin': '*'}
ST = {'stage': 'to_clear', 'role': 'staff', 'ti': None, 'novat': False}
TAXREP = {'period': '2026-12', 'items': [
  {'tax_type': 'vat_input', 'tax_form_code': 'PP30', 'tax_base': 467.29, 'tax_rate': 7, 'tax_amount': 32.71, 'status': 'reviewed', 'document_number': 'EXP-202612-0010', 'document_type': 'expense', 'document_date': '2026-12-14',
   'reference': 'PTT', 'tax_invoice_type': 'full', 'tax_invoice_no': 'IV6912-0088', 'tax_invoice_date': '2026-12-12', 'branch_code': 'B0001', 'department': '', 'partner_name': 'บริษัท ปตท. น้ำมันและการค้าปลีก จำกัด', 'partner_tax_id': '0105561072420', 'partner_branch': '00000'},
  {'tax_type': 'vat_output', 'tax_form_code': 'PP30', 'tax_base': 1000, 'tax_rate': 7, 'tax_amount': 70, 'status': 'reviewed', 'document_number': 'INV-202612-0001', 'document_type': 'tax_invoice', 'document_date': '2026-12-05', 'branch_code': 'B0001', 'department': ''},
  {'tax_type': 'wht', 'tax_form_code': 'PND53', 'tax_base': 1000, 'tax_rate': 3, 'tax_amount': 30, 'status': 'reviewed', 'document_number': 'EXP-202612-0001', 'document_type': 'expense', 'document_date': '2026-12-07', 'reference': 'True', 'branch_code': '', 'department': 'IT Advance', 'partner_name': 'บริษัท ทรู จำกัด', 'partner_tax_id': '0107536000081'},
  {'tax_type': 'wht', 'tax_form_code': 'PND3', 'tax_base': 2000, 'tax_rate': 3, 'tax_amount': 60, 'status': 'reviewed', 'document_number': 'EXP-202612-0005', 'document_type': 'expense', 'document_date': '2026-12-08', 'branch_code': 'B0001', 'department': '', 'partner_name': 'นายช่าง ซ่อมดี'}],
  'totals': {'sales_base': 1000, 'vat_output': 70, 'purchase_base': 467.29, 'vat_input': 32.71, 'vat_net': 37.29, 'pnd3': 60, 'pnd53': 30, 'wht_received': 0}}
def item():
    st = ST['stage']; staff = ST['role'] == 'staff'
    nv = ST['novat']
    d = {'id': 'doc1', 'document_type': 'expense', 'document_number': 'EXP-202612-0011', 'document_date': '2026-12-14', 'status': 'approved', 'subtotal': 1000 if nv else 467.29, 'vat_total': 0 if nv else 32.71, 'wht_total': 0.01, 'grand_total': 1000 if nv else 500,   # มีหัก ณ ที่จ่าย = ใบกำกับใบเดียว (ไม่มีหัก = ใบเสร็จหลายใบ · receipts_travel_test)
         'reference': 'PTT', 'notes': '', 'branch_code': 'B0001', 'department': '', 'created_by': 'u:S', 'created_by_name': 'Staff S',
         'tax_invoice_type': (ST['ti'] or {}).get('tax_invoice_type'), 'tax_invoice_no': (ST['ti'] or {}).get('tax_invoice_no'), 'tax_invoice_date': (ST['ti'] or {}).get('tax_invoice_date')}
    c = None if st == 'to_clear' else {'id': 'c1', 'status': 'owner_approved' if st == 'verify' else 'pending_owner_review', 'actual_paid_amount': 500, 'actual_expense_amount': 500, 'refund_amount': 0, 'payment_date': '2026-12-14', 'payment_method': 'cash', 'submitted_by': 'u:S'}
    acts = {k: False for k in ['edit_request', 'submit_request', 'attach_request', 'approve_request', 'return_request', 'clear', 'approve_clearance', 'return_clearance', 'verify', 'verifier_return', 'wht_create', 'wht_edit', 'tax_invoice_edit']}
    if st == 'to_clear' and staff: acts['clear'] = True
    if st == 'verify' and not staff: acts.update(verify=True, verifier_return=True, tax_invoice_edit=True)
    if st == 'clear_review' and not staff: acts.update(approve_clearance=True, return_clearance=True, tax_invoice_edit=True)
    return {'item': {'id': 'doc1', 'stage': st, 'title': 'เติมน้ำมัน', 'payee': 'PTT'}, 'document': d, 'clearance': c,
            'lines': [{'line_no': 1, 'description': 'เติมน้ำมัน', 'line_total': 467.29, 'vat_amount': 32.71, 'vat_rate': 7, 'wht_rate': 0, 'account_code': '5404'}],
            'files': [{'id': 'f1', 'file_category': 'payment_evidence', 'original_name': 'slip.jpg', 'size_bytes': 1000, 'stage': 'clearance'}],
            'events': [], 'actions': acts, 'pay_accounts': [], 'own': staff, 'wht': []}
def fin(r):
    q = r.request
    if q.method == 'OPTIONS': return r.fulfill(status=200, headers={**H, 'access-control-allow-headers': '*'})
    J = lambda d: r.fulfill(status=200, content_type='application/json', headers=H, body=json.dumps({'ok': True, 'data': d}))
    if q.method == 'POST':
        b = json.loads(q.post_data or '{}'); POSTS.append(b)
        if b.get('action') == 'expense-clearance.tax-invoice': ST['ti'] = b
        return J({'id': 'c1', 'next_step': 'owner_review'})
    if 'action=session' in q.url:
        own = ST['role'] == 'owner'
        caps = {'admin': own, 'approve': own, 'write': own, 'request': True, 'read': True, 'verify': own}
        return J({'company': {'name': 'บริษัท พีเจดี วิน จำกัด', 'environment': 'uat', 'vatRegistered': True}, 'actor': {'displayName': 'x', 'role': ST['role'], 'ref': 'owner' if own else 'u:S'}, 'capabilities': caps})
    if 'action=expense-flow-item' in q.url: return J(item())
    if 'action=tax-report' in q.url: return J(TAXREP)
    if 'action=accounts' in q.url: return J({'items': [{'id': 'a1', 'account_code': '5404', 'account_name': 'ค่าน้ำมัน', 'account_type': 'expense', 'allow_post': True, 'is_active': True}]})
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
with sync_playwright() as p:
    b = p.chromium.launch()
    # ---------- 1. ผู้เบิกเคลียร์: ต้องเลือกชนิดใบกำกับ ----------
    c, pg = ctx(p, b); go(pg, '#fin/expflow/doc1')
    ok('ฟอร์มเคลียร์มีส่วน "ใบกำกับภาษี" 3 ตัวเลือก', pg.locator('#ffTi input[type=radio]').count() == 3 and 'ใบกำกับภาษีเต็มรูป' in pg.inner_text('#ffTi'))
    ok('ยังไม่เลือก: ช่องเลขที่/วันที่ซ่อนอยู่ + ป้าย "ต้องเลือกก่อนส่ง"', pg.locator('#ffTi .ff-ti-full').is_hidden() and 'ต้องเลือกก่อนส่ง' in pg.inner_text('#ffTi'))
    pg.click('[data-do=submit-clearance]'); pg.wait_for_timeout(500)
    ok('ส่งโดยไม่เลือกชนิดใบกำกับ → เตือน ไม่ส่ง', last('expense-clearance.submit') is None and 'เลือกชนิดใบกำกับภาษี' in pg.inner_text('body'))
    pg.check('#ffTi input[value=full]'); pg.wait_for_timeout(200)
    ok('เลือกเต็มรูป → แสดงช่องเลขที่ + วันที่', pg.locator('#ffTi .ff-ti-full').is_visible() and 'ขอคืนภาษีซื้อได้' in pg.inner_text('#ffTi .ff-ti-hint'))
    pg.click('[data-do=submit-clearance]'); pg.wait_for_timeout(500)
    ok('เต็มรูปไม่กรอกเลขที่ → เตือน', last('expense-clearance.submit') is None and 'กรอกเลขที่และวันที่' in pg.inner_text('body'))
    pg.fill('[name=ffTi_no]', 'IV6912-0088'); pg.fill('[name=ffTi_date]', '2026-12-12')
    ok('เต็มรูป: มีช่องผู้ขาย (ชื่อ · เลขผู้เสียภาษี · สำนักงานใหญ่/สาขา · ที่อยู่) · ชื่อเติมจาก "จ่ายให้"', pg.locator('[name=ffTi_vname]').input_value() == 'PTT' and pg.locator('[name=ffTi_vtax]').count() == 1 and pg.locator('[name=ffTi_vhq]').count() == 1 and pg.locator('[name=ffTi_vaddr]').count() == 1)
    pg.click('[data-do=submit-clearance]'); pg.wait_for_timeout(500)
    ok('เต็มรูปไม่กรอกเลขผู้เสียภาษีผู้ขาย → เตือน', last('expense-clearance.submit') is None and '13 หลัก' in pg.inner_text('body'))
    pg.fill('[name=ffTi_vname]', 'บริษัท ปตท. น้ำมันและการค้าปลีก จำกัด (มหาชน)'); pg.fill('[name=ffTi_vtax]', '0107561000013')
    pg.click('[data-do=submit-clearance]'); pg.wait_for_timeout(1200)
    s = last('expense-clearance.submit') or {}
    ok('ส่งเคลียร์พร้อมชนิด เลขที่ วันที่ใบกำกับ + ผู้ขาย (สำนักงานใหญ่ 00000)', s.get('tax_invoice_type') == 'full' and s.get('tax_invoice_no') == 'IV6912-0088' and s.get('tax_invoice_date') == '2026-12-12' and s.get('submit') is True
       and s.get('vendor_tax_id') == '0107561000013' and s.get('vendor_branch') == '00000' and s.get('vendor_name', '').startswith('บริษัท ปตท.'), s)
    go(pg, '#fin/expflow/doc1'); pg.check('#ffTi input[value=abbreviated]'); pg.wait_for_timeout(200)
    ok('เลือกอย่างย่อ → ไม่มีช่องเลขที่ + บอกว่าภาษีเป็นค่าใช้จ่าย', pg.locator('#ffTi .ff-ti-full').is_hidden() and 'ภาษีเป็นค่าใช้จ่าย' in pg.inner_text('#ffTi .ff-ti-hint'))
    c.close()
    # ---------- 1b. ขอเบิกไม่ได้ติ๊ก VAT (เช่น น้ำยาล้างพื้น HomePro 1,000) แต่ได้ใบกำกับเต็มรูป ----------
    ST.update(novat=True); c, pg = ctx(p, b); go(pg, '#fin/expflow/doc1')
    ok('ไม่มี VAT ตอนขอเบิก: ยังเห็นส่วนใบกำกับภาษี (ค่าเริ่ม "ไม่มีใบกำกับภาษี")', pg.locator('#ffTi').count() == 1 and pg.is_checked('#ffTi input[value=none]'))
    pg.check('#ffTi input[value=full]'); pg.wait_for_timeout(200)
    ok('เลือกเต็มรูป → แจ้งว่าระบบจะแยก VAT จากยอด 1,000 (ค่าใช้จ่าย 934.58 + ภาษีซื้อ 65.42)', pg.locator('#ffTi .ff-ti-split').is_visible() and '934.58' in pg.inner_text('#ffTi .ff-ti-split') and '65.42' in pg.inner_text('#ffTi .ff-ti-split'))
    pg.select_option('[name=ffTi_vhq]', 'br'); pg.wait_for_timeout(100)
    ok('เลือก "สาขา" → แสดงช่องเลขที่สาขา', pg.locator('#ffTi .ff-ti-br').is_visible())
    pg.fill('[name=ffTi_no]', 'HP-1234'); pg.fill('[name=ffTi_date]', '2026-12-14'); pg.fill('[name=ffTi_vname]', 'บริษัท โฮม โปรดักส์ เซ็นเตอร์ จำกัด (มหาชน)'); pg.fill('[name=ffTi_vtax]', '0107544000094'); pg.fill('[name=ffTi_vbr]', '12')
    pg.click('[data-do=submit-clearance]'); pg.wait_for_timeout(1200)
    s = last('expense-clearance.submit') or {}
    ok('ส่ง: ผู้ขาย HomePro สาขา 00012 + ใบกำกับเต็มรูป', s.get('tax_invoice_type') == 'full' and s.get('vendor_branch') == '00012' and s.get('vendor_tax_id') == '0107544000094', s)
    POSTS.clear(); go(pg, '#fin/expflow/doc1'); pg.click('[data-do=submit-clearance]'); pg.wait_for_timeout(1000)
    s = last('expense-clearance.submit') or {}
    ok('ไม่มี VAT + ไม่เปลี่ยนอะไร → ส่งได้ (ไม่มีใบกำกับภาษี)', s.get('tax_invoice_type') == 'none' and s.get('submit') is True, s)
    c.close()
    # ---------- 1c. Owner ตรวจเคลียร์ (คำขอไม่มี VAT): ติ๊กใบกำกับให้ได้ ----------
    ST.update(stage='clear_review', role='owner'); c, pg = ctx(p, b); go(pg, '#fin/expflow/doc1')
    ok('Owner ขั้นตรวจเคลียร์: เห็นส่วนใบกำกับภาษี + ปุ่มบันทึก แม้คำขอไม่มี VAT', pg.locator('#ffTiR input[type=radio]').count() == 3 and pg.locator('[data-do=save-tax-invoice]').count() == 1 and pg.locator('[data-do=approve-clearance]').count() == 1)
    pg.check('#ffTiR input[value=full]'); pg.fill('[name=ffTiR_no]', 'HP-1234'); pg.fill('[name=ffTiR_date]', '2026-12-14'); pg.fill('[name=ffTiR_vtax]', '0107544000094')
    pg.click('[data-do=save-tax-invoice]'); pg.wait_for_timeout(1200)
    t = last('expense-clearance.tax-invoice') or {}
    ok('Owner บันทึกใบกำกับเต็มรูป + ผู้ขาย → API แก้ใบกำกับ', t.get('tax_invoice_type') == 'full' and t.get('vendor_tax_id') == '0107544000094' and t.get('vendor_name') == 'PTT', t)
    c.close(); ST.update(novat=False, ti=None)
    # ---------- 2. Owner / บัญชี ตรวจ: แก้ชนิดใบกำกับได้ก่อนปิดงาน ----------
    ST.update(stage='verify', role='owner', ti=None); c, pg = ctx(p, b); go(pg, '#fin/expflow/doc1')
    ok('ขั้นตรวจสุดท้าย: รายการตรวจขึ้น "ยังไม่ระบุ — ปิดงานไม่ได้"', 'ปิดงานไม่ได้' in pg.inner_text('.ff-check'))
    ok('Owner เห็นส่วนแก้ใบกำกับ + ปุ่มบันทึก', pg.locator('#ffTiR input[type=radio]').count() == 3 and pg.locator('[data-do=save-tax-invoice]').count() == 1)
    pg.check('#ffTiR input[value=none]'); pg.click('[data-do=save-tax-invoice]'); pg.wait_for_timeout(1500)
    t = last('expense-clearance.tax-invoice') or {}
    ok('บันทึก "ไม่มีใบกำกับ" → ส่ง API แก้ใบกำกับ', t.get('document_id') == 'doc1' and t.get('tax_invoice_type') == 'none' and not t.get('tax_invoice_no'), t)
    ok('หลังบันทึก: รายละเอียดแสดง "ไม่มีใบกำกับภาษี · ภาษีรวมเป็นค่าใช้จ่าย"', 'ไม่มีใบกำกับภาษี · ภาษีรวมเป็นค่าใช้จ่าย' in pg.inner_text('#fmContent'), pg.inner_text('#fmContent')[:300])
    c.close()
    # ---------- 3. รายงานภาษี: PDF / Excel ----------
    ST.update(role='owner'); c, pg = ctx(p, b); go(pg, '#fin/vat')
    ok('หน้า ภาษีซื้อ–ภาษีขาย มีปุ่ม PDF + Excel', pg.locator('#fmVPdf').count() == 1 and pg.locator('#fmVXls').count() == 1)
    ok('ตารางภาษีซื้อบนจอแสดงเลขที่ใบกำกับ', 'ใบกำกับ IV6912-0088' in pg.inner_text('#fmV'))
    pg.wait_for_function('!!(window.FIN && window.FIN.taxExport)', timeout=8000)
    with pg.expect_popup() as pop: pg.click('#fmVPdf')
    w = pop.value; w.wait_for_load_state(); html = w.content()
    ok('PDF ภาษีซื้อ–ขาย: หัวเป็นชื่อบริษัท + เลขที่ VAT-202612', 'บริษัท พีเจดี วิน จำกัด' in html and 'VAT-202612' in html, html[:200])
    ok('PDF: มีรายงานภาษีขาย + รายงานภาษีซื้อ (เลขที่/วันที่ใบกำกับ เลขผู้เสียภาษี สำนักงานใหญ่)', 'รายงานภาษีขาย' in html and 'รายงานภาษีซื้อ' in html and 'IV6912-0088' in html and '0105561072420' in html and 'สำนักงานใหญ่' in html)
    ok('PDF: ตัวเลขสรุป ภาษีขาย 70 · ภาษีซื้อ 32.71 · ต้องชำระ 37.29', '70.00' in html and '32.71' in html and '37.29' in html)
    ok('PDF: ช่องลงชื่อ ผู้จัดทำ / ผู้ตรวจสอบ (บัญชี) / ผู้อนุมัติ', 'ผู้ตรวจสอบ (บัญชี)' in html and 'ผู้อนุมัติ' in html)
    w.close()
    rep = pg.evaluate("(()=>{const r=FIN.taxExportRep.vatRep(%s);return {sheets:r.sheets.map(s=>s.name),buy:r.sheets[1].rows[0],tot:r.sheets[1].total}})()" % json.dumps(TAXREP))
    ok('Excel ภาษีซื้อ: แถวเรียงตามแบบ (ลำดับ วันที่ใบกำกับ เลขที่ ผู้ขาย เลขภาษี สาขา … มูลค่า ภาษี)', rep['sheets'] == ['ภาษีขาย', 'ภาษีซื้อ'] and rep['buy'][2] == 'IV6912-0088' and rep['buy'][7] == 467.29 and rep['buy'][8] == 32.71 and rep['tot'][8] == 32.71, rep)
    go(pg, '#fin/wht'); pg.wait_for_function('!!(window.FIN && window.FIN.taxExport)', timeout=8000)
    ok('หน้า ภาษีหัก ณ ที่จ่าย มีปุ่ม PDF + Excel', pg.locator('#fmWPdf').count() == 1 and pg.locator('#fmWXls').count() == 1)
    with pg.expect_popup() as pop: pg.click('#fmWPdf')
    w = pop.value; w.wait_for_load_state(); html = w.content()
    ok('PDF หัก ณ ที่จ่าย: แยก ภ.ง.ด.3 / ภ.ง.ด.53 / ลูกค้าหักเรา + เลขที่ WHT-202612', 'ภ.ง.ด.3 — หักบุคคลธรรมดา' in html and 'ภ.ง.ด.53 — หักนิติบุคคล' in html and 'ลูกค้าหักเรา' in html and 'WHT-202612' in html)
    ok('PDF หัก ณ ที่จ่าย: ผู้รับเงิน อัตรา เงินได้ ภาษี', 'บริษัท ทรู จำกัด' in html and '1,000.00' in html and '30.00' in html and 'นายช่าง ซ่อมดี' in html)
    w.close(); c.close()
    # ---------- 4. ฟอร์มขอเบิก: ข้อความช่อง VAT ชัดว่าต้องเป็นใบกำกับเต็มรูป ----------
    ST.update(role='staff'); c, pg = ctx(p, b); go(pg, '#fin/expflow/new')
    ok('ฟอร์มขอเบิก: "มีใบกำกับภาษีเต็มรูป (มีชื่อและเลขผู้เสียภาษีของบริษัท)"', 'มีใบกำกับภาษีเต็มรูป (มีชื่อและเลขผู้เสียภาษีของบริษัท)' in pg.inner_text('#ffReq'))
    c.close(); b.close()
ok('ไม่มี error ในหน้า', not ERR, ERR[:3])
print(f'ผ่าน {sum(R)} / {len(R)}')
raise SystemExit(0 if all(R) else 1)
