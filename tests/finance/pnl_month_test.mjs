// กำไรขาดทุนรายเดือน (js/pnl-month.js) + รหัสรายจ่ายกลาง + เงินเดือน/สิ้นเดือนเข้า Finance (12 ธ.ค. 2569)
// กติกาเจ้าของร้าน: รายรับจากปิดยอดรายวัน · รายจ่ายทั้งหมดจาก Finance หลังอนุมัติ
// เดือนนี้หักอนุมัติแล้ว+ลงบัญชี · เดือนก่อนหักเฉพาะลงบัญชี · รออนุมัติไม่หัก · ยังไม่เข้า Finance = ประมาณการ ไม่หัก
// Back Office = ต้นทุนบริษัท การ์ดแยก แยกแผนก ไม่ปันเข้าสาขา (14 ธ.ค. 2569) · กำไรบริษัท = สาขารวม − Back Office · ยอดตรวจ finDeduct ตรงกติกาเซิร์ฟเวอร์
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

let ok = 0, bad = 0;
const t = (name, cond) => { if (cond) ok++; else { bad++; console.log('✗', name); } };
const near = (a, b) => Math.abs(a - b) < 0.011;
const root = new URL('../../', import.meta.url);
const rd = f => readFileSync(new URL(f, root), 'utf8');
const src = rd('js/pnl-month.js');
const num = v => Number(v) || 0, r2 = n => Math.round(n * 100) / 100;
const MODS = [{ key: 'acct', subs: [] }];
const ctx = {
  console, num, r2, MODS, ACT: {}, S: { token: 'x', t: { branches: [{ code: 'B1', status: 'เปิด' }, { code: 'B2', status: 'เปิด' }] }, route: {} },
  document: { querySelector: () => true, createElement: () => ({}), head: { appendChild() {} }, addEventListener() {} },
  addEventListener() {}, daysIn: () => 30, brOpenBy: () => true, esc: s => String(s), fmt: n => String(Math.round(n)),
  brFees: () => ({ investment: 72000, amortMonths: 72 }), usage: () => ({ issue: 1000, waste: 50, adj: 0 }), branchBy: () => null, today: () => '2026-12-12',
  payAll: () => [{ gross: 14500, employerSso: 750, split: { B1: 0.6, B2: 0.4 } }, { empId: 'H1', gross: 20000, employerSso: 875, split: { '': 1 } }, { empId: 'I1', gross: 30000, employerSso: 875, split: { '': 1 } }],
};
ctx.window = ctx;
vm.createContext(ctx);
vm.runInContext(src, ctx);
const { build, merge, stepsOf } = ctx.PNLM;
t('เมนูย่อย Monthly P&L ใต้ Accounting (สิทธิ์ pnl)', MODS[0].subs.some(s => s.key === 'pnlm' && s.perm.includes('pnl')));

const fin = (b, code, grp, state, amount, type = 'expense') => ({ branch_code: b, account_code: code, account_name: 'n' + code, pnl_group: grp, state, amount, account_type: type });
const data = (past, extra = {}) => ({
  month: '2026-11', current: !past, past, vat_registered: false,
  sales: [{ branch_code: 'B1', store: 60000, delivery: 10000, days: 30 }, { branch_code: 'B2', store: 30000, delivery: 0, days: 30 }],
  payroll: { closed: 2, total: 2, sent: 'posted' }, month_end: { B1: { stock: 'posted', amort: 'posted', sales: 'posted' }, B2: { stock: 'posted', amort: 'posted', sales: 'posted' } },
  saved: [], recurring: [], history: [], drift: [], unclassified: [], depts: { H1: 'D04', I1: 'D05' }, dept_names: { D00: 'ผู้บริหาร', D04: 'HR', D05: 'IT Advance' },
  finance: [
    fin('B1', '5101', 'salary', 'posted', 8700), fin('B1', '5001', 'cogs', 'posted', 1000), fin('B1', '5201', 'occupancy', 'posted', 25000),
    fin('B1', '5602', 'operating', 'posted', 400), fin('B1', '5602', 'operating', 'approved', 100), fin('B1', '5501', 'selling', 'pending', 700),
    fin('B1', '4100', 'rev_other', 'posted', 500, 'revenue'), fin('B1', '5801', 'amort', 'posted', 1000),
    fin('B2', '5001', 'cogs', 'posted', 500), fin('B2', '5801', 'amort', 'posted', 1000),
    { ...fin('', '5101', 'salary', 'posted', 20875), department: 'HR', department_no: 'D04' }, { ...fin('', '5904', 'operating', 'posted', 900), department: 'IT Advance', department_no: 'D05' },
  ], ...extra,
});
let B = build('2026-11', data(true));
const L = B.st.B1.lines, amt = c => L.filter(l => l.code === c && !l.est).reduce((a, l) => a + l.amount, 0);
t('รายรับหน้าร้าน/เดลิเวอรี่ = ปิดยอดรายวัน', near(amt('4010'), 60000) && near(amt('4020'), 10000));
t('รายได้อื่นจาก Finance (4100) เข้ารายรับ', L.some(l => l.group === 'rev' && l.code === '4100' && near(l.amount, 500)));
t('เงินเดือนจาก Finance (5101) หมวดพนักงาน', L.some(l => l.group === 'salary' && l.code === '5101' && near(l.amount, 8700)));
t('ค่าเช่าจาก Finance (5201)', near(amt('5201'), 25000));
t('เดือนก่อน: อนุมัติแต่ยังไม่ลงบัญชี ไม่หัก', near(amt('5602'), 400));
t('รออนุมัติไม่หัก', near(amt('5501'), 0));
t('ส่งเข้า Finance ครบแล้ว → ไม่มีประมาณการ', !L.some(l => l.est));
t('สาขาไม่มีส่วนปันจาก Back Office แล้ว', B.bs.every(b => !B.st[b].lines.some(l => l.group === 'bo')));
const BOst = B.st[''];
t('Back Office เป็นงบของตัวเอง ยอดจ่ายครบ', B.hasBO && near(BOst.totals.cost, 20875 + 900) && near(BOst.totals.profit, -(20875 + 900)));
t('Back Office แยกแผนก HR / IT Advance', JSON.stringify(ctx.PNLM.deptsOf(BOst.lines).map(z => [z.dept, z.cost])) === JSON.stringify([['D04 · HR', 20875], ['D05 · IT Advance', 900]]));
const coP = merge([...B.bs.map(b => B.st[b]), BOst]).totals.profit, brP = B.bs.reduce((a, b) => a + B.st[b].totals.profit, 0);
t('กำไรบริษัท = กำไรสาขารวม − Back Office', near(coP, brP - (20875 + 900)));
const Bn = build('2026-11', data(false, { payroll: { closed: 0, total: 3, sent: 'not_sent' } }));
const boEst = Bn.st[''].lines.filter(l => l.est);
t('เงินเดือน Back Office ประมาณการแยกแผนก (ยังไม่ส่ง Finance)', boEst.length === 2 && boEst.some(l => l.dept === 'D04 · HR') && boEst.some(l => l.dept === 'D05 · IT Advance'), boEst);
t('finDeduct = ลงบัญชีแล้วของสาขา (รายได้อื่นหักออก)', near(B.st.B1.finDeduct, 8700 + 1000 + 25000 + 400 + 1000 - 500));
const all = merge(B.bs.map(b => B.st[b]));
t('รวมทุกสาขา = ผลรวมสาขา', near(all.totals.profit, B.bs.reduce((a, b) => a + B.st[b].totals.profit, 0)));
t('ขั้นตอนครบ 4/5 เมื่อทุกอย่างอนุมัติแล้ว (เหลือปิดเดือน)', stepsOf(data(true), B, 'B2').done === 4, stepsOf(data(true), B, 'B2'));

// เดือนปัจจุบัน: นับเฉพาะปิดงาน ลงบัญชีแล้ว (เจ้าของร้าน 17 ธ.ค. 2569 · เดิมอนุมัติแล้วหักด้วย)
B = build('2026-12', data(false));
t('เดือนนี้: หักเฉพาะปิดงาน ลงบัญชีแล้ว · อนุมัติแล้วยังไม่ปิดงาน = รอปิดงาน ไม่หัก', near(B.st.B1.lines.filter(l => l.code === '5602').reduce((a, l) => a + l.amount, 0), 400) && B.st.B1.pending.some(r => r.account_code === '5602' && r.state === 'approved'));

// ยังไม่เข้า Finance → ประมาณการ ไม่หัก
const d2 = data(true, { payroll: { closed: 2, total: 2, sent: 'not_sent' }, month_end: {} });
B = build('2026-11', d2);
const est = B.st.B1.lines.filter(l => l.est);
t('เงินเดือนยังไม่ส่ง → ประมาณการจาก HR (ไม่หัก)', est.some(l => l.group === 'salary' && near(l.amount, (14500 + 750) * 0.6)));
t('ยังไม่สร้างรายการสิ้นเดือน → วัตถุดิบ/ตัดจำหน่าย ประมาณการ', est.some(l => l.group === 'cogs') && est.some(l => l.group === 'amort'));
const real = B.st.B1.lines.filter(l => !l.est);
t('ประมาณการไม่รวมในกำไร', near(B.st.B1.totals.profit, real.filter(l => l.group === 'rev').reduce((a, l) => a + l.amount, 0) - real.filter(l => l.group !== 'rev').reduce((a, l) => a + l.amount, 0)));
const s2 = stepsOf(d2, B, 'B1');
t('ขั้นตอน: HR ยังไม่ส่งเงินเดือน + ยังไม่สร้างรายการสิ้นเดือน', s2.todo.includes('HR ยังไม่ส่งเงินเดือน') && s2.todo.includes('ยังไม่สร้างรายการสิ้นเดือน') && s2.needME, s2.todo);

// VAT
const dv = data(true); dv.vat_registered = true; B = build('2026-11', dv);
t('จด VAT: รายรับ = ยอดขาย / 1.07', near(B.st.B1.lines.find(l => l.code === '4010').amount, r2(60000 / 1.07)));

// หน้าจอ
Object.assign(ctx, { baht: n => String(Math.round(n)), thMonth: m => m, thDate: s => s, branchName: c => c || 'Back Office', empty: x => x, statRow: (a, b, c) => a + b + (c || ''), App: { render() {} } });
ctx.S.month = '2026-11'; ctx.PNLM.P.data['2026-11'] = d2; ctx.S.branch = '';
const view = MODS[0].subs.find(s => s.key === 'pnlm').view;
const card = view();
t('การ์ด: แถบเดือน + กำไรรวม + การ์ดสาขา + ขั้นตอนปิดเดือน', card.includes('pnlc-months') && card.includes('pnlc-hero') && (card.match(/class="pnlc-card/g) || []).length === 3 && card.includes('pnlc-flow'));
t('การ์ด Back Office แยก + สมการกำไรบริษัท', card.includes('pnlc-bo') && card.includes('กำไรสาขารวม') && card.includes('ค่าใช้จ่าย Back Office') && card.includes('IT Advance'));
t('ปุ่มปิดเดือนรวม Back Office', card.includes('ทุกสาขา + Back Office'));
ctx.PNLM.P.open = '@BO';
const cardBO = view();
t('แตะการ์ด Back Office: หัวข้อต่อแผนก', (cardBO.match(/pnlc-dept/g) || []).length === 2);
ctx.PNLM.P.open = null;
t('การ์ด: ปุ่มสร้างรายการสิ้นเดือน + ไปหน้า Payroll', card.includes('pnlmMonthEnd') && card.includes('href="#pay"'));
t('การ์ด: ไม่มีช่องกรอกเองแล้ว', !card.includes('pnlmEntry') && !card.includes('pnlc-in'));
t('การ์ด: บอกยอดประมาณการที่ยังไม่เข้า Finance', card.includes('ยังไม่เข้า Finance'));
ctx.PNLM.P.open = 'B1'; const opened = view();
t('แตะการ์ด → รายการรายรับ/รายจ่าย + ประมาณการแยก', opened.includes('pnlc-detail') && opened.includes('ul class="est"'));
ctx.PNLM.P.full = true; ctx.PNLM.P.open = null; const full = view();
t('งบเต็ม: แยกบรรทัดประมาณการ ไม่รวมในกำไร', full.includes('ไม่รวมในกำไร'));
ctx.PNLM.P.full = false;
const rep = ctx.PNLM.report('2026-11');
t('Export: มีแผ่นสรุปตามหมวด / เทียบสาขา / Back Office แยกแผนก / รายการ', rep.sheets.map(s => s.name).join('|') === 'สรุปตามหมวด|เทียบสาขา|Back Office แยกแผนก|รายการ' && rep.kpis.length === 4);

// เซิร์ฟเวอร์
const codes = rd('supabase/functions/finance-api/expense-codes.ts');
const cats = JSON.parse(rd('js/mod-acct.js').match(/const EXP_CATS = (\[[^\]]*\])/)[1].replace(/'/g, '"'));
cats.forEach(c => t('หมวดหลังร้าน "' + c + '" มีรหัสกลาง', codes.includes('"' + c + '"')));
const docs = rd('supabase/functions/finance-api/documents.ts');
t('documents.ts บังคับรหัสรายจ่ายทั้งสร้างและแก้', /requireExpenseCodes/.test(docs) && (docs.match(/checkLineAccounts\(tx/g) || []).length >= 2);
const pnl = rd('supabase/functions/finance-api/pnl.ts');
t('pnl.ts: Owner เท่านั้น', /u\.role !== "owner"/.test(pnl));
t('pnl.ts: ปิดเดือนต้องให้ HR ส่งเงินเดือนและอนุมัติแล้ว + รายการสิ้นเดือนอนุมัติแล้ว', /HR ยังไม่ส่งเงินเดือนเข้า Finance/.test(pnl) && /รายการสิ้นเดือนของสาขานี้ยังรออนุมัติ/.test(pnl));
t('pnl.ts: เลิกกรอกเอง', /เลิกกรอกเองแล้ว/.test(pnl) && /MANUAL_CODES: string\[\] = \[\]/.test(pnl));
t('SYSTEM_GROUPS ว่าง ตรงกับหน้าเว็บ', /SYSTEM_GROUPS: string\[\] = \[\]/.test(pnl) && /const SYS = \[\];/.test(src));
const pay = rd('supabase/functions/finance-api/payroll.ts');
t('payroll.ts: อ่านงวดจากชีตเอง + ต้องปิดงวดครบ + สิทธิ์ HR/Owner', /sheetRows\(sql, "เงินเดือน"\)/.test(pay) && /ปิดงวดเงินเดือนก่อน/.test(pay) && /ส่งเงินเดือนได้เฉพาะ HR หรือ Owner/.test(pay));
t('payroll.ts: ลง 5101–5105 / ค้างจ่าย 2201–2204', ['5101', '5102', '5103', '5104', '5105', '2201', '2202', '2203', '2204'].every(c => pay.includes('"' + c + '"')));
const me = rd('supabase/functions/finance-api/monthend.ts');
t('monthend.ts: วัตถุดิบ / ตัดจำหน่าย / ยอดขาย + Owner เท่านั้น', /stock:\$\{m\}/.test(me) && /amort:\$\{m\}/.test(me) && /sales:\$\{m\}/.test(me) && /เฉพาะ Owner/.test(me));
const sj = rd('supabase/functions/finance-api/sys-journal.ts');
t('สมุดรายวันระบบ: รออนุมัติ + ลงบัญชีแล้วห้ามแทนที่', /'pending_review'/.test(sj) && /Owner อนุมัติลงบัญชีแล้ว/.test(sj));
const idx = rd('supabase/functions/finance-api/index.ts');
t('finance-api ลงทะเบียน action ครบ', ['"pnl-month"', '"pnl.close"', '"pnl.reopen"', '"month-end.create"', '"recurring.set"', '"payroll.send"', '"payroll-status"'].every(k => idx.includes(k)));
const mig = rd('supabase/migrations/20261212_pnl_finance_flow.sql');
t('migration: บิลประจำเดือนสร้างเป็น "รออนุมัติ" + cron', /'pending_review'/.test(mig) && /finance-recurring-bills/.test(mig));
t('migration: รหัสครอบคลุม (บรรจุภัณฑ์ น้ำแข็ง แก๊ส ค่าทำบัญชี ค้างจ่ายเงินเดือน)', ['5004', '5005', '5304', '5903', '2201'].every(c => mig.includes("'" + c + "'")));
const html = rd('index.html');
t('index.html โหลด pnl-month.js หลัง mod-acct.js + payroll-finance.js', html.indexOf('js/pnl-month.js') > html.indexOf('js/mod-acct.js') && html.includes('js/payroll-finance.js?v='));


// เปลี่ยนชื่อแผนก: รหัสเดิม → รวมเป็นแผนกเดียวด้วยชื่อใหม่ (14 ธ.ค. 2569)
{
  const dd = data(true); dd.dept_names = { D04: 'People & Culture', D05: 'IT Advance' };
  dd.finance.push({ ...fin('', '5904', 'operating', 'posted', 100), department: 'HR', department_no: 'D04' });
  const ds = ctx.PNLM.deptsOf(build('2026-11', dd).st[''].lines);
  t('เปลี่ยนชื่อแผนก: งบรวมเป็นแผนกเดียว (รหัส D04 + ชื่อใหม่)', ds.length === 2 && ds.some(z => z.dept === 'D04 · People & Culture' && near(z.cost, 20975)), JSON.stringify(ds));
  const B3 = build('2026-11', data(true, { payroll: { closed: 3, total: 3, sent: 'pending' } }));
  t('เงินเดือนรอ Finance ตรวจ → ขั้นค้าง "รอ Finance ตรวจ"', stepsOf(data(true, { payroll: { closed: 3, total: 3, sent: 'pending' } }), B3, 'B1').todo.includes('เงินเดือนรอ Finance ตรวจ'));
}
console.log(`pnl_month: ผ่าน ${ok} ไม่ผ่าน ${bad}`);
process.exit(bad ? 1 : 0);
