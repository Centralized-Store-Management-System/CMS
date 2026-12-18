/* owner-session.js — ทางเข้า–ออกของ Owner จุดเดียว (18 ธ.ค. 2569 · เจ้าของร้าน)
 * แทน owner-home.js (หน้าเลือกบน index) + owner-moved.js (owner.html "ย้ายไปลิงก์ใหม่") ที่ต่อเติมกันจนเพี้ยน
 * โหลดทั้ง index.html (หลังร้าน) และ owner.html (แอป Owner / ระบบ IT) · ไม่แก้ app.js / owner.js (wrap ฟังก์ชันเดิม)
 *
 * ตารางเส้นทาง (ชุดทดสอบ tests/web/owner_session_test.py ตรวจทุกแถว):
 *   Owner เข้าระบบที่ลิงก์หลัก (ครั้งแรกในแท็บ)  → เมนู 2 ปุ่ม (owner.html#menu · หน้าเดียวกับแอป Owner · ใช้ session เดิม)
 *   เมนู › จัดการร้าน                           → index.html?from=owner (ไม่ใส่รหัสซ้ำ)
 *   เมนู › ระบบ IT                              → ระบบ IT (ไม่ใส่รหัสซ้ำ)
 *   ปุ่ม "เมนูหลัก" ในเมนูซ้ายทั้ง 2 ระบบ           → เมนู 2 ปุ่ม (ยังอยู่ในระบบ)
 *   Owner Sign out (จัดการร้าน หรือ ระบบ IT)     → เมนู 2 ปุ่ม + ล้างข้อมูลในแท็บ
 *   Owner ไม่ได้ใช้งาน 30 นาที (เบราว์เซอร์)      → เตือน 60 วิ → ออกจากระบบ → เมนู 2 ปุ่ม
 *   เปิด owner.html บนเครื่องที่ Owner ไม่เคยเข้า  → "ย้ายไปลิงก์ใหม่" → ลิงก์หลักใน 5 วิ (เดิม)
 *   พนักงาน / Controller Sign out              → หน้า Sign in เดิม (ล้าง ?from=owner + ชื่อแท็บกลับเป็นชื่อกลาง)
 * สิทธิ์จริงตัดสินที่เซิร์ฟเวอร์เหมือนเดิม — ไฟล์นี้เป็นแค่การพาไปหน้า */
(function () {
  'use strict';
  const IS_OWNER_APP = /\/owner\.html$/.test(location.pathname);
  const TEST = !!window.__OS_TEST, AUTO = !navigator.webdriver || TEST;   // ชุดทดสอบเดิมไม่ให้ redirect / จับเวลา
  const K = { seen: 'amz.ownerSeen', chosen: 'amz.ownerHome', from: 'amz.fromOwner' };
  const NAME = 'Store Operations & Workforce';
  const IDLE_MS = TEST && window.__OS_IDLE_MS ? window.__OS_IDLE_MS : 30 * 60 * 1000, WARN_MS = TEST && window.__OS_WARN_MS ? window.__OS_WARN_MS : 60 * 1000;
  const ss = { get: k => { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) { /* */ } }, del: k => { try { sessionStorage.removeItem(k); } catch (e) { /* */ } } };
  const ls = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* */ } } };
  const standalone = () => { try { return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } catch (e) { return false; } };

  /** ล้างของค้างในแท็บหลังออกจากระบบ (ทุกบทบาท) — ข้อมูลที่โหลดไว้ · ธงทางเข้า · สิทธิ์ Finance เดิม · ?from=owner */
  function wipe() {
    ['amz.boot', 'amz.fin.access', K.chosen, K.from].forEach(ss.del);
    try { const u = new URL(location.href); if (u.searchParams.has('from')) { u.searchParams.delete('from'); history.replaceState(null, '', u.pathname + u.search + u.hash); } } catch (e) { /* */ }
  }
  const isOwnerMe = () => typeof S !== 'undefined' && S.me && S.me.role === 'owner';

  // ================= หลังร้าน (index.html) =================
  if (!IS_OWNER_APP) {
    // Owner เข้าระบบครั้งแรกในแท็บ → เมนู 2 ปุ่ม (หน้าเดียวกับแอป Owner · ธีมเดียวกัน)
    const check = () => {
      if (!isOwnerMe()) return;
      ls.set(K.seen, '1');
      if (ss.get(K.chosen) === '1' || /[?&]from=owner/.test(location.search)) return ss.set(K.chosen, '1');
      if (!AUTO) return;
      ss.set(K.chosen, '1');
      location.replace('owner.html#menu');
    };
    if (typeof renderNav === 'function') { const rn = renderNav; renderNav = function () { const r = rn.apply(this, arguments); try { check(); } catch (e) { /* */ } return r; }; }
    if (typeof logout === 'function') {
      const lo = logout;
      logout = function () {
        const owner = isOwnerMe();
        const r = lo.apply(this, arguments);
        wipe();
        try { document.title = NAME; } catch (e) { /* */ }
        if (owner && AUTO) location.replace('owner.html');   // Owner ออก → เมนู 2 ปุ่ม (ทุกเครื่อง · ไม่ใช่หน้า Sign in)
        return r;
      };
    }
    // ปุ่ม "เมนูหลัก" ในเมนูซ้าย (Owner) — สลับระบบโดยไม่ออกจากระบบ
    const putSwitch = () => {
      if (!isOwnerMe()) return;
      const ub = document.getElementById('userbox');
      if (!ub || document.querySelector('.side [data-os-menu]')) return;
      ub.insertAdjacentHTML('beforebegin', `<a class="ob-card ob-side os-menu" href="owner.html#menu" data-os-menu><span class="ob-ic">${typeof icon === 'function' ? icon('dash') : ''}</span><span class="ob-tx"><b>↔ เมนูหลัก</b><small>จัดการร้าน · ระบบ IT</small></span><span class="ob-go" aria-hidden="true">›</span></a>`);
    };
    const go = () => { putSwitch(); new MutationObserver(putSwitch).observe(document.getElementById('root') || document.body, { childList: true, subtree: true }); };
    document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', go) : go();
  }

  // ================= แอป Owner / ระบบ IT (owner.html) =================
  if (IS_OWNER_APP) {
    let wantMenu = location.hash === '#menu';
    // owner.html#menu (มาจากลิงก์หลัก / ปุ่มเมนูหลัก) → หน้าแรก 2 ปุ่ม ทั้งที่ยังอยู่ในระบบ
    if (typeof ocGo === 'function') {
      const g0 = ocGo;
      ocGo = function (view) {
        if (view === 'menu') { wantMenu = false; ss.set(K.chosen, '1'); ls.set(K.seen, '1'); return ocLanding(); }
        return g0.apply(this, arguments);
      };
    }
    // ปุ่มออกจากระบบของระบบ IT: ล้างของค้างก่อนตัวเดิมทำงาน (ตัวเดิมพาไปหน้าแรก 2 ปุ่มอยู่แล้ว)
    document.addEventListener('click', e => { if (e.target.closest('#oc-out, #oc-out2')) wipe(); }, true);
    // ปุ่ม "เมนูหลัก" ในเมนูซ้ายของระบบ IT
    const putSwitch = () => {
      const who = document.querySelector('.oc-side .who, .oc .who');
      if (!who || document.querySelector('[data-os-menu]')) return;
      who.insertAdjacentHTML('beforebegin', '<a href="#menu" class="os-menu-it" data-os-menu style="display:flex;gap:8px;align-items:center;margin:8px 12px;padding:8px 10px;border:1px solid rgba(127,127,127,.35);border-radius:10px;color:inherit;text-decoration:none">↔ <b style="font-weight:600">เมนูหลัก</b></a>');
    };
    document.addEventListener('click', e => { const a = e.target.closest('[data-os-menu]'); if (!a || !IS_OWNER_APP) return; e.preventDefault(); if (typeof ocLanding === 'function') ocLanding(); });

    // เครื่องที่ Owner ไม่เคยเข้า: ลิงก์ owner.html เดิมยังปิด → "ย้ายไปลิงก์ใหม่" (ย้ายมาจาก owner-moved.js)
    const OWNER_LINK_OPEN = false;
    let timer = 0;
    const moved = () => {
      if (OWNER_LINK_OPEN || !AUTO || ls.get(K.seen) === '1') return;
      const land = document.querySelector('#root .oc-land');
      if (!land || land.dataset.moved) return;
      land.dataset.moved = '1';
      const inner = land.querySelector('.oc-land-in') || land;
      inner.innerHTML = `<div class="oc-land-head"><div><b>ย้ายไปลิงก์ใหม่แล้ว</b><small>${NAME.replace('&', '&amp;')}</small></div></div>
        <p style="line-height:1.7;color:#1d2b24;background:#fff;border-radius:12px;padding:12px 14px">ลิงก์นี้ปิดใช้งานชั่วคราว — ทุกตำแหน่งเข้าระบบที่ลิงก์หลักลิงก์เดียว แล้วระบบพาไปหน้าของตำแหน่งเอง<br>
        <small style="color:#5b6b63">Owner เข้าระบบแล้วเลือก "จัดการร้าน" หรือ "ระบบ IT" ได้ที่ลิงก์ใหม่</small></p>
        <a class="btn primary" href="index.html" style="display:block;text-align:center;margin-top:14px">ไปลิงก์ใหม่</a>
        <p class="muted" style="margin-top:10px;font-size:12px;text-align:center">กำลังพาไปใน <span id="om-n">5</span> วินาที…</p>`;
      let n = 5; clearInterval(timer);
      timer = setInterval(() => { n--; const s = document.getElementById('om-n'); if (s) s.textContent = n; if (n <= 0) { clearInterval(timer); location.replace('index.html'); } }, 1000);
    };
    // เปิดมาด้วย #menu: ocBoot อาจเรียก ocGo('menu') ก่อนไฟล์นี้โหลด (ผล "me" กลับเร็ว) → เห็นหน้าระบบ IT แล้วค่อยสลับเป็นเมนู
    const menuFix = () => { if (!wantMenu || typeof OC === 'undefined' || !OC.me || !document.querySelector('#root .oc')) return; wantMenu = false; ss.set(K.chosen, '1'); ls.set(K.seen, '1'); ocLanding(); };
    const go = () => { putSwitch(); moved(); menuFix(); new MutationObserver(() => { putSwitch(); moved(); menuFix(); }).observe(document.body, { childList: true, subtree: true }); };
    document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', go) : go();
  }

  // ================= ไม่ได้ใช้งานนาน → ออกให้ (Owner · เบราว์เซอร์ · ไม่ใช่แอปที่ติดตั้ง ซึ่งมีรหัส 6 หลักอยู่แล้ว) =================
  const loggedOwner = () => IS_OWNER_APP ? (typeof OC !== 'undefined' && OC.me && OC.me.role === 'owner') : isOwnerMe();
  let last = Date.now(), warnEl = null, warnTimer = 0;
  const bump = () => { last = Date.now(); };
  ['pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll'].forEach(ev => addEventListener(ev, bump, { passive: true, capture: true }));
  let mm = 0; addEventListener('mousemove', () => { const n = Date.now(); if (n - mm > 5000) { mm = n; bump(); } }, { passive: true });
  function doLogout() {
    closeWarn();
    if (IS_OWNER_APP) {
      const b = document.getElementById('oc-out') || document.getElementById('oc-out2');
      if (b) return b.click();
      try { if (typeof API !== 'undefined' && S.token) API.call('logout', { t: S.token }).catch(() => {}); } catch (e) { /* */ }
      try { SS.set('amz.tok', ''); SS.set(OC.tok, ''); } catch (e) { /* */ }
      try { S.token = ''; OC.me = null; } catch (e) { /* */ }
      wipe();
      if (typeof ocLanding === 'function') ocLanding('ออกจากระบบอัตโนมัติ (ไม่ได้ใช้งานนาน)');
      return;
    }
    if (typeof logout === 'function') logout();
  }
  function closeWarn() { clearInterval(warnTimer); if (warnEl) { warnEl.remove(); warnEl = null; } }
  function showWarn() {
    if (warnEl) return;
    const end = Date.now() + WARN_MS;
    warnEl = document.createElement('div');
    warnEl.id = 'os-idle';
    warnEl.setAttribute('role', 'alertdialog');
    warnEl.style.cssText = 'position:fixed;inset:0;z-index:10050;background:rgba(0,0,0,.45);display:grid;place-items:center;padding:16px';
    warnEl.innerHTML = `<div style="background:#fff;color:#10392A;border-radius:16px;padding:20px;max-width:340px;width:100%;box-shadow:0 16px 40px rgba(0,0,0,.25);font-family:inherit">
      <b style="font-size:17px">ยังใช้งานอยู่ไหม</b>
      <p style="margin:8px 0 16px;line-height:1.6;color:#4a5a52">ไม่มีการใช้งานนาน ระบบจะออกจากระบบให้ใน <b id="os-n" style="color:#a15c00"></b> เพื่อความปลอดภัยของข้อมูล</p>
      <div style="display:flex;gap:8px;justify-content:flex-end"><button type="button" class="btn" data-os="out">ออกเลย</button><button type="button" class="btn primary" data-os="stay">ใช้งานต่อ</button></div></div>`;
    warnEl.addEventListener('click', e => { const b = e.target.closest('[data-os]'); if (!b) return; if (b.dataset.os === 'stay') { bump(); closeWarn(); } else doLogout(); });
    document.body.appendChild(warnEl);
    const tick = () => { const s = Math.max(0, Math.ceil((end - Date.now()) / 1000)); const n = document.getElementById('os-n'); if (n) n.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); if (s <= 0) doLogout(); };
    tick(); warnTimer = setInterval(tick, 1000);
  }
  if (AUTO && !standalone()) {
    setInterval(() => {
      if (!loggedOwner()) { closeWarn(); bump(); return; }
      if (!warnEl && Date.now() - last >= IDLE_MS - WARN_MS) showWarn();
    }, TEST ? 200 : 15000);
  }

  window.OWNER_SESSION = { wipe, IDLE_MS, WARN_MS };
})();
