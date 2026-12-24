/* owner-nav-fold.js — เมนูซ้ายของแอป Owner ย่อ/ขยายเป็นกลุ่ม (18 ธ.ค. 2569 · เจ้าของร้าน: "เมนูยาวมากแล้ว")
 * แตะหัวกลุ่ม (Home · System Health · Connections · Setup · Theme) เพื่อย่อ/ขยาย · จำไว้ในเครื่อง
 * ค่าเริ่ม: ขยายเฉพาะกลุ่มของหน้าที่เปิดอยู่ · ย่อกลุ่มของหน้าที่เปิดอยู่ได้ (24 ธ.ค. 2569 · เจ้าของร้าน "กดกลับ ย่อไม่ได้")
 *   เปลี่ยนไปหน้าใหม่ในกลุ่มที่ย่อไว้ = กลุ่มนั้นขยายให้เอง (เห็นเมนูของหน้าที่เปิด)
 * เฉพาะจอกว้าง (PC/iPad แนวนอน) — มือถือเมนูเป็นแถบล่าง ไม่มีหัวกลุ่ม (owner-tabs.js) จึงไม่ยุ่ง
 * หน้าตาเหมือนเมนู Finance & Accounting ในหลังร้าน (หัวกลุ่มเป็นแถวเมนู · เมนูย่อยเยื้องมีเส้นนำ)
 * ไม่แก้ owner.js: จัดรูปหลังเมนูวาดเสร็จ (owner.js วาดเมนูใหม่ทุกครั้งที่เปลี่ยนหน้า) */
(function () {
  'use strict';
  const KEY = 'amz.oc.navfold.v1';
  const st = document.createElement('style');
  // หน้าตาเดียวกับเมนู Finance & Accounting ในหลังร้าน: หัวกลุ่ม = แถวเมนูเต็ม (ไอคอน + ชื่อ + ลูกศร) · เมนูย่อยเยื้องเข้า มีเส้นนำด้านซ้าย
  st.textContent =
    '@media (min-width:861px){' +
    ':root:root .oc-side .oc-navgroup.onf{display:flex;align-items:center;gap:10px;cursor:pointer;user-select:none;margin:4px 0 0;padding:10px 12px;border-radius:12px;' +
      'font-size:inherit;line-height:1.3;letter-spacing:0;text-transform:none;color:#E4EFE8;opacity:1;transition:background .15s}' +   // ชนิด/น้ำหนัก/ขนาดตัวอักษร = แถวเมนู (owner-font-sync.js + ขนาดจาก fold())
    ':root:root .oc-side .oc-navgroup.onf:hover{background:#164634;color:#fff}' +
    ':root:root .oc-side .oc-navgroup.onf[aria-expanded="true"]{background:rgba(255,255,255,.08);color:#fff}' +
    '.oc-side .oc-navgroup.onf:focus-visible{outline:2px solid #C29A3E;outline-offset:2px}' +
    '.oc-side .onf-ico{display:grid;place-items:center;width:20px;height:20px;flex:none}.oc-side .onf-ico svg{width:20px;height:20px}' +
    '.oc-side .onf-l{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.oc-side .onf-chev{margin-left:auto;width:16px;height:16px;transition:transform .2s;opacity:.75;flex:none}' +
    '.oc-side .oc-navgroup.onf[aria-expanded="false"] .onf-chev{transform:rotate(-90deg)}' +
    '.oc-side a.onf-child{margin:1px 0 1px 21px;padding:7px 10px 7px 12px;border-left:2px solid rgba(255,255,255,.16);border-radius:0 9px 9px 0}' +
    '.oc-side a.onf-child svg{width:16px;height:16px}' +
    '.oc-side a.onf-child[aria-current="page"]{border-left-color:#C29A3E}' +
    '.oc-side a.onf-child.onf-last{margin-bottom:8px}' +
    '.oc-side a.onf-hide{display:none!important}' +
    '}';
  document.head.appendChild(st);
  const ICON = { 'Home': 'branch', 'System Health': 'admin', 'Connections': 'users', 'Setup': 'set', 'Theme': 'design' };
  const CHEV = '<svg class="onf-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } };
  const save = s => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* */ } };

  function groups(side) {   // หัวกลุ่ม + เมนูใต้หัวจนถึงหัวถัดไป
    const out = []; let g = null;
    for (const el of side.children) {
      if (el.matches('h5.oc-navgroup')) { g = { head: el, name: el.dataset.onfName || el.textContent.trim(), links: [] }; out.push(g); }
      else if (g && el.matches('a[data-oc]')) g.links.push(el);
      else if (g && !el.matches('a')) g = null;   // ส่วนอื่น (ปุ่มเมนูหลัก · ผู้ใช้) ไม่อยู่ในกลุ่ม
    }
    return out;
  }
  function apply(g, open) {
    g.head.setAttribute('aria-expanded', open ? 'true' : 'false');
    g.links.forEach(a => a.classList.toggle('onf-hide', !open));
  }
  let lastView = null;
  function fold() {
    const side = document.querySelector('.oc-side');
    if (!side) return;
    const state = load();
    const cur = side.querySelector('a[data-oc][aria-current="page"]'), view = cur ? cur.dataset.oc : '';
    const moved = view !== lastView; lastView = view;   // เปิดหน้าใหม่ = ขยายกลุ่มของหน้านั้น · วาดเมนูซ้ำหน้าเดิม = คงที่ผู้ใช้ย่อไว้
    groups(side).forEach(g => {
      if (!g.links.length) return;
      const active = g.links.some(a => a.getAttribute('aria-current') === 'page');
      if (!g.head.classList.contains('onf')) {
        g.head.dataset.onfName = g.name;
        g.head.classList.add('onf'); g.head.setAttribute('role', 'button'); g.head.tabIndex = 0;
        const ic = typeof icon === 'function' ? icon(ICON[g.name] || 'menu') : '';
        g.head.innerHTML = `<span class="onf-ico">${ic}</span><span class="onf-l">${g.head.textContent}</span>${CHEV}`;
        g.links.forEach((a, i) => { a.classList.add('onf-child'); a.classList.toggle('onf-last', i === g.links.length - 1); });
        const toggle = () => { const s = load(); const open = g.head.getAttribute('aria-expanded') !== 'true'; s[g.name] = open; save(s); apply(g, open); };
        g.head.addEventListener('click', toggle);
        g.head.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
      }
      const row = side.querySelector('a[data-oc]:not([aria-current])');   // ขนาดตัวอักษร = แถวเมนู (ตามธีม)
      if (row) g.head.style.fontSize = getComputedStyle(row).fontSize;
      if (active && moved && state[g.name] === false) { state[g.name] = true; save(state); }
      apply(g, state[g.name] === undefined ? active : state[g.name] === true);
    });
  }
  window.OC_NAV_FOLD = fold;
  const start = () => { fold(); const root = document.getElementById('root'); if (root) new MutationObserver(fold).observe(root, { childList: true }); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
