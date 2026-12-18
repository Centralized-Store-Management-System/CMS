/* login-hero.js — หน้าตาหน้าเข้าสู่ระบบหลัก (index.html · ทุกคนเข้าจากหน้านี้ · 18 ธ.ค. 2569 · เจ้าของร้าน)
 * แต่งอย่างเดียว: ใส่ฝั่งภาพ (ทักทายตามเวลา · วันที่ · นาฬิกา) + ปุ่มแสดง/ซ่อน PIN รอบ .login-card เดิม
 * ไม่แตะ id / data-a / การเข้าระบบ (renderLogin · doLogin ใน app.js) · ปุ่มที่ไฟล์อื่นเติม (Owner ปลดล็อก · ติดตั้งแอป) ยังอยู่ในการ์ดเหมือนเดิม
 * แบบ (data-lh): 1 Forest · 2 Café Cream · 3 Aurora · 4 Bauhaus · 5 Midnight · 6 Minimal · 7 Thai Gold · 8 Pastel · 9 Latte · 10 Botanical
 * ดูตัวอย่างด้วย ?lh=1..10 · ค่าเริ่ม = DEFAULT
 * CSS: css/login-hero.css (โหลดจากไฟล์นี้ เฉพาะหน้า Sign in) */
(function () {
  'use strict';
  const CSS = 'css/login-hero.css?v=1.3.0';
  const DEFAULT = 1;
  const FULL = { 2: 1, 3: 1, 5: 1, 6: 1, 7: 1, 8: 1, 9: 1, 10: 1 };   // แบบพื้นหลังเต็มจอ (ลายอยู่หลังทั้งหน้า)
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
    1: (() => {   // ถ้วยกาแฟมุมบน (ลาเต้อาร์ต) + เมล็ด + ใบ · แสงเงานุ่ม (วาดเอง)
      const bean = (x, y, r, s) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})" filter="url(#lh1sh)"><ellipse rx="22" ry="31" fill="url(#lh1bean)"/>` +
        '<path d="M2-29C-12-12 14 8-2 29" fill="none" stroke="#2A160C" stroke-width="4.5" stroke-linecap="round"/><ellipse cx="-8" cy="-12" rx="6" ry="11" fill="#fff" opacity=".12"/></g>';
      const leaf = (x, y, r, s) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="M0 0C38-46 128-52 196 0 128 52 38 46 0 0z" fill="url(#lh1leaf)"/>` +
        '<path d="M6 0C70-4 130-2 190 0" fill="none" stroke="#9FD9B6" stroke-opacity=".45" stroke-width="2"/>' +
        [50, 90, 130].map(t => `<path d="M${t} 0q16-12 34-20M${t} 0q16 12 34 20" fill="none" stroke="#9FD9B6" stroke-opacity=".28" stroke-width="1.6"/>`).join('') + '</g>';
      // ลายลาเต้แบบทิวลิป: ก้อนนมซ้อน 3 ชั้น + หัวใจบน + เส้นลากผ่าน
      const tul = '<path d="M-62 34C-62 -6 62 -6 62 34C62 62 -62 62 -62 34z"/><path d="M-50 -8C-50 -42 50 -42 50 -8C50 16 -50 16 -50 -8z"/><path d="M-36 -46C-36 -72 36 -72 36 -46C36 -28 -36 -28 -36 -46z"/>' +
        '<path d="M0 -70C-14 -96 -40 -84 -30 -66 -24 -56 -8 -50 0 -42 8 -50 24 -56 30 -66 40 -84 14 -96 0 -70z"/>';
      return '<svg class="lh-art lh-art1" viewBox="0 0 600 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>' +
        '<radialGradient id="lh1glow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#F6E3C2" stop-opacity=".22"/><stop offset="1" stop-color="#F6E3C2" stop-opacity="0"/></radialGradient>' +
        '<radialGradient id="lh1sauc" cx="40%" cy="35%" r="75%"><stop offset="0" stop-color="#FFFDF8"/><stop offset=".7" stop-color="#EDE3D3"/><stop offset="1" stop-color="#CDBFA9"/></radialGradient>' +
        '<radialGradient id="lh1cup" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#E6DACA"/></radialGradient>' +
        '<radialGradient id="lh1cof" cx="45%" cy="40%" r="65%"><stop offset="0" stop-color="#B07A4C"/><stop offset=".55" stop-color="#7A4A2A"/><stop offset="1" stop-color="#4A2A17"/></radialGradient>' +
        '<linearGradient id="lh1bean" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8A5634"/><stop offset="1" stop-color="#3E2314"/></linearGradient>' +
        '<linearGradient id="lh1leaf" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2F9C68"/><stop offset="1" stop-color="#16583F"/></linearGradient>' +
        '<filter id="lh1sh" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="6" dy="14" stdDeviation="10" flood-color="#021A12" flood-opacity=".45"/></filter>' +
        '<filter id="lh1big" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="14" dy="30" stdDeviation="22" flood-color="#021A12" flood-opacity=".5"/></filter>' +
        '<filter id="lh1blur"><feGaussianBlur stdDeviation="7"/></filter>' +
        '<filter id="lh1n"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .55 0"/></filter>' +
        '</defs>' +
        '<circle cx="470" cy="430" r="260" fill="url(#lh1glow)"/>' +
        '<g transform="translate(425 445) scale(.9) translate(-470 -430)">' + leaf(380, 560, 28, .9) + leaf(560, 300, -128, .75) +
        '<g filter="url(#lh1big)"><circle cx="470" cy="430" r="168" fill="url(#lh1sauc)"/></g>' +
        '<circle cx="470" cy="430" r="150" fill="none" stroke="#D8CAB5" stroke-width="2" opacity=".8"/>' +
        '<path d="M590 370c34-8 58 14 56 44s-30 46-62 36" fill="none" stroke="url(#lh1cup)" stroke-width="20" stroke-linecap="round" filter="url(#lh1sh)"/>' +
        '<g filter="url(#lh1sh)"><circle cx="470" cy="420" r="118" fill="url(#lh1cup)"/></g>' +
        '<circle cx="470" cy="420" r="100" fill="url(#lh1cof)"/>' +
        '<circle cx="470" cy="420" r="100" fill="none" stroke="#3A2010" stroke-opacity=".35" stroke-width="3"/>' +
        `<g transform="translate(470 432) rotate(-14)"><g fill="#F6E9D6" opacity=".95">${tul}</g><path d="M0 -40V74" stroke="#9A6A44" stroke-width="3" stroke-linecap="round" opacity=".55"/><path d="M-60 34C-30 22 30 22 60 34" fill="none" stroke="#C49A72" stroke-width="2" opacity=".5"/><path d="M-48 -8C-24 -18 24 -18 48 -8" fill="none" stroke="#C49A72" stroke-width="2" opacity=".5"/></g>` +
        '<ellipse cx="438" cy="370" rx="40" ry="16" fill="#fff" opacity=".1" transform="rotate(-30 438 370)"/>' +
        '<g class="lh-steam" fill="none" stroke="#FFF6E8" stroke-linecap="round" filter="url(#lh1blur)" opacity=".38"><path d="M440 250c-30-40 30-70 0-120s30-80 0-120" stroke-width="16"/><path d="M500 260c-26-36 26-62 0-104s26-70 0-104" stroke-width="12"/></g></g>' +
        bean(560, 660, -30, .95) + bean(505, 712, 25, .8) + bean(320, 300, 40, .7) +
        '<rect width="600" height="800" filter="url(#lh1n)" opacity=".07"/></svg>';
    })(),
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
      '<g fill="none" stroke="url(#lhg5)" stroke-width="1.2" opacity=".45"><circle cx="1290" cy="130" r="70"/><circle cx="1290" cy="130" r="96" stroke-dasharray="2 8"/><path d="M1180 130h220M1290 20v220"/></g></svg>',
    6: '<svg class="lh-art" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
      '<g stroke="#10241B" stroke-opacity=".07">' + Array.from({ length: 12 }, (_, i) => `<line x1="${120 * i + 60}" y1="0" x2="${120 * i + 60}" y2="900"/>`).join('') + '</g>' +
      '<line x1="72" y1="0" x2="72" y2="900" stroke="#17694A" stroke-width="3"/><circle cx="72" cy="610" r="9" fill="#17694A"/>' +
      '<text x="1420" y="880" text-anchor="end" font-family="Prompt,sans-serif" font-weight="600" font-size="260" fill="#10241B" fill-opacity=".035">S·O·W</text></svg>',
    7: (() => {   // ลายประจำยาม (ดอกสี่กลีบ) วาดเรขาคณิตเอง
      const m = '<g fill="none" stroke="#D9B36C" stroke-width="1.3"><path d="M40 8C52 22 52 30 40 40 28 30 28 22 40 8zM72 40C58 52 50 52 40 40 50 28 58 28 72 40zM40 72C28 58 28 50 40 40 52 50 52 58 40 72zM8 40C22 28 30 28 40 40 30 52 22 52 8 40z"/><circle cx="40" cy="40" r="4.5" fill="#D9B36C" stroke="none"/><path d="M0 0l10 10M80 0L70 10M0 80l10-10M80 80L70 70" stroke-opacity=".6"/></g>';
      return '<svg class="lh-art" width="100%" height="100%" aria-hidden="true"><defs><pattern id="lhp7" width="80" height="80" patternUnits="userSpaceOnUse">' + m + '</pattern>' +
        '<linearGradient id="lhf7" x1="0" x2="1"><stop offset="0" stop-color="#0B3D2C" stop-opacity=".1"/><stop offset=".45" stop-color="#0B3D2C" stop-opacity=".55"/><stop offset=".62" stop-color="#0B3D2C" stop-opacity=".92"/></linearGradient></defs>' +
        '<rect width="100%" height="100%" fill="url(#lhp7)" opacity=".38"/><rect width="100%" height="100%" fill="url(#lhf7)"/></svg>';
    })(),
    8: '<div class="lh-blob p1"></div><div class="lh-blob p2"></div><div class="lh-blob p3"></div><div class="lh-blob p4"></div>' +
      '<svg class="lh-art" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g fill="none" stroke="#17694A" stroke-opacity=".25" stroke-width="2" stroke-linecap="round">' +
      '<path d="M600 560q40-40 80 0t80 0 80 0"/><circle cx="780" cy="90" r="16"/><path d="M1300 780l24-24 24 24 24-24"/><path d="M560 820h60M590 790v60"/></g>' +
      '<g fill="#E7B873" fill-opacity=".5"><circle cx="700" cy="260" r="6"/><circle cx="1180" cy="150" r="5"/><circle cx="720" cy="760" r="7"/></g></svg>',
    9: '<svg class="lh-art" viewBox="0 0 1440 900" preserveAspectRatio="none" aria-hidden="true">' +
      '<path d="M0 520C240 460 420 600 720 560S1200 440 1440 500V900H0z" fill="#E9D8C0"/>' +
      '<path d="M0 610C260 560 480 690 760 640S1220 540 1440 600V900H0z" fill="#C9A27C"/>' +
      '<path d="M0 700C300 650 520 770 820 720S1240 640 1440 690V900H0z" fill="#8A5A3B"/>' +
      '<path d="M0 790C320 750 560 850 860 810S1260 740 1440 780V900H0z" fill="#4A2E1F"/>' +
      '<path class="lh-steam" d="M0 520C240 460 420 600 720 560S1200 440 1440 500" fill="none" stroke="#FFF8EE" stroke-width="3" stroke-opacity=".7"/></svg>',
    10: (() => {   // ใบไม้ลายเส้นขนาดใหญ่ (นามธรรม)
      const lf = (x, y, r, s, o) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})" opacity="${o}"><path d="M0 0C60-40 170-40 240 0 170 40 60 40 0 0z" fill="#2E6B4C" fill-opacity=".12" stroke="#2E6B4C" stroke-width="1.6"/><path d="M0 0H232" stroke="#2E6B4C" stroke-width="1.4"/>` +
        [40, 80, 120, 160, 200].map(t => `<path d="M${t} 0q12-${16 - t / 20} 30-${24 - t / 14}M${t} 0q12 ${16 - t / 20} 30 ${24 - t / 14}" fill="none" stroke="#2E6B4C" stroke-width="1.2"/>`).join('') + '</g>';
      return '<svg class="lh-art" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
        lf(-120, 960, -66, 1.25, .85) + lf(-60, 960, -36, 1, .75) + lf(-100, 900, -86, .9, .65) + lf(1480, 40, 128, 1.7, .75) + lf(1460, -10, 152, 1.3, .6) +
        '<circle cx="1200" cy="760" r="120" fill="#E7B873" fill-opacity=".18"/></svg>';
    })()
  };

  function variant() {
    const m = /[?&]lh=(10|[1-9])\b/.exec(location.search);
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
