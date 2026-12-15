// ใบกำกับภาษีของเอกสารรายจ่าย (14 ธ.ค. 2569 · เจ้าของร้าน)
// ผู้เบิกเลือกชนิดใบกำกับ + เลขที่ + วันที่ + ข้อมูลผู้ขาย ตอนเคลียร์ (กันลืม) · Owner / ผู้อนุมัติ / ฝ่ายบัญชี ตรวจแล้วแก้ให้ได้จนกว่าจะปิดงาน
// กติกาลงบัญชี: ใบกำกับเต็มรูปเท่านั้นที่แยก VAT เป็นภาษีซื้อ (1150) · อย่างย่อ / ไม่มีใบกำกับ = VAT รวมเป็นค่าใช้จ่ายเต็มจำนวน
// ตอนขอเบิกไม่ได้ติ๊ก VAT แต่ได้ใบกำกับเต็มรูปมา → แยก VAT ออกจากยอดเดิม (ยอดที่จ่ายเท่าเดิม) ตามอัตราใน company_tax_profiles
import { audit, date, db, fail, num, oneOf, round2, text, todayBangkok, Tx, uuid } from "./util.ts";
import { CAN, User } from "./auth.ts";
import { EXPENSE_DOCS } from "./posting.ts";

export const TAX_INVOICE_TYPES = ["full", "abbreviated", "none"] as const;
export type TaxInvoiceType = typeof TAX_INVOICE_TYPES[number];
export const TAX_INVOICE_LABEL: Record<TaxInvoiceType, string> = {
  full: "ใบกำกับภาษีเต็มรูป", abbreviated: "ใบกำกับภาษีอย่างย่อ", none: "ไม่มีใบกำกับภาษี",
};

export type TaxInvoice = { type: TaxInvoiceType | null; no: string | null; date: string | null };
export type Vendor = { name: string; taxId: string; branch: string; address: string | null };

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

/** ผู้ขายตามใบกำกับเต็มรูป: ชื่อ · เลขผู้เสียภาษี 13 หลัก · สำนักงานใหญ่ (00000) / สาขา 5 หลัก · ที่อยู่ (ไม่บังคับ)
 * required = false (ร่าง) → ไม่กรอกเลยได้ · กรอกแล้วต้องถูกรูปแบบ */
export function parseVendor(body: Record<string, unknown>, required: boolean): Vendor | null {
  const name = text(body.vendor_name, 200);
  const taxId = String(body.vendor_tax_id ?? "").replace(/[\s-]/g, "").slice(0, 20);
  if (!name && !taxId) {
    if (required) fail(400, "ใบกำกับภาษีเต็มรูป: กรอกชื่อและเลขประจำตัวผู้เสียภาษีของผู้ขาย");
    return null;
  }
  if (!name) fail(400, "กรุณากรอกชื่อผู้ขาย (ตามใบกำกับภาษี)");
  if (!/^\d{13}$/.test(taxId)) fail(400, "เลขประจำตัวผู้เสียภาษีของผู้ขายต้องเป็นตัวเลข 13 หลัก");
  const branch = text(body.vendor_branch, 5) || "00000";
  if (!/^\d{5}$/.test(branch)) fail(400, "สาขาของผู้ขายต้องเป็นเลข 5 หลัก (สำนักงานใหญ่ = 00000)");
  return { name, taxId, branch, address: text(body.vendor_address, 300) || null };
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

/** แยก VAT ออกจากยอดรวม (ยอดรวมเดิมไม่เปลี่ยน) · คืนบรรทัดใหม่ + ยอดเอกสาร — ใช้ทั้งเซิร์ฟเวอร์และชุดทดสอบ */
export function splitVat(lines: { gross: number; wht_rate: number }[], rate: number) {
  const out = lines.map(l => {
    const base = round2(l.gross * 100 / (100 + rate)), vat = round2(l.gross - base), wht = round2(base * num(l.wht_rate) / 100);
    return { base, vat, wht };
  });
  const subtotal = round2(out.reduce((a, x) => a + x.base, 0)), vat = round2(out.reduce((a, x) => a + x.vat, 0)), wht = round2(out.reduce((a, x) => a + x.wht, 0));
  return { lines: out, subtotal, vat, wht, grand: round2(subtotal + vat - wht) };
}

/** อัตรา VAT ของบริษัท ณ วันนี้ (company_tax_profiles) · ยังไม่ตั้ง = 7% ตามอัตราที่หน้าขอเบิกใช้อยู่ */
export async function vatRateOf(tx: Tx, u: User) {
  const today = todayBangkok();
  const [p] = await tx`select default_vat_rate from finance.company_tax_profiles where company_id = ${u.companyId}::uuid
    and (effective_from is null or effective_from <= ${today}::date) and (effective_to is null or effective_to >= ${today}::date)
    order by effective_from desc nulls last limit 1`;
  const r = p ? num(p.default_vat_rate) : 7;
  return r > 0 && r < 30 ? r : 7;
}

/** ตอนขอเบิกไม่ได้ติ๊ก VAT แต่ได้ใบกำกับเต็มรูป → แยก VAT ออกจากยอดเดิม · มี VAT อยู่แล้ว = ไม่ทำอะไร */
export async function ensureVatSplit(tx: Tx, u: User, docId: string) {
  const [d] = await tx`select vat_total, wht_total, subtotal, grand_total from finance.documents where id = ${docId}::uuid for update`;
  if (num(d.vat_total) > 0) return null;
  if (!u.vatRegistered) fail(409, "บริษัทยังไม่ได้จดทะเบียน VAT — ขอคืนภาษีซื้อไม่ได้ ให้เลือก \"ไม่มีใบกำกับภาษี\"");
  if (num(d.wht_total) > 0) {
    const [w] = await tx`select cert_number from finance.wht_certificates where document_id = ${docId}::uuid and status = 'active' limit 1`;
    if (w) fail(409, `มีหนังสือรับรองหัก ณ ที่จ่าย ${w.cert_number} คำนวณจากยอดรวม — ยกเลิกหนังสือก่อน แล้วออกใหม่หลังแยก VAT`);
  }
  const rate = await vatRateOf(tx, u);
  const rows = await tx`select id, line_total, vat_amount, wht_rate from finance.document_lines where document_id = ${docId}::uuid order by line_no`;
  const s = splitVat(rows.map((l: Record<string, unknown>) => ({ gross: round2(num(l.line_total) + num(l.vat_amount)), wht_rate: num(l.wht_rate) })), rate);
  for (let i = 0; i < rows.length; i++) {
    await tx`update finance.document_lines set line_total = ${s.lines[i].base}, vat_rate = ${rate}, vat_amount = ${s.lines[i].vat}, wht_amount = ${s.lines[i].wht}
      where id = ${rows[i].id}::uuid`;
  }
  await tx`update finance.documents set subtotal = ${s.subtotal}, vat_total = ${s.vat}, wht_total = ${s.wht}, grand_total = ${s.grand} where id = ${docId}::uuid`;
  return { rate, before: { subtotal: num(d.subtotal), vat: 0, wht: num(d.wht_total), grand: num(d.grand_total) }, after: { subtotal: s.subtotal, vat: s.vat, wht: s.wht, grand: s.grand } };
}

/** หา/สร้างผู้ขายจากเลขผู้เสียภาษี + สาขา (ข้อมูลเดิมของคู่ค้าที่มีอยู่แล้วไม่ถูกเขียนทับ ยกเว้นที่อยู่ที่ยังว่าง) · คืน partner id */
export async function findVendor(tx: Tx, u: User, v: Vendor, rid: string) {
  let [p] = await tx`select id, address from finance.partners where company_id = ${u.companyId}::uuid and tax_id = ${v.taxId}
    and coalesce(nullif(branch_number, ''), '00000') = ${v.branch} order by is_active desc, created_at limit 1`;
  if (p) {
    if (v.address && !(p.address && p.address.text)) await tx`update finance.partners set address = ${tx.json({ text: v.address })} where id = ${p.id}::uuid`;
  } else {
    [p] = await tx`insert into finance.partners (company_id, partner_type, display_name, legal_name, tax_id, branch_number, address, default_wht_type)
      values (${u.companyId}::uuid, 'vendor', ${v.name}, ${v.name}, ${v.taxId}, ${v.branch}, ${tx.json({ text: v.address || "" })}, ${v.taxId.startsWith("0") ? "pnd53" : "pnd3"})
      returning id, display_name`;
    await audit(tx, u, "create", "partner", p.id, { display_name: v.name, tax_id: v.taxId, branch_number: v.branch, via: "tax_invoice" }, rid);
  }
  return String(p.id);
}

/** ผูกผู้ขายกับเอกสาร (ใบกำกับใบเดียวของเอกสาร) */
export async function linkVendor(tx: Tx, u: User, docId: string, v: Vendor, rid: string) {
  const id = await findVendor(tx, u, v, rid);
  await tx`update finance.documents set partner_id = ${id}::uuid where id = ${docId}::uuid`;
  return id;
}

/** เขียนลงเอกสาร (ใช้ใน transaction ของผู้เรียก) */
export async function writeTaxInvoice(tx: Tx, docId: string, t: TaxInvoice, actor: string) {
  await tx`update finance.documents set tax_invoice_type = ${t.type}, tax_invoice_no = ${t.no}, tax_invoice_date = ${t.date}::date,
    tax_invoice_by = ${actor}, tax_invoice_at = now() where id = ${docId}::uuid`;
}

/** บันทึกใบกำกับ + ผู้ขาย + แยก VAT (ถ้าต้อง) ในครั้งเดียว
 * required = ต้องเลือกชนิด (เอกสารมี VAT ตอนส่ง / ผู้ตรวจแก้) · submitting = ส่งจริง (ไม่ใช่ร่าง) → เลือกเต็มรูปแล้วต้องกรอกครบเสมอ */
export async function applyTaxInvoice(tx: Tx, u: User, docId: string, body: Record<string, unknown>, required: boolean, rid: string, submitting = required) {
  let t = parseTaxInvoice(body, required);
  if (t.type === "full" && submitting && !required) t = parseTaxInvoice(body, true);
  if (!t.type) return { tax: t, split: null, vendor: null };
  const vendor = t.type === "full" ? parseVendor(body, submitting) : null;
  const split = t.type === "full" ? await ensureVatSplit(tx, u, docId) : null;
  const vendorId = vendor ? await linkVendor(tx, u, docId, vendor, rid) : null;
  await writeTaxInvoice(tx, docId, t, u.actorRef);
  return { tax: t, split, vendor: vendorId };
}

const REVIEW_STAGES = ["pending_owner_review", "owner_approved", "draft", "returned"];

/** Owner / ผู้อนุมัติ / ฝ่ายบัญชี ตรวจแล้วแก้ชนิด–เลขที่–วันที่ใบกำกับ + ผู้ขาย ก่อนปิดงาน */
export async function setTaxInvoice(body: Record<string, unknown>, u: User, rid: string) {
  if (!(CAN.write as readonly string[]).includes(u.role) && u.role !== "verifier") fail(403, "แก้ข้อมูลใบกำกับภาษีได้เฉพาะ Owner ผู้อนุมัติ และฝ่ายบัญชี (ผู้เบิกแก้ในฟอร์มเคลียร์)");
  if (!u.vatRegistered) fail(409, "บริษัทยังไม่ได้จดทะเบียน VAT — ไม่ต้องระบุใบกำกับภาษี");
  const id = uuid(body.document_id, "เอกสารเบิก")!;
  return await db().begin(async (tx: Tx) => {
    const [d] = await tx`select id, document_type, document_number, status, vat_total, partner_id, tax_invoice_type, tax_invoice_no, tax_invoice_date
      from finance.documents where id = ${id}::uuid and company_id = ${u.companyId}::uuid for update`;
    if (!d) fail(404, "ไม่พบเอกสารเบิก");
    if (!EXPENSE_DOCS.includes(d.document_type)) fail(400, "เอกสารนี้ไม่ใช่เอกสารรายจ่าย");
    if (d.status !== "approved") fail(409, d.status === "posted" ? "ปิดงานและลงบัญชีแล้ว แก้ข้อมูลใบกำกับไม่ได้" : "แก้ได้หลัง Owner อนุมัติคำขอเบิก และก่อนปิดงาน");
    const [c] = await tx`select status from finance.expense_clearances where document_id = ${id}::uuid`;
    if (c && !REVIEW_STAGES.includes(c.status)) fail(409, "รายการนี้ปิดงานแล้ว");
    const r = await applyTaxInvoice(tx, u, id, body, true, rid);
    const before = { type: d.tax_invoice_type, no: d.tax_invoice_no, date: d.tax_invoice_date, partner_id: d.partner_id, vat_total: num(d.vat_total) };
    await audit(tx, u, "set_tax_invoice", "document", id, { document_number: d.document_number, after: r }, rid, before);
    return { document_id: id, tax_invoice_type: r.tax.type, tax_invoice_no: r.tax.no, tax_invoice_date: r.tax.date, vat_split: r.split, partner_id: r.vendor };
  });
}
