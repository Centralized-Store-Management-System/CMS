/* ลิงก์ Owner เดิม (owner.html) ซ่อนไว้ก่อน (17 ธ.ค. 2569 · เจ้าของร้าน): ใช้ลิงก์หลักลิงก์เดียว (index.html) แยกตามตำแหน่ง
 * - เปิด owner.html แล้วเจอหน้าแรก (2 ปุ่ม) บนเครื่องที่ Owner ไม่เคยเข้า → แทนด้วยข้อความ "ย้ายไปลิงก์ใหม่" + ปุ่มไปลิงก์หลัก (พาไปเองใน 5 วิ)
 * - ไม่กระทบทางเข้าระบบ IT: ปุ่ม "ระบบ IT" ในหลังร้าน (owner.html#it ใช้ session เดิม) · หน้าเข้าสู่ระบบของระบบ IT ยังใช้ได้
 * - เปิดลิงก์ Owner กลับ: ตั้ง OWNER_LINK_OPEN = true แล้วเพิ่ม ?v= ใน owner.html
 * ไฟล์แยก ไม่แก้ owner.js / owner-landing.js */
(function () {
  const OWNER_LINK_OPEN = false;
  if (OWNER_LINK_OPEN) return;
  if (navigator.webdriver && !window.__OM_TEST) return;   // ชุดทดสอบเดิมของหน้าแรกแอป Owner ยังทดสอบปุ่มได้ (ชุดทดสอบของไฟล์นี้เปิดเอง)
  // เครื่องที่ Owner เคยเข้าระบบ (owner-home.js) → หน้าแรกแอป Owner ใช้ได้ตามเดิม (ออกจากระบบ IT แล้วกลับหน้าเมนู 2 ปุ่ม · เจ้าของร้าน 17 ธ.ค. 2569)
  try { if (localStorage.getItem('amz.ownerSeen') === '1') return; } catch (e) { /* */ }
  const NEW = 'index.html';
  let timer = 0;
  function swap() {
    const land = document.querySelector('#root .oc-land');
    if (!land || land.dataset.moved) return;
    land.dataset.moved = '1';
    const inner = land.querySelector('.oc-land-in') || land;
    inner.innerHTML = `<div class="oc-land-head"><div><b>ย้ายไปลิงก์ใหม่แล้ว</b><small>Store Operations &amp; Workforce</small></div></div>
      <p style="line-height:1.7;color:#1d2b24;background:#fff;border-radius:12px;padding:12px 14px">ลิงก์นี้ปิดใช้งานชั่วคราว — ทุกตำแหน่งเข้าระบบที่ลิงก์หลักลิงก์เดียว แล้วระบบพาไปหน้าของตำแหน่งเอง<br>
      <small style="color:#5b6b63">Owner เข้าระบบแล้วเลือก "จัดการร้าน" หรือ "ระบบ IT" ได้ที่ลิงก์ใหม่</small></p>
      <a class="btn primary" href="${NEW}" style="display:block;text-align:center;margin-top:14px">ไปลิงก์ใหม่</a>
      <p class="muted" style="margin-top:10px;font-size:12px;text-align:center">กำลังพาไปใน <span id="om-n">5</span> วินาที…</p>`;
    let n = 5;
    clearInterval(timer);
    timer = setInterval(() => { n--; const s = document.getElementById('om-n'); if (s) s.textContent = n; if (n <= 0) { clearInterval(timer); location.replace(NEW); } }, 1000);
  }
  const watch = () => { swap(); new MutationObserver(swap).observe(document.body, { childList: true, subtree: true }); };
  if (document.body) watch(); else document.addEventListener('DOMContentLoaded', watch);
})();
