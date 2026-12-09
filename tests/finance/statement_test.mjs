// Statement ค่าใช้จ่าย: เลือก "ส่วนกลาง" แล้วกล่องสาขาต้องโชว์ตามจริง + กลับมา "ทุกสาขา" ได้ + วันที่แบบมีเวลา
import { readFileSync } from 'node:fs';
let page; const F = { api: { get: async () => ({ items: DOCS, scope: 'all', scopeLabel: 'ทุกแผนกทุกสาขา' }) }, esc: s => String(s), baht: v => String(v),
  head: () => '', page: (k, o) => { page = o; }, toast() {} };
const DOCS = [
  { document_type: 'expense', document_number: 'EXP-1', document_date: '2026-12-07', status: 'posted', grand_total: 100, paid_total: 0, branch_eff: 'B0001' },
  { document_type: 'expense', document_number: 'EXP-2', document_date: '2026-12-31T00:00:00.000Z', status: 'posted', grand_total: 50, paid_total: 0, branch_eff: 'B0002' },
  { document_type: 'expense', document_number: 'EXP-3', document_date: '2026-12-10', status: 'posted', grand_total: 70, paid_total: 0, branch_eff: '' },
];
globalThis.window = { FIN: F, S: { t: { branches: [{ code: 'B0001', name: 'หนึ่ง' }, { code: 'B0002', name: 'สอง' }] } } };
const src = readFileSync(new URL('../../modules/finance/js/fin-pages-statement.js', import.meta.url), 'utf8');
new Function('window', 'document', src)(globalThis.window, {});
let fails = 0; const ok = (n, c, x) => { console.log((c ? '✓ ' : '✗ ') + n + (c ? '' : '  → ' + JSON.stringify(x))); if (!c) fails++; };
const St = globalThis.window.FinStatement;
const host = { innerHTML: '', querySelectorAll: () => [] };
await page.render(host);
St.ST.from = '2026-12-01'; St.ST.to = '2026-12-31';
ok('ทุกสาขา: 3 รายการ (รวมวันที่ 31 ที่มีเวลา)', St.filtered().length === 3, St.filtered().map(d => d.document_number));
St.ST.branch = '__central'; await page.render(host);
ok('ส่วนกลาง: กล่องสาขาโชว์ "ส่วนกลาง" (selected)', /value="__central" selected/.test(host.innerHTML), host.innerHTML.match(/<select id="xs-br">.{0,200}/)?.[0]);
ok('ส่วนกลาง: 1 รายการ', St.filtered().length === 1);
St.ST.branch = ''; await page.render(host);
ok('กลับมาทุกสาขา: ตัวเลือกแรก selected', /<option value="" selected>ทุกสาขาในขอบเขต/.test(host.innerHTML));
St.ST.branch = 'B0002'; ok('สาขาสอง: เห็นเอกสารวันที่ 31', St.filtered().length === 1);
console.log(fails ? `ไม่ผ่าน ${fails}` : 'ผ่านทั้งหมด'); process.exit(fails ? 1 : 0);
