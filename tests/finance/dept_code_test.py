# รหัสแผนก · ขั้น Finance ตรวจเงินเดือน · Owner สร้างรหัสค่าใช้จ่ายรันเลขเอง (14 ธ.ค. 2569 · เจ้าของร้าน)
import json, re
from playwright.sync_api import sync_playwright
SUPA = 'https://ytxbnqosenolojifeikf.supabase.co/functions/v1/'
R = []; ERR = []; POSTS = []
def ok(n, c, x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ') + n, '' if c else x)
rd = lambda f: open(f, encoding='utf-8').read()
# ---------- กติกาในซอร์ส ----------
mig = rd('supabase/migrations/20261214_dept_no_payroll_check.sql')
ok('ฐานข้อมูล: รหัสแผนกรันเอง + ห้ามเปลี่ยน + เปลี่ยนชื่อแล้วตำแหน่งตาม', 'org_dept_no_assign' in mig and 'new.dept_no := old.dept_no' in mig and 'org_dept_rename' in mig)
ok('ฐานข้อมูล: ไม่แก้รายการบัญชีที่ล็อกแล้ว (เติมรหัสเฉพาะที่ยังไม่ลงบัญชี)', mig.count("status not in ('posted', 'paid', 'submitted', 'closed', 'reversed')") == 2)
jr = rd('supabase/functions/finance-api/journals.ts')
ok('Owner อนุมัติเงินเดือนไม่ได้ถ้า Finance ยังไม่ตรวจ', 'je.source_type === "payroll" && !je.checked_by' in jr)
pr = rd('supabase/functions/finance-api/payroll.ts')
ok('ขั้นตรวจ: เฉพาะฝ่าย Finance + คนส่งตรวจของตัวเองไม่ได้ + ตีกลับต้องมีเหตุผล', 'PAY_CHECKERS = ["approver", "accountant", "verifier"]' in pr and 'Maker–Checker' in pr and 'ระบุเหตุผลที่ตีกลับ' in pr)
ok('เงินเดือน Back Office อ้างรหัสแผนก', 'department_no: no' in pr and '"@" + (dept[r.empId] || "-")' in pr)
doc = rd('supabase/functions/finance-api/documents.ts')
ok('เอกสารใหม่ประทับรหัสแผนกของผู้สร้าง', 'actorDeptNo' in doc and 'department_no, created_by' in doc)
sc = rd('supabase/functions/finance-api/scope.ts')
ok('Back Office เห็นเอกสารแผนกตัวเองด้วยรหัส (เปลี่ยนชื่อแล้วยังเห็น)', 'd.department_no = ${s.no}' in sc)
ad = rd('supabase/functions/finance-api/admin.ts')
ok('รหัสค่าใช้จ่าย: รันต่อจากล่าสุดในหมวด ≤ 99 · หมวดใหม่ XX00 ต่อจากหมวดล่าสุด · Owner เท่านั้น', 'base + 99' in ad and 'lastH + 100' in ad and re.search(r'export async function saveAccount[^{]*\{\s*need\(u, "admin"\)', ad))
hp = rd('supabase/functions/hr-position-api/index.ts')
ok('HR: สร้างแผนกไม่ต้องกรอกรหัส · เปลี่ยนชื่อด้วย id', "if (!code)" in hp and 'update public.org_departments set name=${name}' in hp)
# ---------- หน้าจอ Finance › ผังบัญชี ----------
ACC = [{'id': 'h56', 'account_code': '5600', 'account_name': 'ค่าซ่อมแซม', 'account_type': 'expense', 'pnl_group': 'operating', 'allow_post': False, 'is_active': True},
       {'id': 'a1', 'account_code': '5601', 'account_name': 'ซ่อมบำรุงเครื่อง', 'account_type': 'expense', 'pnl_group': 'operating', 'allow_post': True, 'is_active': True},
       {'id': 'a2', 'account_code': '5602', 'account_name': 'วัสดุ', 'account_type': 'expense', 'pnl_group': 'operating', 'allow_post': True, 'is_active': True},
       {'id': 'a4', 'account_code': '5604', 'account_name': 'ทำความสะอาด', 'account_type': 'expense', 'pnl_group': 'operating', 'allow_post': True, 'is_active': True}] + \
      [{'id': 'h%d' % n, 'account_code': '%d' % n, 'account_name': 'หมวด %d' % n, 'account_type': 'expense', 'pnl_group': 'operating', 'allow_post': False, 'is_active': True} for n in range(5000, 6000, 100) if n != 5600]
H = {'access-control-allow-origin': '*'}
def fin(r):
    q = r.request
    if q.method == 'OPTIONS': return r.fulfill(status=200, headers={**H, 'access-control-allow-headers': '*'})
    J = lambda d: r.fulfill(status=200, content_type='application/json', headers=H, body=json.dumps({'ok': True, 'data': d}))
    if q.method == 'POST':
        b = json.loads(q.post_data or '{}'); POSTS.append(b)
        return J({'id': 'new', 'account_code': '5603' if b.get('auto') == 'sub' else '6000', 'account_name': b.get('account_name')})
    if 'action=session' in q.url: return J({'company': {'name': 'PJD', 'environment': 'production'}, 'actor': {'displayName': 'Owner', 'role': 'owner', 'ref': 'owner'}, 'capabilities': {'admin': True, 'approve': True, 'read': True, 'write': True, 'coa': True}})
    if 'action=accounts' in q.url: return J({'items': ACC})
    return J({})
with sync_playwright() as p:
    b = p.chromium.launch()
    for dev in [None, 'iPhone 13']:
        c = b.new_context(**(p.devices[dev] if dev else {'viewport': {'width': 1366, 'height': 900}}), service_workers='block')
        c.route(SUPA + 'backoffice**', lambda r: r.fulfill(response=r.fetch(url=r.request.url.replace(SUPA + 'backoffice', 'http://127.0.0.1:8798/functions/v1/backoffice'))))
        c.route('**/fonts.g*/**', lambda r: r.abort()); c.route('**/cdnjs.cloudflare.com/**', lambda r: r.abort())
        c.route(SUPA + 'hr-position-api**', lambda r: r.fulfill(status=200, body='{"ok":true,"positions":[]}'))
        c.route(SUPA + 'finance-api**', fin)
        pg = c.new_page(); pg.on('pageerror', lambda e: ERR.append(str(e)[:200]))
        pg.goto('http://localhost:8767/css/app.css'); pg.evaluate("sessionStorage.setItem('amz.tok','tok_owner')")
        pg.goto('http://localhost:8767/index.html#fin/accounts'); pg.wait_for_timeout(3500)
        w = ' มือถือ' if dev else ''
        ok(f'ผังบัญชี{w}: Owner เห็นปุ่ม "＋ รหัสค่าใช้จ่าย"', pg.locator('#fmNewC').count() == 1)
        pg.click('#fmNewC'); pg.wait_for_timeout(400)
        pg.select_option('select[name="parent"]', 'h56'); pg.wait_for_timeout(100)
        ok(f'รหัสย่อย{w}: รันต่อจากรหัสล่าสุดในหมวด 5600 (5601 5602 5604) → 5605', 'รหัสที่จะได้: 5605' in pg.inner_text('#fmCno'), pg.inner_text('#fmCno'))
        pg.select_option('select[name="parent"]', '__new'); pg.wait_for_timeout(100)
        ok(f'หมวดใหม่{w}: 5000–5900 เต็ม → 6000 + ต้องเลือกส่วนในงบ', 'รหัสหมวดที่จะได้: 6000' in pg.inner_text('#fmCno') and pg.locator('#fmCg').is_visible(), pg.inner_text('#fmCno'))
        pg.select_option('select[name="parent"]', 'h56'); pg.fill('#fmC input[name="account_name"]', 'ล้างแอร์')
        pg.click('#fmC .fm-btn-primary'); pg.wait_for_timeout(800)
        ok(f'บันทึก{w}: ส่ง auto=sub + หมวด (ไม่ส่งรหัสเอง)', POSTS and POSTS[-1].get('auto') == 'sub' and POSTS[-1].get('parent_id') == 'h56' and 'account_code' not in POSTS[-1], POSTS[-1:] )
        ok(f'ไม่ล้นจอ{w}', pg.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"))
        c.close()
    b.close()
ok('ไม่มี error', not ERR, ERR)
print(f'ผ่าน {sum(R)} / {len(R)}')
