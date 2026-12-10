// คำขอเรื่องเงินเดือน (เฉพาะ HR · HR Manager → Owner) — SR_TEST=1 deno run --allow-env tests/staff-request/salary_flow_test.ts
import { canAct, skipOwn, visible, salReady, isSal, type Actor, type Req } from "../../supabase/functions/staff-request-api/index.ts";
const A = (role: string, ref: string, extra: Partial<Actor> = {}): Actor => ({ kind: "user", ref, name: ref, role, uid: ref, empId: "E-" + ref, branch: "B0001", access: "*", perms: [], admin: role === "owner" || role === "admin", ...extra });
const R = (type: string, extra: Partial<Req> = {}): Req => ({ id: "x", no: "SR", type, emp_id: "E-hrs", emp_name: "n", user_id: "hrs", requester_ref: "hrs", branch: "B0001", payload: {}, attachments: [], chain: [{ role: "hr_mgr", scope: "all" }, { role: "owner", scope: "all" }], step: 0, status: "pending", history: [], apply_result: null, apply_at: null, created_at: "", updated_at: "", ...extra });
let fail = 0, total = 0; const ok = (n: string, c: boolean) => { total++; console.log((c ? "✓ " : "✗ ") + n); if (!c) fail++; };
const hrs = A("hr", "hrs"), hrm = A("hr", "hrm", { hrMgr: true }), own = A("owner", "owner"), it = A("admin", "it"), ra = A("manager", "ra", { perms: ["reqadmin"], admin: true }), mgr = A("manager", "m1");
const r = R("salary_adjust");
ok("ประเภทเงินเดือนถูกรู้จัก", isSal("salary_adjust") && isSal("salary_view") && isSal("salary_export") && !isSal("cert_salary"));
ok("ขั้น HR Manager: HR Manager อนุมัติได้", canAct(hrm, r, r.chain[0]));
ok("ขั้น HR Manager: HR Staff / Manager สาขา / IT อนุมัติไม่ได้", ![hrs, mgr, it].some(a => canAct(a, r, r.chain[0])));
ok("ขั้น Owner: HR Manager อนุมัติไม่ได้ · Owner ได้", !canAct(hrm, r, r.chain[1]) && canAct(own, r, r.chain[1]));
const r2 = R("salary_adjust", { requester_ref: "hrm" }); skipOwn(r2, hrm, "requester");
ok("HR Manager ยื่นเอง → ข้ามขั้นตัวเอง ไปที่ Owner", r2.step === 1);
const r3 = R("salary_adjust"); skipOwn(r3, hrs, "requester");
ok("HR Staff ยื่น → เริ่มที่ HR Manager", r3.step === 0);
ok("เห็นคำขอ: ผู้ขอ · HR Manager · Owner", visible(r, hrs) && visible(r, hrm) && visible(r, own));
ok("ไม่เห็นคำขอ: IT (admin) · ผู้มีสิทธิ์ reqadmin · Manager สาขา", !visible(r, it) && !visible(r, ra) && !visible(r, mgr));
const bkk = (ms: number) => new Date(ms + 7 * 3600e3).toISOString().slice(0, 19) + "+07:00";   // รูปแบบเดียวกับที่ฐานข้อมูลเขียน (เวลาไทย)
const later = bkk(Date.now() + 3600e3), past = bkk(Date.now() - 60e3), soon = bkk(Date.now() - 3 * 3600e3);
const v = R("salary_view", { status: "done", apply_result: { until: later, used: false } });
ok("อนุมัติครบ: ผู้ขอดูได้", salReady(v, hrs));
ok("คนอื่น (HR Manager ที่อนุมัติ / IT) เปิดข้อมูลแทนไม่ได้", !salReady(v, hrm) && !salReady(v, it));
ok("หมดเวลา 24 ชม. แล้วดูไม่ได้", !salReady({ ...v, apply_result: { until: past } }, hrs));
ok("หมดเวลาแล้ว 3 ชม. (เวลาไทย +07:00) ต้องดูไม่ได้ — ไม่เทียบแบบข้อความ", !salReady({ ...v, apply_result: { until: soon } }, hrs));
ok("ยังไม่อนุมัติครบ ดูไม่ได้", !salReady({ ...v, status: "approved" }, hrs));
const x = R("salary_export", { status: "done", apply_result: { until: later, used: false } });
ok("export: ใช้ได้ครั้งเดียว", salReady(x, hrs) && !salReady({ ...x, apply_result: { until: later, used: true } }, hrs));
console.log(`ผ่าน ${total - fail} / ${total}`);
if (fail) Deno.exit(1);
