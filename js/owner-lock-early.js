/* owner-lock-early.js — กันหน้าเมนู 2 ปุ่มโผล่ 1–2 วิ ก่อนหน้าใส่รหัส 6 หลัก (Owner บน PC · 18 ธ.ค. 2569 · เจ้าของร้าน)
 * โหลดก่อน owner.js: ถ้าเครื่องนี้ตั้งรหัส PC ไว้ + ยังไม่หมดเวลา + ไม่มี session → ปิดจอด้วยพื้นหน้าใส่รหัสทันที
 * owner-session.js (โหลดทีหลัง) เติมปุ่มรหัสลงกล่องเดียวกัน หรือเอาออกถ้าไม่ต้องใช้ · ไม่มีกติกาใหม่ — อ่านค่าชุดเดียวกับ owner-session.js */
/* OC_LOGIN_HOOK (18 ธ.ค. 2569 · เจ้าของร้าน: "หน้าเข้าสู่ระบบ IT ไม่ควรมี"): ทุกคนเข้าระบบที่ลิงก์หลัก (index.html) ที่เดียว
 * owner.html ในเบราว์เซอร์ (PC / มือถือ) ไม่มีหน้าเข้าสู่ระบบของตัวเองแล้ว → พาไปลิงก์หลัก (เข้าแล้ว Owner กลับมาเมนู 2 ปุ่มเอง · owner-session.js)
 * แอป Owner ที่ติดตั้งบนมือถือ (standalone) ยังใช้หน้าเข้าสู่ระบบเดิม (ชื่อผู้ใช้ + PIN + Authenticator ครั้งแรก → รหัส 6 หลัก)
 * ต้องอยู่ไฟล์นี้ (โหลดก่อน owner.js) เพราะ owner.js เรียกหน้าเข้าสู่ระบบทันทีตอนโหลด ก่อน owner-session.js มาถึง */
window.OC_LOGIN_HOOK = function () {
  try {
    if (navigator.webdriver && !window.__OS_TEST_SINGLE_LOGIN) return false;   // ชุดทดสอบเดิมเข้าระบบผ่านฟอร์มนี้
    const L = typeof OWNER_PWA_LOCK !== 'undefined' ? OWNER_PWA_LOCK : null;
    if (L && L.standalone()) return false;
    ['amz.fromOwner', 'amz.ownerHome'].forEach(k => { try { sessionStorage.removeItem(k); } catch (e) { /* */ } });
    location.replace('index.html');
    return true;
  } catch (e) { return false; }
};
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
