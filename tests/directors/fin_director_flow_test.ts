// Finance (16 ธ.ค. 2569): Staff/Manager ขอเบิก → Owner อนุมัติ → จ่าย+เคลียร์ → Finance Controller ตรวจเคลียร์ → Owner ปิดงาน (15 ธ.ค. 2569)
// deno run --allow-env --allow-read tests/directors/fin_director_flow_test.ts
import { closeBlocked, needDirOrApprove, needOwner, dirOnlyExpense, ENDORSED_SQL } from "../../supabase/functions/finance-api/director-flow.ts";
import { flowMine } from "../../supabase/functions/finance-api/expense-flow.ts";
import type { User } from "../../supabase/functions/finance-api/auth.ts";
let fail = 0, total = 0; const ok = (n: string, c: boolean) => { total++; console.log((c ? "✓ " : "✗ ") + n); if (!c) fail++; };
const U = (role: string, ref: string, extra: Partial<User> = {}) => ({ role, actorRef: ref, allowSelfApproval: false, companyId: "c", ...extra }) as unknown as User;
const own = U("owner", "owner"), dir = U("verifier", "u:dir"), mgr = U("manager", "u:mgr"), stf = U("staff", "u:stf");
const throws = (f: () => void) => { try { f(); return false; } catch (_) { return true; } };
const doc = (status: string, extra: Record<string, unknown> = {}) => ({ status, created_by: "u:stf", c_submitted_by: "u:stf", endorsed: false, ...extra });

ok("ขั้นเห็นชอบ/ตรวจเคลียร์: Finance Controller + Owner ได้ · Manager / Staff ไม่ได้", !throws(() => needDirOrApprove(dir)) && !throws(() => needDirOrApprove(own)) && throws(() => needDirOrApprove(mgr)) && throws(() => needDirOrApprove(stf)));
ok("ขั้นอนุมัติคำขอ / ปิดงาน: Owner เท่านั้น", !throws(() => needOwner(own)) && throws(() => needOwner(dir)) && throws(() => needOwner(mgr)));
ok("Finance Controller ทำได้เฉพาะเอกสารรายจ่าย (เอกสารรายได้เป็นของ Owner)", !throws(() => dirOnlyExpense(dir, "expense")) && !throws(() => dirOnlyExpense(dir, "bill")) && throws(() => dirOnlyExpense(dir, "invoice")) && !throws(() => dirOnlyExpense(own, "invoice")));
ok("ปิดงาน: ผู้สร้าง/ผู้ส่งเคลียร์ห้ามปิดเอง · Owner ที่ตรวจเคลียร์ขั้น 1 เอง ปิดงานต่อได้", closeBlocked(own, { created_by: "owner", submitted_by: "owner" }) && !closeBlocked(own, { created_by: "u:stf", submitted_by: "u:stf" }));

// งานรอ (ต้องทำ) ของแต่ละคน — 16 ธ.ค. 2569: คำขอไป Owner โดยตรง
const rq = doc("pending_review");
ok("คำขอใหม่: งานของ Owner ทันที · ไม่ใช่งานของ Finance Controller", flowMine(own, rq, true) === true && flowMine(dir, rq) === false);
ok("ไม่มี Finance Controller ในระบบ: Owner ทำทุกขั้นแบบเดิม", flowMine(own, rq, false) === true && flowMine(own, doc("approved", { c_status: "pending_owner_review" }), false) === true);
const cr = doc("approved", { c_status: "pending_owner_review" }), vf = doc("approved", { c_status: "owner_approved" });
ok("ส่งเคลียร์แล้ว: Finance Controller ตรวจ (ขั้น 1) · Owner ยังไม่ต้องทำ", flowMine(dir, cr) === true && flowMine(own, cr, true) === false);
ok("ตรวจเคลียร์ผ่าน: Owner ปิดงาน · Controller ไม่ใช่ผู้ปิดงาน", flowMine(own, vf, true) === true && flowMine(dir, vf) === false);
const df = await Deno.readTextFile(new URL("../../supabase/functions/finance-api/director-flow.ts", import.meta.url));
const ef = await Deno.readTextFile(new URL("../../supabase/functions/finance-api/expense-flow.ts", import.meta.url));
const dc = await Deno.readTextFile(new URL("../../supabase/functions/finance-api/documents.ts", import.meta.url));
const rj = await Deno.readTextFile(new URL("../../supabase/functions/finance-api/reject.ts", import.meta.url));
ok("document.endorse เลิกใช้ (ตอบ 409)", /ENDORSE_RETIRED = true/.test(df) && /if \(ENDORSE_RETIRED\) fail\(409/.test(df));
ok("ส่งกลับ / ไม่อนุมัติ คำขอ = Owner เท่านั้น", /needOwner\(u\);   \/\/ ขั้นคำขอ = Owner/.test(dc) && /needOwner\(u\);   \/\/ ขั้นคำขอ = Owner/.test(rj)
  && /return_request: st === "request_review" && apv,/.test(ef) && /reject_request: st === "request_review" && apv,/.test(ef) && /endorse_request: false/.test(ef));
ok("เคลียร์ยังผ่าน Finance Controller → Owner ปิดงาน", /c\.status === "pending_owner_review"\) await needClearanceChecker\(tx, u\)/.test(rj));
const idx = await Deno.readTextFile(new URL("../../supabase/functions/finance-api/index.ts", import.meta.url));
ok("API document.endorse + Finance Controller เรียกขั้นของตัวเองได้ · ดูได้ทุกหน้า", /"document\.endorse": endorseDocument/.test(idx) && /verifier: \["payment\.verify-documents", "payroll\.check", "payroll\.pay", "document\.endorse", "document\.return", "document\.reject", "expense-clearance\.approve"/.test(idx) && !/^\s*verifier: \["verification-queue"/m.test(idx));
const sc = await Deno.readTextFile(new URL("../../supabase/functions/finance-api/scope.ts", import.meta.url));
const cl = await Deno.readTextFile(new URL("../../supabase/functions/finance-api/expense-clearances.ts", import.meta.url));
ok("Finance Controller เห็นทุกสาขา (งานตรวจเคลียร์ขึ้นในต้องทำ · 16 ธ.ค. 2569)", /if \(u\.role === "verifier"\) v = \{ kind: "all" \};/.test(sc));
ok("มี Controller = Owner กดตรวจเคลียร์แทนไม่ได้ (ปุ่ม + เซิร์ฟเวอร์)", /approve_clearance: st === "clear_review" && \(dir \|\| \(apv && !it\.has_director\)\)/.test(ef) && /await needClearanceChecker\(tx, u\);/.test(cl) && /await needClearanceChecker\(db\(\), u\)/.test(cl) && /c\.status === "pending_owner_review"\) await needClearanceChecker\(tx, u\)/.test(rj) && /hasFinDir\(tx, u\.companyId\)\) fail\(403/.test(df));
console.log(`ผ่าน ${total - fail} / ${total}`);
if (fail) Deno.exit(1);
