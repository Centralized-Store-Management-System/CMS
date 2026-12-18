/* แอป Owner (ติดตั้งบนมือถือ): ปลดล็อกด้วยรหัส 6 หลักแบบแอปธนาคาร — ใช้กลไกเดียวกับแอปพนักงาน (ผูกเครื่องที่เซิร์ฟเวอร์ 60_OwnerAppLock.gs)
 * - ครั้งแรก: เข้าด้วย owner + PIN + Authenticator (ตามเดิม) → ตั้งรหัส 6 หลัก → เซิร์ฟเวอร์ออกกุญแจเครื่อง (devReg app=owner)
 * - กุญแจเครื่องเก็บในเครื่องแบบเข้ารหัส AES-256-GCM (key จาก PBKDF2-SHA256 310,000 รอบ + salt/IV สุ่ม) · ไม่เก็บรหัส/PIN ตัวจริง
 * - ครั้งต่อไป: เปิดแอป → ใส่รหัส → ถอดกุญแจในเครื่อง → devUnlock (เซิร์ฟเวอร์ตรวจกุญแจ + รหัสอีกชั้น) → ได้ session ใหม่ ไม่ต้อง Authenticator
 * - ไม่หมดเวลา: session หมดอายุระหว่างใช้ → ขอใหม่เงียบๆ ด้วยรหัสที่ใส่ไว้ (ถ้าเปลี่ยนหน้าแล้วไม่มีในหน่วยความจำ → ถามรหัสอีกครั้ง)
 * - ออกจากแอปเกิน 1 นาทีแล้วกลับมา → ล็อก · ผิด 5 ครั้ง พัก 5 นาที · ผิดรวม 10 ครั้ง ลบกุญแจในเครื่อง (เข้าด้วยชื่อผู้ใช้ใหม่)
 * - เน็ตหลุด: แจ้งเตือน ไม่ลบกุญแจ · Owner ยกเลิกเครื่องได้ที่ ระบบ IT > วิธีเข้าระบบ
 * ทำงานเฉพาะแอปที่ติดตั้งบนมือถือ/แท็บเล็ต (PC ใช้ระบบเดิม แม้ติดตั้งเป็นแอป · ?app=1 ทดสอบบนคอม): owner.html และหน้า "จัดการร้าน" ที่เปิดจากแอป Owner · เว็บปกติ / Staff / Mgr / LINE ไม่เปลี่ยน */
'use strict';
const OWNER_PWA_LOCK = (() => {
  const KEY = 'amz.owner.pwa.v2', OLD = 'amz.owner.pwa.v1', FAIL = 'amz.owner.pwa.fail.v2', UNL = 'amz.owner.unlocked';
  const ITER = 310000, LOCK_AFTER = 60e3, COOL = 5 * 60e3, WIPE = 10;
  try { localStorage.removeItem(OLD); localStorage.removeItem('amz.owner.pwa.fail.v1'); } catch (_) { /* กุญแจรุ่นเก่า (เก็บ token) เลิกใช้ */ }
  try { if (/[?&]app=1/.test(location.search)) sessionStorage.setItem('amz.appmode', '1'); } catch (_) { /* */ }
  // เปิดจากไอคอนที่ติดตั้ง (start_url มี ?src=app) บนมือถือ = โหมดแอป แม้เบราว์เซอร์ไม่บอกว่าเป็น standalone (เช่น iPhone ที่เพิ่มไว้แบบไม่เปิดเป็นเว็บแอป)
  try { if (/[?&]src=app/.test(location.search) && (/iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1))) sessionStorage.setItem('amz.appmode', '1'); } catch (_) { /* */ }
  const onOwnerPage = /owner\.html$/.test(location.pathname);
  const fromOwner = () => { try { return sessionStorage.getItem('amz.fromOwner') === '1' || /[?&]from=owner/.test(location.search); } catch (_) { return false; } };
  // มือถือ/แท็บเล็ตเท่านั้น (iPadOS แจ้งตัวเป็น Mac แต่มีจอสัมผัส) · แอปที่ติดตั้งบน PC ใช้ระบบเดิม
  const mobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  const OPT = 'amz.owner.applock.on';   // เจ้าของเปิด "เข้าใช้งานด้วยรหัส 6 หลัก" เองที่ ระบบ IT › วิธีเข้าระบบ (ใช้ได้แม้มือถือเปิดแบบเบราว์เซอร์)
  const standalone = () => { try { if (sessionStorage.getItem('amz.appmode') === '1') return true; if (mobile && localStorage.getItem(OPT) === '1') return true; } catch (_) { /* */ }
    return mobile && ((typeof PWA !== 'undefined' && !!PWA.standalone) || (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true); };
  const b64 = a => btoa(String.fromCharCode(...new Uint8Array(a)));
  const un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const enc = new TextEncoder(), dec = new TextDecoder();
  const read = () => { try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); return v && v.v === 2 ? v : null; } catch (_) { return null; } };
  const hasVault = () => !!read();
  try { if (!mobile && sessionStorage.getItem('amz.appmode') !== '1' && localStorage.getItem(KEY)) { localStorage.removeItem(KEY); localStorage.removeItem(FAIL); } } catch (_) { /* PC: ล้างรหัสที่เคยตั้งไว้ กลับไปใช้ระบบเดิม */ }
  const cryptoOk = () => !!(window.crypto && crypto.subtle);
  // จำกัดกลไก Owner Lock เฉพาะ owner.html และ Back Office ที่เปิดผ่านทาง Owner เท่านั้น
  // ป้องกันไม่ให้ PWA ของพนักงาน/Manager บนเครื่องเดียวกันถูกบังคับใช้ PIN ของ Owner
  const ownerContext = () => onOwnerPage || fromOwner();
  const active = () => ownerContext() && standalone() && cryptoOk() && hasVault();
  const fails = () => { try { return JSON.parse(localStorage.getItem(FAIL) || 'null') || { n: 0, until: 0 }; } catch (_) { return { n: 0, until: 0 }; } };
  const setFails = f => { try { f && (f.n || f.until) ? localStorage.setItem(FAIL, JSON.stringify(f)) : localStorage.removeItem(FAIL); } catch (_) { /* */ } };
  const devName = () => { const u = navigator.userAgent; return (/iPhone/.test(u) ? 'iPhone' : /iPad/.test(u) ? 'iPad' : /Android/.test(u) ? 'Android' : /Windows/.test(u) ? 'Windows' : /Mac/.test(u) ? 'Mac' : 'อุปกรณ์') + ' · แอป Owner'; };
  const h = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  let mem = null, hiddenAt = 0, renewing = null, busyUnlock = false, booting = false, loginChosen = false;
  const call0 = API.call.bind(API);   // เรียกตรง (ไม่ผ่านตัวต่ออายุด้านล่าง)

  /* ---------- เข้ารหัสกุญแจเครื่อง ---------- */
  async function derive(pin, salt) {
    const base = await crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: ITER, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  async function seal(creds, pin, name) {
    const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
    const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await derive(pin, salt), enc.encode(JSON.stringify(creds)));
    localStorage.setItem(KEY, JSON.stringify({ v: 2, kdf: 'PBKDF2-SHA256-' + ITER, salt: b64(salt), iv: b64(iv), data: b64(data), name: name || 'Owner', at: Date.now() }));
  }
  async function unseal(pin) {   // รหัสผิด → AES-GCM ถอดไม่ได้ (throw)
    const t0 = performance.now(); let ok = false;
    try {
      const v = read(); if (!v) throw new Error('ไม่พบกุญแจในเครื่อง');
      const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un64(v.iv) }, await derive(pin, un64(v.salt)), un64(v.data));
      const c = JSON.parse(dec.decode(plain)); c.pin = pin; ok = true; return c;
    } finally { window.dispatchEvent(new CustomEvent('amz:auth-performance', { detail: { stage: 'owner_pin_verify', ms: performance.now() - t0, ok } })); }
  }
  function setTok(t) {
    S.token = t;
    SS.set('amz.it.tok', t); SS.set('amz.tok', t);   // หน้า Owner และหน้าจัดการร้าน ใช้ session เดียวกัน
    SS.set(UNL, t ? '1' : '');
  }
  function wipe(msg) {   // ลบกุญแจในเครื่อง (+ ยกเลิกที่เซิร์ฟเวอร์ถ้ารู้กุญแจ)
    if (mem) call0('devForget', { id: mem.id, secret: mem.secret }).catch(() => {});
    mem = null;
    try { localStorage.removeItem(KEY); localStorage.removeItem(FAIL); localStorage.removeItem(OPT); } catch (_) { /* */ }
    SS.set(UNL, '');
    if (msg && typeof toast === 'function') toast(msg);
  }

  /* ---------- หน้าจอรหัส (เต็มจอ) ---------- */
  const st = document.createElement('style');
  st.textContent = [
    '#owner-lock{position:fixed;inset:0;z-index:10000;isolation:isolate;overflow:hidden;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:clamp(10px,1.8vh,18px);padding:24px 16px calc(24px + env(safe-area-inset-bottom));background:radial-gradient(ellipse at 82% 68%,rgba(77,174,112,.32),transparent 34%),linear-gradient(160deg,#17694A 0%,#0E4A35 48%,#093B2C 100%);color:#fff;font-family:var(--font,system-ui);-webkit-user-select:none;user-select:none}#owner-lock:before{content:"";position:absolute;z-index:-1;left:-8%;right:-8%;bottom:-3%;height:34%;opacity:.62;pointer-events:none;background:radial-gradient(ellipse at 12% 100%,rgba(116,190,88,.7) 0 8%,transparent 34%),radial-gradient(ellipse at 88% 88%,rgba(130,194,83,.65) 0 9%,transparent 33%),radial-gradient(ellipse at 58% 100%,rgba(25,113,72,.9) 0 12%,transparent 42%);filter:blur(2px);mask-image:linear-gradient(to top,#000 8%,transparent 100%)}#owner-lock:after{display:none}#owner-lock>*{position:relative;z-index:1}',
    '#owner-lock .ol-mark{width:56px;height:56px;border-radius:16px;background:#C29A3E;color:#10392A;display:grid;place-items:center;font:600 20px var(--display,system-ui)}',
    '#owner-lock .ol-t{font-size:20px;font-weight:600;text-align:center}#owner-lock .ol-s{font-size:14px;opacity:.85;margin-top:-8px;text-align:center;max-width:320px}',
    '#owner-lock .ol-dots{display:flex;gap:16px;margin:6px 0;min-height:18px;align-items:center}#owner-lock .ol-dots i{width:14px;height:14px;border-radius:50%;border:2px solid rgba(255,255,255,.85)}#owner-lock .ol-dots i.on{background:#fff}',
    '#owner-lock .ol-msg{min-height:20px;font-size:14px;color:#FFE1A8;text-align:center;max-width:320px}',
    '#owner-lock .ol-pad{display:grid;grid-template-columns:repeat(3,minmax(68px,72px));justify-content:center;gap:clamp(10px,1.8vh,16px) clamp(14px,4vw,24px);width:min(100%,290px)}',
    '#owner-lock .ol-pad button{width:100%;height:clamp(60px,8vh,72px);min-height:60px;border-radius:50%;border:1px solid rgba(225,255,236,.2);background:rgba(255,255,255,.17);box-shadow:inset 0 1px 0 rgba(255,255,255,.24),0 7px 18px rgba(0,30,18,.12);color:#fff;font-size:clamp(27px,4vh,34px);font-family:inherit;font-weight:500;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation;display:grid;place-items:center}',
    '#owner-lock .ol-pad button:active{background:rgba(255,255,255,.34);transform:scale(.96)}#owner-lock .ol-pad button.ol-x{width:100%;height:clamp(60px,8.2vh,76px);min-height:60px;border-radius:0;background:transparent;border:0;box-shadow:none;font-size:clamp(20px,3vh,26px);font-weight:600}#owner-lock .ol-pad button[data-ol="L"]{font-size:clamp(12px,1.8vh,14px);border:0;background:transparent;box-shadow:none}#owner-lock .ol-pad button:disabled{opacity:.35}',
    '#owner-lock .ol-alt{background:transparent;border:1px solid rgba(255,255,255,.4);color:#fff;border-radius:999px;padding:8px 16px;font:inherit;font-size:14px;cursor:pointer}',
    '#owner-lock.ol-shake .ol-dots{animation:olshake .35s}@keyframes olshake{25%{transform:translateX(-10px)}50%{transform:translateX(10px)}75%{transform:translateX(-6px)}}',
    '#owner-lock .ol-spin{width:26px;height:26px;border:3px solid rgba(255,255,255,.35);border-top-color:#fff;border-radius:50%;animation:olspin .8s linear infinite}@keyframes olspin{to{transform:rotate(360deg)}}',
    '@media(max-height:700px){#owner-lock{gap:8px;padding-top:12px;padding-bottom:calc(12px + env(safe-area-inset-bottom))}#owner-lock .ol-pad{gap:8px 18px}#owner-lock .ol-pad button{height:clamp(52px,7vh,62px);min-height:52px}#owner-lock .ol-pad button.ol-x{height:54px;min-height:54px}}',
    '@media(min-width:700px){#owner-lock .ol-pad{width:300px;grid-template-columns:repeat(3,76px);gap:14px 22px}#owner-lock .ol-pad button{height:76px}}@media(orientation:landscape) and (max-height:520px){#owner-lock{gap:5px;padding-top:8px;padding-bottom:8px}#owner-lock .ol-mark{width:48px;height:48px}#owner-lock .ol-pad{gap:6px 18px}#owner-lock .ol-pad button{height:48px;min-height:48px}}'
  ].join('');
  document.head.appendChild(st);

  /* บั๊ก 10 ธ.ค. 2569: ล็อกขึ้นตอนเปิดดรอปลิสต์ในฟอร์ม (เช่น กลุ่มระบบในฟอร์มพนักงาน) → รายการของ iPad ลอยทะลุหน้ารหัส
   * ปิดตัวเลือก/คีย์บอร์ดที่เปิดค้าง (blur) และทำให้หน้าข้างหลังกด/โฟกัสไม่ได้ (inert) จนกว่าจะปลดล็อก · ฟอร์มที่กรอกค้างไม่หาย */
  function freezeBehind(el) {
    try { const a = document.activeElement; if (a && a !== document.body && !el.contains(a) && typeof a.blur === 'function') a.blur(); } catch (_) { /* */ }
    [...document.body.children].forEach(c => { if (c !== el && c.tagName !== 'SCRIPT' && c.tagName !== 'STYLE' && !c.hasAttribute('inert')) { c.setAttribute('inert', ''); c.dataset.olInert = '1'; } });
  }
  function unfreeze() { document.querySelectorAll('[data-ol-inert]').forEach(c => { c.removeAttribute('inert'); delete c.dataset.olInert; }); }
  /** แสดงหน้ารหัส: onCode(code) คืน true = ปิด, ข้อความ = แสดงแล้วให้ใส่ใหม่ · alt = ปุ่มล่าง [ข้อความ, fn] */
  function pad({ title, sub, msg, left, alt, onCode }) {
    let el = document.getElementById('owner-lock');
    if (!el) { el = document.createElement('div'); el.id = 'owner-lock'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); document.body.appendChild(el); }
    freezeBehind(el);
    let code = '', working = false;
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'L', '0', 'del'];
    el.innerHTML = `<div class="ol-mark">CA</div><div class="ol-t">${h(title)}</div><div class="ol-s">${h(sub || '')}</div>
      <div class="ol-dots" aria-hidden="true">${'<i></i>'.repeat(6)}</div><div class="ol-msg" role="status" aria-live="polite">${h(msg || '')}</div>
      <div class="ol-pad">${keys.map(k => k === 'L' ? (left ? `<button class="ol-x" data-ol="L">${h(left[0])}</button>` : '<span></span>') : k === 'del' ? '<button class="ol-x" data-ol="del" aria-label="ลบ">⌫</button>' : `<button data-ol="${k}">${k}</button>`).join('')}</div>
      ${alt ? `<button class="ol-alt" data-ol="alt">${h(alt[0])}</button>` : ''}`;
    const dots = () => el.querySelectorAll('.ol-dots i').forEach((x, i) => x.classList.toggle('on', i < code.length));
    const say = m => { const x = el.querySelector('.ol-msg'); if (x) x.textContent = m || ''; };
    const spin = on => { el.querySelector('.ol-pad').style.visibility = on ? 'hidden' : ''; el.querySelector('.ol-dots').innerHTML = on ? '<div class="ol-spin"></div>' : '<i></i>'.repeat(6); };
    const shake = () => { el.classList.remove('ol-shake'); void el.offsetWidth; el.classList.add('ol-shake'); };
    const ctl = { el, say, disable: on => el.querySelectorAll('.ol-pad button').forEach(b => { if (!b.classList.contains('ol-x')) b.disabled = on; }) };
    const press = async k => {
      if (working) return;
      if (k === 'L') return left && left[1](ctl);
      if (k === 'alt') return alt && alt[1](ctl);
      if (k === 'del') { code = code.slice(0, -1); return dots(); }
      if (!/^\d$/.test(k) || code.length >= 6) return;
      code += k; dots();
      if (code.length < 6) return;
      working = true; spin(true);
      let r; try { r = await onCode(code, ctl); } catch (e) { r = (e && e.message) || 'ทำไม่สำเร็จ'; }
      working = false;
      if (r === true) return;
      if (!document.getElementById('owner-lock')) return;
      spin(false); code = ''; dots(); if (r) { say(r); shake(); }
    };
    el.onclick = e => { const b = e.target.closest('[data-ol]'); if (b && !b.disabled) { e.preventDefault(); press(b.dataset.ol); } };
    el._key = e => { if (/^\d$/.test(e.key)) press(e.key); else if (e.key === 'Backspace') press('del'); };
    return ctl;
  }
  document.addEventListener('keydown', e => { const el = document.getElementById('owner-lock'); if (el && el._key) el._key(e); });
  const close = () => { const el = document.getElementById('owner-lock'); if (el) el.remove(); unfreeze(); };

  /* ---------- ถามรหัสแล้วถอดกุญแจในเครื่อง (ไม่ต้องใช้เน็ต) ---------- */
  function askUnlock(msg, opts = {}) {
    return new Promise(resolve => {
      const v = read();
      const lockedMsg = f => 'ใส่รหัสผิดหลายครั้ง รออีก ' + Math.ceil((f.until - Date.now()) / 60e3) + ' นาที';
      const ctl = pad({
        title: (opts.title || 'ปลดล็อกแอป Owner'), sub: 'สวัสดี ' + ((v && v.name) || 'Owner') + ' · ใส่รหัส 6 หลัก', msg,
        left: ['ลืมรหัส', () => { close(); wipe('ลบรหัสปลดล็อกในเครื่องแล้ว เข้าด้วยชื่อผู้ใช้ + PIN แล้วตั้งรหัสใหม่'); resolve({ forgot: true }); }],
        alt: opts.cancel ? ['เข้าด้วยชื่อผู้ใช้ + PIN', () => { close(); resolve({ login: true }); }] : null,
        onCode: async code => {
          const f = fails();
          if (f.until > Date.now()) return lockedMsg(f);
          try {
            const c = await unseal(code);
            setFails(null);
            if (opts.keepOpen) return opts.keepOpen(c, ctl, () => resolve(c));
            close(); resolve(c); return true;
          } catch (_) {
            f.n = (f.n || 0) + 1;
            if (f.n >= WIPE) { setFails(null); close(); wipe('ใส่รหัสผิด ' + WIPE + ' ครั้ง ลบรหัสปลดล็อกในเครื่องแล้ว เข้าด้วยชื่อผู้ใช้ + PIN'); resolve({ forgot: true }); return true; }
            if (f.n % 5 === 0) { f.until = Date.now() + COOL; setFails(f); ctl.disable(true); setTimeout(() => { ctl.disable(false); ctl.say(''); }, COOL); return lockedMsg(f); }
            setFails(f);
            return 'รหัสไม่ถูกต้อง (เหลือ ' + (5 - f.n % 5) + ' ครั้งก่อนพัก 5 นาที)';
          }
        }
      });
      const f = fails(); if (f.until > Date.now()) { ctl.say(lockedMsg(f)); ctl.disable(true); setTimeout(() => { ctl.disable(false); ctl.say(''); }, f.until - Date.now()); }
    });
  }
  /** ถอดกุญแจแล้วขอ session จากเซิร์ฟเวอร์ — เน็ตหลุดแจ้งในหน้าเดิม ไม่ลบกุญแจ */
  let unlockPending = null;
  function unlockFlow(msg, opts = {}) {
    // รวมคำขอปลดล็อกที่เกิดซ้อนกัน ให้ใช้หน้าปลดล็อกชุดเดียว ไม่เปิด Login ซ้ำระหว่างรอ
    if (unlockPending) return unlockPending;
    busyUnlock = true;
    unlockPending = askUnlock(msg, { ...opts, keepOpen: async (c, ctl, done) => {
      try {
        const t0 = performance.now(); let ok = false; let r;
        try { r = await call0('devUnlock', { id: c.id, secret: c.secret, code: c.pin }); ok = true; }
        finally { window.dispatchEvent(new CustomEvent('amz:auth-performance', { detail: { stage: 'owner_server_unlock', ms: performance.now() - t0, ok } })); }
        if (!r || r.role !== 'owner' || !r.token) throw new Error('บัญชีนี้ไม่ใช่ Owner');
        mem = c; setTok(r.token); close(); done(c); return true;
      } catch (e) {
        if (e && e.code === 'DEVICE') { close(); wipe(e.message); done({ forgot: true }); return true; }
        return e && e.code ? e.message : 'เชื่อมต่อไม่ได้ ตรวจอินเทอร์เน็ตแล้วใส่รหัสอีกครั้ง (รหัสยังอยู่ในเครื่อง)';
      }
    } }).then(c => { if (c && c.login) { toLogin(); return false; } return !!(c && !c.forgot && S.token); }).finally(() => {
      busyUnlock = false;
      unlockPending = null;
    });
    return unlockPending;
  }
  /* เลือก "เข้าด้วยชื่อผู้ใช้ + PIN" ที่หน้าปลดล็อก (11 ธ.ค. 2569): ทิ้ง session เดิมทันที แล้วไปหน้าเข้าสู่ระบบจริง
   * เดิม: ปิดหน้ารหัสเฉยๆ → หน้าจอข้างหลัง (ที่ session ยังค้าง หรือหน้าหลัก) ยังใช้ต่อได้ = ผิดหลัก */
  function toLogin() {
    loginChosen = true; mem = null; setTok('');
    if (onOwnerPage) {
      if (booting) return;   // เปิดแอป: owner.js เป็นคนพาไปหน้าเข้าสู่ระบบ (ดู loginChosen)
      if (typeof closeSheet === 'function') try { closeSheet(); } catch (_) { /* */ }
      if (typeof ocLogin === 'function') {
        const v = typeof OC !== 'undefined' && OC.view && OC.view !== 'home' ? OC.view : '__land';
        if (typeof OC !== 'undefined') { OC.me = null; OC.after = v; }
        ocLogin('เข้าสู่ระบบด้วยชื่อผู้ใช้ + PIN');
      }
      return;
    }
    if (typeof renderLogin === 'function') renderLogin('');
  }
  async function renew() {   // session หมดอายุ: ขอใหม่เงียบๆ ถ้าจำรหัสไว้ ไม่งั้นถามรหัส
    if (renewing) return renewing;
    renewing = (async () => {
      if (mem) {
        try { const r = await call0('devUnlock', { id: mem.id, secret: mem.secret, code: mem.pin }); setTok(r.token); return r.token; }
        catch (e) { if (e && e.code === 'DEVICE') { wipe(e.message); return ''; } if (e && e.code !== 'SESSION' && !/รหัส/.test(e.message || '')) throw e; mem = null; }
      }
      return (await unlockFlow('หมดเวลาการใช้งาน ใส่รหัสเพื่อใช้งานต่อ', { cancel: true })) ? S.token : '';
    })();
    try { return await renewing; } finally { renewing = null; }
  }

  /* ---------- ต่อเข้ากับระบบเดิม ---------- */
  const NO_RENEW = { login: 1, auth2: 1, devUnlock: 1, devReg: 1, devForget: 1, logout: 1, ping: 1 };
  API.call = async function (action, params = {}) {
    try { return await call0(action, params); }
    catch (e) {
      if (!e || e.code !== 'SESSION' || NO_RENEW[action] || !params || !params.t || !active()) throw e;
      const t = await renew();
      if (!t) throw e;
      return call0(action, { ...params, t });
    }
  };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { hiddenAt = Date.now(); return; }
    if (!active() || !S.token || !hiddenAt || Date.now() - hiddenAt < LOCK_AFTER || document.getElementById('owner-lock')) return;
    hiddenAt = 0;
    askUnlock('', { title: 'แอปถูกล็อก' }).then(c => { if (c && c.forgot) { setTok(''); location.reload(); } else if (c) mem = c; });
  });
  // หน้า Owner → จัดการร้าน: ส่ง session ไปด้วย ไม่ต้องเข้าระบบซ้ำ
  if (onOwnerPage) document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="index.html"]'); if (!a) return;
    if (S.token) { SS.set('amz.tok', S.token); return; }
    if (!standalone()) return;   // เบราว์เซอร์ปกติ: ตามเดิม
    e.preventDefault(); e.stopPropagation();
    if (active()) { unlockFlow('', { cancel: true }).then(ok => { if (ok) location.href = a.getAttribute('href'); }); return; }
    if (typeof ocLogin === 'function') { OC.after = '__shop'; ocLogin('เข้าสู่ระบบครั้งแรกบนเครื่องนี้ แล้วตั้งรหัส 6 หลัก'); }
  }, true);

  // หน้าจัดการร้าน (เปิดจากแอป Owner): ไม่มี session → ปลดล็อกด้วยรหัส แทนหน้าเข้าระบบ
  if (!onOwnerPage && fromOwner() && typeof renderLogin === 'function') {
    const login0 = renderLogin;
    let skip = false, unlockUi = null;
    const tryUnlock = msg => {
      if (unlockUi) return unlockUi;
      unlockUi = unlockFlow(msg, { cancel: true }).then(ok => {
        if (ok) { location.reload(); return true; }
        // แสดง Login เฉพาะเมื่อผู้ใช้เลือก "เข้าด้วยชื่อผู้ใช้ + PIN" จากหน้าปลดล็อกแล้วเท่านั้น
        skip = true;
        login0(msg || '');
        return false;
      }).finally(() => { unlockUi = null; });
      return unlockUi;
    };
    renderLogin = function (msg) {
      if (active() && !skip && !loginChosen) {
        tryUnlock(/หมดเวลา/.test(msg || '') ? 'หมดเวลาการใช้งาน ใส่รหัสเพื่อใช้งานต่อ' : '');
        return; // ไม่วาดหน้า Login คั่นระหว่างกำลังปลดล็อก/ต่ออายุ session
      }
      login0(msg);
    };
    if (active() && !S.token) tryUnlock('');
    // Owner เข้าหน้าจัดการร้านในแอปที่ติดตั้ง (ยังไม่มีรหัส) → ชวนตั้งรหัสหลังเข้าระบบสำเร็จ ครั้งเดียวต่อการเปิดแอป
    const it = setInterval(() => {
      if (!standalone() || !cryptoOk() || hasVault()) return;
      if (!S.token || !S.me || S.me.role !== 'owner' || document.querySelector('.scrim') || document.getElementById('owner-lock')) return;
      if (SS.get('amz.owner.ask') === '1') return clearInterval(it);
      SS.set('amz.owner.ask', '1'); clearInterval(it);
      enroll(S.token);
    }, 1500);
  }

  /* ---------- สำหรับ owner.js ---------- */
  /** เปิดแอป: ปลดล็อกแล้วในรอบนี้ (ยังไม่ปิดแอป) → ใช้ต่อ · ไม่งั้นต้องใส่รหัส */
  async function boot() {
    if (SS.get(UNL) === '1' && S.token) return true;
    setTok('');
    booting = true;
    try { return await unlockFlow('', { cancel: true }); } finally { booting = false; }
  }
  /** หลังเข้าด้วยชื่อผู้ใช้ + PIN + Authenticator สำเร็จ: ชวนตั้งรหัส 6 หลัก */
  async function enroll(token) {
    if (!standalone() || !cryptoOk() || hasVault()) return false;   // มีรหัสในเครื่องแล้ว (เลือกเข้าด้วยชื่อผู้ใช้) ไม่ชวนตั้งซ้ำ
    try { if (!(await call0('devReg', { t: token, check: 1, app: 'owner' })).allowed) { if (typeof toast === 'function') toast('ยังตั้งรหัสปลดล็อกไม่ได้ (เซิร์ฟเวอร์ยังไม่อัปเดต) ลองปิดแอปแล้วเข้าใหม่'); return false; } }
    catch (e) { if (typeof toast === 'function') toast('ตั้งรหัสปลดล็อกไม่ได้: ' + (e.message || '')); return false; }
    return new Promise(resolve => {
      let first = '';
      const sub = 'ครั้งต่อไปเปิดแอปใส่รหัสนี้ เข้าได้ทันที ไม่ต้องใส่ชื่อผู้ใช้หรือ Authenticator';
      const ctl = pad({
        title: 'ตั้งรหัสปลดล็อกแอป Owner', sub, alt: ['ไว้ทีหลัง', () => { close(); resolve(false); }],
        onCode: async code => {
          if (!first) { first = code; ctl.el.querySelector('.ol-t').textContent = 'ใส่รหัสอีกครั้ง'; return ''; }
          if (code !== first) { first = ''; ctl.el.querySelector('.ol-t').textContent = 'ตั้งรหัสปลดล็อกแอป Owner'; return 'รหัสไม่ตรงกัน ตั้งใหม่'; }
          try {
            const r = await call0('devReg', { t: token, code, device: devName(), app: 'owner' });
            await seal({ id: r.id, secret: r.secret }, code, r.name);
            mem = { id: r.id, secret: r.secret, pin: code }; setFails(null); setTok(token);
            close(); if (typeof toast === 'function') toast('ตั้งรหัสแล้ว ครั้งต่อไปเปิดแอปใส่รหัสนี้ได้เลย'); resolve(true); return true;
          } catch (e) { first = ''; ctl.el.querySelector('.ol-t').textContent = 'ตั้งรหัสปลดล็อกแอป Owner'; return e && e.message ? e.message : 'ตั้งรหัสไม่สำเร็จ'; }
        }
      });
    });
  }
  /** ออกจากระบบ: ลบกุญแจในเครื่อง + ยกเลิกเครื่องที่เซิร์ฟเวอร์ */
  function clear() { wipe(''); }
  /** ปุ่มออกจากระบบในแอป: จบ session แต่เก็บรหัสไว้ (เข้าใหม่ใช้รหัสอย่างเดียว) · ล้างทั้งหมดใช้ "ลืมรหัส" ที่หน้ารหัส */
  function logout() { if (!active()) return wipe(''); mem = null; setTok(''); }
  const needSetup = () => standalone() && cryptoOk() && !hasVault();
  const restore = () => unlockFlow('', { cancel: true });
  /* มือถือที่เปิดผ่านเบราว์เซอร์ (ไม่ใช่แอปที่ติดตั้ง) ตั้งรหัสปลดล็อกไม่ได้ → ต้องใส่ชื่อผู้ใช้ + PIN + Authenticator ทุกครั้ง
   * บอกให้เห็นที่หน้า Owner พร้อมวิธีติดตั้งที่ถูก (เดิมเงียบ ผู้ใช้ไม่รู้ว่าทำไมไม่มีหน้าตั้งรหัส) */
  if (mobile && onOwnerPage && !standalone()) {
    const banner = () => {
      if (document.getElementById('ol-browser') || !document.body) return;
      try { if (sessionStorage.getItem('amz.olb.x') === '1') return; } catch (_) { /* */ }
      const ios = /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent);
      const el = document.createElement('div');
      el.id = 'ol-browser'; el.setAttribute('role', 'status');
      el.style.cssText = 'position:fixed;left:10px;right:10px;bottom:calc(10px + env(safe-area-inset-bottom));z-index:9000;background:#FFF6E0;color:#5a4300;border:1px solid #E8C770;border-radius:14px;padding:12px 40px 12px 14px;font-size:14px;line-height:1.45;box-shadow:0 8px 24px rgba(0,0,0,.12)';
      el.innerHTML = '<b>เปิดผ่านเบราว์เซอร์ ไม่ใช่แอปที่ติดตั้ง</b> จึงตั้งรหัสปลดล็อก 6 หลักไม่ได้ (ต้องใส่ Authenticator ทุกครั้ง)<br>'
        + (ios ? 'iPhone/iPad: ลบไอคอนเดิม → เปิดหน้านี้ใน Safari → แชร์ → <b>เพิ่มไปยังหน้าจอโฮม</b> → เปิดสวิตช์ <b>"เปิดเป็นเว็บแอป"</b> แล้วเปิดจากไอคอนใหม่'
          : 'Android: เปิดหน้านี้ใน Chrome → เมนู ⋮ → <b>ติดตั้งแอป</b> แล้วเปิดจากไอคอนใหม่')
        + '<br>หรือเปิดเองที่ <b>ระบบ IT › วิธีเข้าระบบ › ตั้งรหัส 6 หลัก</b>'
        + '<button type="button" aria-label="ปิด" style="position:absolute;top:6px;right:6px;width:30px;height:30px;border:0;background:transparent;font-size:18px;color:inherit">✕</button>';
      el.querySelector('button').onclick = () => { el.remove(); try { sessionStorage.setItem('amz.olb.x', '1'); } catch (_) { /* */ } };
      document.body.appendChild(el);
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', banner); else setTimeout(banner, 0);
  }
  /** เมนูตั้งค่า: เปิดเข้าใช้งานด้วยรหัส 6 หลักบนเครื่องนี้ (มือถือ/แท็บเล็ต) แล้วตั้งรหัสทันที */
  async function optIn(token) {
    if (!mobile) { if (typeof toast === 'function') toast('ใช้ได้บนมือถือ / แท็บเล็ตเท่านั้น'); return false; }
    if (!cryptoOk()) { if (typeof toast === 'function') toast('เบราว์เซอร์นี้ไม่รองรับการเข้ารหัส ใช้ Safari / Chrome รุ่นล่าสุด'); return false; }
    try { localStorage.setItem(OPT, '1'); } catch (_) { /* */ }
    const ok = await enroll(token);
    if (!ok && !hasVault()) { try { localStorage.removeItem(OPT); } catch (_) { /* */ } }
    return ok;
  }
  // pad / closePad: หน้าใส่รหัสชุดเดียวกัน ให้ owner-session.js (ล็อก Owner บน PC · 18 ธ.ค. 2569) ใช้ร่วม — ไม่เปลี่ยนการทำงานของแอปมือถือ
  return { standalone, hasVault, active, needSetup, boot, loginChosen: () => loginChosen, enroll, restore, clear, logout, optIn, mobile, freezeBehind, unfreeze, pad, closePad: close };
})();
