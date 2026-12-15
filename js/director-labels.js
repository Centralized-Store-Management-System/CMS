/* Controller (15 ธ.ค. 2569 · เจ้าของร้านกำหนด): Role กลุ่มระบบ verifier แสดงเป็น "Controller"
 * ตำแหน่งจริง = Finance Controller / HR Controller (ฝ่ายมาจากแผนกของตำแหน่ง · private.director_of)
 * ไม่อยู่ในตาราง/ลงเวลา/เงินเดือน (กลุ่ม exec เดิม) · ห้ามลบพนักงาน/สาขา/บัญชี + ห้ามระบบ IT (ตรวจที่เซิร์ฟเวอร์ director-guard.ts)
 * ต่อยอด role-verifier.js — ไม่แก้ไฟล์เดิม */
(function () {
  'use strict';
  if (typeof ROLE_NAME !== 'object' || !ROLE_NAME) return;
  ROLE_NAME.verifier = 'Controller';
  window.DIRECTOR_TH = { fin: 'Finance Controller', hr: 'HR Controller' };
})();
