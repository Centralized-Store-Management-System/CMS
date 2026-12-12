// ตรวจ migration รอบซิงก์สิทธิ์: ต้องมีเวลารอคิว (lock_timeout) + บันทึกเวลาทีละขั้น + ข้อเตือนรอบช้า
// และต้องไม่ตัดขั้นตอนเดิมทิ้ง (propagate / sweep / staff request / findings)
import { readFileSync } from 'node:fs';
const sql = readFileSync(new URL('../../supabase/migrations/20261212_iam_cycle_timing.sql', import.meta.url), 'utf8');
let ok = 0, bad = 0;
const t = (name, cond) => { if (cond) ok++; else { bad++; console.log('✗', name); } };
t('lock_timeout 3s เฉพาะในรอบนี้', /set_config\('lock_timeout',\s*'3s',\s*true\)/.test(sql));
t('เก็บเวลาใน iam_sync_state.timings', /timings\s+jsonb/.test(sql) && /timings\s*=/.test(sql));
t('ตาราง iam_cycle_log ปิดสิทธิ์ anon/authenticated', /revoke[^;]*private\.iam_cycle_log[^;]*anon/i.test(sql) || /revoke all on (table )?private\.iam_cycle_log/i.test(sql));
t('ข้อเตือน IAM_CYCLE_SLOW', sql.includes('IAM_CYCLE_SLOW'));
t('ตัด log เก่ากว่า 7 วัน', /7 days/.test(sql));
for (const step of ['iam_propagate', 'iam_sweep', 'sr_apply_due', 'security_findings', 'org_findings'])
  t('ยังเรียก ' + step, sql.includes(step));
t('search_path ว่าง', /search_path\s*(=|to)\s*''/i.test(sql));
console.log(`cycle_timing: ผ่าน ${ok} ไม่ผ่าน ${bad}`);
process.exit(bad ? 1 : 0);
