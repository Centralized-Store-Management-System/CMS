// Theme › Mascot (19 ธ.ค. 2569): ตรวจค่าที่เซิร์ฟเวอร์ theme-api key login_mascot
// 20 ธ.ค. 2569: คลัง 20 แบบ (ภาพจากที่เก็บของระบบเท่านั้น) · แบบเดียว / สุ่ม / วันละแบบ · ไฟล์ภาพตรวจจากไบต์จริง
import fs from 'node:fs';
import { THEMES, isKey } from '../../supabase/functions/theme-api/registry.js';
import { cleanConfig, DEFAULT_CONFIG, ASSET_BASE, MAX_ITEMS, usedFiles } from '../../supabase/functions/theme-api/login-mascot.js';
let pass = 0, fail = 0;
const ok = (n, c, x) => { if (c) { pass++; console.log('✓ ' + n); } else { fail++; console.log('✗ ' + n, x === undefined ? '' : JSON.stringify(x)); } };
const throws = f => { try { f(); return false; } catch (e) { return e.message || true; } };
const crop = { x: 0.1, y: 0.2, w: 0.5, h: 0.6, r: 1.1 };
const item = (id, cheer = false) => ({ id, name: 'ตัว ' + id, idle: { url: `${ASSET_BASE}${id}-idle-0123456789ab.gif`, crop }, cheer: cheer ? { url: `${ASSET_BASE}${id}-cheer-0123456789ab.webp`, crop } : null });
ok('ทะเบียน: login_mascot อ่านได้โดยไม่เข้าระบบ · ค่าเริ่ม แสดง/กลาง/ทักทาย/แบบเดียว ติดระบบ', isKey('login_mascot') && THEMES.login_mascot.public === true && THEMES.login_mascot.clean === cleanConfig
  && JSON.stringify(DEFAULT_CONFIG) === '{"on":true,"size":"m","react":true,"mode":"fixed","pick":"builtin","pool":[],"items":[]}');
ok('ค่าเดิม (ก่อนมีคลัง) อ่านได้ = แบบติดระบบ', JSON.stringify(cleanConfig({ on: false, size: 'l', react: false })) === '{"on":false,"size":"l","react":false,"mode":"fixed","pick":"builtin","pool":[],"items":[]}');
ok('บันทึก: ขนาดแปลก / เปิดปิดไม่ใช่ true-false / โหมดแปลก = ปฏิเสธ', throws(() => cleanConfig({ size: 'xl' }, true)) && throws(() => cleanConfig({ on: 'yes' }, true)) && throws(() => cleanConfig({ mode: 'hourly' }, true)));
const full = cleanConfig({ mode: 'random', pool: ['builtin', 'mabcd1'], items: [item('mabcd1', true), item('mabcd2')] }, true);
ok('คลัง: 2 แบบ (ท่าดีใจไม่บังคับ) · สุ่มจากรายการที่เลือก', full.items.length === 2 && full.items[0].cheer && full.items[1].cheer === null && full.mode === 'random' && full.pool.join() === 'builtin,mabcd1');
ok('ได้ไม่เกิน ' + MAX_ITEMS + ' แบบ', /ไม่เกิน 20/.test(throws(() => cleanConfig({ items: Array.from({ length: 21 }, (_, i) => item('mzz' + String(i).padStart(3, '0'))) }, true))) && cleanConfig({ items: Array.from({ length: 20 }, (_, i) => item('mzz' + String(i).padStart(3, '0'))) }, true).items.length === 20);
ok('ภาพต้องอยู่ในที่เก็บของระบบ (ลิงก์เว็บอื่น / ชื่อไฟล์ไม่ตรงรหัส = ปฏิเสธ)', throws(() => cleanConfig({ items: [{ ...item('mabcd1'), idle: { url: 'https://evil.example/a.gif', crop } }] }, true))
  && throws(() => cleanConfig({ items: [{ ...item('mabcd1'), idle: { url: ASSET_BASE + 'mother-idle-0123456789ab.gif', crop } }] }, true))
  && throws(() => cleanConfig({ items: [{ ...item('mabcd1'), idle: { url: ASSET_BASE + 'mabcd1-idle-0123456789ab.svg', crop } }] }, true)));
ok('ขอบเขตภาพผิด / รหัสซ้ำ / เลือกแบบที่ไม่มี = ปฏิเสธ', throws(() => cleanConfig({ items: [{ ...item('mabcd1'), idle: { ...item('mabcd1').idle, crop: { x: 0.8, y: 0, w: 0.5, h: 1, r: 1 } } }] }, true))
  && throws(() => cleanConfig({ items: [item('mabcd1'), item('mabcd1')] }, true)) && throws(() => cleanConfig({ pick: 'mnope1' }, true)) && throws(() => cleanConfig({ mode: 'random', pool: ['mnope1'] }, true)));
ok('อ่าน: ค่าเสียตัดทิ้ง ไม่ล้ม (เลือกแบบที่หาย = ติดระบบ)', (() => { const c = cleanConfig({ pick: 'mabcd9', items: [item('mabcd1'), { id: 'x' }], size: 'xl', name: '<script>' }); return c.pick === 'builtin' && c.items.length === 1 && c.size === 'm'; })());
ok('ชื่อ: ตัด < > และยาวไม่เกิน 40', cleanConfig({ items: [{ ...item('mabcd1'), name: '<b>' + 'ก'.repeat(60) }] }, true).items[0].name === 'b' + 'ก'.repeat(39));
ok('สุ่มจากแบบเดียว = แบบเดียว', (() => { const c = cleanConfig({ mode: 'daily', pool: ['mabcd1'], items: [item('mabcd1')] }, true); return c.mode === 'fixed' && c.pick === 'mabcd1'; })());
ok('ไฟล์ที่ใช้อยู่ (ไว้เก็บกวาด)', [...usedFiles(full)].sort().join() === 'mabcd1-cheer-0123456789ab.webp,mabcd1-idle-0123456789ab.gif,mabcd2-idle-0123456789ab.gif');
const asrc = fs.readFileSync(new URL('../../supabase/functions/theme-api/assets.ts', import.meta.url), 'utf8'), isrc = fs.readFileSync(new URL('../../supabase/functions/theme-api/index.ts', import.meta.url), 'utf8');
ok('อัปโหลด: Owner เท่านั้น (หลัง requireOwner) · เฉพาะ Mascot · ตรวจชนิดจากไบต์ · ≤ 3 MB · ชื่อไฟล์มีแฮช', isrc.indexOf('body.action === "upload"') > isrc.indexOf('await requireOwner(') && /อัปโหลดได้เฉพาะ Mascot/.test(isrc)
  && /GIF89a/.test(asrc) && /WEBP/.test(asrc) && /MAX_BYTES = 3 \* 1024 \* 1024/.test(asrc) && /`\$\{id\}-\$\{pose\}-\$\{hash\}\.\$\{kind\.ext\}`/.test(asrc));
ok('เก็บกวาด: ลบเฉพาะไฟล์ที่ไม่ใช้และเก่ากว่า 6 ชม. · ไม่ทำให้การบันทึกล้ม', /6 \* 3600e3/.test(asrc) && /!keep\.has\(o\.name\)/.test(asrc) && /catch \(e\) \{ console\.error\("theme-api sweep"/.test(asrc));
const mig = fs.readFileSync(new URL('../../supabase/migrations/20261220010000_theme_assets_bucket.sql', import.meta.url), 'utf8');
ok('ที่เก็บภาพ theme-assets: อ่านได้ทุกคน · ≤ 3 MB · GIF/WebP/PNG เท่านั้น · ไม่มี policy เขียน', /'theme-assets', 'theme-assets', true, 3145728, array\['image\/gif','image\/webp','image\/png'\]/.test(mig) && !/create policy/i.test(mig));
console.log(`ผ่าน ${pass} / ${pass + fail}`);
process.exit(fail ? 1 : 0);
