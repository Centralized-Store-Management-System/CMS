/* pwa-icon.js — ปุ่มติดตั้งแอปหน้าตาเดียวกันทุกหน้าจอ (19 ธ.ค. 2569 · เจ้าของร้าน "โหลด App icon ยังโผล่มา … เช็คทุกหน้าจอ")
 * เดิม: หน้าเข้าสู่ระบบ = ไอคอนแอปมุมขวาบน (login-hero.js) แต่หน้าอื่นยังเป็นปุ่มตัวหนังสือ "📲 ติดตั้งแอป" (แอปลงเวลาตัวหนังสือตกบรรทัด · แอป Owner · เมนูซ้ายหลังร้าน)
 * ใหม่: ทุกปุ่ม [data-pwa] ที่ pwa.js สร้าง = แคปซูลไอคอนแอป + ลูกศรดาวน์โหลด (ไม่มีตัวหนังสือ · บอกชื่อตอนชี้/อ่านหน้าจอ)
 *   ไอคอนตามแอปของหน้านั้น (manifest) · หน้าเข้าสู่ระบบ/ตั้ง PIN (#pwa-login) ให้ login-hero.js จัดเหมือนเดิม · ไม่แตะการติดตั้ง (pwa.js) */
(function () {
  'use strict';
  const DL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7 11l5 5 5-5M5 20h14"/></svg>';
  function icon() {
    const m = (document.querySelector('link[rel="manifest"]') || { getAttribute: () => '' }).getAttribute('href') || '';
    return /finance-controller/.test(m) ? 'icons/ctrl-fin-192.png' : /hr-controller/.test(m) ? 'icons/ctrl-hr-192.png' : /owner/.test(m) ? 'icons/owner-192.png' : /clock|staff-portal/.test(m) ? 'icons/clock-192.png' : 'icons/app-192.png';
  }
  const st = document.createElement('style');
  st.textContent = '.pwa-ico{display:inline-grid!important;grid-auto-flow:column;align-items:center;gap:6px;height:40px;min-height:0!important;padding:0 10px 0 4px!important;border-radius:999px!important;background:#fff!important;color:#17694A!important;border:1px solid rgba(16,36,27,.1)!important;box-shadow:0 4px 14px -6px rgba(16,36,27,.35);cursor:pointer;width:auto!important;flex:none;margin:0!important;line-height:1}'
    + '.pwa-ico img{width:32px;height:32px;border-radius:50%;display:block}.pwa-ico svg{width:16px;height:16px}.pwa-ico[hidden]{display:none!important}'
    + '.pwa-ico:hover{transform:translateY(-1px)}.pwa-ico:focus-visible{outline:3px solid #E7B873;outline-offset:2px}';
  (document.head || document.documentElement).appendChild(st);
  function dress(b) {
    if (b.id === 'pwa-login' || b.classList.contains('lh-install') || b.dataset.pwaIco) return;   // หน้าเข้าสู่ระบบ: login-hero.js จัดเอง
    const label = (b.textContent || '').replace(/^\W+/, '').trim() || 'ติดตั้งแอปบนเครื่องนี้';
    b.dataset.pwaIco = '1'; b.classList.add('pwa-ico'); b.style.marginTop = '';
    b.setAttribute('aria-label', label); b.title = label;
    b.innerHTML = `<img src="${icon()}" alt="" width="32" height="32">${DL}`;
  }
  const run = () => document.querySelectorAll('[data-pwa]').forEach(dress);
  new MutationObserver(run).observe(document.documentElement, { childList: true, subtree: true });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
  window.PWA_ICON = { dress, icon };
})();
