/* login-mascot.js — ตัวการ์ตูนยืนบนช่อง Username มุมขวาของการ์ดหน้าเข้าสู่ระบบ (19 ธ.ค. 2569 · เจ้าของร้าน)
 * วางตำแหน่ง: เท้าแตะขอบบนของช่อง Username ชิดขวา · ความสูงคำนวณจากที่ว่างจริง (ไม่ทับชื่อระบบ / หัวข้อ / ช่องกรอก)
 *   ข้อความใต้ "Sign in" เว้นที่ขวาให้ (ตัดบรรทัดเองบนจอแคบ) · จอแคบจนวางไม่พอ = ไม่แสดง
 * ท่าทาง: ปกติ = กระโดดเบาๆ (idle) · แตะตัว / กรอก Username เสร็จ / กด Sign in = ดีใจ (cheer) 2 วิ · เข้าไม่ผ่าน = ส่ายตัว
 *   ผู้ใช้ตั้ง "ลดการเคลื่อนไหว" ในเครื่อง = ภาพนิ่ง ไม่ขยับ
 * ตั้งค่า: Owner App › Theme › Mascot (theme-api key login_mascot · เปิด/ปิด · ขนาด · ทักทาย) · จำค่าในเครื่อง amz.login.mascot.v1 (เปิดหน้าไม่กระพริบ)
 * ไม่แตะ id ช่อง / การเข้าระบบ · ไม่แสดงบนหน้าตั้ง PIN ครั้งแรก (section[data-shr]) */
(function () {
  'use strict';
  const CSS = 'css/login-mascot.css?v=1.0.0';
  const IMG = { idle: 'assets/mascot/idle.webp', cheer: 'assets/mascot/cheer.webp', still: 'assets/mascot/still.webp' };
  const CACHE = 'amz.login.mascot.v1';
  const API = () => (typeof AMZ_API === 'string' && AMZ_API) ? AMZ_API.replace(/\/[^/]*$/, '/theme-api?key=login_mascot') : '';
  const SIZE = { s: 0.85, m: 1, l: 1.15 };
  const RATIO = 234 / 240;   // กว้าง / สูง ของภาพ
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clean = c => { c = c && typeof c === 'object' ? c : {}; return { on: c.on !== false, size: SIZE[c.size] ? c.size : 'm', react: c.react !== false }; };
  let cfg = clean((() => { try { return JSON.parse(localStorage.getItem(CACHE) || 'null'); } catch (e) { return null; } })());
  let fetched = false, cheerT = 0;

  function loadCss() {
    if (document.querySelector('link[data-lm]')) return;
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = CSS; l.dataset.lm = '1'; document.head.appendChild(l);
  }
  // ขนาดพื้นฐานตามจอ แล้วคูณขนาดที่ Owner เลือก · ไม่เกินที่ว่างจริงระหว่างชื่อระบบกับช่อง Username
  function place(card, el) {
    const inp = card.querySelector('#lg-code'); if (!inp) return;
    const cr = card.getBoundingClientRect(), ir = inp.getBoundingClientRect();
    const brand = card.querySelector('.brand b') || card.querySelector('.brand');
    const roof = brand ? brand.getBoundingClientRect().bottom - cr.top + 8 : 0;
    const floor = ir.top - cr.top + 5;                       // เท้าเหยียบขอบบนช่อง 5px
    const base = cr.width >= 400 ? 112 : cr.width >= 330 ? 100 : 86;
    const h = Math.round(Math.min(base * SIZE[cfg.size], floor - roof));
    if (h < 64) { el.hidden = true; card.style.removeProperty('--lm-w'); return; }
    el.hidden = false;
    el.style.height = h + 'px'; el.style.width = Math.round(h * RATIO) + 'px';
    el.style.top = (floor - h) + 'px';
    el.style.right = Math.max(8, cr.right - ir.right + 2) + "px";
    card.style.setProperty('--lm-w', Math.round(h * RATIO) + 'px');
  }
  function play(el, pose) {
    if (still() || !cfg.react) return;
    const img = el.querySelector('img'); clearTimeout(cheerT);
    if (pose === 'shake') { el.classList.remove('lm-shake'); void el.offsetWidth; el.classList.add('lm-shake'); return; }
    img.src = IMG.cheer; el.classList.add('lm-cheer');
    cheerT = setTimeout(() => { img.src = IMG.idle; el.classList.remove('lm-cheer'); }, 2000);
  }
  function mount() {
    const card = document.querySelector('#root section.login.lh:not([data-shr]) .login-card');
    const old = document.querySelector('.lm');
    if (!card || !cfg.on || !card.querySelector('#lg-code')) { if (old) { old.closest('.login-card') && old.closest('.login-card').classList.remove('lm-on'); old.remove(); } return; }
    if (old && card.contains(old)) { place(card, old); return; }
    loadCss();
    const el = document.createElement('div'); el.className = 'lm'; el.setAttribute('aria-hidden', 'true');
    el.innerHTML = `<img src="${still() ? IMG.still : IMG.idle}" alt="" draggable="false" decoding="async">`;
    card.classList.add('lm-on'); card.appendChild(el);
    place(card, el);
    if (!still()) { const pre = new Image(); pre.src = IMG.cheer; }   // โหลดท่าดีใจไว้ก่อน สลับแล้วไม่วูบ
    el.addEventListener('click', () => play(el, 'cheer'));
    const code = card.querySelector('#lg-code');
    code.addEventListener('change', () => { if (code.value.trim().length >= 3) play(el, 'cheer'); });
    const btn = card.querySelector('[data-a="login"]'); if (btn) btn.addEventListener('click', () => play(el, 'cheer'));
    const err = card.querySelector('#lg-err');
    if (err) new MutationObserver(() => { if (err.textContent.trim()) play(el, 'shake'); }).observe(err, { childList: true, characterData: true, subtree: true });
    if (!fetched) refresh();
  }
  async function refresh() {
    fetched = true; const u = API(); if (!u) return;
    try {
      const r = await fetch(u, { cache: 'no-store' }); const p = await r.json();
      if (!p || !p.ok) return;
      const n = clean(p.config);
      try { localStorage.setItem(CACHE, JSON.stringify(n)); } catch (e) { /* */ }
      if (JSON.stringify(n) !== JSON.stringify(cfg)) { cfg = n; const o = document.querySelector('.lm'); if (o) { o.closest('.login-card').classList.remove('lm-on'); o.remove(); } mount(); }
    } catch (e) { /* ใช้ค่าในเครื่อง */ }
  }
  new MutationObserver(mount).observe(document.documentElement, { childList: true, subtree: true });
  addEventListener('resize', () => { const el = document.querySelector('.lm'); if (el) place(el.closest('.login-card'), el); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(mount);   // ตัวหนังสือโหลดเสร็จ ความสูงหัวข้อเปลี่ยน → วางใหม่
  window.LOGIN_MASCOT = { clean, mount, get cfg() { return cfg; } };
})();
