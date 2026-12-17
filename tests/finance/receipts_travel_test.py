# 15 ธ.ค. 2569 (เจ้าของร้าน)
#  1. ใบเสร็จหลายใบในการเคลียร์ 1 ครั้ง (เต็มรูป / อย่างย่อ / ไม่มี) → ลง P&L ตามหมวดของแต่ละใบ · รายงานภาษีซื้อรายใบ
#     + กันใบกำกับซ้ำ · เลือกร้านเดิม · เตือนใบกำกับเกินกำหนดขอคืน · เตือนยอดเกินที่จ่าย/วงเงิน · เตือนใบเสร็จอายุเกิน 30 วัน
#  2. คำขออนุมัติการเดินทาง (flow เดียวกับเบิก) แยกรายงานได้
#  3. เมนู "ค่าใช้จ่ายตามหมวด" สรุปตามหมวด กดดูรายการในหน้าต่าง
# รัน: python3 tests/hr/mock.py (8798) + python3 -m http.server 8767 ที่ root repo
import json, os, re, shutil, subprocess, tempfile
from playwright.sync_api import sync_playwright
SUPA = 'https://ytxbnqosenolojifeikf.supabase.co/functions/v1/'
R = []; ERR = []; POSTS = []; GETS = []
def ok(n, c, x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ') + n, '' if c else x)
rd = lambda p: open(p, encoding='utf-8').read()
rc, ti, tv = rd('supabase/functions/finance-api/receipts.ts'), rd('supabase/functions/finance-api/tax-invoice.ts'), rd('supabase/functions/finance-api/travel.ts')
clr, tax, idx, mig, ec = rd('supabase/functions/finance-api/expense-clearances.ts'), rd('supabase/functions/finance-api/tax.ts'), rd('supabase/functions/finance-api/index.ts'), rd('supabase/migrations/20261215_receipts_travel.sql'), rd('supabase/functions/finance-api/expense-categories.ts')

# ---------- 0. ฟังก์ชันจริงฝั่งเซิร์ฟเวอร์ (ตัด import แล้วรัน) ----------
STUB = r'''
const fail = (s: number, m: string) => { const e: any = new Error(m); e.status = s; throw e; };
const text = (v: unknown, m = 500) => String(v ?? '').trim().slice(0, m);
const num = (v: unknown) => Number(v || 0);
const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
const date = (v: unknown, l: string) => { const s = text(v, 10); if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) fail(400, l + ' ไม่ถูกต้อง'); return s; };
const oneOf = (v: unknown, list: readonly string[], l: string) => { const s = text(v, 40); if (!list.includes(s)) fail(400, l + ' ไม่ถูกต้อง'); return s; };
const money = (v: unknown, l: string, o: any = {}) => { const n = Number(v); if (v === '' || v == null || !Number.isFinite(n) || n < 0) fail(400, l + ' ไม่ถูกต้อง'); if (o.allowZero === false && n === 0) fail(400, l + ' ต้องมากกว่า 0'); return round2(n); };
const uuid = (v: unknown, l: string, req = true) => { const s = text(v, 36); if (!s) { if (req) fail(400, l); return null; } return s; };
const todayBangkok = () => '2026-12-15'; const audit = () => {}; const db = () => null; const approvalEvent = () => {};
const CAN = { write: ['owner'] }; const EXPENSE_DOCS = ['expense']; type Tx = any; type User = any;
'''
tisrc = re.sub(r'^import .*$', '', ti, flags=re.M)
js = STUB + tisrc + re.sub(r'^import .*$', '', rc, flags=re.M) + re.sub(r'^import .*$', '', tv, flags=re.M) + r'''
const r: any = {};
const T = (f: () => any) => { try { return f(); } catch (e: any) { return 'ERR ' + e.status + ' ' + e.message; } };
const O = { submit: true, vatRegistered: true, vatRate: 7, claimMonths: 6, period: '2026-12-15', today: '2026-12-15' };
const L = [
  { receipt_type: 'full', vendor_name: 'แม็คโคร', vendor_tax_id: '0107-5370-00521', vendor_branch: '00012', tax_invoice_no: 'MK-1', receipt_date: '2026-12-10', amount: 1070, account_code: '5003', vendor_address: 'บางกะปิ กรุงเทพฯ' },
  { receipt_type: 'abbreviated', vendor_name: 'ปั๊ม ปตท.', amount: 500, account_code: '5901', receipt_date: '2026-12-11' },
  { receipt_type: 'none', vendor_name: 'ตลาดสด', amount: 300, account_code: '5003' }];
r.list = T(() => parseReceipts(L, O));
r.post = Array.isArray(r.list) ? receiptPosting(r.list) : null;
r.late = T(() => parseReceipts([{ ...L[0], receipt_date: '2026-05-31' }], O));
r.edge = T(() => parseReceipts([{ ...L[0], receipt_date: '2026-06-01' }], O));
r.novat = T(() => parseReceipts([L[0]], { ...O, vatRegistered: false }));
r.noTax = T(() => parseReceipts([{ ...L[0], vendor_tax_id: '' }], O));
r.noAddr = T(() => parseReceipts([{ ...L[0], vendor_address: '' }], O));
r.noAddrReview = T(() => parseReceipts([{ ...L[0], vendor_address: '' }], { ...O, needAddress: false }));
r.noTaxDraft = T(() => parseReceipts([{ receipt_type: 'full', vendor_name: '', amount: 100, account_code: '5003' }], { ...O, submit: false }));
r.noCode = T(() => parseReceipts([{ receipt_type: 'none', vendor_name: 'x', amount: 10 }], O));
r.zero = T(() => parseReceipts([{ receipt_type: 'none', vendor_name: 'x', amount: 0, account_code: '5003' }], O));
r.tooMany = T(() => parseReceipts(Array.from({ length: 51 }, () => L[2]), O));
r.notArr = parseReceipts(undefined, O);
r.months = [monthsBetween('2026-06-30', '2026-12-01'), monthsBetween('2025-12-31', '2026-01-01')];
r.tv = T(() => parseTravel({ expense_kind: 'travel', travel: { destination: 'เชียงใหม่', start_date: '2026-12-20', end_date: '2026-12-22', purpose: 'ประชุมแฟรนไชส์', travelers: 'Pae, Owner' } }));
r.tvBad = T(() => parseTravel({ expense_kind: 'travel', travel: { destination: 'x', start_date: '2026-12-22', end_date: '2026-12-20', purpose: 'y', travelers: 'z' } }));
r.tvNo = T(() => parseTravel({ expense_kind: 'travel', travel: { start_date: '2026-12-20', end_date: '2026-12-20', purpose: 'y', travelers: 'z' } }));
r.tvNone = parseTravel({}); r.tvGen = parseTravel({ expense_kind: 'general' });
console.log(JSON.stringify(r));
'''
f = os.path.join(tempfile.mkdtemp(), 'rc_test.ts'); open(f, 'w', encoding='utf-8').write(js)
out = subprocess.run(['deno', 'run', '--quiet', f] if shutil.which('deno') else ['node', f], capture_output=True, text=True)
try: T = json.loads(out.stdout.strip().splitlines()[-1])
except Exception: T = {}; print(out.stderr[:1500])
L0 = T.get('list') if isinstance(T.get('list'), list) else []
ok('ใบเต็มรูป 1,070 → ค่าใช้จ่าย 1,000 + ภาษีซื้อ 70 (ขอคืนได้) · เลขภาษีตัดขีด · สาขา 00012', len(L0) == 3 and L0[0]['base'] == 1000 and L0[0]['vat'] == 70 and L0[0]['claimable'] and L0[0]['vendor_tax_id'] == '0107537000521' and L0[0]['vendor_branch'] == '00012', L0[:1])
ok('ใบอย่างย่อ / ไม่มี → ทั้งใบเป็นค่าใช้จ่าย ไม่มีภาษีซื้อ', len(L0) == 3 and L0[1]['base'] == 500 and L0[1]['vat'] == 0 and not L0[1]['claimable'] and L0[2]['base'] == 300)
P = T.get('post') or {}
ok('ลงบัญชีตามหมวด: วัตถุดิบ 5003 = 1,300 · น้ำมัน 5901 = 500 · ภาษีซื้อ 70 · รวม 1,870', sorted([(x['code'], x['amount']) for x in P.get('byCode', [])]) == [('5003', 1300), ('5901', 500)] and P.get('vat') == 70 and P.get('taxBase') == 1000 and P.get('total') == 1870, P)
lt, eg = T.get('late'), T.get('edge')
ok('ใบกำกับเกิน 6 เดือน (พ.ค. → ธ.ค.) → ขอคืนไม่ได้ ทั้งใบเป็นค่าใช้จ่าย · มิ.ย. → ธ.ค. (6 เดือน) ยังขอคืนได้',
   isinstance(lt, list) and not lt[0]['claimable'] and lt[0]['base'] == 1070 and isinstance(eg, list) and eg[0]['claimable'], (lt, eg))
ok('บริษัทไม่จด VAT → ใบเต็มรูปก็ไม่แยกภาษี', isinstance(T.get('novat'), list) and T['novat'][0]['base'] == 1070 and not T['novat'][0]['claimable'])
ok('เต็มรูปตอนส่งต้องมีเลขภาษีผู้ขาย 13 หลัก (บอกใบที่) · ร่างไม่บังคับ', str(T.get('noTax', '')).startswith('ERR 400 ใบเสร็จใบที่ 1') and isinstance(T.get('noTaxDraft'), list), (T.get('noTax'), T.get('noTaxDraft')))
ok('เต็มรูปตอนส่งต้องมีที่อยู่ผู้ขาย · Owner/บัญชีแก้ระหว่างตรวจไม่บังคับ (16 ธ.ค. 2569)', str(T.get('noAddr', '')).startswith('ERR 400 ใบเสร็จใบที่ 1') and 'ที่อยู่' in str(T.get('noAddr', '')) and isinstance(T.get('noAddrReview'), list), (T.get('noAddr'), T.get('noAddrReview')))
ok('ทุกใบต้องมีหมวด · ยอด > 0 · ไม่เกิน 50 ใบ', all(str(T.get(k, '')).startswith('ERR 400') for k in ['noCode', 'zero', 'tooMany']) and T.get('notArr') is None)
ok('นับเดือนขอคืน: 30 มิ.ย. → 1 ธ.ค. = 6 · 31 ธ.ค. 68 → 1 ม.ค. 69 = 1', T.get('months') == [6, 1], T.get('months'))
tvo = T.get('tv') or {}
ok('คำขอเดินทาง: จุดหมาย วันไป–กลับ ผู้เดินทาง วัตถุประสงค์', isinstance(tvo, dict) and tvo.get('kind') == 'travel' and tvo['travel']['destination'] == 'เชียงใหม่' and tvo['travel']['end_date'] == '2026-12-22', tvo)
ok('คำขอเดินทาง: กลับก่อนไป → 400 · ไม่มีจุดหมาย → 400 · ไม่ส่งประเภท = ไม่เปลี่ยน · ทั่วไป = ล้างข้อมูลเดินทาง',
   str(T.get('tvBad', '')).startswith('ERR 400') and str(T.get('tvNo', '')).startswith('ERR 400') and T.get('tvNone') is None and T.get('tvGen') == {'kind': 'general', 'travel': None}, (T.get('tvBad'), T.get('tvNo'), T.get('tvGen')))

# ---------- ตรวจโค้ด ----------
ok('ปิดงาน: มีใบเสร็จ → ลงบัญชีรายหมวดของแต่ละใบ (postReceipts) · ยอดใบเสร็จต้องเท่าค่าใช้จ่ายจริง', 'if (rMode) return await postReceipts(' in clr and 'ยอดรวมใบเสร็จ (${p.total}) ไม่ตรงกับค่าใช้จ่ายจริง' in clr)
ok('ปิดงาน: ใบเต็มรูปข้อมูลไม่ครบ → 409 · ข้ามการตรวจใบกำกับระดับเอกสาร', 'ยังกรอกเลขที่ วันที่ หรือข้อมูลผู้ขายไม่ครบ' in clr and '!rMode && num(c.vat_total) > 0 && !c.tax_invoice_type' in clr)
ok('ส่งเคลียร์: ค่าใช้จ่ายจริง = ผลรวมใบเสร็จ · ใบกำกับซ้ำกับที่เคยเบิก → 409 · เฉพาะเอกสารที่ไม่มีหัก ณ ที่จ่าย', 'ค่าใช้จ่ายจริงต้องเท่ากับยอดรวมใบเสร็จ' in clr and 'ใบกำกับภาษีนี้เคยใช้เบิกแล้ว' in clr and 'num(doc.wht_total) === 0 && Array.isArray(body.receipts)' in clr)
ok('กันซ้ำดูทั้งใบเสร็จและใบกำกับระดับเอกสาร (เลขภาษีผู้ขาย + เลขที่ · ไม่นับเอกสารยกเลิก)', 'from finance.expense_receipts r' in rc and 'd.tax_invoice_no is not null' in rc and "d.status <> 'voided'" in rc)
ok('รายงานภาษีซื้อ: แตกเป็นรายใบ (ยอดรวมเท่าเดิม = ภ.พ.30)', 'const items = await expandReceipts(rows, u);' in tax and 'r.claimable and r.vat_amount > 0' in tax)
ok('ร้านเดิม: ค้นจากชื่อ/เลขภาษี · ผู้ขายเต็มรูปสร้างคู่ค้าให้ (findVendor)', 'display_name ilike' in rc and 'export async function findVendor' in ti and 'await findVendor(tx, u,' in rc)
ok('กำหนดเดือนขอคืนภาษีตั้งได้ (company_tax_profiles.input_vat_claim_months ค่าเริ่ม 6)', 'input_vat_claim_months' in rc and 'input_vat_claim_months int not null default 6' in mig)
ok('Owner / บัญชี แก้รายการใบเสร็จระหว่างตรวจ (ยอดรวมต้องเท่าเดิม)', '"expense-clearance.receipts": RC.reviewReceipts' in idx and 'ต้องเท่าค่าใช้จ่ายจริง' in rc)
ok('ตารางใบเสร็จใช้ผ่าน finance-api เท่านั้น (ปิด anon/authenticated)', 'revoke all on finance.expense_receipts from anon, authenticated' in mig)
ok('ค่าใช้จ่ายตามหมวด: ฐานเดียวกับ P&L (ลงบัญชีแล้วเท่านั้น ทุกเดือน · 17 ธ.ค. 2569)', 'const open: Record<string, unknown>[] = [];' in ec and "je.status = any(${POSTED})" in ec)
ok('ค่าใช้จ่ายตามหมวด: Owner · ผู้อนุมัติ · ฝ่ายบัญชีเท่านั้น', 'const VIEW = ["owner", "approver", "accountant"]' in ec)

# ---------- UI ----------
H = {'access-control-allow-origin': '*'}
ST = {'stage': 'to_clear', 'role': 'staff', 'receipts': [], 'kind': 'general'}
CODES = [{'code': '5003', 'name': 'ซื้อวัตถุดิบด่วน'}, {'code': '5901', 'name': 'ค่าขนส่ง / เดินทาง'}, {'code': '5602', 'name': 'วัสดุสิ้นเปลือง'}]
def item():
    st = ST['stage']; staff = ST['role'] == 'staff'
    d = {'id': 'doc1', 'document_type': 'expense', 'document_number': 'EXP-202612-0020', 'document_date': '2026-12-15', 'status': 'posted' if st == 'closed' else 'approved', 'subtotal': 2000, 'vat_total': 0, 'wht_total': 0, 'grand_total': 2000,
         'reference': 'แม็คโคร', 'branch_code': 'B0001', 'department': '', 'created_by': 'u:S', 'created_by_name': 'Pae', 'expense_kind': ST['kind'],
         'travel': {'destination': 'เชียงใหม่', 'start_date': '2026-12-20', 'end_date': '2026-12-22', 'purpose': 'ประชุมแฟรนไชส์', 'travelers': 'Pae'} if ST['kind'] == 'travel' else None}
    c = None if st == 'to_clear' else {'id': 'c1', 'status': {'clear_review': 'pending_owner_review', 'verify': 'owner_approved', 'closed': 'verified'}[st], 'actual_paid_amount': 2000, 'actual_expense_amount': 1870, 'refund_amount': 130, 'payment_date': '2026-12-15', 'payment_method': 'cash', 'submitted_by': 'u:S'}
    acts = {k: False for k in ['edit_request', 'submit_request', 'attach_request', 'approve_request', 'return_request', 'reject_request', 'clear', 'approve_clearance', 'return_clearance', 'verify', 'verifier_return', 'reject_clearance', 'wht_create', 'wht_edit', 'tax_invoice_edit']}
    if st == 'to_clear' and staff: acts['clear'] = True
    if st == 'clear_review' and not staff: acts.update(approve_clearance=True, return_clearance=True, reject_clearance=True, tax_invoice_edit=True)
    return {'item': {'id': 'doc1', 'stage': st, 'title': 'ซื้อของเข้าร้าน', 'payee': 'แม็คโคร', 'kind': ST['kind']}, 'document': d, 'clearance': c,
            'lines': [{'line_no': 1, 'description': 'ซื้อของ', 'line_total': 2000, 'vat_amount': 0, 'vat_rate': 0, 'wht_rate': 0, 'account_code': '5003'}],
            'files': [{'id': 'f1', 'file_category': 'payment_evidence', 'original_name': 'slip.jpg', 'size_bytes': 1000, 'stage': 'clearance'}], 'events': [], 'actions': acts,
            'pay_accounts': [], 'own': staff, 'wht': [], 'receipts': ST['receipts'], 'codes': CODES, 'receipt_rules': {'vatRate': 7, 'claimMonths': 6}}
CAT = {'month': '2026-12', 'kind': 'all', 'unit': '', 'current': True, 'total': 2370, 'groups': [
  {'group': 'cogs_extra', 'total': 1300, 'codes': [{'code': '5003', 'name': 'ซื้อวัตถุดิบด่วน', 'total': 1300, 'count': 2, 'approved': 0}]},
  {'group': 'operating', 'total': 1070, 'codes': [{'code': '5901', 'name': 'ค่าขนส่ง / เดินทาง', 'total': 1070, 'count': 2, 'approved': 570}]}],
  'trips': [{'id': 'doc9', 'document_number': 'EXP-202612-0021', 'status': 'approved', 'grand_total': 5000, 'branch_code': 'B0001', 'department': '', 'travel': {'destination': 'เชียงใหม่', 'start_date': '2026-12-20', 'end_date': '2026-12-22', 'travelers': 'Pae'}, 'actual_expense_amount': None, 'clr_status': None}]}
ITEMS = {'month': '2026-12', 'code': '5901', 'total': 1070, 'more': False, 'items': [
  {'state': 'posted', 'date': '2026-12-15', 'ref_no': 'JV-1', 'document_number': 'EXP-202612-0020', 'document_id': 'doc1', 'branch_code': 'B0001', 'department': '', 'description': 'EXP-202612-0020 · ปั๊ม ปตท.', 'kind': 'general', 'amount': 500},
  {'state': 'approved', 'date': '2026-12-14', 'ref_no': 'EXP-202612-0021', 'document_number': 'EXP-202612-0021', 'document_id': 'doc9', 'branch_code': 'B0001', 'department': '', 'description': 'ค่ารถทัวร์', 'kind': 'travel', 'travel_dest': 'เชียงใหม่', 'amount': 570}]}
def fin(r):
    q = r.request
    if q.method == 'OPTIONS': return r.fulfill(status=200, headers={**H, 'access-control-allow-headers': '*'})
    J = lambda d: r.fulfill(status=200, content_type='application/json', headers=H, body=json.dumps({'ok': True, 'data': d}))
    if q.method == 'POST':
        if 'multipart' in (q.headers.get('content-type') or ''): POSTS.append({'action': 'upload'}); return J({'id': 'file9', 'original_name': 'r.jpg'})
        b = json.loads(q.post_data or '{}'); POSTS.append(b)
        return J({'id': 'c1', 'next_step': 'owner_review', 'document_number': 'EXP-202612-0030'})
    GETS.append(q.url)
    if 'action=session' in q.url:
        own = ST['role'] == 'owner'
        return J({'company': {'name': 'PJD', 'environment': 'uat', 'vatRegistered': True}, 'actor': {'displayName': 'x', 'role': ST['role'], 'ref': 'owner' if own else 'u:S'},
                  'capabilities': {'admin': own, 'approve': own, 'write': own, 'request': True, 'read': True, 'verify': own}})
    if 'action=expense-flow-item' in q.url: return J(item())
    if 'action=expense-receipt.vendors' in q.url: return J({'items': [{'id': 'p1', 'name': 'บริษัท สยามแม็คโคร จำกัด (มหาชน)', 'tax_id': '0107537000521', 'branch': '00012', 'phone': '02-123-4567', 'address': '3498 ถนนลาดพร้าว แขวงคลองจั่น เขตบางกะปิ กรุงเทพฯ 10240'}]})
    if 'action=expense-receipt.dup' in q.url: return J({'items': ['EXP-202611-0009'] if 'no=MK-OLD' in q.url else []})
    if 'action=travel.people' in q.url: return J({'me': {'id': 'E1', 'name': 'Pae'}, 'self_name': 'Pae', 'can_pick': False, 'people': []})
    if 'action=expense-categories' in q.url: return J(CAT)
    if 'action=expense-category-items' in q.url: return J(ITEMS)
    if 'action=accounts' in q.url: return J({'items': [{'id': 'a1', 'account_code': '5003', 'account_name': 'ซื้อวัตถุดิบด่วน', 'account_type': 'expense', 'allow_post': True, 'is_active': True}]})
    if 'action=expense-flow' in q.url: return J({'counts': {'todo': 1}, 'items': [{'id': 'doc9', 'stage': 'request_review', 'title': 'ประชุมเชียงใหม่', 'document_number': 'EXP-202612-0021', 'document_date': '2026-12-15', 'amount': 5000, 'kind': 'travel', 'travel_dest': 'เชียงใหม่', 'branch_code': 'B0001'}]})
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
def row(pg, i): return pg.locator('[data-rc-row]').nth(i)
def fill(pg, i, **kv):
    r = row(pg, i)
    for k, v in kv.items():
        loc = r.locator(f'[data-k={k}]')
        if k in ('receipt_type', 'account_code', 'hq'): loc.select_option(v)
        else: loc.fill(str(v))
    pg.wait_for_timeout(150)
with sync_playwright() as p:
    b = p.chromium.launch()
    # ---------- 1. ผู้เบิกเคลียร์ด้วยใบเสร็จ 3 ใบ ----------
    c, pg = ctx(p, b); go(pg, '#fin/expflow/doc1')
    ok('หน้าเคลียร์: ตารางใบเสร็จแทนช่องใบกำกับใบเดียว (เริ่ม 1 ใบ เติมจากคำขอ)', pg.locator('#ffRc').count() == 1 and pg.locator('#ffTi').count() == 0 and pg.locator('[data-rc-row]').count() == 1 and row(pg, 0).locator('[data-k=account_code]').input_value() == '5003')
    ok('ค่าใช้จ่ายจริงล็อก คิดจากยอดรวมใบเสร็จ', pg.locator('#ffClr [name=actual_expense_amount]').evaluate('e => e.readOnly'))
    fill(pg, 0, receipt_type='full', vendor_name='แม็คโคร', amount='1070', receipt_date='2026-12-10')
    ok('เลือกเต็มรูป → ช่องเลขภาษี สาขา เลขที่ใบกำกับ + แสดงภาษีซื้อขอคืนได้ 70', row(pg, 0).locator('.rc-full').is_visible() and '70.00' in row(pg, 0).locator('.rc-msg').inner_text())
    pg.click('[data-rc=add]'); fill(pg, 1, receipt_type='abbreviated', vendor_name='ปั๊ม ปตท.', amount='500', account_code='5901')
    pg.click('[data-rc=add]'); fill(pg, 2, receipt_type='none', vendor_name='ตลาดสด', amount='300')
    ok('เพิ่มใบเสร็จได้ทีละใบ (3 ใบ) · ใบใหม่ใช้หมวดเดียวกับใบก่อน', pg.locator('[data-rc-row]').count() == 3 and row(pg, 2).locator('[data-k=account_code]').input_value() == '5901')
    fill(pg, 2, account_code='5003')
    s = pg.inner_text('#rcSum')
    ok('สรุป: รวมใบเสร็จ 1,870 · จ่ายไป 2,000 · คืนบริษัท 130 · ภาษีซื้อ 70', '1,870.00' in s and '2,000.00' in s and '130.00' in s and '70.00' in s, s)
    ok('ช่องค่าใช้จ่ายจริง + เงินคืนอัปเดตตามใบเสร็จ', pg.locator('#ffClr [name=actual_expense_amount]').input_value() in ('1870', '1870.00') and '130' in pg.locator('#ffClr [name=refund]').input_value())
    pg.click('[data-do=submit-clearance]'); pg.wait_for_timeout(500)
    ok('ส่งโดยเต็มรูปยังไม่กรอกเลขภาษี → เตือนใบที่ 1', last('expense-clearance.submit') is None and 'ใบเสร็จใบที่ 1' in pg.inner_text('body'))
    # เลือกร้านเดิม
    row(pg, 0).locator('[data-k=vendor_name]').fill('แม็ค'); row(pg, 0).locator('[data-k=vendor_name]').press('o'); pg.wait_for_timeout(700)
    ok('พิมพ์ชื่อร้าน → รายชื่อร้านเดิมขึ้นให้เลือก', 'สยามแม็คโคร' in pg.inner_html('#rcVendors'))
    row(pg, 0).locator('[data-k=vendor_name]').fill('บริษัท สยามแม็คโคร จำกัด (มหาชน)'); row(pg, 0).locator('[data-k=vendor_name]').dispatch_event('change'); pg.wait_for_timeout(400)
    ok('เลือกร้านเดิม → เติมเลขภาษี + สาขา 00012 ให้', row(pg, 0).locator('[data-k=vendor_tax_id]').input_value() == '0107537000521' and row(pg, 0).locator('[data-k=hq]').input_value() == 'br' and row(pg, 0).locator('[data-k=vendor_branch]').input_value() == '00012')
    ok('เลือกร้านจากฐานข้อมูล Vendor → ดึงที่อยู่มาแสดงเอง (ล็อกไว้)', 'ลาดพร้าว' in row(pg, 0).locator('[data-k=vendor_address]').input_value() and row(pg, 0).locator('[data-k=vendor_address]').evaluate('e => e.readOnly'))
    fill(pg, 0, tax_invoice_no='MK-OLD'); row(pg, 0).locator('[data-k=tax_invoice_no]').dispatch_event('change'); pg.wait_for_timeout(600)
    ok('ใบกำกับที่เคยเบิกแล้ว → เตือนในแถวทันที', 'เคยใช้เบิกแล้วใน EXP-202611-0009' in row(pg, 0).locator('.rc-msg').inner_text())
    fill(pg, 0, tax_invoice_no='MK-1'); row(pg, 0).locator('[data-k=tax_invoice_no]').dispatch_event('change'); pg.wait_for_timeout(500)
    fill(pg, 0, receipt_date='2026-05-20')
    ok('ใบกำกับเกิน 6 เดือน → เตือนขอคืนภาษีไม่ได้', 'ขอคืนภาษีไม่ได้' in row(pg, 0).locator('.rc-msg').inner_text())
    fill(pg, 0, receipt_date='2026-12-10')
    fill(pg, 2, amount='800'); s = pg.inner_text('#rcSum')
    ok('ยอดใบเสร็จเกินยอดที่จ่าย → เตือน ต้องขอเบิกเพิ่ม', 'เกินยอดที่จ่ายไป' in s and 'คำขอเบิกเพิ่ม' in s, s)
    fill(pg, 2, amount='300')
    pg.click('[data-do=submit-clearance]'); pg.wait_for_timeout(1200)
    sb = last('expense-clearance.submit') or {}
    rr = sb.get('receipts') or []
    ok('ส่งเคลียร์: ใบเสร็จ 3 ใบ + ค่าใช้จ่ายจริง 1,870', len(rr) == 3 and sb.get('actual_expense_amount') == 1870 and sb.get('submit') is True, sb)
    ok('ใบที่ 1 ส่งข้อมูลเต็มรูปครบ (เลขภาษี สาขา เลขที่ วันที่)', rr and rr[0]['receipt_type'] == 'full' and rr[0]['vendor_tax_id'] == '0107537000521' and rr[0]['vendor_branch'] == '00012' and rr[0]['tax_invoice_no'] == 'MK-1' and rr[0]['receipt_date'] == '2026-12-10', rr[:1])
    ok('ใบอย่างย่อ / ไม่มี ไม่ส่งข้อมูลใบกำกับ', len(rr) == 3 and rr[1]['tax_invoice_no'] is None and rr[2]['vendor_tax_id'] is None)
    # แนบรูปรายใบ
    POSTS.clear(); go(pg, '#fin/expflow/doc1')
    with pg.expect_file_chooser() as fc: row(pg, 0).locator('.rc-file').click()
    fc.value.set_files({'name': 'r.jpg', 'mimeType': 'image/jpeg', 'buffer': b'x' * 50}); pg.wait_for_timeout(2500)
    subs = [x for x in POSTS if x.get('action') == 'expense-clearance.submit']
    ok('แนบรูปรายใบ: บันทึกร่าง → อัปโหลด → ผูกไฟล์กับใบนั้น', len(subs) == 2 and any(x.get('action') == 'upload' for x in POSTS) and subs[-1]['receipts'][0].get('file_id') == 'file9' and subs[-1]['submit'] is False, POSTS)
    c.close()
    # ---------- 1b. ใบเสร็จอายุเกิน 30 วัน → เตือน (ไม่บล็อก) · เจ้าของร้านกำหนด 15 ธ.ค. 2569 ----------
    import datetime as _dt
    # Freeze Python and browser to the same Bangkok date; CI UTC may cross midnight earlier.
    _today = _dt.date(2026, 12, 15)
    _d = lambda n: (_today - _dt.timedelta(days=n)).isoformat()
    c, pg = ctx(p, b)
    pg.add_init_script("Date.now = () => Date.parse('2026-12-15T12:00:00Z')")
    go(pg, '#fin/expflow/doc1')
    fill(pg, 0, receipt_type='none', vendor_name='ตลาดสด', amount='300', receipt_date=_d(45))
    ok('ใบเสร็จอายุ 45 วัน → เตือนในแถว + สรุป "ต้องมีอายุไม่เกิน 30 วัน"', 'อายุ 45 วัน เกินกำหนด 30 วัน' in row(pg, 0).locator('.rc-msg').inner_text() and 'ไม่เกิน 30 วัน' in pg.inner_text('#rcSum'), pg.inner_text('#rcSum'))
    fill(pg, 0, receipt_date=_d(5))
    ok('ใบเสร็จอายุ 5 วัน → ไม่เตือน', 'เกินกำหนด' not in row(pg, 0).locator('.rc-msg').inner_text() and 'ไม่เกิน 30 วัน' not in pg.inner_text('#rcSum'))
    go(pg, '#fin/expflow/new')
    ok('ฟอร์มขอเบิก: แจ้งว่าใบเสร็จต้องมีอายุไม่เกิน 30 วัน', 'ต้องมีอายุไม่เกิน 30 วัน' in pg.inner_text('#ffReq'))
    c.close()
    # ---------- 2. Owner ตรวจเคลียร์: เห็น/แก้ใบเสร็จได้ ----------
    ST.update(stage='clear_review', role='owner', receipts=[
        {'line_no': 1, 'receipt_type': 'full', 'vendor_name': 'บริษัท สยามแม็คโคร จำกัด (มหาชน)', 'vendor_tax_id': '0107537000521', 'vendor_branch': '00012', 'tax_invoice_no': 'MK-1', 'receipt_date': '2026-12-10', 'amount': 1070, 'base_amount': 1000, 'vat_amount': 70, 'claimable': True, 'account_code': '5003', 'file_id': 'file9', 'file_name': 'r.jpg'},
        {'line_no': 2, 'receipt_type': 'abbreviated', 'vendor_name': 'ปั๊ม ปตท.', 'amount': 500, 'base_amount': 500, 'vat_amount': 0, 'claimable': False, 'account_code': '5901'},
        {'line_no': 3, 'receipt_type': 'none', 'vendor_name': 'ตลาดสด', 'amount': 300, 'base_amount': 300, 'vat_amount': 0, 'claimable': False, 'account_code': '5003'}])
    c, pg = ctx(p, b); go(pg, '#fin/expflow/doc1')
    ok('Owner ตรวจเคลียร์: เห็นใบเสร็จ 3 ใบ + ปุ่มบันทึก (แทนส่วนใบกำกับใบเดียว)', pg.locator('[data-rc-row]').count() == 3 and pg.locator('[data-rc=save]').count() == 1 and pg.locator('[data-do=save-tax-invoice]').count() == 0 and pg.locator('[data-do=approve-clearance]').count() == 1)
    fill(pg, 1, receipt_type='none'); pg.click('[data-rc=save]'); pg.wait_for_timeout(1200)
    sv = last('expense-clearance.receipts') or {}
    ok('Owner แก้ชนิดใบที่ 2 แล้วบันทึก → expense-clearance.receipts', sv.get('document_id') == 'doc1' and len(sv.get('receipts', [])) == 3 and sv['receipts'][1]['receipt_type'] == 'none', sv)
    fill(pg, 2, amount='350'); s = pg.inner_text('#rcSum')
    ok('Owner แก้ยอดจนรวมไม่เท่าเดิม → เตือนให้ส่งกลับผู้เบิก', 'ต้องเท่าค่าใช้จ่ายจริง' in s, s)
    c.close()
    # ---------- 3. ปิดงานแล้ว: ตารางใบเสร็จ (อ่านอย่างเดียว) ----------
    ST.update(stage='closed', role='owner'); c, pg = ctx(p, b); go(pg, '#fin/expflow/doc1')
    t = pg.inner_text('#fmContent')
    ok('ปิดงานแล้ว: ตารางใบเสร็จ 3 ใบ + ภาษีซื้อรวม 70 (ไม่มีช่องแก้)', pg.locator('.rc-view').count() == 1 and pg.locator('.rc-view tbody tr').count() == 3 and 'MK-1' in t and pg.locator('[data-rc-row]').count() == 0)
    c.close()
    # ---------- 4. คำขออนุมัติการเดินทาง ----------
    ST.update(stage='to_clear', role='staff', receipts=[], kind='general'); POSTS.clear()
    c, pg = ctx(p, b); go(pg, '#fin/expflow')
    ok('หน้ารายการ: ปุ่ม "✈ ขออนุมัติเดินทาง" + ป้ายเดินทางในรายการ', pg.locator('[data-go="#expflow/travel"]').count() == 1 and '✈ เดินทาง · เชียงใหม่' in pg.inner_text('#ffList'))
    pg.click('[data-go="#expflow/travel"]'); pg.wait_for_timeout(1500)
    ok('ฟอร์มเดินทาง: เลือก "ขออนุมัติการเดินทาง" ไว้ให้ + ช่อง จุดหมาย วันไป–กลับ ผู้เดินทาง วัตถุประสงค์', pg.is_checked('[name=expense_kind][value=travel]') and pg.locator('.tv-fields').is_visible() and pg.locator('[name=tv_destination]').count() == 1)
    pg.fill('[name=amount]', '5000'); pg.select_option('[name=account_code]', '5003')
    pg.click('[data-save=submit]'); pg.wait_for_timeout(500)
    ok('ไม่กรอกต้นทาง/ปลายทาง → เตือน ไม่ส่ง', last('document.create') is None and ('ต้นทาง (จาก)' in pg.inner_text('body') or 'ปลายทาง' in pg.inner_text('body')))
    pg.fill('[name=tv_destination]', 'เชียงใหม่'); pg.fill('[name=tv_start]', '2026-12-20'); pg.fill('[name=tv_end]', '2026-12-22'); pg.select_option('[name=tv_mode]', 'plane'); pg.fill('[name=tv_origin]', 'ภูเก็ต'); pg.fill('[name=tv_purpose]', 'ประชุมแฟรนไชส์')
    pg.click('[data-save=submit]'); pg.wait_for_timeout(1500)
    cr = last('document.create') or {}
    ok('ส่งคำขอเดินทาง: expense_kind = travel + ข้อมูลการเดินทาง', cr.get('expense_kind') == 'travel' and (cr.get('travel') or {}).get('destination') == 'เชียงใหม่' and cr['travel']['end_date'] == '2026-12-22', cr)
    go(pg, '#fin/expflow/new')
    ok('ขอเบิกปกติ: ค่าเริ่ม "ค่าใช้จ่ายทั่วไป" ซ่อนช่องเดินทาง', pg.is_checked('[name=expense_kind][value=general]') and pg.locator('.tv-fields').is_hidden())
    c.close()
    ST.update(kind='travel', stage='clear_review', role='owner'); c, pg = ctx(p, b); go(pg, '#fin/expflow/doc1')
    ok('รายละเอียดคำขอเดินทาง: การ์ดจุดหมาย วันที่ (3 วัน) ผู้เดินทาง', 'การเดินทาง · เชียงใหม่' in pg.inner_text('.tv-card') and '3 วัน' in pg.inner_text('.tv-card'))
    c.close(); ST.update(kind='general')
    # ---------- 5. ค่าใช้จ่ายตามหมวด ----------
    ST.update(role='owner'); GETS.clear(); c, pg = ctx(p, b); go(pg, '#fin/expcat')
    ok('เมนูค่าใช้จ่ายตามหมวด: การ์ดหมวด + รหัส + ยอด (ไม่มีรายละเอียด)', pg.locator('.ec-card').count() == 2 and '1,300.00' in pg.inner_text('.ec-grid') and pg.locator('.ec-card table').count() == 0)
    ok('แสดงยอดรวมเดือน + หมวดสูงสุด + ส่วนที่รอลงบัญชี', '2,370.00' in pg.inner_text('.ec-total') and 'รอลงบัญชี' in pg.inner_text('.ec-grid'))
    pg.click('[data-code="5901"]'); pg.wait_for_selector('.fm-dialog', timeout=5000); pg.wait_for_timeout(600)
    dlg = pg.inner_text('.fm-dialog')
    ok('กดรหัส → หน้าต่างรายการ (ลงบัญชีแล้ว / รอลงบัญชี · ลิงก์ไปเอกสาร · ป้ายเดินทาง)', 'ปั๊ม ปตท.' in dlg and 'อนุมัติแล้ว รอลงบัญชี' in dlg and '✈ เชียงใหม่' in dlg and pg.locator('.fm-dialog a[href="#expflow/doc1"]').count() == 1, dlg[:200])
    pg.click('.fm-dialog .fm-x'); pg.click('[data-kind=travel]'); pg.wait_for_timeout(1200)
    ok('เลือก "✈ การเดินทาง" → ขอข้อมูลเฉพาะการเดินทาง + ตารางทริป', any('kind=travel' in u for u in GETS) and 'การเดินทางเดือนนี้' in pg.inner_text('#ecBody') and 'เชียงใหม่' in pg.inner_text('#ecBody'))
    c.close(); b.close()
ok('ไม่มี error ในหน้า', not ERR, ERR[:3])
print(f'ผ่าน {sum(R)} / {len(R)}')
raise SystemExit(0 if all(R) else 1)
