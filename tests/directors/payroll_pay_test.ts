// เงินเดือน ช่วงจ่ายเงิน (15 ธ.ค. 2569): Owner อนุมัติ (เข้า P&L) → Finance Controller จ่าย + หลักฐาน → HR Controller ยืนยัน → เสร็จ
// deno run --allow-env --allow-read tests/directors/payroll_pay_test.ts
import { PAYERS, withPayment } from "../../supabase/functions/finance-api/payroll-pay.ts";
let fail = 0, total = 0; const ok = (n: string, c: boolean) => { total++; console.log((c ? "✓ " : "✗ ") + n); if (!c) fail++; };
const rd = (p: string) => Deno.readTextFile(new URL("../../" + p, import.meta.url));
const pp = await rd("supabase/functions/finance-api/payroll-pay.ts"), idx = await rd("supabase/functions/finance-api/index.ts"), auth = await rd("supabase/functions/finance-api/auth.ts");
const mig = await rd("supabase/migrations/20261215_payroll_payments.sql");
ok("ผู้บันทึกจ่าย: Finance Controller / บัญชี / Owner · ไม่ใช่ Manager / Staff / HR viewer", PAYERS.includes("verifier") && PAYERS.includes("owner") && !PAYERS.includes("manager") && !PAYERS.includes("staff") && !PAYERS.includes("viewer"));
ok("จ่ายได้หลัง Owner อนุมัติเท่านั้น (ทุกสมุดรายวันเงินเดือนลงบัญชีแล้ว)", /if \(payStage\(es\) !== "posted"\) fail\(409/.test(pp));
ok("ยอดโอน = เงินเดือนค้างจ่าย 2201 ที่ลงบัญชีแล้ว · ลงบัญชี Dr 2201 / Cr บัญชีเงินสด-ธนาคาร (ไม่กระทบ P&L)", /a\.account_code = '2201'/.test(pp) && /e\.status = 'posted'/.test(pp) && /accountByCode\(tx, u, "2201", \["liability"\]\)/.test(pp) && /accountById\(tx, u, acc, \["asset"\]\)/.test(pp) && /account_id: liab, debit: amt/.test(pp));
ok("ต้องมีเลขอ้างอิง/หลักฐานการโอน · จ่ายซ้ำเดือนเดียวกันไม่ได้", /if \(ref\.length < 3\) fail\(400/.test(pp) && /บันทึกจ่ายเงินเดือนเดือนนี้ไปแล้ว/.test(pp) && /create unique index if not exists payroll_payments_live on finance\.payroll_payments \(company_id, month\) where status <> 'cancelled'/.test(mig));
ok("HR ยืนยัน: สิทธิ์ HR / payroll / Owner · ผู้บันทึกจ่ายยืนยันของตัวเองไม่ได้", /role === "owner" \|\| role === "hr" \|\| perms\.includes\("payroll"\)/.test(pp) && /p\.paid_by === actor && role !== "owner"/.test(pp));
const writeBlock = (idx.split("const limitedWrites:")[1] || "").split("};")[0];
ok("API: payroll.pay (Finance Controller) · payroll.confirm (session หลังร้าน) · สถานะเติม pay_status", idx.includes('"payroll.pay": PP.payrollPay') && idx.includes('qa === "payroll.confirm"') && idx.includes("PP.withPayment(await PR.payrollStatus") && auth.includes('write: ["owner", "approver", "accountant", "verifier"]') && !writeBlock.includes("verifier: ["));
const st0 = await withPayment({ month: "2026-11", status: "pending" });
ok("สถานะก่อน Owner อนุมัติ: ไม่แตะ (หน้าจอเดิมใช้ status เดิม)", st0.status === "pending" && !("pay_status" in st0));
ok("ตาราง payroll_payments: ปิดสิทธิ์ anon/authenticated + RLS", /enable row level security/.test(mig) && /revoke all on finance\.payroll_payments from anon, authenticated/.test(mig));
const fp = await rd("modules/finance/js/fin-pages-paydocs.js"), fpp = await rd("modules/finance/js/fin-payroll-pay.js"), hr = await rd("js/payroll-pay-hr.js"), html = await rd("index.html");
ok("Finance: หน้าเอกสารประกอบเงินเดือนโหลดส่วนจ่ายเงิน + ปุ่มบันทึกจ่ายเฉพาะผู้บันทึกจ่าย", /fin-payroll-pay\.js\?v=/.test(fp) && /FinPayrollPay\.mount/.test(fp) && /PAYERS\.includes\(myRole\(\)\)/.test(fpp) && /F\.api\.post\('payroll\.pay', body\)/.test(fpp));
ok("หลังร้าน Payroll: ปุ่มยืนยันผลการจ่าย (HR Controller) โหลดต่อจาก payroll-finance.js", /data-a="ppConfirm"/.test(hr) && /call\('POST', 'payroll\.confirm'/.test(hr) && html.indexOf("js/payroll-pay-hr.js") > html.indexOf("js/payroll-finance.js"));
ok("ห่อหน้า Payroll ต่อจาก payroll-finance.js โดยคงธง __pf (ไม่ให้กล่องส่งเงินเดือนซ้ำ 2 กล่อง — CI จับได้ 15 ธ.ค. 2569)", /Object\.keys\(v0\)\.forEach\(k => \{ tgt\.view\[k\] = v0\[k\]; \}\)/.test(hr));
console.log(`ผ่าน ${total - fail} / ${total}`);
if (fail) Deno.exit(1);
