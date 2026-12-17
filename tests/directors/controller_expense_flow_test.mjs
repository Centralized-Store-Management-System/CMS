// เบิกค่าใช้จ่ายของ Controller (17 ธ.ค. 2569) — node tests/directors/controller_expense_flow_test.mjs
import { readFileSync } from 'node:fs';
const R = new URL('../../', import.meta.url);
const F = p => readFileSync(new URL(p, R), 'utf8');
let n = 0, bad = 0; const ok = (c, name) => { n++; if (!c) bad++; console.log((c ? '✓ ' : '✗ ') + name); };
const sc = F('supabase/functions/finance-api/scope.ts');
const ab = sc.slice(sc.indexOf('export async function actorBranch'), sc.indexOf('export async function docScope'));
ok(/if \(u\.cmsRole === "verifier"\) return null;/.test(ab), 'Controller = Back Office: เอกสารไม่ประทับสาขาหลักของบัญชี (ไม่เข้า P&L สาขา)');
ok(ab.indexOf('cmsRole === "verifier"') < ab.indexOf('cmsProfile('), 'เช็ก Controller ก่อนอ่านสาขาจากโปรไฟล์');
const ef = F('supabase/functions/finance-api/expense-flow.ts');
ok(/otherFinDir\(dirs, \[r\.c_submitted_by, r\.created_by\]\)/.test(ef), 'ผู้เบิกเป็น Finance Controller เอง → ขั้นตรวจเคลียร์เป็นของ Owner ตั้งแต่ต้น');
const pg = F('modules/finance/js/fin-pages-flow.js');
ok(/noDir\(it\) \? STEPS\.map\(s => s\[0\] === 'clear_review' \? \[s\[0\], 'Owner ตรวจเคลียร์'/.test(pg) && /stepper\(it\.stage, it\.returned, it\)/.test(pg), 'แถบขั้นตอนขึ้น "Owner ตรวจเคลียร์" เมื่อไม่มี Controller คนอื่นตรวจ');
ok(/js\/fin-pages-flow\.js\?v=1\.5\.6/.test(F('modules/finance/js/fin-core.js')), 'เพิ่มเลขเวอร์ชันหน้า');
console.log(`ผ่าน ${n - bad} / ${n}`);
process.exit(bad ? 1 : 0);
