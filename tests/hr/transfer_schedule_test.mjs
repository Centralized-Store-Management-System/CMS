// ย้ายสาขา (Staff Request) แล้วตารางงานย้ายตาม — migration 20261212_transfer_moves_schedule.sql (บั๊ก 12 ธ.ค. 2569)
// ทดสอบจริงกับฐานข้อมูลแบบ rollback แล้ว: ใบย้าย B0001→B0002 มีผล 12 ธ.ค. → แถวตั้งแต่ 12 ย้าย (ก่อนหน้าไม่ยุ่ง) · ver เพิ่ม · ข้อความ "ตารางงาน N วัน ย้ายตาม"
import { readFileSync } from 'node:fs';
const sql = readFileSync(new URL('../../supabase/migrations/20261212_transfer_moves_schedule.sql', import.meta.url), 'utf8');
const R = []; const ok = (n, c) => { R.push(!!c); console.log((c ? '✓ ' : '✗ ') + n); };
ok('มีฟังก์ชันย้ายแถวตารางงาน (security definer · ปิดสิทธิ์ public/anon/authenticated)', /create or replace function private\.sr_transfer_schedule/.test(sql) && /security definer set search_path = ''/.test(sql) && /revoke all on function private\.sr_transfer_schedule\(text, text, text, text\) from public, anon, authenticated/.test(sql));
ok('ย้ายเฉพาะแถวตั้งแต่วันที่มีผล ที่ยังอยู่สาขาเดิม (ไม่ยุ่งประวัติ / แถวที่ไปช่วยสาขาที่สาม)', />= p_eff/.test(sql) && /= coalesce\(p_from, ''\)/.test(sql));
ok('ต่อในบล็อกย้ายสาขาของ sr_apply_due + เพิ่ม ver ผ่าน touched', /pg_get_functiondef\('private\.sr_apply_due'::regproc\)/.test(sql) && /select touched \|\| coalesce\(array_agg\(x \|\| '\|ตารางงาน'\)/.test(sql) && /'schedRows'/.test(sql));
ok('รันซ้ำได้ (ต่อแล้วไม่ต่อซ้ำ · ใบเก่าแก้ครั้งเดียว)', /if strpos\(def, 'sr_transfer_schedule'\) > 0 then return; end if;/.test(sql) && /coalesce\(apply_result->>'schedRows', ''\) = ''/.test(sql));
ok('ใบย้ายสาขาเก่า: แก้ย้อนหลังตามลำดับที่มีผล + เพิ่ม ver', /order by applied_at loop/.test(sql) && /update backoffice\.sheets s set ver = ver \+ 1/.test(sql));
console.log(`ผ่าน ${R.filter(Boolean).length} / ${R.length}`);
if (!R.every(Boolean)) process.exit(1);
