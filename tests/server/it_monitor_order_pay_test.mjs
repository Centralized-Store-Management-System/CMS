// ระบบ IT: เตือนออเดอร์ที่สถานะเงินไม่ตรงกับสถานะออเดอร์ (21 ธ.ค. 2569 · supabase/functions/it-monitor/order-pay.ts)
import { readFileSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
// Node 20 (CI) โหลด .ts ไม่ได้ → คัดลอกเป็น .mjs (ไฟล์เขียนเป็น JavaScript ล้วน)
const tmp = join(mkdtempSync(join(tmpdir(), 'itop-')), 'order-pay.mjs');
writeFileSync(tmp, readFileSync('supabase/functions/it-monitor/order-pay.ts', 'utf8'));
const { orderPayFindings, ORDER_PAY_DAYS } = await import(tmp);
let ok = 0, bad = 0;
const t = (n, c, x) => { if (c) { ok++; console.log('✓', n); } else { bad++; console.log('✗', n, x ?? ''); } };

t('ไม่มีออเดอร์ = ไม่เตือน', orderPayFindings([]).findings.length === 0);
t('ข้อมูลเสีย = ไม่ล้ม', orderPayFindings(null).findings.length === 0);
const r = orderPayFindings([
  { order_status: 'completed', payment_status: 'unpaid', n: 3, sample: 'A-1,A-2,A-3,A-4' },
  { order_status: 'completed', payment_status: 'pending_verification', n: 2, sample: 'B-1' },
  { order_status: 'cancelled', payment_status: 'paid', n: 1, sample: 'C-1' },
  { order_status: 'completed', payment_status: 'paid', n: 9 },
  { order_status: 'cancelled', payment_status: 'cancelled', n: 9 },
]);
t('นับเสร็จแต่ยังไม่จ่าย (unpaid + รอตรวจสลิป)', r.unpaidDone === 5, r.unpaidDone);
t('นับยกเลิกแต่จ่ายแล้ว', r.paidCancel === 1, r.paidCancel);
const codes = r.findings.map((f) => f.code).sort().join(',');
t('รหัสข้อตรวจ 2 ข้อ', codes === 'ORDER_CANCEL_PAID,ORDER_DONE_UNPAID', codes);
const u = r.findings.find((f) => f.code === 'ORDER_DONE_UNPAID');
t('ระดับเตือน (ไม่ใช่วิกฤต)', r.findings.every((f) => f.level === 'warning'));
t('ตัวอย่างเลขออเดอร์ไม่เกิน 3', u.detail.includes('A-3') && !u.detail.includes('A-4'), u.detail);
t('บอกช่วงวัน', u.detail.includes(ORDER_PAY_DAYS + ' วัน'));
t('ปกติ (จ่ายแล้ว/ยกเลิก) ไม่เตือน', orderPayFindings([{ order_status: 'completed', payment_status: 'paid', n: 4 }]).findings.length === 0);

const idx = readFileSync('supabase/functions/it-monitor/index.ts', 'utf8');
t('it-monitor เรียกข้อตรวจนี้', idx.includes('orderPayFindings(payRows)') && idx.includes('for (const x of pay.findings)'));
t('ไม่ดึงชื่อ/เบอร์ลูกค้า', !/customer_name|customer_phone|line_user/.test(idx));
t('อ่านอย่างเดียว (ไม่แก้ออเดอร์)', !/update public\.orders|delete from public\.orders/i.test(idx));

console.log(`\n${ok} ผ่าน · ${bad} ไม่ผ่าน`);
process.exit(bad ? 1 : 0);
