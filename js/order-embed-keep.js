/* Live Orders / Web Admin Portal ในหลังร้าน: ไม่สร้างกรอบใหม่ทุกครั้งที่หน้าจอวาดใหม่ (เจ้าของร้านเจอ 12 ธ.ค. 2569)
 * เดิม: ownerPortalView() (order-link.js) ขอตั๋ว SSO + สร้าง iframe ใหม่ทุกครั้งที่ App.render ทำงาน
 *   ซึ่งเกิดบ่อย (ข้อมูลอัปเดตทุกนาที / ตัวเลขรออนุมัติเปลี่ยน) → ตั๋ว 2 ใบในวินาทีเดียว → 2 กรอบแย่งกันเข้าระบบ
 *   หลักฐาน "มาจากหลังร้าน" (ใช้ครั้งเดียว) ถูกกรอบแรกใช้ไป กรอบที่เหลือขึ้น "เข้าสู่ระบบผ่าน Staff Portal"
 *   และถ้ากดปุ่มนั้นในกรอบ ได้หน้าหลังร้านซ้อนอยู่ในหลังร้าน
 * ใหม่: อยู่หน้าเดิม (hash เดิม) และกรอบของหน้านั้นยังเปิดอยู่ → ไม่วาดเนื้อหาใหม่ (อัปเดตแค่แถบเมนู)
 *   ปุ่ม "โหลดใหม่" / "ลองอีกครั้ง" ยังขอตั๋วใหม่ได้ตามเดิม (เรียก loadOwnerPortalFrame ตรง) · ไม่แก้ order-link.js */
(function () {
  'use strict';
  if (typeof App === 'undefined' || App.__orderKeep) return;
  const PAGES = { orders: 'จัดการออเดอร์ LIVE', catalog: 'Web Admin Portal' };
  const pageOf = h => { const k = String(h || '').replace(/^#/, '').split('/')[0]; return PAGES[k] ? k : ''; };
  /** กรอบของหน้านี้ยังเปิดอยู่ในหน้าจอหรือไม่ (iframe ของ order-link.js ตั้ง title = ชื่อหน้า) */
  function alive(page) {
    const f = document.querySelector('#view .cms-live-orders-iframe');
    return !!(f && f.isConnected && f.title === PAGES[page]);
  }
  let lastHash = location.hash;
  const ar = App.render;
  App.render = function () {
    const h = location.hash, prev = lastHash; lastHash = h;
    const page = pageOf(h);
    if (page && h === prev && S && S.me && alive(page)) {
      try { if (typeof renderNav === 'function') renderNav(page); } catch (_) { /* แถบเมนูวาดไม่ได้ก็ไม่เป็นไร */ }
      return;
    }
    return ar.apply(this, arguments);
  };
  App.__orderKeep = 1;
  window.OrderEmbedKeep = { alive, pageOf };
})();
