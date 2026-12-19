// Theme › Mascot (19 ธ.ค. 2569): ตรวจค่าที่เซิร์ฟเวอร์ theme-api key login_mascot
import { THEMES, isKey } from '../../supabase/functions/theme-api/registry.js';
import { cleanConfig, DEFAULT_CONFIG } from '../../supabase/functions/theme-api/login-mascot.js';
let pass = 0, fail = 0;
const ok = (n, c, x) => { if (c) { pass++; console.log('✓ ' + n); } else { fail++; console.log('✗ ' + n, x === undefined ? '' : JSON.stringify(x)); } };
const throws = f => { try { f(); return false; } catch (e) { return true; } };
ok('ทะเบียน: login_mascot อ่านได้โดยไม่เข้าระบบ (หน้าเข้าสู่ระบบใช้) · ค่าเริ่ม แสดง/กลาง/ทักทาย', isKey('login_mascot') && THEMES.login_mascot.public === true && THEMES.login_mascot.clean === cleanConfig && JSON.stringify(DEFAULT_CONFIG) === '{"on":true,"size":"m","react":true}');
ok('ค่าถูก = เก็บตามนั้น', JSON.stringify(cleanConfig({ on: false, size: 'l', react: false }, true)) === '{"on":false,"size":"l","react":false}');
ok('บันทึก: ขนาดแปลก / เปิดปิดไม่ใช่ true-false = ปฏิเสธ', throws(() => cleanConfig({ size: 'xl' }, true)) && throws(() => cleanConfig({ on: 'yes' }, true)));
ok('อ่าน: ค่าเสีย/ไม่มี = ค่าเริ่ม · ไม่เก็บช่องแปลก', JSON.stringify(cleanConfig({ size: 'xl', on: 1, x: '<script>' })) === JSON.stringify(DEFAULT_CONFIG) && JSON.stringify(cleanConfig(null)) === JSON.stringify(DEFAULT_CONFIG));
console.log(`ผ่าน ${pass} / ${pass + fail}`);
process.exit(fail ? 1 : 0);
