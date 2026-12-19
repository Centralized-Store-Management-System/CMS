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

// 2) HR ออกรหัสเปิดใช้งานใหม่ เลือกพนักงานได้เอง (19 ธ.ค. 2569 · เจ้าของร้าน · HR › Employees › ปุ่ม "ออกรหัสเปิดใช้งาน")
//    เดิม 62_HrAccess: HR ออกรหัสได้เฉพาะคนที่ยังไม่เคยตั้ง PIN · คนลืม PIN ต้องให้ Owner/Admin รีเซ็ตที่หน้า Users
//    ใหม่: op hrEmpAccess + reissue:1 → ตั้ง PIN แล้วก็ออกรหัสใหม่ได้ (PIN เดิมใช้ไม่ได้ทันที · ส่งเข้า LINE ถ้าผูกไว้ · บันทึก log)
//    ขอบเขต: HR = Staff / Manager ในสาขาที่ดูแล · HR Controller = Staff / Manager / HR ทุกสาขา · ห้าม Owner / Controller / IT-Admin / บัญชีตัวเอง
//    ยังไม่ตั้ง PIN = ทางเดิมของ 62_HrAccess ทุกอย่าง
export const GAS_OVERLAY_HR_CODE = String.raw`
;(function () {
  if (typeof hrEmpAccess_ !== "function" || typeof prepareSetup_ !== "function") return;
  var acc0 = hrEmpAccess_;
  hrEmpAccess_ = function (sess, p) {
    if (!p || !p.reissue) return acc0(sess, p);
    requirePerm_(sess, ["users", "hr"]);
    var emp = byId_(readTable_("employees"))[p.empId];
    if (!emp) fail_("ไม่พบพนักงาน");
    var u = usersAll_().filter(function (x) { return x.empId === emp.id; })[0] || null;
    if (!u || !u.pinHash) return acc0(sess, p);
    if (u.status === "disabled") fail_("บัญชี " + u.username + " ถูกปิดใช้งาน เปิดใช้งานที่หน้า Users ก่อน");
    if (u.id === sess.uid || (sess.empId && emp.id === sess.empId)) fail_("ออกรหัสให้บัญชีตัวเองไม่ได้ ใช้ \"เปลี่ยน PIN\" ที่บัญชีของฉัน");
    var role = normRole_(u.role);
    if (role === "owner" || role === "verifier" || role === "admin") fail_("ออกรหัสให้บัญชี Owner / Controller / IT ได้เฉพาะ Owner ที่หน้า Users", "PERM");
    if (!can_(sess, ["users"])) {
      var ctrl = sess.role === "verifier";
      var okRole = ctrl ? ["staff", "manager", "hr"] : ["staff", "manager"];
      if (okRole.indexOf(role) < 0) fail_("HR ออกรหัสใหม่ได้เฉพาะ " + (ctrl ? "Staff / Manager / HR" : "Staff / Manager"), "PERM");
      if (!ctrl && !inScope_(sess, emp.branch)) fail_("พนักงานคนนี้อยู่นอกสาขาที่คุณดูแล", "PERM");
    }
    var r = { id: u.id }, code = prepareSetup_(r);
    upsertMany_("users", [r]);
    var line = false;
    if (u.lineUserId || emp.lineUserId) {
      try {
        var res = linePush_(u.lineUserId || emp.lineUserId, [{ type: "text", text: "🔑 รหัสเปิดใช้งานใหม่ของ " + u.username + ": " + code + "\nPIN เดิมใช้ไม่ได้แล้ว เปิดระบบ กด \"เข้าใช้งานครั้งแรก\" ใส่ชื่อผู้ใช้ + รหัสนี้ แล้วตั้ง PIN 6 หลักใหม่ (หมดอายุใน " + SETUP_DAYS + " วัน)" }]);
        line = !!(res && res.ok);
      } catch (e) { line = false; }
    }
    log_(sess, "ออกรหัสเปิดใช้งานใหม่ (HR)", "users", u.username + (line ? " (ส่งรหัสทาง LINE)" : ""));
    return { id: u.id, empId: emp.id, username: u.username, name: u.name || emp.nickname || emp.firstName || emp.code, setupCode: code, days: SETUP_DAYS, sentLine: line, created: false, reissued: true };
  };
})();
`;

// ชื่อผู้ใช้ห้ามมีคำนำหน้าซ้อน (19 ธ.ค. 2569 · เจ้าของร้าน: ช่อง Username ของ HR Controller แสดง h_ ซ้ำกับป้าย h_)
// โค้ดหลัก checkUserPrefix_ ตรวจแค่ "ขึ้นต้นด้วย" จึงรับ h_h_pae / f_fv_pae / staff_h_pae ได้ → ตรวจเพิ่มเฉพาะชื่อใหม่ / ชื่อที่ถูกเปลี่ยน
// ชื่อเดิมที่ไม่ได้แก้ผ่านเหมือนเดิมทุกกรณี (ห้ามกระทบการเข้าระบบ · ไม่เปลี่ยนชื่อในฐานข้อมูล) · หน้าเว็บคู่กัน js/username-prefix.js
// + ชื่อฐาน (hrBaseName_) ตัดคำนำหน้า Controller f_ / h_ / fv_ ด้วย: เดิม Controller ถูกย้ายเป็น Staff → เปลี่ยนชื่ออัตโนมัติเป็น staff_h_xxx (ซ้อน)
//   ผลข้างเคียงที่ตรวจแล้ว: hrRenameUser_ (ชื่อใหม่ถูกต้อง staff_xxx) · userByAnyPrefix_ (แค่ข้อความแนะนำตอนพิมพ์คำนำหน้าผิด ไม่เข้าระบบแทน) · IT Links (รายงาน)
export const GAS_OVERLAY_UNAME = String.raw`
(function () {
  if (typeof HR_PREFIXES === "object" && HR_PREFIXES && HR_PREFIXES.push) ["fv_", "f_", "h_"].forEach(function (p) { if (HR_PREFIXES.indexOf(p) < 0) HR_PREFIXES.push(p); });
  if (typeof guardUsers_ !== "function") return;
  var PRE = ["owner_", "admin_", "staff_", "mgr_", "hr_", "fv_", "f_", "h_"];
  function nested_(n) {
    n = String(n || "").toLowerCase();
    for (var i = 0; i < PRE.length; i++) if (n.indexOf(PRE[i]) === 0) {
      var rest = n.slice(PRE[i].length);
      for (var j = 0; j < PRE.length; j++) if (rest.indexOf(PRE[j]) === 0 && rest.length > PRE[j].length) return PRE[i] + PRE[j];
      return "";
    }
    return "";
  }
  var guard0 = guardUsers_;
  guardUsers_ = function (sess, rows) {
    var old = {};
    usersAll_().forEach(function (u) { old[u.id] = String(u.username || "").toLowerCase(); });
    (rows || []).forEach(function (r) {
      if (r.username === undefined) return;
      var n = String(r.username).trim().toLowerCase();
      if (r.id && old[r.id] === n) return;   // ชื่อเดิม ไม่ได้แก้
      var dup = nested_(n);
      if (dup) fail_("ชื่อผู้ใช้ " + n + " มีคำนำหน้าซ้อน (" + dup + ") พิมพ์เฉพาะส่วนต่อท้าย ระบบเติมคำนำหน้าให้ครั้งเดียว");
    });
    return guard0.apply(this, arguments);
  };
})();
`;
