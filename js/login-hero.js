/* login-hero.js — หน้าตาหน้าเข้าสู่ระบบหลัก (index.html · ทุกคนเข้าจากหน้านี้ · 18 ธ.ค. 2569 · เจ้าของร้าน)
 * แต่งอย่างเดียว: ใส่ฝั่งภาพ (ทักทายตามเวลา · วันที่ · นาฬิกา) + ปุ่มแสดง/ซ่อน PIN รอบ .login-card เดิม
 * ไม่แตะ id / data-a / การเข้าระบบ (renderLogin · doLogin ใน app.js) · ปุ่มที่ไฟล์อื่นเติม (Owner ปลดล็อก · ติดตั้งแอป) ยังอยู่ในการ์ดเหมือนเดิม
 * มี 5 แบบ (data-lh): 1 Forest · 2 Café Cream · 3 Aurora · 4 Bauhaus · 5 Midnight — ดูตัวอย่างด้วย ?lh=1..5 · ค่าเริ่ม = DEFAULT
 * CSS: css/login-hero.css (โหลดจากไฟล์นี้ เฉพาะหน้า Sign in) */
(function () {
  'use strict';
  const CSS = 'css/login-hero.css?v=1.1.0';
  const DEFAULT = 1;
  const FULL = { 2: 1, 3: 1, 5: 1 };   // แบบพื้นหลังเต็มจอ (ลายอยู่หลังทั้งหน้า)
  let timer = 0;

  const ic = {
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l3 3 8-8"/><path d="M20 12v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9"/></svg>',
    chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
    eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
    eyeOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3l18 18"/><path d="M10.6 5.1A10.4 10.4 0 0 1 12 5c6.4 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.1M6.6 6.6C3.8 8.4 2 12 2 12s3.6 7 10 7c1.8 0 3.4-.5 4.8-1.3"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>'
  };

  // ลายทั้งหมดวาดเอง (นามธรรม) ไม่ใช่โลโก้หรือภาพของใคร
  const bean = (x, y, r, s) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><ellipse rx="14" ry="20" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M0-19c-7 9 7 21 0 38" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></g>`;
  const leaf = (x, y, r, s) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="M0 22C-16 6-10-16 0-24 10-16 16 6 0 22z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M0 20V-20" stroke="currentColor" stroke-width="1.6"/></g>`;
  const ART = {
    1: '<svg class="lh-art" viewBox="0 0 600 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
      '<g fill="none" stroke="rgba(255,255,255,.08)" stroke-width="1.2">' + [80, 140, 200, 260, 320, 380].map(r => `<circle cx="560" cy="120" r="${r}"/>`).join('') + '</g>' +
      '<circle cx="90" cy="700" r="180" fill="rgba(231,184,115,.08)"/><circle cx="520" cy="760" r="120" fill="rgba(255,255,255,.04)"/>' +
      '<g class="lh-steam" fill="none" stroke="rgba(246,239,228,.18)" stroke-width="2" stroke-linecap="round"><path d="M470 560c-28-34 28-58 0-96s28-62 0-100"/><path d="M510 580c-28-34 28-58 0-96s28-62 0-100"/><path d="M430 590c-22-28 22-46 0-76s22-50 0-80"/></g></svg>',
    2: '<svg class="lh-art" width="100%" height="100%" aria-hidden="true"><defs><pattern id="lhp2" width="180" height="180" patternUnits="userSpaceOnUse">' +
      `<g color="#8A5A3B" opacity=".24">${bean(30, 36, -24, .9)}${bean(126, 120, 32, .75)}</g><g color="#2E7A55" opacity=".22">${leaf(118, 34, 38, .8)}${leaf(38, 132, -30, .9)}</g>` +
      '<circle cx="84" cy="84" r="2.4" fill="#C98F55" opacity=".35"/><circle cx="160" cy="170" r="2" fill="#2E7A55" opacity=".3"/></pattern>' +
      '<radialGradient id="lhg2" cx="78%" cy="50%" r="55%"><stop offset="0" stop-color="#F6EFE4" stop-opacity=".95"/><stop offset=".6" stop-color="#F6EFE4" stop-opacity=".55"/><stop offset="1" stop-color="#F6EFE4" stop-opacity="0"/></radialGradient></defs>' +
      '<rect width="100%" height="100%" fill="url(#lhp2)"/><rect width="100%" height="100%" fill="url(#lhg2)"/></svg>',
    3: '<div class="lh-blob b1"></div><div class="lh-blob b2"></div><div class="lh-blob b3"></div><div class="lh-blob b4"></div>' +
      '<svg class="lh-art lh-grain" width="100%" height="100%" aria-hidden="true"><filter id="lhn3"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .5 0"/></filter><rect width="100%" height="100%" filter="url(#lhn3)" opacity=".09"/></svg>',
    4: '<svg class="lh-art" viewBox="0 0 600 800" preserveAspectRatio="xMidYMax slice" aria-hidden="true">' +
      '<defs><pattern id="lhs4" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="14" fill="#10241B"/></pattern>' +
      '<pattern id="lhd4" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="2.2" fill="#10241B" opacity=".55"/></pattern></defs>' +
      '<path d="M0 800V430a370 370 0 0 1 370 370z" fill="#17694A"/>' +
      '<rect x="300" y="470" width="300" height="330" fill="#E7B873"/>' +
      '<path d="M300 800a150 150 0 0 1 300 0z" fill="#C8553D"/>' +
      '<circle cx="470" cy="380" r="62" fill="#10241B"/>' +
      '<rect x="0" y="330" width="210" height="70" fill="url(#lhs4)" opacity=".85"/>' +
      '<rect x="380" y="560" width="170" height="110" fill="url(#lhd4)"/>' +
      '<path d="M560 230a40 40 0 1 1-80 0" fill="none" stroke="#C8553D" stroke-width="14"/>' +
      '<rect x="150" y="610" width="90" height="90" fill="#F6EFE4" transform="rotate(12 195 655)"/></svg>',
    5: '<svg class="lh-art" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
      '<defs><linearGradient id="lhg5" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#E7C27A"/><stop offset="1" stop-color="#A8783C"/></linearGradient>' +
      '<pattern id="lhd5" width="28" height="28" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.1" fill="#E7C27A" opacity=".16"/></pattern></defs>' +
      '<rect width="1440" height="900" fill="url(#lhd5)"/>' +
      '<g fill="none" stroke="url(#lhg5)" stroke-width="1.1" opacity=".55">' + [120, 190, 260, 330, 400, 470, 540].map(r => `<path d="M${180 - r} 900a${r} ${r} 0 0 1 ${2 * r} 0"/>`).join('') + '</g>' +
      '<g stroke="url(#lhg5)" stroke-width="1" opacity=".35">' + Array.from({ length: 13 }, (_, i) => { const a = Math.PI * (i / 12); return `<line x1="180" y1="900" x2="${(180 + Math.cos(Math.PI - a) * 640).toFixed(0)}" y2="${(900 - Math.sin(a) * 640).toFixed(0)}"/>`; }).join('') + '</g>' +
      '<g fill="none" stroke="url(#lhg5)" stroke-width="1.2" opacity=".45"><circle cx="1290" cy="130" r="70"/><circle cx="1290" cy="130" r="96" stroke-dasharray="2 8"/><path d="M1180 130h220M1290 20v220"/></g></svg>'
  };

  function variant() {
    const m = /[?&]lh=([1-5])\b/.exec(location.search);
    return m ? +m[1] : DEFAULT;
  }
  function hello(h) { return h >= 5 && h < 12 ? 'สวัสดีตอนเช้า' : h >= 12 && h < 17 ? 'สวัสดีตอนบ่าย' : h >= 17 && h < 21 ? 'สวัสดีตอนเย็น' : 'สวัสดีตอนค่ำ'; }
  function tick(side) {
    if (!side.isConnected) { clearInterval(timer); timer = 0; return; }
    const d = new Date();
    const q = s => side.querySelector(s);
    q('.lh-hello').textContent = hello(d.getHours());
    try { q('.lh-date').textContent = d.toLocaleDateString('th-TH', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { /* */ }
    q('.lh-time').innerHTML = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') + '<small>น.</small>';
  }
  function loadCss() {
    if (document.querySelector('link[data-login-hero]')) return;
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = CSS; l.setAttribute('data-login-hero', '');
    document.head.appendChild(l);
  }
  function pinToggle(card) {
    const pin = card.querySelector('#lg-pin');
    if (!pin || pin.parentElement.classList.contains('lh-pinwrap')) return;
    const wrap = document.createElement('div'); wrap.className = 'lh-pinwrap';
    pin.parentNode.insertBefore(wrap, pin); wrap.appendChild(pin);
    const b = document.createElement('button'); b.type = 'button'; b.className = 'lh-eye'; b.setAttribute('aria-label', 'แสดง PIN'); b.innerHTML = ic.eye;
    b.addEventListener('click', e => {
      e.preventDefault(); e.stopPropagation();
      const show = pin.type === 'password'; pin.type = show ? 'text' : 'password';
      b.innerHTML = show ? ic.eyeOff : ic.eye; b.setAttribute('aria-label', show ? 'ซ่อน PIN' : 'แสดง PIN'); pin.focus();
    });
    wrap.appendChild(b);
  }
  function decorate() {
    const card = document.querySelector('#root section.login > .login-card');
    if (!card) return;
    const sec = card.parentElement;
    if (!sec.classList.contains('lh')) {
      loadCss();
      const v = variant();
      sec.classList.add('lh'); sec.dataset.lh = String(v);
      if (FULL[v]) { const bg = document.createElement('div'); bg.className = 'lh-bg'; bg.setAttribute('aria-hidden', 'true'); bg.innerHTML = ART[v]; sec.insertBefore(bg, card); }
      const side = document.createElement('aside'); side.className = 'lh-side'; side.setAttribute('aria-hidden', 'true');
      side.innerHTML = (FULL[v] ? '' : ART[v]) +
        '<div class="lh-top"><span class="lh-eyebrow"><i></i>Back Office</span><h1 class="lh-hello"></h1><p class="lh-date"></p><p class="lh-time"></p></div>' +
        '<div class="lh-bottom"><p class="lh-lead">ทุกคนในทีมเข้าระบบที่นี่ที่เดียว<br>ระบบจะพาไปหน้าของคุณตามตำแหน่งที่ได้รับ</p>' +
        `<ul class="lh-chips"><li>${ic.clock}ลงเวลา · ตารางงาน</li><li>${ic.check}คำขอ · อนุมัติ</li><li>${ic.chart}การเงิน · รายงาน</li></ul></div>`;
      const main = document.createElement('div'); main.className = 'lh-main';
      sec.insertBefore(side, card); sec.insertBefore(main, card); main.appendChild(card);
      const help = document.createElement('p'); help.className = 'lh-help'; help.textContent = 'ลืม PIN หรือเข้าไม่ได้ ติดต่อ Owner / Admin เพื่อรีเซ็ตรหัส';
      const foot = document.createElement('p'); foot.className = 'lh-foot';
      foot.textContent = ((card.querySelector('.brand b') || {}).textContent || 'Store Operations & Workforce') + ' · ' + (new Date().getFullYear() + 543);
      main.appendChild(help); main.appendChild(foot);
      tick(side); clearInterval(timer); timer = setInterval(() => tick(side), 15000);
    }
    const h2 = card.querySelector('h2');
    if (h2 && !card.querySelector('.lh-sub')) { const p = document.createElement('p'); p.className = 'lh-sub'; p.textContent = 'เข้าสู่ระบบด้วยชื่อผู้ใช้และ PIN 6 หลัก'; h2.after(p); }
    pinToggle(card);
  }
  const start = () => { const root = document.getElementById('root'); decorate(); if (root) new MutationObserver(decorate).observe(root, { childList: true, subtree: true }); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
