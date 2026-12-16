// Controller: ขึ้นต้น fv_ เสมอ (เซิร์ฟเวอร์บังคับ) ต่อท้ายตั้งเอง · ไม่ตัดคำนำหน้าเดิมออกตอนแก้ (16 ธ.ค. 2569)
import fs from 'node:fs';
import vm from 'node:vm';
const src = fs.readFileSync('js/mod-users.js', 'utf8');
let n = 0; const ok = (c, m) => { if (!c) { console.error('FAIL', m); process.exit(1); } n++; };
// โหลดเฉพาะ helper ที่ทดสอบ
const ctx = { UPREFIX: { owner: 'owner_', admin: 'admin_', hr: 'hr_', manager: 'mgr_', staff: 'staff_', verifier: 'fv_' }, S: { settings: {} },
  empById: id => ({ e1: { position: 'Finance Controller' }, e2: { position: 'HR Controller' } })[id] };
vm.createContext(ctx);
const m = src.match(/const FREE_UNAME = [^\n]+\nconst ctrlPre = [^\n]+\nconst unamePre = [^\n]+/);
ok(m, 'มี FREE_UNAME / ctrlPre / unamePre');
vm.runInContext(m[0] + '\nthis.unamePre = unamePre;', ctx);
ok(ctx.unamePre('verifier', 'e2') === 'fv_', 'เซิร์ฟเวอร์รุ่นเก่า (ไม่มี ctrlPrefix) = fv_ แบบเดิม');
ctx.S.settings.ctrlPrefix = 'f_,h_';
ok(ctx.unamePre('verifier', 'e1') === 'f_' && ctx.unamePre('verifier', 'e2') === 'h_', 'เซิร์ฟเวอร์รองรับ: Finance Controller = f_ · HR Controller = h_');
ok(ctx.unamePre('verifier', '') === 'f_', 'ยังไม่ผูกพนักงาน = f_');
ok(ctx.unamePre('staff') === 'staff_' && ctx.unamePre('manager') === 'mgr_' && ctx.unamePre('hr') === 'hr_', 'Role อื่นคำนำหน้าเดิม');
ok(/if \(!FREE_UNAME\(u\.role\)\) for \(let ch = true; ch;\)/.test(src), 'ไม่ตัด hr_ / fv_ ออกจากชื่อ Controller ตอนแก้');
ok(src.includes('const pre = unamePre(v.role, v.empId)'), 'ตอนบันทึกใช้ unamePre');
ok(src.includes('pre.textContent = unamePre(role.value, emp && emp.value)'), 'เปลี่ยน Role ในฟอร์ม → คำนำหน้าตาม');
ok(/mod-users\.js\?v=4\.6\.4/.test(fs.readFileSync('index.html', 'utf8')), 'bump ?v=');
console.log('controller_username_test: ' + n + ' passed');
