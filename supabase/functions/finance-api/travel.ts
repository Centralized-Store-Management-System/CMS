// คำขออนุมัติการเดินทาง (15 ธ.ค. 2569 · เจ้าของร้าน): ใช้ flow เดียวกับขอเบิก (ขอ → Owner อนุมัติ → จ่าย + เคลียร์ใบเสร็จ → ตรวจ → ปิดงาน)
// แยกด้วย documents.expense_kind = 'travel' + documents.travel {destination, start_date, end_date, purpose, travelers} → รายงานค่าใช้จ่ายการเดินทางแยกได้
import { date, fail, text, Tx } from "./util.ts";

export type Travel = { destination: string; start_date: string; end_date: string; purpose: string; travelers: string };

/** อ่านจาก body · kind ไม่ส่งมา = ไม่เปลี่ยน (null) */
export function parseTravel(body: Record<string, unknown>): { kind: "general" | "travel"; travel: Travel | null } | null {
  if (body.expense_kind === undefined || body.expense_kind === null || body.expense_kind === "") return null;
  if (body.expense_kind !== "travel") {
    if (body.expense_kind !== "general") fail(400, "ประเภทคำขอไม่ถูกต้อง");
    return { kind: "general", travel: null };
  }
  const t = (body.travel || {}) as Record<string, unknown>;
  const destination = text(t.destination, 200), purpose = text(t.purpose, 500), travelers = text(t.travelers, 300);
  if (!destination) fail(400, "การเดินทาง: กรอกจุดหมาย / สถานที่");
  if (!purpose) fail(400, "การเดินทาง: กรอกวัตถุประสงค์");
  if (!travelers) fail(400, "การเดินทาง: กรอกชื่อผู้เดินทาง");
  const start = date(t.start_date, "วันเดินทางไป"), end = date(t.end_date, "วันเดินทางกลับ");
  if (end < start) fail(400, "วันเดินทางกลับต้องไม่ก่อนวันเดินทางไป");
  return { kind: "travel", travel: { destination, start_date: start, end_date: end, purpose, travelers } };
}

/** บันทึกลงเอกสาร (เฉพาะเอกสารรายจ่าย · ใช้ใน transaction ของผู้เรียก) */
export async function applyTravel(tx: Tx, docId: string, docType: string, body: Record<string, unknown>) {
  const p = parseTravel(body);
  if (!p) return null;
  if (!["expense", "bill"].includes(docType) && p.kind === "travel") fail(400, "คำขอเดินทางใช้กับเอกสารรายจ่ายเท่านั้น");
  await tx`update finance.documents set expense_kind = ${p.kind}, travel = ${p.travel ? tx.json(p.travel) : null} where id = ${docId}::uuid`;
  return p;
}
