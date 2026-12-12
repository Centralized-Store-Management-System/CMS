// ฐานข้อมูลเต็มชั่วคราว → ลองใหม่อัตโนมัติ (js/db-busy-retry.js) — node tests/net/db_busy_retry_test.mjs
// บั๊ก 12 ธ.ค. 2569: Staff Request ขึ้น "remaining connection slots are reserved for roles with the SUPERUSER attribute"
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const SRC = readFileSync(new URL('../../js/db-busy-retry.js', import.meta.url), 'utf8');
const R = []; const ok = (n, c, x) => { R.push(!!c); console.log((c ? '✓ ' : '✗ ') + n + (c ? '' : '  ' + JSON.stringify(x))); };
const BUSY = '{"ok":false,"error":"remaining connection slots are reserved for roles with the SUPERUSER attribute"}';
function load(plan) {
  const calls = [];
  const win = { setTimeout: (f) => setTimeout(f, 1) };   // เร่งเวลา
  win.fetch = async (u, o) => { calls.push([String(u), o && o.body]); const p = plan[Math.min(calls.length - 1, plan.length - 1)]; return new Response(p[1], { status: p[0], headers: { 'content-type': 'application/json' } }); };
  const ctx = { window: win, Response, URL, ReadableStream, setTimeout: win.setTimeout, JSON, Promise, String, RegExp };
  vm.runInNewContext(SRC, ctx);
  return { f: win.fetch, calls, win };
}
const FN = 'https://x.supabase.co/functions/v1/staff-request-api?action=list';
{ const t = load([[500, BUSY], [500, BUSY], [200, '{"ok":true,"rows":[1]}']]);
  const r = await t.f(FN, { method: 'POST', body: '{"a":1}' }); const j = await r.json();
  ok('เต็ม 2 ครั้ง แล้วได้: ส่งซ้ำจนได้ผล (3 ครั้ง) · body เดิม', j.ok && t.calls.length === 3 && t.calls.every(c => c[1] === '{"a":1}'), [j, t.calls.length]); }
{ const t = load([[500, BUSY]]);
  const r = await t.f(FN, { method: 'POST', body: '{}' }); const j = await r.json();
  ok('เต็มตลอด: ลอง 1+3 ครั้ง แล้วขึ้นข้อความไทย', t.calls.length === 4 && !j.ok && /ผู้ใช้พร้อมกัน/.test(j.error) && r.status === 503, [t.calls.length, j]); }
{ const t = load([[500, '{"ok":false,"error":"ไม่มีสิทธิ์"}']]);
  const r = await t.f(FN, {}); const j = await r.json();
  ok('error อื่น: ไม่ส่งซ้ำ ข้อความเดิม', t.calls.length === 1 && j.error === 'ไม่มีสิทธิ์', [t.calls.length, j]); }
{ const t = load([[200, '{"ok":true}']]);
  await t.f(FN, {}); ok('สำเร็จ: ส่งครั้งเดียว', t.calls.length === 1); }
{ const t = load([[500, BUSY]]);
  const r = await t.f('https://example.com/api', {}); ok('ที่อยู่อื่น (ไม่ใช่ Edge Function): ไม่ยุ่ง', t.calls.length === 1 && r.status === 500); }
{ const t = load([[500, '{"error":"too many clients already"}'], [200, '{"ok":true}']]);
  const r = await t.f(FN, {}); ok('"too many clients" ก็ลองใหม่', (await r.json()).ok && t.calls.length === 2); }
{ const t = load([[500, BUSY]]);
  const s = new ReadableStream({ start(c) { c.close(); } });
  await t.f(FN, { method: 'POST', body: s, duplex: 'half' }); ok('body แบบ stream: ไม่ส่งซ้ำ', t.calls.length === 1); }
{ const t = load([[200, '{}']]); const f1 = t.win.fetch; vm.runInNewContext(SRC, { window: t.win, Response, URL, ReadableStream, setTimeout, JSON, Promise, String, RegExp });
  ok('โหลดซ้ำไม่ห่อซ้อน', t.win.fetch === f1); }
const html = ['index.html', 'clock.html', 'owner.html'].map(f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8'));
ok('โหลดในหลังร้าน / แอปพนักงาน / แอป Owner ต่อจาก config.js', html.every(h => /js\/config\.js\?v=[^"]+"><\/script>\n<script src="js\/db-busy-retry\.js\?v=/.test(h)));
console.log(`ผ่าน ${R.filter(Boolean).length} / ${R.length}`);
if (!R.every(Boolean)) process.exit(1);
