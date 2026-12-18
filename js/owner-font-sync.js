/* แอป Owner / ระบบ IT ใช้ฟอนต์เดียวกับหลังร้าน (เจ้าของร้านขอ 10 ธ.ค. 2569)
 * เดิม: owner-theme.css ตั้ง --font เป็น IBM Plex Sans Thai ตายตัว ไม่ตามที่ร้านเลือกใน System > Design
 *       → หลังร้านเลือกหน้าตาแบบ B (Anuphan + หัวข้อ Prompt) แต่หน้า IT ยังเป็น IBM Plex
 * ใหม่: หลัง applyTheme ทุกครั้ง ตั้ง --font / --display ให้ตรงกับที่หลังร้านได้จริง
 *   หน้าตาแบบ B = ค่าเดียวกับ css/theme-b.css · แบบเดิม = ฟอนต์เนื้อหา/หัวข้อที่เลือกใน Design (theme.js)
 * ไม่แก้ owner-theme.css / CSS ที่ใช้ร่วม · สี/หน้าตาอื่นยังตาม IT Control Center เหมือนเดิม */
(function () {
  'use strict';
  if (typeof applyTheme !== 'function' || applyTheme.__fontSync) return;
  const FALL = '"Leelawadee UI","Noto Sans Thai",Tahoma,sans-serif';
  const B = { font: '"Anuphan","IBM Plex Sans Thai","Leelawadee UI","Noto Sans Thai",sans-serif', display: '"Prompt","Anuphan","Leelawadee UI",sans-serif' };
  /** ฟอนต์ที่หลังร้านใช้ตามธีมของร้าน (export ไว้ให้ชุดทดสอบ) */
  function stacks(t) {
    t = t || {};
    if (document.documentElement.dataset.ui === 'b' || t.ui === 'b') return B;
    const f = t.font || 'IBM Plex Sans Thai', h = t.head || 'Prompt';
    return { font: `"${f}",${FALL}`, display: `"${h}","${f}",${FALL}` };
  }
  function sync(t) {
    const s = stacks(t);
    let st = document.getElementById('owner-font-sync');
    if (!st) { st = document.createElement('style'); st.id = 'owner-font-sync'; }
    document.head.appendChild(st);   // ย้ายไปท้าย head ทุกครั้ง ให้ชนะ CSS ของ Theme ที่โหลดทีหลัง
    // ตัวหนังสือแถบเมนูซ้ายให้เหมือนหลังร้าน (เจ้าของร้านเทียบ 11 ธ.ค. 2569): เดิมเมนูหนา 700 และหัวกลุ่มตัวพิมพ์ใหญ่ห่างๆ (HOME · SYSTEM HEALTH)
    // หลังร้านแบบ B = เมนู 400 / หน้าที่เปิด 600 / หัวกลุ่ม 500 11.5px ตัวพิมพ์ปกติ (css/theme-b.css) · แบบเดิม = ตามธีม prototype: เมนู 700 / หัวกลุ่ม 800 10px
    // เฉพาะจอกว้าง — มือถือ/แท็บเล็ตเป็นแถบล่าง หน้าตาคนละแบบ ไม่แตะ
    const b = s === B, w = b ? 400 : 700, cw = b ? 600 : 700, hd = b ? `500 11.5px` : `800 10px`, ls = b ? '.02em' : '1.5px';
    st.textContent = `:root:root{--font:${s.font};--display:${s.display}}`
      + `@media (min-width:861px){`
      + `:root:root .oc-side a,:root:root .oc-side .oc-navgroup.onf{font-family:var(--font);font-weight:${w}}`   // หัวกลุ่มที่ย่อ/ขยายได้ (owner-nav-fold.js) = แถวเมนู เหมือน Finance & Accounting ในหลังร้าน
      + `:root:root .oc-side a[aria-current="page"]{font-weight:${cw}}`
      + `:root:root .oc-side h4,:root:root .oc-side .oc-navgroup:not(.onf){font:${hd} var(--font);text-transform:none;letter-spacing:${ls}}`
      + `:root:root .oc-side .brand b{font:600 14px/1.25 var(--font)}:root:root .oc-side .brand small{font-size:11.5px}}`;
    if (s === B && !document.getElementById('theme-font-b')) {   // theme.js โหลด Anuphan ให้แล้วตอน data-ui=b · กันกรณีไม่ได้โหลด
      const l = document.createElement('link'); l.id = 'theme-font-b'; l.rel = 'stylesheet';
      l.href = 'https://fonts.googleapis.com/css2?family=Anuphan:wght@400;500;600&display=swap'; document.head.appendChild(l);
    }
  }
  const orig = applyTheme;
  applyTheme = function (raw, opts) {
    const t = orig.apply(this, arguments);
    try { sync(t); } catch (_) { /* */ }
    return t;
  };
  applyTheme.__fontSync = 1;
  try { sync(typeof parseTheme === 'function' ? parseTheme(localStorage.getItem('amz.theme') || '{}') : {}); } catch (_) { /* */ }
  window.OwnerFontSync = { stacks, sync };
})();
