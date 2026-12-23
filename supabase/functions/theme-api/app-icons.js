// Theme › App Icon — ไอคอนแอปบนหน้าจอโฮม (23 ธ.ค. 2569 · เจ้าของร้าน)
// ตั้งแยก 5 แอป: owner · staff (Staff Portal / หลังร้าน) · clock (ลงเวลา) · fin (Finance Controller) · hr (HR Controller)
// แบบ = default (ไอคอนเดิม) หรือ 12 แบบใน icons/set/<แบบ>/ (สร้างด้วย tools/app-icons.py)
// **รหัสแบบต้องตรงกัน 3 ที่**: STYLES ที่นี่ · STYLES ใน js/app-icon.js · STYLES ใน tools/app-icons.py (ชุดทดสอบตรวจ)
// ใช้ทั้ง theme-api (Deno) และชุดทดสอบ (Node) จึงเป็น .js ล้วน
export const STYLES = ["default", "royal", "cream", "midnight", "latte", "matcha", "sunrise", "ocean", "mono", "noir", "glass", "berry", "line"];
export const APPS = ["owner", "staff", "clock", "fin", "hr"];
export const DEFAULT_CONFIG = { apps: Object.fromEntries(APPS.map((a) => [a, "default"])) };

/** strict = true: ค่าผิดโยน Error (ตอนบันทึก) · false: ค่าผิดใช้ค่าเริ่ม (ตอนอ่าน) */
export function cleanConfig(input, strict = false) {
  const c = (input && typeof input === "object" && !Array.isArray(input)) ? input : {};
  const src = (c.apps && typeof c.apps === "object" && !Array.isArray(c.apps)) ? c.apps : {};
  if (strict && c.apps !== undefined && src !== c.apps) throw new Error("รูปแบบค่าไม่ถูกต้อง");
  const apps = {};
  for (const a of APPS) {
    const v = src[a];
    if (v === undefined || v === null || v === "") { apps[a] = "default"; continue; }
    if (!STYLES.includes(v)) { if (strict) throw new Error("ไม่รู้จักแบบไอคอน: " + String(v).slice(0, 20)); apps[a] = "default"; continue; }
    apps[a] = v;
  }
  if (strict) for (const k of Object.keys(src)) if (!APPS.includes(k)) throw new Error("ไม่รู้จักแอป: " + String(k).slice(0, 20));
  return { apps };
}
