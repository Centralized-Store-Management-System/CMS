// Theme › Mascot — ตัวการ์ตูนบนการ์ดหน้าเข้าสู่ระบบ (19 ธ.ค. 2569 · เจ้าของร้าน)
// 20 ธ.ค. 2569: Owner อัปโหลดเองได้ 20 แบบ + แบบติดระบบ (builtin) · เลือกแบบเดียว / สุ่มทุกครั้ง / วันละแบบ (เหมือน Theme หน้าเข้าสู่ระบบ)
// ใช้ทั้งฟังก์ชัน theme-api (Deno) และชุดทดสอบ (Node) จึงเป็น .js ล้วน · หน้าเว็บ js/login-mascot.js อ่านค่าเดียวกัน
export const SIZES = ["s", "m", "l"];
export const MODES = ["fixed", "random", "daily"];
export const MAX_ITEMS = 20;
export const BUILTIN = "builtin";
// ภาพต้องอยู่ในที่เก็บของระบบเท่านั้น (อัปโหลดผ่าน theme-api action upload) — ห้ามลิงก์ภาพจากเว็บอื่น
export const ASSET_BASE = "https://ytxbnqosenolojifeikf.supabase.co/storage/v1/object/public/theme-assets/mascot/";
const FILE_RE = /^m[0-9a-z]{4,16}-(idle|cheer)-[0-9a-f]{12}\.(gif|webp|png)$/;
const ID_RE = /^m[0-9a-z]{4,16}$/;
/** @typedef {{ x: number, y: number, w: number, h: number, r: number }} Crop */
/** @typedef {{ url: string, crop: Crop }} Pose */
/** @typedef {{ id: string, name: string, idle: Pose, cheer: Pose | null }} Item */
/** @typedef {{ on: boolean, size: string, react: boolean, mode: string, pick: string, pool: string[], items: Item[] }} Config */
/** @type {Config} */
export const DEFAULT_CONFIG = { on: true, size: "m", react: true, mode: "fixed", pick: BUILTIN, pool: [], items: [] };

/** strict = true: ค่าผิดโยน Error (ตอนบันทึก) · false: ค่าผิดใช้ค่าเริ่ม/ตัดทิ้ง (ตอนอ่าน) */
/** @returns {Config} */
export function cleanConfig(input, strict = false) {
  const c = (input && typeof input === "object" && !Array.isArray(input)) ? input : {};
  const bad = (m) => { if (strict) throw new Error(m); };
  const bool = (v, d, name) => { if (v === undefined) return d; if (typeof v !== "boolean") { bad(name + " ต้องเป็นเปิด/ปิด"); return d; } return v; };
  let size = c.size === undefined ? DEFAULT_CONFIG.size : String(c.size);
  if (!SIZES.includes(size)) { bad("ขนาดไม่ถูกต้อง"); size = DEFAULT_CONFIG.size; }
  let mode = c.mode === undefined ? DEFAULT_CONFIG.mode : String(c.mode);
  if (!MODES.includes(mode)) { bad("รูปแบบการแสดงไม่ถูกต้อง"); mode = DEFAULT_CONFIG.mode; }
  const items = [];
  const raw = Array.isArray(c.items) ? c.items : (c.items === undefined ? [] : (bad("รายการ Mascot ไม่ถูกต้อง"), []));
  if (raw.length > MAX_ITEMS) bad("Mascot ได้ไม่เกิน " + MAX_ITEMS + " แบบ");
  for (const it of raw.slice(0, MAX_ITEMS)) {
    const v = cleanItem(it);
    if (typeof v === "string") { bad(v); continue; }
    if (items.some((x) => x.id === v.id)) { bad("Mascot ซ้ำกัน"); continue; }
    items.push(v);
  }
  const ids = [BUILTIN, ...items.map((x) => x.id)];
  let pick = c.pick === undefined ? BUILTIN : String(c.pick);
  if (!ids.includes(pick)) { bad("ไม่พบ Mascot ที่เลือก"); pick = BUILTIN; }
  const pool = [];
  for (const p of Array.isArray(c.pool) ? c.pool : []) { const s = String(p); if (!ids.includes(s)) { bad("ไม่พบ Mascot ในรายการสุ่ม"); continue; } if (!pool.includes(s)) pool.push(s); }
  if (mode !== "fixed" && pool.length === 1) mode = "fixed", pick = pool[0];   // สุ่มจากแบบเดียว = แบบเดียว
  return { on: bool(c.on, DEFAULT_CONFIG.on, "การแสดง"), size, react: bool(c.react, DEFAULT_CONFIG.react, "การทักทาย"), mode, pick, pool, items };
}
function cleanCrop(c) {
  const n = (v, lo, hi) => typeof v === "number" && isFinite(v) && v >= lo && v <= hi;
  if (!c || typeof c !== "object") return { x: 0, y: 0, w: 1, h: 1, r: 1 };
  if (!(n(c.x, 0, 1) && n(c.y, 0, 1) && n(c.w, 0.02, 1) && n(c.h, 0.02, 1) && c.x + c.w <= 1.0001 && c.y + c.h <= 1.0001 && n(c.r, 0.2, 5))) return "ขอบเขตภาพไม่ถูกต้อง";
  const r4 = (v) => Math.round(v * 10000) / 10000;
  return { x: r4(c.x), y: r4(c.y), w: r4(c.w), h: r4(c.h), r: r4(c.r) };
}
function cleanPose(p, pose, id) {
  if (!p || typeof p !== "object" || typeof p.url !== "string" || !p.url.startsWith(ASSET_BASE)) return "ภาพ Mascot ต้องอัปโหลดผ่านหน้านี้";
  const file = p.url.slice(ASSET_BASE.length);
  if (!FILE_RE.test(file) || !file.startsWith(id + "-" + pose + "-")) return "ไฟล์ภาพ Mascot ไม่ถูกต้อง";
  const crop = cleanCrop(p.crop);
  if (typeof crop === "string") return crop;
  return { url: p.url, crop };
}
function cleanItem(it) {
  if (!it || typeof it !== "object") return "รายการ Mascot ไม่ถูกต้อง";
  const id = String(it.id || "");
  if (!ID_RE.test(id)) return "รหัส Mascot ไม่ถูกต้อง";
  const name = String(it.name || "").replace(/[<>\u0000-\u001f]/g, "").trim().slice(0, 40) || "Mascot";
  const idle = cleanPose(it.idle, "idle", id);
  if (typeof idle === "string") return idle;
  let cheer = null;
  if (it.cheer) { cheer = cleanPose(it.cheer, "cheer", id); if (typeof cheer === "string") return cheer; }
  return { id, name, idle, cheer };
}
/** ไฟล์ที่ค่าปัจจุบันใช้อยู่ (ไว้ลบไฟล์ที่ไม่ใช้แล้ว) */
export function usedFiles(config) {
  const out = new Set();
  for (const it of (config && config.items) || []) for (const p of [it.idle, it.cheer]) if (p && p.url) out.add(p.url.slice(ASSET_BASE.length));
  return out;
}
export { FILE_RE, ID_RE };
