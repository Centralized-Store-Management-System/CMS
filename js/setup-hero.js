/* setup-hero.js — หน้าตั้ง PIN ครั้งแรก (พนักงาน / Controller ใหม่) · 19 ธ.ค. 2569 · เจ้าของร้านเลือก
 *  คอม (เมาส์ + จอกว้าง ≥ 900) = แบบ 1: ภาพครึ่งจอ + คำต้อนรับสุ่ม + ป้าย Portal · ขั้นตอน 1-2-3 · ตรวจ PIN ทันที (ติ๊กถูก)
 *  มือถือ / ไอแพด (จอสัมผัสหรือแคบ) = แบบ 3: การ์ดรูปด้านบน + ขั้นที่ 1 กรอกชื่อผู้ใช้/รหัสเปิดใช้งาน → ขั้นที่ 2 แป้นตัวเลขตั้ง PIN → ใส่ซ้ำ → เข้าระบบ
 *  แต่งอย่างเดียว: ห่อ renderSetup / doSetup เดิมใน app.js — ช่อง #su-code #su-setup #su-pin #su-pin2 และปุ่ม data-a="doSetup" ยังเป็นตัวเดิม
 *  (การตรวจรหัส · ตั้ง PIN · กติกาเลขเรียง/ซ้ำ ตัดสินที่เซิร์ฟเวอร์เหมือนเดิม) · รูปวาดเอง ไม่ใช่โลโก้ของใคร */
(function () {
  'use strict';
  if (typeof renderSetup !== 'function' || typeof doSetup !== 'function') return;
  const CSS = 'css/setup-hero.css?v=1.0.0';
  if (!document.querySelector('link[data-setup-hero]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = CSS; l.dataset.setupHero = '1'; document.head.appendChild(l); }

  // คำต้อนรับ (สุ่มทุกครั้งที่เปิด)
  const WELCOME = [
    ['ยินดีต้อนรับสู่ทีม', 'วันแรกของการเดินทางที่ดี เริ่มจากตรงนี้'],
    ['สวัสดี เพื่อนร่วมทีมคนใหม่', 'อีกนิดเดียวก็พร้อมเริ่มงานแล้ว'],
    ['ดีใจที่ได้ร่วมงานกัน', 'ตั้ง PIN ของคุณเอง ใช้ได้ทุกแอป'],
    ['ก้าวแรกที่สดชื่น เหมือนกาแฟแก้วแรก', 'ใช้เวลาไม่ถึง 1 นาที'],
    ['ยินดีต้อนรับ มาเริ่มต้นด้วยกัน', 'PIN นี้มีแค่คุณที่รู้'],
    ['เริ่มวันใหม่ไปด้วยกัน', 'ตั้งครั้งเดียว ใช้ได้ทั้งหลังร้านและลงเวลา'],
  ];
  // ภาพประจำหน้า (สุ่ม) — [พื้น, สีวงกลม, รูป]
  const ART = {
    cup: ['#085041', '#0F6E56', '<path d="M150 46h44l-5 42a5 5 0 0 1-5 4h-24a5 5 0 0 1-5-4z" fill="#FAEEDA"/><path d="M192 57a11 11 0 0 1 0 22" fill="none" stroke="#FAEEDA" stroke-width="4"/><rect x="156" y="62" width="32" height="13" fill="#BA7517"/><path d="M162 38q-4-7 0-13M172 38q-4-7 0-13M182 38q-4-7 0-13" fill="none" stroke="#9FE1CB" stroke-width="2.5" stroke-linecap="round"/><g fill="#5DCAA5"><path d="M40 40q16-16 32 0q-16 16-32 0z"/><path d="M260 100q14-14 28 0q-14 14-28 0z"/></g>'],
    beans: ['#4A1B0C', '#712B13', '<g fill="#BA7517"><ellipse cx="150" cy="62" rx="17" ry="24" transform="rotate(-25 150 62)"/><ellipse cx="192" cy="56" rx="17" ry="24" transform="rotate(18 192 56)"/><ellipse cx="232" cy="70" rx="17" ry="24" transform="rotate(-8 232 70)"/></g><g stroke="#4A1B0C" stroke-width="3" fill="none"><path d="M145 44q10 18 10 36" transform="rotate(-25 150 62)"/><path d="M187 38q10 18 10 36" transform="rotate(18 192 56)"/><path d="M227 52q10 18 10 36" transform="rotate(-8 232 70)"/></g>'],
    leaf: ['#173404', '#27500A', '<g fill="#639922"><path d="M120 70q26-50 74-30q-18 44-74 30z"/><path d="M190 92q20-40 58-26q-14 36-58 26z"/></g><g fill="none" stroke="#C0DD97" stroke-width="1.8"><path d="M120 70q38-16 74-30"/><path d="M190 92q30-14 58-26"/></g>'],
    latte: ['#26215C', '#3C3489', '<ellipse cx="190" cy="66" rx="50" ry="34" fill="#CECBF6"/><ellipse cx="190" cy="66" rx="38" ry="25" fill="#BA7517"/><path d="M190 50q-16 9 0 30q16-21 0-30z" fill="#FAEEDA"/>'],
  };
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const artSvg = (k, fit) => { const a = ART[k]; return `<svg class="shr-art" viewBox="0 0 320 140" preserveAspectRatio="${fit ? 'xMidYMid meet' : 'xMaxYMid slice'}" aria-hidden="true">${fit ? '' : `<rect width="320" height="140" fill="${a[0]}"/><circle cx="300" cy="10" r="70" fill="${a[1]}"/><circle cx="10" cy="140" r="52" fill="${a[1]}"/>`}${a[2]}</svg>`; };
  const portal = () => { const a = new URLSearchParams(location.search).get('app'); return a === 'fin' ? 'Finance Controller Portal' : a === 'hr' ? 'HR Controller Portal' : 'Staff Portal'; };
  const touch = () => matchMedia('(pointer:coarse)').matches || innerWidth < 900;
  const esc2 = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /** กติกา PIN (ตรงกับเซิร์ฟเวอร์ · แสดงผลอย่างเดียว) */
  function pinRules(p, p2) {
    const seq = '0123456789', rev = '9876543210';
    return { six: /^\d{6}$/.test(p), plain: /^\d{6}$/.test(p) && !/^(\d)\1{5}$/.test(p) && !seq.includes(p) && !rev.includes(p), same: !!p && p === p2 };
  }
  window.SETUP_HERO = { pinRules, WELCOME, ART };

  const base = renderSetup;
  renderSetup = function (code, setup, msg) {   // eslint-disable-line no-global-assign
    base(code, setup, msg);
    const sec = document.querySelector('#root > section.login');
    if (!sec || sec.dataset.shr) return;
    sec.dataset.shr = '1';
    const w = pick(WELCOME), art = pick(Object.keys(ART)), mob = touch();
    const hero = `<div class="shr-hero" style="background:${ART[art][0]};--shr-c:${ART[art][1]}">${artSvg(art, !mob)}<div class="shr-hw"><span class="shr-badge">${esc2(portal())}</span><b>${esc2(w[0])}</b><small>${esc2(w[1])}</small></div></div>`;
    const steps = `<ol class="shr-steps"><li data-s="1">ยืนยันตัวตน</li><li data-s="2">ตั้ง PIN</li><li data-s="3">พร้อมใช้</li></ol>`;
    const wrap = document.createElement('div');
    wrap.className = 'shr ' + (mob ? 'shr-mob' : 'shr-pc');
    wrap.innerHTML = hero + `<div class="shr-body">${steps}</div>`;
    sec.parentNode.insertBefore(wrap, sec);
    wrap.querySelector('.shr-body').appendChild(sec);
    sec.classList.add('shr-card');
    const h2 = sec.querySelector('h2'); if (h2) h2.textContent = 'ตั้ง PIN ครั้งแรก';
    const p2 = sec.querySelector('#su-pin2');
    if (p2 && p2.parentNode) p2.parentNode.insertAdjacentHTML('beforeend', '<ul class="shr-rules"><li data-r="six">ครบ 6 หลัก</li><li data-r="plain">ไม่ใช่เลขเรียง/เลขซ้ำ</li><li data-r="same">ตรงกันทั้ง 2 ช่อง</li></ul>');
    if (mob) mobile(sec, wrap); else pc(sec, wrap);
  };

  function setStep(wrap, n) { wrap.querySelectorAll('.shr-steps li').forEach(li => { const s = +li.dataset.s; li.classList.toggle('on', s === n); li.classList.toggle('done', s < n); }); }
  function rules(sec) {
    const r = pinRules(sec.querySelector('#su-pin').value, sec.querySelector('#su-pin2').value);
    sec.querySelectorAll('.shr-rules li').forEach(li => li.classList.toggle('ok', !!r[li.dataset.r]));
    return r;
  }
  const idOk = sec => !!sec.querySelector('#su-code').value.trim() && /^\d{6}$/.test(sec.querySelector('#su-setup').value.trim());

  /* ---------- คอม: แบบ 1 ---------- */
  function pc(sec, wrap) {
    const upd = () => { rules(sec); setStep(wrap, idOk(sec) ? 2 : 1); };
    sec.addEventListener('input', upd); upd();
  }

  /* ---------- มือถือ / ไอแพด: แบบ 3 (แป้นตัวเลข) ---------- */
  function mobile(sec, wrap) {
    const form = sec.querySelector('.form'), acts = sec.querySelector('.actions');
    const pinF = ['#su-pin', '#su-pin2'].map(s => sec.querySelector(s).closest('.field'));
    pinF.forEach(f => f.classList.add('shr-hide'));
    const go = sec.querySelector('[data-a="doSetup"]'); go.classList.add('shr-hide');
    acts.insertAdjacentHTML('afterbegin', '<button type="button" class="btn primary big" data-shr="next">ถัดไป</button>');
    const pad = document.createElement('div');
    pad.className = 'shr-pad shr-hide';
    pad.innerHTML = `<p class="shr-padt"></p><div class="shr-dots">${'<i></i>'.repeat(6)}</div><div class="shr-keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button type="button" data-k="${n}">${n}</button>`).join('')}<span></span><button type="button" data-k="0">0</button><button type="button" data-k="del" aria-label="ลบ">⌫</button></div><p class="shr-padh">ห้ามเลขเรียง (123456) หรือเลขซ้ำ (111111)</p>`;
    form.after(pad);
    let stage = 0;   // 0 = ยืนยันตัวตน · 1 = PIN · 2 = PIN อีกครั้ง
    const target = () => sec.querySelector(stage === 1 ? '#su-pin' : '#su-pin2');
    const draw = () => {
      const v = stage ? target().value : '';
      pad.querySelectorAll('.shr-dots i').forEach((d, i) => d.classList.toggle('f', i < v.length));
      pad.querySelector('.shr-padt').textContent = stage === 1 ? 'ตั้ง PIN 6 หลัก' : 'ใส่ PIN อีกครั้ง';
    };
    const show = s => {
      stage = s;
      form.classList.toggle('shr-hide', s > 0);
      const d = sec.querySelector('h2 + p'); if (d) d.classList.toggle('shr-hide', s > 0);   // ขั้นแป้นตัวเลข: ซ่อนคำอธิบายยาว ให้เห็นแป้นทั้งชุด
      pad.classList.toggle('shr-hide', s === 0);
      sec.querySelector('[data-shr="next"]').classList.toggle('shr-hide', s > 0);
      setStep(wrap, s === 0 ? 1 : 2); draw();
    };
    const err = m => { const e = sec.querySelector('#lg-err'); if (e) e.textContent = m; };
    sec.addEventListener('click', e => {
      if (e.target.closest('[data-shr="next"]')) {
        if (!idOk(sec)) return err('ใส่ชื่อผู้ใช้ และรหัสเปิดใช้งาน 6 หลัก');
        err(''); return show(1);
      }
      const k = e.target.closest('[data-k]'); if (!k || !stage) return;
      const t = target();
      if (k.dataset.k === 'del') t.value = t.value.slice(0, -1);
      else if (t.value.length < 6) t.value += k.dataset.k;
      draw();
      if (t.value.length < 6) return;
      if (stage === 1) {
        const r = pinRules(t.value, '');
        if (!r.plain) { err('PIN ห้ามเป็นเลขเรียงหรือเลขซ้ำ ลองใหม่'); t.value = ''; return draw(); }
        err(''); return setTimeout(() => show(2), 150);
      }
      if (!rules(sec).same) { err('PIN ไม่ตรงกัน เริ่มตั้งใหม่'); sec.querySelector('#su-pin').value = ''; t.value = ''; return setTimeout(() => show(1), 200); }
      err(''); setStep(wrap, 3); go.click();   // ส่งด้วยขั้นตอนเดิม (doSetup)
    });
    // เซิร์ฟเวอร์ปฏิเสธ (รหัสหมดอายุ ฯลฯ) → กลับขั้นที่ 1 ให้แก้
    const ob = new MutationObserver(() => { const e = sec.querySelector('#lg-err'); if (stage === 2 && e && e.textContent && !go.disabled) { sec.querySelector('#su-pin').value = ''; sec.querySelector('#su-pin2').value = ''; show(0); } });
    const e0 = sec.querySelector('#lg-err'); if (e0) ob.observe(e0, { childList: true, characterData: true, subtree: true });
    show(0);
  }

  /* ---------- สำเร็จ: หน้าพร้อมใช้งานสั้นๆ ก่อนเข้าระบบ ---------- */
  const baseDo = doSetup;
  doSetup = async function (btn) {   // eslint-disable-line no-global-assign
    await baseDo(btn);
    if (!S.me || !S.token) return;
    const o = document.createElement('div');
    o.className = 'shr-done';
    o.innerHTML = `<div class="shr-done-c"><span class="shr-ok">✓</span><b>พร้อมใช้งานแล้ว</b><small>ครั้งต่อไปใช้ชื่อผู้ใช้ + PIN นี้เข้าระบบ</small></div>`;
    document.body.appendChild(o);
    setTimeout(() => { o.classList.add('out'); setTimeout(() => o.remove(), 400); }, 1600);
  };
})();
