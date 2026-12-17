// Executive Access — ตรรกะฝั่งเซิร์ฟเวอร์ (17 ธ.ค. 2569) · XA_TEST=1 SR_TEST=1 deno run --allow-env --allow-read --allow-net tests/directors/exec_access_unit_test.ts
import { planSave } from "../../supabase/functions/exec-access-api/index.ts";
import { REGISTRY } from "../../supabase/functions/exec-access-api/registry.ts";
import { execGate, ExecDenied } from "../../supabase/functions/_shared/exec-gate.ts";
import { execKeys } from "../../supabase/functions/staff-request-api/index.ts";
let fail = 0, total = 0; const ok = (n: string, c: boolean) => { total++; console.log((c ? "✓ " : "✗ ") + n); if (!c) fail++; };
const P0 = { staff_requests: 0, clearances: 0 };
const err = (f: () => unknown) => { try { f(); return ""; } catch (e) { return (e as Error).message; } };

ok("บันทึกปกติผ่าน (เปิด HR › Positions ให้ HR Controller)", planSave(REGISTRY, "hr", [{ key: "cms.hr.positions", enabled: true }], P0).length === 1);
ok("เปิดพื้นที่ป้องกันไม่ได้ (Settings › Permissions)", /พื้นที่ระบบ/.test(err(() => planSave(REGISTRY, "fin", [{ key: "cms.set.perms", enabled: true }], P0))));
ok("เปิด Approval Flow ไม่ได้", /พื้นที่ระบบ/.test(err(() => planSave(REGISTRY, "hr", [{ key: "cms.req.flow", enabled: true }], P0))));
ok("ปิดพื้นที่ป้องกัน (ค่า OFF) บันทึกได้ = ตรวจแล้ว", planSave(REGISTRY, "fin", [{ key: "owner.it", enabled: false }], P0).length === 1);
ok("ปิดเมนูจำเป็นต่อการอนุมัติไม่ได้ (Finance Controller › ค่าใช้จ่าย)", /จำเป็นต่อขั้นอนุมัติ/.test(err(() => planSave(REGISTRY, "fin", [{ key: "cms.fin.expflow", enabled: false }], P0))));
ok("ปิด Pending My Approval ไม่ได้ + บอกจำนวนงานค้าง", /งานรออยู่ 3/.test(err(() => planSave(REGISTRY, "hr", [{ key: "cms.req.inbox", enabled: false }], { staff_requests: 3, clearances: 0 }))));
ok("เมนู critical ของอีกฝ่ายปิดได้ (Payroll สำหรับ Finance Controller)", planSave(REGISTRY, "fin", [{ key: "cms.pay", enabled: false }], P0).length === 1);
ok("ฝ่ายผิด / เมนูไม่มีในทะเบียน = ปฏิเสธ", /ฝ่าย/.test(err(() => planSave(REGISTRY, "it", [{ key: "cms.hr", enabled: true }], P0))) && /ไม่พบเมนู/.test(err(() => planSave(REGISTRY, "fin", [{ key: "cms.nope", enabled: true }], P0))));

// exec-gate กับฐานข้อมูลจำลอง
const fake = (grp: string | null, keys: string[], seeded = true) => (q: TemplateStringsArray) => {
  const s = q.join("?");
  if (s.includes("exec_group_of")) return Promise.resolve([{ g: grp, on: seeded }]);
  if (s.includes("exec_allowed_keys")) return Promise.resolve([{ keys }]);
  return Promise.resolve([]);
};
const pass = async (sql: unknown, ref: string, k: string[] | undefined) => { try { await execGate(sql, ref, k); return true; } catch (e) { if (e instanceof ExecDenied) return false; throw e; } };
ok("ไม่ใช่ Controller = ผ่านเสมอ", await pass(fake(null, []), "u:a1", ["cms.fin.tax.vat"]));
ok("Owner = ผ่าน (ไม่ใช่ u:)", await pass(fake("fin", []), "owner", ["cms.fin.tax.vat"]));
ok("Controller + เมนูเปิด = ผ่าน", await pass(fake("fin", ["cms.fin", "cms.fin.tax.vat"]), "u:a2", ["cms.fin.tax.vat"]));
ok("Controller + เมนูปิด = ปฏิเสธ", !(await pass(fake("fin", ["cms.fin"]), "u:a3", ["cms.fin.tax.vat"])));
ok("Controller + action ไม่ผูกเมนู = ปฏิเสธ (fail-closed)", !(await pass(fake("fin", ["cms.fin"]), "u:a4", undefined)));
ok("ยังไม่ซิงก์ทะเบียน = ยังไม่บังคับ", await pass(fake("fin", [], false), "u:a5", ["cms.fin.tax.vat"]));

ok("Staff Request: อนุมัติต้องใช้ Pending My Approval / By Type", JSON.stringify(execKeys("decide", {})) === JSON.stringify(["cms.req.inbox", "cms.req.type"]));
ok("Staff Request: ตั้ง Approval Flow = เมนู protected", JSON.stringify(execKeys("flows-save", {})) === JSON.stringify(["cms.req.flow"]));
ok("Staff Request: คำสั่งพื้นฐาน (meta/แจ้งเตือน) ไม่ผูกเมนู · คำสั่งใหม่ = []", execKeys("meta", {}) === null && execKeys("push-subscribe", {}) === null && JSON.stringify(execKeys("new-thing", {})) === "[]");
console.log(`ผ่าน ${total - fail} / ${total}`);
if (fail) Deno.exit(1);
