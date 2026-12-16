# Finance › สินทรัพย์ถาวร (14 ธ.ค. 2569 · เจ้าของร้าน: Fixed Asset Management · รหัส + ราคา · Write off + ซื้อทดแทน + ผู้อนุมัติ · เกณฑ์ 3,000 บาท)
# สูตรค่าเสื่อม/ตัดจำหน่าย ทดสอบใน fin_ts_test.mjs · ที่นี่ทดสอบหน้าจอ + สิทธิ์ + ข้อมูลที่ส่ง (finance-api จำลอง)
import json, re
from playwright.sync_api import sync_playwright
SUPA = 'https://ytxbnqosenolojifeikf.supabase.co/functions/v1/'
R = []; ERR = []; POSTS = []
def ok(n, c, x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ') + n, '' if c else x)
mig = open('supabase/migrations/20261214_fixed_assets.sql', encoding='utf-8').read()
srv = open('supabase/functions/finance-api/assets.ts', encoding='utf-8').read()
me = open('supabase/functions/finance-api/monthend.ts', encoding='utf-8').read()
idx = open('supabase/functions/finance-api/index.ts', encoding='utf-8').read()
ok('เกณฑ์ขึ้นทะเบียนเริ่มต้น 3,000 บาท (แก้ได้ที่ตั้งค่า)', 'cap_threshold numeric(14,2) not null default 3000' in mig and 'ราคาต่ำกว่าเกณฑ์' in srv)
ok('ตารางใช้ผ่าน finance-api เท่านั้น (ปิด anon/authenticated)', 'from anon, authenticated' in mig and mig.count('enable row level security') == 5)
ok('ค่าเสื่อมสร้างพร้อมรายการสิ้นเดือน (Dr 5802 / Cr 1590)', 'monthEndDepreciation(tx, u, m)' in me and '"5802"' in srv and '"1590"' in srv)
ok('ขั้นอนุมัติ: แจ้ง → Finance ตรวจ (ห้ามผู้แจ้ง · Owner ตรวจแทนไม่ได้) → Owner อนุมัติ', 'ผู้แจ้งตรวจรายการของตัวเองไม่ได้' in srv and 'CHECKERS = ["approver", "accountant", "verifier"]' in srv and 'ต้องให้ Finance ตรวจก่อน Owner จึงอนุมัติได้' in srv and 'u.role !== "owner"' in srv)
ok('ของทดแทนต้องแจ้งตัดจำหน่ายของเดิมก่อน + ผูกสองทาง', 'แจ้งตัดจำหน่ายของเดิมก่อน' in srv and 'replacement_asset_id = ${a.id}' in srv)
ok('ผู้จัดการ: ดู/แจ้งตัดจำหน่าย · Finance Controller: ตรวจได้', 'assets: FA.listAssets, asset: FA.getAsset' in idx and '"asset.dispose": FA.reportDisposal' in idx and '"asset.dispose.check": FA.checkDisposal' in idx and 'CHECKERS = ["approver", "accountant", "verifier"]' in srv)
CATS = [{'id': 'c1', 'code': 'EQ', 'name': 'เครื่องชงกาแฟ / อุปกรณ์ร้าน', 'useful_life_months': 60, 'is_active': True}, {'id': 'c2', 'code': 'IT', 'name': 'คอมพิวเตอร์ / POS', 'useful_life_months': 36, 'is_active': True}]
def A(**k):
    base = {'id': 'a1', 'asset_code': 'FA-EQ-0001', 'name': 'เครื่องชงกาแฟ 2 หัว', 'category_id': 'c1', 'category_code': 'EQ', 'category_name': 'เครื่องชงกาแฟ / อุปกรณ์ร้าน', 'branch_code': 'B0001', 'department_no': None,
      'serial_no': 'SN-1', 'location': 'บาร์', 'note': '', 'acquired_date': '2026-01-10', 'in_service_date': '2026-01-16', 'cost': 120000, 'salvage_value': 1, 'useful_life_months': 60, 'source': 'purchase',
      'source_document_id': 'd1', 'capitalize_entry_key': None, 'replaces_asset_id': None, 'status': 'active', 'disposed_at': None, 'created_by': 'u:acc', 'created_at': '2026-01-10T03:00:00Z',
      'accum': 20000, 'book_value': 100000, 'dep_month': 2000, 'monthly': 2000, 'dep_due': 21000, 'replaced_by_code': None, 'replaces_code': None}
    base.update(k); return base
ITEMS = [A(), A(id='a2', asset_code='FA-EQ-0002', name='เครื่องบดเมล็ด (ของเดิม)', source='legacy', cost=25000, accum=0, book_value=None, dep_month=0, monthly=0, status='disposed', replaced_by_code='FA-EQ-0003'),
  A(id='a3', asset_code='FA-EQ-0003', name='เครื่องบดเมล็ดใหม่', cost=18000, accum=0, book_value=18000, replaces_asset_id='a2', replaces_code='FA-EQ-0002'),
  A(id='a4', asset_code='FA-IT-0001', name='POS', category_code='IT', branch_code=None, department_no='D05', cost=30000, status='disposal_pending')]
DISP = [{'id': 'x1', 'asset_id': 'a4', 'kind': 'damaged', 'reason': 'จอเสีย ซ่อมไม่คุ้ม', 'event_date': '2026-12-10', 'proceeds': 0, 'replace_needed': True, 'replace_note': 'POS รุ่นใหม่ ~25,000', 'status': 'reported',
  'reported_by': 'u:mgr', 'reported_at': '2026-12-10T03:00:00Z', 'asset_code': 'FA-IT-0001', 'name': 'POS', 'branch_code': None, 'department_no': 'D05', 'source': 'purchase'},
  {'id': 'x2', 'asset_id': 'a1', 'kind': 'sold', 'reason': 'ขายต่อ', 'event_date': '2026-12-11', 'proceeds': 60000, 'replace_needed': False, 'status': 'checked', 'reported_by': 'u:mgr', 'reported_at': '2026-12-11T03:00:00Z',
  'checked_by': 'u:acc', 'checked_at': '2026-12-12T03:00:00Z', 'asset_code': 'FA-EQ-0001', 'name': 'เครื่องชงกาแฟ 2 หัว', 'branch_code': 'B0001', 'source': 'purchase'}]
ST = {'role': 'owner'}
def LIST():
    r = ST['role']
    return {'settings': {'cap_threshold': 3000, 'salvage_value': 1}, 'categories': CATS, 'items': ITEMS, 'disposals': DISP, 'departments': [{'no': 'D04', 'name': 'HR'}, {'no': 'D05', 'name': 'IT Advance'}],
      'summary': {'count': 3, 'cost': 168000, 'accum': 20000, 'book': 118000, 'monthly': 2000, 'legacy': 0},
      'can': {'write': r in ('owner', 'accountant', 'approver'), 'report': r in ('owner', 'accountant', 'approver', 'manager'), 'check': r in ('accountant', 'approver', 'verifier'), 'approve': r == 'owner'}}
DETAIL = {'a3': {'asset': ITEMS[2], 'document': {'id': 'd9', 'document_number': 'EXP-202612-0009', 'document_date': '2026-12-01', 'document_type': 'expense'},
  'depreciation': [{'month': '2026-11', 'amount': 300, 'journal_number': 'JV-202611-00011', 'status': 'posted'}, {'month': '2026-12', 'amount': 300, 'journal_number': None, 'status': 'pending_review'}],
  'disposals': [], 'replaces': {'id': 'a2', 'asset_code': 'FA-EQ-0002', 'name': 'เครื่องบดเมล็ด (ของเดิม)', 'kind': 'damaged', 'event_date': '2026-11-20', 'reason': 'มอเตอร์ไหม้', 'approved_by': 'owner', 'approved_at': '2026-11-22T03:00:00Z'},
  'replaced_by': [], 'kinds': {}}}
DETAIL['a2'] = {**DETAIL['a3'], 'asset': ITEMS[1], 'replaces': None, 'replaced_by': [{'id': 'a3', 'asset_code': 'FA-EQ-0003', 'name': 'เครื่องบดเมล็ดใหม่', 'acquired_date': '2026-11-25', 'cost': 18000, 'created_by': 'u:acc'}], 'depreciation': [],
  'disposals': [{'id': 'x0', 'kind': 'damaged', 'event_date': '2026-11-20', 'reason': 'มอเตอร์ไหม้', 'status': 'approved', 'reported_by': 'u:mgr', 'reported_at': '2026-11-20T03:00:00Z', 'checked_by': 'u:acc', 'checked_at': '2026-11-21T03:00:00Z', 'approved_by': 'owner', 'approved_at': '2026-11-22T03:00:00Z', 'replace_needed': True, 'replace_note': 'ซื้อใหม่', 'book_value': None, 'proceeds': 0}]}
DETAIL['a1'] = {**DETAIL['a3'], 'asset': ITEMS[0], 'replaces': None, 'depreciation': []}
H = {'access-control-allow-origin': '*'}
def fin(r):
    q = r.request
    if q.method == 'OPTIONS': return r.fulfill(status=200, headers={**H, 'access-control-allow-headers': '*'})
    J = lambda d: r.fulfill(status=200, content_type='application/json', headers=H, body=json.dumps({'ok': True, 'data': d}))
    if q.method == 'POST':
        b = json.loads(q.post_data or '{}'); POSTS.append(b)
        if b.get('action') == 'asset.save': return J({'id': 'a9', 'asset_code': 'FA-EQ-0004', 'capitalize_entry': 'fa-cap:FA-EQ-0004'})
        return J({'id': b.get('id'), 'status': 'ok'})
    if 'action=session' in q.url:
        r0 = ST['role']; caps = {'admin': r0 == 'owner', 'approve': r0 in ('owner', 'approver'), 'write': r0 in ('owner', 'accountant', 'approver'), 'request': True, 'read': True}
        return J({'company': {'name': 'PJD', 'environment': 'uat'}, 'actor': {'displayName': 'x', 'role': r0, 'ref': 'owner' if r0 == 'owner' else 'u:' + r0}, 'capabilities': caps})
    if 'action=assets' in q.url: return J(LIST())
    m = re.search(r'action=asset&id=(\w+)', q.url) or re.search(r'action=asset&.*id=(\w+)', q.url)
    if 'action=asset&' in q.url and m: return J(DETAIL.get(m.group(1), DETAIL['a1']))
    if 'action=documents' in q.url: return J({'items': [{'id': 'd9', 'document_number': 'EXP-202612-0009', 'document_date': '2026-12-01', 'status': 'posted', 'grand_total': 18000}]})
    if 'action=expense-flow' in q.url: return J({'counts': {'todo': 0}, 'items': []})
    return J({'items': []})
def ctx(p, b, dev=None):
    c = b.new_context(**(p.devices[dev] if dev else {'viewport': {'width': 1366, 'height': 900}}), service_workers='block')
    c.route(SUPA + 'backoffice**', lambda r: r.fulfill(response=r.fetch(url=r.request.url.replace(SUPA + 'backoffice', 'http://127.0.0.1:8798/functions/v1/backoffice'))))
    c.route('**/fonts.g*/**', lambda r: r.abort()); c.route('**/cdnjs.cloudflare.com/**', lambda r: r.abort())
    c.route(SUPA + 'hr-position-api**', lambda r: r.fulfill(status=200, body='{"ok":true,"positions":[]}'))
    c.route(SUPA + 'finance-api**', fin)
    pg = c.new_page(); pg.on('pageerror', lambda e: ERR.append(str(e)[:200])); return c, pg
def go(pg, tok, h, wait=3500):
    pg.goto('http://localhost:8767/css/app.css'); pg.evaluate(f"sessionStorage.setItem('amz.tok','{tok}')")
    pg.goto('http://localhost:8767/index.html' + h); pg.wait_for_timeout(wait)
def nav(pg, h): pg.evaluate(f"location.hash='{h}'"); pg.wait_for_timeout(1500)
def answer(pg, text=''):
    pg.wait_for_selector('#fmAskOk', timeout=5000)
    if text and pg.locator('.fm-dialog input, .fm-dialog textarea').count(): pg.locator('.fm-dialog input, .fm-dialog textarea').first.fill(text)
    pg.click('#fmAskOk'); pg.wait_for_timeout(700)
with sync_playwright() as p:
    b = p.chromium.launch()
    # ---------- Owner: ทะเบียน ----------
    c, pg = ctx(p, b); go(pg, 'tok_owner', '#fin/assets')
    ok('เมนู Finance › บัญชี มี "สินทรัพย์ถาวร"', 'สินทรัพย์ถาวร' in pg.inner_text('#nav'))
    v = pg.inner_text('#fmContent')
    ok('ทะเบียน: เกณฑ์ 3,000 บาท + ราคาทุน / ค่าเสื่อมสะสม / มูลค่าคงเหลือ / ค่าเสื่อมเดือนนี้', '3,000' in v and '168,000' in v and '20,000' in v and '118,000' in v and 'ค่าเสื่อมเดือนนี้' in v, v[:500])
    ok('ทะเบียน: แสดงสินทรัพย์ใช้งาน + ป้ายทดแทน', pg.locator('.fa-tbl tbody tr').count() == 3 and 'ทดแทน FA-EQ-0002' in v)
    pg.click('.fm-tabs [data-tab="gone"]'); pg.wait_for_timeout(300)
    t = pg.inner_text('#faBody')
    ok('แท็บตัดจำหน่ายแล้ว: ของเดิม + "ทดแทนแล้วด้วย FA-EQ-0003"', 'FA-EQ-0002' in t and 'ของเดิม' in t and 'ทดแทนแล้วด้วย FA-EQ-0003' in t, t[:300])
    pg.click('.fm-tabs [data-tab="pend"]'); pg.wait_for_timeout(300)
    t = pg.inner_text('#faBody')
    ok('รอดำเนินการ: รอ Finance ตรวจ / รอ Owner อนุมัติ + รายละเอียดของทดแทน', 'รอ Finance ตรวจ' in t and 'รอ Owner อนุมัติ' in t and 'POS รุ่นใหม่' in t and 'ขายได้ 60,000' in t, t[:400])
    ok('Owner: ไม่มีปุ่มตรวจแทน Finance · มีปุ่มอนุมัติรายการที่ Finance ตรวจแล้ว', pg.locator('[data-fa^="check:"]').count() == 0 and pg.locator('[data-fa="approve:x2"]').count() == 1)
    n0 = len(POSTS); pg.click('[data-fa="approve:x2"]'); answer(pg, 'ok')
    sv = [x for x in POSTS[n0:] if x.get('action') == 'asset.dispose.approve']
    ok('Owner อนุมัติ → ส่ง asset.dispose.approve', sv and sv[0]['id'] == 'x2' and sv[0]['decision'] == 'approve', sv)
    pg.screenshot(path='/tmp/fa_pend.png', full_page=True)
    # ---------- รายละเอียด + สายทดแทน ----------
    nav(pg, '#fin/asset/a3'); v = pg.inner_text('#fmContent')
    ok('รายละเอียด: ราคาทุน / ค่าเสื่อม/เดือน / อายุ / มูลค่าคงเหลือ', '18,000' in v and 'ค่าเสื่อม/เดือน' in v and 'มูลค่าคงเหลือ' in v)
    ok('ประวัติทดแทน: ทดแทน FA-EQ-0002 — ชำรุด + เหตุ + Owner อนุมัติเมื่อไหร่', 'ประวัติการทดแทน' in v and 'FA-EQ-0002' in v and 'ชำรุด' in v and 'มอเตอร์ไหม้' in v and 'Owner อนุมัติ' in v, v[:700])
    ok('ค่าเสื่อมรายเดือน: ลงบัญชีแล้ว / รออนุมัติ + เลขสมุดรายวัน', 'JV-202611-00011' in v and 'ลงบัญชีแล้ว' in v and 'รออนุมัติ' in v)
    nav(pg, '#fin/asset/a2'); v = pg.inner_text('#fmContent')
    ok('ของเดิมที่ถูกทดแทน: ถูกทดแทนด้วย FA-EQ-0003 ซื้อเมื่อไหร่ + ขั้นอนุมัติครบ', 'ถูก ทดแทน ด้วย' in v.replace('ถูกทดแทน', 'ถูก ทดแทน') and 'FA-EQ-0003' in v and 'Finance ตรวจ' in v and 'Owner อนุมัติ' in v, v[:800])
    ok('ของเดิม: ไม่แสดงค่าเสื่อมแยก (อยู่ในเงินลงทุนเปิดร้าน)', 'ตัดจำหน่ายก้อนเดียวต่อสาขา' in v and 'ค่าเสื่อมราคารายเดือน' not in v)
    # ---------- แจ้งชำรุด ----------
    nav(pg, '#fin/asset/a1'); pg.click('#faDisp'); pg.wait_for_timeout(300)
    pg.check('#faD [name=kind][value=sold]'); pg.dispatch_event('#faD', 'change')
    ok('แจ้งขาย: มีช่องราคาขาย', not pg.locator('#faP').is_hidden())
    pg.fill('#faD [name=proceeds]', '50000'); pg.fill('#faD [name=reason]', 'เปลี่ยนรุ่น'); pg.check('#faD [name=replace_needed]'); pg.dispatch_event('#faD', 'change'); pg.fill('#faD [name=replace_note]', 'รุ่นใหม่ 3 หัว')
    n0 = len(POSTS); pg.click('#faD .fm-btn-primary'); pg.wait_for_timeout(800)
    sv = [x for x in POSTS[n0:] if x.get('action') == 'asset.dispose']
    ok('แจ้งตัดจำหน่าย → ส่ง เหตุ/ราคาขาย/ต้องซื้อทดแทน', sv and sv[0]['kind'] == 'sold' and sv[0]['proceeds'] == 50000 and sv[0]['replace_needed'] is True and sv[0]['replace_note'] == 'รุ่นใหม่ 3 หัว', sv)
    # ---------- ขึ้นทะเบียน ----------
    nav(pg, '#fin/asset/new'); pg.wait_for_timeout(500)
    pg.fill('#faF [name=name]', 'เครื่องปั่น'); pg.fill('#faF [name=cost]', '2500'); pg.dispatch_event('#faF [name=cost]', 'input')
    ok('ราคาต่ำกว่า 3,000 → เตือนให้ลงเป็นค่าใช้จ่าย 5603', 'ต่ำกว่าเกณฑ์' in pg.inner_text('#faTh') and '5603' in pg.inner_text('#faTh'))
    pg.check('#faF [name=source][value=legacy]'); pg.dispatch_event('#faF', 'change')
    ok('เลือก "ของเดิม" → ไม่คิดค่าเสื่อมแยก', 'ไม่คิดค่าเสื่อมแยก' in pg.inner_text('#faTh'))
    pg.check('#faF [name=source][value=purchase]'); pg.fill('#faF [name=cost]', '18000'); pg.select_option('#faF [name=source_document_id]', 'd9')
    n0 = len(POSTS); pg.click('#faF .fm-btn-primary'); pg.wait_for_timeout(1000)
    sv = [x for x in POSTS[n0:] if x.get('action') == 'asset.save']
    ok('ขึ้นทะเบียน → ส่งหมวด/ราคา/วันที่/เอกสารซื้อ', sv and sv[0]['category_id'] == 'c1' and sv[0]['cost'] == 18000 and sv[0]['source'] == 'purchase' and sv[0]['source_document_id'] == 'd9', sv)
    nav(pg, '#fin/asset/new:rep=a4'); pg.wait_for_timeout(500)
    ok('ขึ้นทะเบียนของทดแทน: เลือกของเดิมให้แล้ว + ชื่อเดิม', pg.input_value('#faF [name=replaces_asset_id]') == 'a4' and 'ขึ้นทะเบียนของทดแทน' in pg.inner_text('#fmContent'))
    pg.screenshot(path='/tmp/fa_form.png', full_page=True)
    c.close()
    # ---------- ฝ่ายบัญชี: ตรวจ ----------
    ST['role'] = 'accountant'
    c, pg = ctx(p, b); go(pg, 'tok_owner', '#fin/assets/pend')
    ok('ฝ่ายบัญชี: ตรวจได้ (ปุ่มตรวจ/ตีกลับ) · ไม่มีปุ่มอนุมัติของ Owner', pg.locator('[data-fa="check:x1"]').count() == 1 and pg.locator('[data-fa^="approve:"]').count() == 0)
    n0 = len(POSTS); pg.click('[data-fa="checkno:x1"]'); answer(pg, 'ขอใบประเมินช่าง')
    sv = [x for x in POSTS[n0:] if x.get('action') == 'asset.dispose.check']
    ok('Finance ตีกลับ → ต้องมีเหตุผล', sv and sv[0]['decision'] == 'return' and sv[0]['note'] == 'ขอใบประเมินช่าง', sv)
    c.close()
    # ---------- ผู้จัดการ ----------
    ST['role'] = 'manager'
    c, pg = ctx(p, b); go(pg, 'tok_owner', '#fin/assets')
    v = pg.inner_text('#fmContent')
    ok('ผู้จัดการ: เห็นทะเบียน · ไม่มีปุ่มขึ้นทะเบียน/ตั้งค่า', 'สินทรัพย์ถาวร' in v and pg.locator('[data-go="#asset/new"]').count() == 0 and pg.locator('#faSet').count() == 0)
    nav(pg, '#fin/asset/a1')
    ok('ผู้จัดการ: แจ้งชำรุดได้', pg.locator('#faDisp').count() == 1)
    c.close()
    ST['role'] = 'owner'
    c, pg = ctx(p, b, 'iPhone 13'); go(pg, 'tok_owner', '#fin/assets')
    ok('มือถือ: ไม่ล้นจอ', pg.locator('.fa-kpis').count() == 1 and pg.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"))
    c.close(); b.close()
ok('ไม่มี error', not ERR, ERR)
print(f'ผ่าน {sum(R)} / {len(R)}')
raise SystemExit(0 if all(R) else 1)
