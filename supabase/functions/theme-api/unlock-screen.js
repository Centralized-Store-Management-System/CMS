// Theme › Unlock Screen — หน้าปลดล็อกแอปด้วยรหัส 6 หลัก บนมือถือ / iPad (20 ธ.ค. 2569 · เจ้าของร้าน)
// ตั้งแยก 4 แอป: owner · staff · fin (Finance Controller) · hr (HR Controller)
// วอลเปเปอร์ติดระบบ 20 แบบ (รหัสต้องตรงกับ WALLS ใน js/unlock-theme.js · ชุดทดสอบตรวจ) + รูปของร้านเอง ≤ 20 ชุด × 4 อุปกรณ์ (theme-assets/unlock/ เท่านั้น)
// ใช้ทั้ง theme-api (Deno) และชุดทดสอบ (Node) จึงเป็น .js ล้วน
export const WALL_IDS = ["forest", "latte", "beans", "matcha", "sunrise", "pastel", "rain", "andaman", "mist", "blossom", "gold", "marble", "city", "aurora", "emerald", "graph", "copper", "people", "coral", "clean"];
export const APPS = ["owner", "staff", "fin", "hr"];
export const PADS = ["glass", "ring", "min", "tile", "sheet", "pill"];
export const MODES = ["fixed", "random", "daily", "time"];   // แบบเดียว · สุ่มทุกครั้งที่เปิด · วันละแบบ · ตามช่วงเวลา
export const DEVICES = ["iphone", "android", "ipad_p", "ipad_l"];
export const MAX_UPLOADS = 20;
export const UP_ID_RE = /^u[0-9a-z]{4,16}$/;
export const ASSET_BASE = "https://ytxbnqosenolojifeikf.supabase.co/storage/v1/object/public/theme-assets/unlock/";
export const FILE_RE = /^u[0-9a-z]{4,16}-(iphone|android|ipad_p|ipad_l)-[0-9a-f]{12}\.(jpg|png|webp)$/;
export const APP_DEFAULT = { mode: "fixed", picks: ["forest"], pad: "glass", avatar: true, greet: true, blur: false, haptic: true };   // = หน้าตาเดิม
export const DEFAULT_CONFIG = { apps: Object.fromEntries(APPS.map((a) => [a, { ...APP_DEFAULT, picks: [...APP_DEFAULT.picks] }])), uploads: [] };

const fileOf = (url) => (typeof url === "string" && url.startsWith(ASSET_BASE) && FILE_RE.test(url.slice(ASSET_BASE.length))) ? url.slice(ASSET_BASE.length) : "";

/** strict = true: ค่าผิดโยน Error (ตอนบันทึก) · false: ค่าผิดใช้ค่าเริ่ม/ตัดทิ้ง (ตอนอ่าน) */
export function cleanConfig(input, strict = false) {
  const c = (input && typeof input === "object" && !Array.isArray(input)) ? input : {};
  const bad = (m) => { if (strict) throw new Error(m); };
  // รูปของร้าน
  const uploads = [];
  if (c.uploads !== undefined && !Array.isArray(c.uploads)) bad("รายการรูปของร้านไม่ถูกต้อง");
  const ups = Array.isArray(c.uploads) ? c.uploads : [];
  if (ups.length > MAX_UPLOADS) bad("รูปของร้านได้ไม่เกิน " + MAX_UPLOADS + " ชุด");
  for (const u of ups.slice(0, MAX_UPLOADS)) {
    if (!u || !UP_ID_RE.test(u.id) || uploads.some((x) => x.id === u.id)) { bad("รหัสชุดรูปไม่ถูกต้อง"); continue; }
    const files = {};
    for (const d of DEVICES) {
      const f = u.files && u.files[d];
      if (f === undefined || f === null || f === "") continue;
      const name = fileOf(f);
      if (!name || !name.startsWith(u.id + "-" + d + "-")) { bad("ภาพต้องอัปโหลดผ่านหน้าตั้งค่าเท่านั้น"); continue; }
      files[d] = f;
    }
    if (!Object.keys(files).length) { bad("ชุดรูปต้องมีภาพอย่างน้อย 1 อุปกรณ์"); continue; }
    uploads.push({ id: u.id, name: String(u.name || "รูปของร้าน").replace(/[<>]/g, "").trim().slice(0, 40) || "รูปของร้าน", files });
  }
  const ids = new Set([...WALL_IDS, ...uploads.map((u) => "u:" + u.id)]);
  // แต่ละแอป
  const apps = {};
  for (const k of APPS) {
    const a = (c.apps && typeof c.apps === "object" && c.apps[k]) || {};
    const pick = (v, list, d, name) => { if (v === undefined) return d; if (!list.includes(v)) { bad(name + " ไม่ถูกต้อง"); return d; } return v; };
    const bool = (v, d, name) => { if (v === undefined) return d; if (typeof v !== "boolean") { bad(name + " ต้องเป็นเปิด/ปิด"); return d; } return v; };
    const mode = pick(a.mode, MODES, APP_DEFAULT.mode, "โหมดวอลเปเปอร์");
    let picks = Array.isArray(a.picks) ? a.picks.filter((p) => typeof p === "string") : [];
    if (picks.some((p) => !ids.has(p))) bad("วอลเปเปอร์ที่เลือกไม่มีในรายการ");
    picks = [...new Set(picks.filter((p) => ids.has(p)))];
    if (!picks.length) { if (a.picks !== undefined) bad("เลือกวอลเปเปอร์อย่างน้อย 1 แบบ"); picks = [...APP_DEFAULT.picks]; }
    apps[k] = {
      mode, picks: mode === "fixed" ? picks.slice(0, 1) : picks.slice(0, 20),
      pad: pick(a.pad, PADS, APP_DEFAULT.pad, "รูปแบบปุ่มรหัส"),
      avatar: bool(a.avatar, true, "รูปโปรไฟล์"), greet: bool(a.greet, true, "คำทักทาย"),
      blur: bool(a.blur, false, "เบลอพื้นหลัง"), haptic: bool(a.haptic, true, "สั่นเมื่อกด"),
    };
  }
  return { apps, uploads };
}
/** ชื่อไฟล์ที่ค่ายังใช้ (ใช้ตอนเก็บกวาดไฟล์ที่ไม่ใช้แล้ว) */
export function usedFiles(config) {
  const out = new Set();
  for (const u of (config && config.uploads) || []) for (const d of DEVICES) { const n = fileOf(u.files && u.files[d]); if (n) out.add(n); }
  return out;
}
