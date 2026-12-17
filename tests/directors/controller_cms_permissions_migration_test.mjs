// Finance Controller มีเฉพาะสิทธิ์ CMS ที่ตรงกับขอบเขต Finance · ห้ามมีสิทธิ์ admin / reqadmin / HR approval
import fs from 'node:fs';

const migrationPath = 'supabase/migrations/20261217015709_controller_cms_permissions.sql';
const obsoletePath = 'supabase/migrations/20261216_controller_cms_perms.sql';
const sql = fs.readFileSync(migrationPath, 'utf8');
const checks = [];
const ok = (name, condition) => {
  checks.push(!!condition);
  console.log((condition ? '✓ ' : '✗ ') + name);
};

ok('ใช้ชื่อ migration ตามรูปแบบ timestamp 14 หลัก',
  /^20261217015709_controller_cms_permissions\.sql$/.test(migrationPath.split('/').pop()));
ok('ลบไฟล์ migration เดิมที่ไม่มี version 14 หลักแล้ว', !fs.existsSync(obsoletePath));
ok('migration จำกัดเฉพาะตำแหน่ง DIR_FIN ใน CMS ที่ active',
  sql.includes("p.position_code = 'DIR_FIN'") &&
  sql.includes("c.application_key = 'cms'") &&
  sql.includes("c.status = 'active'"));
ok('ถอนเฉพาะสิทธิ์นอกขอบเขต Finance',
  sql.includes("where x not in ('admin', 'reqadmin', 'approve_time', 'schedule_edit')"));
ok('เปลี่ยน Position Permissions เฉพาะเมื่อยังพบสิทธิ์ที่ต้องถอน',
  sql.includes("c.permission_codes && array['admin', 'reqadmin', 'approve_time', 'schedule_edit']::text[]"));
ok('คงสิทธิ์อื่นและลำดับเดิม ไม่แทนที่ permission list ทั้งชุด',
  sql.includes("permission_codes = array(") &&
  sql.includes("order by o") &&
  !/set permission_codes\s*=\s*array\[/.test(sql));
ok('IAM Template เป็น VIEW ที่สะท้อน permission_codes จาก source table · ไม่ UPDATE view โดยตรง',
  sql.includes('private.iam_templates เป็น VIEW') &&
  sql.includes('it_position_permissions.permission_codes') &&
  !(/^\s*update\s+private\.iam_templates/im.test(sql)));
ok('ไม่แก้ DIR_HR หรือบทบาทอื่น',
  !/p\.position_code\s+in\s*\(/i.test(sql) && !sql.includes("position_code = 'DIR_HR'"));

console.log('ผ่าน ' + checks.filter(Boolean).length + ' / ' + checks.length);
if (checks.some(x => !x)) process.exit(1);
