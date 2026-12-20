/* login-weather.js — ลูกเล่นสภาพอากาศ / ฤดูกาล / เทศกาล + คำทักทาย บนฝั่งภาพหน้าเข้าสู่ระบบ (20 ธ.ค. 2569 · เจ้าของร้าน)
 * อยู่ใน .lh-side ของ login-hero.js เท่านั้น (คอม = ฝั่งภาพ · มือถือ = แถบภาพด้านบน) · ไม่แตะการ์ดเข้าสู่ระบบ / id ช่อง / การเข้าระบบ
 * ลำดับ: เทศกาล (ตามวันที่) → อากาศจริงของพื้นที่ที่ Owner เลือก (ค่าเริ่ม ภาคใต้ · wx-api ดึงจากกรมอุตุฯ ที่เซิร์ฟเวอร์) → ฤดูกาล / กลางคืน
 * ปุ่มหมุดจางๆ มุมภาพ = ดูอากาศตรงที่เครื่องอยู่ (เบราว์เซอร์ถามตำแหน่ง · ส่งพิกัดปัด ~10 กม. · ชั่วคราว ไม่จำ) · กดอีกครั้ง = กลับพื้นที่หลัก
 * คำทักทาย: AI แต่งใหม่ทุกวันแยก 5 ช่วงเวลา (wx-api) → ไม่มี = คำติดระบบตามอากาศ/เทศกาล + คำที่ Owner เพิ่มเอง · วันละแบบ / สุ่ม / แบบเดียว / ปิด · ไม่ระบุตัวพนักงาน
 * ตั้งค่า: Owner App › Theme › Weather Effects (theme-api key login_weather) · ลดการเคลื่อนไหว = ภาพนิ่ง · สลับแท็บ = หยุด
 * ไม่แสดงบนหน้าตั้ง PIN ครั้งแรก (section[data-shr]) */
(function () {
  'use strict';
  const CSS = 'css/login-weather.css?v=1.0.0';
  const CFG_CACHE = 'amz.login.weather.v1', NOW_CACHE = 'amz.login.wxnow.v1';
  const base = () => (typeof AMZ_API === 'string' && AMZ_API) ? AMZ_API.replace(/\/[^/]*$/, '') : '';
  const EFFECTS = ['rain', 'storm', 'cloud', 'fog', 'sun', 'heat', 'night', 'cool', 'snow', 'newyear', 'cny', 'valentine', 'songkran', 'loy'];
  const FESTS = ['newyear', 'cny', 'valentine', 'songkran', 'loy', 'snow'];
  const REGIONS = ['south', 'south_w', 'south_e', 'bkk', 'central', 'north', 'northeast', 'east'];
  const REGION_TH = { south: 'ภาคใต้', south_w: 'ภาคใต้ฝั่งอันดามัน', south_e: 'ภาคใต้ฝั่งอ่าวไทย', bkk: 'กรุงเทพฯ', central: 'ภาคกลาง', north: 'ภาคเหนือ', northeast: 'ภาคอีสาน', east: 'ภาคตะวันออก' };
  const SLOTS = ['morning', 'noon', 'afternoon', 'evening', 'night'];
  const DEF = { mode: 'auto', fixed: 'rain', region: 'south', level: 'm', here: true, flash: true, temp: false, greet: 'daily', ai: true, fests: FESTS.slice(), extra: [] };

  // ===== ค่าที่ Owner ตั้ง (ตรวจแบบเดียวกับเซิร์ฟเวอร์ theme-api/login-weather.js) =====
  function clean(c) {
    c = c && typeof c === 'object' ? c : {};
    const one = (v, list, d) => list.includes(v) ? v : d, bool = (v, d) => typeof v === 'boolean' ? v : d;
    return {
      mode: one(c.mode, ['auto', 'fest', 'fixed', 'off'], DEF.mode), fixed: one(c.fixed, EFFECTS, DEF.fixed), region: one(c.region, REGIONS, DEF.region),
      level: one(c.level, ['s', 'm', 'l'], DEF.level), here: bool(c.here, DEF.here), flash: bool(c.flash, DEF.flash), temp: bool(c.temp, DEF.temp),
      greet: one(c.greet, ['daily', 'random', 'fixed', 'off'], DEF.greet), ai: bool(c.ai, DEF.ai),
      fests: Array.isArray(c.fests) ? c.fests.filter(x => FESTS.includes(x)) : DEF.fests.slice(),
      extra: (Array.isArray(c.extra) ? c.extra : []).filter(x => x && typeof x.text === 'string' && x.text.trim()).slice(0, 60)
        .map(x => ({ slot: SLOTS.concat('all').includes(x.slot) ? x.slot : 'all', text: x.text.trim().slice(0, 60) })),
    };
  }
  const load = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* */ } };

  // ===== วันที่ / เทศกาล (ตรงกับ wx-api/logic.js festOf) =====
  const CNY = { 2027: '02-06', 2028: '01-26', 2029: '02-13', 2030: '02-03', 2031: '01-23' };
  const LOY = { 2026: '11-24', 2027: '11-13', 2028: '11-02', 2029: '11-21', 2030: '11-10', 2031: '10-30' };
  const near = (y, m, d, tbl, b, a) => { const v = tbl[y]; if (!v) return false; const p = v.split('-').map(Number); const diff = (Date.UTC(y, m - 1, d) - Date.UTC(y, p[0] - 1, p[1])) / 864e5; return diff >= -b && diff <= a; };
  function festOf(y, m, d) {
    if ((m === 12 && d >= 28) || (m === 1 && d <= 2)) return 'newyear';
    if (near(y, m, d, CNY, 3, 3)) return 'cny';
    if (m === 2 && (d === 13 || d === 14)) return 'valentine';
    if (m === 4 && d >= 12 && d <= 16) return 'songkran';
    if (near(y, m, d, LOY, 1, 1)) return 'loy';
    if (m === 12 && d >= 20 && d <= 26) return 'snow';
    return '';
  }
  function slotOf(h) { return h >= 5 && h < 11 ? 'morning' : h >= 11 && h < 14 ? 'noon' : h >= 14 && h < 18 ? 'afternoon' : h >= 18 && h < 22 ? 'evening' : 'night'; }
  const dayKey = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');

  /** ลูกเล่นที่จะแสดง: ปิด · เลือกเอง · เทศกาล → อากาศ (ที่นี่ / พื้นที่หลัก) → กลางคืน / ลมหนาว */
  function forced() { const m = /[?&]lw=([a-z]+)/.exec(location.search); return m && EFFECTS.includes(m[1]) ? m[1] : ''; }   // ดูตัวอย่าง index.html?lw=snow (จากหน้าตั้งค่า)
  function pick(cfg, now, wx) {
    const f0 = forced(); if (f0) return f0;
    if (cfg.mode === 'off') return '';
    if (cfg.mode === 'fixed') return cfg.fixed;
    const f = festOf(now.getFullYear(), now.getMonth() + 1, now.getDate());
    if (f && cfg.fests.includes(f)) return f;
    if (cfg.mode === 'auto' && wx && EFFECTS.includes(wx.kind)) return wx.kind;
    const h = now.getHours(), m = now.getMonth() + 1;
    if (h >= 19 || h < 6) return 'night';
    if (m === 12 || m === 1) return 'cool';
    return '';
  }

  // ===== คำทักทายติดระบบ (สำรองเมื่อยังไม่มีคำจาก AI) · 5 แบบต่อลูกเล่น + ตามช่วงเวลา =====
  const G = {
    rain: ['ฝนตกอยู่ เดินทางปลอดภัยนะ', 'ฝนพรำแบบนี้ กาแฟร้อนขายดีแน่', 'วันฝนตก ยิ้มให้ลูกค้าอุ่นใจ', 'ระวังพื้นลื่นหน้าร้านด้วยนะ', 'ฝนมา ใจเย็นๆ ค่อยๆ ทำ'],
    storm: ['ฝนหนัก ระวังน้ำท่วมขังนะ', 'พายุเข้า ดูแลตัวเองก่อนนะ', 'ฟ้าร้องดังแค่ไหน เราก็สู้ได้', 'ขับขี่ช้าๆ ถึงร้านปลอดภัยนะ', 'วันนี้อาจลูกค้าน้อย พักหายใจได้'],
    cloud: ['ฟ้าครึ้มๆ วันนี้สบายๆ', 'อากาศกำลังดี ทำงานเพลินๆ', 'เมฆเยอะ แต่ใจเราสดใส', 'วันสบายๆ เริ่มต้นด้วยรอยยิ้ม', 'ลมเย็นๆ เหมาะกับเมนูปั่น'],
    fog: ['เช้านี้มีหมอก ขับรถระวังนะ', 'หมอกยังไม่จาง แต่เราพร้อมแล้ว', 'อากาศเย็นสดชื่น เริ่มวันใหม่กัน', 'เปิดไฟรถด้วยนะ ทัศนวิสัยต่ำ', 'เช้าหมอกๆ กาแฟร้อนสักแก้ว'],
    sun: ['วันนี้แดดดี ยิ้มกว้างๆ', 'แดดสวย ยอดขายก็สดใส', 'วันฟ้าใส สดชื่นทั้งร้าน', 'อากาศดีแบบนี้ ลุยกันเลย', 'เริ่มวันใหม่ ด้วยพลังเต็มร้อย'],
    heat: ['วันนี้ร้อนมาก ดื่มน้ำบ่อยๆ', 'ร้อนนี้ เมนูเย็นขายดีแน่นอน', 'อย่าลืมพักดื่มน้ำนะ', 'ร้อนแค่ไหน ใจเย็นไว้', 'เติมน้ำแข็งให้พร้อม ลูกค้ามาแน่'],
    night: ['กะดึกสู้ๆ นะ', 'ดึกแล้ว ขอบคุณที่ตั้งใจนะ', 'คืนนี้ฟ้าใส ทำงานเพลินๆ', 'อีกนิดเดียว ใกล้ได้พักแล้ว', 'กลับบ้านปลอดภัยนะ'],
    cool: ['ลมหนาวมาแล้ว ดูแลสุขภาพนะ', 'อากาศเย็นๆ เครื่องดื่มร้อนขายดี', 'หน้าหนาวนี้ พักผ่อนให้พอนะ', 'เช้าเย็นสบาย เริ่มงานกัน', 'ลมเย็นพัดมา ยิ้มรับวันใหม่'],
    snow: ['สุขสันต์วันคริสต์มาส', 'ขอให้ช่วงเทศกาลอบอุ่น', 'คริสต์มาสนี้ ส่งยิ้มให้ลูกค้า', 'เทศกาลแห่งความสุขมาแล้ว', 'ขอบคุณที่ตั้งใจทำงานตลอดปีนะ'],
    newyear: ['สวัสดีปีใหม่', 'ปีใหม่นี้ ขอให้ทุกอย่างราบรื่น', 'ขอบคุณที่ร่วมทางกันมาทั้งปี', 'ปีใหม่ พลังใหม่ ลุยกัน', 'สุขภาพแข็งแรงตลอดปีนะ'],
    cny: ['ซินเจียยู่อี่ ซินนี้ฮวดไช้', 'ขอให้ร่ำรวย เฮงๆ ตลอดปี', 'ตรุษจีนนี้ ค้าขายรุ่งเรือง', 'ขอให้โชคดี มีความสุข', 'เฮงๆ ปังๆ ทั้งร้าน'],
    valentine: ['สุขสันต์วันแห่งความรัก', 'ส่งความรักผ่านกาแฟแก้วนี้', 'รักงาน รักทีม รักลูกค้า', 'วันนี้ยิ้มหวานเป็นพิเศษนะ', 'ขอให้วันนี้เต็มไปด้วยความรัก'],
    songkran: ['สุขสันต์วันสงกรานต์', 'สงกรานต์นี้ เดินทางปลอดภัยนะ', 'ขอให้ชุ่มฉ่ำ สดชื่นทั้งปี', 'รดน้ำดำหัว ขอพรผู้ใหญ่ด้วยนะ', 'เมนูเย็นพร้อม รับคลื่นลูกค้า'],
    loy: ['สุขสันต์วันลอยกระทง', 'ลอยความทุกข์ไปกับสายน้ำ', 'ขอให้สมหวังทุกคำอธิษฐาน', 'คืนเพ็ญนี้ สว่างไสวทั้งร้าน', 'ลอยกระทงปลอดภัยนะ'],
    morning: ['เช้านี้เริ่มวันใหม่ด้วยรอยยิ้ม', 'เปิดร้านวันนี้ สู้ๆ นะ', 'ขอให้วันนี้ราบรื่นทั้งวัน'],
    noon: ['ช่วงลูกค้าเยอะ ใจเย็นๆ นะ', 'อย่าลืมพักทานข้าวนะ', 'เที่ยงนี้สู้ไปด้วยกัน'],
    afternoon: ['บ่ายนี้อีกนิดเดียว สู้ๆ', 'พักจิบน้ำสักแก้วนะ', 'ขอบคุณที่ตั้งใจทั้งวัน'],
    evening: ['เย็นนี้เดินทางปลอดภัยนะ', 'กะเย็นสู้ๆ นะ', 'ขอบคุณสำหรับวันนี้'],
    night: ['กะดึกสู้ๆ นะ', 'ดูแลตัวเองด้วยนะ', 'กลับบ้านปลอดภัยนะ'],
  };
  G.nightSlot = G.night;
  const hash = s => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; };
  let rndPick = null;
  /** รายการคำทักทายของช่วงนี้: AI (ถ้าเปิดและมี) → ติดระบบตามลูกเล่น + ช่วงเวลา · + คำที่ Owner เพิ่มเอง */
  function poolOf(cfg, fx, slot, ai) {
    const own = cfg.extra.filter(x => x.slot === 'all' || x.slot === slot).map(x => x.text);
    const fromAi = cfg.ai && ai && Array.isArray(ai[slot]) ? ai[slot].filter(x => typeof x === 'string' && x.length <= 60) : [];
    const built = (G[fx] && fx !== 'night' ? G[fx] : []).concat(slot === 'night' ? G.nightSlot : G[slot] || []);
    return (fromAi.length ? fromAi : built).concat(own);
  }
  function greetOf(cfg, fx, now, ai) {
    if (cfg.greet === 'off') return '';
    const slot = slotOf(now.getHours()), pool = poolOf(cfg, fx, slot, ai);
    if (!pool.length) return '';
    if (cfg.greet === 'fixed') return pool[0];
    if (cfg.greet === 'random') { if (!rndPick || !pool.includes(rndPick)) rndPick = pool[Math.floor(Math.random() * pool.length)]; return rndPick; }
    return pool[hash(dayKey(now) + ':' + slot) % pool.length];   // วันละแบบ (ต่อช่วงเวลา) — ทุกเครื่องเห็นเหมือนกัน
  }

  // ===== วาดลูกเล่น (สูตรเดียวกับแบบที่เจ้าของร้านดู) =====
  function particles(fx, k, scale) {
    let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, f = x => x.toFixed(2);
    const out = [], n = x => Math.max(1, Math.round(x * k * scale)), add = (cls, st) => out.push([cls, st]);
    if (fx === 'rain' || fx === 'storm') for (let i = 0; i < n(fx === 'storm' ? 120 : 70); i++) add('lw-rain', `top:${f(r() * 100)}%;left:${f(r() * 110 - 5)}%;height:${f(14 + r() * 18)}px;animation-duration:${f((fx === 'storm' ? .45 : .7) + r() * .4)}s;animation-delay:-${f(r() * 2)}s;opacity:${f(.35 + r() * .5)}`);
    if (fx === 'snow') for (let i = 0; i < n(60); i++) { const z = 2 + r() * 5; add('lw-snow', `top:${f(r() * 100)}%;left:${f(r() * 100)}%;width:${f(z)}px;height:${f(z)}px;animation-duration:${f(7 + r() * 8)}s;animation-delay:-${f(r() * 14)}s;opacity:${f(.5 + r() * .5)}`); }
    if (fx === 'cool') for (let i = 0; i < n(16); i++) { const z = 8 + r() * 8, c = ['#e3a34a', '#c96b2c', '#f1c56b', '#b5562a'][i % 4]; add('lw-leaf', `top:${f(r() * 100)}%;left:${f(r() * 100)}%;width:${f(z)}px;height:${f(z * .7)}px;background:${c};animation-duration:${f(9 + r() * 7)}s;animation-delay:-${f(r() * 14)}s;opacity:.85`); }
    if (fx === 'cloud' || fx === 'storm') for (let i = 0; i < Math.round((fx === 'storm' ? 3 : 5) * scale + .5); i++) { const w = 220 + r() * 260; add('lw-cloud', `top:${f(r() * 45 - 10)}%;left:0;width:${f(w)}px;height:${f(w * .42)}px;animation-duration:${f(50 + r() * 40)}s;animation-delay:-${f(r() * 60)}s;opacity:${fx === 'storm' ? .55 : .9}`); }
    if (fx === 'fog') for (let i = 0; i < 4; i++) add('lw-fog', `top:${f(15 + i * 20)}%;height:${f(30 + r() * 20)}%;animation-duration:${f(14 + r() * 10)}s;animation-delay:-${f(r() * 10)}s`);
    if (fx === 'night' || fx === 'newyear' || fx === 'loy') for (let i = 0; i < n(fx === 'night' ? 60 : 30); i++) { const z = .8 + r() * 2; add('lw-star', `left:${f(r() * 100)}%;top:${f(r() * 70)}%;width:${f(z)}px;height:${f(z)}px;animation-duration:${f(2 + r() * 4)}s;animation-delay:-${f(r() * 5)}s;opacity:${f(.4 + r() * .6)}`); }
    if (fx === 'sun' || fx === 'heat' || fx === 'cny') for (let i = 0; i < n(18); i++) { const z = 3 + r() * 5, c = fx === 'cny' ? 'rgba(255,205,80,.9)' : fx === 'heat' ? 'rgba(255,190,110,.75)' : 'rgba(255,245,200,.7)'; add('lw-mote', `left:${f(r() * 100)}%;top:${f(10 + r() * 80)}%;width:${f(z)}px;height:${f(z)}px;background:${c};box-shadow:0 0 8px ${c};animation-duration:${f(4 + r() * 4)}s;animation-delay:-${f(r() * 6)}s`); }
    if (fx === 'newyear') { const cols = ['#ffd36b', '#ff7a8a', '#8fd3ff', '#b6ff9a', '#ffffff']; for (let b = 0; b < 5; b++) { const x = 12 + r() * 76, y = 10 + r() * 40, del = f(b * 1.1 + r()), c = cols[b % 5]; for (let i = 0; i < 14; i++) add('lw-spark', `left:${f(x)}%;top:${f(y)}%;background:${c};box-shadow:0 0 6px ${c};--a:${i * 26}deg;--r:${f((50 + r() * 30) * scale)}px;animation-duration:2.6s;animation-delay:${del}s`); } }
    if (fx === 'cny') { const m = Math.max(1, Math.round(6 * scale)); for (let i = 0; i < m; i++) { const z = 30 + r() * 14; add('lw-lantern', `left:${f(6 + i * (88 / m))}%;width:${f(z)}px;height:${f(z * 1.15)}px;top:${f(r() * 6 - 4)}%;border-radius:45%;background:radial-gradient(circle at 50% 40%,#ff6b4a,#c8141e 70%);box-shadow:0 0 16px rgba(255,80,40,.5);animation-duration:${f(2.6 + r() * 1.6)}s;animation-delay:-${f(r() * 2)}s`); } }
    if (fx === 'loy') for (let i = 0; i < n(12); i++) { const z = 12 + r() * 12; add('lw-khom', `bottom:${f(r() * 90)}%;left:${f(r() * 95)}%;width:${f(z)}px;height:${f(z * 1.25)}px;animation-duration:${f(14 + r() * 10)}s;animation-delay:-${f(r() * 22)}s;opacity:${f(.7 + r() * .3)}`); }
    if (fx === 'songkran') { for (let i = 0; i < n(30); i++) add('lw-drop', `top:${f(r() * 100)}%;left:${f(r() * 100)}%;animation-duration:${f(1.1 + r() * .8)}s;animation-delay:-${f(r() * 2)}s;opacity:${f(.5 + r() * .4)}`); for (let i = 0; i < Math.round(5 * scale + .5); i++) { const z = 40 + r() * 50; add('lw-ripple', `left:${f(r() * 85)}%;top:${f(65 + r() * 28)}%;width:${f(z)}px;height:${f(z * .4)}px;animation-duration:${f(2.4 + r())}s;animation-delay:-${f(r() * 3)}s`); } }
    return out;
  }
  const HEART = '<path fill="currentColor" d="M12 21s-7.5-4.6-9.6-9.3C.9 8.3 3 4.5 6.7 4.5c2.1 0 3.5 1.1 4.3 2.4.8-1.3 2.2-2.4 4.3-2.4 3.7 0 5.8 3.8 4.3 7.2C19.5 16.4 12 21 12 21z"/>';
  const TINT = { rain: 'rgba(20,40,60,.18)', storm: 'rgba(10,22,40,.34)', cloud: 'rgba(60,80,90,.10)', heat: 'rgba(255,140,40,.06)', night: 'rgba(5,12,30,.30)', snow: 'rgba(20,40,70,.12)', newyear: 'rgba(5,12,30,.30)', cny: 'rgba(120,10,10,.10)', loy: 'rgba(5,12,30,.30)' };
  function paint(layer, fx, cfg, side) {
    const k = { s: .55, m: 1, l: 1.6 }[cfg.level] || 1, scale = Math.min(1, Math.max(.4, side.clientWidth / 700)) * (side.clientWidth < 600 ? .6 : 1);
    let h = particles(fx, k, scale).map(p => `<i class="${p[0]}" style="${p[1]}"></i>`).join('');
    if (fx === 'valentine') { let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < Math.max(1, Math.round(14 * k * scale)); i++) { const z = 12 + r() * 16; h += `<svg class="lw-heart" viewBox="0 0 24 24" style="color:${['#ff7a9a', '#ffb3c7', '#ff4f7b'][i % 3]};bottom:${(r() * 90).toFixed(1)}%;left:${(r() * 95).toFixed(1)}%;width:${z.toFixed(1)}px;height:${z.toFixed(1)}px;animation-duration:${(9 + r() * 7).toFixed(1)}s;animation-delay:-${(r() * 14).toFixed(1)}s;opacity:${(.6 + r() * .35).toFixed(2)}">${HEART}</svg>`; } }
    if (fx === 'sun') h = '<i class="lw-rays"></i>' + h;
    if (fx === 'heat') h = '<i class="lw-haze"></i>' + h;
    if (fx === 'night') h += '<i class="lw-shoot"></i>';
    if (fx === 'storm' && cfg.flash) h += '<i class="lw-flash"></i>';
    layer.style.background = TINT[fx] || '';
    layer.innerHTML = h; layer.dataset.fx = fx;
  }

  // ===== ข้อมูลจากเซิร์ฟเวอร์ =====
  let cfg = clean(load(CFG_CACHE)), nowData = load(NOW_CACHE), here = null, hereState = 'off', fetched = false;
  function regionWx() { return nowData && nowData.wx && nowData.wx.region === cfg.region ? nowData.wx : null; }
  async function refresh() {
    if (fetched || !window.fetch || !base()) return; fetched = true;
    try {
      const r = await fetch(base() + '/theme-api?key=login_weather', { cache: 'no-store' }); const p = await r.json();
      if (p && p.ok && p.config) { cfg = clean(p.config); save(CFG_CACHE, p.config); }
    } catch (e) { /* ใช้ค่าในเครื่อง */ }
    try {
      if (cfg.mode !== 'off') {
        const r = await fetch(base() + '/wx-api?action=now&region=' + encodeURIComponent(cfg.region)); const p = await r.json();
        if (p && p.ok) { nowData = { wx: p.wx || null, greet: p.greet || {}, day: p.day }; save(NOW_CACHE, nowData); }
      }
    } catch (e) { /* ไม่มีข้อมูล = ใช้เทศกาล/ฤดูกาล */ }
    render(true);
  }

  // ===== ปุ่มหมุด (ดูอากาศที่นี่) =====
  const PIN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-6.5-6.2-6.5-11.2a6.5 6.5 0 0 1 13 0C18.5 14.8 12 21 12 21z"/><circle cx="12" cy="9.8" r="2.3"/></svg>';
  const BACK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/></svg>';
  let msgT = 0;
  function hereUi(box, msg) {
    const b = box.querySelector('button'), s = box.querySelector('span');
    b.innerHTML = hereState === 'busy' ? '<i class="lw-spin"></i>' : hereState === 'on' ? BACK : PIN;
    b.setAttribute('aria-pressed', hereState === 'on' ? 'true' : 'false');
    const lab = hereState === 'on' ? 'กลับไปใช้อากาศ' + (REGION_TH[cfg.region] || '') : 'ดูสภาพอากาศตรงที่เครื่องนี้อยู่';
    b.setAttribute('aria-label', lab); b.title = lab;
    clearTimeout(msgT);
    s.textContent = msg || (hereState === 'on' && here ? (here.temp != null ? here.temp + '° ' : '') + (here.t || '') + ' · ตรงที่คุณอยู่' : '');
    if (msg) msgT = setTimeout(() => { s.textContent = ''; }, 3500);
  }
  function onHere(box) {
    if (hereState === 'busy') return;
    if (hereState === 'on') { hereState = 'off'; here = null; hereUi(box); render(true); return; }
    if (!navigator.geolocation) { hereUi(box, 'เครื่องนี้หาตำแหน่งไม่ได้'); return; }
    hereState = 'busy'; hereUi(box);
    navigator.geolocation.getCurrentPosition(async pos => {
      try {
        const u = base() + '/wx-api?action=here&lat=' + pos.coords.latitude.toFixed(2) + '&lon=' + pos.coords.longitude.toFixed(2);
        const r = await fetch(u); const p = await r.json();
        if (!p || !p.ok || !p.wx) throw new Error((p && p.error) || '');
        here = p.wx; hereState = 'on'; hereUi(box); render(true);
      } catch (e) { hereState = 'off'; hereUi(box, (e && e.message) || 'ยังดูอากาศที่นี่ไม่ได้'); }
    }, () => { hereState = 'off'; hereUi(box, 'ไม่ได้อนุญาตให้ใช้ตำแหน่ง'); }, { timeout: 12000, maximumAge: 600000, enableHighAccuracy: false });
  }
  function placeHere(sec, side, box) {   // มือถือ: มุมล่างขวาของแถบภาพ (เหนือการ์ดที่ซ้อนขึ้นมา)
    if (side.getBoundingClientRect().width >= sec.getBoundingClientRect().width - 2) {
      const main = sec.querySelector('.lh-main'), lap = main ? Math.max(0, side.getBoundingClientRect().bottom - main.getBoundingClientRect().top) : 56;
      box.style.top = Math.max(8, side.offsetTop + side.offsetHeight - lap - 30) + 'px';
    } else box.style.top = '';
  }

  // ===== ติดตั้งบนหน้า =====
  let shownFx = null, shownGreet = null, timer = 0;
  function render(force) {
    const sec = document.querySelector('#root section.login.lh');
    if (!sec || sec.dataset.shr) return;
    const side = sec.querySelector(':scope > .lh-side'); if (!side) return;
    if (!document.querySelector('link[data-lw]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = CSS; l.dataset.lw = '1'; document.head.appendChild(l); }
    const now = new Date(), wx = hereState === 'on' && here ? here : regionWx();
    const fx = pick(cfg, now, wx);
    let layer = side.querySelector(':scope > .lw-fx');
    if (!layer) { layer = document.createElement('div'); layer.className = 'lw-fx'; layer.setAttribute('aria-hidden', 'true'); side.insertBefore(layer, side.querySelector(':scope > .lh-top')); force = true; }
    layer.classList.toggle('lw-light', ['8', '35'].includes(sec.dataset.lh));
    if (force || shownFx !== fx) { if (fx) paint(layer, fx, cfg, side); else { layer.innerHTML = ''; layer.style.background = ''; } shownFx = fx; }
    // คำทักทาย + ป้ายอุณหภูมิ (ไม่บังคับ)
    const top = side.querySelector(':scope > .lh-top');
    let g = top && top.querySelector('.lw-greet');
    if (top && !g) { g = document.createElement('p'); g.className = 'lw-greet'; const d = top.querySelector('.lh-date'); if (d) d.after(g); else top.appendChild(g); }
    const text = greetOf(cfg, fx, now, nowData && nowData.day === dayKey(now) ? nowData.greet : null);
    const wxShow = wx && cfg.temp ? (wx.temp != null ? wx.temp + '° ' : '') + (wx.t || '') + ' · ' + (hereState === 'on' ? 'ตรงที่คุณอยู่' : REGION_TH[cfg.region]) : '';
    const key = text + '|' + wxShow;
    if (g && (force || shownGreet !== key)) { g.textContent = text; if (wxShow) { const t = document.createElement('span'); t.className = 'lw-temp'; t.textContent = wxShow; g.appendChild(t); } g.hidden = !text && !wxShow; shownGreet = key; }
    // ปุ่มหมุด (อยู่นอก .lh-side ที่ซ่อนจากโปรแกรมอ่านหน้าจอ เพื่อให้กดด้วยคีย์บอร์ด/โปรแกรมอ่านหน้าจอได้)
    let box = sec.querySelector(':scope > .lw-here');
    if (cfg.here && cfg.mode === 'auto') {
      if (!box) { box = document.createElement('div'); box.className = 'lw-here'; box.innerHTML = '<button type="button"></button><span aria-live="polite"></span>'; box.querySelector('button').addEventListener('click', e => { e.preventDefault(); onHere(box); }); sec.appendChild(box); hereUi(box); }
      placeHere(sec, side, box);
    } else if (box) box.remove();
  }
  function start() {
    render(false);
    if (!timer) timer = setInterval(() => { if (document.querySelector('#root section.login.lh')) render(false); }, 60000);   // ช่วงเวลาเปลี่ยน → คำทักทาย/กลางคืน
  }
  document.addEventListener('visibilitychange', () => { const l = document.querySelector('.lw-fx'); if (l) l.classList.toggle('lw-paused', document.hidden); });
  window.addEventListener('resize', () => { const sec = document.querySelector('#root section.login.lh'), box = sec && sec.querySelector(':scope > .lw-here'), side = sec && sec.querySelector(':scope > .lh-side'); if (box && side) placeHere(sec, side, box); });
  const obs = new MutationObserver(() => { const sec = document.querySelector('#root section.login.lh'); if (sec && !sec.querySelector(':scope > .lh-side > .lw-fx') && !sec.dataset.shr) { start(); refresh(); } });
  const go = () => { obs.observe(document.body, { childList: true, subtree: true }); start(); setTimeout(refresh, 300); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
  window.LOGIN_WEATHER = { clean, festOf, slotOf, pick, greetOf, poolOf, G, EFFECTS };
})();
