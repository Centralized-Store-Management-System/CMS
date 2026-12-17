// Controller CMS allowlists must match each Controller's own department and shared payroll workflow.
import fs from 'node:fs';

const migrationPath = 'supabase/migrations/20261217015718_controller_department_cms_permissions.sql';
const sql = fs.readFileSync(migrationPath, 'utf8');
const checks = [];
const ok = (name, condition) => {
  checks.push(!!condition);
  console.log((condition ? '✓ ' : '✗ ') + name);
};
const entries = [...sql.matchAll(/\('([^']+)',\s*array\[([^\]]*)\]::text\[\]\)/gi)]
  .map(([, position, codes]) => [position, [...codes.matchAll(/'([^']+)'/g)].map(([, code]) => code)]);
const policies = Object.fromEntries(entries);

ok('ใช้ migration version 14 หลัก',
  /^20261217015718_controller_department_cms_permissions\.sql$/.test(migrationPath.split('/').pop()));
ok('กำหนด allowlist เฉพาะ DIR_FIN และ DIR_HR',
  JSON.stringify(Object.keys(policies).sort()) === JSON.stringify(['DIR_FIN', 'DIR_HR']));
ok('DIR_FIN ได้เฉพาะ verifier identity และ payroll workflow',
  JSON.stringify(policies.DIR_FIN) === JSON.stringify(['role:verifier', 'payroll']));
ok('DIR_HR ได้เฉพาะ HR, payroll, time/leave และ schedule',
  JSON.stringify(policies.DIR_HR) === JSON.stringify(['role:verifier', 'hr', 'payroll', 'approve_time', 'time', 'schedule_view', 'schedule_edit']));
ok('แก้เฉพาะ source table ของ CMS และตำแหน่งที่ active',
  sql.includes('update public.it_position_permissions c') &&
  sql.includes('p.position_code') &&
  sql.includes("c.application_key = 'cms'") &&
  sql.includes("c.status = 'active'"));
ok('เก็บเฉพาะสิทธิ์ใน allowlist พร้อมรักษาลำดับเดิม',
  sql.includes('where t.permission_code = any(scope.allowed_codes)') &&
  sql.includes('with ordinality') &&
  sql.includes('order by t.ord'));
ok('ไม่แตะ Finance application, IAM view หรือรายการอื่น',
  !/application_key\s*=\s*'finance'/i.test(sql.slice(sql.toLowerCase().indexOf('update public.it_position_permissions'))) &&
  !/^\s*update\s+private\.iam_templates/im.test(sql));
ok('เพิ่ม version เฉพาะเมื่อ permission list เปลี่ยน',
  sql.includes('version = coalesce(c.version, 0) + 1') &&
  sql.includes('c.permission_codes is distinct from array('));
ok('ไม่มีสิทธิ์จัดการระบบ, Approval Flow, IT, ลบ, สต็อก, ขาย หรือออเดอร์ใน allowlist',
  entries.every(([, codes]) => !codes.some(code => [
    'users', 'admin', 'settings', 'reqadmin', 'it', 'delete',
    'approve_stock', 'stock', 'sales', 'orders', 'catalog'
  ].includes(code))));

console.log('ผ่าน ' + checks.filter(Boolean).length + ' / ' + checks.length);
if (checks.some(x => !x)) process.exit(1);
