// โหลดสคริปต์พร้อมกัน (23 ธ.ค. 2569 · เจ้าของร้าน "Load ช้ามาก เข้าหน้าเมนู 2 เมนู"):
// แท็ก CSP ทำให้เบราว์เซอร์เลิกอ่านล่วงหน้า → สคริปต์โหลดทีละไฟล์ (owner.html 57 · index.html 122) · แก้ด้วยรายการ preload ก่อนแท็ก CSP
// ตรวจ: รายการตรงกับสคริปต์ทุกตัว (?v= ตรงทุกตัวอักษร) · อยู่ก่อนแท็ก CSP · ไม่มีไฟล์ที่ไม่มีจริง
import { readFileSync, existsSync } from "node:fs";
import { PAGES, scriptsOf, withBlock } from "../../tools/preload-sync.mjs";
const R = [];
const ok = (n, c, x = "") => { R.push(!!c); console.log((c ? "✓ " : "✗ ") + n, c ? "" : x); };
for (const f of PAGES) {
  const s = readFileSync(f, "utf8");
  ok(`${f}: รายการโหลดล่วงหน้าตรงกับสคริปต์ในหน้า (ถ้าไม่ตรง: รัน node tools/preload-sync.mjs)`, withBlock(s) === s);
  const pre = [...s.matchAll(/<link rel="preload" as="(script|style)" href="([^"]+)">/g)].map((m) => [m[1], m[2]]);
  const a = s.indexOf("preload:start"), csp = s.indexOf("Content-Security-Policy"), b = s.indexOf("preload:end");
  ok(`${f}: รายการอยู่ก่อนแท็ก CSP (ไม่งั้นเบราว์เซอร์ไม่อ่านล่วงหน้า)`, a > 0 && b < csp);
  const scripts = scriptsOf(s);
  ok(`${f}: ทุกสคริปต์อยู่ในรายการ ครบ ${scripts.length} ไฟล์`, scripts.every((x) => pre.some(([t, h]) => t === "script" && h === x)));
  const miss = pre.map(([, h]) => h).filter((h) => !/^https?:/.test(h) && !existsSync(h.split("?")[0]));
  ok(`${f}: ไม่มีไฟล์ในรายการที่ไม่มีอยู่จริง`, miss.length === 0, miss);
}
console.log(`ผ่าน ${R.filter(Boolean).length} / ${R.length}`);
process.exit(R.every(Boolean) ? 0 : 1);
