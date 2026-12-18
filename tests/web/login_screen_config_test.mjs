// login-screen-api/config.js: ค่าที่บันทึกต้องผ่านการตรวจ (strict) · ค่าที่อ่านผิดใช้ค่าเริ่ม (18 ธ.ค. 2569)
import { cleanConfig, KEYS } from '../../supabase/functions/login-screen-api/config.js';
let pass = 0, fail = 0;
const ok = (n, c, x = '') => { if (c) { pass++; console.log('✓ ' + n); } else { fail++; console.log('✗ ' + n, x); } };
const throws = (f) => { try { f(); return false; } catch (_) { return true; } };
ok('อ่านค่าว่าง → แบบเดียว Coffee Cup + ทุกแบบในรายการสุ่ม', JSON.stringify(cleanConfig(null)) === JSON.stringify({ mode: 'fixed', design: 'cup', pool: [...KEYS], time: { morning: 'cup', afternoon: 'cup', evening: 'cup', night: 'cup' } }));
ok('อ่านค่าผิด → ไม่ล้ม ใช้ค่าเริ่ม', cleanConfig({ mode: 'hack', design: '<script>', pool: ['x'], time: { night: 'y' } }).design === 'cup');
ok('บันทึก: แบบที่ไม่รู้จัก → ปฏิเสธ', throws(() => cleanConfig({ mode: 'fixed', design: 'zzz' }, true)));
ok('บันทึก: โหมดผิด → ปฏิเสธ', throws(() => cleanConfig({ mode: 'party', design: 'cup' }, true)));
ok('บันทึก: สุ่มแบบเดียว → ปฏิเสธ (ต้อง ≥ 2)', throws(() => cleanConfig({ mode: 'random', design: 'cup', pool: ['cup'] }, true)));
ok('บันทึก: รายการสุ่มมีแบบแปลก → ปฏิเสธ', throws(() => cleanConfig({ mode: 'random', design: 'cup', pool: ['cup', 'evil'] }, true)));
ok('บันทึก: ช่วงเวลามีแบบแปลก → ปฏิเสธ', throws(() => cleanConfig({ mode: 'time', design: 'cup', time: { evening: 'evil' } }, true)));
const t = cleanConfig({ mode: 'time', design: 'cart', time: { morning: 'latte' } }, true);
ok('บันทึก: ช่วงเวลาที่ไม่ได้ตั้ง = แบบหลัก', t.time.morning === 'latte' && t.time.night === 'cart', t);
const r = cleanConfig({ mode: 'random', design: 'cup', pool: ['latte', 'cart', 'latte'] }, true);
ok('บันทึก: รายการซ้ำถูกตัด', JSON.stringify(r.pool) === '["latte","cart"]', r.pool);
ok('ไม่เก็บช่องอื่นที่ส่งมา', !('extra' in cleanConfig({ mode: 'fixed', design: 'cup', extra: 1 }, true)));
console.log(`\nผ่าน ${pass} / ${pass + fail}`);
process.exit(fail ? 1 : 0);
