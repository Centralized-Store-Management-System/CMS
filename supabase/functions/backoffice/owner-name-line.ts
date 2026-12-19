// การ์ด LINE: แสดงชื่อเจ้าของร้านแทนคำว่า "Owner" (19 ธ.ค. 2569 · เจ้าของร้านขอ)
//   เช่น การ์ด "สถานะคำขอ" ช่อง "รอพิจารณาโดย  Owner" → "รอพิจารณาโดย  <ชื่อ>"
// ชื่อ = "ชื่อที่แสดงใน log" ของบัญชีหลัก (props OWNER_PROFILE.name) — ที่เดียวกับหน้าเว็บ (js/owner-name-label.js · staff-request-api?action=owner-name)
//   เปลี่ยนชื่อในหลังร้าน → การ์ดใบถัดไปเปลี่ยนตาม (จำชื่อไว้ไม่เกิน 60 วิ)
// โค้ดที่สร้างการ์ดอยู่ใน gas.enc (แก้ไม่ได้) → แก้ข้อความตอนส่งออกไป LINE แทน · เฉพาะ api.line.me ส่งข้อความ
// เปลี่ยนเฉพาะตัวหนังสือ "Owner" ที่ยืนเดี่ยว หรือต่อจาก รอ / โดย / ให้ / ถึง (ไม่แตะ "Owner Portal" ฯลฯ) · พลาดอะไร = ส่งของเดิม
// ห้ามใส่ข้อมูลอื่นนอกจากชื่อที่แสดง (ไม่ใช่อีเมล / เบอร์ / ชื่อผู้ใช้)

export const LINE_SEND = /^https:\/\/api\.line\.me\/v2\/bot\/message\/(reply|push|multicast|broadcast|narrowcast)\b/;
const NEAR = /(รอ|โดย|ให้|ถึง)(\s*)Owner(?![A-Za-z])/g;

// เปลี่ยนตัวหนังสือในข้อความ LINE (โครงสร้าง JSON ใดๆ) · คืนจำนวนจุดที่เปลี่ยน
export function relabel(node: unknown, name: string): number {
  let n = 0;
  const walk = (o: any) => {
    if (Array.isArray(o)) { o.forEach(walk); return; }
    if (!o || typeof o !== 'object') return;
    for (const k of Object.keys(o)) {
      const v = o[k];
      if (typeof v === 'string' && (k === 'text' || k === 'altText' || k === 'label')) {
        let s = v;
        if (s.trim() === 'Owner') s = s.replace('Owner', name);
        else s = s.replace(NEAR, (_m: string, w: string, sp: string) => w + (sp || ' ') + name);
        if (s !== v) { o[k] = s; n++; }
      } else if (v && typeof v === 'object') walk(v);
    }
  };
  walk(node);
  return n;
}

export function cleanName(v: unknown): string {
  let name = '';
  try { name = String(JSON.parse(String(v || '{}')).name || ''); } catch (_) { name = ''; }
  name = name.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 40);
  return name && name !== 'Owner' ? name : '';
}

type Opts = { payload?: unknown; [k: string]: unknown };

// สร้างตัวห่อ fetch ของ store: readName() คืนค่า OWNER_PROFILE (ข้อความ JSON) · now() ใช้ทดสอบ
export function ownerNameLine(readName: () => Promise<unknown>, now: () => number = Date.now) {
  let cache = { at: -Infinity, name: '' };
  const getName = async () => {
    if (now() - cache.at < 60_000) return cache.name;
    let name = cache.name;
    try { name = cleanName(await readName()); } catch (_) { /* ใช้ชื่อเดิม */ }
    cache = { at: now(), name };
    return name;
  };
  return async (url: string, opts: Opts): Promise<Opts> => {
    try {
      if (!LINE_SEND.test(String(url)) || typeof opts?.payload !== 'string' || !opts.payload.includes('Owner')) return opts;
      const name = await getName();
      if (!name) return opts;
      const body = JSON.parse(opts.payload);
      return relabel(body, name) ? { ...opts, payload: JSON.stringify(body) } : opts;
    } catch (_) { return opts; }
  };
}
