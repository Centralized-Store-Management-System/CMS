/* owner-session.js — ทางเข้า–ออกของ Owner จุดเดียว (18 ธ.ค. 2569 · เจ้าของร้าน)
 * แทน owner-home.js (หน้าเลือกบน index) + owner-moved.js (owner.html "ย้ายไปลิงก์ใหม่") ที่ต่อเติมกันจนเพี้ยน
 * โหลดทั้ง index.html (หลังร้าน) และ owner.html (แอป Owner / ระบบ IT) · ไม่แก้ app.js / owner.js (wrap ฟังก์ชันเดิม)
 *
 * ตารางเส้นทาง (ชุดทดสอบ tests/web/owner_session_test.py ตรวจทุกแถว):
 *   Owner เข้าระบบที่ลิงก์หลัก (ครั้งแรกในแท็บ)  → เมนู 2 ปุ่ม (owner.html#menu · หน้าเดียวกับแอป Owner · ใช้ session เดิม)
 *     ไปทันทีที่เซิร์ฟเวอร์ตอบว่าเป็น Owner (ปิดจอ ไม่แสดงหลังร้านก่อน · 18 ธ.ค. 2569) · กลับมาจาก session ที่ค้าง = check() ตอนแสดงเมนู
 *     ถึง owner.html#menu แล้วหน้าระบบ IT ไม่แวบก่อนเมนู = owner-menu-early.js (โหลดก่อน owner.js · 23 ธ.ค. 2569)
 *   เมนู › จัดการร้าน                           → index.html?from=owner (ไม่ใส่รหัสซ้ำ)
 *   เมนู › ระบบ IT                              → ระบบ IT (ไม่ใส่รหัสซ้ำ)
 *   ปุ่ม "เมนูหลัก" ในเมนูซ้ายทั้ง 2 ระบบ           → เมนู 2 ปุ่ม (ยังอยู่ในระบบ)
 *   Owner Sign out (จัดการร้าน หรือ ระบบ IT)     → เมนู 2 ปุ่ม + ล้างข้อมูลในแท็บ
 *   Owner ไม่ได้ใช้งาน 30 นาที (เบราว์เซอร์)      → เตือน 60 วิ → ออกจากระบบ → เมนู 2 ปุ่ม
 *   เปิด owner.html บนเครื่องที่ Owner ไม่เคยเข้า  → "ย้ายไปลิงก์ใหม่" → ลิงก์หลักใน 5 วิ (เดิม)
 *   พนักงาน / Controller Sign out              → หน้า Sign in เดิม (ล้าง ?from=owner + ชื่อแท็บกลับเป็นชื่อกลาง)
 * ล็อกด้วยรหัส 6 หลักบน PC (18 ธ.ค. 2569 · เจ้าของร้าน · มือถือใช้ owner-pwa-lock.js เดิม ไม่เกี่ยวกัน):
 *   Owner เข้าเต็มขั้นบน PC ครั้งแรก           → ชวนตั้งรหัส 6 หลักของเครื่องนี้ (devReg app=owner · "ไว้ทีหลัง" ได้ = เครื่องใช้ร่วม)
 *   Owner Sign out (ยังไม่หมดเวลา)             → เมนู 2 ปุ่ม + หน้าใส่รหัส 6 หลัก → ถูก = เข้าระบบใหม่ (devUnlock) อยู่หน้าเมนู
 *   เปิด owner.html ภายใน 30 นาทีหลังใช้งานล่าสุด → ใส่รหัส 6 หลักอย่างเดียว (หน้า Sign in ลิงก์หลักไม่มีปุ่มของ Owner แล้ว · 18 ธ.ค. 2569)
 *   หมดเวลา (ไม่ได้ใช้ 30 นาที / ออกอัตโนมัติ)   → แบบเดิม ชื่อผู้ใช้ + PIN + Authenticator (เข้าแล้วใช้รหัสเดิมต่อได้)
 *   ลืมรหัส / ผิด 10 ครั้ง                     → ลบรหัสในเครื่อง → แบบเดิม (ผิด 5 ครั้งพัก 5 นาที)
 * สิทธิ์จริงตัดสินที่เซิร์ฟเวอร์เหมือนเดิม — ไฟล์นี้เป็นแค่การพาไปหน้า */
(function () {
  'use strict';
  const IS_OWNER_APP = /\/owner\.html$/.test(location.pathname);
  const TEST = !!window.__OS_TEST, AUTO = !navigator.webdriver || TEST;   // ชุดทดสอบเดิมไม่ให้ redirect / จับเวลา
  const K = { seen: 'amz.ownerSeen', chosen: 'amz.ownerHome', from: 'amz.fromOwner' };
  const NAME = 'Store Operations & Workforce';
  let GOING = false;   // กำลังพา Owner ไปเมนู 2 ปุ่ม (หลัง Sign in) — ไม่เปิดหน้าต่างอื่นซ้อน
  const IDLE_MS = TEST && window.__OS_IDLE_MS ? window.__OS_IDLE_MS : 30 * 60 * 1000, WARN_MS = TEST && window.__OS_WARN_MS ? window.__OS_WARN_MS : 60 * 1000;
  const ss = { get: k => { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) { /* */ } }, del: k => { try { sessionStorage.removeItem(k); } catch (e) { /* */ } } };
  const ls = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* */ } } };
  const standalone = () => { try { return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } catch (e) { return false; } };

  /** ล้างของค้างในแท็บหลังออกจากระบบ (ทุกบทบาท) — ข้อมูลที่โหลดไว้ · ธงทางเข้า · สิทธิ์ Finance เดิม · ?from=owner */
  function wipe() {
    ['amz.boot', 'amz.fin.access', K.chosen, K.from, 'amz.it.tok', 'amz.owner.unlocked'].forEach(ss.del);   // amz.it.tok = session เดียวกันฝั่งระบบ IT (ออกจากหลังร้านแล้วต้องไม่ค้าง)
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
    const toMenuNow = token => {
      GOING = true;
      try { SS.set('amz.tok', token); } catch (e) { /* */ }   // session เดียวกับที่ app.js เก็บ → owner.html ใช้ต่อ ไม่ใส่รหัสซ้ำ
      const lc = document.getElementById('lg-code');
      try { if (lc && lc.value.trim()) LS.set('amz.lastCode', lc.value.trim()); } catch (e) { /* */ }   // จำชื่อผู้ใช้เหมือน doLogin
      ls.set(K.seen, '1'); ss.set(K.chosen, '1');
      const el = document.createElement('div');
      el.id = 'os-go'; el.setAttribute('aria-busy', 'true');
      el.style.cssText = 'position:fixed;inset:0;z-index:10060;display:grid;place-items:center;background:linear-gradient(160deg,#17694A 0%,#0E4A35 48%,#093B2C 100%);color:#fff;font:500 15px var(--font,system-ui)';
      el.textContent = 'กำลังเปิดเมนูหลัก…';
      document.body.appendChild(el);
      location.replace('owner.html#menu');
    };
    // Owner กด Sign in → ไปเมนู 2 ปุ่มทันทีที่เซิร์ฟเวอร์ตอบว่าเป็น Owner (18 ธ.ค. 2569 · เจ้าของร้าน)
    // เดิมรอหลังร้านโหลด + แสดงก่อน แล้ว check() ค่อยพาไป = เห็นหลังร้านแวบ ~3 วิ · กติกาเดียวกับ check() · คนอื่น / มาจากเมนู = เหมือนเดิม
    // ห่อ API.call ชั้นนอกสุด (โหลดหลัง auth-web.js / it-rum.js): ได้ทั้ง login ที่ไม่มีขั้นที่ 2 และ auth2 (Authenticator / LINE / Passkey)
    if (typeof API !== 'undefined' && API && typeof API.call === 'function') {
      const call0 = API.call;
      API.call = async function (action) {
        const r = await call0.apply(this, arguments);
        try {
          if ((action === 'login' || action === 'auth2') && r && r.token && r.role === 'owner' && AUTO && !(typeof S !== 'undefined' && S.me)
            && ss.get(K.chosen) !== '1' && !/[?&]from=owner/.test(location.search)) {
            toMenuNow(r.token);
            return new Promise(() => { /* กำลังเปลี่ยนหน้า — ไม่ให้หลังร้านแสดงต่อ */ });
          }
        } catch (e) { /* พลาด = ทำงานแบบเดิม (check() พาไปหลังแสดง) */ }
        return r;
      };
    }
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

  // ================= ล็อกด้วยรหัส 6 หลักบน PC =================
  const PCK = { vault: 'amz.owner.pc.v1', fail: 'amz.owner.pc.fail', last: 'amz.owner.pc.last', strict: 'amz.owner.pc.strict', skip: 'amz.owner.pc.skip', asked: 'amz.owner.pc.asked', nopad: 'amz.owner.pc.nopad' };
  const ITER = 310000, COOL = 5 * 60e3, WIPE_N = 10;
  const LOCKER = () => typeof OWNER_PWA_LOCK !== 'undefined' ? OWNER_PWA_LOCK : null;
  const isPC = () => { const L = LOCKER(); return !!L && !L.mobile && !L.standalone() && !!(window.crypto && crypto.subtle) && typeof L.pad === 'function'; };
  const lsDel = k => { try { localStorage.removeItem(k); } catch (e) { /* */ } };
  const vault = () => { try { const v = JSON.parse(ls.get(PCK.vault) || 'null'); return v && v.v === 1 ? v : null; } catch (e) { return null; } };
  const fresh = () => Date.now() - Number(ls.get(PCK.last) || 0) < IDLE_MS;
  const strict = () => ls.get(PCK.strict) === '1';
  const touch = () => ls.set(PCK.last, String(Date.now()));
  const canPin = () => isPC() && !!vault() && !strict();
  // ใช้รหัสได้เฉพาะยังไม่หมดเวลา: ไม่ได้ใช้งานเกิน 30 นาที (นับต่อแม้ปิดเบราว์เซอร์) → ต้องเข้าเต็มขั้น
  const checkStale = () => { if (vault() && !strict() && !fresh()) ls.set(PCK.strict, '1'); };
  const b64 = a => btoa(String.fromCharCode(...new Uint8Array(a)));
  const un64 = x => Uint8Array.from(atob(x), c => c.charCodeAt(0));
  async function derive(pin, salt) {
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: ITER, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  async function seal(creds, pin, name) {   // เก็บเฉพาะกุญแจเครื่อง (id/secret จากเซิร์ฟเวอร์) เข้ารหัสด้วยรหัส 6 หลัก · ไม่เก็บรหัส/PIN ตัวจริง
    const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
    const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await derive(pin, salt), new TextEncoder().encode(JSON.stringify(creds)));
    ls.set(PCK.vault, JSON.stringify({ v: 1, salt: b64(salt), iv: b64(iv), data: b64(data), name: name || 'Owner', at: Date.now() }));
  }
  async function unseal(pin) { const v = vault(); const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un64(v.iv) }, await derive(pin, un64(v.salt)), un64(v.data)); return JSON.parse(new TextDecoder().decode(plain)); }
  const fails = () => { try { return JSON.parse(ls.get(PCK.fail) || 'null') || { n: 0, until: 0 }; } catch (e) { return { n: 0, until: 0 }; } };
  const setFails = f => { if (f && (f.n || f.until)) ls.set(PCK.fail, JSON.stringify(f)); else lsDel(PCK.fail); };
  const callRaw = (a, p) => API.call(a, p);
  function forget(msg) {
    const v = vault();
    lsDel(PCK.vault); lsDel(PCK.fail); lsDel(PCK.strict);
    if (msg && typeof toast === 'function') toast(msg);
    return v;
  }
  const devName = () => { const u = navigator.userAgent; return (/Windows/.test(u) ? 'Windows' : /Mac/.test(u) ? 'Mac' : /Linux/.test(u) ? 'Linux' : 'PC') + ' · Owner (เบราว์เซอร์)'; };
  /** หน้าใส่รหัสปลดล็อก (หน้าเมนู owner.html) */
  let padOpen = false;
  function showUnlock(msg) {
    if (padOpen || !canPin() || !AUTO) return;
    const L = LOCKER(); padOpen = true;
    const locked = f => 'ใส่รหัสผิดหลายครั้ง รออีก ' + Math.ceil((f.until - Date.now()) / 60e3) + ' นาที';
    const done = () => { padOpen = false; L.closePad(); };
    const ctl = L.pad({
      title: 'ปลดล็อก Owner Portal', sub: 'สวัสดี ' + ((vault() || {}).name || 'Owner') + ' · ใส่รหัส 6 หลักของเครื่องนี้', msg: msg || '',
      left: ['ลืมรหัส', () => { forget('ลบรหัสในเครื่องแล้ว เข้าด้วยชื่อผู้ใช้ + PIN แล้วตั้งรหัสใหม่'); done(); }],
      alt: ['เข้าด้วยชื่อผู้ใช้ + PIN', () => { ss.set(PCK.nopad, '1'); done(); }],
      onCode: async code => {
        const f = fails();
        if (f.until > Date.now()) return locked(f);
        let c;
        try { c = await unseal(code); } catch (e) {
          f.n = (f.n || 0) + 1;
          if (f.n >= WIPE_N) { setFails(null); forget('ใส่รหัสผิด ' + WIPE_N + ' ครั้ง ลบรหัสในเครื่องแล้ว เข้าด้วยชื่อผู้ใช้ + PIN'); done(); return true; }
          if (f.n % 5 === 0) { f.until = Date.now() + COOL; setFails(f); ctl.disable(true); setTimeout(() => { ctl.disable(false); ctl.say(''); }, COOL); return locked(f); }
          setFails(f); return 'รหัสไม่ถูกต้อง (เหลือ ' + (5 - f.n % 5) + ' ครั้งก่อนพัก 5 นาที)';
        }
        setFails(null);
        try {
          const r = await callRaw('devUnlock', { id: c.id, secret: c.secret, code });
          if (!r || r.role !== 'owner' || !r.token) throw new Error('บัญชีนี้ไม่ใช่ Owner');
          S.token = r.token; try { SS.set('amz.tok', r.token); SS.set(OC.tok, r.token); } catch (e) { /* */ }
          touch(); ss.del(PCK.nopad);
          try { OC.me = await API.call('me', { t: r.token }); } catch (e) { OC.me = r; }
          done(); ss.set(K.chosen, '1');
          if (typeof ocLanding === 'function') ocLanding();
          return true;
        } catch (e) {
          if (e && e.code === 'DEVICE') { forget(e.message); done(); return true; }
          return e && e.code ? e.message : 'เชื่อมต่อไม่ได้ ตรวจอินเทอร์เน็ตแล้วใส่รหัสอีกครั้ง';
        }
      }
    });
    const f = fails(); if (f.until > Date.now()) { ctl.say(locked(f)); ctl.disable(true); setTimeout(() => { ctl.disable(false); ctl.say(''); }, f.until - Date.now()); }
  }
  /** หลังเข้าเต็มขั้น: ชวนตั้งรหัส 6 หลักของเครื่องนี้ (ครั้งเดียวต่อแท็บ · "ไว้ทีหลัง" = ไม่ถามอีก 30 วัน) */
  let enrolling = false;
  async function maybeEnroll(token) {
    if (!AUTO || GOING || enrolling || !isPC() || vault() || !token || ss.get(PCK.asked) === '1') return;
    if (Date.now() - Number(ls.get(PCK.skip) || 0) < 30 * 864e5) return;
    if (document.getElementById('owner-lock') || document.querySelector('.scrim, #os-idle')) return;
    enrolling = true; ss.set(PCK.asked, '1');
    try { const ck = await callRaw('devReg', { t: token, check: 1, app: 'owner' }); if (!ck || !ck.allowed) { enrolling = false; return; } } catch (e) { enrolling = false; return; }
    const L = LOCKER(); let first = '';
    const ctl = L.pad({
      title: 'ตั้งรหัส 6 หลักสำหรับ PC เครื่องนี้', sub: 'ออกจากระบบแล้วกลับมาภายใน 30 นาที ใส่รหัสนี้แทนชื่อผู้ใช้ + Authenticator · เครื่องใช้ร่วมกด "ไว้ทีหลัง"',
      alt: ['ไว้ทีหลัง', () => { ls.set(PCK.skip, String(Date.now())); enrolling = false; L.closePad(); }],
      onCode: async code => {
        if (!first) { first = code; ctl.el.querySelector('.ol-t').textContent = 'ใส่รหัสอีกครั้ง'; return ''; }
        if (code !== first) { first = ''; ctl.el.querySelector('.ol-t').textContent = 'ตั้งรหัส 6 หลักสำหรับ PC เครื่องนี้'; return 'รหัสไม่ตรงกัน ตั้งใหม่'; }
        try {
          const r = await callRaw('devReg', { t: token, code, device: devName(), app: 'owner' });
          await seal({ id: r.id, secret: r.secret }, code, r.name);
          setFails(null); lsDel(PCK.strict); touch(); enrolling = false; L.closePad();
          if (typeof toast === 'function') toast('ตั้งรหัสแล้ว ออกจากระบบแล้วกลับมาภายใน 30 นาที ใส่รหัสนี้ได้เลย');
          return true;
        } catch (e) { first = ''; ctl.el.querySelector('.ol-t').textContent = 'ตั้งรหัส 6 หลักสำหรับ PC เครื่องนี้'; return e && e.message ? e.message : 'ตั้งรหัสไม่สำเร็จ'; }
      }
    });
  }
  // Owner เข้าระบบได้ (เต็มขั้นหรือรหัส 6 หลัก) → ยกเลิกสถานะ "หมดเวลา" + นับเวลาใช้งาน + ชวนตั้งรหัส
  const onOwnerIn = token => { if (!isPC()) return; lsDel(PCK.strict); touch(); setTimeout(() => maybeEnroll(token), 800); };
  let strictNext = false;   // ออกเพราะหมดเวลา → ครั้งต่อไปต้องเข้าเต็มขั้น
  const pcLogoutMark = () => { if (!isPC() || !vault()) return; if (strictNext) ls.set(PCK.strict, '1'); else touch(); strictNext = false; ss.del(PCK.nopad); };
  if (!IS_OWNER_APP) {
    if (typeof renderNav === 'function') { const rn2 = renderNav; renderNav = function () { const r = rn2.apply(this, arguments); try { if (isOwnerMe()) onOwnerIn(S.token); } catch (e) { /* */ } return r; }; }
    if (typeof logout === 'function') { const lo2 = logout; logout = function () {
      try { if (isOwnerMe()) { pcLogoutMark(); if (canPin() && AUTO) { const L = LOCKER(); const el = document.createElement('div'); el.id = 'owner-lock'; el.dataset.early = '1'; document.body.appendChild(el); if (L && L.freezeBehind) L.freezeBehind(el); } } } catch (e) { /* */ }   // ปิดจอระหว่างพาไปหน้าใส่รหัส (ไม่เห็นหน้า Sign in / เมนูแวบ)
      return lo2.apply(this, arguments); }; }
    // หน้า Sign in ลิงก์หลัก = ของทุกคน ไม่มีปุ่มเฉพาะ Owner (เจ้าของร้าน 18 ธ.ค. 2569 · เอาปุ่ม "ปลดล็อกด้วยรหัส 6 หลัก" ออก)
  } else {
    document.addEventListener('click', e => { if (e.target.closest('#oc-out, #oc-out2')) pcLogoutMark(); }, true);
    let wasIn = false;
    const pcWatch = () => {
      const me = typeof OC !== 'undefined' && OC.me;
      if (me && me.role === 'owner' && !wasIn) { wasIn = true; onOwnerIn(S.token); }
      if (!me) wasIn = false;
      if (me || ss.get(PCK.nopad) === '1') { dropEarly(); return; }
      if (!document.querySelector('#root .oc-land')) return;
      checkStale();
      if (canPin()) showUnlock(''); else dropEarly();
    };
    // กล่องปิดจอจาก owner-lock-early.js: ไม่ได้ใช้ (มี session / หมดเวลา) → เอาออก
    const dropEarly = () => { const e = document.querySelector('#owner-lock[data-early]'); if (e && !padOpen && !e.querySelector('.ol-pad')) e.remove(); };
    const go3 = () => { pcWatch(); new MutationObserver(pcWatch).observe(document.body, { childList: true, subtree: true }); setTimeout(dropEarly, 4000); };
    document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', go3) : go3();
  }

  // ================= ไม่ได้ใช้งานนาน → ออกให้ (Owner · เบราว์เซอร์ · ไม่ใช่แอปที่ติดตั้ง ซึ่งมีรหัส 6 หลักอยู่แล้ว) =================
  const loggedOwnerSafe = () => { try { return loggedOwner(); } catch (e) { return false; } };
  const loggedOwner = () => IS_OWNER_APP ? (typeof OC !== 'undefined' && OC.me && OC.me.role === 'owner') : isOwnerMe();
  let last = Date.now(), warnEl = null, warnTimer = 0;
  let lastTouch = 0;
  const bump = () => { last = Date.now(); if (last - lastTouch > 20000 && loggedOwnerSafe()) { lastTouch = last; try { touch(); } catch (e) { /* */ } } };
  ['pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll'].forEach(ev => addEventListener(ev, bump, { passive: true, capture: true }));
  let mm = 0; addEventListener('mousemove', () => { const n = Date.now(); if (n - mm > 5000) { mm = n; bump(); } }, { passive: true });
  function doLogout() {
    closeWarn();
    strictNext = true;   // หมดเวลา = ครั้งต่อไปเข้าเต็มขั้น (ไม่ใช้รหัส 6 หลัก)
    if (IS_OWNER_APP) {
      const b = document.getElementById('oc-out') || document.getElementById('oc-out2');
      if (b) return b.click();
      try { pcLogoutMark(); } catch (e) { /* */ }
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
