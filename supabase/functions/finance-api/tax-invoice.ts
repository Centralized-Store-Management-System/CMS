// ใบกำกับภาษีของเอกสารรายจ่าย (14 ธ.ค. 2569 · เจ้าของร้าน)
// ผู้เบิกเลือกชนิดใบกำกับ + เลขที่ + วันที่ ตอนเคลียร์ (กันลืม) · Owner / ผู้อนุมัติ / ฝ่ายบัญชี ตรวจแล้วแก้ให้ได้จนกว่าจะปิดงาน
// กติกาลงบัญชี: ใบกำกับเต็มรูปเท่านั้นที่แยก VAT เป็นภาษีซื้อ (1150) · อย่างย่อ / ไม่มีใบกำกับ = VAT รวมเป็นค่าใช้จ่ายเต็มจำนวน
import { audit, date, db, fail, num, oneOf, text, todayBangkok, Tx, uuid } from "./util.ts";
import { CAN, User } from "./auth.ts";
import { EXPENSE_DOCS } from "./posting.ts";

export const TAX_INVOICE_TYPES = ["full", "abbreviated", "none"] as const;
export type TaxInvoiceType = typeof TAX_INVOICE_TYPES[number];
export const TAX_INVOICE_LABEL: Record<TaxInvoiceType, string> = {
  full: "ใบกำกับภาษีเต็มรูป", abbreviated: "ใบกำกับภาษีอย่างย่อ", none: "ไม่มีใบกำกับภาษี",
};

export type TaxInvoice = { type: TaxInvoiceType | null; no: string | null; date: string | null };

/** อ่านค่าจาก body · required = ต้องระบุชนิด + เต็มรูปต้องมีเลขที่และวันที่ (ส่งเคลียร์ / ผู้ตรวจแก้)
 * required = false (บันทึกร่าง) = เก็บเท่าที่กรอก ยังไม่บังคับ แต่ค่าที่กรอกต้องถูกรูปแบบ */
export function parseTaxInvoice(body: Record<string, unknown>, required: boolean, today = todayBangkok()): TaxInvoice {
  const raw = text(body.tax_invoice_type, 20);
  if (!raw) {
    if (required) fail(400, "กรุณาเลือกชนิดใบกำกับภาษี (เต็มรูป / อย่างย่อ / ไม่มี)");
    return { type: null, no: null, date: null };
  }
  const type = oneOf(raw, TAX_INVOICE_TYPES, "ชนิดใบกำกับภาษี") as TaxInvoiceType;
  if (type !== "full") return { type, no: null, date: null };
  const no = text(body.tax_invoice_no, 40) || null;
  if (!no && required) fail(400, "ใบกำกับภาษีเต็มรูป: กรุณากรอกเลขที่ใบกำกับภาษี");
  const rawDate = text(body.tax_invoice_date, 10);
  if (!rawDate && required) fail(400, "ใบกำกับภาษีเต็มรูป: กรุณาระบุวันที่ใบกำกับภาษี");
  const d = rawDate ? date(rawDate, "วันที่ใบกำกับภาษี") : null;
  if (d && d > today) fail(400, "วันที่ใบกำกับภาษีต้องไม่เกินวันนี้");
  return { type, no, date: d };
}

/** ภาษีซื้อของเอกสารนี้ขอคืนได้หรือไม่
 * strict (ปิดงานเคลียร์) = ต้องเป็นใบกำกับเต็มรูปเท่านั้น
 * ไม่ strict (บิลผู้ขายที่ลงบัญชีตรง) = ยังไม่ระบุถือแบบเดิม (ขอคืน) · อย่างย่อ / ไม่มี = ไม่ขอคืน */
export function claimsInputVat(vatRegistered: boolean, vat: number, type: unknown, strict: boolean) {
  if (!vatRegistered || !(num(vat) > 0)) return false;
  if (type === "full") return true;
  if (type === "abbreviated" || type === "none") return false;
  return !strict;
}

/** เขียนลงเอกสาร (ใช้ใน transaction ของผู้เรียก) */
export async function writeTaxInvoice(tx: Tx, docId: string, t: TaxInvoice, actor: string) {
  await tx`update finance.documents set tax_invoice_type = ${t.type}, tax_invoice_no = ${t.no}, tax_invoice_date = ${t.date}::date,
    tax_invoice_by = ${actor}, tax_invoice_at = now() where id = ${docId}::uuid`;
}

const REVIEW_STAGES = ["pending_owner_review", "owner_approved", "draft", "returned"];

/** Owner / ผู้อนุมัติ / ฝ่ายบัญชี ตรวจแล้วแก้ชนิด–เลขที่–วันที่ใบกำกับ ก่อนปิดงาน */
export async function setTaxInvoice(body: Record<string, unknown>, u: User, rid: string) {
  if (!(CAN.write as readonly string[]).includes(u.role)) fail(403, "แก้ข้อมูลใบกำกับภาษีได้เฉพาะ Owner ผู้อนุมัติ และฝ่ายบัญชี (ผู้เบิกแก้ในฟอร์มเคลียร์)");
  const id = uuid(body.document_id, "เอกสารเบิก")!;
  const t = parseTaxInvoice(body, true);
  return await db().begin(async (tx: Tx) => {
    const [d] = await tx`select id, document_type, document_number, status, vat_total, tax_invoice_type, tax_invoice_no, tax_invoice_date
      from finance.documents where id = ${id}::uuid and company_id = ${u.companyId}::uuid for update`;
    if (!d) fail(404, "ไม่พบเอกสารเบิก");
    if (!EXPENSE_DOCS.includes(d.document_type)) fail(400, "เอกสารนี้ไม่ใช่เอกสารรายจ่าย");
    if (!(num(d.vat_total) > 0)) fail(409, "เอกสารนี้ไม่มี VAT — ไม่ต้องระบุใบกำกับภาษี");
    if (d.status !== "approved") fail(409, d.status === "posted" ? "ปิดงานและลงบัญชีแล้ว แก้ข้อมูลใบกำกับไม่ได้" : "แก้ได้หลัง Owner อนุมัติคำขอเบิก และก่อนปิดงาน");
    const [c] = await tx`select status from finance.expense_clearances where document_id = ${id}::uuid`;
    if (c && !REVIEW_STAGES.includes(c.status)) fail(409, "รายการนี้ปิดงานแล้ว");
    await writeTaxInvoice(tx, id, t, u.actorRef);
    const before = { type: d.tax_invoice_type, no: d.tax_invoice_no, date: d.tax_invoice_date };
    await audit(tx, u, "set_tax_invoice", "document", id, { document_number: d.document_number, before, after: t }, rid);
    return { document_id: id, tax_invoice_type: t.type, tax_invoice_no: t.no, tax_invoice_date: t.date };
  });
}
