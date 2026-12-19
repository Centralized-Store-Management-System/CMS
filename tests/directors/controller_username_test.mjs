// Controller: คำนำหน้า f_ / h_ (เซิร์ฟเวอร์รุ่นเก่า fv_) ต่อท้ายตั้งเอง (16 ธ.ค. 2569)
// 19 ธ.ค. 2569: ตอนแก้ตัดคำนำหน้าออกจากช่องทุก Role รวม Controller แล้ว (เดิมไม่ตัด = ช่องขึ้น h_phithaks ซ้ำป้าย h_) · กติกาเต็ม js/username-prefix.js · tests/web/username_prefix_test.py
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
ok(src.includes('u.uname = UNAME.split(un0).base'), 'ตอนแก้ช่องกรอกเก็บเฉพาะส่วนต่อท้าย ทุก Role รวม Controller');
ok(src.includes('v.username = UNAME.compose(v.role, v.empId, v.uname'), 'ตอนบันทึกเติมคำนำหน้าครั้งเดียว (UNAME.compose)');
ok(src.includes('pre.textContent = UNAME.shownPrefix(role.value, emp && emp.value'), 'เปลี่ยน Role ในฟอร์ม → คำนำหน้าตาม');
ok(/mod-users\.js\?v=4\.7\.\d+/.test(fs.readFileSync('index.html', 'utf8')), 'bump ?v=');
console.log('controller_username_test: ' + n + ' passed');
