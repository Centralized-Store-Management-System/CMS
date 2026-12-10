/* ปุ่ม "ปิด ✕" ให้ทุกหน้าเอกสารที่ระบบเปิดเป็นหน้าต่างใหม่ (เจ้าของร้านเจอ 10 ธ.ค. 2569: แอปบนมือถือเปิดหนังสือรับรองแล้วปิดไม่ได้)
 * หน้าเอกสาร (หนังสือรับรอง · รายงาน PDF · ตารางงาน · สลิป · เอกสาร Finance …) เขียนลงหน้าต่างว่างที่ window.open('') เปิดไว้
 * ในแอปที่ติดตั้ง (iPhone / iPad) หน้าต่างนั้นไม่มีแถบเบราว์เซอร์ → ไม่มีทางปิด
 * ไฟล์นี้ wrap window.open: ถ้าเปิดหน้าต่างว่าง จะคอยใส่ปุ่ม "ปิด" มุมขวาบนให้ (ซ่อนตอนพิมพ์) จนกว่าหน้าต่างจะปิด
 *   - หน้าที่มีปุ่มปิดของตัวเองแล้ว (closeDoc / [data-doc-close]) ไม่ใส่ซ้ำ
 *   - หน้าต่างที่ไปเว็บอื่น (เช่น ระบบออเดอร์) อ่านไม่ได้ → เลิกตรวจเอง
 * ไม่แก้ไฟล์เดิมที่สร้างเอกสาร */
(function () {
  'use strict';
  if (window.__docClose) return; window.__docClose = 1;
  const BLANK = u => u == null || u === '' || u === 'about:blank';
  function closeWin(w) {
    try { w.close(); } catch (_) { /* */ }
    setTimeout(() => {
      try {
        if (w.closed) return;
        if (w.history.length > 1) { w.history.back(); return; }
        w.document.body.innerHTML = '<p style="font:16px/1.6 system-ui,sans-serif;padding:28px;text-align:center">ปิดหน้านี้ได้เลย<br><small>ปัดหน้าจอลง หรือกดปุ่มย้อนกลับ / เสร็จสิ้น ของเครื่อง</small></p>';
      } catch (_) { /* */ }
    }, 350);
  }
  function hasOwn(d) {
    return !!(d.querySelector('[data-doc-close]') || [...d.querySelectorAll('button,a')].some(b => /closeDoc|window\.close/.test(b.getAttribute('onclick') || '')));
  }
  function inject(w) {
    let d; try { d = w.document; } catch (_) { return 'stop'; }   // ไปเว็บอื่นแล้ว
    if (!d || !d.body || hasOwn(d)) return;
    if (!d.body.textContent.trim() && !d.body.children.length) return;   // ยังว่าง (รอเอกสาร)
    const en = /^en/i.test(d.documentElement.lang || '');
    const st = d.createElement('style'); st.setAttribute('data-doc-close', '');
    st.textContent = '.doc-close-x{position:fixed;top:calc(10px + env(safe-area-inset-top,0px));right:12px;z-index:2147483647;font:600 15px/1 system-ui,-apple-system,"Noto Sans Thai",sans-serif;padding:11px 16px;border-radius:999px;border:1px solid rgba(0,0,0,.18);background:#fff;color:#123;box-shadow:0 4px 14px rgba(0,0,0,.16);cursor:pointer}'
      + '@media print{.doc-close-x{display:none!important}}';
    const b = d.createElement('button');
    b.type = 'button'; b.className = 'doc-close-x'; b.setAttribute('data-doc-close', ''); b.setAttribute('aria-label', en ? 'Close' : 'ปิด');
    b.textContent = en ? 'Close ✕' : 'ปิด ✕';
    b.addEventListener('click', ev => { ev.preventDefault(); closeWin(w); });
    (d.head || d.body).appendChild(st); d.body.appendChild(b);
  }
  function watch(w) {
    let n = 0;
    const t = setInterval(() => {
      n++;
      let closed = true; try { closed = w.closed; } catch (_) { /* */ }
      if (closed || n > 1800) return clearInterval(t);   // ไม่เกิน ~30 นาที
      try { if (inject(w) === 'stop') clearInterval(t); } catch (_) { clearInterval(t); }
    }, 400);   // เอกสารที่เขียนใหม่ (document.open) ปุ่มหาย → รอบถัดไปใส่ให้ใหม่
  }
  const open0 = window.open;
  window.open = function (url) {
    const w = open0.apply(window, arguments);
    try { if (w && BLANK(url)) watch(w); } catch (_) { /* */ }
    return w;
  };
  window.DocClose = { inject, closeWin };
})();
