// hr-forms: ตรวจข้อมูลนายจ้าง / ข้อบังคับ — HF_TEST=1 deno run --allow-env --quiet tests/onboard/forms_test.ts
import { cleanEmployer, cleanRules } from "../../supabase/functions/hr-forms/index.ts";
let fail = 0, total = 0; const ok = (n: string, c: boolean, x: unknown = "") => { total++; console.log((c ? "✓ " : "✗ ") + n, c ? "" : JSON.stringify(x)); if (!c) fail++; };
const err = (f: () => unknown) => { try { f(); return ""; } catch (e) { return (e as Error).message; } };
const e = cleanEmployer({ legalName: " บริษัท ทดสอบ จำกัด ", taxId: "0-1055-12345-67-8", probationDays: 200, phone: "08x1-234", evil: "<script>" });
ok("ชื่อตัดช่องว่าง · เลขภาษีเหลือแต่ตัวเลข 13 หลัก", e.legalName === "บริษัท ทดสอบ จำกัด" && e.taxId === "0105512345678", e);
ok("ทดลองงานไม่เกิน 119 วัน", e.probationDays === 119);
ok("ไม่รับคีย์แปลก", !("evil" in e));
ok("ทดลองงาน 0 = ไม่มี (ไม่ถูกเปลี่ยนเป็น 119) · ว่าง = 119", cleanEmployer({ probationDays: 0 }).probationDays === 0 && cleanEmployer({}).probationDays === 119 && cleanEmployer({ probationDays: "abc" }).probationDays === 119);
ok("เลขภาษีไม่ครบ 13 หลัก → ไม่ผ่าน", /13 หลัก/.test(err(() => cleanEmployer({ taxId: "12345" }))));
const text = "ข้อบังคับเกี่ยวกับการทำงาน\n" + "หมวด 1 วันทำงาน เวลาทำงานปกติ และเวลาพัก ".repeat(10);
const r = cleanRules({ text, effective: "2026-12-15" }, 2);
ok("ข้อบังคับ: เลขฉบับเพิ่มทีละ 1", r.version === 3);
ok("ข้อบังคับสั้นเกินไป → ไม่ผ่าน", /สั้นเกินไป/.test(err(() => cleanRules({ text: "สั้น" }))));
ok("ข้อบังคับไม่ใช่ภาษาไทย → ไม่ผ่าน (มาตรา 108)", /ภาษาไทย/.test(err(() => cleanRules({ text: "Work rules ".repeat(40) }))));
ok("วันที่มีผลผิดรูปแบบ → ไม่ผ่าน", /วันที่/.test(err(() => cleanRules({ text, effective: "15/12/2026" }))));
console.log(`ผ่าน ${total - fail} / ${total}`);
if (fail) Deno.exit(1);
