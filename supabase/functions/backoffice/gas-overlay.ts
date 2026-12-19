// โค้ดเสริมฝั่งเซิร์ฟเวอร์ (ต่อท้ายโค้ดหลักที่ถอดจาก gas.enc ก่อนรัน) — ไม่แก้ gas.enc · ไม่ต้องใช้กุญแจ
// ใช้เมื่อเจ้าของร้านสั่งให้เปลี่ยนกติกาด่วน: ห่อฟังก์ชันเดิม (ชื่อเดิม) แบบเดียวกับไฟล์ .gs ที่เรียงเลข
// ห้ามใส่ความลับ · ทุกส่วนต้องเช็กว่าฟังก์ชันเดิมมีอยู่ (typeof) เพื่อไม่ให้ระบบหลักล้ม · ชุดทดสอบ tests/server/gas_overlay_test.mjs
//
// 1) HR Controller เห็นเงินเดือนทุกคน (19 ธ.ค. 2569 · เจ้าของร้าน)
//    เดิม 73_SalaryPrivacy: สาขา = HR ทุกคน + Owner · Back Office = HR Manager (Role hr) + Owner → HR Controller (Role verifier) เห็น XXXX ทั้งหมด
//    ใหม่: รหัสพนักงานใน props SALARY_ALL_VIEWERS (ฐานข้อมูลเขียนทุกนาที · private.salary_viewers_sync = ตำแหน่ง HR Controller)
//    เห็นตัวเลขจริงทุกกลุ่ม (อ่านอย่างเดียว · ปรับเงินเดือนยังต้องยื่นคำขอเหมือนเดิม) + ธง salaryAll / salaryBO ให้หน้าเว็บ
//    ใช้ได้ทั้งเมื่อโค้ดหลักมีกติกาเงินเดือนฝั่งเซิร์ฟเวอร์ (73_SalaryPrivacy) หรือยังไม่มี (หน้าเว็บซ่อนเอง → ต้องได้ธง salaryAll)
export const GAS_OVERLAY = String.raw`
;(function () {
  function salAllViewer_(sess) {
    if (!sess || sess.role !== "verifier" || !sess.empId) return false;
    var v = "";
    try { v = PropertiesService.getScriptProperties().getProperty("SALARY_ALL_VIEWERS") || ""; } catch (e) { return false; }
    return ("," + v + ",").indexOf("," + sess.empId + ",") >= 0;
  }
  function flag_(r) {
    if (!r || typeof r !== "object" || Array.isArray(r)) return r;
    var f = { salaryBO: true, salaryAll: true };
    if (r.me && typeof r.me === "object") r.me = Object.assign({}, r.me, f);
    if (r.boot && r.boot.me && typeof r.boot.me === "object") r.boot = Object.assign({}, r.boot, { me: Object.assign({}, r.boot.me, f) });
    if (r.token || (r.role && Array.isArray(r.perms))) { r.salaryBO = true; r.salaryAll = true; }   // เข้าระบบ / คำตอบข้อมูลบัญชี (me)
    return r;
  }
  function sessOf_(t) { if (!t || typeof session_ !== "function") return null; try { return session_(t); } catch (e) { return null; } }
  // กติกาเงินเดือนฝั่งเซิร์ฟเวอร์ (ถ้ามี): ให้ HR Controller ผ่านทุกกลุ่ม
  if (typeof salCanSee_ === "function") { var canSee0 = salCanSee_; salCanSee_ = function (sess, e, boOk) { return salAllViewer_(sess) ? !!e : canSee0(sess, e, boOk); }; }
  if (typeof salBoViewer_ === "function") { var bo0 = salBoViewer_; salBoViewer_ = function (sess) { return salAllViewer_(sess) || bo0(sess); }; }
  // ธงให้หน้าเว็บ: ห่อชั้นนอกสุดของคำสั่ง (ทุกคำตอบที่มี me / boot / token)
  if (typeof route_ === "function") {
    var route0 = route_;
    route_ = function (p) {
      var r = route0(p);
      try { var s = sessOf_(p && p.t) || (r && r.token ? sessOf_(r.token) : null); if (salAllViewer_(s)) r = flag_(r); } catch (e) { /* ไม่ให้ระบบหลักล้ม */ }
      return r;
    };
  }
})();
`;
