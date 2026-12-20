// wx-api — ส่วนคำนวณล้วน (ใช้ทั้งฟังก์ชัน Deno และชุดทดสอบ Node) · 20 ธ.ค. 2569 · เจ้าของร้าน
// อากาศ: กรมอุตุนิยมวิทยา (data.tmd.go.th · ข้อมูลเปิด ไม่มีค่าใช้จ่าย · ต้องมีรหัส TMD_TOKEN) ดึงที่เซิร์ฟเวอร์ ไม่ใช่เครื่องผู้ใช้
// คำทักทาย: AI (Cloudflare) แต่งใหม่ทุกวันแยก 5 ช่วงเวลา · ส่ง AI เฉพาะ ช่วงเวลา/อากาศ/วันในสัปดาห์/เทศกาล — ไม่มีชื่อพนักงาน/ข้อมูลร้าน

// จุดตัวแทนของแต่ละพื้นที่ (lat, lon) — ภาคใต้ใช้ 3 จุด (อันดามัน · อ่าวไทย · ใต้ล่าง) แล้วเลือกอากาศที่เจอมากสุด
export const REGIONS = {
  south: { name: "ภาคใต้", pts: [[7.88, 98.39], [9.14, 99.33], [7.01, 100.47]] },
  south_w: { name: "ภาคใต้ฝั่งอันดามัน", pts: [[7.88, 98.39], [8.06, 98.91]] },
  south_e: { name: "ภาคใต้ฝั่งอ่าวไทย", pts: [[9.14, 99.33], [8.43, 99.96]] },
  bkk: { name: "กรุงเทพฯ", pts: [[13.75, 100.50]] },
  central: { name: "ภาคกลาง", pts: [[14.35, 100.57]] },
  north: { name: "ภาคเหนือ", pts: [[18.79, 98.98]] },
  northeast: { name: "ภาคอีสาน", pts: [[16.43, 102.83]] },
  east: { name: "ภาคตะวันออก", pts: [[12.93, 100.88]] },
};
export const SLOTS = ["morning", "noon", "afternoon", "evening", "night"];
export const SLOT_NAME = { morning: "ช่วงเช้า (เปิดร้าน)", noon: "ช่วงกลางวัน (ลูกค้าเยอะ)", afternoon: "ช่วงบ่าย", evening: "ช่วงเย็น–ค่ำ", night: "ช่วงดึก (กะดึก)" };
export const KINDS = ["rain", "storm", "cloud", "fog", "sun", "heat", "night", "cool"];
const KIND_TH = { rain: "ฝนตก", storm: "ฝนฟ้าคะนอง", cloud: "เมฆมาก", fog: "มีหมอก", sun: "แดดดี ฟ้าใส", heat: "ร้อนจัด", night: "กลางคืนฟ้าใส", cool: "อากาศเย็น" };
export const FEST_TH = { newyear: "ช่วงปีใหม่", cny: "ตรุษจีน", valentine: "วันวาเลนไทน์", songkran: "สงกรานต์", loy: "ลอยกระทง", snow: "ช่วงคริสต์มาส" };

/** ช่วงเวลาของวัน (เวลาไทย) */
export function slotOf(h) { return h >= 5 && h < 11 ? "morning" : h >= 11 && h < 14 ? "noon" : h >= 14 && h < 18 ? "afternoon" : h >= 18 && h < 22 ? "evening" : "night"; }
/** วันที่/ชั่วโมงเวลาไทยของเวลา UTC */
export function bkk(d = new Date()) { const t = new Date(d.getTime() + 7 * 3600e3); return { day: t.toISOString().slice(0, 10), hour: t.getUTCHours(), dow: t.getUTCDay(), y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() }; }

// วันเทศกาลที่ไม่ตายตัว (ตรุษจีน · ลอยกระทง = วันเพ็ญเดือน 12) · ปีที่ไม่มีในตาราง = ข้ามเทศกาลนั้น
export const CNY = { 2027: "02-06", 2028: "01-26", 2029: "02-13", 2030: "02-03", 2031: "01-23" };
export const LOY = { 2026: "11-24", 2027: "11-13", 2028: "11-02", 2029: "11-21", 2030: "11-10", 2031: "10-30" };
const near = (y, m, d, tbl, before, after) => { const v = tbl[y]; if (!v) return false; const [mm, dd] = v.split("-").map(Number); const diff = (Date.UTC(y, m - 1, d) - Date.UTC(y, mm - 1, dd)) / 864e5; return diff >= -before && diff <= after; };
/** เทศกาลของวัน (ปี ค.ศ. เดือน วัน) · ลำดับนี้ตรงกับ js/login-weather.js festOf() */
export function festOf(y, m, d) {
  if ((m === 12 && d >= 28) || (m === 1 && d <= 2)) return "newyear";
  if (near(y, m, d, CNY, 3, 3)) return "cny";
  if (m === 2 && (d === 13 || d === 14)) return "valentine";
  if (m === 4 && d >= 12 && d <= 16) return "songkran";
  if (near(y, m, d, LOY, 1, 1)) return "loy";
  if (m === 12 && d >= 20 && d <= 26) return "snow";
  return "";
}

// รหัสสภาพอากาศของกรมอุตุฯ (cond 1–12) → ลูกเล่น
export const COND_TH = { 1: "ท้องฟ้าแจ่มใส", 2: "มีเมฆบางส่วน", 3: "เมฆเป็นส่วนมาก", 4: "มีเมฆมาก", 5: "ฝนตกเล็กน้อย", 6: "ฝนปานกลาง", 7: "ฝนตกหนัก", 8: "ฝนฟ้าคะนอง", 9: "อากาศหนาวจัด", 10: "อากาศหนาว", 11: "อากาศเย็น", 12: "อากาศร้อนจัด" };
export function kindOf(cond, tc, hour) {
  const c = Number(cond), dark = hour >= 19 || hour < 6;
  if (c === 8 || c === 7) return "storm";
  if (c === 5 || c === 6) return "rain";
  if (c === 12 || (Number(tc) >= 37 && !dark)) return "heat";
  if (c === 9 || c === 10 || c === 11) return "cool";
  if (c === 3 || c === 4) return "cloud";
  if (c === 1 || c === 2) return dark ? "night" : "sun";
  return "";
}
const SEVERE = ["storm", "rain", "heat", "fog", "cloud", "cool", "sun", "night"];
/** หลายจุดในพื้นที่ → อากาศที่เจอมากสุด (เท่ากัน = แรงกว่าชนะ) */
export function mergeKinds(list) {
  const n = {}; for (const k of list) if (k) n[k] = (n[k] || 0) + 1;
  const ks = Object.keys(n); if (!ks.length) return "";
  return ks.sort((a, b) => n[b] - n[a] || SEVERE.indexOf(a) - SEVERE.indexOf(b))[0];
}
export function tmdUrl(lat, lon, day, hour) {
  return "https://data.tmd.go.th/nwpapi/v1/forecast/location/hourly/at?lat=" + lat + "&lon=" + lon + "&fields=tc,cond&date=" + day + "&hour=" + hour + "&duration=1";
}
/** คำตอบของกรมอุตุฯ → { tc, cond } | null */
export function parseTmd(j) {
  try { const d = j.WeatherForecasts[0].forecasts[0].data; const tc = Number(d.tc), cond = Number(d.cond); return Number.isFinite(cond) && cond >= 1 && cond <= 12 ? { tc: Number.isFinite(tc) ? Math.round(tc) : null, cond } : null; } catch (_) { return null; }
}
/** พิกัดจากเครื่องผู้ใช้: ปัดเป็นทศนิยม 1 ตำแหน่ง (ราว 10 กม.) · นอกประเทศไทย = null */
export function roundCoord(lat, lon) {
  const a = Number(lat), b = Number(lon);
  if (!Number.isFinite(a) || !Number.isFinite(b) || a < 5 || a > 21 || b < 97 || b > 106) return null;
  return [Math.round(a * 10) / 10, Math.round(b * 10) / 10];
}

// ===== คำทักทายจาก AI =====
export const AI_RULES = [
  "คุณแต่งคำทักทายสั้นๆ ภาษาไทยสำหรับหน้าเข้าสู่ระบบของพนักงานร้านกาแฟ (ทั้งร้านเห็นเหมือนกัน)",
  "กติกา: แต่ละประโยคยาว 8–32 ตัวอักษร · สุภาพ อบอุ่น ให้กำลังใจ เป็นกันเอง ลงท้ายได้ด้วย นะ",
  "ห้ามเรียกชื่อคน ห้ามระบุตำแหน่งงานรายคน ห้ามใส่ชื่อแบรนด์หรือชื่อร้าน ห้ามตัวเลขยอดขาย ห้ามอีโมจิ ห้ามคำหยาบหรือการเมือง/ศาสนา",
  "ให้เข้ากับช่วงเวลา อากาศ และเทศกาลที่ให้มา (เช่น ฝนตก = เดินทางปลอดภัย ระวังพื้นลื่น · ร้อน = ดื่มน้ำ · กะดึก = ดูแลตัวเอง)",
  "ตอบเป็น JSON array ของข้อความเท่านั้น จำนวน 6 ข้อความ ไม่มีคำอธิบายอื่น",
].join("\n");
export function aiPrompt({ slot, kind, fest, dow, region }) {
  const days = ["อาทิตย์", "จันทร์", "อังคาร", "พุธ", "พฤหัสบดี", "ศุกร์", "เสาร์"];
  return [
    "ช่วงเวลา: " + (SLOT_NAME[slot] || slot),
    "วัน: วัน" + (days[dow] ?? ""),
    "อากาศ: " + (KIND_TH[kind] || "ไม่ทราบ") + (region ? " (" + region + ")" : ""),
    fest ? "เทศกาล: " + (FEST_TH[fest] || fest) : "เทศกาล: ไม่มี",
  ].join("\n");
}
const BANNED = /อเมซอน|amazon|caf[eé]|คาเฟ่|https?:|www\.|[<>{}]/i;
const norm = (t) => String(t || "").replace(/\s+/g, " ").trim();
/** ข้อความจาก AI → คำทักทายที่ผ่านการตรวจ (ไม่เกิน 6 · ไม่ซ้ำ · ไม่อยู่ในรายการที่ Owner ลบ) */
export function parseLines(text, ban = []) {
  if (!text) return [];
  let arr = null;
  const m = String(text).match(/\[[\s\S]*\]/);
  try { arr = JSON.parse(m ? m[0] : text); } catch (_) { arr = String(text).split(/\n+/).map((x) => x.replace(/^[\s\-*\d.)"“]+|["”,]+$/g, "")); }
  if (!Array.isArray(arr)) return [];
  const banSet = new Set(ban.map(norm)), out = [];
  for (const x of arr) {
    const t = norm(typeof x === "string" ? x : x && x.text);
    if (t.length < 6 || t.length > 40 || !/[\u0E00-\u0E7F]/.test(t) || BANNED.test(t) || /\p{Extended_Pictographic}/u.test(t)) continue;
    if (banSet.has(t) || out.includes(t)) continue;
    out.push(t); if (out.length >= 6) break;
  }
  return out;
}
