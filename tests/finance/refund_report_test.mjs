// เคลียร์ที่มีเงินคืน (17 ธ.ค. 2569 · เจ้าของร้าน · EXP-202612-0032 ขอ 2,100 ใช้จริง 1,800 คืน 300)
// รายงานต้องแสดง จ่ายจริง / เงินคืน / ค่าใช้จ่ายจริง (= ที่ลงบัญชี / P&L) ไม่ใช่ยอดตามคำขอ · ยกเลิกไม่รวมยอด · วันที่ไม่มีเวลา ISO
import { readFileSync } from 'node:fs';
let fails = 0; const ok = (n, c, x) => { console.log((c ? '✓ ' : '✗ ') + n + (c ? '' : '  → ' + JSON.stringify(x))); if (!c) fails++; };
const DOCS = [
  { document_type: 'expense', document_number: 'EXP-32', document_date: '2026-12-17T00:00:00.000Z', status: 'posted', subtotal: 2100, vat_total: 0, wht_total: 0, grand_total: 2100, paid_total: 0, branch_eff: 'B0001',
    clearance_status: 'verified', clearance_amount: 2100, clearance_paid: 2100, clearance_expense: 1800, clearance_refund: 300, clearance_date: '2026-12-17T00:00:00.000Z' },
  { document_type: 'expense', document_number: 'EXP-33', document_date: '2026-12-17', status: 'approved', subtotal: 500, vat_total: 0, wht_total: 0, grand_total: 500, paid_total: 0, branch_eff: 'B0001' },
  { document_type: 'expense', document_number: 'EXP-34', document_date: '2026-12-17', status: 'voided', subtotal: 5000, vat_total: 0, wht_total: 0, grand_total: 5000, paid_total: 0, branch_eff: 'B0001' },
];
const S = { t: { branches: [{ code: 'B0001', name: 'ตลาดทวีสมาน' }] } };
// ---------- Statement ----------
let page; const F = { api: { get: async () => ({ items: DOCS, scope: 'all', scopeLabel: 'ทุกแผนก' }) }, esc: s => String(s), baht: v => String(v), head: () => '', page: (k, o) => { page = o; }, toast() {} };
globalThis.window = { FIN: F, S };
new Function('window', 'document', readFileSync(new URL('../../modules/finance/js/fin-pages-statement.js', import.meta.url), 'utf8'))(globalThis.window, {});
const St = globalThis.window.FinStatement;
await page.render({ innerHTML: '', querySelectorAll: () => [] });
St.ST.from = '2026-12-01'; St.ST.to = '2026-12-31'; St.ST.status = 'active';
const rep = St.buildRep(St.filtered()), main = rep.sheets[rep.sheets.length - 1];
const col = h => main.cols.findIndex(c => c.h === h), row = main.rows.find(r => r[1] === 'EXP-32');
ok('Statement: คอลัมน์ จ่ายจริง · เงินคืน · ค่าใช้จ่ายจริง · ค้างจ่าย', ['จ่ายจริง', 'เงินคืน', 'ค่าใช้จ่ายจริง', 'ค้างจ่าย'].every(h => col(h) >= 0), main.cols.map(c => c.h));
ok('Statement: EXP-32 จ่าย 2,100 คืน 300 ค่าใช้จ่ายจริง 1,800 ค้าง 0', row && row[col('จ่ายจริง')] === 2100 && row[col('เงินคืน')] === 300 && row[col('ค่าใช้จ่ายจริง')] === 1800 && row[col('ค้างจ่าย')] === 0, row);
const k = Object.fromEntries(rep.kpis);
ok('Statement KPI: ค่าใช้จ่ายจริง 2,300 (1,800 + คำขอยังไม่เคลียร์ 500) · จ่ายแล้วหลังหักเงินคืน 1,800 · เงินคืน 300 · ค้างจ่าย 500', k['ค่าใช้จ่ายจริง'] === '2300' && k['จ่ายแล้ว (หักเงินคืน)'] === '1800' && k['เงินคืน'] === '300' && k['ค้างจ่าย'] === '500', k);
ok('Statement: ไม่รวมใบยกเลิก (สถานะค่าเริ่ม)', !main.rows.some(r => r[1] === 'EXP-34'));
// ---------- Export ----------
let ex; const F2 = { ...F, page: (k, o) => { ex = o; } };
globalThis.window = { FIN: F2, S }; globalThis.S = S;
const xsrc = readFileSync(new URL('../../modules/finance/js/fin-pages-export.js', import.meta.url), 'utf8');
new Function('window', 'document', xsrc)(globalThis.window, {});
const host = { innerHTML: '', querySelector: () => null };
await ex.render(host);
const html = host.innerHTML;
ok('Export: หัวตาราง จ่ายจริง · เงินคืน (โอนคืน) · ค่าใช้จ่ายจริง', ['จ่ายจริง', 'เงินคืน (โอนคืน)', 'ค่าใช้จ่ายจริง', 'รวมสุทธิ (ตามคำขอ)'].every(h => html.includes(`<th>${h}</th>`)));
const tr = (html.match(/<tr><td>EXP-32<\/td>.*?<\/tr>/) || [''])[0];
ok('Export: EXP-32 วันที่ 2026-12-17 (ไม่มี T00:00) · 2100 / 300 / 1800', tr.includes('<td>2026-12-17</td>') && !tr.includes('T00:00') && /2100<\/td><td[^>]*>300<\/td><td[^>]*>1800<\/td>/.test(tr), tr);
ok('Export สรุปตามสาขา: ค่าใช้จ่ายจริงไม่รวมยกเลิก = 2,300', /รวมทุกสาขา.*?<b>2300<\/b>/.test(html), (html.match(/รวมทุกสาขา.*?<\/tr>/) || [''])[0]);
// ---------- เซิร์ฟเวอร์ ----------
const docs = readFileSync(new URL('../../supabase/functions/finance-api/documents.ts', import.meta.url), 'utf8');
ok('finance-api documents: ส่ง clearance_paid / clearance_expense / clearance_refund', /ec\.actual_paid_amount as clearance_paid, ec\.actual_expense_amount as clearance_expense, ec\.refund_amount as clearance_refund/.test(docs));
console.log(fails ? `ไม่ผ่าน ${fails}` : 'ผ่านทั้งหมด'); process.exit(fails ? 1 : 0);
