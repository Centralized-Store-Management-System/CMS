// Theme › Mascot — ตัวการ์ตูนบนการ์ดหน้าเข้าสู่ระบบ (19 ธ.ค. 2569 · เจ้าของร้าน)
// ใช้ทั้งฟังก์ชัน theme-api (Deno) และชุดทดสอบ (Node) จึงเป็น .js ล้วน · หน้าเว็บ js/login-mascot.js อ่านค่าเดียวกัน
export const SIZES = ["s", "m", "l"];
/** @typedef {{ on: boolean, size: string, react: boolean }} Config */
/** @type {Config} */
export const DEFAULT_CONFIG = { on: true, size: "m", react: true };

/** strict = true: ค่าผิดโยน Error (ตอนบันทึก) · false: ค่าผิดใช้ค่าเริ่ม (ตอนอ่าน) */
/** @returns {Config} */
export function cleanConfig(input, strict = false) {
  const c = (input && typeof input === "object" && !Array.isArray(input)) ? input : {};
  const bad = (m) => { if (strict) throw new Error(m); };
  const bool = (v, d, name) => { if (v === undefined) return d; if (typeof v !== "boolean") { bad(name + " ต้องเป็นเปิด/ปิด"); return d; } return v; };
  let size = c.size === undefined ? DEFAULT_CONFIG.size : String(c.size);
  if (!SIZES.includes(size)) { bad("ขนาดไม่ถูกต้อง"); size = DEFAULT_CONFIG.size; }
  return { on: bool(c.on, DEFAULT_CONFIG.on, "การแสดง"), size, react: bool(c.react, DEFAULT_CONFIG.react, "การทักทาย") };
}
