// เงินเดือน ช่วงจ่ายเงิน (15 ธ.ค. 2569 · เจ้าของร้าน):
//   HR Controller จัดทำ+ตรวจ → ส่ง (payroll.send) → Finance Controller ตรวจยอด/ภาษี (payroll.check) → Owner อนุมัติ (journal.post → เข้า P&L)
//   → Finance Controller จ่ายเงิน + หลักฐาน (payroll.pay: ล้างเงินเดือนค้างจ่าย 2201) → HR Controller ยืนยันผลการจ่าย (payroll.confirm) → เสร็จ
// ค่าใช้จ่ายเงินเดือนเข้า P&L ตอน Owner อนุมัติ (ลงบัญชีค้างจ่าย) · การจ่ายเงินแค่ล้างหนี้สิน ไม่กระทบกำไร
import { audit, date, db, fail, round2, text, Tx, uuid } from "./util.ts";
import { actorRefOf, cmsMe, User } from "./auth.ts";
import { accountByCode, accountById, postEntry } from "./posting.ts";
import { entriesOf } from "./sys-journal.ts";
import { payStage } from "./payroll.ts";

const MONTH = /^[0-9]{4}-(0[1-9]|1[0-2])$/;
/** ผู้บันทึกจ่ายเงินเดือน: Finance Controller (verifier) · ฝ่ายบัญชี · ผู้อนุมัติ · Owner */
export const PAYERS = ["verifier", "accountant", "approver", "owner"];

/** ยอดเงินเดือนสุทธิที่ต้องโอน = เครดิต 2201 ของสมุดรายวันเงินเดือนเดือนนั้นที่ลงบัญชีแล้ว */
export async function netPayable(tx: Tx, companyId: string, m: string) {
  const [r] = await tx`select coalesce(sum(l.credit - l.debit), 0) as amt
    from finance.journal_entries e join finance.journal_lines l on l.journal_entry_id = e.id
    join finance.chart_of_accounts a on a.id = l.account_id and a.account_code = '2201'
    where e.company_id = ${companyId}::uuid and e.source_key like ${`payroll:${m}:%`} and e.status = 'posted'`;
  return round2(Number(r?.amt || 0));
}

/** POST {action:"payroll.pay", month, payment_date, account_id, reference, note?} */
export async function payrollPay(body: Record<string, unknown>, u: User, rid: string) {
  if (!PAYERS.includes(u.role)) fail(403, "บันทึกจ่ายเงินเดือนได้เฉพาะ Finance Controller / ฝ่ายบัญชี / Owner");
  const m = text(body.month, 7); if (!MONTH.test(m)) fail(400, "เดือนไม่ถูกต้อง");
  const pd = date(body.payment_date, "วันที่จ่าย")!;
  const acc = uuid(body.account_id, "บัญชีที่จ่ายเงิน")!;
  const ref = text(body.reference, 120); if (ref.length < 3) fail(400, "ใส่เลขอ้างอิงการโอน / หลักฐานการจ่าย");
  const note = text(body.note, 500);
  return await db().begin(async (tx: Tx) => {
    await tx`select pg_advisory_xact_lock(hashtextextended(${u.companyId + ":payroll-pay:" + m}, 0))`;
    const es = await entriesOf(tx, u.companyId, `payroll:${m}:`);
    if (payStage(es) !== "posted") fail(409, "เงินเดือนเดือนนี้ยังไม่ผ่าน Owner อนุมัติ — จ่ายได้หลัง Owner อนุมัติ");
    const [dup] = await tx`select id from finance.payroll_payments where company_id = ${u.companyId}::uuid and month = ${m} and status <> 'cancelled'`;
    if (dup) fail(409, "บันทึกจ่ายเงินเดือนเดือนนี้ไปแล้ว");
    const amt = await netPayable(tx, u.companyId, m);
    if (amt <= 0) fail(409, "ไม่มียอดเงินเดือนค้างจ่าย (2201) ของเดือนนี้");
    const pay = await accountById(tx, u, acc, ["asset"]);
    const liab = await accountByCode(tx, u, "2201", ["liability"]);
    const je = await postEntry(tx, u, {
      date: pd, description: `จ่ายเงินเดือน ${m} · อ้างอิง ${ref}`, source_type: "payroll_payment",
      lines: [{ account_id: liab, debit: amt, credit: 0, description: "ล้างเงินเดือนค้างจ่าย" }, { account_id: String(pay.id), credit: amt, debit: 0, description: "โอนเงินเดือนพนักงาน" }],
    });
    await tx`update finance.journal_entries set source_key = ${"payroll-pay:" + m} where id = ${je.id}`;
    const [row] = await tx`insert into finance.payroll_payments (company_id, month, status, amount, payment_date, account_id, reference, note, journal_entry_id, paid_by)
      values (${u.companyId}::uuid, ${m}, 'paid', ${amt}, ${pd}::date, ${acc}::uuid, ${ref}, ${note || null}, ${je.id}, ${u.actorRef}) returning *`;
    await audit(tx, u, "pay", "payroll", m, { amount: amt, journal: je.journal_number, reference: ref }, rid);
    return { month: m, status: "paid", amount: amt, journal_number: je.journal_number, payment: row };
  });
}

/** POST ?action=payroll.confirm {month} — HR Controller ยืนยันผลการจ่าย (ใช้ session หลังร้าน · สิทธิ์ HR / payroll / Owner) */
export async function payrollConfirm(body: Record<string, unknown>, token: string, rid: string) {
  const me = await cmsMe(token);
  const role = String(me.role || "").toLowerCase(), perms = (me.perms || []).map(String);
  if (!(role === "owner" || role === "hr" || perms.includes("payroll"))) fail(403, "ยืนยันการจ่ายเงินเดือนได้เฉพาะ HR / HR Controller / Owner");
  const actor = actorRefOf(me);
  const m = text(body.month, 7); if (!MONTH.test(m)) fail(400, "เดือนไม่ถูกต้อง");
  const [c] = await db()`select id from finance.companies where status = 'active' order by environment = 'production' desc, created_at limit 1`;
  if (!c) fail(409, "ยังไม่มีบริษัทในระบบ Finance");
  return await db().begin(async (tx: Tx) => {
    const [p] = await tx`select * from finance.payroll_payments where company_id = ${c.id}::uuid and month = ${m} and status <> 'cancelled' for update`;
    if (!p) fail(409, "Finance ยังไม่บันทึกจ่ายเงินเดือนเดือนนี้");
    if (p.status === "confirmed") fail(409, "ยืนยันไปแล้ว");
    if (p.paid_by === actor && role !== "owner") fail(403, "ผู้บันทึกจ่ายยืนยันรายการของตัวเองไม่ได้ (ให้ HR Controller ยืนยัน)");
    const [row] = await tx`update finance.payroll_payments set status = 'confirmed', confirmed_by = ${actor}, confirmed_at = now(), updated_at = now()
      where id = ${p.id} returning *`;
    await audit(tx, { companyId: String(c.id), actorRef: actor }, "confirm", "payroll", m, { amount: Number(p.amount) }, rid);
    return { month: m, status: "completed", payment: row };
  });
}

/** เติมข้อมูลการจ่ายในสถานะเงินเดือน (status เดิมไม่เปลี่ยน — หน้าจอเดิมยังใช้ได้): pay_status = awaiting_payment → paid (รอ HR ยืนยัน) → completed */
export async function withPayment<T extends { month: string; status: string }>(st: T) {
  if (!st || st.status !== "posted") return st;
  const [c] = await db()`select id from finance.companies where status = 'active' order by environment = 'production' desc, created_at limit 1`;
  if (!c) return st;
  const [p] = await db()`select p.status, p.amount, p.payment_date, p.reference, p.paid_by, p.paid_at, p.confirmed_by, p.confirmed_at, e.journal_number
    from finance.payroll_payments p left join finance.journal_entries e on e.id = p.journal_entry_id
    where p.company_id = ${c.id}::uuid and p.month = ${st.month} and p.status <> 'cancelled' order by p.created_at desc limit 1`;
  if (!p) return { ...st, pay_status: "awaiting_payment", net_payable: await netPayable(db(), String(c.id), st.month), payment: null };   // Owner อนุมัติแล้ว รอ Finance จ่าย
  return { ...st, pay_status: p.status === "confirmed" ? "completed" : "paid", payment: p };
}
