// Finance Controller มีเฉพาะสิทธิ์ CMS ที่ตรงกับขอบเขต Finance · ห้ามมีสิทธิ์ admin / reqadmin / HR approval
import fs from 'node:fs';

const migrationPath = 'supabase/migrations/20261216104454_controller_cms_permissions.sql';
const obsoletePath = 'supabase/migrations/20261216_controller_cms_perms.sql';
const sql = fs.readFileSync(migrationPath, 'utf8');
const checks = [];
const ok = (name, condition) => {
  checks.push(!!condition);
  console.log((condition ? '✓ ' : '✗ ') + name);
};

ok('ใช้ชื่อ migration ตามรูปแบบ timestamp 14 หลัก',
  /^20261216104454_controller_cms_permissions\.sql$/.test(migrationPath.split('/').pop()));
ok('ลบไฟล์ migration เดิมที่ไม่มี version 14 หลักแล้ว', !fs.existsSync(obsoletePath));
ok('migration จำกัดเฉพาะตำแหน่ง DIR_FIN ใน CMS ที่ active',
  /p\.position_code = 'DIR_FIN'/.test(sql) &&
  /c\.application_key = 'cms'/.test(sql) &&
  /c\.status = 'active'/.test(sql));
ok('ถอนเฉพาะสิทธิ์นอกขอบเขต Finance',
  /where x not in \('admin', 'reqadmin', 'approve_time', 'schedule_edit'\)/.test(sql));
ok('ไม่ลบสิทธิ์ Finance และสิทธิ์งานทั่วไปอื่น',
  /permission_codes = array\([\s\S]*?where x not in/.test(sql) &&
  !/set permission_codes\s*=\s*array\[/.test(sql));
ok('มีเงื่อนไขเปลี่ยนเฉพาะเมื่อยังพบสิทธิ์ที่ต้องถอน (รันซ้ำไม่ bump version ซ้ำ)',
  /c\.permission_codes && array\['admin', 'reqadmin', 'approve_time', 'schedule_edit'\]::text\[\]/.test(sql));
ok('เปลี่ยน version และ updated_at เมื่อมีการแก้สิทธิ์',
  /version = coalesce\(c\.version, 0\) \+ 1/.test(sql) && /updated_at = now\(\)/.test(sql));
ok('ไม่เปลี่ยนสิทธิ์ DIR_HR หรือบทบาทอื่น',
ok('ถอนสิทธิ์จาก IAM Template ด้วย เพื่อไม่ให้ Auto-propagate นำสิทธิ์เดิมกลับมา',
  /update private\\.iam_templates t/.test(sql) &&
  /t\\.position_code = 'DIR_FIN'/.test(sql) &&
  /t\\.status = 'active'/.test(sql) &&
  /btrim\\(x\\) not in \\('admin', 'reqadmin', 'approve_time', 'schedule_edit'\\)/.test(sql));
ok('IAM Template อัปเดตเฉพาะเมื่อยังมีสิทธิ์ที่ต้องถอน',
  /from unnest\\(string_to_array\\(coalesce\\(t\\.perms, ''\\), ','\\)\\) as p\\(x\\)/.test(sql) &&
  /btrim\\(x\\) in \\('admin', 'reqadmin', 'approve_time', 'schedule_edit'\\)/.test(sql));
  !/p\.position_code\s+in\s*\(/i.test(sql));

console.log(`ผ่าน ${checks.filter(Boolean).length} / ${checks.length}`);
if (checks.some(x => !x)) process.exit(1);
