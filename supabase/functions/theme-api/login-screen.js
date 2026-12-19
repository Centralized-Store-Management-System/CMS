// Theme › Log in Screen — ตรวจ/ทำความสะอาดค่าภาพหน้าเข้าสู่ระบบ · ใช้ทั้งฟังก์ชัน theme-api (Deno) และชุดทดสอบ (Node) จึงเป็น .js ล้วน
// รายชื่อแบบต้องตรงกับ js/login-hero.js (DESIGNS) และ js/owner-login-screen.js (ชุดทดสอบตรวจให้)
export const KEYS = ["cup", "forest", "latte", "cart", "pastel", "beans", "matcha", "night", "sunrise", "bakery", "drip", "frappe"];   // 7 แบบหลังเพิ่ม 19 ธ.ค. 2569
export const MODES = ["fixed", "random", "daily", "time"];
export const SLOTS = ["morning", "afternoon", "evening", "night"];
/** @typedef {{ mode: string, design: string, pool: string[], time: Record<string, string> }} Config */
/** @type {Config} */
export const DEFAULT_CONFIG = { mode: "fixed", design: "cup", pool: [...KEYS], time: { morning: "cup", afternoon: "cup", evening: "cup", night: "cup" } };

const ok = (k) => typeof k === "string" && KEYS.includes(k);

/** strict = true: ค่าผิดโยน Error (ตอนบันทึก) · false: ค่าผิดใช้ค่าเริ่ม (ตอนอ่าน) */
/** @returns {Config} */
export function cleanConfig(input, strict = false) {
  const c = (input && typeof input === "object" && !Array.isArray(input)) ? input : {};
  const bad = (m) => { if (strict) throw new Error(m); };
  let mode = String(c.mode ?? "fixed");
  if (!MODES.includes(mode)) { bad("โหมดไม่ถูกต้อง"); mode = "fixed"; }
  let design = c.design;
  if (!ok(design)) { bad("ไม่รู้จักแบบหน้าเข้าสู่ระบบ"); design = "cup"; }
  let pool = Array.isArray(c.pool) ? c.pool.filter(ok) : [];
  if (Array.isArray(c.pool) && pool.length !== c.pool.length) bad("รายการสุ่มมีแบบที่ไม่รู้จัก");
  pool = pool.filter((k, i, a) => a.indexOf(k) === i);
  if ((mode === "random" || mode === "daily") && pool.length < 2) { bad("โหมดสุ่ม/วันละแบบ ต้องเลือกอย่างน้อย 2 แบบ"); }
  if (!pool.length) pool = [...KEYS];
  const t = (c.time && typeof c.time === "object") ? c.time : {};
  const time = {};
  for (const s of SLOTS) {
    const v = t[s];
    if (v !== undefined && !ok(v)) bad("แบบตามช่วงเวลาไม่ถูกต้อง");
    time[s] = ok(v) ? v : design;
  }
  return { mode, design, pool, time };
}
