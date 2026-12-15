/* Director (15 ธ.ค. 2569 · เจ้าของร้านกำหนด): Role กลุ่มระบบ verifier แสดงเป็น "Director"
 * ตำแหน่งจริง = Finance & Accounting Director / Human Resources Director (ฝ่ายมาจากแผนกของตำแหน่ง · private.director_of)
 * ไม่อยู่ในตาราง/ลงเวลา/เงินเดือน (กลุ่ม exec เดิม) · ห้ามลบพนักงาน/สาขา/บัญชี + ห้ามระบบ IT (ตรวจที่เซิร์ฟเวอร์ director-guard.ts)
 * ต่อยอด role-verifier.js — ไม่แก้ไฟล์เดิม */
(function () {
  'use strict';
  if (typeof ROLE_NAME !== 'object' || !ROLE_NAME) return;
  ROLE_NAME.verifier = 'Director';
  window.DIRECTOR_TH = { fin: 'Finance & Accounting Director', hr: 'Human Resources Director' };
})();
