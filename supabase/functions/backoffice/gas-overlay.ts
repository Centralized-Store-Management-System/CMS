// โค้ดเสริมฝั่งเซิร์ฟเวอร์ (ต่อท้ายโค้ดหลักที่ถอดจาก gas.enc ก่อนรัน) — ไม่แก้ gas.enc · ไม่ต้องใช้กุญแจ
// ใช้เมื่อเจ้าของร้านสั่งให้เปลี่ยนกติกาด่วน: ห่อฟังก์ชันเดิม (ชื่อเดิม) แบบเดียวกับไฟล์ .gs ที่เรียงเลข
// ห้ามใส่ความลับ · ทุกส่วนต้องเช็กว่าฟังก์ชันเดิมมีอยู่ (typeof) เพื่อไม่ให้ระบบหลักล้ม · ชุดทดสอบ tests/server/gas_overlay_test.mjs
//
// 1) HR Controller เห็นเงินเดือนทุกคน (19 ธ.ค. 2569 · เจ้าของร้าน)
//    เดิม 73_SalaryPrivacy: สาขา = HR ทุกคน + Owner · Back Office = HR Manager (Role hr) + Owner → HR Controller (Role verifier) เห็น XXXX ทั้งหมด
//    ใหม่: รหัสพนักงานใน props SALARY_ALL_VIEWERS (ฐานข้อมูลเขียนทุกนาที · private.salary_viewers_sync = ตำแหน่ง HR Controller)
//    เห็นตัวเลขจริงทุกกลุ่ม (อ่านอย่างเดียว · ปรับเงินเดือนยังต้องยื่นคำขอเหมือนเดิม) + ธง salaryAll / salaryBO ให้หน้าเว็บ
export const GAS_OVERLAY = String.raw`
;(function () {
  if (typeof salCanSee_ !== "function" || typeof salFilter_ !== "function" || typeof salBoViewer_ !== "function") return;
  function salAllViewer_(sess) {
    if (!sess || sess.role !== "verifier" || !sess.empId) return false;
    var v = "";
    try { v = PropertiesService.getScriptProperties().getProperty("SALARY_ALL_VIEWERS") || ""; } catch (e) { return false; }
    return ("," + v + ",").indexOf("," + sess.empId + ",") >= 0;
  }
  var canSee0 = salCanSee_, bo0 = salBoViewer_, filter0 = salFilter_;
  salCanSee_ = function (sess, e, boOk) { return salAllViewer_(sess) ? !!e : canSee0(sess, e, boOk); };
  salBoViewer_ = function (sess) { return salAllViewer_(sess) || bo0(sess); };
  salFilter_ = function (sess, r) {
    r = filter0(sess, r);
    if (!salAllViewer_(sess) || !r || typeof r !== "object" || Array.isArray(r)) return r;
    var f = { salaryBO: true, salaryAll: true };
    if (r.me && typeof r.me === "object") r.me = Object.assign({}, r.me, f);
    if (r.boot && r.boot.me && typeof r.boot.me === "object") r.boot = Object.assign({}, r.boot, { me: Object.assign({}, r.boot.me, f) });
    if (r.token) { r.salaryBO = true; r.salaryAll = true; }
    return r;
  };
})();
`;
