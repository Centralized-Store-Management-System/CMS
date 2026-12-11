// ลำดับอนุมัติ Staff Request: ใครอนุมัติขั้นไหนได้ + การข้ามขั้นอัตโนมัติ (SR_TEST=1 deno run --allow-env tests/staff-request/flow_test.ts)
import { canAct, catalogOf, skipOwn, type Actor, type Req } from "../../supabase/functions/staff-request-api/index.ts";
const A = (role: string, access: string[] | "*", ref = role): Actor => ({ kind: "user", ref, name: role, role, uid: ref, empId: "E-" + ref, branch: Array.isArray(access) ? access[0] || "" : "", access, perms: [], admin: role === "owner" || role === "admin" });
const R = (type: string, chain: Array<[string, string]>, extra: Partial<Req> = {}): Req => ({ id: "x", no: "SR", type, emp_id: "E1", emp_name: "n", user_id: "u", requester_ref: "e:E1", branch: "B0001", payload: { toBranch: "B0002" }, attachments: [], chain: chain.map(([role, scope]) => ({ role, scope })), step: 0, status: "pending", history: [], apply_result: null, apply_at: null, created_at: "", updated_at: "", ...extra });
let fail = 0, total = 0; const ok = (n: string, c: boolean) => { total++; console.log((c ? "✓ " : "✗ ") + n); if (!c) fail++; };
const mgr1 = A("manager", ["B0001"], "m1"), mgr2 = A("manager", ["B0002"], "m2"), hr = A("hr", "*", "h"), own = A("owner", "*", "owner"), fv = A("verifier", "*", "v"), adm = A("admin", "*", "a");
const tr = R("transfer", [["manager", "branch"], ["manager", "to_branch"], ["hr", "all"]]);
ok("Manager สาขาผู้ขออนุมัติขั้น 1 ได้", canAct(mgr1, tr, tr.chain[0]));
ok("Manager สาขาอื่นอนุมัติขั้น 1 ไม่ได้", !canAct(mgr2, tr, tr.chain[0]));
ok("Manager สาขาปลายทางอนุมัติขั้น 2 ได้", canAct(mgr2, tr, tr.chain[1]) && !canAct(mgr1, tr, tr.chain[1]));
ok("HR อนุมัติขั้น HR ได้ / ขั้น Manager ไม่ได้", canAct(hr, tr, tr.chain[2]) && !canAct(hr, tr, tr.chain[0]));
ok("Owner อนุมัติแทนได้ทุกขั้น", tr.chain.every(s => canAct(own, tr, s)));
const rs = R("resign", [["manager", "branch"], ["hr", "all"], ["owner", "all"]]);
ok("ขั้น Owner: HR/Admin/FV อนุมัติไม่ได้", ![hr, adm, fv, mgr1].some(a => canAct(a, rs, rs.chain[2])));
const ac = R("access", [["admin", "all"]]);
ok("ขั้น Admin (IT): Admin ได้ HR ไม่ได้", canAct(adm, ac, ac.chain[0]) && !canAct(hr, ac, ac.chain[0]));
// ข้ามขั้น: Manager ยื่นลาออกเอง → ข้ามขั้น Manager ไปที่ HR
const r1 = R("resign", [["manager", "branch"], ["hr", "all"], ["owner", "all"]], { requester_ref: "m1" }); skipOwn(r1, mgr1, "requester");
ok("Manager ยื่นเอง → ข้ามขั้น Manager เริ่มที่ HR", r1.step === 1 && r1.history.length === 1);
// Owner ยื่น → ไม่ข้ามขั้น Manager/HR (ข้ามเฉพาะขั้น Owner)
const r2 = R("resign", [["manager", "branch"], ["owner", "all"]], { requester_ref: "owner" }); skipOwn(r2, own, "requester");
ok("Owner อนุมัติแทนได้ แต่ไม่ถูกนับเป็นผู้อนุมัติขั้นอื่นตอนข้ามขั้น", r2.step === 0);
// HR อนุมัติขั้น HR แล้วขั้นถัดไปเป็น HR อีก → ต่อเนื่อง
const r3 = R("cert_salary", [["hr", "all"], ["hr", "all"], ["verifier", "all"]], { step: 1 }); skipOwn(r3, hr, "approver");
ok("ผู้อนุมัติคนเดิมในขั้นถัดไป → อนุมัติต่อเนื่อง หยุดที่ Final Verifier", r3.step === 2);
// หน้าจอ "เฉพาะ Owner" (dash / pnl / settings) ขอไม่ได้ — เซิร์ฟเวอร์ไม่ให้สิทธิ์นี้กับบัญชีอื่น อนุมัติแล้วเมนูก็ไม่ขึ้น
const cat = catalogOf([["dash", "Dashboard", true], ["pnl", "P&L", true], ["settings", "Settings", true], ["hr", "HR", false], ["stock", "Inventory"]]).map(p => p[0]);
ok("รายการที่ขอได้ไม่มีหน้าจอเฉพาะ Owner", !cat.includes("pnl") && !cat.includes("dash") && !cat.includes("settings") && cat.includes("hr") && cat.includes("stock") && cat.includes("reqadmin"));
ok("มีตัวเลือก Payroll (ดูอย่างเดียว) แยกจาก Payroll เดิม", cat.includes("payroll_view"));
console.log(`ผ่าน ${total - fail} / ${total}`);
if (fail) Deno.exit(1);
