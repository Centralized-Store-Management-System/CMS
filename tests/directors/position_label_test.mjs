// ป้าย "ตำแหน่ง_ชื่อ" ในขั้นตอนอนุมัติ (เจ้าของร้าน 17 ธ.ค. 2569 · Finance Controller_Jannarong · Store Manager_Pae)
import { readFileSync } from 'node:fs';
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('✓', m); } else { fail++; console.log('✗', m); } };
const R = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
const ef = R('supabase/functions/finance-api/expense-flow.ts'), sr = R('supabase/functions/staff-request-api/index.ts'), mg = R('supabase/migrations/20261217200000_actor_position.sql'), fl = R('modules/finance/js/fin-pages-flow.js');
ok(/create or replace function private\.actor_position/.test(mg) && /name_en/.test(mg) && /revoke all on function private\.actor_position/.test(mg), 'ฐานข้อมูล: private.actor_position (ตำแหน่งภาษาอังกฤษ · ไม่เปิดให้ anon)');
ok(/private\.actor_position\(e\.actor_ref\) \|\| '_'/.test(ef), 'Finance: ประวัติขั้นตอน = ตำแหน่ง_ชื่อ');
ok(/n\.pos \? n\.pos \+ "_" : ""/.test(ef), 'Finance: ผู้เบิก / ผู้อนุมัติ / ผู้ตรวจ / ผู้ปิดงาน = ตำแหน่ง_ชื่อ');
ok(/a\.pos \? a\.pos \+ "_" : ""/.test(sr) && /private\.actor_position\(\$\{a\.ref\}\)/.test(sr), 'Staff Request: ประวัติ = ตำแหน่ง_ชื่อ');
ok(fl.includes('<dt>ตรวจเคลียร์ผ่านโดย</dt>') && fl.includes('<dt>ปิดงาน ลงบัญชีโดย</dt>') && !fl.includes('<dt>Finance Controller</dt>'), 'หน้ารายละเอียด: ป้ายผู้ตรวจเคลียร์ / ผู้ปิดงาน ถูกขั้น');
console.log(`ผ่าน ${pass} / ${pass + fail}`); process.exit(fail ? 1 : 0);
