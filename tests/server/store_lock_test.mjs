// ล็อกตอนบันทึก (server/store-pg.js · 11 ธ.ค. 2569): เดิมล็อกทั้งระบบ → ต่อแผ่น
// คนละแผ่นไม่รอกัน · แผ่นเดียวกันเข้าคิว · เรียงลำดับกุญแจ (กัน deadlock) · งานแก้ทั้งชุดยังใช้กุญแจรวม · ชนกัน = แจ้ง conflict เหมือนเดิม
import { pgStore } from '../../server/store-pg.js';
let fail = 0, total = 0;
const ok = (n, c, x = '') => { total++; if (!c) fail++; console.log((c ? '✓ ' : '✗ ') + n, c ? '' : x); };

function fakeDb(vers = {}) {
  const log = [];
  const tag = (strings, ...vals) => {
    const q = strings.join('?').replace(/\s+/g, ' ').trim();
    log.push({ q, vals });
    if (/select book, name, ver from backoffice.sheets/.test(q)) return Promise.resolve(Object.entries(vers).map(([k, v]) => ({ book: k.split('|')[0], name: k.split('|')[1], ver: v })));
    if (/returning ver/.test(q)) return Promise.resolve([{ ver: 2 }]);
    return Promise.resolve([]);
  };
  const sql = Object.assign(tag, { begin: async fn => fn(tag) });
  return { sql, log };
}
function store(db) { return pgStore({ postgres: () => db.sql, dbUrl: '', supabaseUrl: '', serviceKey: '' }); }
const sheet = (name, ver = 1, extra = {}) => ({ book: 'B', name, ver, ord: 0, rows: [], nrows: 1, ...extra });
const base = { files: [], books: [], deleteSheets: [], props: [], cache: [], folders: [], triggers: null };
const locks = log => log.filter(x => /pg_advisory_xact_lock/.test(x.q)).map(x => x.vals.length === 1 ? 'ALL' : x.vals[1]);

{ // แผ่นเดียว: ล็อกเฉพาะแผ่นนั้น ไม่ใช้กุญแจรวม
  const db = fakeDb({ 'B|ลงเวลา': 1 }); await store(db).commit({ ...base, sheets: [sheet('ลงเวลา')] });
  ok('บันทึกแผ่นเดียว → ล็อกเฉพาะแผ่นนั้น (ไม่ล็อกทั้งระบบ)', JSON.stringify(locks(db.log)) === JSON.stringify(['B|ลงเวลา']), locks(db.log));
}
{ // หลายแผ่น: เรียงลำดับเสมอ ไม่ว่าส่งมาลำดับไหน
  const db = fakeDb({ 'B|ลงเวลา': 1, 'B|การลา': 1, 'B|คำขอ OT': 1 });
  await store(db).commit({ ...base, sheets: [sheet('ลงเวลา'), sheet('การลา'), sheet('คำขอ OT')] });
  const l = locks(db.log);
  ok('หลายแผ่น → ล็อกทุกแผ่น เรียงตามชื่อ (กันล็อกไขว้)', l.length === 3 && JSON.stringify(l) === JSON.stringify([...l].sort()), l);
  ok('ล็อกก่อนอ่านเลขรุ่น (ver) ของแผ่น', db.log.findIndex(x => /pg_advisory/.test(x.q)) < db.log.findIndex(x => /select book, name, ver/.test(x.q)));
}
{ // เปลี่ยนชื่อแผ่น: ล็อกทั้งชื่อเก่าและใหม่
  const db = fakeDb({ 'B|เก่า': 1 }); await store(db).commit({ ...base, sheets: [sheet('ใหม่', 1, { oldName: 'เก่า' })] });
  ok('เปลี่ยนชื่อแผ่น → ล็อกชื่อเก่า + ชื่อใหม่', locks(db.log).includes('B|เก่า') && locks(db.log).includes('B|ใหม่'), locks(db.log));
}
{ // งานแก้ทั้งชุด → กุญแจรวม (ก่อน) + แผ่น
  const db = fakeDb({ 'B|ลงเวลา': 1 }); await store(db).commit({ ...base, sheets: [sheet('ลงเวลา')], triggers: [] });
  const l = locks(db.log);
  ok('แก้งานตั้งเวลา → ใช้กุญแจรวมด้วย และล็อกรวมก่อนแผ่น', l[0] === 'ALL' && l.includes('B|ลงเวลา'), l);
}
{ // ไม่มีแผ่น (props อย่างเดียว) → กุญแจรวมเดิม
  const db = fakeDb(); await store(db).commit({ ...base, sheets: [], props: [['X', '1']] });
  ok('ไม่มีแผ่นที่เขียน → กุญแจรวมเดิม', JSON.stringify(locks(db.log)) === JSON.stringify(['ALL']), locks(db.log));
}
{ // ชนกัน: เลขรุ่นไม่ตรง → conflict (ไม่เขียน)
  const db = fakeDb({ 'B|ลงเวลา': 5 });
  const r = await store(db).commit({ ...base, sheets: [sheet('ลงเวลา', 4)] });
  ok('มีคนบันทึกแผ่นเดียวกันก่อน → แจ้ง conflict ให้รันซ้ำ ไม่เขียนทับ', r && r.conflict && r.conflict[0] === 'B|ลงเวลา' && !db.log.some(x => /insert into backoffice.rows/.test(x.q)), JSON.stringify(r));
}
console.log(`ผ่าน ${total - fail} / ${total}`);
if (fail) process.exit(1);
