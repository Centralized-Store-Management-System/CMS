/* app-lock-early.js — เปิดแอปพนักงานที่ติดตั้ง (iPhone/Android) ไม่เห็นหน้าเข้าสู่ระบบแวบ 1–2 วิ ก่อนหน้าใส่รหัส 6 หลัก (20 ธ.ค. 2569 · เจ้าของร้าน)
 * ต้นเหตุ: หน้าลงเวลา/หลังร้านวาดหน้าเข้าสู่ระบบทันที แต่ app-lock.js (หน้าใส่รหัส) โหลดทีหลังหลายไฟล์ → บนมือถือช่องว่างนี้ 1–2 วิ
 * แก้: โหลดต่อจาก <div id="root"> (ก่อนสคริปต์อื่น) · ถ้าเครื่องนี้ผูกรหัสปลดล็อกไว้ + เปิดเป็นแอป → ปิดจอด้วยพื้นสีเดียวกับหน้าใส่รหัสทันที
 * app-lock.js วาดหน้าใส่รหัส (#applock) ทับแล้วเอาพื้นนี้ออก · ไม่ล็อก/โหลดเสร็จแล้วไม่มีหน้าใส่รหัส/ครบ 5 วิ = เอาออก
 * ไม่มีกติกาใหม่ — เงื่อนไขชุดเดียวกับหัว app-lock.js (โหมดแอป · เปิดเอง · ไม่ใช่จากแอป Owner · ไม่ฝังในหน้าอื่น · ไม่ใช่ LINE) */
(function () {
  'use strict';
  try {
    var q = location.search, ua = navigator.userAgent;
    var mobile = /iPhone|iPad|iPod|Android/i.test(ua) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(ua));
    var forced = /[?&]app=1/.test(q) || (/[?&]src=app/.test(q) && mobile) || sessionStorage.getItem('amz.appmode') === '1';
    var isApp = forced || localStorage.getItem('amz.applock.on') === '1' || (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
    var fromOwner = sessionStorage.getItem('amz.fromOwner') === '1' || /[?&]from=owner/.test(q);
    if (!isApp || fromOwner || window.parent !== window || /[?&](lt|liff)=/.test(q)) return;
    var d = JSON.parse(localStorage.getItem('amz.dev') || 'null');
    if (!d || !d.id) return;                       // ยังไม่ผูกรหัสปลดล็อก = เข้าด้วยชื่อผู้ใช้ + PIN ตามเดิม
    var el = document.createElement('div');
    el.id = 'applock-early'; el.setAttribute('aria-busy', 'true'); el.setAttribute('aria-label', 'กำลังเปิดแอป');
    el.style.cssText = 'position:fixed;inset:0;z-index:9998;background:radial-gradient(ellipse at 82% 68%,rgba(77,174,112,.32),transparent 34%),linear-gradient(160deg,#17694A 0%,#0E4A35 48%,#093B2C 100%)';
    var last = localStorage.getItem('amz.unlock.last');   // วอลเปเปอร์ที่หน้าปลดล็อกใช้ครั้งล่าสุด (unlock-theme.js) → ไม่เห็นสีเขียวแวบก่อนเปลี่ยน
    if (last && last.length < 4000 && !/[;{}<>]/.test(last)) el.style.background = last;
    document.body.appendChild(el);
    var gone = false, obs = null;
    var end = function () { if (gone) return; gone = true; if (obs) obs.disconnect(); if (el.parentNode) el.parentNode.removeChild(el); };
    obs = new MutationObserver(function () { if (document.getElementById('applock')) end(); });   // หน้าใส่รหัสขึ้นแล้ว (อยู่ชั้นบนกว่า)
    obs.observe(document.body, { childList: true });
    window.addEventListener('load', function () { setTimeout(function () { if (!document.getElementById('applock')) end(); }, 300); });   // app-lock ตัดสินว่าไม่ล็อก
    setTimeout(end, 5000);                         // กันค้าง
    window.AMZ_APPLOCK_EARLY_END = end;
  } catch (e) { /* อ่านค่าไม่ได้ = ไม่ปิดจอ */ }
})();
