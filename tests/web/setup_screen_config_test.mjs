// Theme › Set PIN Screen (19 ธ.ค. 2569): ใช้ภาพ 5 แบบ + กติกาเดียวกับ Log in Screen แต่เก็บแยก key setup_screen
import { THEMES, isKey } from '../../supabase/functions/theme-api/registry.js';
import { cleanConfig, KEYS } from '../../supabase/functions/theme-api/login-screen.js';
import fs from 'node:fs';
let pass = 0, fail = 0;
const ok = (n, c, x) => { if (c) { pass++; console.log('✓ ' + n); } else { fail++; console.log('✗ ' + n, x === undefined ? '' : JSON.stringify(x)); } };
const throws = f => { try { f(); return false; } catch (e) { return true; } };
ok('ทะเบียน: setup_screen อ่านได้โดยไม่เข้าระบบ · ตรวจค่าด้วยกติกา Log in Screen · ค่าเริ่ม Coffee Cup', isKey('setup_screen') && THEMES.setup_screen.public === true && THEMES.setup_screen.clean === cleanConfig && THEMES.setup_screen.defaults.design === 'cup');
ok('แยกจาก login_screen (เก็บคนละแถว)', isKey('login_screen') && 'setup_screen' !== 'login_screen' && THEMES.setup_screen.label === 'Set PIN Screen');
ok('บันทึก: แบบแปลก / สุ่มน้อยกว่า 2 = ปฏิเสธ', throws(() => THEMES.setup_screen.clean({ mode: 'fixed', design: 'x' }, true)) && throws(() => THEMES.setup_screen.clean({ mode: 'random', design: 'cup', pool: ['cup'] }, true)));
const pg = fs.readFileSync(new URL('../../js/owner-setup-screen.js', import.meta.url), 'utf8');
ok('หน้าตั้งค่าใช้รายชื่อแบบชุดเดียวกับ Log in Screen + บันทึก key setup_screen', /OLS\.designs/.test(pg) && /key: 'setup_screen'/.test(pg) && /\?key=setup_screen&admin=1/.test(pg) && KEYS.length === 12);
const lh = fs.readFileSync(new URL('../../js/login-hero.js', import.meta.url), 'utf8');
ok('หน้าเข้าสู่ระบบไม่ไปแต่งหน้าตั้ง PIN (มีกรอบของตัวเอง)', /if \(sec\.dataset\.shr\) \{ installBtn\(sec\); return; \}/.test(lh) && /section\.login\.lh:not\(\[data-shr\]\)/.test(lh) && /LOGIN_HERO\.frame = frame/.test(lh));
console.log(`ผ่าน ${pass} / ${pass + fail}`);
process.exit(fail ? 1 : 0);
