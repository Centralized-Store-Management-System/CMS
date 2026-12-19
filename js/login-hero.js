/* login-hero.js — หน้าตาหน้าเข้าสู่ระบบหลัก (index.html · ทุกคนเข้าจากหน้านี้ · 18 ธ.ค. 2569 · เจ้าของร้าน)
 * แต่งอย่างเดียว: ใส่ฝั่งภาพ (ทักทายตามเวลา · วันที่ · นาฬิกา) + ปุ่มแสดง/ซ่อน PIN รอบ .login-card เดิม
 * ไม่แตะ id / data-a / การเข้าระบบ (renderLogin · doLogin ใน app.js) · ปุ่มที่ไฟล์อื่นเติม (Owner ปลดล็อก · ติดตั้งแอป) ยังอยู่ในการ์ดเหมือนเดิม
 * 5 แบบที่เจ้าของร้านเลือก (18 ธ.ค. 2569): cup ถ้วยกาแฟ · forest เส้นวง+ไอน้ำ · latte ลาเต้เย็น · cart รถเข็นกาแฟ · pastel พาสเทล
 * เลือกแบบที่ Owner App › Theme › Log in Screen (Edge Function theme-api ?key=login_screen · ไม่ต้องเข้าระบบเพื่ออ่าน)
 *   โหมด: fixed แบบเดียว · random สุ่มทุกครั้งที่เปิด · daily เปลี่ยนวันละแบบ · time ตามช่วงเวลา (เช้า/บ่าย/เย็น/ค่ำ)
 *   ค่าล่าสุดจำไว้ในเครื่อง (amz.login.screen.v1) → เปิดหน้าไม่กระพริบ · โหลดค่าใหม่หลังหน้าแสดงแล้ว
 * ดูตัวอย่างแบบไหนก็ได้ด้วย ?lh=cup|forest|latte|cart|pastel (ไม่สนค่าที่ตั้ง)
 * CSS: css/login-hero.css (โหลดจากไฟล์นี้ เฉพาะหน้า Sign in) */
(function () {
  'use strict';
  const CSS = 'css/login-hero.css?v=1.7.1';
  const API = () => (typeof AMZ_API === 'string' && AMZ_API) ? AMZ_API.replace(/\/[^/]*$/, '/theme-api?key=login_screen') : '';   // js/config.js (โหลดทีหลังไฟล์นี้ → อ่านตอนใช้)
  const CACHE = 'amz.login.screen.v1';
  // ชื่อแบบ → เลขภายใน (เลขตรงกับ data-lh ใน CSS) · ลำดับนี้ = ลำดับที่แสดงในหน้าตั้งค่า
  const DESIGNS = [
    { key: 'cup', id: 1, name: 'Coffee Cup', th: 'ถ้วยกาแฟลาเต้อาร์ต' },
    { key: 'forest', id: 21, name: 'Forest Lines', th: 'เส้นวง + ไอน้ำ' },
    { key: 'latte', id: 11, name: 'Iced Latte', th: 'ลาเต้เย็น' },
    { key: 'cart', id: 18, name: 'Coffee Cart', th: 'รถเข็นกาแฟ' },
    { key: 'pastel', id: 8, name: 'Pastel', th: 'พาสเทลสดใส' }
  ];
  const DEFAULT = 'cup';
  const FULL = { 8: 1 };   // แบบพื้นหลังเต็มจอ (ลายอยู่หลังทั้งหน้า)
  let timer = 0;

  const ic = {
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l3 3 8-8"/><path d="M20 12v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9"/></svg>',
    chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
    eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
    eyeOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3l18 18"/><path d="M10.6 5.1A10.4 10.4 0 0 1 12 5c6.4 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.1M6.6 6.6C3.8 8.4 2 12 2 12s3.6 7 10 7c1.8 0 3.4-.5 4.8-1.3"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>'
  };

  // ภาพทั้งหมดวาดเอง ไม่ใช่โลโก้หรือภาพของใคร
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
    8: '<div class="lh-blob p1"></div><div class="lh-blob p2"></div><div class="lh-blob p3"></div><div class="lh-blob p4"></div>' +
      '<svg class="lh-art" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g fill="none" stroke="#17694A" stroke-opacity=".25" stroke-width="2" stroke-linecap="round">' +
      '<path d="M600 560q40-40 80 0t80 0 80 0"/><circle cx="780" cy="90" r="16"/><path d="M1300 780l24-24 24 24 24-24"/><path d="M560 820h60M590 790v60"/></g>' +
      '<g fill="#E7B873" fill-opacity=".5"><circle cx="700" cy="260" r="6"/><circle cx="1180" cy="150" r="5"/><circle cx="720" cy="760" r="7"/></g></svg>',
    21: '<svg class="lh-art" viewBox="0 0 600 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
      '<g fill="none" stroke="rgba(255,255,255,.08)" stroke-width="1.2">' + [80, 140, 200, 260, 320, 380].map(r => `<circle cx="560" cy="120" r="${r}"/>`).join('') + '</g>' +
      '<circle cx="90" cy="700" r="180" fill="rgba(231,184,115,.08)"/><circle cx="520" cy="760" r="120" fill="rgba(255,255,255,.04)"/>' +
      '<g class="lh-steam" fill="none" stroke="rgba(246,239,228,.18)" stroke-width="2" stroke-linecap="round"><path d="M470 560c-28-34 28-58 0-96s28-62 0-100"/><path d="M510 580c-28-34 28-58 0-96s28-62 0-100"/><path d="M430 590c-22-28 22-46 0-76s22-50 0-80"/></g></svg>',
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

  // ===== 16–20: หน้าร้านแบบต่างๆ (วาดเอง · ไม่มีชื่อร้าน/โลโก้) =====
  const SD = '<linearGradient id="lhsw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE9B8"/><stop offset="1" stop-color="#F0B45C"/></linearGradient>' +
    '<linearGradient id="lhsb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F8F2E8"/><stop offset="1" stop-color="#E2D5C0"/></linearGradient>';
  const ground = (cx, rx) => `<ellipse cx="${cx}" cy="652" rx="${rx}" ry="22" fill="#0A2E21" opacity=".55" filter="url(#lhxbl)"/>`;
  const plant = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-20 0h40l-5 36h-30z" fill="#C8553D"/><path d="M-20 0h40v6h-40z" fill="#A9432F"/><path d="M0 0C-26-18-24-54 0-64 24-54 26-18 0 0z" fill="#2F9C68"/><path d="M0 0C-34-8-42-36-26-48M0 0C34-8 42-36 26-48" fill="none" stroke="#1F7A54" stroke-width="7" stroke-linecap="round"/></g>`;
  const cupIcon = (x, y, c) => `<path d="M${x - 9} ${y - 6}h18v9a9 9 0 0 1-18 0zM${x + 9} ${y - 4}h3a4 4 0 0 1 0 8h-3" fill="none" stroke="${c}" stroke-width="3" stroke-linejoin="round"/>`;
  const stripes = (x, y, w, h, n) => Array.from({ length: n }, (_, i) => `<rect x="${x + i * w / n}" y="${y}" width="${w / n}" height="${h}" fill="${i % 2 ? '#F6EFE4' : '#1F7A54'}"/>`).join('');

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

  // ===== เลือกแบบ (ฟังก์ชันล้วน · ชุดทดสอบเรียกผ่าน window.LOGIN_HERO) =====
  const KEYS = DESIGNS.map(d => d.key);
  const SLOTS = ['morning', 'afternoon', 'evening', 'night'];
  function clean(c) {   // ค่าที่ไม่รู้จัก = ค่าเริ่ม (เซิร์ฟเวอร์ตรวจแบบเดียวกัน)
    c = c && typeof c === 'object' ? c : {};
    const ok = k => KEYS.indexOf(k) >= 0;
    const design = ok(c.design) ? c.design : DEFAULT;
    const pool = Array.isArray(c.pool) ? c.pool.filter((k, i, a) => ok(k) && a.indexOf(k) === i) : [];
    const time = {};
    SLOTS.forEach(sl => { time[sl] = c.time && ok(c.time[sl]) ? c.time[sl] : design; });
    return { mode: ['fixed', 'random', 'daily', 'time'].indexOf(c.mode) >= 0 ? c.mode : 'fixed', design, pool: pool.length ? pool : KEYS.slice(), time };
  }
  function slotOf(h) { return h >= 5 && h < 12 ? 'morning' : h >= 12 && h < 17 ? 'afternoon' : h >= 17 && h < 21 ? 'evening' : 'night'; }
  function pick(c, now, rnd) {
    c = clean(c); now = now || new Date();
    if (c.mode === 'random') return c.pool[Math.floor((rnd == null ? Math.random() : rnd) * c.pool.length) % c.pool.length];
    if (c.mode === 'daily') { const day = Math.floor((now.getTime() - now.getTimezoneOffset() * 60000) / 864e5); return c.pool[day % c.pool.length]; }
    if (c.mode === 'time') return c.time[slotOf(now.getHours())];
    return c.design;
  }
  const idOf = k => (DESIGNS.find(d => d.key === k) || DESIGNS[0]).id;
  function cached() { try { return JSON.parse(localStorage.getItem(CACHE) || 'null'); } catch (e) { return null; } }
  function forced() {   // ?lh=cup (ดูตัวอย่าง) · รับเลขเดิมด้วย
    const m = /[?&]lh=([a-z]+|\d+)\b/.exec(location.search); if (!m) return null;
    const d = DESIGNS.find(x => x.key === m[1] || String(x.id) === m[1]); return d ? d.key : null;
  }
  let chosen = null;   // เลือกครั้งเดียวต่อการเปิดหน้า (สุ่มแล้วไม่เปลี่ยนไปมาตอนออกจากระบบ)
  function variant() { if (!chosen) chosen = forced() || pick(cached()); return idOf(chosen); }
  function setArt(sec, v) {   // เปลี่ยนภาพของหน้าที่แต่งแล้ว (ค่าจากเซิร์ฟเวอร์มาทีหลัง)
    const side = sec.querySelector('.lh-side'); if (!side) return;
    sec.querySelectorAll(':scope > .lh-bg').forEach(n => n.remove());
    side.querySelectorAll(':scope > .lh-art, :scope > .lh-blob').forEach(n => n.remove());
    sec.dataset.lh = String(v);
    if (FULL[v]) { const bg = document.createElement('div'); bg.className = 'lh-bg'; bg.setAttribute('aria-hidden', 'true'); bg.innerHTML = ART[v]; sec.insertBefore(bg, side); }
    else side.insertAdjacentHTML('afterbegin', ART[v]);
  }
  function refresh() {   // อ่านค่าที่ Owner ตั้ง → จำไว้ · ถ้ายังไม่ได้พิมพ์อะไรเปลี่ยนภาพให้เลย
    if (!window.fetch || !API() || forced()) return;
    fetch(API(), { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).then(p => {
      if (!p || !p.ok || !p.config) return;
      const prev = JSON.stringify(cached());
      try { localStorage.setItem(CACHE, JSON.stringify(p.config)); } catch (e) { /* */ }
      if (prev === JSON.stringify(p.config)) return;
      chosen = pick(p.config);
      const sec = document.querySelector('#root section.login.lh:not([data-shr])');   // หน้าตั้ง PIN ใช้ค่า Theme ของตัวเอง (setup-hero.js)
      const typed = ['#lg-code', '#lg-pin'].some(q => { const el = document.querySelector(q); return el && (el.value && el.value !== el.defaultValue || document.activeElement === el); });
      if (sec && !typed && sec.dataset.lh !== String(idOf(chosen))) setArt(sec, idOf(chosen));
    }).catch(() => { /* เน็ตหลุด: ใช้ค่าที่จำไว้ */ });
  }
  window.LOGIN_HERO = { DESIGNS, clean, pick, slotOf };
  /** กรอบเต็มจอแบบหน้าเข้าสู่ระบบ ให้หน้าอื่นใช้ (19 ธ.ค. 2569 · หน้าตั้ง PIN ครั้งแรก setup-hero.js)
   *  o = { key: แบบภาพ (cup/forest/latte/cart/pastel), eyebrow, title, sub, lead (HTML ที่เตรียมแล้ว), chips: [[ไอคอน, ข้อความ]], help } */
  const esc3 = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  function frame(sec, card, o) {
    loadCss();
    const v = idOf(KEYS.indexOf(o.key) >= 0 ? o.key : DEFAULT);
    sec.classList.add('lh'); sec.dataset.lh = String(v);
    if (FULL[v]) { const bg = document.createElement('div'); bg.className = 'lh-bg'; bg.setAttribute('aria-hidden', 'true'); bg.innerHTML = ART[v]; sec.insertBefore(bg, card); }
    const side = document.createElement('aside'); side.className = 'lh-side'; side.setAttribute('aria-hidden', 'true');
    side.innerHTML = (FULL[v] ? '' : ART[v]) +
      `<div class="lh-top"><span class="lh-eyebrow"><i></i>${esc3(o.eyebrow)}</span><h1 class="lh-hello">${esc3(o.title)}</h1><p class="lh-date">${esc3(o.sub)}</p></div>` +
      `<div class="lh-bottom"><p class="lh-lead">${o.lead || ''}</p><ul class="lh-chips">${(o.chips || []).map(c => `<li>${ic[c[0]] || ''}${esc3(c[1])}</li>`).join('')}</ul></div>`;
    const main = document.createElement('div'); main.className = 'lh-main';
    sec.insertBefore(side, card); sec.insertBefore(main, card); main.appendChild(card);
    if (o.help) { const help = document.createElement('p'); help.className = 'lh-help'; help.textContent = o.help; main.appendChild(help); }
    const foot = document.createElement('p'); foot.className = 'lh-foot';
    foot.textContent = ((card.querySelector('.brand b') || {}).textContent || 'Store Operations & Workforce') + ' · ' + (new Date().getFullYear() + 543);
    main.appendChild(foot);
    installBtn(sec);
    return side;
  }
  window.LOGIN_HERO.frame = frame;
  window.LOGIN_HERO.setArtKey = (sec, k) => setArt(sec, idOf(KEYS.indexOf(k) >= 0 ? k : DEFAULT));
  window.LOGIN_HERO.idOf = idOf;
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
    if (document.readyState === 'loading' && !document.body) { document.write('<link rel="stylesheet" data-login-hero href="' + CSS + '">'); return; }   // โหลดใน <head>: CSS มาก่อนหน้าแรกวาด (ไม่เห็นหน้าเดิมแวบ)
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
  // ===== ปุ่มติดตั้งแอป (pwa.js สร้าง #pwa-login) → ไอคอนแอปมุมขวาบน ไม่มีข้อความ (18 ธ.ค. 2569 · เจ้าของร้าน: เดิมบังเมนู) =====
  const INSTALL_STYLE = 3;   // แบบที่ใช้ (1–5) · ดูตัวอย่าง ?pwa=1..5
  function appIcon() {   // ไอคอนของแอปที่จะติดตั้ง (แอป Controller ใช้ไอคอนของตัวเอง)
    const m = (document.querySelector('link[rel="manifest"]') || {}).getAttribute ? document.querySelector('link[rel="manifest"]').getAttribute('href') || '' : '';
    return /finance-controller/.test(m) ? 'icons/ctrl-fin-192.png' : /hr-controller/.test(m) ? 'icons/ctrl-hr-192.png' : 'icons/app-192.png';
  }
  const DL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7 11l5 5 5-5M5 20h14"/></svg>';
  function installBtn(sec) {
    const b = document.getElementById('pwa-login');
    if (!b) return;
    const icon = appIcon();
    if (b.parentElement !== sec) sec.appendChild(b);
    if (b.dataset.lhIcon === icon) return;
    const m = /[?&]pwa=([1-5])\b/.exec(location.search);
    b.dataset.lhIcon = icon; b.className = 'lh-install lh-i' + (m ? m[1] : INSTALL_STYLE); b.style.marginTop = '';
    b.setAttribute('aria-label', 'ติดตั้งเป็นแอปบนเครื่องนี้'); b.title = 'ติดตั้งเป็นแอปบนเครื่องนี้';
    b.innerHTML = `<img src="${icon}" alt="" width="40" height="40"><span class="lh-dl">${DL}</span>`;
  }
  function decorate() {
    const card = document.querySelector('#root section.login > .login-card, #root section.login.lh > .lh-main > .login-card');   // แต่งแล้วการ์ดย้ายเข้า .lh-main
    if (!card) return;
    const sec = card.closest('section.login');
    if (sec.dataset.shr) return;   // หน้าตั้ง PIN ครั้งแรก: ใช้กรอบ frame() ของตัวเอง (setup-hero.js)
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
    installBtn(sec);
  }
  // โหลดใน <head> (18 ธ.ค. 2569 · แก้หน้า Sign in เดิมแวบ 1–2 วิ): CSS โหลดก่อนวาดหน้า + จับหน้า Sign in ทันทีที่ app.js วาด (ไม่รอสคริปต์อื่นโหลดครบ)
  loadCss();
  let watching = null;
  const watch = () => {
    const root = document.getElementById('root');
    const target = root || document.documentElement;
    if (watching === target) return;
    if (watching && watching.__lhObs) watching.__lhObs.disconnect();
    const obs = new MutationObserver(() => { decorate(); if (!root && document.getElementById('root')) watch(); });
    obs.observe(target, { childList: true, subtree: true }); target.__lhObs = obs; watching = target;
    decorate();
  };
  watch();
  const ready = () => { watch(); setTimeout(refresh, 200); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready); else ready();
})();
