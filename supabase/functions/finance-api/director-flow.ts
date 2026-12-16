// ลำดับอนุมัติคำขอเบิก–เคลียร์ (เจ้าของร้านกำหนด 16 ธ.ค. 2569 · แทนแบบ 15 ธ.ค.):
//   Staff / Manager ขอเบิก (ทั่วไป / เดินทาง) → Owner อนุมัติ → จ่ายเงิน + เคลียร์ → Finance Controller ตรวจเคลียร์ → Owner ปิดงาน (ลงบัญชี → P&L)
//   คำขอไม่ผ่าน Finance Controller แล้ว (เลิกขั้น "เห็นชอบ" · document.endorse ตอบ 409)
// Finance Controller = บทบาท Finance "verifier" (ตำแหน่ง DIR_FIN) · Owner อนุมัติแทนได้ทุกขั้น (เช่น ยังไม่มีคนนั่งตำแหน่ง)
// กติกาอยู่ที่ไฟล์นี้จุดเดียว — documents.ts / expense-clearances.ts / reject.ts / expense-flow.ts เรียกใช้
import { approvalEvent, audit, db, fail, opt, Tx, uuid } from "./util.ts";
import { CAN, makerChecker, User } from "./auth.ts";
import { EXPENSE_DOCS } from "./posting.ts";

const canApprove = (u: User) => (CAN.approve as readonly string[]).includes(u.role);
export const isFinDir = (u: User) => u.role === "verifier";

/** ขั้นที่ 1 (เห็นชอบคำขอ / ตรวจเคลียร์ / ส่งกลับ / ไม่อนุมัติ): Finance Controller หรือ Owner (อนุมัติแทน) */
export function needDirOrApprove(u: User) {
  if (!isFinDir(u) && !canApprove(u)) fail(403, "สิทธิ์ของคุณไม่พอ — ต้องเป็น Finance Controller หรือ Owner");
}
/** ขั้นตรวจเคลียร์ (ขั้น 4): มี Finance Controller ใช้งานอยู่ = Controller เท่านั้น (Owner กดแทนไม่ได้ · 16 ธ.ค. 2569 เจ้าของร้าน)
 * ไม่มี Controller ในระบบ = Owner / ผู้อนุมัติทำแทนได้เหมือนเดิม (งานไม่ค้าง) */
export async function needClearanceChecker(tx: Tx, u: User, makers: Array<string | null | undefined> = []) {
  needDirOrApprove(u);
  // Controller เป็นผู้ส่งเคลียร์เอง (ตรวจเรื่องตัวเองไม่ได้) → ข้ามไป Owner ตรวจแทน (16 ธ.ค. 2569 · เจ้าของร้าน)
  if (!isFinDir(u) && otherFinDir(await finDirRefs(tx, u.companyId), makers)) fail(403, "ขั้นตรวจเคลียร์เป็นของ Finance Controller — รอ Controller ตรวจก่อน แล้ว Owner ปิดงาน");
}
/** ขั้นที่ 2 (อนุมัติคำขอ / ปิดงานเคลียร์): Owner (ผู้อนุมัติ) เท่านั้น */
export function needOwner(u: User) {
  if (!canApprove(u)) fail(403, "ขั้นนี้ Owner เป็นผู้อนุมัติ");
}
/** Finance Controller ทำได้เฉพาะเอกสารเบิกค่าใช้จ่าย (บิล/เอกสารอื่นยังเป็นของ Owner) */
export function dirOnlyExpense(u: User, docType: string) {
  if (isFinDir(u) && !EXPENSE_DOCS.includes(docType)) fail(403, "Finance Controller ทำรายการนี้ได้เฉพาะคำขอเบิกค่าใช้จ่าย");
}
/** คนห้ามปิดงาน: ผู้สร้าง / ผู้ส่งเคลียร์ (Owner ตรวจขั้น 1 เองแล้วปิดงานได้ = อนุมัติแทน) */
export function closeBlocked(u: User, c: { created_by?: string | null; submitted_by?: string | null }) {
  return [c.created_by, c.submitted_by].filter(Boolean).includes(u.actorRef) && !(u.role === "owner" && u.allowSelfApproval);
}

/** SQL: คำขอนี้ Finance Controller เห็นชอบแล้ว (หลังการส่งขออนุมัติครั้งล่าสุด) */
export const ENDORSED_SQL = `exists (select 1 from finance.approval_events x where x.company_id = d.company_id and x.entity_type = 'document' and x.entity_id = d.id
  and x.action = 'director_endorsed' and x.created_at > coalesce((select max(s.created_at) from finance.approval_events s where s.company_id = d.company_id
  and s.entity_type = 'document' and s.entity_id = d.id and s.action = 'submitted'), '-infinity'::timestamptz))`;

export async function isEndorsed(tx: Tx, companyId: string, docId: string) {
  const [r] = await tx.unsafe(`select ${ENDORSED_SQL} as ok from finance.documents d where d.id = $1::uuid and d.company_id = $2::uuid`, [docId, companyId] as never[]);
  return !!(r && r.ok);
}
/** รหัสผู้ใช้ Finance Controller ที่ใช้งานอยู่ทั้งหมด */
export async function finDirRefs(tx: Tx, companyId: string): Promise<string[]> {
  const rows = await tx`select cms_actor_ref from finance.user_roles where company_id = ${companyId}::uuid and role_code = 'verifier' and is_active`;
  return rows.map((r: { cms_actor_ref: string }) => r.cms_actor_ref);
}
/** มี Controller คนอื่น (ไม่ใช่ผู้สร้าง/ผู้ส่งเรื่องนี้) ที่ตรวจได้ไหม — ไม่มี = Owner ทำแทน */
export function otherFinDir(dirs: string[], makers: Array<string | null | undefined> = []) {
  return dirs.some(d => !makers.includes(d));
}
/** มี Finance Controller ที่ใช้งานอยู่ไหม (ไม่มี = Owner ทำทุกขั้น) */
export async function hasFinDir(tx: Tx, companyId: string) {
  const [r] = await tx`select exists (select 1 from finance.user_roles where company_id = ${companyId}::uuid and role_code = 'verifier' and is_active) as ok`;
  return !!(r && r.ok);
}

/** POST document.endorse — เลิกใช้ 16 ธ.ค. 2569 (คำขอเบิกไป Owner โดยตรง) · เก็บ route ไว้ให้หน้าเว็บรุ่นเก่าได้ข้อความชัดเจน */
export const ENDORSE_RETIRED = true;
export async function endorseDocument(body: Record<string, unknown>, u: User, rid: string) {
  if (ENDORSE_RETIRED) fail(409, "คำขอเบิกส่งให้ Owner อนุมัติโดยตรงแล้ว — Finance Controller ตรวจตอนเคลียร์");
  if (!isFinDir(u)) fail(403, "เห็นชอบคำขอได้เฉพาะ Finance Controller");
  const id = uuid(body.document_id, "รหัสเอกสาร")!;
  return await db().begin(async (tx: Tx) => {
    const [doc] = await tx`select id, status, document_type, document_number, created_by from finance.documents
      where id = ${id}::uuid and company_id = ${u.companyId}::uuid for update`;
    if (!doc) fail(404, "ไม่พบเอกสาร");
    if (doc.status !== "pending_review") fail(409, "เห็นชอบได้เฉพาะคำขอที่รออนุมัติ");
    dirOnlyExpense(u, doc.document_type);
    makerChecker(u, doc.created_by);
    if (await isEndorsed(tx, u.companyId, id)) fail(409, "เห็นชอบไปแล้ว — รอ Owner อนุมัติ");
    await approvalEvent(tx, u, "document", id, "director_endorsed", opt(body.note, 500), rid);
    await audit(tx, u, "endorse_expense_request", "document", id, { document_number: doc.document_number }, rid);
    return { id, document_number: doc.document_number, status: doc.status, next_step: "owner_approval" };
  });
}
