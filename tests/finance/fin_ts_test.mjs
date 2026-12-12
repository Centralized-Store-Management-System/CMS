// finance-api (TypeScript) — โหลดทุกไฟล์ด้วย Node (ตัด type) แทนฐานข้อมูลด้วยตัวจำลอง เพื่อจับไฟล์ที่พัง/อ้างผิด ก่อน deploy
// + ตรวจเงินเดือนเข้า Finance: แยกสาขาตามสัดส่วน · Back Office · เดบิต = เครดิต ทุกสาขา (12 ธ.ค. 2569)
import { cpSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

let ok = 0, bad = 0;
const t = (name, cond, x) => { if (cond) ok++; else { bad++; console.log('✗', name, x ?? ''); } };
const root = new URL('../../supabase/functions/finance-api/', import.meta.url).pathname;
const dir = mkdtempSync(join(tmpdir(), 'finapi-'));
cpSync(root, dir, { recursive: true });
for (const f of readdirSync(dir).filter(f => f.endsWith('.ts'))) {
  let s = readFileSync(join(dir, f), 'utf8');
  s = s.replace(/^import postgres from "npm:postgres@[^"]+";/m, 'const postgres = (() => null) as any;');
  // Node ตัด type แต่ไม่ลบชื่อ type ใน import (Deno ลบให้) → เอาชื่อ type ออกจากรายการ import
  const TYPES = new Set(['Tx', 'User', 'Line', 'CmsMe', 'Role', 'SysEntry', 'SysLine', 'DocScope', 'Calc', 'Reader', 'Writer']);
  s = s.replace(/import \{([^}]*)\} from "(\.\/[a-z-]+\.ts)";/g, (m, names, from) => {
    const keep = names.split(',').map(x => x.trim()).filter(x => x && !TYPES.has(x.replace(/^type\s+/, '')) && !x.startsWith('type '));
    return keep.length ? `import { ${keep.join(', ')} } from "${from}";` : '';
  });
  s = s.replace(/^import type .*$/mg, '');
  s = s.replace(/Deno\.serve\(/g, '((..._a: unknown[]) => {})(');   // ไม่เปิดพอร์ตตอนทดสอบ (Deno จริงต้องขอสิทธิ์เครือข่าย)
  writeFileSync(join(dir, f), s);
}
writeFileSync(join(dir, 'run.ts'), `
if (!(globalThis as any).Deno) (globalThis as any).Deno = { env: { get: () => "" }, serve: () => {} };
const files = ${JSON.stringify(readdirSync(root).filter(f => f.endsWith('.ts')))};
const out: Record<string, unknown> = {};
for (const f of files) { try { await import("./" + f); out[f] = "ok"; } catch (e) { out[f] = String((e as Error).message).slice(0, 200); } }
const P = await import("./payroll.ts");
const rows = [
  { period: "2026-11", status: "ปิดงวดแล้ว", branch: "B0001", branchSplit: "B0001:0.6,B0002:0.4", base: "15000", absentDed: "500", lateDed: "0", otPay: "300", holPay: "0", allowance: "200", bonus: "0", employerSso: "750", sso: "750", tax: "0", otherDed: "100" },
  { period: "2026-11", status: "ปิดงวดแล้ว", branch: "B0001", branchSplit: ":1", base: "20000", absentDed: "0", lateDed: "0", otPay: "0", holPay: "0", allowance: "0", bonus: "0", employerSso: "875", sso: "875", tax: "312.5", otherDed: "0" },
  { period: "2026-11", status: "ปิดงวดแล้ว", branch: "B0002", branchSplit: "", base: "12000.33", absentDed: "0", lateDed: "33.33", otPay: "125.5", holPay: "0", allowance: "0", bonus: "0", employerSso: "600", sso: "600", tax: "0", otherDed: "0" },
];
const E = P.payrollEntries("2026-11", rows as any);
console.log(JSON.stringify({ load: out, entries: E }));
`);
// CI มี Deno (Node 20 ตัด type ไม่ได้) · เครื่องที่ไม่มี Deno ใช้ Node ≥ 22 ตัด type แทน
const hasDeno = spawnSync('deno', ['--version'], { encoding: 'utf8' }).status === 0;
const nodeTs = Number(process.versions.node.split('.')[0]) >= 22;
const r = hasDeno ? spawnSync('deno', ['run', '--quiet', '--no-check', '--allow-read', '--allow-env', join(dir, 'run.ts')], { encoding: 'utf8' })
  : nodeTs ? spawnSync(process.execPath, ['--experimental-strip-types', '--no-warnings', join(dir, 'run.ts')], { encoding: 'utf8' }) : null;
if (!r) { console.log('ข้าม: ไม่มี Deno และ Node < 22'); }
else if (r.status !== 0) { console.log((r.stderr || r.stdout).slice(0, 800)); bad++; }
else {
  const res = JSON.parse(r.stdout.trim().split('\n').pop());
  for (const [f, v] of Object.entries(res.load)) t('โหลดไฟล์ได้: ' + f, v === 'ok', v);
  const E = res.entries, by = Object.fromEntries(E.map(e => [e.branch_code || '', e]));
  t('แยก 3 หน่วย: B0001 · B0002 · Back Office', E.length === 3 && by.B0001 && by.B0002 && by[''] && by[''].department === 'Back Office', E.map(e => e.key));
  for (const e of E) {
    const dr = e.lines.reduce((a, l) => a + (l.debit || 0), 0), cr = e.lines.reduce((a, l) => a + (l.credit || 0), 0);
    t('เดบิต = เครดิต: ' + e.key, Math.abs(dr - cr) < 0.006, [dr, cr]);
    t('วันที่ = สิ้นเดือน: ' + e.key, e.date === '2026-11-30');
  }
  const l = (e, c) => (e.lines.find(x => x.code === c) || {});
  t('B0001 เงินเดือน 60% ของ (15000 − 500)', Math.abs(l(by.B0001, '5101').debit - 14500 * 0.6) < 0.01);
  t('B0002 = 40% คนแรก + คนที่สามเต็ม', Math.abs(l(by.B0002, '5101').debit - (14500 * 0.4 + 12000.33 - 33.33)) < 0.02);
  t('Back Office (":1") ไม่ไปตกสาขาของพนักงาน', Math.abs(l(by[''], '5101').debit - 20000) < 0.01 && Math.abs(l(by[''], '2203').credit - 312.5) < 0.01);
  t('ประกันสังคมค้างจ่าย = ลูกจ้าง + นายจ้าง', Math.abs(l(by.B0001, '2202').credit - (750 + 750) * 0.6) < 0.01);
}
console.log(`fin_ts: ผ่าน ${ok} ไม่ผ่าน ${bad}`);
process.exit(bad ? 1 : 0);
