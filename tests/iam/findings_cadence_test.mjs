// รอบซิงก์สิทธิ์: ข้อตรวจ (findings) คำนวณทุก ~5 นาที แต่ซิงก์สิทธิ์ยังทุกนาที (19 ธ.ค. 2569)
// กันพลาด: ห้ามข้ามขั้น propagate / staff request · ข้อตรวจต้องครบทุกตัวเหมือนเดิม · เปลี่ยนข้อมูลแล้วต้องคำนวณทันที
import { readFileSync } from 'node:fs';
const sql = readFileSync(new URL('../../supabase/migrations/20261219_iam_findings_cadence.sql', import.meta.url), 'utf8');
const body = sql.replace(/--[^\n]*/g, '');
let ok = 0, bad = 0;
const t = (name, cond) => { if (cond) ok++; else { bad++; console.log('✗', name); } };
const idx = s => body.indexOf(s);
const gate = idx('if coalesce(due, true) then');
t('มีเงื่อนไขก่อนคำนวณข้อตรวจ', gate > 0);
t('propagate อยู่ก่อนเงื่อนไข (ทุกนาที)', idx('private.iam_propagate(true)') > 0 && idx('private.iam_propagate(true)') < gate);
for (const s of ['private.sr_apply_due()', 'private.sr_grants_sync()', 'private.sr_housekeep()'])
  t(s + ' อยู่ก่อนเงื่อนไข (ทุกนาที)', idx(s) > 0 && idx(s) < gate);
for (const f of ['iam_sweep', 'sr_findings', 'ot_findings', 'org_findings', 'security_findings', 'finance_findings', 'iam_cycle_findings', 'ai_agent_findings'])
  t('ข้อตรวจครบ: ' + f, idx('private.' + f + '()') > gate);
t('ครบกำหนด ~5 นาที (270 วิ)', /findings_at < now\(\) - interval '270 seconds'/.test(body));
t('ยังไม่เคยมี = คำนวณ', /findings_at is null/.test(body));
t('รอบซิงก์เพิ่งเปลี่ยนข้อมูล = คำนวณทันที', /last_change_at > s\.findings_at/.test(body));
t('ไม่มีแถวสถานะ = คำนวณ (coalesce true)', /coalesce\(due, true\)/.test(body));
t('error ของข้อตรวจยังแสดง IAM_SWEEP_ERROR', body.includes('IAM_SWEEP_ERROR'));
t('lock_timeout 3s เหมือนเดิม', /set_config\('lock_timeout',\s*'3s',\s*true\)/.test(body));
t('ยังบันทึกรอบช้า + ตัด log 7 วัน', body.includes('private.iam_cycle_log') && /7 days/.test(body));
t('search_path ว่าง', /set search_path to ''/i.test(body));
t('ไม่เปลี่ยนสิทธิ์ของฟังก์ชัน (ไม่มี grant/revoke)', !/\b(grant|revoke)\b/i.test(body));
console.log(`findings_cadence: ผ่าน ${ok} ไม่ผ่าน ${bad}`);
process.exit(bad ? 1 : 0);
