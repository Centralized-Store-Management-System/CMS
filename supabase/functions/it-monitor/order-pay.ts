// ข้อตรวจระบบออเดอร์: สถานะออเดอร์ไม่ตรงกับสถานะเงิน (21 ธ.ค. 2569 · Claude)
// ช่วยกันเงินตกหล่นเมื่อเปิดขายจริง — อ่านอย่างเดียว ไม่แก้ออเดอร์
//   เสร็จแล้ว แต่ยังไม่ได้รับเงิน (unpaid / pending_verification / ว่าง)  → เตือน: ตรวจว่ารับเงินจริงหรือยัง
//   ยกเลิกแล้ว แต่รับเงินแล้ว (paid)                                     → เตือน: ต้องคืนเงินลูกค้าหรือไม่
// นับเฉพาะออเดอร์ที่สร้างใน ORDER_PAY_DAYS วันล่าสุด (ออเดอร์ทดสอบเก่าไม่ขึ้นเตือนซ้ำทุกวัน)
// เขียนเป็น JavaScript ล้วน (ไม่มี type) ให้ชุดทดสอบ Node โหลดได้
export const ORDER_PAY_DAYS = 7;
const PAID = new Set(["paid"]);
const DONE = new Set(["completed"]);
const CANCEL = new Set(["cancelled"]);

// rows: [{ order_status, payment_status, n, sample }] จาก SQL (group by)
export function orderPayFindings(rows) {
  let unpaidDone = 0, paidCancel = 0;
  const uSample = [], cSample = [];
  for (const r of Array.isArray(rows) ? rows : []) {
    const os = String(r && r.order_status || ""), ps = String(r && r.payment_status || "");
    const n = Number(r && r.n) || 0;
    if (!n) continue;
    const sample = String(r && r.sample || "").split(",").map((s) => s.trim()).filter(Boolean);
    if (DONE.has(os) && !PAID.has(ps)) { unpaidDone += n; uSample.push(...sample); }
    else if (CANCEL.has(os) && PAID.has(ps)) { paidCancel += n; cSample.push(...sample); }
  }
  const out = [];
  const list = (a) => a.length ? " · เช่น " + a.slice(0, 3).join(", ") : "";
  if (unpaidDone) out.push({ level: "warning", code: "ORDER_DONE_UNPAID", title: "ออเดอร์เสร็จแล้วแต่ยังไม่ได้รับเงิน",
    detail: unpaidDone + " ออเดอร์ใน " + ORDER_PAY_DAYS + " วันล่าสุด" + list(uSample),
    action: "เปิด Live Orders ตรวจว่าลูกค้าจ่ายแล้วหรือยัง แล้วกดยืนยันการชำระเงิน" });
  if (paidCancel) out.push({ level: "warning", code: "ORDER_CANCEL_PAID", title: "ออเดอร์ยกเลิกแล้วแต่ลูกค้าจ่ายเงินแล้ว",
    detail: paidCancel + " ออเดอร์ใน " + ORDER_PAY_DAYS + " วันล่าสุด" + list(cSample),
    action: "ตรวจว่าต้องคืนเงินลูกค้าหรือไม่ แล้วบันทึกการคืนเงินในระบบออเดอร์" });
  return { unpaidDone, paidCancel, findings: out };
}
