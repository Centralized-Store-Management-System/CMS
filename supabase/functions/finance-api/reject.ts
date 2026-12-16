// ไม่อนุมัติ (Reject) ในทุกลำดับอนุมัติของ Finance (14 ธ.ค. 2569 · เจ้าของร้าน)
// ทุกขั้นอนุมัติมี 3 ทาง: อนุมัติ · ส่งกลับให้แก้ (แก้แล้วส่งใหม่ได้) · ไม่อนุมัติ (ปิดเรื่องถาวร ต้องทำรายการใหม่)
// ไม่อนุมัติต้องมีเหตุผลเสมอ · บันทึก approval_events action = 'rejected' + audit 'reject' · ไม่ลงบัญชีอะไร
//   เอกสาร (คำขอเบิก / บิล / เอกสารรายได้) → status 'voided' (ใช้กติกาเดิมที่ทุกรายงานไม่นับเอกสารยกเลิก) · void_reason ขึ้นต้น "ไม่อนุมัติ:"
//   เคลียร์ค่าใช้จ่าย (ขั้น Owner ตรวจ / ผู้ตรวจสุดท้าย) → เคลียร์ 'rejected' + เอกสาร 'voided' + ยกเลิก 50 ทวิ ที่ออกไว้ · ไม่ลงบัญชี
//   สมุดรายวัน (รวมเงินเดือน · ปิดเดือน) → 'rejected' (ไม่บล็อกการส่งชุดใหม่ เพราะดัชนีกันซ้ำนับเฉพาะ draft/pending/posted)
//   แบบภาษี → 'rejected' (จัดทำใหม่ในงวดเดียวกันได้) · ตัดจำหน่ายสินทรัพย์ → 'rejected' (สินทรัพย์กลับเป็นใช้งาน)
import { approvalEvent, audit, db, fail, text, Tx, uuid } from "./util.ts";
import { need, User } from "./auth.ts";
import { closeBlocked, dirOnlyExpense, needDirOrApprove, needOwner, needClearanceChecker } from "./director-flow.ts";

export const REJECT_PREFIX = "ไม่อนุมัติ: ";
function reason(body: Record<string, unknown>) {
  const note = text(body.note ?? body.reason, 500);
  if (note.length < 3) fail(400, "กรุณาระบุเหตุผลที่ไม่อนุมัติ");
  return note;
}

/** POST document.reject {document_id, note} — เอกสารที่รออนุมัติ (คำขอเบิก · บิลผู้ขาย · เอกสารรายได้) */
export async function rejectDocument(body: Record<string, unknown>, u: User, rid: string) {
  needOwner(u);   // ขั้นคำขอ = Owner เท่านั้น (16 ธ.ค. 2569)
  const id = uuid(body.document_id, "รหัสเอกสาร")!, note = reason(body);
  return await db().begin(async (tx: Tx) => {
    const [r] = await tx`select id, status, document_number, document_type from finance.documents where id = ${id}::uuid and company_id = ${u.companyId}::uuid for update`;
    if (!r) fail(404, "ไม่พบเอกสาร");
    if (r.status !== "pending_review") fail(409, "ไม่อนุมัติได้เฉพาะเอกสารที่รออนุมัติ");
    dirOnlyExpense(u, r.document_type);
    const [doc] = await tx`update finance.documents set status = 'voided', voided_by = ${u.actorRef}, void_reason = ${REJECT_PREFIX + note}
      where id = ${id}::uuid returning id, document_number, status`;
    await approvalEvent(tx, u, "document", id, "rejected", note, rid);
    await audit(tx, u, "reject", "document", id, { ...doc, note }, rid);
    return { ...doc, rejected: true };
  });
}

/** POST expense-clearance.reject {clearance_id, note} — ขั้น Owner ตรวจเคลียร์ (ผู้อนุมัติ) หรือขั้นผู้ตรวจสุดท้าย (ผู้ตรวจ) */
export async function rejectClearance(body: Record<string, unknown>, u: User, rid: string) {
  const id = uuid(body.clearance_id, "รายการเคลียร์")!, note = reason(body);
  return await db().begin(async (tx: Tx) => {
    const [c] = await tx`select c.*, d.created_by, d.status as doc_status, d.document_number from finance.expense_clearances c
      join finance.documents d on d.id = c.document_id where c.id = ${id}::uuid and c.company_id = ${u.companyId}::uuid for update of c, d`;
    if (!c) fail(404, "ไม่พบรายการเคลียร์");
    // ขั้น 1 ตรวจเคลียร์ = Finance Controller (หรือ Owner) · ขั้น 2 ปิดงาน = Owner (director-flow.ts)
    if (c.status === "pending_owner_review") await needClearanceChecker(tx, u, [c.submitted_by]);
    else if (c.status === "owner_approved") {
      needOwner(u);
      if (closeBlocked(u, c)) fail(403, "ผู้สร้าง หรือผู้ส่งเคลียร์ ไม่สามารถปิดงานรายการเดียวกัน");
    } else fail(409, "ไม่อนุมัติได้เฉพาะรายการที่รอตรวจเคลียร์ หรือรอ Owner ปิดงาน");
    if (c.doc_status !== "approved") fail(409, "สถานะเอกสารเบิกไม่ถูกต้อง");
    const stage = c.status === "pending_owner_review" ? "owner" : "verifier";
    const [out] = await tx`update finance.expense_clearances set status = 'rejected', returned_stage = ${stage}, returned_by = ${u.actorRef}, returned_at = now(),
      return_note = ${note}, updated_at = now() where id = ${id}::uuid returning id, status`;
    await tx`update finance.documents set status = 'voided', voided_by = ${u.actorRef}, void_reason = ${REJECT_PREFIX + note} where id = ${c.document_id}::uuid`;
    const certs = await tx`update finance.wht_certificates set status = 'voided', void_reason = ${"ยกเลิกอัตโนมัติ — คำขอเบิกไม่อนุมัติ: " + note}, voided_by = ${u.actorRef},
      voided_at = now(), updated_at = now() where company_id = ${u.companyId}::uuid and document_id = ${c.document_id}::uuid and status = 'active' returning cert_number`;
    await approvalEvent(tx, u, "expense_clearance", id, "rejected", note, rid);
    await approvalEvent(tx, u, "document", c.document_id, "rejected", note, rid);
    await audit(tx, u, "reject", "expense_clearance", id, { ...out, document: c.document_number, stage, note, wht_voided: certs.map((x: Record<string, unknown>) => x.cert_number) }, rid);
    return { ...out, document_number: c.document_number, wht_voided: certs.length, refund_due: Number(c.actual_paid_amount || 0) };
  });
}

/** POST journal.reject-final {journal_id, note} — สมุดรายวันที่รออนุมัติ (ไม่ใช่ "ตีกลับเป็นร่าง") */
export async function rejectJournalFinal(body: Record<string, unknown>, u: User, rid: string) {
  need(u, "approve");
  const id = uuid(body.journal_id, "สมุดรายวัน")!, note = reason(body);
  return await db().begin(async (tx: Tx) => {
    const [je] = await tx`select id, status, journal_number from finance.journal_entries where id = ${id}::uuid and company_id = ${u.companyId}::uuid for update`;
    if (!je) fail(404, "ไม่พบสมุดรายวัน");
    if (je.status !== "pending_review") fail(409, "ไม่อนุมัติได้เฉพาะรายการที่รออนุมัติ");
    const [out] = await tx`update finance.journal_entries set status = 'rejected', review_note = ${REJECT_PREFIX + note} where id = ${id}::uuid returning id, journal_number, status`;
    await approvalEvent(tx, u, "journal", id, "rejected", note, rid);
    await audit(tx, u, "reject", "journal", id, { ...out, note }, rid);
    return out;
  });
}

/** POST tax.reject {filing_id, note} — แบบภาษีที่รอตรวจ · จัดทำใหม่ในงวดเดียวกันได้ */
export async function rejectFiling(body: Record<string, unknown>, u: User, rid: string) {
  need(u, "approve");
  const id = uuid(body.filing_id, "แบบภาษี")!, note = reason(body);
  return await db().begin(async (tx: Tx) => {
    const [f] = await tx`select id, status, form_code, tax_period from finance.tax_filings where id = ${id}::uuid and company_id = ${u.companyId}::uuid for update`;
    if (!f) fail(404, "ไม่พบแบบภาษี");
    if (f.status !== "review") fail(409, "ไม่อนุมัติได้เฉพาะแบบที่รอตรวจ");
    const [out] = await tx`update finance.tax_filings set status = 'rejected', notes = ${REJECT_PREFIX + note}, updated_at = now() where id = ${id}::uuid returning id, status`;
    await approvalEvent(tx, u, "tax_filing", id, "rejected", note, rid);
    await audit(tx, u, "reject", "tax_filing", id, { ...out, form: f.form_code, period: f.tax_period, note }, rid);
    return out;
  });
}
