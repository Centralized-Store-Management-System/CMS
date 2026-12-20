// Weather Effects (20 ธ.ค. 2569 · เจ้าของร้าน): ตรวจค่า key login_weather + ส่วนคำนวณของ wx-api
//  - ค่าผิดตอนบันทึก = ปฏิเสธ · ตอนอ่าน = ค่าเริ่ม · คำทักทายที่เพิ่มเองห้ามลิงก์/แท็ก ยาวไม่เกิน 60
//  - เทศกาลตามวันที่ · ช่วงเวลา 5 ช่วง · รหัสอากาศกรมอุตุฯ → ลูกเล่น · หลายจุดเลือกที่เจอมากสุด
//  - คำจาก AI: ตัดคำที่ยาว/สั้นเกิน · ไม่มีภาษาไทย · ชื่อแบรนด์ · ลิงก์ · อีโมจิ · คำที่ Owner ลบ · พิกัดปัด ~10 กม. นอกไทย = ไม่รับ
import { cleanConfig, DEFAULT_CONFIG } from "../../supabase/functions/theme-api/login-weather.js";
import { THEMES } from "../../supabase/functions/theme-api/registry.js";
import * as L from "../../supabase/functions/wx-api/logic.js";
import { readFileSync } from "node:fs";

const R = [];
const ok = (n, c, x = "") => { R.push(!!c); console.log((c ? "✓ " : "✗ ") + n, c ? "" : x); };
const throws = (f) => { try { f(); return false; } catch (_) { return true; } };

ok("ทะเบียน Theme มี login_weather แบบ public", THEMES.login_weather && THEMES.login_weather.public === true && THEMES.login_weather.clean === cleanConfig);
ok("ค่าเริ่ม: อัตโนมัติ · ภาคใต้ · ปุ่มหมุด · คำทักทายวันละแบบจาก AI · ไม่มีป้ายอุณหภูมิ", DEFAULT_CONFIG.mode === "auto" && DEFAULT_CONFIG.region === "south" && DEFAULT_CONFIG.here === true && DEFAULT_CONFIG.greet === "daily" && DEFAULT_CONFIG.ai === true && DEFAULT_CONFIG.temp === false);
ok("ค่าว่าง = ค่าเริ่ม", JSON.stringify(cleanConfig({})) === JSON.stringify(DEFAULT_CONFIG));
ok("บันทึกโหมดแปลก = ปฏิเสธ", throws(() => cleanConfig({ mode: "party" }, true)));
ok("บันทึกพื้นที่แปลก = ปฏิเสธ", throws(() => cleanConfig({ region: "mars" }, true)));
ok("บันทึกเทศกาลแปลก = ปฏิเสธ", throws(() => cleanConfig({ fests: ["newyear", "xmas2"] }, true)));
ok("ตอนอ่าน: ค่าแปลกใช้ค่าเริ่ม", cleanConfig({ mode: "party", region: 1, level: "xl" }).mode === "auto" && cleanConfig({ region: 1 }).region === "south" && cleanConfig({ level: "xl" }).level === "m");
ok("คำทักทายเพิ่มเอง: ลิงก์ = ปฏิเสธ", throws(() => cleanConfig({ extra: [{ slot: "all", text: "ดูที่ https://x.y" }] }, true)));
ok("คำทักทายเพิ่มเอง: ยาวเกิน 60 = ปฏิเสธ", throws(() => cleanConfig({ extra: [{ slot: "all", text: "ก".repeat(61) }] }, true)));
const ex = cleanConfig({ extra: [{ slot: "noon", text: "  พักทาน<b>ข้าว</b>นะ " }, { slot: "x", text: "สู้ๆ" }, { slot: "x", text: "สู้ๆ" }] });
ok("คำทักทายเพิ่มเอง: ตัดแท็ก · ช่วงแปลก = ทุกช่วง · ไม่ซ้ำ", ex.extra.length === 2 && ex.extra[0].text === "พักทานbข้าว/bนะ" && ex.extra[1].slot === "all", JSON.stringify(ex.extra));
ok("คำทักทายเพิ่มเองไม่เกิน 60 คำ", throws(() => cleanConfig({ extra: Array.from({ length: 61 }, (_, i) => ({ slot: "all", text: "คำที่ " + i })) }, true)));

// เทศกาล
ok("20 ธ.ค. = คริสต์มาส (หิมะ)", L.festOf(2026, 12, 20) === "snow");
ok("28 ธ.ค.–2 ม.ค. = ปีใหม่", L.festOf(2026, 12, 28) === "newyear" && L.festOf(2027, 1, 2) === "newyear" && L.festOf(2027, 1, 3) === "");
ok("ตรุษจีน 2570 (6 ก.พ. 2027) ±3 วัน", L.festOf(2027, 2, 3) === "cny" && L.festOf(2027, 2, 9) === "cny" && L.festOf(2027, 2, 10) === "");
ok("วาเลนไทน์ 13–14 ก.พ. · สงกรานต์ 12–16 เม.ย.", L.festOf(2027, 2, 14) === "valentine" && L.festOf(2027, 4, 12) === "songkran" && L.festOf(2027, 4, 17) === "");
ok("ลอยกระทง 2569 (24 พ.ย. 2026) ±1 วัน", L.festOf(2026, 11, 23) === "loy" && L.festOf(2026, 11, 25) === "loy" && L.festOf(2026, 11, 26) === "");
ok("วันธรรมดา = ไม่มีเทศกาล", L.festOf(2027, 6, 15) === "");
// ช่วงเวลา
ok("ช่วงเวลา 5 ช่วง", [5, 10, 11, 13, 14, 17, 18, 21, 22, 4].map(L.slotOf).join() === "morning,morning,noon,noon,afternoon,afternoon,evening,evening,night,night");
ok("เวลาไทย = UTC+7", L.bkk(new Date("2026-12-20T17:30:00Z")).day === "2026-12-21" && L.bkk(new Date("2026-12-20T17:30:00Z")).hour === 0);
// อากาศ
ok("รหัสกรมอุตุฯ → ลูกเล่น", L.kindOf(8, 27, 14) === "storm" && L.kindOf(6, 27, 14) === "rain" && L.kindOf(4, 30, 14) === "cloud" && L.kindOf(1, 32, 12) === "sun" && L.kindOf(1, 26, 22) === "night" && L.kindOf(12, 39, 14) === "heat" && L.kindOf(11, 18, 8) === "cool");
ok("ร้อน ≥ 37° กลางวัน = ร้อนจัด", L.kindOf(2, 38, 13) === "heat" && L.kindOf(2, 38, 23) === "night");
ok("หลายจุด: เจอมากสุดชนะ · เท่ากันแรงกว่าชนะ", L.mergeKinds(["sun", "rain", "sun"]) === "sun" && L.mergeKinds(["sun", "rain"]) === "rain" && L.mergeKinds(["", ""]) === "");
ok("อ่านคำตอบกรมอุตุฯ", JSON.stringify(L.parseTmd({ WeatherForecasts: [{ forecasts: [{ data: { tc: 27.6, cond: 6 } }] }] })) === '{"tc":28,"cond":6}' && L.parseTmd({}) === null && L.parseTmd({ WeatherForecasts: [{ forecasts: [{ data: { cond: 99 } }] }] }) === null);
ok("ภาคใต้ใช้ 3 จุด (อันดามัน · อ่าวไทย · ใต้ล่าง)", L.REGIONS.south.pts.length === 3);
ok("พิกัดปัด ~10 กม. · นอกไทย = ไม่รับ", JSON.stringify(L.roundCoord(7.8843, 98.3923)) === "[7.9,98.4]" && L.roundCoord(35.6, 139.7) === null && L.roundCoord("x", 1) === null);
// คำจาก AI
const lines = L.parseLines('```json\n["ฝนตกอยู่ เดินทางปลอดภัยนะ","สู้ๆ","Good morning team","ร้านคาเฟ่ อเมซอน สู้ๆ นะ","ดูที่ www.x.com นะครับ","วันนี้ยิ้มกว้างๆ 😊 นะ","ฝนตกอยู่ เดินทางปลอดภัยนะ","ระวังพื้นลื่นหน้าร้านด้วยนะ","' + "ก".repeat(45) + '","ขอให้วันนี้ราบรื่นนะ"]\n```', ["ขอให้วันนี้ราบรื่นนะ"]);
ok("คำจาก AI: ตัดคำสั้น/ยาว/ไม่มีไทย/ชื่อแบรนด์/ลิงก์/อีโมจิ/ซ้ำ/คำที่ Owner ลบ", JSON.stringify(lines) === '["ฝนตกอยู่ เดินทางปลอดภัยนะ","ระวังพื้นลื่นหน้าร้านด้วยนะ"]', JSON.stringify(lines));
ok("คำจาก AI ไม่เกิน 6", L.parseLines(JSON.stringify(Array.from({ length: 10 }, (_, i) => "คำทักทายที่ " + i))).length === 6);
const prompt = L.aiPrompt({ slot: "morning", kind: "rain", fest: "", dow: 1, region: "ภาคใต้" });
ok("ส่ง AI เฉพาะ ช่วงเวลา/วัน/อากาศ/เทศกาล", /ช่วงเช้า/.test(prompt) && /วันจันทร์/.test(prompt) && /ฝนตก/.test(prompt) && prompt.split("\n").length === 4);
ok("กติกา AI: ห้ามชื่อคน/แบรนด์ · JSON 6 ข้อความ", /ห้ามเรียกชื่อคน/.test(L.AI_RULES) && /ห้ามใส่ชื่อแบรนด์/.test(L.AI_RULES) && /JSON array/.test(L.AI_RULES));
// ฟังก์ชัน / ฐานข้อมูล
const idx = readFileSync("supabase/functions/wx-api/index.ts", "utf8"), mig = readFileSync("supabase/migrations/20261220020000_login_weather.sql", "utf8");
ok("wx-api: รอบอัตโนมัติต้องมีกุญแจ · ban/regen/admin = Owner", /x-wx-cron/.test(idx) && /private\.wx_cron/.test(idx) && (idx.match(/requireOwner\(req\)/g) || []).length >= 2);
ok("wx-api: ไม่บันทึกพิกัดเครื่องผู้ใช้แบบละเอียด (ใช้ roundCoord)", /roundCoord\(lat, lon\)/.test(idx) && !/insert[^;]*lat/i.test(idx));
ok("ตาราง login_wx ปิดสิทธิ์ anon/authenticated + RLS · pg_cron ทุก 30 นาที", /revoke all on public\.login_wx from anon, authenticated/.test(mig) && /enable row level security/.test(mig) && /'login-wx', '7,37 \* \* \* \*'/.test(mig));

console.log(`ผ่าน ${R.filter(Boolean).length} / ${R.length}`);
process.exit(R.every(Boolean) ? 0 : 1);
