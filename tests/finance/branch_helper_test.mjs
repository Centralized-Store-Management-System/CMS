// fin-branch.js ต้องอ่านสถานะหลังร้านที่ประกาศเป็น `const S` / `const myBranches` (ไม่ใช่ window.S)
// บั๊ก 12 ธ.ค. 2569: อ่าน window.S ได้ undefined → ฟอร์มเบิกตั้งค่าเริ่มต้นเป็น Back Office · ชื่อสาขาขึ้นแค่ "สาขา B0002"
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const R = []; const ok = (n, c) => { R.push(!!c); console.log((c ? '✓ ' : '✗ ') + n); };
const ctx = vm.createContext({}); ctx.window = ctx;
// จำลองหลังร้าน: Pae (Manager) ประจำ B0002 · ดูแลสาขาเดียว · ทะเบียนมี 2 สาขา
vm.runInContext(`const S = { me: { role: 'manager', branch: 'B0002', scope: ['B0002'] }, branch: '', t: { branches: [{ code: 'B0001', name: 'Phuket Town' }, { code: 'B0002', name: 'Lotus Krabi' }] } };
  const allBranch = () => false; const myBranches = () => S.t.branches.filter(b => allBranch() || S.me.scope.includes(b.code)); const roleIsCompany = r => ['owner','hr','admin','verifier'].includes(r);`, ctx);
vm.runInContext(readFileSync(new URL('../../modules/finance/js/fin-branch.js', import.meta.url), 'utf8'), ctx);
ok('ชื่อสาขาของตัวเอง: "สาขา Lotus Krabi (B0002)"', ctx.finBranchLabel('B0002') === 'สาขา Lotus Krabi (B0002)');
ok('ชื่อสาขาอื่นที่ไม่ได้ดูแล ก็ขึ้นชื่อ (ไม่ใช่แค่รหัส)', ctx.finBranchLabel('B0001') === 'สาขา Phuket Town (B0001)');
ok('ไม่สังกัดสาขา = "Back Office · แผนก"', ctx.finBranchLabel('', 'HR') === 'Back Office · HR');
const opts = ctx.finBranchOpts(null);
ok('ฟอร์มเบิกใหม่: ค่าเริ่มต้น = สาขาตัวเอง (ไม่ใช่ Back Office)', /value="B0002" selected/.test(opts) && !/value="" selected/.test(opts));
vm.runInContext(`S.me = { role: 'hr', branch: '', scope: [] };`, ctx);
ok('HR (Back Office): ค่าเริ่มต้น = Back Office', /value="" selected/.test(ctx.finBranchOpts(null)));
console.log(`ผ่าน ${R.filter(Boolean).length} / ${R.length}`); if (R.some(x => !x)) process.exit(1);
