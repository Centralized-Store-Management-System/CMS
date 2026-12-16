// Controller 2 ฝ่าย (15 ธ.ค. 2569): ขั้น dir_hr / dir_fin ของ Staff Request — SR_TEST=1 deno run --allow-env tests/directors/director_flow_test.ts
import { canAct, skipOwn, visible, stepLabel, roleMatch, hrDoer, canOnBehalf, type Actor, type Req } from "../../supabase/functions/staff-request-api/index.ts";
const A = (role: string, ref: string, extra: Partial<Actor> = {}): Actor => ({ kind: "user", ref, name: ref, role, uid: ref, empId: "E-" + ref, branch: "B0001", access: role === "manager" ? ["B0001"] : "*", perms: [], admin: role === "owner" || role === "admin", ...extra });
const R = (type: string, chain: Req["chain"], extra: Partial<Req> = {}): Req => ({ id: "x", no: "SR", type, emp_id: "E-s1", emp_name: "n", user_id: "s1", requester_ref: "s1", branch: "B0001", payload: {}, attachments: [], chain, step: 0, status: "pending", history: [], apply_result: null, apply_at: null, created_at: "", updated_at: "", ...extra });
let fail = 0, total = 0; const ok = (n: string, c: boolean) => { total++; console.log((c ? "✓ " : "✗ ") + n); if (!c) fail++; };
const dhr = A("verifier", "dhr", { dir: "hr" }), dfin = A("verifier", "dfin", { dir: "fin" }), fv = A("verifier", "fv", { dir: "" }),
  own = A("owner", "owner"), hrs = A("hr", "hrs"), hrm = A("hr", "hrm", { hrMgr: true }), it = A("admin", "it"), mgr = A("manager", "m1");
const HR = { role: "dir_hr", scope: "all" }, FIN = { role: "dir_fin", scope: "all" }, OWN = { role: "owner", scope: "all" };

const resign = R("resign", [{ role: "manager", scope: "branch" }, { role: "hr", scope: "all" }, HR, OWN]);
ok("ขั้น HR Controller: HR Controller อนุมัติได้", canAct(dhr, resign, HR));
ok("ขั้น HR Controller: Finance Controller / Final Verifier (ไม่มีฝ่าย) / HR Manager / HR / IT / Manager อนุมัติไม่ได้", ![dfin, fv, hrm, hrs, it, mgr].some(a => canAct(a, resign, HR)));
ok("ขั้น Finance Controller: เฉพาะ Finance Controller", canAct(dfin, resign, FIN) && ![dhr, fv, hrm, it].some(a => canAct(a, resign, FIN)));
ok("ขั้น Owner: Controller อนุมัติไม่ได้ (จบที่ Owner)", !canAct(dhr, resign, OWN) && !canAct(dfin, resign, OWN) && canAct(own, resign, OWN));
ok("Owner อนุมัติแทนขั้น Controller ได้ (ตอนยังไม่มีคนถือตำแหน่ง)", canAct(own, resign, HR) && canAct(own, resign, FIN));
const ownHr = A("owner", "owner", { dirHeld: ["hr"] });
ok("มี HR Controller แล้ว: Owner กดแทนขั้น HR Controller (ตรวจ + ดำเนินการ) ไม่ได้ · ขั้น Owner / ขั้น Finance Controller ที่ยังว่าง ยังได้ (16 ธ.ค. 2569)", !canAct(ownHr, resign, HR) && !canAct(ownHr, resign, { role: "dir_hr", scope: "done" }) && canAct(ownHr, resign, OWN) && canAct(ownHr, resign, FIN));
ok("roleMatch: Controller ตรงเฉพาะฝ่ายตัวเอง", roleMatch(dhr, HR) && !roleMatch(dhr, FIN) && roleMatch(dfin, FIN) && !roleMatch(fv, HR));

const sal = R("salary_adjust", [HR, OWN], { requester_ref: "hrs" });
ok("เงินเดือน: HR Controller เห็นและอนุมัติได้ · Finance Controller เห็นได้ (ดูเหมือน Owner) แต่อนุมัติไม่ได้", visible(sal, dhr) && canAct(dhr, sal, HR) && visible(sal, dfin) && !canAct(dfin, sal, HR));
ok("Controller ดูได้ทุกเรื่องเหมือน Owner · Final Verifier ที่ไม่มีฝ่าย / Manager สาขาอื่น ไม่ได้", visible(resign, dfin) && visible(resign, dhr) && !visible(sal, fv) && !visible(sal, mgr));
const r2 = R("salary_adjust", [HR, OWN], { requester_ref: "dhr" }); skipOwn(r2, dhr, "requester");
ok("HR Controller ยื่นเอง → ข้ามขั้นตัวเองไปที่ Owner", r2.step === 1);
ok("ป้ายขั้น: HR Controller / Finance Controller", stepLabel(HR) === "HR Controller" && stepLabel(FIN) === "Finance Controller");
// ยังไม่มีพนักงาน HR (15 ธ.ค. 2569): HR Controller ทำงาน HR เอง — ยื่นแทน · คำขอเงินเดือน · พิมพ์หนังสือรับรอง
ok("งาน HR: HR / HR Controller ทำได้ · Finance Controller / Manager ไม่ได้", hrDoer(hrs) && hrDoer(dhr) && !hrDoer(dfin) && !hrDoer(mgr) && !hrDoer(fv));
ok("ยื่นแทนพนักงาน: HR Controller ได้", canOnBehalf(dhr) && canOnBehalf(mgr) && !canOnBehalf(dfin));
const mig = await Deno.readTextFile(new URL("../../supabase/migrations/20261215_director_flows.sql", import.meta.url));
ok("ลำดับอนุมัติ HR ทุกเรื่อง: HR Controller ตรวจ → Owner อนุมัติ → HR Controller ดำเนินการ + ตรวจเอกสาร", /set steps = '\[\{"role":"dir_hr","scope":"all"\},\{"role":"owner","scope":"all"\},\{"role":"dir_hr","scope":"done"\}\]'::jsonb\s+where type in \('access', 'resign', 'transfer', 'profile', 'cert', 'cert_salary', 'salary_adjust', 'salary_view', 'salary_export'\)/.test(mig));
const r4 = R("resign", [HR, OWN, { role: "dir_hr", scope: "done" }], { step: 2 });
ok("ขั้นดำเนินการหลัง Owner: HR Controller ทำได้ · ป้าย \"ดำเนินการ + ตรวจเอกสาร\"", canAct(dhr, r4, r4.chain[2]) && !canAct(dfin, r4, r4.chain[2]) && stepLabel(r4.chain[2]) === "HR Controller (ดำเนินการ + ตรวจเอกสาร)");
ok("HR Controller นับเป็น HR Manager (แก้ข้อบังคับ · เห็นเงินเดือน BO)", /or coalesce\(private\.director_of\(p_emp\), ''\) = 'hr'/.test(mig));
const r3 = R("resign", [HR, OWN], { requester_ref: "s1" });
ok("Staff ยื่นลาออก → ขั้นแรก HR Controller", r3.step === 0 && canAct(dhr, r3, r3.chain[0]) && !canAct(mgr, r3, r3.chain[0]));
console.log(`ผ่าน ${total - fail} / ${total}`);
if (fail) Deno.exit(1);
