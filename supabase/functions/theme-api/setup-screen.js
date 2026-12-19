// Theme › Set PIN Screen — ภาพหน้าตั้ง PIN ครั้งแรก (พนักงาน / Controller ใหม่ · 19 ธ.ค. 2569 · เจ้าของร้าน)
// ใช้ทั้งฟังก์ชัน theme-api (Deno) และชุดทดสอบ (Node) จึงเป็น .js ล้วน · รายชื่อแบบต้องตรงกับ js/setup-art.js (ชุดทดสอบตรวจ)
export const KEYS = ["cup", "beans", "leaf", "latte"];
export const MODES = ["fixed", "random", "daily"];
export const DEFAULT_CONFIG = { mode: "fixed", design: "cup", pool: [...KEYS] };
const ok = (k) => typeof k === "string" && KEYS.includes(k);
/** strict = true: ค่าผิดโยน Error (ตอนบันทึก) · false: ค่าผิดใช้ค่าเริ่ม (ตอนอ่าน) */
export function cleanConfig(input, strict = false) {
  const c = (input && typeof input === "object" && !Array.isArray(input)) ? input : {};
  const bad = (m) => { if (strict) throw new Error(m); };
  let mode = String(c.mode ?? "fixed");
  if (!MODES.includes(mode)) { bad("โหมดไม่ถูกต้อง"); mode = "fixed"; }
  let design = c.design;
  if (!ok(design)) { bad("ไม่รู้จักแบบภาพ"); design = "cup"; }
  let pool = Array.isArray(c.pool) ? c.pool.filter(ok) : [];
  if (Array.isArray(c.pool) && pool.length !== c.pool.length) bad("รายการสุ่มมีแบบที่ไม่รู้จัก");
  pool = pool.filter((k, i, a) => a.indexOf(k) === i);
  if (mode !== "fixed" && pool.length < 2) bad("โหมดสุ่ม/วันละแบบ ต้องเลือกอย่างน้อย 2 แบบ");
  if (!pool.length) pool = [...KEYS];
  return { mode, design, pool };
}
