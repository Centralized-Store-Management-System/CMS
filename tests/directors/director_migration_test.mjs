// Controller 2 ฝ่าย (15 ธ.ค. 2569) — migration 20261215_directors.sql + หน้าเว็บ · node tests/directors/director_migration_test.mjs
// ทดสอบกับฐานข้อมูลจริงแบบ rollback แล้ว: E004 ถือ DIR_HR → ฝ่าย hr · เห็นเงินเดือน BO · ได้สิทธิ์ครบ · Finance เป็น viewer
//   ถือ DIR_FIN → ฝ่าย fin · เห็นเงินเดือน BO · บทบาท Finance verifier จากตำแหน่ง · ลำดับอนุมัติ dir_hr → owner
import { readFileSync } from 'node:fs';
const F = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
const sql = F('supabase/migrations/20261215_directors.sql');
const R = []; const ok = (n, c) => { R.push(!!c); console.log((c ? '✓ ' : '✗ ') + n); };
ok('ฝ่ายของ Controller มาจากตำแหน่งกลุ่ม verifier + รหัสแผนก FIN / HR (security definer · ปิดสิทธิ์ public)', /create or replace function private\.director_of/.test(sql) && /tp\.role = 'verifier'/.test(sql) && /like 'FIN%' then 'fin'/.test(sql) && /like 'HR%' then 'hr'/.test(sql) && /revoke all on function private\.director_of\(text\) from public, anon, authenticated/.test(sql));
ok('Final Verifier → Finance & Accounting Director (DIR_FIN) + Human Resources Director (DIR_HR) ใหม่ · แล้วเปลี่ยนชื่อเป็น Finance Controller / HR Controller (20261215_director_flows.sql)', /set position_code = 'DIR_FIN', name_th = 'Finance & Accounting Director'/.test(sql) && /where position_code = 'FINAL_VERIFIER'/.test(sql) && /'DIR_HR', 'Human Resources Director'/.test(sql)
  && /set name_th = 'Finance Controller', name_en = 'Finance Controller'[^;]*where position_code = 'DIR_FIN'/.test(F('supabase/migrations/20261215_director_flows.sql')) && /set name_th = 'HR Controller', name_en = 'HR Controller'[^;]*where position_code = 'DIR_HR'/.test(F('supabase/migrations/20261215_director_flows.sql')));
const perms = [...sql.matchAll(/array\[('role:verifier'[^\]]*)\]/g)].map(m => m[1]);
ok('สิทธิ์ตามตำแหน่ง: ไม่มี IT (users / admin / settings / reqadmin) และไม่มีหน้า Owner (dash / pnl)', perms.length === 2 && perms.every(p => !/'(users|admin|settings|reqadmin|dash|pnl)'/.test(p)));
ok('HR Controller ดู Finance ได้ทั้งบริษัท (viewer) ไม่อนุมัติ · Finance Controller ใช้ verifier เดิมของตำแหน่ง', /\('finance', array\['role:viewer'\]\)/.test(sql));
ok('ทั้ง 2 ตำแหน่งได้สิทธิ์หลังร้านชุดเดียวกัน (ดูได้เหมือน Owner)', perms[0] === perms[1] && ['hr','payroll','approve_time','approve_stock','time','schedule_edit','schedule_view','stock','sales','orders','catalog'].every(k => perms[0].includes("'" + k + "'")));
ok('บทบาท Finance verifier อัตโนมัติจาก Role: เฉพาะคนที่ไม่มีตำแหน่ง (แก้ iam_propagate · รันซ้ำได้)', /and u\.position_code is null then/.test(sql) && /if position\('and u\.position_code is null then' in d\) > 0 then return; end if;/.test(sql));
ok('เงินเดือน Back Office: HR Manager + Controller ทั้ง 2 ฝ่าย', /private\.hr_mgr\(er\.vals->>0\) or private\.director_of\(er\.vals->>0\) is not null/.test(sql));
const flow = t => (sql.match(new RegExp(`set steps = '([^']+)'::jsonb where type ${t}`)) || [])[1] || '';
const roles = t => JSON.parse(flow(t) || '[]').map(s => s.role).join('>');
ok('ลำดับอนุมัติจบที่ Owner: ลาออก / ย้ายสาขา / Access / เงินเดือน', roles("= 'resign'") === 'manager>hr>dir_hr>owner' && roles("= 'transfer'") === 'manager>manager>hr>dir_hr>owner' && roles("= 'access'") === 'manager>dir_hr>owner' && roles("in \\('salary_adjust', 'salary_view', 'salary_export'\\)") === 'dir_hr>owner');
ok('ไม่เหลือขั้น HR Manager / Final Verifier ในลำดับที่ตั้งใหม่', !/"role":"(hr_mgr|verifier)"/.test(sql));
const sr = F('js/staff-request.js');
ok('หน้า Approval Flow เลือกขั้น HR Controller / Finance Controller ได้', /\['dir_hr', 'HR Controller'\], \['dir_fin', 'Finance Controller'\]/.test(sr) && (sr.match(/dir_hr: 'HR Controller', dir_fin: 'Finance Controller'/g) || []).length === 2);
const idx = F('index.html');
ok('ชื่อ Role แสดงเป็น Controller (โหลดต่อจาก role-verifier.js)', /role-verifier\.js\?v=[^"]+"><\/script>\n<script src="js\/director-labels\.js\?v=/.test(idx) && /ROLE_NAME\.verifier = 'Controller'/.test(F('js/director-labels.js')));
const bo = F('supabase/functions/backoffice/index.ts');
ok('เซิร์ฟเวอร์ backoffice ตรวจ Controller ก่อนส่งเข้าโค้ดหลัก', /import \{ directorDeny \} from '\.\/director-guard\.ts';/.test(bo) && bo.indexOf('directorDeny(e, body') < bo.indexOf("g.fn(req.method === 'POST' ? 'doPost' : 'doGet')"));
console.log(`ผ่าน ${R.filter(Boolean).length} / ${R.length}`);
if (!R.every(Boolean)) process.exit(1);
