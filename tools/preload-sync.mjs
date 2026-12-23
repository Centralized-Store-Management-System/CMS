#!/usr/bin/env node
/* preload-sync.mjs — ให้เบราว์เซอร์โหลดสคริปต์ของหน้าพร้อมกัน (23 ธ.ค. 2569 · เจ้าของร้าน "Load ช้ามาก เข้าหน้าเมนู 2 เมนู")
 *
 * ต้นเหตุ: ทุกหน้ามี <meta http-equiv="Content-Security-Policy"> (ความปลอดภัยรอบ 1) — เบราว์เซอร์เจอแท็กนี้แล้วเลิก "อ่านล่วงหน้า"
 *   (preload scanner) → โหลดสคริปต์ทีละไฟล์ รอไฟล์ก่อนเสร็จก่อน · owner.html 57 ไฟล์ / index.html 122 ไฟล์
 *   เน็ตมือถือ (ไปกลับราว 0.15 วิ/ไฟล์) = owner.html ~10 วิ ก่อนเมนู 2 ปุ่มขึ้น (วัดด้วยชุดทดสอบ · เน็ตเร็วไม่ค่อยเห็น)
 * แก้: ใส่ <link rel="preload"> ของทุกไฟล์ CSS + สคริปต์ในหน้า **ก่อน** แท็ก CSP → เบราว์เซอร์ดึงพร้อมกันทั้งหมดตั้งแต่ต้น
 *   ลำดับการทำงานของสคริปต์ยังเหมือนเดิมทุกอย่าง (ยังเป็น <script src> เดิมตามลำดับ) · CSP ยังคุมทุกอย่างหลังจากนั้นเหมือนเดิม
 *
 *   node tools/preload-sync.mjs           เขียนรายการใหม่ในทุกหน้า (หลังเพิ่ม/ลบ/เปลี่ยน ?v= ของสคริปต์)
 *   node tools/preload-sync.mjs --check   ตรวจว่าตรงกับสคริปต์จริง (ชุดทดสอบ tests/web/preload_sync_test.mjs)
 * รายการต้อง ?v= ตรงกับ <script src> ทุกตัวอักษร — ไม่งั้นโหลดไฟล์ซ้ำ 2 รอบ */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const PAGES = ['index.html', 'owner.html', 'clock.html', 'staff-portal.html', 'finance-controller.html', 'hr-controller.html'];
const START = '<!-- preload:start · สร้างโดย tools/preload-sync.mjs (อย่าแก้มือ) — โหลดสคริปต์พร้อมกันก่อนแท็ก CSP -->';
const END = '<!-- preload:end -->';
const BLOCK_RE = /<!-- preload:start[\s\S]*?<!-- preload:end -->\n?/;

/** สคริปต์ทั้งหมดของหน้าตามลำดับ (ไม่นับในคอมเมนต์ · ไม่นับซ้ำ) */
export function scriptsOf(html) {
  const body = html.replace(BLOCK_RE, '').replace(/<!--[\s\S]*?-->/g, '');
  const out = [];
  for (const m of body.matchAll(/<script\b[^>]*\bsrc="([^"]+)"[^>]*>/g)) if (!out.includes(m[1])) out.push(m[1]);
  return out;
}
/** ไฟล์ CSS ของหน้า (<link rel="stylesheet"> ในเว็บตัวเอง · ไม่นับฟอนต์ภายนอก) */
export function stylesOf(html) {
  const body = html.replace(BLOCK_RE, '').replace(/<!--[\s\S]*?-->/g, '');
  const out = [];
  for (const m of body.matchAll(/<link\b[^>]*>/g)) {
    const t = m[0], h = /\bhref="([^"]+)"/.exec(t);
    if (!/\brel="stylesheet"/.test(t) || !h || /^https?:/.test(h[1]) || /\bmedia="print"/.test(t)) continue;
    if (!out.includes(h[1])) out.push(h[1]);
  }
  return out;
}
/** CSS ที่สคริปต์ของหน้าใส่เอง (ข้อความ css/ชื่อ.css?v=… ในไฟล์ js) — ไม่นับ app-scope.js (Theme ตาม Scope เลือกตอนเปิด ไม่แน่นอน) */
export function jsStylesOf(html) {
  const out = [];
  for (const src of scriptsOf(html)) {
    const f = join(ROOT, src.split('?')[0]);
    if (/app-scope\.js$/.test(f) || /^https?:/.test(src)) continue;
    let t = ''; try { t = readFileSync(f, 'utf8'); } catch (e) { continue; }
    for (const m of t.matchAll(/css\/[a-z0-9-]+\.css\?v=[0-9.]+/g)) if (!out.includes(m[0])) out.push(m[0]);
  }
  return out;
}
export function blockFor(html) {
  const css = stylesOf(html);   // CSS ที่สคริปต์ใส่เอง (jsStylesOf) ไม่ใส่: ได้ผลน้อย + หน้า Sign in ห้ามมี CSS ของตัวเองใน html (login_hero_test)
  return START + '\n' + css.map((s) => `<link rel="preload" as="style" href="${s}">`).concat(scriptsOf(html).map((s) => `<link rel="preload" as="script" href="${s}">`)).join('\n') + '\n' + END + '\n';
}
/** ใส่/แทนที่รายการ: ต่อจาก <meta charset> (ก่อนแท็ก CSP) */
export function withBlock(html) {
  const b = blockFor(html);
  if (BLOCK_RE.test(html)) return html.replace(BLOCK_RE, b);
  const m = /<meta charset="[^"]*">\n?/i.exec(html);
  if (!m) throw new Error('ไม่พบ <meta charset>');
  const at = m.index + m[0].length;
  return html.slice(0, at) + (m[0].endsWith('\n') ? '' : '\n') + b + html.slice(at);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const check = process.argv.includes('--check');
  let bad = 0;
  for (const f of PAGES) {
    const p = join(ROOT, f), s = readFileSync(p, 'utf8'), n = withBlock(s);
    if (n === s) continue;
    if (check) { bad++; console.log(`✗ ${f}: รายการโหลดล่วงหน้าไม่ตรงกับสคริปต์ในหน้า — รัน node tools/preload-sync.mjs แล้ว commit`); }
    else { writeFileSync(p, n); console.log('เขียนแล้ว', f, scriptsOf(s).length, 'สคริปต์'); }
  }
  if (check && bad) process.exit(1);
  if (check) console.log('✓ รายการโหลดล่วงหน้าตรงกับสคริปต์ทุกหน้า');
}
