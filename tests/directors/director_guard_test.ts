// Controller ห้ามลบพนักงาน/สาขา/บัญชี + ห้ามระบบ IT (Edge Function backoffice) — deno run tests/directors/director_guard_test.ts
import { directorDeny, needsCheck, DENY_REMOVE, DENY_IT } from "../../supabase/functions/backoffice/director-guard.ts";
let fail = 0, total = 0; const ok = (n: string, c: boolean) => { total++; console.log((c ? "✓ " : "✗ ") + n); if (!c) fail++; };
const roles: Record<string, string> = { tv: "verifier", to: "owner", th: "hr", tm: "manager" };
const roleOf = async (t: string) => { if (!roles[t]) throw new Error("SESSION"); return roles[t]; };
const get = (p: Record<string, unknown>, t: string) => ({ parameter: { action: "write", t, p: JSON.stringify(p), callback: "cb" } });
const rm = (table: string) => ({ op: "remove", table, id: "x1" });
for (const tb of ["employees", "branches", "users"]) {
  ok(`Controller ลบ ${tb} ไม่ได้`, await directorDeny(get(rm(tb), "tv"), "", "GET", roleOf) === DENY_REMOVE);
  ok(`Owner ลบ ${tb} ได้ (ไม่ยุ่ง)`, await directorDeny(get(rm(tb), "to"), "", "GET", roleOf) === "");
}
ok("HR (Role อื่น): ไม่ยุ่ง ให้โค้ดหลักตัดสินเหมือนเดิม", await directorDeny(get(rm("employees"), "th"), "", "GET", roleOf) === "");
ok("Controller ลบรายการอื่น (เช่น สต็อก) ได้ตามสิทธิ์เดิม", await directorDeny(get(rm("moves"), "tv"), "", "GET", roleOf) === "");
ok("Controller บันทึก/แก้พนักงานได้ (ห้ามแค่ลบ)", await directorDeny(get({ op: "upsertMany", table: "employees", rows: [] }, "tv"), "", "GET", roleOf) === "");
ok("Controller เข้า IT (action=it) ไม่ได้", await directorDeny({ parameter: { action: "it", t: "tv" } }, "", "GET", roleOf) === DENY_IT);
ok("Controller adminFix ไม่ได้", await directorDeny(get({ op: "adminFix", code: "x" }, "tv"), "", "GET", roleOf) === DENY_IT);
ok("Owner เข้า IT ได้", await directorDeny({ parameter: { action: "it", t: "to" } }, "", "GET", roleOf) === "");
ok("ส่งแบบ POST (ข้อมูลใหญ่) ก็ตรวจ", await directorDeny({ parameter: {} }, JSON.stringify({ ...rm("employees"), t: "tv", nonce: "n1" }), "POST", roleOf) === DENY_REMOVE);
ok("session ผิด/หมดอายุ: ไม่ตัดสินเอง (โค้ดหลักตอบเหมือนเดิม)", await directorDeny(get(rm("employees"), "bad"), "", "GET", roleOf) === "");
ok("คำขออ่านทั่วไป: ไม่ต้องตรวจ (ไม่เรียก session ซ้ำ)", needsCheck({ parameter: { action: "bootstrap", t: "tv" } }, "", "GET") === null);
ok("p เสีย (JSON ผิด): ไม่ตรวจ ไม่พัง", needsCheck({ parameter: { action: "write", t: "tv", p: "{bad" } }, "", "GET") === null);
console.log(`ผ่าน ${total - fail} / ${total}`);
if (fail) Deno.exit(1);
