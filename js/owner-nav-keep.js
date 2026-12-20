/* owner-nav-keep.js — เมนูแอป Owner ไม่ดีดกลับ (20 ธ.ค. 2569 · เจ้าของร้าน: "กด Mascot แสดงหน้าถูกต้อง แต่เมนูดีดกลับ")
 * ต้นเหตุ: ocShell() วาดทั้งหน้าใหม่ทุกครั้งที่เปลี่ยนหน้า → แถบเมนูล่าง (มือถือ · เลื่อนซ้าย-ขวา) / เมนูซ้าย (คอม · เลื่อนขึ้น-ลง) กลับไปต้นแถบ
 *   เมนูที่อยู่ท้ายแถบ (Theme › Mascot · Setup …) จึงหายจากจอทั้งที่หน้าเปิดถูก
 * แก้: จำตำแหน่งเลื่อนของ .oc-side ไว้ตลอด → แถบใหม่ที่วาดขึ้นมา คืนตำแหน่งเดิม แล้วเลื่อนให้เมนูของหน้าที่เปิดอยู่ในจอ (ไม่แตะ owner.js)
 * ชุดทดสอบ tests/web/owner_nav_keep_test.py */
(function () {
  'use strict';
  const pos = { left: 0, top: 0 };
  let seen = null;
  document.addEventListener('scroll', e => {   // จำตำแหน่งตอนผู้ใช้เลื่อนแถบเมนู
    const s = e.target; if (s && s.classList && s.classList.contains('oc-side')) { pos.left = s.scrollLeft; pos.top = s.scrollTop; }
  }, true);
  function keep() {
    const side = document.querySelector('.oc-side'); if (!side || side === seen) return;
    seen = side;
    side.scrollLeft = pos.left; side.scrollTop = pos.top;   // คืนตำแหน่งเดิม
    const a = side.querySelector('a[aria-current="page"]'); if (!a || a.offsetParent === null) return;
    const sr = side.getBoundingClientRect(), ar = a.getBoundingClientRect();
    if (side.scrollWidth > side.clientWidth + 2) {   // แถบล่าง (มือถือ): เมนูของหน้านี้ต้องอยู่ในจอ
      if (ar.left < sr.left + 8 || ar.right > sr.right - 8) side.scrollLeft += (ar.left + ar.width / 2) - (sr.left + sr.width / 2);
    } else if (side.scrollHeight > side.clientHeight + 2) {   // เมนูซ้าย (คอม)
      if (ar.top < sr.top + 8 || ar.bottom > sr.bottom - 8) side.scrollTop += (ar.top + ar.height / 2) - (sr.top + sr.height / 2);
    }
    pos.left = side.scrollLeft; pos.top = side.scrollTop;
  }
  new MutationObserver(() => requestAnimationFrame(keep)).observe(document.documentElement, { childList: true, subtree: true });
  window.OC_NAV_KEEP = { keep, pos };
})();
