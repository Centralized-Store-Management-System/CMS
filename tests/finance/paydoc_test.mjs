// เอกสารประกอบการจ่ายเงินเดือน (js/payroll-evidence.js) — สร้างรายงาน PDF/Excel ให้ Finance ตรวจ (12 ธ.ค. 2569)
// ตรวจ: มีแผ่น สรุปรายคน · OT · การลา · แก้เวลา · ลงเวลารายวัน · ยอดส่ง Finance · OT นับเฉพาะที่อนุมัติ · มีผู้อนุมัติ · ไม่มีเงินรายคน
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
let ok = 0, bad = 0;
const t = (n, c, x) => { if (c) ok++; else { bad++; console.log('✗', n, x ?? ''); } };
const root = new URL('../../', import.meta.url), rd = f => readFileSync(new URL(f, root), 'utf8');
const ctx = { console, S: { token: 'x', t: { branches: [{ code: 'B0001', name: 'สาขาตลาด' }] } }, fetch: async () => ({}) };
ctx.window = ctx; vm.createContext(ctx); vm.runInContext(rd('js/payroll-evidence.js'), ctx);
const ev = {
  status: 'pending', snapshot: true, sent_by: 'HR จอย', sent_at: '2026-12-01T03:00:00Z', entries: [{ branch_code: 'B0001', journal_number: 'JV-202611-00009', status: 'pending_review', total: 30000 }],
  data: {
    people: [{ empId: 'E1', code: 'E001', name: 'สมชาย ใจดี', position: 'บาริสต้า', branch: 'B0001', workDays: 22, workMin: 10560, lateMin: 5, otMin: 90, absent: 0, unpaid: 0, paidLeave: 1 }],
    ot: [{ date: '2026-11-03', empId: 'E1', branch: 'B0001', startTime: '17:00', endTime: '18:30', minutes: 90, otOk: 60, status: 'อนุมัติ', reason: 'ปิดร้านช้า', decidedBy: 'Mgr แนน', decidedAt: '2026-11-04T09:00:00Z' },
      { date: '2026-11-05', empId: 'E1', branch: 'B0001', startTime: '17:00', endTime: '19:00', minutes: 120, otOk: '', status: 'ไม่อนุมัติ', decidedBy: 'Mgr แนน' }],
    leaves: [{ empId: 'E1', type: 'ลาป่วย', dateFrom: '2026-11-10', dateTo: '2026-11-10', days: 1, status: 'อนุมัติ', decidedBy: 'HR' }],
    fixes: [], attendance: [{ date: '2026-11-03', empId: 'E1', branch: 'B0001', inTime: '07:58', outTime: '18:30', workMin: 540, lateMin: 0, otMin: 60, otOk: 60, otStatus: 'อนุมัติ', decidedBy: 'Mgr แนน', source: 'แอป' }],
    units: [{ branch_code: 'B0001', total: 30000 }],
  },
};
const rep = ctx.PAYDOC.report(ev, '2026-11');
t('มีแผ่นครบ', rep.sheets.map(s => s.name).join('|') === 'สรุปรายคน|OT|การลา|แก้เวลา|ลงเวลารายวัน|ยอดส่ง Finance', rep.sheets.map(s => s.name));
const ot = rep.sheets.find(s => s.name === 'OT');
t('OT: อนุมัติ 1 ชม. (otOk) · ไม่อนุมัติ = 0', ot.rows[0][5] === 1 && ot.rows[1][5] === 0 && ot.total[5] === 1, ot.rows);
t('OT: มีชื่อผู้อนุมัติ + เวลาอนุมัติ', ot.rows[0][8] === 'Mgr แนน' && ot.rows[0][9] !== '');
t('ชื่อพนักงานแทนรหัสภายใน', ot.rows[0][1].includes('สมชาย') && ot.rows[0][1].includes('E001'));
t('ชื่อสาขาแทนรหัส', ot.rows[0][2] === 'สาขาตลาด');
t('สรุปรายคน: ชั่วโมงทำงาน 176', rep.sheets[0].rows[0][5] === 176);
t('ไม่มีคอลัมน์เงินรายคน', rep.sheets.slice(0, 5).every(s => !s.cols.some(c => /เงินเดือน|บาท|อัตรา/.test(c.h))));
t('ยอดส่ง Finance: ยอดรวมต่อสาขา + เลขที่สมุดรายวัน', rep.sheets[5].rows[0][1] === 30000 && rep.sheets[5].rows[0][2] === 'JV-202611-00009');
t('สถานะ/สำเนา บอกผู้ส่งและเวลา', rep.lock.includes('HR จอย') && rep.lock.includes('รอ Owner อนุมัติ'));
t('ช่องเซ็น HR / Finance / Owner · แนวนอน', rep.signers.length === 3 && rep.landscape === true);
const fe = rd('js/finance-embed.js'), core = rd('modules/finance/js/fin-core.js');
t('Finance: เมนู "เอกสารประกอบเงินเดือน" ในหมวดบัญชี + Finance Controller (verifier) เห็นทุกหน้า (15 ธ.ค. 2569)', /\['paydocs', 'เอกสารประกอบเงินเดือน'\]/.test(fe) && !/^\s*verifier: \[/m.test(fe) && !/^\s*verifier: \[/m.test(core));
t('Finance: ลงทะเบียนหน้า paydocs', /fin-pages-paydocs\.js\?v=[^']+': \['paydocs'\]/.test(core));
const html = rd('index.html');
t('index.html โหลด payroll-evidence.js ก่อน payroll-finance.js', html.indexOf('js/payroll-evidence.js') > 0 && html.indexOf('js/payroll-evidence.js') < html.indexOf('js/payroll-finance.js'));
const pay = rd('supabase/functions/finance-api/payroll.ts');
t('เซิร์ฟเวอร์: เก็บสำเนาตอนส่ง + สิทธิ์ HR หรือฝ่ายบัญชี', /insert into finance\.payroll_evidence/.test(pay) && /\["owner", "approver", "accountant", "verifier"\]/.test(pay));
console.log(`paydoc: ผ่าน ${ok} ไม่ผ่าน ${bad}`);
process.exit(bad ? 1 : 0);
