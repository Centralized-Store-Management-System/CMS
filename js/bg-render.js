/* วาดหน้าใหม่แบบเบื้องหลัง — รอจนผู้ใช้ไม่ได้กำลังกรอก/เลือกอะไรอยู่
 *
 * ปัญหาที่แก้: ตัวซิงก์ที่ทำงานเองเบื้องหลังเรียก App.render() ตรงๆ
 * ถ้าจังหวะนั้นผู้ใช้เปิดแผงเลือกกะใน Roster อยู่ DOM ถูกสร้างใหม่ทั้งหน้า → แผงปิดเอง
 * (เจ้าของร้านเจอ: "ใน Roster จะ Set กะ กดเลือกกะแล้ว หดกลับไป" ทั้งคอมและมือถือ)
 *
 * live.js กับ sync.js เช็คเงื่อนไขนี้อยู่แล้ว (liveBusyUI) แต่ตัวซิงก์สิทธิ์ตามตำแหน่งไม่ได้เช็ค
 * ไฟล์นี้ทำเป็นตัวกลางให้ใช้ร่วมกัน: ถ้าผู้ใช้กำลังใช้งานอยู่ ให้เลื่อนไปวาดทีหลัง
 *
 * ใช้เฉพาะการวาดที่เกิดเองเบื้องหลัง — การวาดที่เป็นผลจากผู้ใช้กดเอง (เช่น rerenderKeep
 * หลังเลือกกะ) ต้องเรียก App.render() ตรงๆ เหมือนเดิม ไม่งั้นกดแล้วหน้าจะไม่อัปเดต
 */
'use strict';
(function () {
  /** ผู้ใช้กำลังใช้งานอยู่ไหม — มีแผง (sheet) เปิด หรือโฟกัสอยู่ในช่องกรอก/ช่องเลือก */
  window.uiBusy = function () {
    try {
      if (document.querySelector('.sheet')) return true;
      const a = document.activeElement;
      return !!(a && a.matches && a.matches('input,textarea,select'));
    } catch (_) { return false; }
  };

  let waiting = 0;
  /** วาดหน้าใหม่เมื่อว่าง · ระหว่างรอจะไม่สะสมคิว วาดรอบเดียวพอ */
  window.bgRender = function () {
    if (typeof App !== 'object' || typeof App.render !== 'function') return;
    if (!window.uiBusy()) { App.render(); return; }
    if (waiting) return;
    waiting = setInterval(() => {
      if (window.uiBusy()) return;
      clearInterval(waiting); waiting = 0;
      try { App.render(); } catch (_) { /* หน้ายังไม่พร้อมวาด รอบหน้าค่อยว่ากัน */ }
    }, 400);
  };
})();
