# หน้าจอ ขอลบ / ขอแก้ไข รายการค่าใช้จ่ายที่ลงบัญชีแล้ว (19 ธ.ค. 2569 · เจ้าของร้าน · modules/finance/js/fin-adjust.js)
#  1. Finance Controller: หน้าเอกสาร → "ขอแก้ไขรายการ" แก้รหัส/ยอด/สาขา → ส่งคำขอ · "ขอลบรายการ" ต้องมีเหตุผล
#  2. Owner: หน้า "รออนุมัติ" เห็นคำขอ (เดิม → ใหม่ + เหตุผล) → อนุมัติ / ไม่อนุมัติ (ต้องมีเหตุผล)
#  3. Staff ไม่เห็นแผง (เซิร์ฟเวอร์ตอบ 403)
# รัน: python3 tests/hr/mock.py (8798) + python3 -m http.server 8767 ที่ root repo
import json
from playwright.sync_api import sync_playwright
SUPA = 'https://ytxbnqosenolojifeikf.supabase.co/functions/v1/'
H = {'access-control-allow-origin': '*'}
R = []; ERR = []; POSTS = []
def ok(n, c, x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ') + n, '' if c else x)
ST = {'role': 'verifier'}
CUR = {'date': '2026-11-21', 'branch_code': 'B0001', 'department': '', 'department_no': '', 'offset_account_id': 'cash', 'offset_code': '1000', 'document_number': 'EXP-202611-0009',
       'lines': [{'account_id': 'a1', 'account_code': '5301', 'account_name': 'ค่าไฟฟ้า', 'pnl_group': 'occupancy', 'amount': 1000}]}
AFTER = {**CUR, 'lines': [{'account_id': 'a3', 'account_code': '5303', 'account_name': 'ค่าโทรศัพท์', 'pnl_group': 'occupancy', 'amount': 800}]}
PEND = {'id': 'adj1', 'document_id': 'doc1', 'document_number': 'EXP-202611-0009', 'kind': 'edit', 'status': 'pending', 'reason': 'ลงรหัสผิด', 'before': CUR, 'after': AFTER,
        'requested_name': 'คุณการเงิน', 'requested_by': 'u:FC', 'requested_at': '2026-12-19T04:00:00Z'}
DOC = {'document': {'id': 'doc1', 'document_type': 'expense', 'document_number': 'EXP-202611-0009', 'document_date': '2026-11-21', 'status': 'posted', 'subtotal': 1000, 'vat_total': 0,
       'wht_total': 0, 'grand_total': 1000, 'branch_code': 'B0001', 'department': '', 'created_by': 'u:S', 'partner_name': 'การไฟฟ้า'},
       'lines': [{'line_no': 1, 'description': 'ค่าไฟ', 'account_code': '5301', 'quantity': 1, 'unit_price': 1000, 'vat_amount': 0, 'line_total': 1000}],
       'payments': [], 'journals': [{'id': 'j1', 'journal_number': 'JV-202611-00009', 'status': 'posted', 'journal_date': '2026-11-21'}], 'events': []}
def fin(r):
    q = r.request
    if q.method == 'OPTIONS': return r.fulfill(status=200, headers={**H, 'access-control-allow-headers': '*'})
    J = lambda d: r.fulfill(status=200, content_type='application/json', headers=H, body=json.dumps({'ok': True, 'data': d}))
    if q.method == 'POST':
        b = json.loads(q.post_data or '{}'); POSTS.append(b)
        if b.get('action') == 'adjust.request': return J({'id': 'adj9', 'status': 'approved' if ST['role'] == 'owner' else 'pending', 'journals': 2, 'snapshot_months': []})
        if b.get('action') == 'adjust.decide': return J({'id': b.get('id'), 'status': 'approved' if b.get('decision') == 'approve' else 'rejected', 'journals': 2, 'snapshot_months': ['2026-11:B0001']})
        return J({})
    u = q.url; own = ST['role'] == 'owner'
    if 'action=session' in u:
        return J({'company': {'name': 'PJD', 'environment': 'uat', 'vatRegistered': False}, 'actor': {'displayName': 'x', 'role': ST['role'], 'ref': 'owner' if own else 'u:FC'},
                  'capabilities': {'admin': own, 'approve': own, 'write': own or ST['role'] == 'verifier', 'request': True, 'read': True, 'verify': own}})
    if 'action=adjust.list' in u:
        if ST['role'] == 'staff': return r.fulfill(status=403, content_type='application/json', headers=H, body=json.dumps({'ok': False, 'error': 'ไม่มีสิทธิ์'}))
        if 'document_id=' in u:
            return J({'items': [], 'current': CUR, 'can': {'request': ST['role'] in ('owner', 'verifier'), 'decide': own},
                      'options': {'branches': [{'code': 'B0001', 'name': 'สาขา 1'}, {'code': 'B0002', 'name': 'สาขา 2'}], 'departments': [{'no': 'D04', 'name': 'HR'}],
                                  'codes': [{'account_code': '5301', 'account_name': 'ค่าไฟฟ้า'}, {'account_code': '5303', 'account_name': 'ค่าโทรศัพท์'}]}})
        return J({'items': [PEND], 'can': {'request': True, 'decide': own}})
    if 'action=document' in u and 'action=documents' not in u: return J(DOC)
    if 'action=approvals' in u: return J({'documents': [], 'payments': [], 'to_pay': [], 'journals': [], 'filings': []})
    if 'action=expense-flow' in u: return J({'counts': {}, 'items': []})
    if 'action=recurring' in u: return J({'active': False, 'runs': 0, 'from': None})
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
    # ---------- 1. Finance Controller ----------
    c, pg = ctx(p, b); go(pg, '#fin/document/doc1'); pg.wait_for_timeout(1500)
    panel = pg.locator('[data-fa="panel"]')
    ok('Controller: แผง "ลบ / แก้ไขรายการ" ในหน้าเอกสารที่ลงบัญชีแล้ว', panel.count() == 1, pg.locator('#fmContent').inner_text()[:300] if pg.locator('#fmContent').count() else '')
    ok('Controller: ปุ่มเป็น "ขอ…" (ส่งให้ Owner อนุมัติ)', panel.count() and 'ขอแก้ไขรายการ' in panel.inner_text() and 'ขอลบรายการ' in panel.inner_text())
    if panel.count():
        panel.locator('[data-fa="edit"]').click(); pg.wait_for_timeout(400)
        f = pg.locator('#faForm')
        ok('ฟอร์มแก้ไข: แสดงรายการปัจจุบัน + ช่อง วันที่ · สาขา · รหัส · ยอด · เหตุผล', f.count() == 1 and 'ค่าไฟฟ้า' in f.inner_text() and f.locator('[name=date]').input_value() == '2026-11-21' and f.locator('[name=unit]').input_value() == 'B0001')
        f.locator('[name=code]').first.select_option('5303'); f.locator('[name=amt]').first.fill('800')
        f.locator('[name=unit]').select_option('B0002')
        f.locator('.fm-btn-primary').click(); pg.wait_for_timeout(300)
        ok('ไม่ใส่เหตุผล = ส่งไม่ได้', last('adjust.request') is None)
        f.locator('[name=reason]').fill('ลงรหัสผิด เป็นค่าโทรศัพท์'); f.locator('.fm-btn-primary').click(); pg.wait_for_timeout(800)
        x = last('adjust.request') or {}
        ok('ส่งคำขอแก้ไข: รหัส 5303 · 800 บาท · ย้ายสาขา B0002 · เหตุผล', x.get('kind') == 'edit' and x.get('document_id') == 'doc1' and x.get('reason') == 'ลงรหัสผิด เป็นค่าโทรศัพท์'
           and x.get('changes', {}).get('lines') == [{'account_code': '5303', 'amount': 800}] and x.get('changes', {}).get('branch_code') == 'B0002' and x.get('changes', {}).get('date') == '2026-11-21', x)
        # ขอลบ
        go(pg, '#fin/document/doc1'); pg.wait_for_timeout(1500)
        pg.locator('[data-fa="delete"]').click(); pg.wait_for_timeout(300)
        ok('ขอลบ: อธิบายว่าเป็นการกลับรายการ ไม่ลบข้อมูลจริง', 'ไม่ลบข้อมูลจริง' in pg.locator('.fm-dialog').inner_text())
        pg.fill('#fmAskIn', 'ข้อมูลทดลอง'); pg.click('#fmAskOk'); pg.wait_for_timeout(700)
        x = last('adjust.request') or {}
        ok('ส่งคำขอลบ + เหตุผล', x.get('kind') == 'delete' and x.get('reason') == 'ข้อมูลทดลอง', x)
    c.close()
    # ---------- 2. Owner อนุมัติ ----------
    ST['role'] = 'owner'; c, pg = ctx(p, b); go(pg, '#fin/approvals'); pg.wait_for_timeout(1500)
    q = pg.locator('[data-fa="queue"]')
    ok('Owner: หน้า "รออนุมัติ" มีคำขอลบ/แก้ไข + เหตุผล + เดิม/ใหม่', q.count() == 1 and 'ลงรหัสผิด' in q.inner_text() and '5301' in q.inner_text() and '5303' in q.inner_text() and 'เดิม' in q.inner_text() and 'ใหม่' in q.inner_text(), q.inner_text()[:300] if q.count() else '')
    if q.count():
        q.locator('[data-fa="reject"]').click(); pg.wait_for_timeout(300); pg.click('#fmAskOk'); pg.wait_for_timeout(300)
        ok('ไม่อนุมัติ: ต้องมีเหตุผล', last('adjust.decide') is None)
        pg.fill('#fmAskIn', 'ยอดถูกแล้ว'); pg.click('#fmAskOk'); pg.wait_for_timeout(700)
        x = last('adjust.decide') or {}
        ok('ไม่อนุมัติ + เหตุผล', x.get('id') == 'adj1' and x.get('decision') == 'reject' and x.get('note') == 'ยอดถูกแล้ว', x)
        go(pg, '#fin/approvals'); pg.wait_for_timeout(1500)
        pg.locator('[data-fa="queue"] [data-fa="approve"]').click(); pg.wait_for_timeout(300); pg.click('#fmAskOk'); pg.wait_for_timeout(700)
        x = last('adjust.decide') or {}
        ok('อนุมัติ', x.get('decision') == 'approve' and x.get('id') == 'adj1', x)
    # Owner ในหน้าเอกสาร: ปุ่มทำทันที (ไม่มีคำว่า "ขอ")
    go(pg, '#fin/document/doc1'); pg.wait_for_timeout(1500)
    panel = pg.locator('[data-fa="panel"]')
    ok('Owner: ปุ่ม "แก้ไขรายการ" / "ลบรายการ" ทำทันที', panel.count() == 1 and 'ขอแก้ไข' not in panel.inner_text() and 'แก้ไขรายการ' in panel.inner_text() and 'Owner ทำได้ทันที' in panel.inner_text())
    c.close()
    # ---------- 3. Staff ----------
    ST['role'] = 'staff'; c, pg = ctx(p, b); go(pg, '#fin/document/doc1'); pg.wait_for_timeout(1500)
    ok('Staff: ไม่มีแผงลบ/แก้ไข', pg.locator('[data-fa="panel"]').count() == 0)
    c.close(); b.close()
ok('ไม่มี error ในหน้า', not ERR, ERR[:3])
print(f'ผ่าน {sum(R)} / {len(R)}')
raise SystemExit(0 if all(R) else 1)
