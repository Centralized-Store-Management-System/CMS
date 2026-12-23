// App Icon (23 ธ.ค. 2569 · เจ้าของร้าน): ตรวจค่า key app_icons · รหัสแบบตรง 3 ที่ · ไฟล์ไอคอน/manifest ของทุกแบบครบ และชี้กลับหน้าแอปเดิม
import { cleanConfig, DEFAULT_CONFIG, STYLES, APPS } from "../../supabase/functions/theme-api/app-icons.js";
import { THEMES } from "../../supabase/functions/theme-api/registry.js";
import { readFileSync, existsSync, statSync } from "node:fs";
const R = [];
const ok = (n, c, x = "") => { R.push(!!c); console.log((c ? "✓ " : "✗ ") + n, c ? "" : x); };
const throws = (f) => { try { f(); return false; } catch (_) { return true; } };
const web = readFileSync("js/app-icon.js", "utf8");
const webStyles = JSON.parse(web.match(/const STYLES = (\[[^\]]+\])/)[1].replace(/'/g, '"'));
const gen = JSON.parse(readFileSync("icons/set/styles.json", "utf8")).map((s) => s.id);
ok("รหัสแบบตรงกัน 3 ที่ (เซิร์ฟเวอร์ · app-icon.js · tools/app-icons.py)", JSON.stringify(STYLES) === JSON.stringify(webStyles) && JSON.stringify(STYLES.slice(1)) === JSON.stringify(gen) && STYLES[0] === "default", { webStyles, gen });
ok("ทะเบียน Theme มี app_icons แบบ public", THEMES.app_icons && THEMES.app_icons.public === true && THEMES.app_icons.clean === cleanConfig);
ok("5 แอป รวม Controller · ค่าเริ่ม = ไอคอนเดิมทุกแอป", APPS.join() === "owner,staff,clock,fin,hr" && APPS.every((a) => DEFAULT_CONFIG.apps[a] === "default"));
ok("ค่าว่าง = ค่าเริ่ม", JSON.stringify(cleanConfig({})) === JSON.stringify(DEFAULT_CONFIG) && JSON.stringify(cleanConfig(null)) === JSON.stringify(DEFAULT_CONFIG));
ok("แยกแบบรายแอปได้", (() => { const c = cleanConfig({ apps: { owner: "royal", fin: "noir", hr: "berry" } }, true); return c.apps.owner === "royal" && c.apps.fin === "noir" && c.apps.hr === "berry" && c.apps.staff === "default"; })());
ok("บันทึกแบบที่ไม่มี = ปฏิเสธ · ตอนอ่าน = ไอคอนเดิม", throws(() => cleanConfig({ apps: { owner: "neon" } }, true)) && cleanConfig({ apps: { owner: "neon" } }).apps.owner === "default");
ok("บันทึกแอปที่ไม่รู้จัก = ปฏิเสธ", throws(() => cleanConfig({ apps: { admin: "royal" } }, true)));
ok("บันทึกค่าแปลก (ข้อความ / รายการ) = ปฏิเสธ", throws(() => cleanConfig({ apps: "royal" }, true)) && throws(() => cleanConfig({ apps: { owner: "<b>" } }, true)));
const KEYS = ["owner", "app", "clock", "ctrl-fin", "ctrl-hr"], MANS = ["owner", "manifest", "staff-portal", "clock", "finance-controller", "hr-controller"];
const miss = [];
for (const s of STYLES.slice(1)) {
  for (const k of KEYS) for (const z of ["apple", "192", "512"]) { const f = `icons/set/${s}/${k}-${z}.png`; if (!existsSync(f) || statSync(f).size < 1000 || statSync(f).size > 200000) miss.push(f); }
  for (const m of MANS) {
    const f = `icons/set/${s}/${m}.webmanifest`;
    if (!existsSync(f)) { miss.push(f); continue; }
    const j = JSON.parse(readFileSync(f, "utf8")), o = JSON.parse(readFileSync(`${m}.webmanifest`, "utf8"));
    const back = (u) => u && u.startsWith("../../../") ? "./" + u.slice(9) : u;
    if (j.id !== o.id || back(j.start_url) !== o.start_url || (o.scope && back(j.scope) !== o.scope) || j.name !== o.name) miss.push(f + " (ไม่ชี้หน้าแอปเดิม)");
    if (!j.icons.every((i) => existsSync(`icons/set/${s}/${i.src.replace("./", "")}`)) || !j.icons.some((i) => i.purpose === "maskable") || !j.icons.some((i) => i.sizes === "512x512")) miss.push(f + " (ไอคอน)");
  }
}
ok("ทุกแบบมีไอคอน 5 แอป × 3 ขนาด + manifest 6 ไฟล์ · id / หน้าแอป / ชื่อเดิม (เครื่องถือเป็นแอปเดียวกัน)", miss.length === 0, miss.slice(0, 6));
for (const f of ["index.html", "owner.html", "clock.html", "staff-portal.html", "finance-controller.html", "hr-controller.html"]) {
  const s = readFileSync(f, "utf8"), a = s.indexOf('<script src="js/app-icon.js?v='), m = s.indexOf('rel="manifest"'), b = s.indexOf("<body");
  ok(`${f}: โหลด app-icon.js ใน <head> ต่อจาก manifest`, a > m && m > 0 && a < b);
}
console.log(`ผ่าน ${R.filter(Boolean).length} / ${R.length}`);
process.exit(R.every(Boolean) ? 0 : 1);
