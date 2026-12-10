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
    st.textContent = `:root:root{--font:${s.font};--display:${s.display}}`;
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
