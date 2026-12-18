/* owner-nav-fold.js — เมนูซ้ายของแอป Owner ย่อ/ขยายเป็นกลุ่ม (18 ธ.ค. 2569 · เจ้าของร้าน: "เมนูยาวมากแล้ว")
 * แตะหัวกลุ่ม (Home · System Health · Connections · Setup · Theme) เพื่อย่อ/ขยาย · จำไว้ในเครื่อง
 * กลุ่มที่มีหน้าที่เปิดอยู่ขยายเสมอ · ค่าเริ่ม: ขยายเฉพาะกลุ่มของหน้าที่เปิดอยู่
 * เฉพาะจอกว้าง (PC/iPad แนวนอน) — มือถือเมนูเป็นแถบล่าง ไม่มีหัวกลุ่ม (owner-tabs.js) จึงไม่ยุ่ง
 * ไม่แก้ owner.js: จัดรูปหลังเมนูวาดเสร็จ (owner.js วาดเมนูใหม่ทุกครั้งที่เปลี่ยนหน้า) */
(function () {
  'use strict';
  const KEY = 'amz.oc.navfold.v1';
  const st = document.createElement('style');
  st.textContent =
    '@media (min-width:861px){' +
    '.oc-side .oc-navgroup.onf{display:flex;align-items:center;gap:8px;cursor:pointer;user-select:none;border-radius:10px;padding:8px 10px;margin:10px 4px 2px;transition:background .15s}' +
    '.oc-side .oc-navgroup.onf:hover{background:rgba(255,255,255,.08)}' +
    '.oc-side .oc-navgroup.onf:focus-visible{outline:2px solid currentColor;outline-offset:2px}' +
    '.oc-side .onf-chev{margin-left:auto;width:16px;height:16px;transition:transform .2s;opacity:.8;flex:none}' +
    '.oc-side .oc-navgroup.onf[aria-expanded="false"] .onf-chev{transform:rotate(-90deg)}' +
    '.oc-side .onf-n{font-size:10.5px;opacity:.7;font-weight:600;letter-spacing:0}' +
    '.oc-side .oc-navgroup.onf[aria-expanded="true"] .onf-n{display:none}' +
    '.oc-side a.onf-hide{display:none!important}' +
    '}';
  document.head.appendChild(st);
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
  function fold() {
    const side = document.querySelector('.oc-side');
    if (!side) return;
    const state = load();
    groups(side).forEach(g => {
      if (!g.links.length) return;
      const active = g.links.some(a => a.getAttribute('aria-current') === 'page');
      if (!g.head.classList.contains('onf')) {
        g.head.dataset.onfName = g.name;
        g.head.classList.add('onf'); g.head.setAttribute('role', 'button'); g.head.tabIndex = 0;
        g.head.insertAdjacentHTML('beforeend', `<span class="onf-n">${g.links.length}</span>${CHEV}`);
        const toggle = () => { const s = load(); const open = g.head.getAttribute('aria-expanded') !== 'true'; s[g.name] = open; save(s); apply(g, open || g.links.some(a => a.getAttribute('aria-current') === 'page')); };
        g.head.addEventListener('click', toggle);
        g.head.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
      }
      apply(g, active || state[g.name] === true);
    });
  }
  window.OC_NAV_FOLD = fold;
  const start = () => { fold(); const root = document.getElementById('root'); if (root) new MutationObserver(fold).observe(root, { childList: true }); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
