#!/usr/bin/env node
// ทะเบียนเมนูสำหรับ Executive Access (Finance Controller / HR Controller · 17 ธ.ค. 2569 · เจ้าของร้าน)
// อ่านเมนูจริงจากซอร์ส: defMod() ทุกไฟล์ + เมนูย่อยที่ต่อเพิ่มตอนรัน (subs.push/splice) + เมนู Finance (finance-embed.js MENU)
// + เมนู Staff Request · เขียน data/executive-menu-registry.json และ supabase/functions/exec-access-api/registry.ts
// ใช้: node tools/exec-menu-registry.mjs          (เขียนไฟล์)
//      node tools/exec-menu-registry.mjs --check  (CI: ซอร์สมีเมนูที่ทะเบียนยังไม่รู้จัก = ล้ม → รันคำสั่งแรกแล้ว commit)
// เมนูใหม่ที่เข้าทะเบียน = ปิด (OFF) + ป้าย NEW สำหรับ Controller ทั้งสองฝ่ายจน Owner เปิด (ฐานข้อมูลตัดสิน · ไม่มีแถว = ปิด)
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';

const ROOT = new URL('../', import.meta.url);
const F = p => readFileSync(new URL(p, ROOT), 'utf8');

/* พื้นที่ระบบที่ Controller เปิดไม่ได้ (เซิร์ฟเวอร์ปฏิเสธเสมอ) — IT · ตั้งค่าระบบ · ผู้ใช้ · สิทธิ์ · ความปลอดภัย · Approval Flow */
const PROTECTED = new Set([
  'cms.users', 'cms.admin', 'cms.set', 'cms.design', 'cms.notify', 'cms.fz', 'cms.web',
  'cms.fin.setup.users', 'cms.fin.setup.settings', 'cms.fin.ledger.periods',
  'cms.req.flow', 'cms.req.all', 'owner.it',
]);
/* หน้าที่ Controller ต้องใช้ทำขั้นอนุมัติของตัวเอง (Owner กดแทนไม่ได้เมื่อมีผู้ถือตำแหน่ง) → ปิดไม่ได้ (ล็อกเปิด)
 * กันงานอนุมัติค้างถาวร (Audit ข้อ F: Critical) — ฝ่าย fin / hr */
const CRITICAL = {
  'cms.fin': ['fin'], 'cms.fin.expflow': ['fin'], 'cms.fin.ledger': ['fin'], 'cms.fin.ledger.paydocs': ['fin'], 'cms.fin.pay': ['fin'], 'cms.fin.pay.payments': ['fin'],
  'cms.req': ['fin', 'hr'], 'cms.req.inbox': ['fin', 'hr'],
  'cms.pay': ['hr'],
};
const FIN_GROUPS = { '': '', 'รับ–จ่ายเงิน': 'pay', 'ภาษี': 'tax', 'บัญชี': 'ledger', 'รายงาน': 'report', 'ตั้งค่า': 'setup' };
const FIN_GROUP_EN = { pay: 'Receipts & Payments', tax: 'Tax', ledger: 'Accounting', report: 'Reports', setup: 'Settings' };

const items = [];
const add = (key, parent, label, module, route, perms = []) => {
  if (items.some(x => x.key === key)) return;
  items.push({ key, parent, label, module, route, perms, protected: PROTECTED.has(key) || (parent ? PROTECTED.has(parent) || isProtectedAncestor(parent) : false), critical: CRITICAL[key] || [] });
};
const isProtectedAncestor = k => { for (let p = k; p; p = (items.find(x => x.key === p) || {}).parent) if (PROTECTED.has(p)) return true; return false; };

// ---------- หลังร้าน: defMod ----------
const files = readdirSync(new URL('js/', ROOT)).filter(f => f.endsWith('.js')).sort();
const mods = [];
for (const f of files) {
  const s = F('js/' + f);
  for (const m of s.matchAll(/defMod\(\{/g)) {
    const chunk = s.slice(m.index, m.index + 4000);
    const key = (chunk.match(/\bkey:\s*'([^']+)'/) || [])[1];
    if (!key) continue;
    const label = (chunk.match(/\blabel:\s*'([^']+)'/) || [])[1] || key;
    const perm = ((chunk.match(/\bperm:\s*\[([^\]]*)\]/) || [])[1] || '').split(',').map(x => x.trim().replace(/'/g, '')).filter(x => /^[\w*]+$/.test(x) && x !== 'PERM');
    const subs = [];
    const si = chunk.indexOf('subs: [');
    if (si >= 0) {
      let depth = 0, end = si + 6;
      for (let i = si + 6; i < chunk.length; i++) { const c = chunk[i]; if (c === '[') depth++; else if (c === ']') { depth--; if (!depth) { end = i; break; } } }
      for (const sm of chunk.slice(si, end).matchAll(/\{\s*key:\s*'([^']+)',\s*label:\s*'([^']+)'(?:[^{}]*?perm:\s*\[([^\]]*)\])?/g))
        subs.push({ key: sm[1], label: sm[2], perm: (sm[3] || '').split(',').map(x => x.trim().replace(/'/g, '')).filter(x => /^[\w*]+$/.test(x) && x !== 'PERM') });
    }
    mods.push({ key, label, perm, subs, file: f });
  }
}
// เมนูย่อยที่ไฟล์อื่นต่อเพิ่มตอนรัน
for (const f of files) {
  const s = F('js/' + f);
  for (const m of s.matchAll(/\.subs\.(?:push|splice|unshift)\(([\s\S]{0,200}?)\{\s*key:\s*'([^']+)',\s*label:\s*'([^']+)'(?:[^{}]*?perm:\s*\[([^\]]*)\])?/g)) {
    const before = s.slice(0, m.index);
    // เป้าหมาย = ชื่อโมดูลล่าสุดก่อนหน้า (ข้าม key ของเมนูย่อยที่ใช้หาตำแหน่ง เช่น s.key === 'pattern')
    const tgt = [...before.matchAll(/(?:key === '(\w+)'|modBy\('(\w+)'\))/g)].map(x => x[1] || x[2]).filter(k => mods.some(md => md.key === k)).pop();
    const parent = tgt || null;
    const mod = mods.find(x => x.key === parent);
    if (mod && !mod.subs.some(x => x.key === m[2])) mod.subs.push({ key: m[2], label: m[3], perm: (m[4] || '').split(',').map(x => x.trim().replace(/'/g, '')).filter(x => /^[\w*]+$/.test(x) && x !== 'PERM'), file: f });
  }
}
const order = ['today', 'dash', 'approve', 'hr', 'sched', 'time', 'req', 'pay', 'fin', 'stock', 'acct', 'orders', 'catalog'];
mods.sort((a, b) => ((order.indexOf(a.key) + 1 || 99) - (order.indexOf(b.key) + 1 || 99)) || a.key.localeCompare(b.key));
for (const m of mods) {
  add('cms.' + m.key, null, m.label, m.file, '#' + m.key, m.perm);
  if (m.key === 'fin' || m.key === 'req') continue;   // เมนูย่อยมาจากทะเบียนของโมดูลเอง (ด้านล่าง)
  for (const s of m.subs) add('cms.' + m.key + '.' + s.key, 'cms.' + m.key, s.label, s.file || m.file, '#' + m.key + '/' + s.key, s.perm.length ? s.perm : m.perm);
}

// ---------- Finance: finance-embed.js MENU (หมวด → หน้า) ----------
{
  const s = F('js/finance-embed.js');
  const i = s.indexOf('const MENU = ['), j = s.indexOf('];', i);
  const MENU = new Function('return ' + s.slice(i + 'const MENU = '.length, j + 1))();
  if (!items.some(x => x.key === 'cms.fin')) add('cms.fin', null, 'Finance & Accounting', 'finance-embed.js', '#fin', []);
  MENU.forEach(([g, pages], gi) => {
    const slug = FIN_GROUPS[g] !== undefined ? FIN_GROUPS[g] : 'g' + gi;
    const parent = slug ? 'cms.fin.' + slug : 'cms.fin';
    if (slug) add(parent, 'cms.fin', FIN_GROUP_EN[slug] || g, 'finance-embed.js', '#fin', []);
    for (const [k, label, cap] of pages) add(parent + '.' + k, parent, label, 'finance-embed.js', '#fin/' + k, cap ? ['fin:' + cap] : []);
  });
}

// ---------- Staff Request (staff-request.js PAGES) ----------
{
  const s = F('js/staff-request.js');
  if (!items.some(x => x.key === 'cms.req')) add('cms.req', null, 'Staff Request', 'staff-request.js', '#req', []);
  const pages = [...s.slice(s.indexOf('const PAGES = () =>'), s.indexOf('const cur = () =>')).matchAll(/\['(type\/' \+ f\.type|[a-z]+)'?,\s*'([^']+)'/g)];
  for (const p of pages) { const k = p[1].startsWith('type') ? 'type' : p[1]; add('cms.req.' + k, 'cms.req', k === 'type' ? 'By Type' : p[2], 'staff-request.js', '#req/' + k, []); }
  if (/\['type\/' \+ f\.type/.test(s)) add('cms.req.type', 'cms.req', 'By Type', 'staff-request.js', '#req/type', []);   // เมนูตามประเภทคำขอ (สร้างจากข้อมูล)
}

// ---------- แอป Owner: ระบบ IT (ทั้งก้อน · ปิดถาวรสำหรับ Controller) ----------
add('owner.it', null, 'IT System (Owner App)', 'owner.js', 'owner.html#it', []);

// level
for (const x of items) { let l = 1; for (let p = x.parent; p; p = (items.find(y => y.key === p) || {}).parent) l++; x.level = l; }
for (const x of items) if (!x.protected && x.parent && isProtectedAncestor(x.parent)) x.protected = true;

const body = items.map(x => ({ key: x.key, parent: x.parent, level: x.level, label: x.label, module: x.module, route: x.route, perms: x.perms, protected: x.protected, critical: x.critical }));
const version = createHash('sha256').update(JSON.stringify(body)).digest('hex').slice(0, 16);
const json = JSON.stringify({ note: 'สร้างโดย tools/exec-menu-registry.mjs — ห้ามแก้มือ', version, items: body }, null, 1) + '\n';
const ts = '// สร้างโดย tools/exec-menu-registry.mjs — ห้ามแก้มือ (ทะเบียนเมนู Executive Access)\n' +
  'export type MenuItem = { key: string; parent: string | null; level: number; label: string; module: string; route: string; perms: string[]; protected: boolean; critical: string[] };\n' +
  `export const REGISTRY_VERSION = ${JSON.stringify(version)};\n` +
  `export const REGISTRY: MenuItem[] = ${JSON.stringify(body)};\n`;

if (process.argv.includes('--check')) {
  let cur = '';
  try { cur = F('data/executive-menu-registry.json'); } catch (_) { /* */ }
  let curTs = '';
  try { curTs = F('supabase/functions/exec-access-api/registry.ts'); } catch (_) { /* */ }
  if (cur !== json || curTs !== ts) {
    const known = cur ? new Set(JSON.parse(cur).items.map(x => x.key)) : new Set();
    const fresh = body.filter(x => !known.has(x.key)).map(x => x.key);
    console.error('✗ ทะเบียนเมนู Executive Access ไม่ตรงซอร์ส' + (fresh.length ? ' · เมนูใหม่: ' + fresh.join(', ') : '') + ' → รัน node tools/exec-menu-registry.mjs แล้ว commit');
    process.exit(1);
  }
  console.log('✓ ทะเบียนเมนู Executive Access ตรงซอร์ส (' + body.length + ' รายการ · ' + version + ')');
} else {
  writeFileSync(new URL('data/executive-menu-registry.json', ROOT), json);
  writeFileSync(new URL('supabase/functions/exec-access-api/registry.ts', ROOT), ts);
  console.log('เขียนทะเบียน ' + body.length + ' รายการ · ' + version);
}
