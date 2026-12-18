/* login-hero.js — หน้าตาหน้าเข้าสู่ระบบหลัก (index.html · ทุกคนเข้าจากหน้านี้ · 18 ธ.ค. 2569 · เจ้าของร้าน)
 * แต่งอย่างเดียว: ใส่ฝั่งภาพ (ทักทายตามเวลา · วันที่ · นาฬิกา) + ปุ่มแสดง/ซ่อน PIN รอบ .login-card เดิม
 * ไม่แตะ id / data-a / การเข้าระบบ (renderLogin · doLogin ใน app.js) · ปุ่มที่ไฟล์อื่นเติม (Owner ปลดล็อก · ติดตั้งแอป) ยังอยู่ในการ์ดเหมือนเดิม
 * แบบ (data-lh): 1 Forest · 2 Café Cream · 3 Aurora · 4 Bauhaus · 5 Midnight · 6 Minimal · 7 Thai Gold · 8 Pastel · 9 Latte · 10 Botanical
 * 11–15 = เลย์เอาต์เดียวกับแบบ 1 แต่ภาพต่างกัน: 11 Iced Latte · 12 Coffee Branch · 13 Take Away · 14 Sunrise · 15 Café Front
 * 16–20 = หน้าร้านแบบต่างๆ: 16 Corner Café · 17 Isometric · 18 Coffee Cart · 19 Shophouse · 20 Night Café
 * ดูตัวอย่างด้วย ?lh=1..20 · ค่าเริ่ม = DEFAULT
 * CSS: css/login-hero.css (โหลดจากไฟล์นี้ เฉพาะหน้า Sign in) */
(function () {
  'use strict';
  const CSS = 'css/login-hero.css?v=1.5.0';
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

  // ===== 11–15: ภาพประกอบบนพื้นเขียวแบบ 1 (จุดกึ่งกลางภาพ ≈ 425,445 ใน 600×800 · หลบตัวหนังสือฝั่งซ้าย) =====
  const D = '<filter id="lhxsh" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="8" dy="18" stdDeviation="14" flood-color="#021A12" flood-opacity=".45"/></filter>' +
    '<filter id="lhxbl"><feGaussianBlur stdDeviation="7"/></filter>' +
    '<filter id="lhxn"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .55 0"/></filter>' +
    '<radialGradient id="lhxglow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#F6E3C2" stop-opacity=".22"/><stop offset="1" stop-color="#F6E3C2" stop-opacity="0"/></radialGradient>' +
    '<linearGradient id="lhxbean" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8A5634"/><stop offset="1" stop-color="#3E2314"/></linearGradient>' +
    '<linearGradient id="lhxleaf" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2F9C68"/><stop offset="1" stop-color="#16583F"/></linearGradient>';
  const wrap = (defs, body) => '<svg class="lh-art lh-art1" viewBox="0 0 600 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>' + D + defs + '</defs>' +
    '<circle cx="425" cy="445" r="250" fill="url(#lhxglow)"/>' + body + '<rect width="600" height="800" filter="url(#lhxn)" opacity=".07"/></svg>';
  const xbean = (x, y, r, s) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})" filter="url(#lhxsh)"><ellipse rx="22" ry="31" fill="url(#lhxbean)"/><path d="M2-29C-12-12 14 8-2 29" fill="none" stroke="#2A160C" stroke-width="4.5" stroke-linecap="round"/><ellipse cx="-8" cy="-12" rx="6" ry="11" fill="#fff" opacity=".12"/></g>`;
  const xleaf = (x, y, r, s) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="M0 0C38-46 128-52 196 0 128 52 38 46 0 0z" fill="url(#lhxleaf)"/><path d="M6 0C70-4 130-2 190 0" fill="none" stroke="#9FD9B6" stroke-opacity=".45" stroke-width="2"/>` +
    [50, 90, 130].map(t => `<path d="M${t} 0q16-12 34-20M${t} 0q16 12 34 20" fill="none" stroke="#9FD9B6" stroke-opacity=".28" stroke-width="1.6"/>`).join('') + '</g>';
  const steam = (x, y) => `<g class="lh-steam" fill="none" stroke="#FFF6E8" stroke-linecap="round" filter="url(#lhxbl)" opacity=".36"><path d="M${x - 24} ${y}c-30-40 30-70 0-120s30-80 0-120" stroke-width="15"/><path d="M${x + 26} ${y + 8}c-26-36 26-62 0-104s26-70 0-104" stroke-width="11"/></g>`;

  ART[11] = wrap(   // ลาเต้เย็นในแก้ว
    '<linearGradient id="lh11g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7ECDD"/><stop offset=".38" stop-color="#E6CBA8"/><stop offset=".55" stop-color="#9B6438"/><stop offset="1" stop-color="#5A3119"/></linearGradient>' +
    '<linearGradient id="lh11gl" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".2" stop-color="#fff" stop-opacity=".05"/><stop offset=".85" stop-color="#fff" stop-opacity=".02"/><stop offset="1" stop-color="#fff" stop-opacity=".25"/></linearGradient>',
    xleaf(470, 650, -20, .9) +
    '<ellipse cx="425" cy="650" rx="128" ry="26" fill="#0A2E21" opacity=".55" filter="url(#lhxbl)"/>' +
    '<ellipse cx="425" cy="640" rx="118" ry="22" fill="#E9DDCB"/><ellipse cx="425" cy="636" rx="104" ry="17" fill="#F7F0E5"/>' +
    '<path d="M640 0" />' +
    '<g filter="url(#lhxsh)"><path d="M335 250L355 630Q357 640 368 640H482Q493 640 495 630L515 250z" fill="url(#lh11g)"/></g>' +
    '<path d="M350 330C380 345 410 320 440 335S495 330 505 340" fill="none" stroke="#FFF7EC" stroke-width="5" opacity=".6"/>' +
    '<g fill="#fff" fill-opacity=".38" stroke="#fff" stroke-opacity=".7" stroke-width="2">' +
    '<rect x="362" y="262" width="58" height="54" rx="10" transform="rotate(-12 391 289)"/><rect x="428" y="270" width="56" height="52" rx="10" transform="rotate(14 456 296)"/><rect x="392" y="318" width="54" height="50" rx="10" transform="rotate(6 419 343)"/></g>' +
    '<path d="M462 120L438 440" stroke="#F3E7D4" stroke-width="16" stroke-linecap="round"/><path d="M462 120L438 440" stroke="#2F9C68" stroke-width="16" stroke-dasharray="14 18" stroke-linecap="butt" opacity=".9"/>' +
    '<path d="M335 250L355 630Q357 640 368 640H482Q493 640 495 630L515 250z" fill="url(#lh11gl)" stroke="#fff" stroke-opacity=".55" stroke-width="3"/>' +
    '<ellipse cx="425" cy="250" rx="90" ry="12" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="3"/>' +
    '<g fill="#fff" opacity=".55">' + [[360, 420, 4], [372, 470, 3], [494, 440, 3.5], [486, 520, 4], [366, 560, 3], [500, 360, 3]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('') + '</g>' +
    xbean(560, 700, -30, .9) + xbean(560, 160, 40, .7));

  ART[12] = (() => {   // กิ่งกาแฟ + ผลเชอร์รี่
    const ch = (x, y, r) => `<g filter="url(#lhxsh)"><circle cx="${x}" cy="${y}" r="${r}" fill="url(#lh12c)"/><circle cx="${x - r * .35}" cy="${y - r * .35}" r="${r * .28}" fill="#fff" opacity=".35"/><circle cx="${x + r * .1}" cy="${y + r * .6}" r="${r * .12}" fill="#3B0A0A" opacity=".5"/></g>`;
    return wrap('<radialGradient id="lh12c" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#F0695A"/><stop offset=".6" stop-color="#C02B2B"/><stop offset="1" stop-color="#6E1212"/></radialGradient>' +
      '<radialGradient id="lh12y" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#F4D37A"/><stop offset="1" stop-color="#C08A2A"/></radialGradient>',
      '<path d="M640 760C540 640 470 560 430 420S380 180 400 40" fill="none" stroke="#5A3A22" stroke-width="12" stroke-linecap="round" filter="url(#lhxsh)"/>' +
      xleaf(470, 610, -40, 1.05) + xleaf(452, 560, 200, .95) + xleaf(428, 430, -60, .95) + xleaf(420, 380, 180, .9) + xleaf(398, 230, -70, .85) + xleaf(400, 190, 170, .8) + xleaf(405, 100, -80, .7) +
      ch(455, 515, 22) + ch(485, 528, 20) + ch(468, 548, 19) + ch(438, 540, 17) +
      ch(408, 330, 20) + ch(436, 316, 18) + ch(420, 352, 17) +
      `<g filter="url(#lhxsh)"><circle cx="392" cy="150" r="15" fill="url(#lh12y)"/></g>` + ch(410, 164, 15) +
      xbean(560, 740, -20, .9));
  })();

  ART[13] = wrap(   // แก้วกระดาษ Take Away (ไม่มีโลโก้)
    '<linearGradient id="lh13c" x1="0" x2="1"><stop offset="0" stop-color="#E9DECD"/><stop offset=".35" stop-color="#FFFDF8"/><stop offset="1" stop-color="#D3C4AE"/></linearGradient>' +
    '<linearGradient id="lh13s" x1="0" x2="1"><stop offset="0" stop-color="#A9744A"/><stop offset=".4" stop-color="#C99567"/><stop offset="1" stop-color="#8A5634"/></linearGradient>' +
    '<linearGradient id="lh13l" x1="0" x2="1"><stop offset="0" stop-color="#1A5C42"/><stop offset=".4" stop-color="#2F8F63"/><stop offset="1" stop-color="#14503A"/></linearGradient>',
    xleaf(470, 660, -24, .95) +
    '<ellipse cx="425" cy="668" rx="120" ry="22" fill="#0A2E21" opacity=".5" filter="url(#lhxbl)"/>' +
    '<g filter="url(#lhxsh)"><path d="M345 250L370 650Q372 662 384 662H466Q478 662 480 650L505 250z" fill="url(#lh13c)"/></g>' +
    '<path d="M356 400L364 520H486L494 400z" fill="url(#lh13s)"/>' +
    '<g stroke="#7A4A2A" stroke-opacity=".35" stroke-width="2">' + [372, 392, 412, 432, 452, 472].map(x => `<path d="M${x} 404V516"/>`).join('') + '</g>' +
    '<path d="M408 446c0-10 17-14 17 0 0-14 17-10 17 0 0 12-17 22-17 24 0-2-17-12-17-24z" fill="#F6E9D6"/>' +
    '<rect x="330" y="222" width="190" height="34" rx="10" fill="url(#lh13l)" filter="url(#lhxsh)"/>' +
    '<path d="M348 222Q352 196 380 194H470Q498 196 502 222z" fill="#2F8F63"/><rect x="440" y="200" width="34" height="8" rx="4" fill="#0E4A35"/>' +
    '<path d="M362 270L376 640" stroke="#fff" stroke-opacity=".5" stroke-width="7" stroke-linecap="round"/>' +
    steam(425, 180) + xbean(560, 700, -30, .9) + xbean(520, 742, 25, .75) + xbean(300, 330, 40, .7));

  ART[14] = wrap(   // พระอาทิตย์ขึ้นหลังเนิน (นามธรรม)
    '<radialGradient id="lh14s" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#FFE7B3"/><stop offset=".6" stop-color="#F2BE6B"/><stop offset="1" stop-color="#D9913F"/></radialGradient>' +
    '<linearGradient id="lh14a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3FA676"/><stop offset="1" stop-color="#1F7A54"/></linearGradient>' +
    '<linearGradient id="lh14b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#22855C"/><stop offset="1" stop-color="#145C41"/></linearGradient>' +
    '<linearGradient id="lh14c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#11523A"/><stop offset="1" stop-color="#0A3727"/></linearGradient>',
    '<g opacity=".5" stroke="#F6E3C2" stroke-width="1.2" fill="none">' + [180, 215].map(r => `<circle cx="440" cy="400" r="${r}" stroke-dasharray="2 10"/>`).join('') + '</g>' +
    '<circle cx="440" cy="400" r="140" fill="url(#lh14s)" filter="url(#lhxsh)"/>' +
    '<circle cx="400" cy="360" r="46" fill="#fff" opacity=".18"/>' +
    '<path d="M320 560C380 490 380 470 470 520S620 520 700 480V800H180z" fill="url(#lh14a)" filter="url(#lhxsh)"/>' +
    '<g stroke="#9FD9B6" stroke-opacity=".35" stroke-width="2" fill="none">' + [0, 1, 2, 3].map(i => `<path d="M${360 + i * 60} ${560 - i * 4}q40-14 80 0"/>`).join('') + '</g>' +
    '<path d="M300 650C400 590 480 600 560 630S680 640 720 610V800H300z" fill="url(#lh14b)" filter="url(#lhxsh)"/>' +
    '<path d="M360 740C440 700 520 700 600 720S700 730 720 715V800H360z" fill="url(#lh14c)"/>' +
    '<g fill="#F6E3C2">' + [[320, 230, 2.5], [560, 210, 2], [600, 300, 1.6], [330, 330, 1.8], [520, 140, 1.4]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('') + '</g>' +
    '<g fill="none" stroke="#0E3A2B" stroke-width="3" stroke-linecap="round" opacity=".55"><path d="M300 280q12-10 24 0q12-10 24 0"/><path d="M350 250q9-8 18 0q9-8 18 0"/></g>');

  ART[15] = (() => {   // หน้าร้านกาแฟเล็กๆ (ภาพวาดแบนๆ ไม่มีชื่อร้าน)
    const aw = Array.from({ length: 7 }, (_, i) => `<path d="M${290 + i * 40} 300h40v34a20 20 0 0 1-40 0z" fill="${i % 2 ? '#F6EFE4' : '#1F7A54'}"/>`).join('');
    const pot = (x, s) => `<g transform="translate(${x} 600) scale(${s})"><path d="M-22 0h44l-6 40h-32z" fill="#C8553D"/><path d="M0 0C-30-20-26-60 0-70 26-60 30-20 0 0z" fill="#2F9C68"/><path d="M0 0C-40-10-48-40-30-52M0 0C40-10 48-40 30-52" fill="none" stroke="#1F7A54" stroke-width="8" stroke-linecap="round"/></g>`;
    return wrap('<linearGradient id="lh15w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE3A6"/><stop offset="1" stop-color="#F2B861"/></linearGradient>' +
      '<linearGradient id="lh15b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7F1E6"/><stop offset="1" stop-color="#E4D8C4"/></linearGradient>',
      '<g transform="translate(14 0)"><ellipse cx="425" cy="648" rx="200" ry="24" fill="#0A2E21" opacity=".55" filter="url(#lhxbl)"/>' +
      '<g filter="url(#lhxsh)"><rect x="280" y="230" width="300" height="410" rx="6" fill="url(#lh15b)"/></g>' +
      '<rect x="270" y="216" width="320" height="24" rx="4" fill="#0E4A35"/>' +
      '<rect x="300" y="250" width="260" height="40" rx="6" fill="#0E4A35"/><g fill="#F6E3C2" opacity=".85"><rect x="340" y="264" width="120" height="6" rx="3"/><rect x="340" y="276" width="80" height="5" rx="2.5"/><circle cx="500" cy="270" r="10" fill="none" stroke="#F6E3C2" stroke-width="3"/></g>' +
      aw + '<rect x="284" y="296" width="292" height="8" fill="#0E4A35" opacity=".25"/>' +
      '<rect x="300" y="380" width="150" height="150" rx="6" fill="url(#lh15w)" stroke="#0E4A35" stroke-width="8"/><path d="M375 380v150M300 455h150" stroke="#0E4A35" stroke-width="5"/>' +
      '<g fill="#8A5634" opacity=".75"><rect x="318" y="500" width="22" height="24" rx="4"/><rect x="392" y="500" width="22" height="24" rx="4"/><circle cx="420" cy="420" r="10"/></g>' +
      '<rect x="470" y="400" width="86" height="240" rx="6" fill="#1F7A54" stroke="#0E4A35" stroke-width="6"/><rect x="484" y="418" width="58" height="90" rx="4" fill="url(#lh15w)" opacity=".9"/><circle cx="545" cy="530" r="5" fill="#F2B861"/>' +
      '' +
      '<rect x="280" y="630" width="300" height="12" fill="#0E4A35" opacity=".4"/>' +
      pot(330, .8) + pot(452, .7) + '<rect x="300" y="540" width="150" height="14" rx="4" fill="#8A5634"/></g>' +
      '<g opacity=".7" fill="#F6E3C2"><circle cx="330" cy="200" r="2.4"/><circle cx="560" cy="180" r="2"/></g>');
  })();

  // ===== 16–20: หน้าร้านแบบต่างๆ (วาดเอง · ไม่มีชื่อร้าน/โลโก้) =====
  const SD = '<linearGradient id="lhsw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE9B8"/><stop offset="1" stop-color="#F0B45C"/></linearGradient>' +
    '<linearGradient id="lhsb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F8F2E8"/><stop offset="1" stop-color="#E2D5C0"/></linearGradient>';
  const ground = (cx, rx) => `<ellipse cx="${cx}" cy="652" rx="${rx}" ry="22" fill="#0A2E21" opacity=".55" filter="url(#lhxbl)"/>`;
  const plant = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-20 0h40l-5 36h-30z" fill="#C8553D"/><path d="M-20 0h40v6h-40z" fill="#A9432F"/><path d="M0 0C-26-18-24-54 0-64 24-54 26-18 0 0z" fill="#2F9C68"/><path d="M0 0C-34-8-42-36-26-48M0 0C34-8 42-36 26-48" fill="none" stroke="#1F7A54" stroke-width="7" stroke-linecap="round"/></g>`;
  const cupIcon = (x, y, c) => `<path d="M${x - 9} ${y - 6}h18v9a9 9 0 0 1-18 0zM${x + 9} ${y - 4}h3a4 4 0 0 1 0 8h-3" fill="none" stroke="${c}" stroke-width="3" stroke-linejoin="round"/>`;
  const stripes = (x, y, w, h, n) => Array.from({ length: n }, (_, i) => `<rect x="${x + i * w / n}" y="${y}" width="${w / n}" height="${h}" fill="${i % 2 ? '#F6EFE4' : '#1F7A54'}"/>`).join('');

  ART[16] = wrap(SD,   // ร้านหัวมุม กระจกบานใหญ่ + โต๊ะร่มหน้าร้าน
    ground(430, 170) + '<g transform="translate(300 236) scale(.88)">' +
    '<g filter="url(#lhxsh)"><rect x="0" y="40" width="210" height="410" rx="4" fill="url(#lhsb)"/></g>' +
    '<rect x="-8" y="30" width="226" height="22" rx="4" fill="#0E4A35"/>' +
    '<rect x="22" y="70" width="166" height="40" rx="20" fill="#0E4A35"/>' + cupIcon(52, 92, '#F6E3C2') + '<rect x="72" y="84" width="92" height="6" rx="3" fill="#F6E3C2"/><rect x="72" y="96" width="60" height="5" rx="2.5" fill="#F6E3C2" opacity=".7"/>' +
    '<path d="M-6 130h222l-14 44H8z" fill="#1F7A54"/>' + '<g clip-path="none">' + Array.from({ length: 6 }, (_, i) => `<path d="M${8 + i * 34} 174l${14 - i * 2.4} -44h17l${-14 + i * 2.4 + 2} 44z" fill="#F6EFE4"/>`).join('') + '</g>' +
    '<rect x="16" y="190" width="178" height="170" rx="4" fill="url(#lhsw)" stroke="#0E4A35" stroke-width="7"/><path d="M75 190v170M135 190v170" stroke="#0E4A35" stroke-width="4"/>' +
    '<g fill="#8A5634" opacity=".7"><circle cx="46" cy="300" r="14"/><rect x="34" y="312" width="24" height="36" rx="6"/><circle cx="160" cy="292" r="13"/><rect x="149" y="304" width="22" height="40" rx="6"/></g>' +
    '<path d="M16 250h178" stroke="#fff" stroke-opacity=".35" stroke-width="2"/>' +
    '<rect x="16" y="372" width="178" height="12" rx="3" fill="#8A5634"/>' + plant(40, 412, .7) + plant(170, 412, .7) +
    '<rect x="0" y="440" width="210" height="10" fill="#0E4A35" opacity=".35"/>' +
    '<g transform="translate(250 300)"><path d="M0 0V150" stroke="#E9DDCB" stroke-width="5"/><path d="M-58 0Q0-40 58 0z" fill="#C8553D"/><path d="M-58 0Q-29-14 0-40 29-14 58 0" fill="none" stroke="#F6EFE4" stroke-width="3"/>' +
    '<ellipse cx="0" cy="100" rx="34" ry="8" fill="#F6EFE4"/><path d="M0 100v48M-18 150h36" stroke="#F6EFE4" stroke-width="4"/>' +
    '<g fill="#E9DDCB"><rect x="-56" y="120" width="26" height="7" rx="3.5"/><rect x="30" y="120" width="26" height="7" rx="3.5"/></g><path d="M-43 127v23M43 127v23" stroke="#E9DDCB" stroke-width="4"/></g>' +
    '</g>');

  ART[17] = wrap(SD +   // อาคารร้านแบบไอโซเมตริก
    '<linearGradient id="lh17l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F8F2E8"/><stop offset="1" stop-color="#E7DCCB"/></linearGradient>' +
    '<linearGradient id="lh17r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D9CBB4"/><stop offset="1" stop-color="#BFAF96"/></linearGradient>',
    '<path d="M300 640L420 700 600 610 480 550z" fill="#0A2E21" opacity=".45" filter="url(#lhxbl)"/>' +
    '<g filter="url(#lhxsh)"><path d="M300 330L420 390V640L300 580z" fill="url(#lh17l)"/><path d="M420 390L590 305V555L420 640z" fill="url(#lh17r)"/></g>' +
    '<path d="M290 318L420 383 600 293 470 228z" fill="#1F7A54"/><path d="M290 318L420 383V398L290 333z" fill="#0E4A35"/><path d="M420 383L600 293V308L420 398z" fill="#14503A"/>' +
    '<path d="M300 400L420 460V478L300 418z" fill="#C8553D"/>' + Array.from({ length: 4 }, (_, i) => `<path d="M${300 + i * 30} ${400 + i * 15}l15 7.5V${440 + i * 15 + 7.5}l-15-7.5z" fill="#F6EFE4" opacity=".95"/>`).join('') +
    '<path d="M312 432L408 480V570L312 522z" fill="url(#lhsw)" stroke="#0E4A35" stroke-width="5" stroke-linejoin="round"/><path d="M360 456V546M312 477L408 525" stroke="#0E4A35" stroke-width="3.5"/>' +
    '<path d="M450 420L520 385V505L450 540z" fill="#1F7A54" stroke="#0E4A35" stroke-width="5" stroke-linejoin="round"/><path d="M462 428L508 405V455L462 478z" fill="url(#lhsw)"/><circle cx="508" cy="470" r="4" fill="#F2B861"/>' +
    '<path d="M540 372L575 354V410L540 428z" fill="url(#lhsw)" stroke="#0E4A35" stroke-width="4"/>' +
    '<g transform="translate(318 352) skewY(26.6)"><rect x="0" y="0" width="80" height="24" rx="6" fill="#0E4A35"/>' + cupIcon(16, 12, '#F6E3C2') + '<rect x="32" y="9" width="38" height="5" rx="2.5" fill="#F6E3C2"/></g>' +
    plant(330, 595, .55) + plant(395, 628, .5) + '<g opacity=".7" fill="#F6E3C2"><circle cx="330" cy="210" r="2.4"/><circle cx="560" cy="200" r="2"/></g>');

  ART[18] = wrap(SD,   // รถเข็นขายกาแฟ
    ground(450, 170) + '<g transform="translate(320 230)">' +
    '<path d="M24 120V260M236 120V260" stroke="#0E4A35" stroke-width="7"/>' +
    '<clipPath id="lh18c"><path d="M0 70h260l-14 50H14z"/></clipPath><path d="M0 70h260l-14 50H14z" fill="#1F7A54" filter="url(#lhxsh)"/>' +
    '<g clip-path="url(#lh18c)">' + Array.from({ length: 5 }, (_, i) => `<rect x="${14 + i * 46.4 + 23.2}" y="70" width="23.2" height="50" fill="#F6EFE4"/>`).join('') + '</g>' +
    Array.from({ length: 5 }, (_, i) => `<path d="M${14 + i * 46.4} 120a23.2 23.2 0 0 0 46.4 0z" fill="${i % 2 ? '#F6EFE4' : '#1F7A54'}"/>`).join('') +
    '<rect x="40" y="40" width="180" height="32" rx="16" fill="#0E4A35"/>' + cupIcon(66, 58, '#F6E3C2') + '<rect x="86" y="51" width="110" height="6" rx="3" fill="#F6E3C2"/><rect x="86" y="62" width="70" height="4" rx="2" fill="#F6E3C2" opacity=".7"/>' +
    '<g filter="url(#lhxsh)"><rect x="10" y="250" width="240" height="140" rx="10" fill="url(#lhsb)"/></g><rect x="0" y="240" width="260" height="18" rx="6" fill="#8A5634"/>' +
    '<rect x="30" y="276" width="200" height="90" rx="8" fill="#1F7A54"/><path d="M30 300h200" stroke="#F6EFE4" stroke-width="3" opacity=".4"/>' +
    '<path d="M130 312c0-12 20-16 20 0 0-16 20-12 20 0 0 14-20 26-20 28 0-2-20-14-20-28z" fill="#F6E9D6" transform="translate(-30 4)"/>' +
    '<g fill="#F6EFE4"><rect x="40" y="206" width="26" height="34" rx="4"/><rect x="74" y="212" width="22" height="28" rx="4"/></g><rect x="160" y="196" width="50" height="44" rx="6" fill="#3A3A3A"/><rect x="170" y="206" width="30" height="16" rx="3" fill="#6B6B6B"/>' +
    '<g><circle cx="60" cy="400" r="30" fill="#1C2A24"/><circle cx="60" cy="400" r="14" fill="#C8B79E"/><circle cx="200" cy="400" r="30" fill="#1C2A24"/><circle cx="200" cy="400" r="14" fill="#C8B79E"/></g>' +
    '<path d="M250 300h34v-20" stroke="#0E4A35" stroke-width="7" fill="none" stroke-linecap="round"/></g>' +
    '<g transform="translate(560 650)" filter="url(#lhxsh)"><path d="M-26 0L-12-96M26 0L12-96" stroke="#8A5634" stroke-width="6"/><rect x="-24" y="-92" width="48" height="62" rx="4" fill="#1C2A24" stroke="#8A5634" stroke-width="4"/>' + cupIcon(-4, -72, '#F6E3C2') + '<g fill="#F6E3C2" opacity=".75"><rect x="-14" y="-56" width="28" height="3" rx="1.5"/><rect x="-14" y="-48" width="20" height="3" rx="1.5"/><rect x="-14" y="-40" width="24" height="3" rx="1.5"/></g></g>' +
    '');

  ART[19] = wrap(SD +   // ตึกแถวสองชั้น ร้านกาแฟชั้นล่าง
    '<linearGradient id="lh19w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F3E2C4"/><stop offset="1" stop-color="#E2C9A2"/></linearGradient>',
    ground(450, 175) + '<g transform="translate(318 150)">' +
    '<g filter="url(#lhxsh)"><rect x="0" y="40" width="250" height="460" fill="url(#lh19w)"/></g>' +
    '<path d="M-8 40h266v-14l-30-20H22l-30 20z" fill="#C8553D"/><rect x="-8" y="36" width="266" height="12" fill="#A9432F"/>' +
    Array.from({ length: 2 }, (_, i) => { const x = 30 + i * 110; return `<rect x="${x}" y="80" width="80" height="130" rx="40" fill="url(#lhsw)" stroke="#0E4A35" stroke-width="6"/><path d="M${x + 40} 80v130M${x} 150h80" stroke="#0E4A35" stroke-width="3.5"/>` +
      `<rect x="${x - 16}" y="84" width="14" height="126" rx="3" fill="#1F7A54"/><rect x="${x + 82}" y="84" width="14" height="126" rx="3" fill="#1F7A54"/>`; }).join('') +
    '<rect x="10" y="214" width="230" height="10" rx="3" fill="#0E4A35"/><g stroke="#0E4A35" stroke-width="4">' + Array.from({ length: 12 }, (_, i) => `<path d="M${20 + i * 19} 224v26"/>`).join('') + '</g><rect x="10" y="248" width="230" height="7" rx="3" fill="#0E4A35"/>' +
    plant(40, 214, .55) + plant(210, 214, .55) +
    '<rect x="20" y="276" width="210" height="34" rx="6" fill="#0E4A35"/>' + cupIcon(46, 293, '#F6E3C2') + '<rect x="66" y="287" width="120" height="6" rx="3" fill="#F6E3C2"/>' +
    '<path d="M6 318h238l-12 30H18z" fill="#1F7A54"/>' + Array.from({ length: 6 }, (_, i) => `<path d="M${20 + i * 38} 348l4-30h16l-4 30z" fill="#F6EFE4"/>`).join('') +
    '<rect x="20" y="360" width="210" height="140" fill="url(#lhsw)" stroke="#0E4A35" stroke-width="6"/><path d="M72 360v140M125 360v140M178 360v140" stroke="#0E4A35" stroke-width="3.5"/>' +
    '<g fill="#8A5634" opacity=".7"><circle cx="48" cy="430" r="12"/><rect x="38" y="440" width="20" height="40" rx="6"/><circle cx="200" cy="424" r="12"/><rect x="190" y="434" width="20" height="46" rx="6"/></g>' +
    '<rect x="-4" y="496" width="258" height="10" fill="#0E4A35" opacity=".4"/></g>');

  ART[20] = wrap(SD +   // ร้านกาแฟยามค่ำ ไฟประดับ
    '<radialGradient id="lh20s" cx="50%" cy="0%" r="100%"><stop offset="0" stop-color="#FFD58A" stop-opacity=".55"/><stop offset="1" stop-color="#FFD58A" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="lh20m" cx="35%" cy="35%" r="70%"><stop offset="0" stop-color="#FFF6DE"/><stop offset="1" stop-color="#E9D29E"/></radialGradient>' +
    '<filter id="lh20g" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="4"/></filter>',
    '<rect width="600" height="800" fill="#04140E" opacity=".35"/>' +
    '<circle cx="520" cy="150" r="42" fill="url(#lh20m)"/><circle cx="535" cy="140" r="38" fill="#0B3324" opacity=".25"/>' +
    '<g fill="#FFF3D6">' + [[340, 120, 1.6], [400, 200, 1.2], [470, 90, 1.4], [580, 260, 1.2], [320, 260, 1.1]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('') + '</g>' +
    '<path d="M330 650L250 800H640L560 650z" fill="url(#lh20s)"/>' + ground(445, 180) +
    '<g transform="translate(320 250)">' +
    '<g filter="url(#lhxsh)"><path d="M0 110L125 0 250 110V400H0z" fill="#E4D6BF"/></g><path d="M-14 118L125-8 264 118" fill="none" stroke="#0E4A35" stroke-width="16" stroke-linejoin="round"/>' +
    '<circle cx="125" cy="70" r="22" fill="url(#lhsw)" stroke="#0E4A35" stroke-width="5"/>' +
    '<rect x="20" y="170" width="120" height="130" rx="6" fill="url(#lhsw)" stroke="#0E4A35" stroke-width="6"/><path d="M80 170v130M20 235h120" stroke="#0E4A35" stroke-width="3.5"/>' +
    '<rect x="160" y="190" width="70" height="210" rx="6" fill="#1F7A54" stroke="#0E4A35" stroke-width="6"/><rect x="172" y="204" width="46" height="70" rx="4" fill="url(#lhsw)"/><circle cx="218" cy="300" r="4" fill="#F2B861"/>' +
    '<rect x="20" y="138" width="120" height="22" rx="11" fill="#0E4A35"/>' + cupIcon(40, 149, '#FFD58A') + '<rect x="56" y="145" width="70" height="5" rx="2.5" fill="#FFD58A"/>' +
    plant(40, 345, .6) + plant(120, 345, .6) + '<rect x="-6" y="394" width="262" height="10" fill="#0E4A35" opacity=".4"/>' +
    '<path d="M-40 120Q60 175 125 150T300 130" fill="none" stroke="#2A3B33" stroke-width="2"/>' +
    [[-20, 133], [20, 152], [60, 163], [100, 160], [140, 150], [180, 140], [220, 137], [260, 134]].map(([x, y]) => `<circle cx="${x}" cy="${y + 6}" r="7" fill="#FFD58A" filter="url(#lh20g)"/><circle cx="${x}" cy="${y + 6}" r="3.4" fill="#FFF3D6"/>`).join('') +
    '</g>');

  function variant() {
    const m = /[?&]lh=(1[0-9]|20|[1-9])\b/.exec(location.search);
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
