// โค้ดเสริมฝั่งเซิร์ฟเวอร์ (supabase/functions/backoffice/gas-overlay.ts) — HR Controller เห็นเงินเดือนทุกคน (19 ธ.ค. 2569)
// รันโค้ดเสริมต่อท้ายตัวจำลองกติกาเงินเดือนเดิม (ชื่อฟังก์ชัน/ลายเซ็นเดียวกับ 73_SalaryPrivacy) แล้วตรวจผล
import fs from 'node:fs';
let pass = 0, fail = 0;
const ok = (n, c, x) => { if (c) { pass++; console.log('✓ ' + n); } else { fail++; console.log('✗ ' + n, x === undefined ? '' : JSON.stringify(x)); } };
const src = fs.readFileSync(new URL('../../supabase/functions/backoffice/gas-overlay.ts', import.meta.url), 'utf8');
const raw = name => { const m = src.match(new RegExp('export const ' + name + ' = String\\.raw`([\\s\\S]*?)`;')); return m ? m[1] : ''; };
const ov = raw('GAS_OVERLAY'), ovHr = raw('GAS_OVERLAY_HR_CODE');
const base = `var PROPS = {SALARY_BO_VIEWERS: "bom,hrc", SALARY_ALL_VIEWERS: "hrc"};
var PropertiesService = {getScriptProperties: function () { return {getProperty: function (k) { return PROPS[k]; }}; }};
var EMPS = [{id: 's1', role: 'staff', rate: 15000}, {id: 'b2', role: 'verifier', rate: 30000}];
function salGroup_(e) { return e.role === 'staff' || e.role === 'manager' ? 'branch' : 'bo'; }
function salBoViewer_(sess) { if (!sess || sess.role !== 'hr') return false; return (',' + PROPS.SALARY_BO_VIEWERS + ',').indexOf(',' + sess.empId + ',') >= 0; }
function salCanSee_(sess, e, boOk) { if (!sess || !e) return false; if (sess.role === 'owner' || e.id === sess.empId) return true; return salGroup_(e) === 'branch' ? sess.role === 'hr' : !!boOk; }
function salFilter_(sess, r) { var bo = salBoViewer_(sess); r = Object.assign({}, r, {rows: EMPS.map(function (e) { return salCanSee_(sess, e, bo) ? e.rate : 'XXXX'; })}); if (bo) r.me = Object.assign({}, r.me, {salaryBO: true}); return r; }
var SESS = {h: {role: 'verifier', empId: 'hrc'}, f: {role: 'verifier', empId: 'fin'}, m: {role: 'hr', empId: 'bom'}, x: {role: 'hr', empId: 'hrx'}};
function session_(t) { if (!SESS[t]) throw new Error('SESSION'); return SESS[t]; }
var IN = {};
function route_(p) { return salFilter_(session_(p.t), IN); }
`;
const run = (withOv) => new Function(base + (withOv ? '\n' + ov : '') + '\n;return {f: function (t, r) { IN = r; return route_({t: t}); }};')();
const g = run(true), g0 = run(false);
const H = 'h', F = 'f', M = 'm', X = 'x';
ok('ก่อนแก้: HR Controller เห็น XXXX ทั้งหมด (ยืนยันต้นเหตุ)', g0.f(H, {me: {}}).rows.join() === 'XXXX,XXXX');
const h = g.f(H, {me: {}, boot: {me: {}}, token: 't'});
ok('HR Controller เห็นเงินเดือนพนักงานสาขา + Back Office', h.rows.join() === '15000,30000', h.rows);
ok('ธงหน้าเว็บ salaryAll + salaryBO (me / boot.me / token)', h.me.salaryAll && h.me.salaryBO && h.boot.me.salaryAll && h.salaryAll === true, h);
ok('Finance Controller ไม่เปลี่ยน (XXXX)', g.f(F, {me: {}}).rows.join() === 'XXXX,XXXX' && !g.f(F, {me: {}}).me.salaryAll);
ok('HR Manager เดิมไม่เปลี่ยน (เห็นทั้งหมด ไม่มีธง salaryAll)', g.f(M, {me: {}}).rows.join() === '15000,30000' && !g.f(M, {me: {}}).me.salaryAll);
ok('HR ทั่วไปเดิมไม่เปลี่ยน (สาขาเห็น · Back Office XXXX)', g.f(X, {me: {}}).rows.join() === '15000,XXXX');
// โค้ดหลักยังไม่มีกติกาเงินเดือนฝั่งเซิร์ฟเวอร์ (หน้าเว็บซ่อนเอง): ยังต้องได้ธง salaryAll
const noRule = new Function(`var PropertiesService = {getScriptProperties: function () { return {getProperty: function () { return "hrc"; }}; }};
function session_(t) { return {h: {role: 'verifier', empId: 'hrc'}, f: {role: 'verifier', empId: 'fin'}}[t]; }
function route_(p) { return {me: {name: 'x'}, rows: [15000]}; }` + ov + '\n;return function (t) { return route_({t: t}); };')();
ok('ไม่มีกติกาฝั่งเซิร์ฟเวอร์: HR Controller ได้ธง salaryAll · Finance Controller ไม่ได้', noRule('h').me.salaryAll === true && !noRule('f').me.salaryAll, noRule('h'));
const gNo = new Function('var PropertiesService = {};' + ov + '\n;return 1;');
let threw = false; try { gNo(); } catch (e) { threw = true; }
ok('โค้ดหลักไม่มีกติกาเงินเดือน = ข้ามเงียบ (ระบบไม่ล้ม)', !threw);
const idx = fs.readFileSync(new URL('../../supabase/functions/backoffice/index.ts', import.meta.url), 'utf8');
ok('index.ts ต่อท้ายโค้ดเสริมทั้ง 3 ชุดก่อนรัน', idx.includes("compileGas(src + '\\n' + GAS_OVERLAY + '\\n' + GAS_OVERLAY_HR_CODE + '\\n' + GAS_OVERLAY_UNAME)"));
const sp = fs.readFileSync(new URL('../../js/salary-privacy.js', import.meta.url), 'utf8');
ok('หน้าเว็บ: ธง salaryAll = เห็นทุกคน', /m\.salaryAll === true\) return true/.test(sp));

// ---------- 2) HR ออกรหัสเปิดใช้งานใหม่ (เลือกพนักงาน · คนตั้ง PIN แล้วก็ได้) ----------
const hrBase = `var LOG = [], PUSH = [], SAVED = [], SETUP_DAYS = 7;
var EMPS = {e1: {id: 'e1', branch: 'B1', code: 'E1'}, e2: {id: 'e2', branch: 'B2', code: 'E2'}, e3: {id: 'e3', branch: 'B1', code: 'E3'}, e4: {id: 'e4', branch: 'B1', code: 'E4'}, e5: {id: 'e5', branch: 'B1', code: 'E5'}, e6: {id: 'e6', branch: 'B1', code: 'E6', lineUserId: 'Lx'}};
var USERS = [{id: 'u1', empId: 'e1', username: 's1', role: 'staff', pinHash: 'h'}, {id: 'u2', empId: 'e2', username: 's2', role: 'staff', pinHash: 'h'}, {id: 'u3', empId: 'e3', username: 'h3', role: 'hr', pinHash: 'h'},
  {id: 'u4', empId: 'e4', username: 'f4', role: 'verifier', pinHash: 'h'}, {id: 'u5', empId: 'e5', username: 'n5', role: 'staff', pinHash: ''}, {id: 'u6', empId: 'e6', username: 's6', role: 'manager', pinHash: 'h'}];
function fail_(m, c) { var e = new Error(m); e.code = c || ''; throw e; }
function requirePerm_(s, k) { if (!k.some(function (x) { return (s.perms || []).indexOf(x) >= 0; })) fail_('PERM', 'PERM'); }
function can_(s, k) { return k.some(function (x) { return (s.perms || []).indexOf(x) >= 0; }); }
function byId_(o) { return o; } function readTable_() { return EMPS; } function usersAll_() { return USERS; }
function normRole_(r) { return String(r || ''); } function inScope_(s, b) { return (s.scope || []).indexOf(b) >= 0; }
function prepareSetup_(r) { r.pinHash = ''; return '123456'; } function upsertMany_(t, rows) { SAVED.push(rows[0]); }
function linePush_(to) { PUSH.push(to); return {ok: true}; } function log_(s, a, t, d) { LOG.push(a + ':' + d); }
function hrEmpAccess_(s, p) { return {base: true, empId: p.empId}; }`;
const hr = new Function(hrBase + '\n' + ovHr + '\n;return {go: function (s, p) { try { return hrEmpAccess_(s, p); } catch (e) { return {err: e.message}; } }, saved: SAVED, push: PUSH, log: LOG};')();
const HR = {role: 'hr', uid: 'u3', empId: 'e3', perms: ['hr'], scope: ['B1']}, CT = {role: 'verifier', uid: 'u9', empId: 'e9', perms: ['hr'], scope: []};
ok('ไม่ส่ง reissue = ทางเดิมของระบบ', hr.go(HR, {empId: 'e1'}).base === true);
ok('ยังไม่ตั้ง PIN = ทางเดิม (สร้างบัญชี/ออกรหัส)', hr.go(HR, {empId: 'e5', reissue: 1}).base === true);
const r1 = hr.go(HR, {empId: 'e1', reissue: 1});
ok('HR: Staff ในสาขาที่ดูแล ตั้ง PIN แล้ว → ได้รหัสใหม่ + PIN เดิมถูกล้าง + บันทึก log', r1.setupCode === '123456' && r1.reissued && hr.saved.some(x => x.id === 'u1' && x.pinHash === '') && hr.log.some(x => /ออกรหัสเปิดใช้งานใหม่/.test(x)), r1);
ok('HR: นอกสาขาที่ดูแล = ปฏิเสธ', /นอกสาขา/.test(hr.go(HR, {empId: 'e2', reissue: 1}).err || ''));
ok('HR: บัญชีตัวเอง = ปฏิเสธ', /ตัวเอง/.test(hr.go(HR, {empId: 'e3', reissue: 1}).err || ''));
ok('HR: Controller = ปฏิเสธ', /Owner/.test(hr.go(HR, {empId: 'e4', reissue: 1}).err || ''));
ok('HR Controller: ทุกสาขา + ตำแหน่ง HR ได้', hr.go(CT, {empId: 'e2', reissue: 1}).setupCode === '123456' && hr.go(CT, {empId: 'e3', reissue: 1}).setupCode === '123456');
ok('HR Controller: Controller อีกฝ่าย = ปฏิเสธ', /Owner/.test(hr.go(CT, {empId: 'e4', reissue: 1}).err || ''));
ok('ผูก LINE = ส่งรหัสเข้า LINE', hr.go(CT, {empId: 'e6', reissue: 1}).sentLine === true && hr.push.includes('Lx'));
ok('ไม่มีสิทธิ์ HR = ปฏิเสธ', hr.go({role: 'staff', uid: 'x', perms: []}, {empId: 'e1', reissue: 1}).err === 'PERM');

// ---------- ชื่อผู้ใช้ห้ามคำนำหน้าซ้อน (GAS_OVERLAY_UNAME · 19 ธ.ค. 2569) ----------
const ovUn = raw('GAS_OVERLAY_UNAME');
ok('GAS_OVERLAY_UNAME ต่อท้ายโค้ดหลักใน index.ts', ovUn && /GAS_OVERLAY_HR_CODE \+ '\\n' \+ GAS_OVERLAY_UNAME/.test(fs.readFileSync(new URL('../../supabase/functions/backoffice/index.ts', import.meta.url), 'utf8')));
ok('ไม่แตะการเข้าระบบ / PIN / สิทธิ์', !/userByName_\s*=|checkPin_|hashPin_|permsOf_|session_\s*=|login/i.test(ovUn));
const unBase = `var HR_PREFIXES=["owner_","admin_","hr_","mgr_","staff_"];
function hrBaseName_(name){var n=String(name||"").toLowerCase(),changed=true;while(changed){changed=false;HR_PREFIXES.forEach(function(p){if(n.indexOf(p)===0&&n.length>p.length){n=n.slice(p.length);changed=true}})}return n}
var ROLE_PREFIX={owner:"owner_",admin:"admin_",hr:"hr_",manager:"mgr_",staff:"staff_"};
var USERS=[{id:"u1",username:"h_phithaks",role:"verifier"},{id:"u2",username:"fv_jannarong",role:"verifier"},{id:"u3",username:"staff_test",role:"staff"},{id:"u4",username:"h_h_legacy",role:"verifier"}];
function usersAll_(){return USERS}
function fail_(m){throw new Error(m)}
var GUARDED=[];function guardUsers_(sess,rows){GUARDED.push(rows.length);return rows}
function hrRenameUser_(u,role,users){var pre=ROLE_PREFIX[role]||"",cur=String(u.username||"");if(!pre||cur.toLowerCase().indexOf(pre)===0)return"";return pre+hrBaseName_(cur)}
function userByName_(n){n=String(n).toLowerCase();return USERS.filter(function(u){return u.username.toLowerCase()===n})[0]||null}
`;
const un = new Function(unBase + '\n' + ovUn + '\n;return {g: function (rows) { try { guardUsers_({role:"owner"}, rows); return "ok"; } catch (e) { return e.message; } }, ren: hrRenameUser_, base: hrBaseName_, login: userByName_};')();
ok('สร้างใหม่ h_pae / f_somchai / staff_ann = ผ่าน', un.g([{username: 'h_pae'}]) === 'ok' && un.g([{username: 'f_somchai'}]) === 'ok' && un.g([{username: 'staff_ann'}]) === 'ok');
ok('สร้างใหม่ h_h_pae / f_fv_x / h_f_x / staff_h_x = ปฏิเสธ', ['h_h_pae', 'f_fv_x', 'h_f_x', 'staff_h_x', 'mgr_staff_y'].every(n => /ซ้อน/.test(un.g([{username: n}]))));
ok('แก้ชื่อบัญชีเดิมเป็นชื่อซ้อน = ปฏิเสธ', /ซ้อน/.test(un.g([{id: 'u1', username: 'h_h_phithaks'}])));
ok('บัญชีเดิมไม่ได้แก้ชื่อ = ผ่าน (รวมชื่อเก่า fv_ และชื่อซ้อนที่มีอยู่แล้ว)', un.g([{id: 'u2', username: 'fv_jannarong', name: 'x'}]) === 'ok' && un.g([{id: 'u4', username: 'H_H_legacy'}]) === 'ok' && un.g([{id: 'u1', status: 'active'}]) === 'ok');
ok('ผ่านการตรวจแล้วส่งต่อกติกาเดิม (ชื่อซ้ำ / คำนำหน้าตาม Role)', un.g([{username: 'h_new'}]) === 'ok');
ok('ย้าย Controller เป็น Staff → staff_phithaks (ไม่ใช่ staff_h_phithaks)', un.ren({username: 'h_phithaks'}, 'staff') === 'staff_phithaks' && un.ren({username: 'fv_jannarong'}, 'manager') === 'mgr_jannarong');
ok('ชื่อฐานเดิมไม่เปลี่ยน (staff_mgr_a → a · hr_joy → joy)', un.base('staff_mgr_a') === 'a' && un.base('hr_joy') === 'joy');
ok('เข้าระบบด้วยชื่อเดิมได้ตามปกติ (h_phithaks · fv_jannarong · ตัวพิมพ์ใหญ่)', un.login('h_phithaks').id === 'u1' && un.login('FV_Jannarong').id === 'u2');
console.log(`ผ่าน ${pass} / ${pass + fail}`);
process.exit(fail ? 1 : 0);
