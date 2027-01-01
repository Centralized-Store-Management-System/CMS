// ข้อตรวจระบบออเดอร์: สาขาเปิดอยู่แต่ไม่มีออเดอร์นานผิดปกติ (1 ม.ค. 2570 · Claude)
// ช่วยให้รู้ตัวเร็วเมื่อลิงก์สั่งใน LINE ใช้ไม่ได้ / หน้าลูกค้าเสีย — อ่านอย่างเดียว ไม่แก้ข้อมูล
// ระดับ info (ไม่ลดคะแนนความเสี่ยง) เพราะบางสาขาอาจยังไม่เปิดขายผ่าน LINE จริง
// สาขาที่ยังไม่เคยมีออเดอร์เลย = ไม่เตือน (ยังไม่เริ่มใช้)
// เขียนเป็น JavaScript ล้วน (ไม่มี type) ให้ชุดทดสอบ Node โหลดได้
export const ORDER_QUIET_DAYS = 3;

// rows: [{ branch_code, last_at }] — สาขาที่เปิดอยู่ (is_active) + เวลาออเดอร์ล่าสุด (null = ไม่เคยมี)
export function orderQuietFindings(rows, now = Date.now()) {
  const quiet = [];
  let maxDays = null;
  for (const r of Array.isArray(rows) ? rows : []) {
    const t = Date.parse(String(r && r.last_at || ""));
    if (!Number.isFinite(t)) continue;
    const days = Math.floor(Math.max(0, now - t) / 86400000);
    if (maxDays === null || days > maxDays) maxDays = days;
    if (days >= ORDER_QUIET_DAYS) quiet.push({ code: String(r.branch_code || "?"), days });
  }
  quiet.sort((a, b) => b.days - a.days);
  const out = [];
  if (quiet.length) out.push({ level: "info", code: "ORDER_QUIET",
    title: "สาขาเปิดอยู่แต่ไม่มีออเดอร์จาก LINE นานผิดปกติ",
    detail: quiet.slice(0, 5).map((q) => q.code + " " + q.days + " วัน").join(" · ") + (quiet.length > 5 ? " · และอีก " + (quiet.length - 5) + " สาขา" : ""),
    action: "ลองสั่งจากลิงก์ LINE ของสาขาเอง 1 ครั้ง ถ้าสั่งได้ปกติ = ไม่มีลูกค้าสั่ง (ไม่ใช่ระบบเสีย)" });
  return { quietBranches: quiet.length, maxDaysSinceOrder: maxDays, findings: out };
}
