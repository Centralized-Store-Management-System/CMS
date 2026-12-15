// Controller แทน Final Verifier (15 ธ.ค. 2569): หน้าจอต้องไม่เหลือคำ "Final Verifier" (คอมเมนต์ไม่นับ)
//   + บัญชีที่ถูกลบแล้ว บทบาท Finance ต้องปิดเอง (migration 20261215_fin_role_orphans.sql · ทดสอบจริง: ปิด 3 บัญชีในรอบซิงก์ถัดไป)
import { readFileSync, readdirSync } from 'node:fs';
const F = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
const R = []; const ok = (n, c, x) => { R.push(!!c); console.log((c ? '✓ ' : '✗ ') + n + (c || !x ? '' : '  ' + JSON.stringify(x).slice(0, 300))); };
const code = s => s.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').filter(l => !/^\s*(\/\/|\*|\/\*)/.test(l)).map(l => l.replace(/\s\/\/\s.*$/, '')).filter(l => !/const SRV = 'Final Verifier'/.test(l)).join('\n');   // ชื่อฝั่งเซิร์ฟเวอร์หลัก (สัญญา role-contract) ไม่ได้แสดงบนจอ
const dirs = ['js', 'modules/finance/js'];
const hits = [];
for (const d of dirs) for (const f of readdirSync(new URL('../../' + d, import.meta.url))) {
  if (!f.endsWith('.js')) continue;
  const c = code(F(d + '/' + f));
  if (/Final Verifier/.test(c)) hits.push(d + '/' + f);
}
ok('ไม่มีคำ "Final Verifier" บนหน้าจอ (หลังร้าน + Finance)', hits.length === 0, hits);
ok('Role verifier แสดงเป็น Controller (ฟอร์ม · ตารางสิทธิ์ · ชื่อ Role ทับด้วย director-labels.js)', /TH = 'Controller'/.test(F('js/role-verifier.js')) && /ROLE_NAME\.verifier = 'Controller'/.test(F('js/director-labels.js')) && /\['verifier', 'Controller/.test(F('js/perm-roles.js')) && /\['verifier', 'Controller/.test(F('js/level-presets.js')));
ok('Finance: บทบาท verifier = Finance Controller', /verifier: 'Finance Controller'/.test(F('modules/finance/js/fin-core.js')) && /รอ Finance Controller/.test(F('modules/finance/js/fin-pages-flow.js')));
ok('ป้ายขั้นอนุมัติฝั่งเซิร์ฟเวอร์: verifier = Controller', /verifier: "Controller", dir_hr: "HR Controller"/.test(F('supabase/functions/staff-request-api/index.ts')));
const m = F('supabase/migrations/20261215_fin_role_orphans.sql');
ok('บทบาท Finance ของบัญชีที่ถูกลบ: ปิดเองในรอบซิงก์ (ทุกที่มา · รันซ้ำได้)', /not exists \(select 1 from backoffice\.rows ur where ur\.sheet = 'ผู้ใช้ระบบ \(Users\)'/.test(m) && /'why', 'user_deleted'/.test(m) && /if position\('user_deleted' in d\) > 0 then return; end if;/.test(m) && !/granted_by like/.test(m.split('$add$')[1] || ''));
console.log(`ผ่าน ${R.filter(Boolean).length} / ${R.length}`);
if (!R.every(Boolean)) process.exit(1);
