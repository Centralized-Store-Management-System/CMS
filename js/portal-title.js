/* ชื่อแท็บ + ป้ายใต้ชื่อระบบ แยก Owner Portal / Staff Portal (เจ้าของร้านกำหนด 15 ธ.ค. 2569)
   index.html ใช้ร่วมกันทั้ง Owner และพนักงาน → เปิดสองแท็บแล้วแยกไม่ออก
   Owner = "Owner Portal · Administrator for Owner" · คนอื่น = "Staff Portal · Store Operations & Workforce"
   wrap renderNav (app.js) ไม่แก้ไฟล์เดิม · ALERT.base (alert.js) ใช้ชื่อใหม่ต่อท้ายจำนวนแจ้งเตือน */
(function () {
  const BRAND = 'Store Operations & Workforce';
  /* S / ALERT ประกาศด้วย const ในสคริปต์ปกติ → ไม่อยู่ใน window ต้องเช็กด้วย typeof */
  const portal = () => (typeof S !== 'undefined' && S.me ? (S.me.role === 'owner' ? 'owner' : 'staff') : '');
  const titleOf = p => p === 'owner' ? 'Owner Portal · Administrator for Owner' : p === 'staff' ? 'Staff Portal · ' + BRAND : BRAND;
  window.portalTitle = titleOf;
  function apply() {
    const p = portal(), t = titleOf(p);
    if (typeof ALERT !== 'undefined') {
      const n = (document.title.match(/^\((\d+)\) /) || [])[1];
      ALERT.base = t; document.title = (n ? `(${n}) ` : '') + t;
    } else document.title = t;
    const sub = document.getElementById('sb-shop');
    if (sub && p && !sub.dataset.portal) {
      sub.dataset.portal = p;
      sub.textContent = p === 'owner' ? 'Administrator for Owner' + (sub.textContent && sub.textContent !== 'Back Office' ? ' · ' + sub.textContent : '') : 'Staff Portal · ' + sub.textContent;
    }
  }
  if (typeof renderNav === 'function') {
    const orig = renderNav;
    renderNav = function () { const sub = document.getElementById('sb-shop'); if (sub) delete sub.dataset.portal; const r = orig.apply(this, arguments); apply(); return r; };
  }
  // กลับหน้า Login / ยังไม่เข้าระบบ → ชื่อกลาง
  document.addEventListener('DOMContentLoaded', apply);
  setInterval(() => { if (!(typeof S !== 'undefined' && S.me) && document.title.replace(/^\(\d+\) /, '') !== BRAND) apply(); }, 3000);
})();
