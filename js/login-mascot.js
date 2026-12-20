/* login-mascot.js — ตัวการ์ตูนยืนบนช่อง Username มุมขวาของการ์ดหน้าเข้าสู่ระบบ (19 ธ.ค. 2569 · เจ้าของร้าน)
 * วางตำแหน่ง: เท้าแตะขอบบนของช่อง Username ชิดขวา · ความสูงคำนวณจากที่ว่างจริง (ไม่ทับชื่อระบบ / หัวข้อ / ช่องกรอก)
 *   ข้อความใต้ "Sign in" เว้นที่ขวาให้ (ตัดบรรทัดเองบนจอแคบ) · จอแคบจนวางไม่พอ = ไม่แสดง
 * ท่าทาง: ปกติ (idle) · แตะตัว / กรอก Username เสร็จ / กด Sign in = ดีใจ (cheer) 2 วิ · เข้าไม่ผ่าน = ส่ายตัว
 *   ผู้ใช้ตั้ง "ลดการเคลื่อนไหว" ในเครื่อง = ภาพนิ่ง ไม่ขยับ
 * 20 ธ.ค. 2569 (เจ้าของร้าน): คลัง Mascot — แบบติดระบบ + Owner อัปโหลดเองได้ 20 แบบ (GIF/WebP/PNG เคลื่อนไหวได้)
 *   แบบเดียว / สุ่มทุกครั้งที่เปิดหน้า / วันละแบบ (เหมือน Theme หน้าเข้าสู่ระบบ) · รายการสุ่มเลือกได้
 *   ภาพที่อัปโหลดเก็บขอบเขตตัวการ์ตูน (crop) ไว้ในค่า → ตัดขอบใสออกเวลาแสดง · ไม่มีท่าดีใจ = เด้งตัวแทน · ลดการเคลื่อนไหว = เฟรมแรกนิ่ง (canvas)
 * ตั้งค่า: Owner App › Theme › Mascot (theme-api key login_mascot) · จำค่าในเครื่อง amz.login.mascot.v1 (เปิดหน้าไม่กระพริบ)
 * ไม่แตะ id ช่อง / การเข้าระบบ · ไม่แสดงบนหน้าตั้ง PIN ครั้งแรก (section[data-shr]) */
(function () {
  'use strict';
  const CSS = 'css/login-mascot.css?v=1.1.0';
  const BUILT = { id: 'builtin', name: 'ติดระบบ', still: 'assets/mascot/still.webp',
    idle: { url: 'assets/mascot/idle.webp', crop: { x: 0, y: 0, w: 1, h: 1, r: 234 / 240 } },
    cheer: { url: 'assets/mascot/cheer.webp', crop: { x: 0, y: 0, w: 1, h: 1, r: 234 / 240 } } };
  const CACHE = 'amz.login.mascot.v1';
  const API = () => (typeof AMZ_API === 'string' && AMZ_API) ? AMZ_API.replace(/\/[^/]*$/, '/theme-api?key=login_mascot') : '';
  const SIZE = { s: 0.85, m: 1, l: 1.15 };
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  // ภาพต้องมาจากที่เก็บของระบบเท่านั้น (เซิร์ฟเวอร์ตรวจแล้ว · ตรวจซ้ำกันค่าในเครื่องถูกแก้)
  const okUrl = u => typeof u === 'string' && /^https:\/\/ytxbnqosenolojifeikf\.supabase\.co\/storage\/v1\/object\/public\/theme-assets\/mascot\/[\w.-]+$/.test(u);
  const okPose = p => !!(p && okUrl(p.url) && p.crop && p.crop.w > 0 && p.crop.h > 0 && p.crop.r > 0);
  const clean = c => {
    c = c && typeof c === 'object' ? c : {};
    const items = (Array.isArray(c.items) ? c.items : []).filter(i => i && i.id && okPose(i.idle))
      .map(i => ({ id: String(i.id), name: String(i.name || ''), idle: i.idle, cheer: okPose(i.cheer) ? i.cheer : null }));
    const ids = ['builtin', ...items.map(i => i.id)];
    return { on: c.on !== false, size: SIZE[c.size] ? c.size : 'm', react: c.react !== false,
      mode: ['random', 'daily'].includes(c.mode) ? c.mode : 'fixed', pick: ids.includes(c.pick) ? c.pick : 'builtin',
      pool: (Array.isArray(c.pool) ? c.pool : []).filter(x => ids.includes(x)), items };
  };
  let cfg = clean((() => { try { return JSON.parse(localStorage.getItem(CACHE) || 'null'); } catch (e) { return null; } })());
  let fetched = false, cheerT = 0, chosen = null;
  const byId = id => id === 'builtin' ? BUILT : cfg.items.find(i => i.id === id);
  /** แบบที่แสดง: แบบเดียว = pick · สุ่ม = สุ่มครั้งเดียวต่อการเปิดหน้า · วันละแบบ = ตามวันที่ (ทุกเครื่องเห็นแบบเดียวกันในวันนั้น) */
  function choose(now) {
    if (cfg.mode === 'fixed') return byId(cfg.pick) || BUILT;
    const pool = (cfg.pool.length ? cfg.pool : ['builtin', ...cfg.items.map(i => i.id)]).map(byId).filter(Boolean);
    if (!pool.length) return BUILT;
    if (cfg.mode === 'daily') { const d = now || new Date(); return pool[Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5) % pool.length]; }
    if (!chosen || !pool.includes(chosen)) chosen = pool[Math.floor(Math.random() * pool.length)];
    return chosen;
  }
  function loadCss() {
    if (document.querySelector('link[data-lm]')) return;
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = CSS; l.dataset.lm = '1'; document.head.appendChild(l);
  }
  /** ตำแหน่งภาพในกล่อง W×H: ตัดขอบใสตาม crop · ขยายพอดี (ไม่ยืด) · ชิดล่างกลาง (เท้าแตะช่อง) */
  function fit(pose, W, H) {
    const c = pose.crop, rr = c.r;
    let cw = W, ch = W / rr; if (ch > H) { ch = H; cw = H * rr; }
    const iw = cw / c.w, ih = ch / c.h;
    return { w: iw, h: ih, x: (W - cw) / 2 - c.x * iw, y: H - ch - c.y * ih };
  }
  function draw(el) {
    const m = el._m, pose = el._pose === 'cheer' && m.cheer ? m.cheer : m.idle, W = el._w, H = el._h;
    const clip = el.querySelector('.lm-clip'), img = clip.querySelector('img'), cv = clip.querySelector('canvas');
    if (still() && m !== BUILT) {   // ลดการเคลื่อนไหว: เฟรมแรกของภาพที่อัปโหลด วาดลง canvas (ไม่ขยับ)
      img.hidden = true; cv.hidden = false; cv.width = Math.round(W * 2); cv.height = Math.round(H * 2); cv.style.width = W + 'px'; cv.style.height = H + 'px';
      const src = new Image();
      src.onload = () => { const f = fit(m.idle, W * 2, H * 2), g = cv.getContext('2d'); g.clearRect(0, 0, cv.width, cv.height); g.drawImage(src, f.x, f.y, f.w, f.h); };
      src.src = m.idle.url;
      return;
    }
    cv.hidden = true; img.hidden = false;
    const url = still() ? BUILT.still : pose.url;
    if (img.getAttribute('src') !== url) img.src = url;
    const f = fit(pose, W, H);
    Object.assign(img.style, { width: f.w + 'px', height: f.h + 'px', left: f.x + 'px', top: f.y + 'px' });
  }
  // ขนาดพื้นฐานตามจอ แล้วคูณขนาดที่ Owner เลือก · ไม่เกินที่ว่างจริงระหว่างชื่อระบบกับช่อง Username
  function place(card, el) {
    const inp = card.querySelector('#lg-code'); if (!inp) return;
    const cr = card.getBoundingClientRect(), ir = inp.getBoundingClientRect();
    const brand = card.querySelector('.brand b') || card.querySelector('.brand');
    const roof = brand ? brand.getBoundingClientRect().bottom - cr.top + 8 : 0;
    const floor = ir.top - cr.top + 5;                       // เท้าเหยียบขอบบนช่อง 5px
    const base = cr.width >= 400 ? 112 : cr.width >= 330 ? 100 : 86;
    const r = Math.min(1.6, Math.max(0.6, el._m.idle.crop.r));   // ตัวการ์ตูนกว้างมาก/ผอมมาก ไม่ให้กินที่ข้อความเกิน
    const h = Math.round(Math.min(base * SIZE[cfg.size] * (r > 1.15 ? 1.15 / r : 1), floor - roof));
    if (h < 64) { el.hidden = true; card.style.removeProperty('--lm-w'); return; }
    const w = Math.round(h * r);
    el.hidden = false; el._w = w; el._h = h;
    el.style.height = h + 'px'; el.style.width = w + 'px';
    el.style.top = (floor - h) + 'px';
    el.style.right = Math.max(8, cr.right - ir.right + 2) + 'px';
    card.style.setProperty('--lm-w', w + 'px');
    draw(el);
  }
  function play(el, pose) {
    if (still() || !cfg.react) return;
    clearTimeout(cheerT);
    if (pose === 'shake') { el.classList.remove('lm-shake'); void el.offsetWidth; el.classList.add('lm-shake'); return; }
    el._pose = 'cheer'; el.classList.remove('lm-cheer'); void el.offsetWidth; el.classList.add('lm-cheer'); draw(el);
    cheerT = setTimeout(() => { el._pose = 'idle'; el.classList.remove('lm-cheer'); draw(el); }, 2000);
  }
  function unmount() {
    const o = document.querySelector('.lm'); if (!o) return;
    const c = o.closest('.login-card'); if (c) { c.classList.remove('lm-on'); c.style.removeProperty('--lm-w'); }
    o.remove();
  }
  function mount() {
    const card = document.querySelector('#root section.login.lh:not([data-shr]) .login-card');
    const old = document.querySelector('.lm');
    if (!card || !cfg.on || !card.querySelector('#lg-code')) { if (old) unmount(); return; }
    if (old && card.contains(old)) { place(card, old); return; }
    loadCss();
    const m = choose();
    const el = document.createElement('div'); el.className = 'lm'; el.setAttribute('aria-hidden', 'true'); el.dataset.m = m.id;
    el.innerHTML = '<div class="lm-clip"><img alt="" draggable="false" decoding="async"><canvas hidden></canvas></div>';
    el._m = m; el._pose = 'idle';
    card.classList.add('lm-on'); card.appendChild(el);
    place(card, el);
    if (!still() && m.cheer) { const pre = new Image(); pre.src = m.cheer.url; }   // โหลดท่าดีใจไว้ก่อน สลับแล้วไม่วูบ
    el.querySelector('.lm-clip').addEventListener('click', () => play(el, 'cheer'));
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
      if (JSON.stringify(n) !== JSON.stringify(cfg)) { cfg = n; chosen = null; unmount(); mount(); }
    } catch (e) { /* ใช้ค่าในเครื่อง */ }
  }
  new MutationObserver(mount).observe(document.documentElement, { childList: true, subtree: true });
  addEventListener('resize', () => { const el = document.querySelector('.lm'); if (el) place(el.closest('.login-card'), el); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(mount);   // ตัวหนังสือโหลดเสร็จ ความสูงหัวข้อเปลี่ยน → วางใหม่
  window.LOGIN_MASCOT = { clean, mount, choose, fit, BUILT, get cfg() { return cfg; } };
})();
