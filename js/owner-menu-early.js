/* owner-menu-early.js — กันหน้าระบบ IT แวบก่อนเมนู 2 ปุ่ม (Owner หลัง Sign in · 23 ธ.ค. 2569 · เจ้าของร้าน "หลัง log in ยังมีแว็บๆ เข้าไปเว็บหลังบ้าน ก่อนวิ่งมาที่ 2 เมนู")
 * ต้นเหตุ: ลิงก์หลักพา Owner ไป owner.html#menu · ocBoot ถาม "me" แล้วเรียก ocGo('menu') — ถ้าเซิร์ฟเวอร์ตอบก่อน owner-session.js โหลดเสร็จ
 *   (มือถือ/เน็ตช้า สคริปต์ท้ายหน้ายังโหลดไม่ครบ) ocGo ตัวเดิมวาดหน้าระบบ IT ก่อน แล้ว owner-session.js (menuFix) ค่อยสลับเป็นเมนู = เห็นแวบ
 * ทำ: โหลดก่อน owner.js · เปิดมาด้วย #menu → ซ่อนหน้าระบบ IT (.oc) ใต้พื้นสีเดียวกับจอ "กำลังเปิดเมนูหลัก…" จนเมนู 2 ปุ่ม / หน้าเข้าระบบ / หน้าใส่รหัส ขึ้น
 *   เลิกซ่อนเมื่อ hash ไม่ใช่ #menu แล้ว (ผู้ใช้ไปหน้าอื่นเอง) หรือครบ 5 วิ (กันค้าง) · ไม่แตะการเข้าระบบ / สิทธิ์ · ทางเข้า-ออกยังอยู่ที่ owner-session.js */
(function () {
  'use strict';
  if (location.hash !== '#menu') return;
  const root = document.documentElement;
  root.classList.add('om-boot');
  const st = document.createElement('style');
  st.id = 'om-boot-css';
  st.textContent = 'html.om-boot #root>.oc{visibility:hidden!important}html.om-boot body{background:linear-gradient(160deg,#17694A 0%,#0E4A35 48%,#093B2C 100%)!important;min-height:100vh}';
  (document.head || root).appendChild(st);
  let done = false;
  const end = () => { if (done) return; done = true; root.classList.remove('om-boot'); st.remove(); mo.disconnect(); clearTimeout(t); };
  const check = () => {
    if (document.querySelector('#root .oc-land, #owner-lock, #os-pc, .oc-login, #root .login')) return end();   // เมนู 2 ปุ่ม / หน้าเข้าระบบ / หน้าใส่รหัส ขึ้นแล้ว
    if (location.hash !== '#menu' && document.querySelector('#root>.oc')) end();                         // ไปหน้าอื่นเอง (ไม่ใช่มาเมนู)
  };
  const mo = new MutationObserver(check);
  mo.observe(root, { childList: true, subtree: true });
  const t = setTimeout(end, 5000);
  window.addEventListener('hashchange', check);
})();
