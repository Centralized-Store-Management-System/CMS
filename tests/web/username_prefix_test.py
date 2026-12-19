# คำนำหน้าชื่อผู้ใช้ (19 ธ.ค. 2569 · เจ้าของร้าน: ช่อง Username ของ HR Controller แสดง h_phithaks ซ้ำกับป้าย h_)
#  ต้นเหตุ: openUser ตัดคำนำหน้าออกจากช่องกรอกทุก Role ยกเว้น Controller · onSave เติมเมื่อ "ยังไม่ขึ้นต้นด้วยคำนำหน้า" → f_fv_… / h_f_… / staff_h_…
#  ตรวจ: Create · Edit (ไม่แก้ = ชื่อเดิมทุกตัวอักษร · แก้ = คำนำหน้าเดียว) · พิมพ์คำนำหน้าเอง = ตัดออก · Duplicate (normalize) · ฝ่ายตามแผนก · ชื่อเดิม fv_ ไม่ถูกเปลี่ยน
#  (เข้าระบบ/การตรวจฝั่งเซิร์ฟเวอร์: tests/server/gas_overlay_test.mjs)
# รัน: python3 tests/hr/mock.py (8798) + python3 -m http.server 8767 ที่ root repo
import json, re, subprocess, urllib.request
from playwright.sync_api import sync_playwright
R = []; ERR = []
def ok(n, c, x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ') + n, '' if c else x)
MOCK = 'http://127.0.0.1:8798'
SUPA = 'https://ytxbnqosenolojifeikf.supabase.co/functions/v1/'
src = {f: open(f, encoding='utf-8').read() for f in ('index.html', 'owner.html', 'js/mod-users.js', 'js/hrsync.js', 'js/link-web.js', 'js/hr-position-perms.js')}
ok('index.html โหลด username-prefix.js ก่อน mod-users.js', re.search(r'username-prefix\.js\?v=[\d.]+"></script>\s*<script src="js/mod-users\.js', src['index.html']))
ok('owner.html โหลด username-prefix.js ก่อน link-web.js', re.search(r'username-prefix\.js\?v=[\d.]+"></script>\s*<script src="js/link-web\.js', src['owner.html']))
ok('ฟอร์ม / ซิงก์ HR / สร้างบัญชีจากตำแหน่ง / Owner IT ใช้กติกาเดียว', 'UNAME.compose' in src['js/mod-users.js'] and 'UNAME.renameFor' in src['js/hrsync.js'] and 'UNAME.prefixFor' in src['js/link-web.js'] and 'UNAME.compose' in src['js/hr-position-perms.js'])
ok('ไม่มีการตัดคำนำหน้าแบบยกเว้น Controller เหลือในฟอร์ม', 'if (!FREE_UNAME(u.role)) for' not in src['js/mod-users.js'])

# ---------- กติกาล้วน (node) ----------
JS = r"""
global.window = {}; global.S = {settings: {ctrlPrefix: 'f_,h_'}, t: {users: [
  {id:'U1',username:'h_phithaks',role:'verifier',empId:'E5'},{id:'U2',username:'fv_jannarong',role:'verifier',empId:'E4'},
  {id:'U3',username:'staff_somying',role:'staff'},{id:'U4',username:'h_h_legacy',role:'verifier'},{id:'owner',username:'owner',master:true}],
  employees: [{id:'E4',code:'E004',position:'Finance Controller',positionId:'pf'},{id:'E5',code:'E005',position:'HR Controller',positionId:'ph'},
              {id:'E7',code:'E007',position:'People Lead',positionId:'pp'}]}};
global.HR_POSITIONS = [{id:'pf',department_id:'df',name_th:'Finance Controller'},{id:'ph',department_id:'dh',name_th:'HR Controller'},{id:'pp',department_id:'dh',name_th:'People Lead'}];
global.HR_DEPARTMENTS = [{id:'df',department_code:'FINANCE'},{id:'dh',department_code:'HR'}];
global.empById = id => S.t.employees.find(e => e.id === id);
require(process.cwd() + '/js/username-prefix.js'); const U = window.UNAME; const out = {};
const tryc = f => { try { return f(); } catch (e) { return 'ERR:' + e.message; } };
out.prefixH = U.prefixFor('verifier','E5'); out.prefixF = U.prefixFor('verifier','E4'); out.prefixDept = U.prefixFor('verifier','E7');
out.prefixOld = (S.settings.ctrlPrefix = '', U.prefixFor('verifier','E5')); S.settings.ctrlPrefix = 'f_,h_';
out.roles = ['owner','admin','hr','manager','staff'].map(r => U.prefixFor(r));
out.newH = tryc(() => U.compose('verifier','E5','pae',null));
out.newTyped = tryc(() => U.compose('verifier','E5','h_pae',null));
out.newWrongPre = tryc(() => U.compose('verifier','E5','f_pae',null));
out.newDouble = tryc(() => U.compose('verifier','E5','h_h_pae',null));
out.newStaff = tryc(() => U.compose('staff',null,'staff_mgr_ann',null));
out.newEmpty = tryc(() => U.compose('verifier','E5','h_',null));
out.newBad = tryc(() => U.compose('staff',null,'สมชาย',null));
out.newLong = tryc(() => U.compose('staff',null,'abcdefghijklmnopq',null));
const O1 = {username:'h_phithaks',role:'verifier'}, O2 = {username:'fv_jannarong',role:'verifier'}, O4 = {username:'h_h_legacy',role:'verifier'};
out.editSame = tryc(() => U.compose('verifier','E5','phithaks',O1));
out.editSameUpper = tryc(() => U.compose('verifier','E5','PHITHAKS',{username:'H_Phithaks',role:'verifier'}));
out.editBase = tryc(() => U.compose('verifier','E5','phithak2',O1));
out.editFvSame = tryc(() => U.compose('verifier','E4','jannarong',O2));
out.editFvBase = tryc(() => U.compose('verifier','E4','jannarong2',O2));
out.editLegacySame = tryc(() => U.compose('verifier',null,'legacy',O4));
out.editRole = tryc(() => U.compose('staff',null,'phithaks',O1));
out.shownSame = U.shownPrefix('verifier','E4','jannarong',O2); out.shownBase = U.shownPrefix('verifier','E4','jannarong2',O2);
out.dup = U.duplicate('STAFF_Somying', 'U9'); out.dupSelf = U.duplicate('staff_somying', 'U3'); out.dupEmp = U.duplicate('e004', null);
out.dupOwner = U.duplicate('owner', null); out.dupFree = U.duplicate('h_newone', null); out.dupMaster = U.duplicate('Owner','U9');
out.renStaff = U.renameFor('h_phithaks','staff'); out.renCtrl = U.renameFor('staff_phithaksin','verifier','E5'); out.renKeep = U.renameFor('fv_jannarong','verifier','E4');
console.log(JSON.stringify(out));
"""
o = json.loads(subprocess.run(['node', '-e', JS], capture_output=True, text=True, check=True).stdout)
ok('Controller ใช้คำนำหน้าตามแผนก: HR = h_ · Finance = f_ (ชื่อตำแหน่งไม่มีคำว่า HR ก็ดูจากแผนก)', o['prefixH'] == 'h_' and o['prefixF'] == 'f_' and o['prefixDept'] == 'h_', o)
ok('เซิร์ฟเวอร์รุ่นเก่า (ไม่มี ctrlPrefix) = fv_ · Role อื่นคงเดิม', o['prefixOld'] == 'fv_' and o['roles'] == ['owner_', 'admin_', 'hr_', 'mgr_', 'staff_'], o)
ok('Create: pae → h_pae · พิมพ์ h_pae มาเอง → h_pae (ครั้งเดียว)', o['newH'] == 'h_pae' and o['newTyped'] == 'h_pae', o)
ok('Create: พิมพ์คำนำหน้าผิด/ซ้อน → คำนำหน้าเดียวที่ถูกต้อง (f_pae → h_pae · h_h_pae → h_pae · staff_mgr_ann → staff_ann)', o['newWrongPre'] == 'h_pae' and o['newDouble'] == 'h_pae' and o['newStaff'] == 'staff_ann', o)
ok('Create: ว่าง / ตัวอักษรไทย / ยาวเกิน 20 = แจ้งเตือน', o['newEmpty'].startswith('ERR:ใส่ชื่อต่อท้าย') and 'a-z' in o['newBad'] and '3–20' in o['newLong'], o)
ok('Edit ไม่แก้ชื่อ = ชื่อเดิมทุกตัวอักษร (h_phithaks · H_Phithaks · fv_jannarong · h_h_legacy)', o['editSame'] == 'h_phithaks' and o['editSameUpper'] == 'H_Phithaks' and o['editFvSame'] == 'fv_jannarong' and o['editLegacySame'] == 'h_h_legacy', o)
ok('Edit แก้ส่วนต่อท้าย = คำนำหน้าเดียวปัจจุบัน (h_phithak2 · fv_ เดิม → f_jannarong2 ไม่ใช่ f_fv_)', o['editBase'] == 'h_phithak2' and o['editFvBase'] == 'f_jannarong2', o)
ok('Edit เปลี่ยน Role Controller → Staff = staff_phithaks (ไม่ใช่ staff_h_phithaks)', o['editRole'] == 'staff_phithaks', o)
ok('ป้ายคำนำหน้าแสดงสิ่งที่จะบันทึกจริง (ไม่แก้ = fv_ · แก้แล้ว = f_)', o['shownSame'] == 'fv_' and o['shownBase'] == 'f_', o)
ok('Duplicate: ตัวพิมพ์ใหญ่/เล็กนับเป็นชื่อเดียว · ตัวเองไม่ซ้ำ · ซ้ำรหัสพนักงาน · owner สงวน', 'มีคนใช้แล้ว' in o['dup'] and o['dupSelf'] == '' and 'รหัสพนักงาน' in o['dupEmp'] and 'สงวน' in o['dupOwner'] and 'สงวน' in o['dupMaster'] and o['dupFree'] == '', o)
ok('ซิงก์เมื่อ Role เปลี่ยน: Controller → Staff = staff_phithaks · Staff → HR Controller = h_ · fv_ เดิมไม่เปลี่ยน', o['renStaff'] == 'staff_phithaks' and o['renCtrl'] == 'h_phithaksin' and o['renKeep'] == '', o)

# ---------- หน้าจอ User Management (mock) ----------
SEED_JS = """() => {
  S.settings.ctrlPrefix = 'f_,h_';
  S.t.employees.push({id:'E5',code:'E005',firstName:'พิทักษ์',nickname:'Phithaksin',role:'verifier',branch:'',branchAccess:'*',status:'ประจำ',position:'HR Controller'},
                     {id:'E4',code:'E004',firstName:'จันณรงค์',nickname:'Jannarong',role:'verifier',branch:'',branchAccess:'*',status:'ประจำ',position:'Finance Controller'});
  S.t.users.push({id:'U20',username:'h_phithaks',name:'Phithaksin',role:'verifier',status:'active',empId:'E5',perms:''},
                 {id:'U21',username:'fv_jannarong',name:'Jannarong',role:'verifier',status:'active',empId:'E4',perms:''});
}"""
def last_user_write():
    w = json.loads(urllib.request.urlopen(MOCK + '/state').read())['writes']
    rows = [r for x in w if x.get('table') == 'users' for r in x.get('rows', [])]
    return rows[-1] if rows else None
with sync_playwright() as p:
    b = p.chromium.launch()
    c = b.new_context(viewport={'width': 1366, 'height': 900}, service_workers='block')
    c.route('**/fonts.g*/**', lambda r: r.abort()); c.route('**/cdnjs.cloudflare.com/**', lambda r: r.abort()); c.route('**/cdn.jsdelivr.net/**', lambda r: r.abort())
    c.route(SUPA + '**', lambda r: r.fulfill(response=r.fetch(url=r.request.url.replace(SUPA + 'backoffice', MOCK + '/functions/v1/backoffice'))) if 'backoffice' in r.request.url else r.fulfill(status=200, content_type='application/json', body='{"ok":true,"data":{}}'))
    pg = c.new_page(); pg.on('pageerror', lambda e: ERR.append(str(e)[:200]))
    urllib.request.urlopen(MOCK + '/reset')
    pg.goto('http://localhost:8767/css/app.css'); pg.evaluate("sessionStorage.setItem('amz.tok','tok_owner')")
    pg.goto('http://localhost:8767/index.html#users'); pg.wait_for_timeout(3500)
    pg.evaluate(SEED_JS)
    def form(uid):
        pg.evaluate(f"() => {{ if (typeof closeSheet === 'function') closeSheet(); openUser('{uid}'); }}"); pg.wait_for_timeout(400)
        return pg.locator('.sheet [data-k=uname]'), pg.locator('.sheet [data-pre=uname]')
    def save():
        pg.click('.sheet [data-act=save]'); pg.wait_for_timeout(900)
        e = pg.locator('.sheet .err'); return e.inner_text() if e.count() and e.is_visible() else ''
    inp, pre = form('U20')
    ok('แก้ HR Controller: ป้าย h_ · ช่องกรอกแค่ phithaks (ไม่ซ้ำ h_)', pre.inner_text() == 'h_' and inp.input_value() == 'phithaks', (pre.inner_text(), inp.input_value()))
    err = save(); w = last_user_write()
    ok('บันทึกโดยไม่แก้ชื่อ = ส่ง h_phithaks เดิม', not err and w and w['username'] == 'h_phithaks', (err, w))
    inp, pre = form('U20'); inp.fill('h_phithak3'); pg.wait_for_timeout(200)
    ok('พิมพ์ h_ มาเอง = ช่องตัดออก + บอกเหตุผล', inp.input_value() == 'phithak3' and 'ไม่ต้องพิมพ์ h_' in pg.locator('.sheet .un-note').inner_text(), inp.input_value())
    err = save(); w = last_user_write()
    ok('บันทึกชื่อใหม่ = h_phithak3 (คำนำหน้าเดียว)', not err and w and w['username'] == 'h_phithak3', (err, w))
    inp, pre = form('U21')
    ok('แก้ Finance Controller ชื่อเดิม fv_: ป้าย fv_ · ช่อง jannarong', pre.inner_text() == 'fv_' and inp.input_value() == 'jannarong', (pre.inner_text(), inp.input_value()))
    pg.fill('.sheet [data-k=name]', 'Jannarong K.'); err = save(); w = last_user_write()
    ok('แก้ชื่อที่แสดงอย่างเดียว = ชื่อผู้ใช้ fv_jannarong ไม่เปลี่ยน', not err and w and w['username'] == 'fv_jannarong', (err, w))
    inp, pre = form('U21'); inp.fill('jannarong2'); pg.wait_for_timeout(200)
    ok('แก้ส่วนต่อท้าย: ป้ายเปลี่ยนเป็น f_ ทันที (สิ่งที่จะบันทึกจริง)', pre.inner_text() == 'f_', pre.inner_text())
    err = save(); w = last_user_write()
    ok('บันทึก = f_jannarong2 (ไม่ใช่ f_fv_jannarong2)', not err and w and w['username'] == 'f_jannarong2', (err, w))
    inp, pre = form('U11'); inp.fill('somchai'); pg.wait_for_timeout(150)
    pg.evaluate("() => { const r = document.querySelector('.sheet [data-k=role]'); if (r) { r.value = 'manager'; r.dispatchEvent(new Event('input', {bubbles: true})); r.dispatchEvent(new Event('change', {bubbles: true})); } }"); pg.wait_for_timeout(200)
    n0 = len(json.loads(urllib.request.urlopen(MOCK + '/state').read())['writes'])
    err = save()
    ok('Duplicate: mgr_somchai มีอยู่แล้ว = แจ้งก่อนส่ง (ไม่ส่งไปเซิร์ฟเวอร์)', 'มีคนใช้แล้ว' in err and len(json.loads(urllib.request.urlopen(MOCK + '/state').read())['writes']) == n0, err)
    pg.evaluate("() => { if (typeof closeSheet === 'function') closeSheet(); openUser(null, 'E3'); }"); pg.wait_for_timeout(400)
    pg.fill('.sheet [data-k=uname]', 'staff_mana'); pg.wait_for_timeout(150)
    ok('Create Staff: พิมพ์ staff_ มาเอง = ช่องเหลือ mana · ป้าย staff_', pg.locator('.sheet [data-k=uname]').input_value() == 'mana' and pg.locator('.sheet [data-pre=uname]').inner_text() == 'staff_')
    err = save(); w = last_user_write()
    ok('Create Staff บันทึก = staff_mana', not err and w and w['username'] == 'staff_mana', (err, w))
    b.close()
ok('ไม่มี error ในหน้า', not ERR, ERR[:3])
print(f'ผ่าน {sum(R)} / {len(R)}')
raise SystemExit(0 if all(R) else 1)
