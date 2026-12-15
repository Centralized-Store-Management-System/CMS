// Director 2 ฝ่าย (15 ธ.ค. 2569): ขั้น dir_hr / dir_fin ของ Staff Request — SR_TEST=1 deno run --allow-env tests/directors/director_flow_test.ts
import { canAct, skipOwn, visible, stepLabel, roleMatch, type Actor, type Req } from "../../supabase/functions/staff-request-api/index.ts";
const A = (role: string, ref: string, extra: Partial<Actor> = {}): Actor => ({ kind: "user", ref, name: ref, role, uid: ref, empId: "E-" + ref, branch: "B0001", access: role === "manager" ? ["B0001"] : "*", perms: [], admin: role === "owner" || role === "admin", ...extra });
const R = (type: string, chain: Req["chain"], extra: Partial<Req> = {}): Req => ({ id: "x", no: "SR", type, emp_id: "E-s1", emp_name: "n", user_id: "s1", requester_ref: "s1", branch: "B0001", payload: {}, attachments: [], chain, step: 0, status: "pending", history: [], apply_result: null, apply_at: null, created_at: "", updated_at: "", ...extra });
let fail = 0, total = 0; const ok = (n: string, c: boolean) => { total++; console.log((c ? "✓ " : "✗ ") + n); if (!c) fail++; };
const dhr = A("verifier", "dhr", { dir: "hr" }), dfin = A("verifier", "dfin", { dir: "fin" }), fv = A("verifier", "fv", { dir: "" }),
  own = A("owner", "owner"), hrs = A("hr", "hrs"), hrm = A("hr", "hrm", { hrMgr: true }), it = A("admin", "it"), mgr = A("manager", "m1");
const HR = { role: "dir_hr", scope: "all" }, FIN = { role: "dir_fin", scope: "all" }, OWN = { role: "owner", scope: "all" };

const resign = R("resign", [{ role: "manager", scope: "branch" }, { role: "hr", scope: "all" }, HR, OWN]);
ok("ขั้น HR Director: HR Director อนุมัติได้", canAct(dhr, resign, HR));
ok("ขั้น HR Director: Finance Director / Final Verifier (ไม่มีฝ่าย) / HR Manager / HR / IT / Manager อนุมัติไม่ได้", ![dfin, fv, hrm, hrs, it, mgr].some(a => canAct(a, resign, HR)));
ok("ขั้น Finance Director: เฉพาะ Finance Director", canAct(dfin, resign, FIN) && ![dhr, fv, hrm, it].some(a => canAct(a, resign, FIN)));
ok("ขั้น Owner: Director อนุมัติไม่ได้ (จบที่ Owner)", !canAct(dhr, resign, OWN) && !canAct(dfin, resign, OWN) && canAct(own, resign, OWN));
ok("Owner อนุมัติแทนขั้น Director ได้ (ตอนยังไม่มีคนถือตำแหน่ง)", canAct(own, resign, HR) && canAct(own, resign, FIN));
ok("roleMatch: Director ตรงเฉพาะฝ่ายตัวเอง", roleMatch(dhr, HR) && !roleMatch(dhr, FIN) && roleMatch(dfin, FIN) && !roleMatch(fv, HR));

const sal = R("salary_adjust", [HR, OWN], { requester_ref: "hrs" });
ok("เงินเดือน: HR Director เห็นและอนุมัติได้ · Finance Director เห็นได้ (ดูเหมือน Owner) แต่อนุมัติไม่ได้", visible(sal, dhr) && canAct(dhr, sal, HR) && visible(sal, dfin) && !canAct(dfin, sal, HR));
ok("Director ดูได้ทุกเรื่องเหมือน Owner · Final Verifier ที่ไม่มีฝ่าย / Manager สาขาอื่น ไม่ได้", visible(resign, dfin) && visible(resign, dhr) && !visible(sal, fv) && !visible(sal, mgr));
const r2 = R("salary_adjust", [HR, OWN], { requester_ref: "dhr" }); skipOwn(r2, dhr, "requester");
ok("HR Director ยื่นเอง → ข้ามขั้นตัวเองไปที่ Owner", r2.step === 1);
ok("ป้ายขั้น: HR Director / Finance Director", stepLabel(HR) === "HR Director" && stepLabel(FIN) === "Finance Director");
console.log(`ผ่าน ${total - fail} / ${total}`);
if (fail) Deno.exit(1);
