/* owner-lock-early.js — กันหน้าเมนู 2 ปุ่มโผล่ 1–2 วิ ก่อนหน้าใส่รหัส 6 หลัก (Owner บน PC · 18 ธ.ค. 2569 · เจ้าของร้าน)
 * โหลดก่อน owner.js: ถ้าเครื่องนี้ตั้งรหัส PC ไว้ + ยังไม่หมดเวลา + ไม่มี session → ปิดจอด้วยพื้นหน้าใส่รหัสทันที
 * owner-session.js (โหลดทีหลัง) เติมปุ่มรหัสลงกล่องเดียวกัน หรือเอาออกถ้าไม่ต้องใช้ · ไม่มีกติกาใหม่ — อ่านค่าชุดเดียวกับ owner-session.js */
(function () {
  'use strict';
  try {
    if (navigator.webdriver && !window.__OS_TEST) return;
    const L = typeof OWNER_PWA_LOCK !== 'undefined' ? OWNER_PWA_LOCK : null;
    if (!L || L.mobile || L.standalone()) return;                       // มือถือใช้ล็อกของแอปเดิม
    const v = JSON.parse(localStorage.getItem('amz.owner.pc.v1') || 'null');
    if (!v || v.v !== 1 || localStorage.getItem('amz.owner.pc.strict') === '1') return;
    const idle = (window.__OS_TEST && window.__OS_IDLE_MS) || 30 * 60 * 1000;
    if (Date.now() - Number(localStorage.getItem('amz.owner.pc.last') || 0) >= idle) return;   // หมดเวลา → แบบเดิม
    if (sessionStorage.getItem('amz.it.tok') || sessionStorage.getItem('amz.tok') || sessionStorage.getItem('amz.owner.pc.nopad') === '1') return;
    const el = document.createElement('div');
    el.id = 'owner-lock'; el.dataset.early = '1'; el.setAttribute('aria-busy', 'true');
    document.body.appendChild(el);
    window.__OWNER_LOCK_EARLY = true;
  } catch (e) { /* ไม่ปิดจอถ้าอ่านค่าไม่ได้ */ }
})();
