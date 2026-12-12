// กำไรขาดทุนรายเดือน (js/pnl-month.js) + รหัสรายจ่ายกลาง (finance-api/expense-codes.ts · 12 ธ.ค. 2569)
// ตรวจกติกาที่เจ้าของร้านกำหนด: ยอดขายจากปิดยอดรายวัน · เดือนนี้หักที่อนุมัติ+ลงบัญชี / เดือนก่อนหักเฉพาะลงบัญชี · รออนุมัติไม่หัก
// หมวดที่คิดจากระบบอื่น (เงินเดือน สต็อก แฟรนไชส์ ตัดจำหน่าย) ไม่หักซ้ำจาก Finance · ค่าเช่าใช้ Finance ก่อน ไม่มีจึงใช้ที่กรอกเอง
// Back Office ปันตามยอดขาย รวมกันต้องเท่ายอดเต็ม · ยอดที่ส่งให้เซิร์ฟเวอร์ตรวจ (finDeduct) ต้องตรงกติกาเดียวกับ pnl.ts
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

let ok = 0, bad = 0;
const t = (name, cond) => { if (cond) ok++; else { bad++; console.log('✗', name); } };
const near = (a, b) => Math.abs(a - b) < 0.011;

const root = new URL('../../', import.meta.url);
const src = readFileSync(new URL('js/pnl-month.js', root), 'utf8');
const num = v => Number(v) || 0, r2 = n => Math.round(n * 100) / 100;
const MODS = [{ key: 'acct', subs: [] }];
const ctx = {
  console, num, r2, MODS, ACT: {}, S: { token: 'x', t: { branches: [{ code: 'B1', status: 'เปิด' }, { code: 'B2', status: 'เปิด' }] }, route: {} },
  document: { querySelector: () => true, createElement: () => ({}), head: { appendChild() {} }, addEventListener() {} },
  daysIn: () => 30, brOpenBy: () => true, esc: s => String(s), fmt: n => String(Math.round(n)),
  brFees: code => ({ royaltyPct: 3, marketingPct: 2, pos: code === 'B1' ? 1200 : 0, investment: 72000, amortMonths: 72 }),
  usage: (m, b) => b === 'B1' ? { issue: 1000, waste: 50, adj: 0 } : { issue: 500, waste: 0, adj: 10 },
  // งวดเงินเดือน: พนักงานสาขา (แบ่งชั่วโมง B1 60% / B2 40%) + Back Office
  payAll: () => [
    { closed: true, base: 15000, absentDed: 500, lateDed: 0, otPay: 300, holPay: 0, allowance: 200, bonus: 0, employerSso: 750, split: { B1: 0.6, B2: 0.4 } },
    { closed: true, base: 20000, absentDed: 0, lateDed: 0, otPay: 0, holPay: 0, allowance: 0, bonus: 0, employerSso: 875, split: { '': 1 } },
  ],
};
ctx.window = ctx;
vm.createContext(ctx);
vm.runInContext(src, ctx);
const { build, merge } = ctx.PNLM;
t('เพิ่มเมนูย่อย Monthly P&L ใต้ Accounting (สิทธิ์ pnl)', MODS[0].subs.some(s => s.key === 'pnlm' && s.perm.includes('pnl')));

const fin = (b, code, grp, state, amount) => ({ branch_code: b, account_code: code, account_name: code, pnl_group: grp, state, amount });
const data = past => ({
  month: '2026-11', current: !past, past, vat_registered: false,
  sales: [{ branch_code: 'B1', store: 60000, delivery: 10000, days: 30 }, { branch_code: 'B2', store: 30000, delivery: 0, days: 30 }],
  saved: [{ branch_code: 'B1', other_income: 500, manual: { '5201': 20000, '5301': 999 } }],
  finance: [
    fin('B1', '5301', 'occupancy', 'posted', 3000),   // ค่าไฟผ่าน Finance → ใช้แทนที่กรอกเอง 999
    fin('B1', '5602', 'operating', 'posted', 400),
    fin('B1', '5602', 'operating', 'approved', 100),  // อนุมัติแล้ว ยังไม่ลงบัญชี
    fin('B1', '5501', 'selling', 'pending', 700),     // รออนุมัติ — ไม่หักเลย
    fin('B1', '5401', 'franchise', 'posted', 2100),   // จ่าย Royalty ผ่าน Finance — ไม่หักซ้ำ
    fin('', '5602', 'operating', 'posted', 900),      // Back Office
  ],
});

// เดือนก่อน (ปิดได้): หักเฉพาะลงบัญชีแล้ว
let B = build('2026-11', data(true));
const s1 = B.st.B1, L = s1.lines, amt = (code, label) => L.filter(l => l.code === code && (!label || l.label.includes(label))).reduce((a, l) => a + l.amount, 0);
t('รายรับหน้าร้าน = ปิดยอดรายวัน', near(amt('4010'), 60000));
t('รายรับเดลิเวอรี่แยกรหัส 4020', near(amt('4020'), 10000));
t('รายได้อื่นจากที่ Owner กรอก', near(amt('4100'), 500));
t('เงินเดือนพื้นฐานหักขาดงานแล้ว × สัดส่วนชั่วโมง', near(amt('5101'), (15000 - 500) * 0.6));
t('OT แยกรหัส 5102', near(amt('5102'), 180));
t('ประกันสังคมนายจ้าง 5105', near(amt('5105'), 450));
t('ค่าไฟ: มีใบเบิก Finance → ใช้ Finance ไม่ใช้ที่กรอก', near(amt('5301'), 3000));
t('ค่าเช่า: ไม่มีใบเบิก → ใช้ที่กรอกเอง', near(amt('5201'), 20000));
t('เดือนก่อน: ใบอนุมัติแต่ยังไม่ลงบัญชี ไม่หัก', near(amt('5602'), 400));
t('รออนุมัติไม่หัก', near(amt('5501'), 0));
t('Royalty คิดจากสัญญา 3% ของยอดขาย ไม่ใช้ยอดจ่ายใน Finance', near(amt('5401'), 70000 * 0.03));
t('วัตถุดิบจากสต็อก', near(amt('5001'), 1000) && near(amt('5002'), 50));
t('ตัดจำหน่าย 72000/72', near(amt('5801'), 1000));
const share1 = 70000 / 100000;
t('Back Office เงินเดือนปันตามยอดขาย', near(amt('51xx'), (20000 + 875) * share1));
t('Back Office ใบเบิกปันตามยอดขาย', near(amt('5xxx'), 900 * share1));
const bo = B.bs.reduce((a, b) => a + B.st[b].lines.filter(l => l.group === 'bo').reduce((x, l) => x + l.amount, 0), 0);
t('ปัน Back Office ครบ 100% (รวมทุกสาขา = ยอดเต็ม)', near(bo, 20000 + 875 + 900));
t('finDeduct = ลงบัญชีแล้ว สาขานี้ ไม่รวมหมวดระบบ (ตรงกับเซิร์ฟเวอร์)', near(s1.finDeduct, 3400));
const all = merge(B.bs.map(b => B.st[b]));
t('รวมทุกสาขา = ผลรวมแต่ละสาขา', near(all.totals.profit, B.bs.reduce((a, b) => a + B.st[b].totals.profit, 0)));
t('กำไร = รายรับ − ต้นทุน', near(s1.totals.profit, s1.totals.revenue - s1.totals.cost));

// เดือนปัจจุบัน: หักที่อนุมัติแล้วด้วย
B = build('2026-12', data(false));
t('เดือนนี้: อนุมัติแล้ว + ลงบัญชีแล้ว หักทั้งคู่', near(B.st.B1.lines.filter(l => l.code === '5602').reduce((a, l) => a + l.amount, 0), 500));
t('เดือนนี้: รออนุมัติยังไม่หัก', !B.st.B1.lines.some(l => l.code === '5501'));

// VAT: จด VAT แล้ว ยอดขายหลังหัก VAT
const dv = data(true); dv.vat_registered = true;
B = build('2026-11', dv);
t('จด VAT: รายรับ = ยอดขาย / 1.07', near(B.st.B1.lines.find(l => l.code === '4010').amount, r2(60000 / 1.07)));

// หน้าจอ: เรนเดอร์ได้ทั้งสาขาเดียวและทุกสาขา · สาขาเดียวที่ยังไม่ปิด = มีช่องกรอก + ปุ่มปิดเดือน
Object.assign(ctx, { baht: n => String(Math.round(n)), thMonth: m => m, thDate: s => s, branchName: c => c || 'Back Office', empty: x => x,
  statRow: (a, b, c) => a + b + (c || ''), App: { render() {} } });
const dd = data(true); dd.payroll = { closed: 2, total: 2 }; dd.history = [{ month: '2026-10', branch_code: 'B1', status: 'closed', totals: { profit: 1234 } }];
ctx.S.month = '2026-11'; ctx.PNLM.P.data['2026-11'] = dd;
const view = MODS[0].subs.find(s => s.key === 'pnlm').view;
// หน้าการ์ด (ค่าเริ่มต้น): การ์ดทุกสาขา + วงขั้นตอน + แถบสัดส่วน + ปุ่มกรอก/ปิดเดือน
Object.assign(ctx, { branchBy: () => null, today: () => '2026-12-12' });
ctx.S.branch = ''; const card = view();
t('การ์ด: มีแถบเดือน + กำไรรวม + การ์ดทุกสาขา', card.includes('pnlc-months') && card.includes('pnlc-hero') && (card.match(/class="pnlc-card/g) || []).length === 2);
t('การ์ด: แถบสัดส่วนค่าใช้จ่ายใช้สี Theme', card.includes('var(--s-labor)') && card.includes('var(--s-rent)'));
t('การ์ด: บอกสิ่งที่ค้าง (ขาดค่าเช่า/น้ำ/ไฟ)', card.includes('ยังไม่กรอก'));
t('การ์ด: เดือนก่อนมีปุ่มปิดเดือนทุกสาขา + ปุ่มกรอกทุกสาขา', card.includes('pnlmCloseAll') && card.includes('pnlmEntry:'));
ctx.PNLM.P.open = 'B1'; const opened = view();
t('การ์ด: แตะแล้วกางรายการ + ช่องที่ยังไม่กรอกแตะเพื่อกรอก', opened.includes('pnlc-detail') && opened.includes('data-a="pnlmEntry:B1"'));
const st = ctx.PNLM.stepsOf(dd, ctx.PNLM.build('2026-11', dd), 'B1');
t('ขั้นตอน: ยังไม่ครบ 5 เมื่อค่าเช่า/น้ำยังไม่กรอก', st.done < 5 && !st.closed);
ctx.PNLM.P.full = true; ctx.PNLM.P.open = null;
ctx.S.branch = 'B1'; let html1 = view();
t('สาขาเดียว: มีช่องกรอกค่าเช่า + รายได้อื่น', html1.includes('data-k="5201"') && html1.includes('data-k="other"'));
t('สาขาเดียว: ค่าไฟมาจาก Finance จึงไม่มีช่องกรอกค่าไฟ', !html1.includes('data-k="5301"'));
t('เดือนก่อน: มีปุ่มปิดเดือน', html1.includes('pnlmClose'));
t('แจ้งใบอนุมัติแล้วแต่ยังไม่ลงบัญชี', html1.includes('อนุมัติแล้วแต่ยังไม่ลงบัญชี'));
t('กราฟย้อนหลังจากเดือนที่ปิด', html1.includes('pnlmGo:2026-10'));
dd.saved = [{ branch_code: 'B1', status: 'closed', closed_at: '2026-12-02', snapshot: { lines: [{ group: 'rev', code: '4010', label: 'x', amount: 5, source: 'sales' }], totals: { revenue: 5, cost: 0, profit: 5 } } }];
html1 = view();
t('ปิดแล้ว: ใช้ snapshot ไม่มีช่องกรอก มีปุ่มเปิดเดือน', !html1.includes('data-k=') && html1.includes('pnlmReopen'));
ctx.S.branch = ''; const html2 = view();
t('ทุกสาขา: เรนเดอร์ได้ ไม่มีช่องกรอก', html2.includes('ทุกสาขา') && !html2.includes('data-k='));

// รหัสรายจ่ายกลาง: ทุกหมวดในหน้ารายจ่ายหลังร้านต้องมีรหัส
const acct = readFileSync(new URL('js/mod-acct.js', root), 'utf8');
const cats = JSON.parse(acct.match(/const EXP_CATS = (\[[^\]]*\])/)[1].replace(/'/g, '"'));
const codes = readFileSync(new URL('supabase/functions/finance-api/expense-codes.ts', root), 'utf8');
cats.forEach(c => t('หมวดหลังร้าน "' + c + '" มีรหัสกลาง', codes.includes('"' + c + '"')));
t('เอกสารรายจ่ายบังคับเลือกรหัส', /เลือกหมวดค่าใช้จ่าย \(รหัสรายจ่าย\)/.test(codes));
const docs = readFileSync(new URL('supabase/functions/finance-api/documents.ts', root), 'utf8');
t('documents.ts เรียก requireExpenseCodes ตอนสร้างและแก้', /requireExpenseCodes/.test(docs) && (docs.match(/checkLineAccounts\(tx/g) || []).length >= 2);
const pnl = readFileSync(new URL('supabase/functions/finance-api/pnl.ts', root), 'utf8');
t('เซิร์ฟเวอร์: Owner เท่านั้น', /u\.role !== "owner"/.test(pnl));
t('เซิร์ฟเวอร์: ปิดเดือนได้เมื่อจบเดือน + งวดเงินเดือนปิดแล้ว', /ปิดได้เมื่อจบเดือนแล้วเท่านั้น/.test(pnl) && /งวดเงินเดือนเดือนนี้ยังไม่ปิด/.test(pnl));
t('เซิร์ฟเวอร์: หมวดระบบตรงกับหน้าเว็บ', /SYSTEM_GROUPS = \["salary", "cogs", "franchise", "amort"\]/.test(pnl) && /SYS = \['salary', 'cogs', 'franchise', 'amort'\]/.test(src));
t('เซิร์ฟเวอร์: กรอกเองได้เฉพาะค่าเช่า/ค่าบริการพื้นที่/น้ำ/ไฟ/เน็ต', /MANUAL_CODES = \["5201", "5202", "5301", "5302", "5303"\]/.test(pnl));
const idx = readFileSync(new URL('supabase/functions/finance-api/index.ts', root), 'utf8');
t('finance-api ลงทะเบียน action ครบ', ['"pnl-month"', '"pnl.save"', '"pnl.close"', '"pnl.reopen"'].every(k => idx.includes(k)));
const html = readFileSync(new URL('index.html', root), 'utf8');
t('index.html โหลด pnl-month.js หลัง mod-acct.js', html.indexOf('js/pnl-month.js') > html.indexOf('js/mod-acct.js') && html.includes('js/pnl-month.js?v='));

console.log(`pnl_month: ผ่าน ${ok} ไม่ผ่าน ${bad}`);
process.exit(bad ? 1 : 0);
