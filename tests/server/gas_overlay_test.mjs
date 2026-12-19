// โค้ดเสริมฝั่งเซิร์ฟเวอร์ (supabase/functions/backoffice/gas-overlay.ts) — HR Controller เห็นเงินเดือนทุกคน (19 ธ.ค. 2569)
// รันโค้ดเสริมต่อท้ายตัวจำลองกติกาเงินเดือนเดิม (ชื่อฟังก์ชัน/ลายเซ็นเดียวกับ 73_SalaryPrivacy) แล้วตรวจผล
import fs from 'node:fs';
let pass = 0, fail = 0;
const ok = (n, c, x) => { if (c) { pass++; console.log('✓ ' + n); } else { fail++; console.log('✗ ' + n, x === undefined ? '' : JSON.stringify(x)); } };
const src = fs.readFileSync(new URL('../../supabase/functions/backoffice/gas-overlay.ts', import.meta.url), 'utf8');
const ov = src.slice(src.indexOf('String.raw`') + 11, src.lastIndexOf('`'));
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
ok('index.ts ต่อท้ายโค้ดเสริมก่อนรัน', /compileGas\(src \+ '\\n' \+ GAS_OVERLAY\)/.test(idx));
const sp = fs.readFileSync(new URL('../../js/salary-privacy.js', import.meta.url), 'utf8');
ok('หน้าเว็บ: ธง salaryAll = เห็นทุกคน', /m\.salaryAll === true\) return true/.test(sp));
console.log(`ผ่าน ${pass} / ${pass + fail}`);
process.exit(fail ? 1 : 0);
