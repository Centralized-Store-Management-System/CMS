// ระบบ IT: เตือนสาขาเปิดอยู่แต่ไม่มีออเดอร์นาน + อ่านประวัติงานตั้งเวลาครั้งเดียว (1 ม.ค. 2570 · supabase/functions/it-monitor/order-quiet.ts)
import { readFileSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
// Node 20 (CI) โหลด .ts ไม่ได้ → คัดลอกเป็น .mjs (ไฟล์เขียนเป็น JavaScript ล้วน)
const tmp = join(mkdtempSync(join(tmpdir(), 'itoq-')), 'order-quiet.mjs');
writeFileSync(tmp, readFileSync('supabase/functions/it-monitor/order-quiet.ts', 'utf8'));
const { orderQuietFindings, ORDER_QUIET_DAYS } = await import(tmp);
let ok = 0, bad = 0;
const t = (n, c, x) => { if (c) { ok++; console.log('✓', n); } else { bad++; console.log('✗', n, x ?? ''); } };
const NOW = Date.parse('2027-01-01T00:00:00Z');
const ago = (d) => new Date(NOW - d * 86400000).toISOString();

t('ไม่มีสาขา = ไม่เตือน', orderQuietFindings([], NOW).findings.length === 0);
t('ข้อมูลเสีย = ไม่ล้ม', orderQuietFindings(null, NOW).findings.length === 0);
t('สาขาไม่เคยมีออเดอร์ = ไม่เตือน', orderQuietFindings([{ branch_code: 'B0009', last_at: null }], NOW).findings.length === 0);
t('ออเดอร์เมื่อวาน = ไม่เตือน', orderQuietFindings([{ branch_code: 'B0001', last_at: ago(1) }], NOW).findings.length === 0);
t('ต่ำกว่าเกณฑ์ 1 ชม. = ไม่เตือน', orderQuietFindings([{ branch_code: 'B0001', last_at: ago(ORDER_QUIET_DAYS - 0.05) }], NOW).findings.length === 0);
const r = orderQuietFindings([
  { branch_code: 'B0001', last_at: ago(24.2) },
  { branch_code: 'B0003', last_at: ago(5) },
  { branch_code: 'B0004', last_at: ago(0.5) },
  { branch_code: 'B0002', last_at: null },
], NOW);
t('นับสาขาที่เงียบ 2 สาขา', r.quietBranches === 2, r.quietBranches);
t('วันมากสุด = 24', r.maxDaysSinceOrder === 24, r.maxDaysSinceOrder);
t('1 ข้อตรวจ ORDER_QUIET', r.findings.length === 1 && r.findings[0].code === 'ORDER_QUIET');
t('ระดับ info (ไม่ลดคะแนน)', r.findings[0].level === 'info');
t('เรียงเงียบนานสุดก่อน', r.findings[0].detail.startsWith('B0001 24 วัน'), r.findings[0].detail);
t('ไม่พูดถึงสาขาที่มีออเดอร์', !r.findings[0].detail.includes('B0004'));
const many = orderQuietFindings(Array.from({ length: 7 }, (_, i) => ({ branch_code: 'X' + i, last_at: ago(10 + i) })), NOW);
t('เกิน 5 สาขา = ย่อ', many.findings[0].detail.includes('และอีก 2 สาขา'), many.findings[0].detail);

const idx = readFileSync('supabase/functions/it-monitor/index.ts', 'utf8');
t('it-monitor เรียกข้อตรวจนี้', idx.includes('orderQuietFindings(quietRows)') && idx.includes('for (const x of quiet.findings)'));
t('เฉพาะสาขาที่เปิด', /from public\.branches b where b\.is_active is true/.test(idx));
t('เก็บตัวเลขใน metrics', idx.includes('daysSinceLastOrder: quiet.maxDaysSinceOrder'));
t('ไม่ดึงชื่อ/เบอร์ลูกค้า', !/customer_name|customer_phone|line_user/.test(idx));
t('อ่านอย่างเดียว', !/update public\.(orders|branches)|delete from public\.(orders|branches)/i.test(idx));
const scans = (idx.match(/from cron\.job_run_details/g) || []).length;
t('อ่านประวัติงานตั้งเวลาครั้งเดียว (เดิม 3)', scans === 1, scans);
t('ยังส่งค่า cron 3 ตัวเดิม', ['backoffice_cron_last_at', 'backoffice_cron_last_status', 'backoffice_cron_failures_24h'].every((k) => idx.includes('as ' + k)));

console.log(`\n${ok} ผ่าน · ${bad} ไม่ผ่าน`);
process.exit(bad ? 1 : 0);
