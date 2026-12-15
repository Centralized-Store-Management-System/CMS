/* ปลดล็อกแอปด้วยใบหน้า / ลายนิ้วมือ แทนการพิมพ์รหัส 6 หลัก (เจ้าของร้านขอ 11 ธ.ค. 2569)
 * ใช้ได้กับหน้าล็อกของแอปพนักงาน / หลังร้าน (app-lock.js · #applock) และแอป Owner (owner-pwa-lock.js · #owner-lock) — ไม่แก้ไฟล์เดิม ไม่แก้เซิร์ฟเวอร์
 *
 * ทำงานอย่างไร
 * - เปิดใช้: หลังปลดล็อกด้วยรหัสสำเร็จ ระบบชวน "ใช้ Face ID / สแกนนิ้วครั้งหน้า" หรือเปิดเองที่ My Account / ระบบ IT › วิธีเข้าระบบ
 *   → สร้าง Passkey ของเครื่อง (สแกน 1 ครั้ง) แล้วใช้ส่วนขยาย PRF ของ Passkey ได้กุญแจลับที่ออกมาได้เฉพาะตอนสแกนผ่าน
 *   → เข้ารหัส "รหัส 6 หลัก" ด้วยกุญแจนั้น (AES-256-GCM) เก็บในเครื่อง · ไม่มีใครถอดได้ถ้าไม่สแกนผ่าน (ไม่เก็บรหัสตัวจริง)
 * - ปลดล็อก: แตะ "ใช้ Face ID / สแกนนิ้ว" → สแกนผ่าน → ได้รหัส 6 หลักกลับมา → ใส่ให้ในหน้าล็อกเดิม (เซิร์ฟเวอร์ตรวจกุญแจเครื่อง + รหัสเหมือนเดิมทุกอย่าง)
 * - เครื่อง/เบราว์เซอร์ที่ไม่รองรับ PRF (เช่น iOS ต่ำกว่า 18) → ไม่แสดงตัวเลือกนี้ ใช้รหัส 6 หลักตามเดิม
 * - สแกนไม่ผ่าน / ยกเลิก → พิมพ์รหัสได้ตามปกติ · รหัสเปลี่ยน / ลืมรหัส / ตั้งเครื่องใหม่ → ล้างค่าในเครื่องเอง ต้องเปิดใช้ใหม่
 * - ข้อมูลใบหน้า/ลายนิ้วมืออยู่ในเครื่องเท่านั้น (ระบบของเครื่องเป็นคนตรวจ) ไม่ส่งมาที่ระบบเรา */
'use strict';
(function () {
  const ok = !!(window.PublicKeyCredential && navigator.credentials && window.crypto && crypto.subtle);
  const b64 = a => btoa(String.fromCharCode(...new Uint8Array(a)));
  const un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const enc = new TextEncoder(), dec = new TextDecoder();
  const KIND = { dev: { box: 'applock', key: 'amz.bio.dev' }, owner: { box: 'owner-lock', key: 'amz.bio.owner' } };
  const T = m => { try { if (typeof toast === 'function') toast(m); } catch (_) { /* */ } };
  const ls = { get: k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (_) { return null; } }, set: (k, v) => { try { v ? localStorage.setItem(k, JSON.stringify(v)) : localStorage.removeItem(k); } catch (_) { /* */ } } };

  /* ---------- ผูกกับกุญแจเครื่องของหน้าล็อก (ตั้งรหัสใหม่ / ลืมรหัส = ใช้ไม่ได้อีก) ---------- */
  async function sha(s) { return b64(await crypto.subtle.digest('SHA-256', enc.encode(String(s)))).slice(0, 22); }
  async function binding(kind) {
    const raw = kind === 'dev' ? localStorage.getItem('amz.dev') : localStorage.getItem('amz.owner.pwa.v2');
    if (!raw) return '';
    if (kind === 'dev') { try { return 'd:' + JSON.parse(raw).id; } catch (_) { return ''; } }
    try { const v = JSON.parse(raw); return 'o:' + await sha(v.salt + v.iv); } catch (_) { return ''; }
  }
  async function record(kind) {
    const r = ls.get(KIND[kind].key); if (!r) return null;
    if (r.bind !== await binding(kind)) { ls.set(KIND[kind].key, null); return null; }   // ตั้งรหัสใหม่ / เครื่องถูกยกเลิก → ล้าง
    return r;
  }

  /* ---------- ตรวจว่าเครื่องรองรับ (ต้องมีตัวสแกนในเครื่อง) ---------- */
  let canP = null;
  const supported = () => canP || (canP = !ok ? Promise.resolve(false) : PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().catch(() => false));

  /* ---------- PRF: กุญแจลับจาก Passkey (ออกมาเฉพาะตอนสแกนผ่าน) ---------- */
  const aesFrom = bytes => crypto.subtle.importKey('raw', bytes, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
  async function prfGet(credId, salt) {
    const a = await navigator.credentials.get({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), allowCredentials: [{ type: 'public-key', id: credId }], userVerification: 'required', timeout: 60000, extensions: { prf: { eval: { first: salt } } } } });
    const r = a && a.getClientExtensionResults && a.getClientExtensionResults().prf;
    if (!r || !r.results || !r.results.first) throw Object.assign(new Error('เครื่องนี้ยังไม่รองรับการปลดล็อกด้วยใบหน้า / ลายนิ้วมือ'), { code: 'NOPRF' });
    return new Uint8Array(r.results.first);
  }
  /** เปิดใช้: ต้องเรียกจากการแตะของผู้ใช้ (ข้อกำหนดของเบราว์เซอร์) */
  async function enroll(kind, code) {
    if (!/^\d{6}$/.test(code)) throw new Error('รหัสไม่ครบ 6 หลัก');
    const salt = crypto.getRandomValues(new Uint8Array(32));
    const c = await navigator.credentials.create({ publicKey: {
      challenge: crypto.getRandomValues(new Uint8Array(32)),
      rp: { name: 'Staff Portal · ปลดล็อกแอป' },
      user: { id: crypto.getRandomValues(new Uint8Array(16)), name: kind === 'owner' ? 'owner-app' : 'staff-app', displayName: kind === 'owner' ? 'ปลดล็อกแอป Owner' : 'ปลดล็อกแอป' },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'preferred' },
      timeout: 60000, extensions: { prf: { eval: { first: salt } } } } });
    const ext = (c.getClientExtensionResults && c.getClientExtensionResults().prf) || {};
    if (ext.enabled === false) throw Object.assign(new Error('เครื่องนี้ยังไม่รองรับการปลดล็อกด้วยใบหน้า / ลายนิ้วมือ ใช้รหัส 6 หลักตามเดิม'), { code: 'NOPRF' });
    const secret = ext.results && ext.results.first ? new Uint8Array(ext.results.first) : await prfGet(c.rawId, salt);   // บางเครื่องให้กุญแจตอนสแกนครั้งที่สอง
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aesFrom(secret), enc.encode(code));
    ls.set(KIND[kind].key, { v: 1, id: b64(c.rawId), salt: b64(salt), iv: b64(iv), data: b64(data), bind: await binding(kind), at: Date.now() });
    return true;
  }
  async function reveal(kind) {
    const r = await record(kind); if (!r) throw new Error('ยังไม่ได้เปิดใช้');
    const secret = await prfGet(un64(r.id), un64(r.salt));
    return dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un64(r.iv) }, await aesFrom(secret), un64(r.data)));
  }

  /* ---------- หน้าล็อก: ปุ่ม "ใช้ Face ID / สแกนนิ้ว" ---------- */
  const unlockScreen = (kind, el) => kind === 'dev'
    ? /ใส่รหัสปลดล็อก/.test((el.querySelector('.al-sub') || {}).textContent || '')
    : /ใส่รหัส 6 หลัก/.test((el.querySelector('.ol-s') || {}).textContent || '') && !/^ตั้ง|อีกครั้ง/.test((el.querySelector('.ol-t') || {}).textContent || '');
  let viaBio = '', busy = false;
  async function decorate(kind, el) {
    if (!unlockScreen(kind, el) || el.querySelector('.bio-go') || el._bioPending) return;
    el._bioPending = true;
    try { if (!(await record(kind)) || el.querySelector('.bio-go') || !unlockScreen(kind, el)) return; } finally { el._bioPending = false; }
    const label = /iPhone|iPad|Macintosh/.test(navigator.userAgent) ? 'ใช้ Face ID / Touch ID' : 'สแกนใบหน้า / ลายนิ้วมือ';
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'bio-go'; b.textContent = '◉  ' + label;
    b.style.cssText = 'margin-top:4px;padding:10px 18px;border-radius:999px;border:1px solid rgba(255,255,255,.5);background:rgba(255,255,255,.16);color:inherit;font:600 15px var(--font,inherit);cursor:pointer';
    b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); go(kind, el); });
    el.appendChild(b);
  }
  async function go(kind, el) {
    if (busy) return; busy = true;
    try {
      const code = await reveal(kind);
      viaBio = kind;
      for (const d of code) document.dispatchEvent(new KeyboardEvent('keydown', { key: d, bubbles: true }));   // ใส่รหัสในหน้าล็อกเดิม → ขั้นตอนเดิมทุกอย่าง
      setTimeout(() => {   // ยังอยู่หน้าล็อกพร้อมข้อความรหัสผิด = รหัสเปลี่ยนไปแล้ว → ล้าง ใช้รหัสพิมพ์แทน
        const box = document.getElementById(KIND[kind].box);
        if (viaBio === kind && box && /ไม่ถูกต้อง|ไม่ตรง/.test(box.textContent)) { ls.set(KIND[kind].key, null); const x = box.querySelector('.bio-go'); if (x) x.remove(); T('รหัสเปลี่ยนแล้ว เปิดใช้ใบหน้า / ลายนิ้วมือใหม่ที่ My Account'); }
        viaBio = '';
      }, 4000);
    } catch (e) {
      if (e && e.code === 'NOPRF') { ls.set(KIND[kind].key, null); const x = el.querySelector('.bio-go'); if (x) x.remove(); }
      const m = el.querySelector('.al-msg,.ol-msg');
      if (m) m.textContent = e && e.name === 'NotAllowedError' ? 'ยกเลิกการสแกน — พิมพ์รหัส 6 หลักได้' : (e && e.message) || 'สแกนไม่สำเร็จ — พิมพ์รหัส 6 หลักได้';
    } finally { busy = false; }
  }

  /* ---------- จำรหัสที่เพิ่งใช้ปลดล็อกสำเร็จ (ในหน่วยความจำ) เพื่อชวนเปิดใช้ ---------- */
  let buf = '', last = '', lastKind = '', offered = false;
  const kindOf = el => el && (el.id === 'applock' ? 'dev' : el.id === 'owner-lock' ? 'owner' : '');
  function feed(k) {
    if (/^\d$/.test(k)) { buf += k; if (buf.length >= 6) { last = buf.slice(-6); buf = ''; } }
    else if (k === 'back' || k === 'del' || k === 'Backspace') buf = buf.slice(0, -1);
  }
  document.addEventListener('click', e => { const b = e.target.closest('#applock [data-al], #owner-lock [data-ol]'); if (b) { lastKind = kindOf(b.closest('#applock,#owner-lock')); feed(b.dataset.al || b.dataset.ol); } }, true);
  document.addEventListener('keydown', e => { const box = document.getElementById('applock') || document.getElementById('owner-lock'); if (box && !viaBio) { lastKind = kindOf(box); feed(e.key); } }, true);

  async function offer(kind, code) {
    if (offered || !(await supported()) || (await record(kind)) || ls.get('amz.bio.skip.' + kind)) return;
    if (!(await binding(kind)) || !(await verifyCode(kind, code))) return;   // ลืมรหัส / ยกเลิก / ปิดหน้าล็อกโดยไม่ได้ใส่รหัสถูก → ไม่ชวน
    offered = true;
    const bar = document.createElement('div');
    bar.id = 'bio-offer'; bar.setAttribute('role', 'dialog'); bar.setAttribute('aria-label', 'ปลดล็อกด้วยใบหน้า / ลายนิ้วมือ');
    bar.style.cssText = 'position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:9998;max-width:460px;margin:0 auto;background:var(--card,#fff);color:var(--ink,#1a2b22);border-radius:16px;box-shadow:0 10px 30px rgba(0,0,0,.18);padding:14px 16px;font-family:var(--font,inherit)';
    bar.innerHTML = '<b style="display:block;margin-bottom:4px">ปลดล็อกด้วยใบหน้า / ลายนิ้วมือ?</b><span style="font-size:14px;opacity:.8">ครั้งหน้าเปิดแอปแล้วสแกนได้เลย ไม่ต้องพิมพ์รหัส · พิมพ์รหัสได้เหมือนเดิมเสมอ</span>'
      + '<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:10px"><button class="btn" data-bio="no">ไม่ใช่ตอนนี้</button><button class="btn primary" data-bio="yes">เปิดใช้</button></div>';
    document.body.appendChild(bar);
    const done = () => { bar.remove(); code = ''; };
    bar.querySelector('[data-bio="no"]').onclick = () => { ls.set('amz.bio.skip.' + kind, Date.now()); done(); };
    bar.querySelector('[data-bio="yes"]').onclick = async () => {
      try { await enroll(kind, code); T('เปิดใช้แล้ว ครั้งหน้าแตะปุ่มสแกนที่หน้าล็อก'); }
      catch (e) { T(e && e.name === 'NotAllowedError' ? 'ยกเลิกแล้ว ใช้รหัส 6 หลักตามเดิม' : (e && e.message) || 'เปิดใช้ไม่สำเร็จ'); }
      done();
    };
    setTimeout(() => { if (document.body.contains(bar)) done(); }, 30000);
  }

  /* ---------- เฝ้าหน้าล็อก: ขึ้น → ใส่ปุ่ม · หายไปหลังใส่รหัสครบ = ปลดล็อกสำเร็จ → ชวนเปิดใช้ ---------- */
  let shown = '';
  new MutationObserver(() => {
    const box = document.getElementById('applock') || document.getElementById('owner-lock');
    if (box) { shown = kindOf(box); if (ok) decorate(shown, box).catch(() => { }); return; }
    if (shown) {
      const k = shown, c = last; shown = ''; buf = ''; last = '';
      if (c && k === lastKind && !viaBio) setTimeout(() => offer(k, c).catch(() => { }), 900);
      viaBio = '';
    }
  }).observe(document.documentElement, { childList: true, subtree: true });

  /* ---------- หน้าตั้งค่า (My Account · ระบบ IT › วิธีเข้าระบบ) ---------- */
  async function verifyCode(kind, code) {
    if (kind === 'dev') {
      const d = ls.get('amz.dev'); if (!d) return false;
      const k = await crypto.subtle.importKey('raw', enc.encode(code), 'PBKDF2', false, ['deriveBits']);
      const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(d.salt), iterations: 120000 }, k, 256);
      return b64(bits) === d.ph;
    }
    const v = ls.get('amz.owner.pwa.v2'); if (!v) return false;
    try {
      const base = await crypto.subtle.importKey('raw', enc.encode(code), 'PBKDF2', false, ['deriveKey']);
      const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: un64(v.salt), iterations: 310000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
      await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un64(v.iv) }, key, un64(v.data)); return true;
    } catch (_) { return false; }
  }
  /** ส่วนตั้งค่า: kind = เครื่องนี้ใช้หน้าล็อกแบบไหน */
  async function settingsHTML(kind) {
    const head = '<div class="group pad" id="bio-card" style="margin:12px 0"><p style="margin:0 0 8px;font-weight:700">ปลดล็อกด้วยใบหน้า / ลายนิ้วมือ (เครื่องนี้)</p>';
    if (!(await binding(kind))) return head + '<p class="muted" style="margin:0">ตั้งรหัส 6 หลักให้เครื่องนี้ก่อน แล้วค่อยเปิดใช้</p></div>';
    if (!(await supported())) return head + '<p class="muted" style="margin:0">เครื่องหรือเบราว์เซอร์นี้ยังไม่รองรับ ใช้รหัส 6 หลักตามเดิม</p></div>';
    if (await record(kind)) return head + `<p style="margin:0 0 10px"><span class="chip ok">เปิดใช้แล้ว</span> ที่หน้าล็อกแตะปุ่มสแกนได้เลย · พิมพ์รหัสได้เหมือนเดิม</p><div class="actions" style="margin:0"><button class="btn" data-bio-set="off:${kind}">ปิดใช้บนเครื่องนี้</button></div></div>`;
    return head + `<p style="margin:0 0 8px">ใส่รหัส 6 หลักของเครื่องนี้ แล้วแตะเปิดใช้ ระบบจะให้สแกนใบหน้า / นิ้ว 1–2 ครั้ง</p>
      <div class="field" style="max-width:220px"><input id="bio-code" type="password" inputmode="numeric" maxlength="6" autocomplete="off" aria-label="รหัส 6 หลัก"></div><p class="muted" id="bio-hint" style="margin:4px 0 8px"></p>
      <div class="actions" style="margin:0"><button class="btn primary" data-bio-set="on:${kind}" disabled>เปิดใช้</button></div></div>`;
  }
  let verified = '';
  document.addEventListener('input', async e => {
    if (e.target.id !== 'bio-code') return;
    const card = e.target.closest('#bio-card'), btn = card && card.querySelector('[data-bio-set^="on:"]'), hint = card && card.querySelector('#bio-hint');
    verified = ''; if (btn) btn.disabled = true;
    const v = e.target.value.replace(/\D/g, ''); if (v.length < 6) { if (hint) hint.textContent = ''; return; }
    if (hint) hint.textContent = 'กำลังตรวจรหัส…';
    const kind = btn.dataset.bioSet.split(':')[1];
    if (await verifyCode(kind, v) && e.target.value.replace(/\D/g, '') === v) { verified = v; btn.disabled = false; if (hint) hint.textContent = 'รหัสถูกต้อง แตะเปิดใช้'; }
    else if (hint) hint.textContent = 'รหัสไม่ถูกต้อง';
  });
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-bio-set]'); if (!b) return;
    e.preventDefault();
    const [act, kind] = b.dataset.bioSet.split(':'), card = b.closest('#bio-card');
    if (act === 'off') { ls.set(KIND[kind].key, null); T('ปิดใช้แล้ว ใช้รหัส 6 หลักตามเดิม'); }
    else {
      if (!verified) return;
      try { await enroll(kind, verified); ls.set('amz.bio.skip.' + kind, null); T('เปิดใช้แล้ว ครั้งหน้าแตะปุ่มสแกนที่หน้าล็อก'); }
      catch (x) { T(x && x.name === 'NotAllowedError' ? 'ยกเลิกแล้ว' : (x && x.message) || 'เปิดใช้ไม่สำเร็จ'); }
      verified = '';
    }
    if (card) card.outerHTML = await settingsHTML(kind);
  });
  // ใส่การ์ดต่อจากการ์ด "เข้าใช้งานด้วยรหัส 6 หลัก" (applock-menu.js) ทั้ง My Account และแอป Owner
  new MutationObserver(() => {
    const alm = document.getElementById('alm-card');
    const acct = !alm && [...document.querySelectorAll('.sheet h3.h3')].find(x => x.textContent.trim() === 'เข้าใช้งานด้วยรหัส 6 หลัก');
    const anchor = alm || (acct && acct.nextElementSibling);
    if (!anchor || document.getElementById('bio-card') || anchor.dataset.bioDone) return;
    anchor.dataset.bioDone = '1';
    const kind = alm ? 'owner' : 'dev';
    settingsHTML(kind).then(h => { if (!document.getElementById('bio-card')) anchor.insertAdjacentHTML('afterend', h); }).catch(() => { });
  }).observe(document.documentElement, { childList: true, subtree: true });

  window.BIO_UNLOCK = { supported, enroll, reveal, record, verifyCode };
})();
