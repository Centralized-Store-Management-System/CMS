// Finance: Staff/Manager ขอเบิก → Finance Controller เห็นชอบ → Owner อนุมัติ → จ่าย+เคลียร์ → Finance Controller ตรวจเคลียร์ → Owner ปิดงาน (15 ธ.ค. 2569)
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

// งานรอ (ต้องทำ) ของแต่ละคน
const rq = doc("pending_review"), rqE = doc("pending_review", { endorsed: true });
ok("คำขอใหม่: งานของ Finance Controller (ยังไม่เห็นชอบ) · Owner ยังไม่ต้องทำ", flowMine(dir, rq) === true && flowMine(own, rq, true) === false);
ok("เห็นชอบแล้ว: งานของ Owner · ไม่ใช่ของ Controller แล้ว", flowMine(own, rqE, true) === true && flowMine(dir, rqE) === false);
ok("ไม่มี Finance Controller ในระบบ: Owner ทำทุกขั้นแบบเดิม", flowMine(own, rq, false) === true && flowMine(own, doc("approved", { c_status: "pending_owner_review" }), false) === true);
const cr = doc("approved", { c_status: "pending_owner_review" }), vf = doc("approved", { c_status: "owner_approved" });
ok("ส่งเคลียร์แล้ว: Finance Controller ตรวจ (ขั้น 1) · Owner ยังไม่ต้องทำ", flowMine(dir, cr) === true && flowMine(own, cr, true) === false);
ok("ตรวจเคลียร์ผ่าน: Owner ปิดงาน · Controller ไม่ใช่ผู้ปิดงาน", flowMine(own, vf, true) === true && flowMine(dir, vf) === false);
ok("Controller ไม่เห็นชอบคำขอที่ตัวเองสร้าง", flowMine(dir, doc("pending_review", { created_by: "u:dir" })) === false);
ok("เห็นชอบนับเฉพาะหลังการส่งครั้งล่าสุด (ส่งกลับแล้วส่งใหม่ ต้องเห็นชอบใหม่)", /action = 'director_endorsed' and x\.created_at > coalesce\(\(select max\(s\.created_at\)/.test(ENDORSED_SQL) && /s\.action = 'submitted'/.test(ENDORSED_SQL));
const idx = await Deno.readTextFile(new URL("../../supabase/functions/finance-api/index.ts", import.meta.url));
ok("API document.endorse + Finance Controller เรียกขั้นของตัวเองได้ · ดูได้ทุกหน้า", /"document\.endorse": endorseDocument/.test(idx) && /verifier: \["payment\.verify-documents", "payroll\.check", "payroll\.pay", "document\.endorse", "document\.return", "document\.reject", "expense-clearance\.approve"/.test(idx) && !/^\s*verifier: \["verification-queue"/m.test(idx));
console.log(`ผ่าน ${total - fail} / ${total}`);
if (fail) Deno.exit(1);
