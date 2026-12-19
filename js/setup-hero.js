/* setup-hero.js — หน้าตั้ง PIN ครั้งแรก (พนักงาน / Controller ใหม่) · เจ้าของร้านเลือก 19 ธ.ค. 2569
 *  รุ่น 2 (19 ธ.ค. 2569 ค่ำ · เจ้าของร้าน): ทุกอุปกรณ์ใช้ขั้นตอนเดียวกัน — ต่างกันแค่การจัดวาง
 *    คอม (เมาส์ + จอกว้าง ≥ 900) = ภาพครึ่งจอซ้าย + การ์ดขวา · มือถือ / ไอแพด = การ์ดรูปด้านบน + การ์ดฟอร์มด้านล่าง
 *    ขั้น 1 ยืนยันตัวตน (ชื่อผู้ใช้ + รหัสเปิดใช้งาน 6 ช่อง) → ขั้น 2 ตั้ง PIN 6 ช่อง + ใส่อีกครั้ง 6 ช่อง + ติ๊กกติกาทันที → ขั้น 3 พร้อมใช้
 *    ช่องตัวเลขเป็นกล่อง 6 ช่อง (พิมพ์ / วาง / เติมรหัสจาก SMS ได้ · มือถือขึ้นแป้นตัวเลขของเครื่อง) · ปุ่มดูตัวเลข · ใส่ครบแล้วข้ามช่องให้เอง
 *    ป้ายบนภาพ = "Log in & Password Management" ทุกแอป
 *  แต่งอย่างเดียว: ห่อ renderSetup / doSetup เดิมใน app.js — ช่อง #su-code #su-setup #su-pin #su-pin2 และปุ่ม data-a="doSetup" ยังเป็นตัวเดิม
 *  (การตรวจรหัส · ตั้ง PIN · กติกาเลขเรียง/ซ้ำ ตัดสินที่เซิร์ฟเวอร์เหมือนเดิม) · รูปวาดเอง ไม่ใช่โลโก้ของใคร */
(function () {
  'use strict';
  if (typeof renderSetup !== 'function' || typeof doSetup !== 'function') return;
  const CSS = 'css/setup-hero.css?v=2.0.1';
  if (!document.querySelector('link[data-setup-hero]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = CSS; l.dataset.setupHero = '1'; document.head.appendChild(l); }

  const BADGE = 'Log in & Password Management';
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
  const wide = () => matchMedia('(pointer:fine)').matches && innerWidth >= 900;
  const esc2 = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /** กติกา PIN (ตรงกับเซิร์ฟเวอร์ · แสดงผลอย่างเดียว) */
  function pinRules(p, p2) {
    const seq = '0123456789', rev = '9876543210';
    return { six: /^\d{6}$/.test(p), plain: /^\d{6}$/.test(p) && !/^(\d)\1{5}$/.test(p) && !seq.includes(p) && !rev.includes(p), same: /^\d{6}$/.test(p) && p === p2 };
  }
  window.SETUP_HERO = { pinRules, WELCOME, ART, BADGE };

  /** กล่องตัวเลข 6 ช่อง: ใช้ช่องเดิม (โปร่งใส ทับกล่อง) → พิมพ์ / วาง / เติมรหัสอัตโนมัติ / แป้นตัวเลขของเครื่องใช้ได้ครบ */
  function boxes(input, secret) {
    const row = document.createElement('div');
    row.className = 'shr-otp' + (secret ? ' secret' : '');
    row.innerHTML = '<span></span>'.repeat(6);
    input.parentNode.insertBefore(row, input);
    row.appendChild(input);
    input.classList.add('shr-otp-in');
    input.setAttribute('maxlength', '6'); input.setAttribute('inputmode', 'numeric'); input.setAttribute('pattern', '[0-9]*');
    const draw = () => {
      const v = input.value, show = !secret || row.closest('.shr').classList.contains('shr-show');
      row.querySelectorAll('span').forEach((s, i) => {
        s.textContent = i < v.length ? (show ? v[i] : '•') : '';
        s.classList.toggle('f', i < v.length);
        s.classList.toggle('cur', document.activeElement === input && i === Math.min(v.length, 5));
      });
    };
    input.addEventListener('input', () => { const c = input.value.replace(/\D/g, '').slice(0, 6); if (c !== input.value) input.value = c; draw(); });
    input.addEventListener('focus', draw); input.addEventListener('blur', draw);
    input._shrDraw = draw; draw();
    return row;
  }

  const base = renderSetup;
  renderSetup = function (code, setup, msg) {   // eslint-disable-line no-global-assign
    base(code, setup, msg);
    const sec = document.querySelector('#root > section.login');
    if (!sec || sec.dataset.shr) return;
    sec.dataset.shr = '1';
    const w = pick(WELCOME), art = pick(Object.keys(ART)), pc = wide();
    const wrap = document.createElement('div');
    wrap.className = 'shr ' + (pc ? 'shr-pc' : 'shr-mob');
    wrap.innerHTML = `<div class="shr-hero" style="background:${ART[art][0]};--shr-c:${ART[art][1]}">${artSvg(art, true)}<div class="shr-hw"><span class="shr-badge">${esc2(BADGE)}</span><b>${esc2(w[0])}</b><small>${esc2(w[1])}</small></div></div>`
      + `<div class="shr-body"><ol class="shr-steps"><li data-s="1">ยืนยันตัวตน</li><li data-s="2">ตั้ง PIN</li><li data-s="3">พร้อมใช้</li></ol></div>`;
    sec.parentNode.insertBefore(wrap, sec);
    wrap.querySelector('.shr-body').appendChild(sec);
    sec.classList.add('shr-card');
    build(sec, wrap);
  };

  function build(sec, wrap) {
    const $s = q => sec.querySelector(q);
    const [code, setup, pin, pin2] = ['#su-code', '#su-setup', '#su-pin', '#su-pin2'].map($s);
    const go = $s('[data-a="doSetup"]'), back = $s('[data-a="backLogin"]'), err = $s('#lg-err'), note = $s('.note');
    const h2 = $s('h2'), desc = $s('h2 + p');
    const f = el => el.closest('.field');
    // หัวข้อ + ป้ายช่อง
    h2.insertAdjacentHTML('afterend', '<p class="shr-sub"></p>');
    const sub = $s('.shr-sub');
    if (desc) desc.classList.add('shr-hide');
    f(setup).querySelector('label').textContent = 'รหัสเปิดใช้งาน 6 หลัก';
    f(pin).querySelector('label').textContent = 'PIN ใหม่';
    f(pin2).querySelector('label').textContent = 'ใส่อีกครั้ง';
    boxes(setup, false); boxes(pin, true); boxes(pin2, true);
    f(pin).querySelector('label').insertAdjacentHTML('beforeend', '<button type="button" class="shr-eye" data-shr="eye" aria-pressed="false">แสดงตัวเลข</button>');
    f(pin2).insertAdjacentHTML('beforeend', '<ul class="shr-rules"><li data-r="six">ครบ 6 หลัก</li><li data-r="plain">ไม่ใช่เลขเรียง/ซ้ำ</li><li data-r="same">ตรงกันทั้ง 2 ช่อง</li></ul>');
    // ปุ่มขั้น 1 + ลิงก์ย้อนขั้น 2
    go.insertAdjacentHTML('beforebegin', '<button type="button" class="btn primary big" data-shr="next">ถัดไป</button>');
    const next = $s('[data-shr="next"]');
    back.insertAdjacentHTML('beforebegin', '<button type="button" class="btn shr-link" data-shr="prev">‹ แก้ชื่อผู้ใช้ / รหัสเปิดใช้งาน</button>');
    const prev = $s('[data-shr="prev"]');
    const idOk = () => !!code.value.trim() && /^\d{6}$/.test(setup.value);
    let stage = 1;
    const hide = (el, h) => el && el.classList.toggle('shr-hide', h);
    const setStep = n => wrap.querySelectorAll('.shr-steps li').forEach(li => { const s = +li.dataset.s; li.classList.toggle('on', s === n); li.classList.toggle('done', s < n); });
    const rules = () => {
      const r = pinRules(pin.value, pin2.value);
      sec.querySelectorAll('.shr-rules li').forEach(li => li.classList.toggle('ok', !!r[li.dataset.r]));
      go.disabled = !(r.six && r.plain && r.same);
      return r;
    };
    const show = s => {
      stage = s;
      h2.textContent = s === 1 ? 'ยืนยันตัวตน' : 'ตั้ง PIN 6 หลักของคุณ';
      sub.textContent = s === 1 ? 'ใช้ชื่อผู้ใช้ และรหัสเปิดใช้งาน 6 หลักที่ได้จาก HR / Owner' : 'PIN ใช้เข้าระบบทุกแอป ทั้งหลังร้านและลงเวลา — มีแค่คุณที่รู้';
      [f(code), f(setup), next, note].forEach(el => hide(el, s !== 1));
      [f(pin), f(pin2), go, prev].forEach(el => hide(el, s !== 2));
      hide(back, s !== 1);
      setStep(s); rules(); next.disabled = !idOk();
      if (wide() || s === 2) setTimeout(() => (s === 1 ? (code.value ? setup : code) : pin).focus({ preventScroll: true }), 30);
    };
    const toPin = () => { if (!idOk()) { err.textContent = 'ใส่ชื่อผู้ใช้ และรหัสเปิดใช้งาน 6 หลัก'; return; } err.textContent = ''; show(2); };
    sec.addEventListener('input', e => {
      if (stage === 1) { next.disabled = !idOk(); if (e.target === setup && idOk() && err.textContent) err.textContent = ''; return; }
      const r = rules();
      if (e.target === pin && r.plain) pin2.focus();                 // ครบและใช้ได้ → ไปช่องใส่อีกครั้ง
      if (e.target === pin && pin.value.length === 6 && !r.plain) err.textContent = 'PIN ห้ามเป็นเลขเรียงหรือเลขซ้ำ';
      else if (e.target === pin2 && pin2.value.length === 6 && !r.same) { err.textContent = 'PIN 2 ช่องไม่ตรงกัน'; const row = pin2.parentNode; row.classList.add('shake'); setTimeout(() => row.classList.remove('shake'), 450); }
      else if (err.textContent && !/หมดอายุ|ไม่ถูกต้อง/.test(err.textContent)) err.textContent = '';
    });
    sec.addEventListener('keydown', e => {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      if (stage === 1) toPin(); else if (!go.disabled) go.click();
    });
    sec.addEventListener('click', e => {
      const b = e.target.closest('[data-shr]'); if (!b) return;
      if (b.dataset.shr === 'next') toPin();
      else if (b.dataset.shr === 'prev') { err.textContent = ''; show(1); }
      else if (b.dataset.shr === 'eye') {
        const on = !wrap.classList.contains('shr-show');
        wrap.classList.toggle('shr-show', on); b.setAttribute('aria-pressed', on); b.textContent = on ? 'ซ่อนตัวเลข' : 'แสดงตัวเลข';
        [pin, pin2].forEach(i => i._shrDraw());
      }
    });
    // เซิร์ฟเวอร์ปฏิเสธ: เรื่อง PIN = อยู่ขั้น 2 ล้างช่อง · อื่นๆ (รหัสหมดอายุ / ชื่อผู้ใช้) = กลับขั้น 1
    new MutationObserver(() => {
      if (stage !== 2 || !err.textContent || go.dataset.shrBusy !== '1') return;
      go.dataset.shrBusy = '';
      pin.value = ''; pin2.value = ''; [pin, pin2].forEach(i => i._shrDraw());
      if (/PIN/.test(err.textContent) && !/รหัสเปิดใช้งาน/.test(err.textContent)) { rules(); pin.focus(); return; }
      const m = err.textContent; setup.value = ''; setup._shrDraw(); show(1); err.textContent = m;
    }).observe(err, { childList: true, characterData: true, subtree: true });
    go.addEventListener('click', () => { go.dataset.shrBusy = '1'; setStep(3); }, true);
    show(code.value && /^\d{6}$/.test(setup.value) ? 2 : 1);
  }

  /* ---------- สำเร็จ: หน้าพร้อมใช้งานสั้นๆ ก่อนเข้าระบบ ---------- */
  const baseDo = doSetup;
  doSetup = async function (btn) {   // eslint-disable-line no-global-assign
    await baseDo(btn);
    if (!S.me || !S.token) { const sp = document.querySelector('.shr-steps li[data-s="3"]'); if (sp && sp.classList.contains('on')) { sp.classList.remove('on'); document.querySelector('.shr-steps li[data-s="2"]')?.classList.add('on'); } return; }
    const o = document.createElement('div');
    o.className = 'shr-done';
    o.innerHTML = `<div class="shr-done-c"><span class="shr-ok">✓</span><b>พร้อมใช้งานแล้ว</b><small>ครั้งต่อไปใช้ชื่อผู้ใช้ + PIN นี้เข้าระบบ</small></div>`;
    document.body.appendChild(o);
    setTimeout(() => { o.classList.add('out'); setTimeout(() => o.remove(), 400); }, 1600);
  };
})();
