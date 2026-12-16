// เรียกคืน (16 ธ.ค. 2569 · เจ้าของร้าน): ผู้เบิกดึงคำขอ / เคลียร์ ที่ส่งไปแล้วกลับมาแก้เอง ไม่ต้องรอผู้อนุมัติส่งกลับหรือไม่อนุมัติ
//  - คำขอ: รอ Owner อนุมัติ (pending_review) → ร่าง (draft)
//  - เคลียร์: รอ Finance Controller ตรวจ (pending_owner_review) → ร่าง (draft) · ตรวจผ่านแล้ว (รอ Owner ปิดงาน) เรียกคืนไม่ได้
//  - ทำได้เฉพาะผู้สร้าง / ผู้ส่ง หรือ Manager สาขาเดียวกัน · หมายเหตุไม่บังคับ
import { approvalEvent, audit, db, fail, opt, Tx, uuid } from "./util.ts";
import { User } from "./auth.ts";
import { canManage } from "./expense-clearances.ts";
import { EXPENSE_DOCS } from "./posting.ts";

/** คนเรียกคืนได้: ผู้ส่ง หรือคนที่จัดการเรื่องนี้ได้ (ผู้สร้าง / Manager สาขาเดียวกัน · canManage) */
async function needRecall(tx: Tx, u: User, creator: string, submitter: string | null | undefined, branch?: string | null) {
  if (submitter && submitter === u.actorRef) return;
  await canManage(tx, u, creator, branch);
}

/** POST document.recall {document_id, note?} */
export async function recallDocument(body: Record<string, unknown>, u: User, rid: string) {
  const id = uuid(body.document_id, "รหัสเอกสาร")!;
  return await db().begin(async (tx: Tx) => {
    const [r] = await tx`select id, status, document_number, document_type, created_by, submitted_by, branch_code from finance.documents
      where id = ${id}::uuid and company_id = ${u.companyId}::uuid for update`;
    if (!r) fail(404, "ไม่พบเอกสาร");
    if (u.role === "viewer" && !EXPENSE_DOCS.includes(r.document_type)) fail(403, "HR Controller เรียกคืนได้เฉพาะคำขอเบิก/เดินทางของตนเอง");
    if (r.status !== "pending_review") fail(409, "เรียกคืนได้เฉพาะคำขอที่รออนุมัติ (อนุมัติแล้วเรียกคืนไม่ได้)");
    await needRecall(tx, u, r.created_by, r.submitted_by, r.branch_code);
    const [doc] = await tx`update finance.documents set status = 'draft' where id = ${id}::uuid returning id, document_number, status`;
    await approvalEvent(tx, u, "document", id, "recalled", opt(body.note, 500), rid);
    await audit(tx, u, "recall", "document", id, doc, rid);
    return { ...doc, next_step: "requester_edit" };
  });
}

/** POST expense-clearance.recall {clearance_id, note?} */
export async function recallClearance(body: Record<string, unknown>, u: User, rid: string) {
  const id = uuid(body.clearance_id, "รายการเคลียร์")!;
  return await db().begin(async (tx: Tx) => {
    const [c] = await tx`select c.id, c.status, c.submitted_by, d.created_by, d.branch_code, d.document_number, d.document_type from finance.expense_clearances c
      join finance.documents d on d.id = c.document_id where c.id = ${id}::uuid and c.company_id = ${u.companyId}::uuid for update of c`;
    if (!c) fail(404, "ไม่พบรายการเคลียร์");
    if (u.role === "viewer" && !EXPENSE_DOCS.includes(c.document_type)) fail(403, "HR Controller เรียกคืนได้เฉพาะรายการเคลียร์ค่าใช้จ่ายของตนเอง");
    if (c.status !== "pending_owner_review") fail(409, "เรียกคืนได้เฉพาะเคลียร์ที่ยังรอตรวจ (ตรวจผ่านแล้วเรียกคืนไม่ได้)");
    await needRecall(tx, u, c.created_by, c.submitted_by, c.branch_code);
    const [out] = await tx`update finance.expense_clearances set status = 'draft', updated_at = now() where id = ${id}::uuid returning id, status`;
    await approvalEvent(tx, u, "expense_clearance", id, "recalled", opt(body.note, 500), rid);
    await audit(tx, u, "recall_expense_clearance", "expense_clearance", id, { ...out, document_number: c.document_number }, rid);
    return { ...out, next_step: "requester_edit" };
  });
}
