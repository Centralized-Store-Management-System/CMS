// ค่าหน้าเข้าสู่ระบบ (Log in Screen) — ตรวจ/ทำความสะอาดค่า · ใช้ทั้งฟังก์ชันและชุดทดสอบ
// รายชื่อแบบต้องตรงกับ js/login-hero.js (DESIGNS) และ js/owner-login-screen.js (ชุดทดสอบตรวจให้)
export const KEYS = ["cup", "forest", "latte", "cart", "pastel"] as const;
export const MODES = ["fixed", "random", "daily", "time"] as const;
export const SLOTS = ["morning", "afternoon", "evening", "night"] as const;
export type Config = { mode: string; design: string; pool: string[]; time: Record<string, string> };
export const DEFAULT_CONFIG: Config = { mode: "fixed", design: "cup", pool: [...KEYS], time: { morning: "cup", afternoon: "cup", evening: "cup", night: "cup" } };

const ok = (k: unknown): k is string => typeof k === "string" && (KEYS as readonly string[]).includes(k);

/** strict = true: ค่าผิดโยน Error (ตอนบันทึก) · false: ค่าผิดใช้ค่าเริ่ม (ตอนอ่าน) */
export function cleanConfig(input: unknown, strict = false): Config {
  const c = (input && typeof input === "object" && !Array.isArray(input)) ? input as Record<string, unknown> : {};
  const bad = (m: string) => { if (strict) throw new Error(m); };
  let mode = String(c.mode ?? "fixed");
  if (!(MODES as readonly string[]).includes(mode)) { bad("โหมดไม่ถูกต้อง"); mode = "fixed"; }
  let design = c.design as string;
  if (!ok(design)) { bad("ไม่รู้จักแบบหน้าเข้าสู่ระบบ"); design = "cup"; }
  let pool: string[] = Array.isArray(c.pool) ? (c.pool as unknown[]).filter(ok) : [];
  if (Array.isArray(c.pool) && pool.length !== (c.pool as unknown[]).length) bad("รายการสุ่มมีแบบที่ไม่รู้จัก");
  pool = pool.filter((k, i, a) => a.indexOf(k) === i);
  if ((mode === "random" || mode === "daily") && pool.length < 2) { bad("โหมดสุ่ม/วันละแบบ ต้องเลือกอย่างน้อย 2 แบบ"); }
  if (!pool.length) pool = [...KEYS];
  const t = (c.time && typeof c.time === "object") ? c.time as Record<string, unknown> : {};
  const time: Record<string, string> = {};
  for (const s of SLOTS) {
    const v = t[s];
    if (v !== undefined && !ok(v)) bad("แบบตามช่วงเวลาไม่ถูกต้อง");
    time[s] = ok(v) ? v : design;
  }
  return { mode, design, pool, time };
}
