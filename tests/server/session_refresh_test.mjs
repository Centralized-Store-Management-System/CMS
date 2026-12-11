// ต่ออายุ session ทุกคำขอ (server/runtime.js · 11 ธ.ค. 2569): ค่าไม่เปลี่ยน + ยังเหลืออายุมาก → ไม่เขียนฐาน (ไม่เปิดธุรกรรม/ล็อก)
// ค่าเปลี่ยน / ใกล้หมดอายุ / ค่าอายุสั้น → เขียนตามเดิม
import { compileGas, createRuntime } from '../../server/runtime.js';
let fail = 0, total = 0;
const ok = (n, c, x = '') => { total++; if (!c) fail++; console.log((c ? '✓ ' : '✗ ') + n, c ? '' : x); };
const SRC = `function doGet(e){ var c = CacheService.getScriptCache(); c.put(e.k, e.v, e.ttl); return 'ok'; }`;
async function once({ prevV, prevLeftSec, v, ttl }) {
  const commits = [];
  const T = Date.now();
  const store = {
    meta: async () => ({ books: [], sheets: [], props: {}, cache: prevV === undefined ? [] : [{ k: 's_tok', v: prevV, exp: T + prevLeftSec * 1000 }], triggers: [], folders: [] }),
    commit: async ch => { commits.push(ch); return { vers: {} }; },
    afterCommit: async () => {}, loadSheets: async () => ({}), loadSheet: async () => ({ ver: 0, rows: [] }),
  };
  const rt = createRuntime({ factory: compileGas(SRC), store, env: { now: () => T } });
  const r = await rt.run(g => g.fn('doGet')({ k: 's_tok', v, ttl }));
  return { commits, r };
}
let x = await once({ prevV: 'sess', prevLeftSec: 21000, v: 'sess', ttl: 21600 });
ok('ต่ออายุ session ค่าเดิม เหลืออายุมาก → ไม่เขียนฐาน', x.commits.length === 0, x.commits.length + ' ' + (x.r.error || ''));
x = await once({ prevV: 'sess', prevLeftSec: 3000, v: 'sess', ttl: 21600 });
ok('ใกล้หมดอายุ (เหลือ < 75%) → เขียนต่ออายุ', x.commits.length === 1 && x.commits[0].cache.length === 1);
x = await once({ prevV: 'sess', prevLeftSec: 21000, v: 'sess2', ttl: 21600 });
ok('ค่าเปลี่ยน → เขียน', x.commits.length === 1);
x = await once({ prevV: 'n', prevLeftSec: 590, v: 'n', ttl: 600 });
ok('ค่าอายุสั้น (< 30 นาที) → เขียนตามเดิม (ไม่แตะพฤติกรรมเดิม)', x.commits.length === 1);
x = await once({ prevV: undefined, prevLeftSec: 0, v: 'new', ttl: 21600 });
ok('ค่าใหม่ → เขียน', x.commits.length === 1);
x = await once({ prevV: 'sess', prevLeftSec: 21000, v: 'sess', ttl: 21600 });
ok('คำขอที่ไม่มีการเขียนอื่น → stats บอกว่าไม่ได้ commit', x.r.stats && x.r.stats.commits === 0, JSON.stringify(x.r.stats));
console.log(`ผ่าน ${total - fail} / ${total}`);
if (fail) process.exit(1);
