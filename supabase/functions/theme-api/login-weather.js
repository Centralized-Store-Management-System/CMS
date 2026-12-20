// Theme › Weather Effects — ลูกเล่นบนฝั่งภาพหน้าเข้าสู่ระบบ (20 ธ.ค. 2569 · เจ้าของร้าน)
// ลำดับ: เทศกาล → อากาศจริง (กรมอุตุฯ ผ่าน wx-api) → ฤดูกาล · ค่าเริ่ม = อากาศภาคใต้ · ปุ่มหมุดจางๆ = ดูอากาศตรงที่เครื่องอยู่ (ชั่วคราว)
// คำทักทาย: AI แต่งใหม่ทุกวันแยก 5 ช่วงเวลา (wx-api) · สำรอง = คำติดระบบ · Owner เพิ่มคำเองได้ (extra) · ไม่ระบุตัวพนักงาน
// ใช้ทั้ง theme-api (Deno) และชุดทดสอบ (Node) จึงเป็น .js ล้วน · หน้าเว็บ js/login-weather.js อ่านค่าเดียวกัน
export const MODES = ["auto", "fest", "fixed", "off"];          // อัตโนมัติ · เฉพาะเทศกาล/ฤดูกาล · เลือกเองแบบเดียว · ปิด
export const EFFECTS = ["rain", "storm", "cloud", "fog", "sun", "heat", "night", "cool", "snow", "newyear", "cny", "valentine", "songkran", "loy"];
export const FESTS = ["newyear", "cny", "valentine", "songkran", "loy", "snow"];
export const REGIONS = ["south", "south_w", "south_e", "bkk", "central", "north", "northeast", "east"];
export const LEVELS = ["s", "m", "l"];
export const GREET = ["daily", "random", "fixed", "off"];        // คำทักทาย: วันละแบบ · สุ่มทุกครั้ง · แบบเดียว · ปิด
export const SLOTS = ["morning", "noon", "afternoon", "evening", "night", "all"];
export const MAX_EXTRA = 60;
export const MAX_LEN = 60;
/** @typedef {{ slot: string, text: string }} Line */
/** @typedef {{ mode: string, fixed: string, region: string, level: string, here: boolean, flash: boolean, temp: boolean, greet: string, ai: boolean, fests: string[], extra: Line[] }} Config */
/** @type {Config} */
export const DEFAULT_CONFIG = { mode: "auto", fixed: "rain", region: "south", level: "m", here: true, flash: true, temp: false, greet: "daily", ai: true, fests: [...FESTS], extra: [] };

// ข้อความที่ Owner พิมพ์เอง: ตัดช่องว่าง · ห้ามแท็ก/ลิงก์ · ยาวไม่เกิน MAX_LEN
export function cleanText(v) {
  const t = String(v ?? "").replace(/[\u0000-\u001f<>]/g, "").replace(/\s+/g, " ").trim();
  if (!t || t.length > MAX_LEN || /https?:|www\./i.test(t)) return "";
  return t;
}

/** strict = true: ค่าผิดโยน Error (ตอนบันทึก) · false: ค่าผิดใช้ค่าเริ่ม/ตัดทิ้ง (ตอนอ่าน) */
/** @returns {Config} */
export function cleanConfig(input, strict = false) {
  const c = (input && typeof input === "object" && !Array.isArray(input)) ? input : {};
  const bad = (m) => { if (strict) throw new Error(m); };
  const pick = (v, list, d, name) => { if (v === undefined) return d; if (!list.includes(v)) { bad(name + " ไม่ถูกต้อง"); return d; } return v; };
  const bool = (v, d, name) => { if (v === undefined) return d; if (typeof v !== "boolean") { bad(name + " ต้องเป็นเปิด/ปิด"); return d; } return v; };
  const D = DEFAULT_CONFIG;
  let fests = D.fests;
  if (c.fests !== undefined) {
    if (!Array.isArray(c.fests)) bad("รายการเทศกาลไม่ถูกต้อง");
    else { fests = [...new Set(c.fests.filter((x) => FESTS.includes(x)))]; if (fests.length !== c.fests.length) bad("รายการเทศกาลไม่ถูกต้อง"); }
  }
  let extra = [];
  if (c.extra !== undefined) {
    if (!Array.isArray(c.extra)) bad("คำทักทายที่เพิ่มเองไม่ถูกต้อง");
    else {
      if (c.extra.length > MAX_EXTRA) bad("คำทักทายที่เพิ่มเองได้ไม่เกิน " + MAX_EXTRA + " คำ");
      for (const x of c.extra.slice(0, MAX_EXTRA)) {
        const slot = x && SLOTS.includes(x.slot) ? x.slot : "all", text = cleanText(x && x.text);
        if (!text) { bad("คำทักทายต้องยาว 1–" + MAX_LEN + " ตัวอักษร ไม่มีลิงก์"); continue; }
        if (!extra.some((e) => e.text === text && e.slot === slot)) extra.push({ slot, text });
      }
    }
  }
  return {
    mode: pick(c.mode, MODES, D.mode, "โหมด"),
    fixed: pick(c.fixed, EFFECTS, D.fixed, "ลูกเล่นที่เลือก"),
    region: pick(c.region, REGIONS, D.region, "พื้นที่"),
    level: pick(c.level, LEVELS, D.level, "ความแรง"),
    here: bool(c.here, D.here, "ปุ่มดูอากาศที่นี่"),
    flash: bool(c.flash, D.flash, "ฟ้าแลบ"),
    temp: bool(c.temp, D.temp, "ป้ายอุณหภูมิ"),
    greet: pick(c.greet, GREET, D.greet, "คำทักทาย"),
    ai: bool(c.ai, D.ai, "คำทักทายจาก AI"),
    fests, extra,
  };
}
