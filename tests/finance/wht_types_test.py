# 14 ธ.ค. 2569 (เจ้าของร้าน): ใบหัก ณ ที่จ่าย 50 ทวิ "ทำให้ถูกต้องตามแต่ละหัวข้อ · ติ๊กตามหมวด ล้อไปกับค่าใช้จ่ายของบริษัท (รวมที่จะเพิ่มในอนาคต) · Edit ได้"
#  - ประเภทค่าใช้จ่าย → ข้อในแบบ + อัตรา + คำที่ต้องระบุ · ผู้รับเงินนิติบุคคล → ภ.ง.ด.53
#  - ผังบัญชี: ทุกรหัสค่าใช้จ่ายผูกประเภทหัก ณ ที่จ่าย (รหัสใหม่ตั้งได้ตอนสร้าง) · ใบเบิกเลือกหมวด → เติมอัตราให้
#  - แก้ใบเดิม (เลขที่เดิม) ต้องมีเหตุผล · เก็บประวัติ · ยื่น ภ.ง.ด. แล้วแจ้งข้อจำกัด
# รัน: python3 tests/hr/mock.py (8798) + python3 -m http.server 8767 ที่ root repo
import json
from playwright.sync_api import sync_playwright
SUPA = 'https://ytxbnqosenolojifeikf.supabase.co/functions/v1/'
R = []; ERR = []; POSTS = []
def ok(n, c, x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ') + n, '' if c else x)
src = open('supabase/functions/finance-api/wht-types.ts', encoding='utf-8').read()
TYPES = []
# ดึงรายการประเภทจากไฟล์เซิร์ฟเวอร์ (ไม่ซ้ำข้อมูล) — แปลงแบบง่ายพอสำหรับทดสอบ
import re
for m in re.finditer(r'\{ key: "(\w+)", label: "([^"]+)", rate: ([\d.]+), rate_person: ([\d.]+|null), code: "([\w.]+)", print: "((?:[^"\\]|\\.)*)", where: "((?:[^"\\]|\\.)*)", group: (\d+) \}', src):
    TYPES.append({'key': m[1], 'label': m[2], 'rate': float(m[3]), 'rate_person': None if m[4] == 'null' else float(m[4]), 'code': m[5], 'print': m[6].replace('\\"', '"'), 'where': m[7].replace('\\"', '"'), 'group': int(m[8])})
ok('อ่านประเภทจาก wht-types.ts ครบ 13 ประเภท', len(TYPES) == 13, len(TYPES))
DRAFT = {'wht_types': TYPES, 'juristic': True, 'document': {'id': 'doc1', 'document_number': 'EXP-202612-0001', 'branch_code': 'B0001', 'department': '', 'status': 'approved', 'wht_total': 500},
  'draft': {'document_id': 'doc1', 'issue_date': '2026-12-14', 'form_type': 'pnd53', 'book_no': '', 'seq_no': '', 'payer_condition': 'withhold', 'payer_condition_other': '', 'note': '',
    'payer': {'name': 'PJD WIN', 'tax_id': '0105566000001', 'address': 'กทม', 'branch': 'สำนักงานใหญ่'}, 'payee': {'name': 'บริษัท เจ้าของที่ จำกัด', 'tax_id': '0105555000001', 'address': '', 'branch': ''},
    'items': [{'type': 'rent', 'code': '5', 'label': 'ค่าเช่า', 'pay_date': '2026-12-14', 'amount': 10000, 'rate': 5, 'tax': 500}], 'funds': {'gpf': 0, 'sso': 0, 'pvd': 0}}}
CERT = {**DRAFT['draft'], 'id': 'c1', 'cert_number': 'WTI-202612-0001', 'status': 'active', 'document_number': 'EXP-202612-0001', 'total_amount': 10000, 'total_tax': 500, 'revision': 2, 'edit_reason': 'ชื่อสะกดผิด',
  'revisions': [{'revision': 1, 'at': '2026-12-14T03:00:00Z', 'by': 'owner', 'reason': None, 'snapshot': {'total_amount': 10000, 'total_tax': 500, 'payee': {'name': 'บริษัทเจ้าของที่'}}}], 'doc_branch': 'B0001', 'doc_dept': ''}
ST = {'filed': False}
ACC = [{'id': 'a1', 'account_code': '5200', 'account_name': 'ค่าเช่า', 'account_type': 'expense', 'allow_post': False, 'is_active': True, 'pnl_group': 'occupancy', 'wht_type': None, 'wht_rate': None},
  {'id': 'a2', 'account_code': '5201', 'account_name': 'ค่าเช่าพื้นที่', 'account_type': 'expense', 'allow_post': True, 'is_active': True, 'pnl_group': 'occupancy', 'wht_type': 'rent', 'wht_rate': 5, 'parent_id': 'a1'},
  {'id': 'a3', 'account_code': '5001', 'account_name': 'วัตถุดิบที่เบิกใช้', 'account_type': 'expense', 'allow_post': True, 'is_active': True, 'pnl_group': 'cogs', 'wht_type': 'none', 'wht_rate': 0},
  {'id': 'a4', 'account_code': '5906', 'account_name': 'ค่าใหม่', 'account_type': 'expense', 'allow_post': True, 'is_active': True, 'pnl_group': 'operating', 'wht_type': None, 'wht_rate': None}]
H = {'access-control-allow-origin': '*'}
def fin(r):
    q = r.request
    if q.method == 'OPTIONS': return r.fulfill(status=200, headers={**H, 'access-control-allow-headers': '*'})
    J = lambda d: r.fulfill(status=200, content_type='application/json', headers=H, body=json.dumps({'ok': True, 'data': d}))
    if q.method == 'POST':
        b = json.loads(q.post_data or '{}'); POSTS.append(b)
        return J({'id': 'c1', 'cert_number': 'WTI-202612-0001', 'document_id': 'doc1', 'document_number': 'EXP-202612-0001', 'revision': 3, 'warning': None})
    if 'action=session' in q.url:
        caps = {'admin': True, 'approve': True, 'write': True, 'request': True, 'read': True, 'coa': True}
        return J({'company': {'name': 'PJD', 'environment': 'uat', 'vatRegistered': False}, 'actor': {'displayName': 'x', 'role': 'owner', 'ref': 'owner'}, 'capabilities': caps})
    if 'action=wht-certificate-draft' in q.url: return J(DRAFT)
    if 'action=wht-certificate&' in q.url or q.url.endswith('action=wht-certificate'): return J({'certificate': CERT, 'filed': ST['filed'], 'can_fix': True})
    if 'action=accounts' in q.url: return J({'items': ACC, 'wht_types': TYPES})
    if 'action=expense-flow' in q.url: return J({'counts': {'todo': 0}, 'items': []})
    return J({'items': []})
def ctx(p, b, dev=None):
    c = b.new_context(**(p.devices[dev] if dev else {'viewport': {'width': 1366, 'height': 900}}), service_workers='block')
    c.route(SUPA + 'backoffice**', lambda r: r.fulfill(response=r.fetch(url=r.request.url.replace(SUPA + 'backoffice', 'http://127.0.0.1:8798/functions/v1/backoffice'))))
    c.route('**/fonts.g*/**', lambda r: r.abort()); c.route('**/cdnjs.cloudflare.com/**', lambda r: r.abort())
    c.route(SUPA + 'hr-position-api**', lambda r: r.fulfill(status=200, body='{"ok":true,"positions":[]}'))
    c.route(SUPA + 'finance-api**', fin)
    pg = c.new_page(); pg.on('pageerror', lambda e: ERR.append(str(e)[:200])); return c, pg
def go(pg, h):
    pg.goto('http://localhost:8767/css/app.css'); pg.evaluate("sessionStorage.setItem('amz.tok','tok_owner')")
    pg.goto('http://localhost:8767/index.html' + h); pg.wait_for_timeout(3500)
with sync_playwright() as p:
    b = p.chromium.launch()
    # ---------- 1. ฟอร์ม 50 ทวิ: เลือกประเภท → ข้อ อัตรา คำที่ต้องระบุ ----------
    c, pg = ctx(p, b); go(pg, '#fin/wht50/new:doc1')
    ok('ฟอร์มมีช่อง "ประเภทค่าใช้จ่าย (ตามอัตรา)" แบ่งกลุ่ม 1% 2% 3% 5% 10%', pg.locator('#wtItems [name=type]').count() == 1 and pg.locator('#wtItems [name=type] optgroup').count() == 5)
    ok('ค่าเริ่มต้นจากรหัสค่าใช้จ่ายของคำขอ: ค่าเช่า 5% ข้อ 5', pg.input_value('#wtItems [name=type]') == 'rent' and pg.input_value('#wtItems [name=code]') == '5' and pg.input_value('#wtItems [name=rate]') == '5' and 'ข้อ 5' in pg.inner_text('#wtItems .wt-where'))
    ok('ผู้รับเงินนิติบุคคล → ติ๊ก ภ.ง.ด.53', pg.is_checked('#wtForm [name=form_type][value=pnd53]'))
    cases = [('transport', '5', 'ค่าขนส่ง', 1, 100), ('advertising', '5', 'ค่าโฆษณา', 2, 200), ('service', '5', 'ค่าบริการ', 3, 300), ('professional', '6', 'ค่าวิชาชีพอิสระ', 3, 300),
             ('commission', '2', 'ค่านายหน้า', 3, 300), ('interest', '4a', '', 1, 100), ('rent', '5', 'ค่าเช่า', 5, 500), ('dividend', '4b1.3', '', 10, 1000)]
    for key, code, lab, rate, tax in cases:
        pg.fill('#wtItems [name=label]', ''); pg.select_option('#wtItems [name=type]', key); pg.wait_for_timeout(100)
        got = (pg.input_value('#wtItems [name=code]'), pg.input_value('#wtItems [name=label]'), float(pg.input_value('#wtItems [name=rate]')), float(pg.input_value('#wtItems [name=tax]')))
        ok(f'{key}: ข้อ {code} · ระบุ "{lab}" · {rate}% · ภาษี {tax}', got == (code, lab, rate, tax), got)
    pg.select_option('#wtItems [name=type]', 'rent')
    pg.fill('#wtForm [name="payee.tax_id"]', '1100100000001'); pg.dispatch_event('#wtForm [name="payee.tax_id"]', 'change')
    ok('ผู้รับเงินบุคคลธรรมดา → ติ๊ก ภ.ง.ด.3', pg.is_checked('#wtForm [name=form_type][value=pnd3]'))
    pg.select_option('#wtItems [name=type]', 'interest')
    ok('ดอกเบี้ยจ่ายบุคคลธรรมดา → 15%', pg.input_value('#wtItems [name=rate]') == '15')
    pg.fill('#wtForm [name="payee.tax_id"]', '0105555000001'); pg.dispatch_event('#wtForm [name="payee.tax_id"]', 'change'); pg.select_option('#wtItems [name=type]', 'rent')
    pg.screenshot(path='/tmp/wht_form.png', full_page=True)
    n0 = len(POSTS); pg.click('#wtForm [data-wt="save"]'); pg.wait_for_timeout(800)
    sv = [x for x in POSTS[n0:] if x.get('action') == 'wht-certificate.save']
    ok('บันทึกส่ง type + code + อัตรา + ภ.ง.ด.53', sv and sv[0]['items'][0]['type'] == 'rent' and sv[0]['items'][0]['code'] == '5' and sv[0]['items'][0]['rate'] == 5 and sv[0]['form_type'] == 'pnd53', sv[:1])
    c.close()
    # ---------- 2. แก้ไขใบเดิม ----------
    c, pg = ctx(p, b); go(pg, '#fin/wht50/edit:c1')
    v = pg.inner_text('#wtForm')
    ok('แก้ไข: ใช้เลขที่เดิม + ต้องใส่เหตุผล + บอกให้พิมพ์ใหม่/ขอฉบับเดิมคืน', 'แก้ไขในใบเดิม (เลขที่ WTI-202612-0001)' in v and pg.locator('#wtForm [name=edit_reason][required]').count() == 1 and 'ขอฉบับเดิมคืน' in v)
    ok('แก้ไข: ประวัติฉบับก่อนหน้า', 'ประวัติการแก้ไข (1)' in v)
    n0 = len(POSTS); pg.click('#wtForm [data-wt="save"]'); pg.wait_for_timeout(500)
    ok('ไม่ใส่เหตุผล → ไม่ส่ง', not [x for x in POSTS[n0:] if x.get('action') == 'wht-certificate.save'])
    pg.fill('#wtForm [name=edit_reason]', 'ที่อยู่ผิด'); pg.click('#wtForm [data-wt="save"]'); pg.wait_for_timeout(800)
    sv = [x for x in POSTS[n0:] if x.get('action') == 'wht-certificate.save']
    ok('ใส่เหตุผล → ส่ง id เดิม + edit_reason', sv and sv[0]['id'] == 'c1' and sv[0]['edit_reason'] == 'ที่อยู่ผิด', sv[:1])
    c.close()
    ST['filed'] = True
    c, pg = ctx(p, b); go(pg, '#fin/wht50/edit:c1')
    ok('ยื่น ภ.ง.ด. แล้ว: แจ้งแก้ได้เฉพาะชื่อ/ที่อยู่ · ป.ป.01 · ยอดผิดให้ยกเลิกออกใหม่', 'ยื่น ภ.ง.ด. ของรายการนี้แล้ว' in pg.inner_text('#wtForm') and 'ป.ป.01' in pg.inner_text('#wtForm'))
    c.close()
    c, pg = ctx(p, b); go(pg, '#fin/wht50/c1')
    t = pg.inner_text('#fmContent') if pg.locator('#fmContent').count() else pg.inner_text('#view')
    ok('หน้าดูหนังสือ: ปุ่มแก้ไข + ป้ายฉบับแก้ไขครั้งที่ 1', pg.locator('[data-go="#wht50/edit:c1"]').count() == 1 and 'ฉบับแก้ไขครั้งที่ 1' in t, t[:300])
    c.close()
    # ---------- 3. ผังบัญชี: ผูกประเภทหัก ณ ที่จ่ายกับรหัสค่าใช้จ่าย (รวมรหัสใหม่) ----------
    c, pg = ctx(p, b); go(pg, '#fin/accounts')
    t = pg.inner_text('#view')
    ok('ผังบัญชี: คอลัมน์หัก ณ ที่จ่าย · ค่าเช่า 5% · ไม่หัก · ยังไม่ระบุ', 'หัก ณ ที่จ่าย' in t and 'ค่าเช่าทรัพย์สิน (อาคาร พื้นที่ เครื่อง) 5%' in t and 'ไม่หัก' in t and 'ยังไม่ระบุ' in t, t[:500])
    pg.click('[data-edit="a4"]'); pg.wait_for_timeout(300)
    pg.select_option('#fmA [name=wht_type]', 'service'); n0 = len(POSTS); pg.click('#fmA .fm-btn-primary'); pg.wait_for_timeout(700)
    sv = [x for x in POSTS[n0:] if x.get('action') == 'account.save']
    ok('แก้รหัส: เลือกประเภทหัก ณ ที่จ่าย → ส่ง wht_type', sv and sv[0].get('wht_type') == 'service', sv[:1])
    pg.click('#fmNewC'); pg.wait_for_timeout(300)
    ok('สร้างรหัสใหม่: มีช่องหัก ณ ที่จ่าย', pg.locator('#fmC [name=wht_type]').count() == 1)
    pg.fill('#fmC [name=account_name]', 'ค่าจ้างล้างแอร์'); pg.select_option('#fmC [name=wht_type]', 'hire'); n0 = len(POSTS); pg.click('#fmC .fm-btn-primary'); pg.wait_for_timeout(700)
    sv = [x for x in POSTS[n0:] if x.get('action') == 'account.save']
    ok('สร้างรหัสใหม่ → ส่ง wht_type ไปด้วย (ใช้ได้กับค่าใช้จ่ายในอนาคต)', sv and sv[0].get('wht_type') == 'hire' and sv[0].get('auto') == 'sub', sv[:1])
    c.close()
    # ---------- 4. ใบขอเบิก: เลือกหมวด → เติมอัตราหัก ณ ที่จ่าย ----------
    c, pg = ctx(p, b); go(pg, '#fin/expflow/new')
    pg.select_option('#ffReq [name=account_code]', '5201'); pg.wait_for_timeout(200)
    ok('ใบเบิก: เลือก 5201 ค่าเช่าพื้นที่ → หัก ณ ที่จ่าย 5%', pg.input_value('#ffReq [name=wht_rate]') == '5', pg.input_value('#ffReq [name=wht_rate]'))
    pg.select_option('#ffReq [name=account_code]', '5001'); pg.wait_for_timeout(200)
    ok('ใบเบิก: เลือกวัตถุดิบ → ไม่หัก', pg.input_value('#ffReq [name=wht_rate]') == '0')
    c.close()
    # มือถือ
    c, pg = ctx(p, b, 'iPhone 13'); go(pg, '#fin/wht50/new:doc1')
    ok('มือถือ: ฟอร์ม 50 ทวิ ไม่ล้นจอ', pg.locator('#wtItems [name=type]').count() == 1 and pg.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"))
    c.close(); b.close()
ok('ไม่มี error', not ERR, ERR)
print(f'ผ่าน {sum(R)} / {len(R)}')
raise SystemExit(0 if all(R) else 1)
