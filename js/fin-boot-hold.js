/* fin-boot-hold.js — เปิด/รีเฟรชลิงก์ #fin… ไม่เห็นหน้า Today แวบก่อนหน้า Finance (20 ธ.ค. 2569 · เจ้าของร้าน "แอบมีบัก ตอน F5")
 * ต้นเหตุ: หน้าหลังร้านวาดครั้งแรกก่อน finance-embed.js ยืนยันสิทธิ์ Finance → เส้นทาง #fin ยังไม่เปิด → วาด Today ไปก่อน แล้วค่อยวาด Finance
 * แก้: โหลดใน <head> · ถ้าเปิดที่ #fin ซ่อนเนื้อหา #view (แสดงวงหมุน) จนกว่า finance-embed.js จะวาดหน้า Finance / รู้ว่าไม่มีสิทธิ์ / ครบ 6 วิ
 * ไม่แตะเมนู · ไม่แตะเส้นทางอื่น · finance-embed.js เรียก window.FIN_HOLD_END() */
(function () {
  'use strict';
  if (!/^#fin(\/|$)/.test(location.hash)) { window.FIN_HOLD_END = function () {}; return; }
  var d = document.documentElement, done = false;
  d.classList.add('fin-hold');
  var st = document.createElement('style');
  st.textContent = 'html.fin-hold #view>*{visibility:hidden}html.fin-hold #view{position:relative;min-height:50vh}' +
    'html.fin-hold #view::after{content:"";position:absolute;left:50%;top:120px;width:28px;height:28px;margin-left:-14px;border-radius:50%;border:3px solid rgba(23,105,74,.18);border-top-color:#17694A;animation:fin-hold-spin .8s linear infinite}' +
    '@keyframes fin-hold-spin{to{transform:rotate(360deg)}}@media (prefers-reduced-motion:reduce){html.fin-hold #view::after{animation:none}}';
  document.head.appendChild(st);
  var end = window.FIN_HOLD_END = function () { if (done) return; done = true; d.classList.remove('fin-hold'); };
  setTimeout(end, 6000);   // กันค้าง: ช้าเกิน / ไฟล์ Finance โหลดไม่ได้ = แสดงหน้าตามปกติ
  window.addEventListener('hashchange', function () { if (!/^#fin(\/|$)/.test(location.hash)) end(); });
})();
