/* เมนูตั้งค่า "เข้าใช้งานด้วยรหัส 6 หลัก" (รหัสปลดล็อกแอปแบบแอปธนาคาร) — กดเปิดเองได้ ไม่ต้องรอระบบชวน
 *
 * ปัญหาที่แก้: ระบบชวนตั้งรหัสเฉพาะตอนมือถือบอกว่าเป็น "แอปที่ติดตั้ง" (standalone) เท่านั้น
 *   ถ้าติดตั้งไม่ถูกวิธี (เช่น iPhone ที่ไม่ได้เปิดสวิตช์ "เปิดเป็นเว็บแอป") จะไม่มีหน้าตั้งรหัสเลย
 *   → ต้องใส่ชื่อผู้ใช้ + PIN (+ Authenticator สำหรับ owner) ทุกครั้ง โดยไม่มีทางเปิดเอง
 * ที่อยู่ของเมนู:
 *   - แอป Owner: ระบบ IT › วิธีเข้าระบบ → การ์ด "เข้าใช้งานด้วยรหัส 6 หลัก (เครื่องนี้)" (owner-pwa-lock.js optIn)
 *   - หลังร้าน: My Account (แตะชื่อตัวเองที่แถบซ้าย) → "เข้าใช้งานด้วยรหัส 6 หลัก" (app-lock.js)
 * มือถือ / แท็บเล็ตเท่านั้น · ไม่เพิ่มปุ่มหน้าแรกของแอป Owner (กติกาใน AGENTS.md) · ไม่แก้ owner.js / app.js
 */
'use strict';
(function () {
  const ua = navigator.userAgent;
  const mobile = /iPhone|iPad|iPod|Android/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const e2 = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const T = typeof toast === 'function' ? toast : () => {};

  /* ---------- แอป Owner: ระบบ IT › วิธีเข้าระบบ ---------- */
  if (typeof ocAuth === 'function' && typeof OWNER_PWA_LOCK !== 'undefined') {
    const card = () => {
      const L = OWNER_PWA_LOCK, on = L.hasVault();
      const body = !L.mobile
        ? '<p class="muted" style="margin:0">ใช้ได้บนมือถือ / แท็บเล็ต · เปิดหน้านี้ในแอป Owner บนมือถือแล้วกดตั้งรหัส</p>'
        : on
          ? '<p style="margin:0 0 10px"><span class="chip ok">เปิดใช้แล้วบนเครื่องนี้</span> เปิดแอปครั้งต่อไปใส่รหัส 6 หลักอย่างเดียว ไม่ต้องใส่ชื่อผู้ใช้หรือ Authenticator</p><div class="actions" style="margin:0"><button class="btn" data-alm="off">ยกเลิกบนเครื่องนี้</button></div>'
          : '<p style="margin:0 0 10px">ตั้งรหัส 6 หลักให้เครื่องนี้ ครั้งต่อไปเปิดแอปใส่รหัสอย่างเดียว ไม่ต้องใส่ชื่อผู้ใช้ + PIN + Authenticator ทุกครั้ง</p><div class="actions" style="margin:0"><button class="btn primary" data-alm="on">ตั้งรหัส 6 หลัก</button></div>';
      // ไม่ใช้ h3 — หน้า IT ย่อหัวข้อ h3 อัตโนมัติ (owner-fold.js) การ์ดนี้ต้องเห็นทันที
      return `<div class="group pad" id="alm-card" style="margin:12px 0"><p style="margin:0 0 8px;font-weight:700;font-size:16px">🔒 เข้าใช้งานด้วยรหัส 6 หลัก (เครื่องนี้)</p>${body}</div>`;
    };
    const a0 = ocAuth;
    window.ocAuth = function () {
      let c = ''; try { c = card(); } catch (_) { /* ไม่ให้หน้าเดิมพัง */ }
      const h = a0.apply(this, arguments);
      const at = h.indexOf('</h1>');
      return at < 0 ? c + h : h.slice(0, at + 5) + c + h.slice(at + 5);
    };
    document.addEventListener('click', async ev => {
      const b = ev.target.closest('[data-alm]'); if (!b) return;
      ev.preventDefault();
      const L = OWNER_PWA_LOCK, redraw = () => { try { if (typeof ocMain === 'function' && OC.view === 'auth') ocMain(ocAuth()); } catch (_) { /* */ } };
      if (b.dataset.alm === 'on') {
        if (!S.token) return T('เข้าสู่ระบบก่อน แล้วกดตั้งรหัสอีกครั้ง');
        b.disabled = true;
        try { if (await L.optIn(S.token)) T('ตั้งรหัสแล้ว ครั้งต่อไปเปิดแอปใส่รหัส 6 หลักได้เลย'); } finally { b.disabled = false; redraw(); }
      } else if (confirm('ยกเลิกการเข้าด้วยรหัส 6 หลักบนเครื่องนี้? ครั้งต่อไปต้องเข้าด้วยชื่อผู้ใช้ + PIN + Authenticator')) {
        L.clear(); T('ยกเลิกแล้ว'); redraw();
      }
    }, true);
  }

  /* ---------- หลังร้าน: My Account ---------- */
  if (typeof openSheet === 'function' && typeof ACT === 'object' && !/owner\.html$/.test(location.pathname)) {
    const section = () => {
      if (!S.me) return '';
      const head = '<h3 class="h3">เข้าใช้งานด้วยรหัส 6 หลัก</h3><div class="group pad">';
      if (S.me.uid === 'owner' || S.me.role === 'owner')
        return head + '<p class="muted" style="margin:0">บัญชี owner ตั้งที่แอป Owner › ระบบ IT › วิธีเข้าระบบ</p></div>';
      if (!S.me.uid) return head + '<p class="muted" style="margin:0">ต้องมีชื่อผู้ใช้ (Users) ก่อน ให้ Owner/Admin สร้างให้ แล้วเข้าด้วยชื่อผู้ใช้ + PIN</p></div>';
      if (!mobile) return head + '<p class="muted" style="margin:0">ใช้ได้บนมือถือ / แท็บเล็ต</p></div>';
      const on = window.AMZ_APPLOCK && window.AMZ_APPLOCK.has();
      return head + (on
        ? '<p style="margin:0"><span class="chip ok">เปิดใช้แล้วบนเครื่องนี้</span> เปิดแอปครั้งต่อไปใส่รหัส 6 หลักอย่างเดียว · ยกเลิก: กด "ลืมรหัส" ที่หน้าใส่รหัส</p></div>'
        : '<p style="margin:0 0 10px">ตั้งรหัส 6 หลักให้เครื่องนี้ ครั้งต่อไปเปิดแอปใส่รหัสอย่างเดียว ไม่ต้องพิมพ์ชื่อผู้ใช้ + PIN</p><div class="actions" style="margin:0"><button class="btn primary" data-a="appLockOn">ตั้งรหัส 6 หลัก</button></div></div>');
    };
    const os0 = openSheet;
    window.openSheet = function (html) {
      try {
        if (typeof html === 'string' && html.indexOf('<h3>My Account</h3>') === 0) {
          const mark = '<h3 class="h3">การแสดงผลเฉพาะเครื่องนี้</h3>', s = section();
          if (s) html = html.indexOf(mark) >= 0 ? html.replace(mark, s + mark) : html + s;
          arguments[0] = html;
        }
      } catch (_) { /* ไม่ให้ My Account พัง */ }
      return os0.apply(this, arguments);
    };
    ACT.appLockOn = () => {
      try { sessionStorage.setItem('amz.applock.now', '1'); } catch (_) { /* */ }
      if (window.AMZ_APPLOCK) { closeSheet(); window.AMZ_APPLOCK.setup(); return; }
      // หน้านี้ยังไม่ได้เปิดโหมดแอป (มือถือเปิดแบบเบราว์เซอร์) → เปิดให้เครื่องนี้ แล้วโหลดหน้าใหม่ ระบบจะถามตั้งรหัสทันที
      try { localStorage.setItem('amz.applock.on', '1'); } catch (_) { /* */ }
      location.reload();
    };
  }
})();
