// ใบเสร็จหลายใบในการเคลียร์ 1 ครั้ง (15 ธ.ค. 2569 · เจ้าของร้าน)
// ผู้เบิกเพิ่มใบเสร็จทีละใบ (1 ใบ = 1 แถว): ชนิด (เต็มรูป / อย่างย่อ / ไม่มี) · ร้าน · ยอดรวมตามใบ · รหัสค่าใช้จ่าย · รูปใบเสร็จ
//   เต็มรูป = + เลขที่/วันที่ใบกำกับ · เลขผู้เสียภาษี 13 หลัก · สำนักงานใหญ่/สาขา → แยก VAT เป็นภาษีซื้อ (ถ้าบริษัทจด VAT และยังไม่เกินกำหนดขอคืน)
//   อย่างย่อ / ไม่มี / เต็มรูปที่เกินกำหนด = ยอดรวมทั้งใบเป็นค่าใช้จ่าย
// ค่าใช้จ่ายจริงของการเคลียร์ = ผลรวมใบเสร็จ (เซิร์ฟเวอร์คิดเอง) · ปิดงาน = ลงบัญชีแยกตามรหัสของแต่ละใบ (เข้า P&L ตามหมวด)
// รายงานภาษีซื้อแสดงทีละใบ (tax.ts ขยายจาก tax_transactions ของเอกสาร) · ใช้เฉพาะเอกสารที่ไม่มีหัก ณ ที่จ่าย (มีหัก = ใบกำกับใบเดียวแบบเดิม)
import { audit, date, db, fail, money, num, oneOf, round2, text, todayBangkok, Tx, uuid } from "./util.ts";
import { User } from "./auth.ts";
import { TAX_INVOICE_TYPES, findVendor, parseVendor, vatRateOf } from "./tax-invoice.ts";

export const MAX_RECEIPTS = 50;
export type Receipt = {
  line_no: number; receipt_type: string; vendor_name: string; vendor_tax_id: string | null; vendor_branch: string | null; vendor_address: string | null;
  tax_invoice_no: string | null; receipt_date: string | null; amount: number; account_code: string; file_id: string | null;
  claimable: boolean; base: number; vat: number; vat_rate: number;
};

/** เดือนที่ห่างกัน (ใบกำกับ → งวดที่ขอคืน) · ขอคืนได้ในเดือนของใบกำกับ หรือภายใน N เดือนถัดไป */
export function monthsBetween(from: string, to: string) {
  const [y1, m1] = from.slice(0, 7).split("-").map(Number), [y2, m2] = to.slice(0, 7).split("-").map(Number);
  return (y2 - y1) * 12 + (m2 - m1);
}

/** อ่าน + ตรวจรายการใบเสร็จ · submit = ส่งจริง (เต็มรูปต้องกรอกครบ) · คืนรายการพร้อม base / vat ที่คำนวณแล้ว */
export function parseReceipts(raw: unknown, opt: { submit: boolean; vatRegistered: boolean; vatRate: number; claimMonths: number; period: string; today?: string; needAddress?: boolean }) {
  if (!Array.isArray(raw)) return null;
  if (raw.length > MAX_RECEIPTS) fail(400, `ใบเสร็จได้ไม่เกิน ${MAX_RECEIPTS} ใบต่อการเคลียร์`);
  const today = opt.today || todayBangkok();
  return raw.map((r0, i): Receipt => {
    const r = (r0 || {}) as Record<string, unknown>, at = `ใบเสร็จใบที่ ${i + 1}: `;
    const type = oneOf(text(r.receipt_type, 20) || "none", TAX_INVOICE_TYPES, at + "ชนิดใบเสร็จ");
    const amount = money(r.amount, at + "ยอดเงิน", { allowZero: false });
    const code = text(r.account_code, 20);
    if (!code) fail(400, at + "เลือกหมวด / รหัสค่าใช้จ่าย");
    const name = text(r.vendor_name, 200);
    if (!name && opt.submit) fail(400, at + "กรอกชื่อร้าน");
    const rd = text(r.receipt_date, 10) ? date(r.receipt_date, at + "วันที่ใบเสร็จ") : null;
    if (rd && rd > today) fail(400, at + "วันที่ใบเสร็จต้องไม่เกินวันนี้");
    let taxId: string | null = null, branch: string | null = null, no: string | null = null, addr: string | null = null;
    if (type === "full") {
      no = text(r.tax_invoice_no, 40) || null;
      if (opt.submit && !no) fail(400, at + "ใบกำกับเต็มรูป ต้องกรอกเลขที่ใบกำกับ");
      if (opt.submit && !rd) fail(400, at + "ใบกำกับเต็มรูป ต้องระบุวันที่ใบกำกับ");
      const v = parseVendorSafe({ vendor_name: name, vendor_tax_id: r.vendor_tax_id, vendor_branch: r.vendor_branch }, opt.submit, at);
      if (v) { taxId = v.taxId; branch = v.branch; }
      // ที่อยู่ผู้ขาย (16 ธ.ค. 2569 · เจ้าของร้าน): เต็มรูปต้องมี · ดึงจากฐานข้อมูล Vendor อัตโนมัติ หรือกรอกเอง
      addr = text(r.vendor_address, 300) || null;
      // บังคับตอนผู้เบิกส่งเคลียร์ · Owner/บัญชีแก้ระหว่างตรวจ (needAddress = false) ไม่บังคับ — ใบเก่าก่อนมีช่องนี้แก้ต่อได้
      if (opt.submit && opt.needAddress !== false && !addr) fail(400, at + "ใบกำกับเต็มรูป ต้องมีที่อยู่ผู้ขาย (เลือกร้านจากฐานข้อมูล Vendor หรือกรอกเอง)");
    }
    // ขอคืนภาษีซื้อได้: บริษัทจด VAT + ใบเต็มรูป + ยังไม่เกินกำหนด (นับจากเดือนใบกำกับถึงงวดที่ลงบัญชี)
    const inTime = !rd || monthsBetween(rd, opt.period) <= opt.claimMonths;
    const claimable = opt.vatRegistered && type === "full" && inTime && opt.vatRate > 0;
    const base = claimable ? round2(amount * 100 / (100 + opt.vatRate)) : amount;
    return { line_no: i + 1, receipt_type: type, vendor_name: name, vendor_tax_id: taxId, vendor_branch: branch, vendor_address: addr, tax_invoice_no: no, receipt_date: rd,
      amount, account_code: code, file_id: uuid(r.file_id, at + "ไฟล์", false), claimable, base, vat: round2(amount - base), vat_rate: claimable ? opt.vatRate : 0 };
  });
}
function parseVendorSafe(b: Record<string, unknown>, submit: boolean, at: string) {
  try { return parseVendor(b, submit); } catch (e) { const err = e as { message?: string }; fail(400, at + String(err.message || e)); }
}

/** ใบเต็มรูปที่ซ้ำกับใบที่เคยใช้ในเอกสารอื่น (เลขผู้เสียภาษีผู้ขาย + เลขที่ใบกำกับ) — กันเบิกซ้ำ */
export async function duplicateReceipts(tx: Tx, u: User, docId: string | null, list: { vendor_tax_id: string | null; tax_invoice_no: string | null }[]) {
  const keys = list.filter(r => r.vendor_tax_id && r.tax_invoice_no).map(r => `${r.vendor_tax_id}|${String(r.tax_invoice_no).trim().toUpperCase()}`);
  if (!keys.length) return [];
  return await tx`select distinct d.document_number, p.tax_id || '|' || upper(trim(r.tax_invoice_no)) as k, r.tax_invoice_no
    from finance.expense_receipts r join finance.documents d on d.id = r.document_id join finance.partners p on p.id = r.partner_id
    where r.company_id = ${u.companyId}::uuid and d.status <> 'voided' and (${docId}::uuid is null or r.document_id <> ${docId}::uuid)
      and p.tax_id || '|' || upper(trim(r.tax_invoice_no)) = any(${keys}::text[])
    union
    select distinct d.document_number, p.tax_id || '|' || upper(trim(d.tax_invoice_no)), d.tax_invoice_no
    from finance.documents d join finance.partners p on p.id = d.partner_id
    where d.company_id = ${u.companyId}::uuid and d.status <> 'voided' and d.tax_invoice_no is not null and (${docId}::uuid is null or d.id <> ${docId}::uuid)
      and p.tax_id || '|' || upper(trim(d.tax_invoice_no)) = any(${keys}::text[])`;
}

/** บันทึกรายการใบเสร็จของเอกสาร (แทนของเดิมทั้งชุด) · ผู้ขายเต็มรูป = หา/สร้างคู่ค้า */
export async function saveReceipts(tx: Tx, u: User, docId: string, list: Receipt[], rid: string) {
  if (list.some(r => r.file_id)) {
    const ids = list.map(r => r.file_id).filter(Boolean);
    const ok = await tx`select id from finance.document_files where company_id = ${u.companyId}::uuid and document_id = ${docId}::uuid and id = any(${ids}::uuid[]) and deleted_at is null`;
    const set = new Set(ok.map((x: Record<string, unknown>) => String(x.id)));
    for (const r of list) if (r.file_id && !set.has(r.file_id)) r.file_id = null;
  }
  const codes = [...new Set(list.map(r => r.account_code))];
  if (codes.length) {
    const acc = await tx`select account_code from finance.chart_of_accounts where company_id = ${u.companyId}::uuid and account_code = any(${codes}::text[])
      and account_type in ('expense', 'asset') and is_active and allow_post`;
    const okc = new Set(acc.map((a: Record<string, unknown>) => String(a.account_code)));
    const bad = codes.filter(c => !okc.has(c));
    if (bad.length) fail(400, "รหัสค่าใช้จ่ายใช้ไม่ได้: " + bad.join(", ") + " (ต้องเป็นรหัสย่อยที่เปิดใช้งาน)");
  }
  await tx`delete from finance.expense_receipts where document_id = ${docId}::uuid`;
  for (const r of list) {
    const partner = r.receipt_type === "full" && r.vendor_tax_id
      ? await findVendor(tx, u, { name: r.vendor_name, taxId: r.vendor_tax_id, branch: r.vendor_branch || "00000", address: r.vendor_address }, rid) : null;
    await tx`insert into finance.expense_receipts (company_id, document_id, line_no, receipt_type, vendor_name, partner_id, tax_invoice_no, receipt_date,
        amount, vat_rate, base_amount, vat_amount, claimable, account_code, file_id, created_by)
      values (${u.companyId}::uuid, ${docId}::uuid, ${r.line_no}, ${r.receipt_type}, ${r.vendor_name || null}, ${partner}::uuid, ${r.tax_invoice_no}, ${r.receipt_date}::date,
        ${r.amount}, ${r.vat_rate}, ${r.base}, ${r.vat}, ${r.claimable}, ${r.account_code}, ${r.file_id}::uuid, ${u.actorRef})`;
  }
  const total = round2(list.reduce((a, r) => a + r.amount, 0));
  await audit(tx, u, "save_receipts", "document", docId, { count: list.length, total, full: list.filter(r => r.receipt_type === "full").length }, rid);
  return total;
}

/** แยกยอดลงบัญชีจากใบเสร็จ: ค่าใช้จ่ายรวมตามรหัส + ภาษีซื้อที่ขอคืนได้ (ฟังก์ชันล้วน · ชุดทดสอบเรียกตรง) */
export function receiptPosting(list: { amount: number; base: number; vat: number; claimable: boolean; account_code: string }[]) {
  const byCode = new Map<string, number>();
  let vat = 0, taxBase = 0;
  for (const r of list) {
    const claim = r.claimable && num(r.vat) > 0;
    const exp = claim ? num(r.base) : num(r.amount);
    byCode.set(r.account_code, round2((byCode.get(r.account_code) || 0) + exp));
    if (claim) { vat = round2(vat + num(r.vat)); taxBase = round2(taxBase + num(r.base)); }
  }
  const total = round2(list.reduce((a, r) => a + num(r.amount), 0));
  return { byCode: [...byCode.entries()].map(([code, amount]) => ({ code, amount })), vat, taxBase, total };
}

/** อัตรา VAT + กำหนดเดือนขอคืน + อายุใบเสร็จที่เบิกได้ (company_tax_profiles · ไม่ตั้ง = 7% / 6 เดือน / 30 วัน · อายุเกิน = เตือนเท่านั้น) */
export async function receiptRules(tx: Tx, u: User) {
  const rate = await vatRateOf(tx, u);
  const [p] = await tx`select input_vat_claim_months, receipt_max_age_days from finance.company_tax_profiles where company_id = ${u.companyId}::uuid
    order by effective_from desc nulls last limit 1`;
  const m = p && p.input_vat_claim_months != null ? Number(p.input_vat_claim_months) : 6;
  const a = p && p.receipt_max_age_days != null ? Number(p.receipt_max_age_days) : 30;
  return { vatRate: rate, claimMonths: m >= 0 && m <= 24 ? m : 6, maxAgeDays: a >= 1 && a <= 365 ? a : 30 };
}

// ---------- อ่าน (หน้าเคลียร์) ----------
/** GET expense-receipt.vendors?q= — ร้านจากฐานข้อมูล Vendor (finance.partners) สำหรับเลือก/ดึงอัตโนมัติ
 * ค้นจากชื่อ · ชื่อตามกฎหมาย · เลขผู้เสียภาษี · เบอร์โทร (ไม่สนช่องว่าง/ขีด) · คืนที่อยู่ไว้แสดงเอง (16 ธ.ค. 2569)
 * หลายรายการ (เช่น เบอร์เดียวกัน / หลายสาขา) = หน้าจอให้เลือกเอง ไม่เลือกให้อัตโนมัติ */
export async function listVendors(url: URL, u: User) {
  const q = text(url.searchParams.get("q"), 60);
  const like = "%" + q.replace(/[%_]/g, "") + "%";
  const digits = q.replace(/[^0-9]/g, "");
  const rows = await db()`select id, display_name as name, legal_name, tax_id, coalesce(nullif(branch_number, ''), '00000') as branch, phone,
      coalesce(address->>'text', '') as address
    from finance.partners where company_id = ${u.companyId}::uuid and is_active and tax_id ~ '^[0-9]{13}$' and partner_type in ('vendor', 'both')
      and (${q} = '' or display_name ilike ${like} or coalesce(legal_name, '') ilike ${like}
        or (${digits.length >= 3} and (tax_id like ${digits + "%"} or regexp_replace(coalesce(phone, ''), '[^0-9]', '', 'g') like ${digits + "%"})))
    order by updated_at desc nulls last limit 20`;
  return { items: rows };
}
/** GET expense-receipt.dup?document_id=&tax_id=&no= — เช็กใบซ้ำระหว่างกรอก */
export async function checkDuplicate(url: URL, u: User) {
  const doc = uuid(url.searchParams.get("document_id"), "เอกสาร", false);
  const taxId = text(url.searchParams.get("tax_id"), 13), no = text(url.searchParams.get("no"), 40);
  if (!/^\d{13}$/.test(taxId) || !no) return { items: [] };
  const rows = await db().begin((tx: Tx) => duplicateReceipts(tx, u, doc, [{ vendor_tax_id: taxId, tax_invoice_no: no }]));
  return { items: rows.map((r: Record<string, unknown>) => r.document_number) };
}

/** POST expense-clearance.receipts — Owner / ผู้อนุมัติ / ฝ่ายบัญชี แก้รายการใบเสร็จระหว่างตรวจ (ก่อนปิดงาน)
 * ยอดรวมใบเสร็จต้องเท่าค่าใช้จ่ายจริงเดิม (ถ้ายอดเปลี่ยน ให้ส่งกลับผู้เบิก) */
export async function reviewReceipts(body: Record<string, unknown>, u: User, rid: string) {
  if (!["owner", "approver", "accountant", "verifier"].includes(u.role)) fail(403, "แก้รายการใบเสร็จได้เฉพาะ Owner ผู้อนุมัติ และฝ่ายบัญชี (ผู้เบิกแก้ในฟอร์มเคลียร์)");
  const id = uuid(body.document_id, "เอกสารเบิก")!;
  return await db().begin(async (tx: Tx) => {
    const [d] = await tx`select d.id, d.status, d.wht_total, d.document_number, c.status as clr_status, c.actual_expense_amount, c.payment_date
      from finance.documents d join finance.expense_clearances c on c.document_id = d.id
      where d.id = ${id}::uuid and d.company_id = ${u.companyId}::uuid for update of d, c`;
    if (!d) fail(404, "ไม่พบรายการเคลียร์");
    if (d.status !== "approved" || !["pending_owner_review", "owner_approved"].includes(d.clr_status)) fail(409, "แก้รายการใบเสร็จได้ระหว่างตรวจเคลียร์ (ก่อนปิดงาน) เท่านั้น");
    if (num(d.wht_total) > 0) fail(409, "เอกสารที่มีหัก ณ ที่จ่าย ใช้ใบกำกับใบเดียว (ส่วน \"ใบกำกับภาษี\")");
    const pd = d.payment_date instanceof Date ? d.payment_date.toISOString().slice(0, 10) : String(d.payment_date).slice(0, 10);
    const list = parseReceipts(body.receipts, { submit: true, needAddress: false, vatRegistered: u.vatRegistered, ...(await receiptRules(tx, u)), period: pd }) || [];
    if (!list.length) fail(400, "ต้องมีใบเสร็จอย่างน้อย 1 ใบ");
    const sum = round2(list.reduce((a, r) => a + r.amount, 0)), exp = round2(num(d.actual_expense_amount));
    if (Math.abs(sum - exp) > 0.005) fail(400, `ยอดรวมใบเสร็จ (${sum.toLocaleString("th-TH", { minimumFractionDigits: 2 })}) ต้องเท่าค่าใช้จ่ายจริง ${exp.toLocaleString("th-TH", { minimumFractionDigits: 2 })} บาท — ถ้ายอดเปลี่ยน ให้ส่งกลับผู้เบิก`);
    const dup = await duplicateReceipts(tx, u, id, list);
    if (dup.length) fail(409, "ใบกำกับภาษีนี้เคยใช้เบิกแล้ว: " + dup.map((x: Record<string, unknown>) => `${x.tax_invoice_no} (${x.document_number})`).join(", "));
    const total = await saveReceipts(tx, u, id, list, rid);
    return { document_id: id, count: list.length, total };
  });
}
