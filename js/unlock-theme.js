/* unlock-theme.js — Theme หน้าปลดล็อกแอปด้วยรหัส 6 หลัก บนมือถือ / iPad (20 ธ.ค. 2569 · เจ้าของร้าน)
 * แต่งหน้ารหัสเดิม 2 แบบ โดยไม่แตะการปลดล็อก: #applock (app-lock.js · แอป Staff / Controller / หลังร้าน) · #owner-lock (owner-pwa-lock.js · แอป Owner บนมือถือ)
 * วอลเปเปอร์ 20 แบบ (WALLS ด้านล่าง · รหัสต้องตรงกับ theme-api/unlock-screen.js) + รูปของร้านเองแยกอุปกรณ์ (iPhone · Android · iPad แนวตั้ง/แนวนอน)
 * ปุ่มรหัส 6 แบบ · ตั้งแยก 4 แอป (owner · staff · fin · hr) ที่ Owner App › Theme › Unlock Screen (js/owner-unlock.js) · ค่า theme-api key unlock_screen
 * แอปไหน: owner.html = owner · ?app=fin|hr · ชื่อผู้ใช้ที่ผูกเครื่อง f_/fv_ = fin · h_ = hr · owner_ = owner · อื่น = staff
 * ใช้เฉพาะจอสัมผัส (มือถือ / iPad) · คอม = หน้ารหัสเดิม · จำค่าในเครื่อง (ไม่ต้องรอเน็ตตอนเปิดแอป) · app-lock-early.js ใช้พื้นล่าสุด (amz.unlock.last) */
(function () {
  'use strict';
  const CACHE = 'amz.unlock.v1', LAST = 'amz.unlock.last';
  const WALLS = [
    { id: 'forest', name: 'ป่าใบไม้', apps: ['staff', 'owner'], ink: 'l', pad: 'glass', bg: 'linear-gradient(160deg,#17694A 0%,#0E4A35 48%,#093B2C 100%)',
      deco: ['left:-30%;right:-30%;bottom:-6%;height:38%;border-radius:50%;background:radial-gradient(ellipse at 20% 80%,rgba(116,190,88,.75),transparent 55%),radial-gradient(ellipse at 80% 70%,rgba(130,194,83,.6),transparent 50%);filter:blur(6px)'] },
    { id: 'latte', name: 'ลาเต้อาร์ต', apps: ['staff'], ink: 'l', pad: 'ring', bg: 'linear-gradient(170deg,#7a4b2d,#4a2a17)',
      deco: ['left:50%;bottom:-24%;width:150%;aspect-ratio:1;transform:translateX(-50%);border-radius:50%;background:repeating-radial-gradient(circle,#f4e2c8 0 7%,#c48f5f 7% 11%);opacity:.32'] },
    { id: 'beans', name: 'เมล็ดกาแฟ', apps: ['staff', 'owner'], ink: 'l', pad: 'tile', bg: 'radial-gradient(ellipse 7px 10px at 50% 50%,#8a5530 0 70%,transparent 74%) 0 0/34px 34px,radial-gradient(ellipse 7px 10px at 50% 50%,#6e4122 0 70%,transparent 74%) 17px 17px/34px 34px,#2e1b10',
      deco: ['inset:0;background:linear-gradient(180deg,rgba(46,27,16,.92) 0 46%,rgba(46,27,16,.35) 100%)'] },
    { id: 'matcha', name: 'มัทฉะ', apps: ['staff'], ink: 'd', pad: 'min', bg: 'linear-gradient(175deg,#eef6e4 0%,#c9e4b4 45%,#8cbf72 100%)',
      deco: ['right:-20%;top:18%;width:70%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle,rgba(255,255,255,.65),transparent 70%)'] },
    { id: 'sunrise', name: 'เช้าตรู่', apps: ['staff', 'hr'], ink: 'l', pad: 'glass', bg: 'linear-gradient(180deg,#cf6a4e 0%,#b24f66 45%,#4e2a63 100%)',
      deco: ['right:-14%;top:-10%;width:58%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle,#ffe8a6,#ffc46b 60%,transparent 72%);opacity:.6'] },
    { id: 'pastel', name: 'พาสเทล', apps: ['staff', 'hr'], ink: 'd', pad: 'pill', bg: 'linear-gradient(140deg,#fde2e4 0%,#e2ece9 50%,#cddafd 100%)', deco: [] },
    { id: 'rain', name: 'ฝนพรำ', apps: ['staff'], ink: 'l', pad: 'glass', bg: 'linear-gradient(180deg,#3d5a73,#1f3346)',
      deco: ['inset:0;background:radial-gradient(circle at 20% 30%,rgba(255,255,255,.35) 0 2px,transparent 3px) 0 0/38px 52px,radial-gradient(circle at 60% 70%,rgba(255,255,255,.25) 0 3px,transparent 4px) 0 0/57px 61px'] },
    { id: 'andaman', name: 'ทะเลอันดามัน', apps: ['staff', 'owner'], ink: 'l', pad: 'ring', bg: 'linear-gradient(180deg,#8fdcec 0%,#1e88a8 55%,#0b4f6c 100%)',
      deco: ['left:-20%;right:-20%;bottom:-8%;height:30%;border-radius:50% 50% 0 0;background:#0b4f6c;box-shadow:0 -10px 0 rgba(255,255,255,.25)'] },
    { id: 'mist', name: 'ภูเขาหมอก', apps: ['owner', 'hr'], ink: 'd', pad: 'min', bg: 'linear-gradient(180deg,#eef2f5,#b9c8d4)',
      deco: ['left:-10%;right:-10%;bottom:0;height:32%;background:#8aa0b2;clip-path:polygon(0 70%,22% 25%,40% 60%,62% 10%,82% 55%,100% 30%,100% 100%,0 100%);opacity:.55', 'left:-10%;right:-10%;bottom:0;height:22%;background:#6b8296;clip-path:polygon(0 60%,18% 30%,38% 70%,58% 35%,80% 75%,100% 45%,100% 100%,0 100%);opacity:.6'] },
    { id: 'blossom', name: 'ดอกไม้บาน', apps: ['hr', 'staff'], ink: 'd', pad: 'pill', bg: 'linear-gradient(180deg,#fff3f5,#ffd3de)',
      deco: ['inset:0;background:radial-gradient(ellipse 6px 4px at 50% 50%,rgba(255,138,170,.55) 0 70%,transparent 75%) 0 0/46px 58px,radial-gradient(ellipse 5px 3px at 50% 50%,rgba(255,170,190,.5) 0 70%,transparent 75%) 23px 29px/46px 58px'] },
    { id: 'gold', name: 'ดำทอง', apps: ['owner'], ink: 'l', pad: 'ring', gold: 1, bg: 'radial-gradient(circle at 75% 20%,rgba(212,175,55,.28),transparent 45%),repeating-linear-gradient(135deg,rgba(212,175,55,.07) 0 1px,transparent 1px 22px),#111',
      deco: [] },
    { id: 'marble', name: 'หินอ่อน', apps: ['owner', 'fin'], ink: 'd', pad: 'min', bg: 'linear-gradient(135deg,#f7f5f1,#e4e0d8)',
      deco: ['left:-30%;top:30%;width:160%;height:2px;background:rgba(120,110,100,.14);transform:rotate(-24deg)', 'left:-30%;top:52%;width:160%;height:1px;background:rgba(120,110,100,.16);transform:rotate(-18deg)', 'left:-30%;top:70%;width:160%;height:3px;background:rgba(150,140,130,.18);transform:rotate(-30deg);filter:blur(1px)'] },
    { id: 'city', name: 'เมืองยามค่ำ', apps: ['owner', 'fin'], ink: 'l', pad: 'glass', bg: 'linear-gradient(180deg,#0b1026 0%,#1d2b64 100%)',
      deco: ['left:0;right:0;bottom:0;height:22%;background:linear-gradient(90deg,#0a0f22 0 9%,transparent 9% 11%,#0a0f22 11% 24%,transparent 24% 26%,#0a0f22 26% 33%,transparent 33% 35%,#0a0f22 35% 52%,transparent 52% 54%,#0a0f22 54% 63%,transparent 63% 65%,#0a0f22 65% 82%,transparent 82% 84%,#0a0f22 84%);clip-path:polygon(0 40%,9% 40%,9% 10%,24% 10%,24% 55%,33% 55%,33% 25%,52% 25%,52% 0,63% 0,63% 45%,82% 45%,82% 20%,100% 20%,100% 100%,0 100%)', 'inset:0 0 30% 0;background:radial-gradient(circle,rgba(255,255,255,.7) 0 1px,transparent 1.5px) 0 0/31px 37px'] },
    { id: 'aurora', name: 'แสงเหนือ', apps: ['owner', 'hr'], ink: 'l', pad: 'sheet', bg: 'radial-gradient(ellipse at 30% 30%,rgba(46,204,150,.55),transparent 50%),radial-gradient(ellipse at 75% 45%,rgba(120,90,220,.5),transparent 50%),#06131f',
      deco: [] },
    { id: 'emerald', name: 'มรกต', apps: ['owner'], ink: 'l', pad: 'tile', bg: 'conic-gradient(from 30deg at 30% 40%,#0f3d2e,#1a5a43,#0c3326,#14503c,#0f3d2e)',
      deco: ['inset:0;background:conic-gradient(from 200deg at 75% 70%,transparent 0 25%,rgba(255,255,255,.06) 25% 50%,transparent 50%)'] },
    { id: 'graph', name: 'กราฟการเงิน', apps: ['fin'], ink: 'l', pad: 'ring', bg: 'repeating-linear-gradient(0deg,rgba(255,255,255,.05) 0 1px,transparent 1px 34px),repeating-linear-gradient(90deg,rgba(255,255,255,.05) 0 1px,transparent 1px 34px),linear-gradient(180deg,#0d1b2a,#1b3a5c)',
      deco: ['left:8%;right:8%;bottom:3%;height:10%;background:linear-gradient(90deg,#4fc3a1 0 10%,transparent 10% 14%,#4fc3a1 14% 24%,transparent 24% 28%,#4fc3a1 28% 38%,transparent 38% 42%,#4fc3a1 42% 52%,transparent 52% 56%,#4fc3a1 56% 66%,transparent 66% 70%,#7be0c0 70% 80%,transparent 80% 84%,#a8f0d8 84%);clip-path:polygon(0 80%,10% 80%,10% 100%,14% 100%,14% 60%,24% 60%,24% 100%,28% 100%,28% 66%,38% 66%,38% 100%,42% 100%,42% 40%,52% 40%,52% 100%,56% 100%,56% 30%,66% 30%,66% 100%,70% 100%,70% 12%,80% 12%,80% 100%,84% 100%,84% 0,100% 0,100% 100%,0 100%);opacity:.4'] },
    { id: 'copper', name: 'ทองแดง', apps: ['fin'], ink: 'l', pad: 'tile', bg: 'repeating-linear-gradient(90deg,rgba(255,190,140,.09) 0 1px,transparent 1px 26px),linear-gradient(160deg,#3a2418,#7a4a2a)', deco: [] },
    { id: 'people', name: 'คนเชื่อมกัน', apps: ['hr'], ink: 'd', pad: 'pill', bg: 'linear-gradient(160deg,#fff1e6,#f6c39c)',
      deco: ['inset:0;background:radial-gradient(circle,rgba(208,110,60,.45) 0 5px,transparent 6px) 0 0/64px 72px,radial-gradient(circle,rgba(208,110,60,.25) 0 3px,transparent 4px) 32px 36px/64px 72px'] },
    { id: 'coral', name: 'ปะการัง', apps: ['hr', 'staff'], ink: 'l', pad: 'sheet', bg: 'radial-gradient(ellipse at 20% 85%,#ffb199,transparent 45%),radial-gradient(ellipse at 85% 70%,#ff7f6e,transparent 50%),linear-gradient(180deg,#e2574c,#a83250)', deco: [] },
    { id: 'clean', name: 'มินิมอล', apps: ['owner', 'staff', 'fin', 'hr'], ink: 'd', pad: 'min', bg: '#f6f8f7',
      deco: ['right:-18%;top:-6%;width:70%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle,rgba(23,105,74,.18),transparent 70%)'] },
    ];
  const PADS = { glass: 'กระจกฝ้า', ring: 'วงกลมเส้น', min: 'ตัวเลขล้วน', tile: 'สี่เหลี่ยมมน', sheet: 'แผ่นด้านล่าง', pill: 'แคปซูล' };
  const APPS = { owner: 'Owner App', staff: 'Staff App', fin: 'Finance Controller', hr: 'HR Controller' };
  const DEVICES = { iphone: 'iPhone', android: 'Android', ipad_p: 'iPad แนวตั้ง', ipad_l: 'iPad แนวนอน' };
  const MODES = ['fixed', 'random', 'daily', 'time'];
  const ASSET_RE = /^https:\/\/ytxbnqosenolojifeikf\.supabase\.co\/storage\/v1\/object\/public\/theme-assets\/unlock\/u[0-9a-z]{4,16}-(iphone|android|ipad_p|ipad_l)-[0-9a-f]{12}\.(jpg|png|webp)$/;
  const APP_DEF = { mode: 'fixed', picks: ['forest'], pad: 'glass', avatar: true, greet: true, blur: false, haptic: true };   // ค่าเริ่ม = หน้าตาเดิม
  const one = (v, list, d) => list.includes(v) ? v : d, bool = (v, d) => typeof v === 'boolean' ? v : d;
  function clean(c) {
    c = c && typeof c === 'object' ? c : {};
    const ups = (Array.isArray(c.uploads) ? c.uploads : []).filter(u => u && /^u[0-9a-z]{4,16}$/.test(u.id)).slice(0, 20).map(u => {
      const files = {}; Object.keys(DEVICES).forEach(d => { const f = u.files && u.files[d]; if (typeof f === 'string' && ASSET_RE.test(f)) files[d] = f; });
      return { id: u.id, name: String(u.name || 'รูปของร้าน').slice(0, 40), files };
    });
    const ids = new Set(WALLS.map(w => w.id).concat(ups.map(u => 'u:' + u.id)));
    const apps = {};
    Object.keys(APPS).forEach(k => {
      const a = (c.apps && c.apps[k]) || {};
      let picks = (Array.isArray(a.picks) ? a.picks : []).filter(p => ids.has(p)); if (!picks.length) picks = APP_DEF.picks.slice();
      const mode = one(a.mode, MODES, APP_DEF.mode);
      apps[k] = { mode, picks: mode === 'fixed' ? picks.slice(0, 1) : picks.slice(0, 20), pad: one(a.pad, Object.keys(PADS), APP_DEF.pad),
        avatar: bool(a.avatar, true), greet: bool(a.greet, true), blur: bool(a.blur, false), haptic: bool(a.haptic, true) };
    });
    return { apps, uploads: ups };
  }
  const load = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  const save = (k, v) => { try { localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); } catch (e) { /* */ } };
  const ua = navigator.userAgent;
  const isIpad = /iPad/.test(ua) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(ua));
  const touch = isIpad || /iPhone|iPod|Android/i.test(ua);
  function device() { if (isIpad) return (window.matchMedia && matchMedia('(orientation: landscape)').matches) ? 'ipad_l' : 'ipad_p'; return /Android/i.test(ua) ? 'android' : 'iphone'; }
  const ORDER = { iphone: ['iphone', 'android', 'ipad_p', 'ipad_l'], android: ['android', 'iphone', 'ipad_p', 'ipad_l'], ipad_p: ['ipad_p', 'iphone', 'android', 'ipad_l'], ipad_l: ['ipad_l', 'ipad_p', 'android', 'iphone'] };
  /** รูปของร้าน: ใช้รูปของอุปกรณ์นี้ · ไม่มี = รูปที่ใกล้ที่สุด */
  function fileFor(up, dev) { for (const d of ORDER[dev] || ORDER.iphone) if (up.files[d]) return up.files[d]; return ''; }
  function slotIdx(h) { return h >= 5 && h < 11 ? 0 : h >= 11 && h < 14 ? 1 : h >= 14 && h < 18 ? 2 : h >= 18 && h < 22 ? 3 : 4; }
  const hash = s => { let x = 7; for (let i = 0; i < s.length; i++) x = (x * 31 + s.charCodeAt(i)) >>> 0; return x; };
  let rnd = null;
  /** เลือกวอลเปเปอร์ตามโหมด: แบบเดียว · สุ่มครั้งละหน้า · วันละแบบ · ตามช่วงเวลา (เช้า/กลางวัน/บ่าย/เย็น/ดึก) */
  function pickId(a, now) {
    const p = a.picks; if (p.length < 2 || a.mode === 'fixed') return p[0];
    if (a.mode === 'random') { if (rnd == null || rnd >= p.length) rnd = Math.floor(Math.random() * p.length); return p[rnd]; }
    if (a.mode === 'time') return p[slotIdx(now.getHours()) % p.length];
    const day = now.getFullYear() + '-' + (now.getMonth() + 1) + '-' + now.getDate();
    return p[hash(day) % p.length];
  }
  /** สิ่งที่จะวาด: { bg, deco[], ink, gold } */
  function resolve(cfg, app, now, dev) {
    const a = cfg.apps[app] || cfg.apps.staff, id = pickId(a, now || new Date());
    if (id && id.indexOf('u:') === 0) {
      const up = cfg.uploads.find(u => 'u:' + u.id === id), f = up && fileFor(up, dev || device());
      if (f) return { id, bg: 'linear-gradient(180deg,rgba(0,0,0,.30),rgba(0,0,0,.18) 40%,rgba(0,0,0,.48)),url("' + f + '") center/cover no-repeat #1b2a22', deco: [], ink: 'l', gold: false, a };
    }
    const w = WALLS.find(x => x.id === id) || WALLS[0];
    return { id: w.id, bg: w.bg, deco: w.deco, ink: w.ink, gold: !!w.gold, a };
  }
  function appOf(lock) {
    if (lock.id === 'owner-lock') return 'owner';
    const m = /[?&]app=(fin|hr)\b/.exec(location.search); if (m) return m[1];
    const d = load('amz.dev'), u = String((d && d.username) || '').toLowerCase();
    if (/^(f_|fv_)/.test(u)) return 'fin';
    if (/^h_/.test(u)) return 'hr';
    if (/^owner_/.test(u)) return 'owner';
    return 'staff';
  }

  /* ---------- หน้าตา: ใช้กับ #applock และ #owner-lock ---------- */
  const L = ['#applock', '#owner-lock'];
  const K = (sel, s) => L.map(l => s.replace(/@/g, l + sel)).join('\n');   // ทั้ง 2 หน้ารหัส (กฎละบรรทัด)
  const BTN = { '#applock': ' .al-pad button:not(.al-t):not([data-al="back"])', '#owner-lock': ' .ol-pad button:not(.ol-x)' };
  const PADC = { '#applock': ' .al-pad', '#owner-lock': ' .ol-pad' };
  const B = (cls, rule) => L.map(l => l + cls + BTN[l]).join(',') + '{' + rule + '}';
  const css = [
    K('.ut', '@:before,@:after{display:none}'),
    '#owner-lock.ut-ink-d .ol-t,#owner-lock.ut-ink-d .ol-s,#applock.ut-ink-d .al-hi,#applock.ut-ink-d .al-sub{color:#1f2d27}',
    K('.ut', '@>.ut-deco{position:absolute!important;z-index:0!important;pointer-events:none}'),
    K('.ut', '@>*:not(.ut-deco){position:relative;z-index:1}'),
    K('.ut-ink-d', '@{color:#1f2d27}'),
    L.map(l => l + '.ut-ink-d' + PADC[l] + ' button').join(',') + '{color:#1f2d27}',
    '#applock.ut-ink-d .al-dots i,#owner-lock.ut-ink-d .ol-dots i{border-color:rgba(31,45,39,.75)}#applock.ut-ink-d .al-dots i.on,#owner-lock.ut-ink-d .ol-dots i.on{background:#1f2d27}',
    '#applock.ut-ink-d .al-msg,#owner-lock.ut-ink-d .ol-msg{color:#9a4b00}#applock.ut-ink-d .al-logo{background:rgba(31,45,39,.08);border-color:rgba(31,45,39,.3)}#applock.ut-ink-d .al-logo .al-initial{color:#1f2d27}#owner-lock.ut-ink-d .ol-alt{color:#1f2d27;border-color:rgba(31,45,39,.4)}',
    '#applock.ut-noav .al-logo{display:none}',
    B('.ut-ink-d.ut-pad-glass', 'background:rgba(255,255,255,.55);border-color:rgba(31,45,39,.12)'),
    B('.ut-pad-ring', 'background:transparent;border:1.5px solid currentColor;box-shadow:none;font-weight:400'),
    B('.ut-gold.ut-pad-ring', 'border-color:#d4af37;color:#f3d98b'),
    '#applock.ut-gold .al-logo{border-color:#d4af37}',
    B('.ut-pad-min', 'background:transparent;border:0;box-shadow:none;font-weight:400'),
    B('.ut-pad-tile', 'border-radius:18px;aspect-ratio:1.25;height:auto!important;min-height:0!important;background:rgba(255,255,255,.14);border:0;box-shadow:none'),
    B('.ut-ink-d.ut-pad-tile', 'background:rgba(31,45,39,.07)'),
    B('.ut-pad-pill', 'border-radius:999px;aspect-ratio:1.55;height:auto!important;min-height:0!important;background:rgba(255,255,255,.2);border:0;box-shadow:none'),
    B('.ut-ink-d.ut-pad-pill', 'background:#fff;box-shadow:0 2px 8px rgba(31,45,39,.12)'),
    L.map(l => l + '.ut-pad-sheet' + PADC[l]).join(',') + '{background:rgba(255,255,255,.95);color:#1f2d27;border-radius:26px;padding:16px 18px;box-shadow:0 12px 30px rgba(0,0,0,.18)}',
    L.map(l => l + '.ut-pad-sheet' + PADC[l] + ' button').join(',') + '{color:#1f2d27}',
    // แผ่นด้านล่าง = ชิดขอบล่าง เต็มความกว้าง มุมบนโค้ง (ตรงกับตัวอย่างในหน้าตั้งค่า · 21 ธ.ค. 2569 · เจ้าของร้าน)
    K('.ut-pad-sheet', '@{justify-content:flex-start;padding-left:0;padding-right:0;padding-bottom:0}'),
    K('.ut-pad-sheet', '@:before{display:block;content:"";position:static;inset:auto;background:none;flex:1 1 0;order:-1;width:0;min-height:8px}'),
    K('.ut-pad-sheet', '@:after{display:block;content:"";position:static;inset:auto;background:none;flex:.6 1 0;order:5;width:0;min-height:12px}'),
    K('.ut-pad-sheet', '@>.ol-alt,@>.bio-go{order:2}'),
    L.map(l => l + '.ut-pad-sheet' + PADC[l]).join(',') + '{order:10;align-self:stretch;width:auto;max-width:none;margin:0;box-sizing:border-box;border-radius:26px 26px 0 0;padding:20px max(18px,calc((100% - 380px) / 2)) calc(20px + env(safe-area-inset-bottom));grid-template-columns:repeat(3,minmax(0,1fr));justify-content:stretch;gap:12px 14px;box-shadow:0 -4px 18px rgba(0,0,0,.06)}',
    '#owner-lock.ut-pad-sheet .ol-pad button.ol-x,#applock.ut-pad-sheet .al-pad button.al-t,#applock.ut-pad-sheet .al-pad button[data-al]{color:#1f2d27;opacity:1}',
    '#owner-lock.ut-pad-sheet .ol-pad button.ol-x,#applock.ut-pad-sheet .al-pad button.al-t{height:auto;min-height:0;aspect-ratio:auto;align-self:stretch;padding:0}',
    B('.ut-pad-sheet', 'border-radius:14px;aspect-ratio:1.45;height:auto!important;min-height:0!important;background:#eef2f0;border:0;box-shadow:none'),
    B('.ut-blur', '-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)'),
    '#owner-lock.ut-ink-d .ol-alt,#applock.ut-ink-d ~ .bio-go,#applock.ut-ink-d .bio-go,#owner-lock.ut-ink-d .bio-go{color:#1f2d27;border-color:rgba(31,45,39,.45);background:rgba(255,255,255,.55)}',
    // (ต้องอยู่ท้าย: จอเตี้ย ปุ่มแผ่นด้านล่างเตี้ยลง · ไม่ให้ไอคอน/หัวข้อถูกบีบ)
    '@media(max-height:700px){' + B('.ut-pad-sheet', 'aspect-ratio:2.1') + '}',
    K('.ut-pad-sheet', '@>*{flex-shrink:0}'),
    K('.ut-pad-sheet', '@{overflow-y:auto}'),
  ].join('\n');
  // ทุกกฎ !important: Theme ของระบบ (เช่น Forest ใน IT Control Center) ตั้งหน้ารหัสด้วย !important ไว้ (20 ธ.ค. 2569 · เจ้าของร้าน "ไม่เห็นเหมือน")
  const imp = c => c.replace(/\{([^}]*)\}/g, (m, b) => '{' + b.split(';').filter(x => x.trim()).map(d => /!important/.test(d) ? d : d + '!important').join(';') + '}');
  function ensureCss() { if (document.getElementById('ut-css')) return; const s = document.createElement('style'); s.id = 'ut-css'; s.textContent = imp(css); document.head.appendChild(s); }
  const GREET = ['อรุณสวัสดิ์', 'สวัสดีตอนกลางวัน', 'สวัสดีตอนบ่าย', 'สวัสดีตอนเย็น', 'สวัสดียามดึก'];
  function apply(lock) {
    const cfg = clean(load(CACHE));
    const app = appOf(lock), r = resolve(cfg, app, new Date()), a = r.a;
    ensureCss();
    // ยังไม่ได้ตั้ง (ป่าใบไม้ + กระจกฝ้า) = ไม่แต่งทับ → หน้าตาตาม Theme ของระบบเดิม
    if (r.id === 'forest' && a.pad === 'glass' && a.avatar && !a.blur) {
      [...lock.classList].forEach(c => { if (/^ut(-|$)/.test(c)) lock.classList.remove(c); });
      lock.style.removeProperty('background'); lock.querySelectorAll(':scope > .ut-deco').forEach(x => x.remove());
      if (lock.id === 'applock') try { localStorage.removeItem(LAST); } catch (e) { /* */ }
      greetHap(lock, a); return;
    }
    const want = ['ut', 'ut-ink-' + r.ink, 'ut-pad-' + a.pad].concat(r.gold ? ['ut-gold'] : [], a.blur ? ['ut-blur'] : [], a.avatar ? [] : ['ut-noav']);
    [...lock.classList].forEach(c => { if (/^ut(-|$)/.test(c) && !want.includes(c)) lock.classList.remove(c); });
    want.forEach(c => lock.classList.add(c));
    lock.style.setProperty('background', r.bg, 'important');
    if (!lock.querySelector(':scope > .ut-deco[data-w="' + r.id + '"]') || lock.querySelectorAll(':scope > .ut-deco').length !== r.deco.length) {
      lock.querySelectorAll(':scope > .ut-deco').forEach(x => x.remove());
      r.deco.forEach(st => { const d = document.createElement('div'); d.className = 'ut-deco'; d.dataset.w = r.id; d.setAttribute('aria-hidden', 'true'); d.style.cssText = st; lock.insertBefore(d, lock.firstChild); });
    }
    greetHap(lock, a);
    if (lock.id === 'applock') save(LAST, r.bg);
  }
  function greetHap(lock, a) {
    if (a.greet) { const hi = lock.querySelector('.al-hi'); if (hi && /^สวัสดี /.test(hi.textContent) && !hi.dataset.ut) { hi.dataset.ut = '1'; hi.textContent = GREET[slotIdx(new Date().getHours())] + ' ' + hi.textContent.replace(/^สวัสดี /, ''); } }
    if (a.haptic && !lock.dataset.utHap && navigator.vibrate) { lock.dataset.utHap = '1'; lock.addEventListener('pointerdown', e => { if (e.target.closest('button')) try { navigator.vibrate(8); } catch (_) { /* */ } }, true); }
  }
  let busy = false;
  function scan() {
    if (busy) return; busy = true;
    try { L.forEach(sel => { const el = document.querySelector(sel); if (el) apply(el); }); } finally { busy = false; }
  }
  async function refresh() {
    try {
      const base = (typeof AMZ_API === 'string' && AMZ_API) ? AMZ_API.replace(/\/[^/]*$/, '') : '';
      if (!base) return;
      const r = await fetch(base + '/theme-api?key=unlock_screen', { cache: 'no-store' }), p = await r.json();
      if (p && p.ok && p.config) { save(CACHE, p.config); scan(); }
    } catch (e) { /* ใช้ค่าในเครื่อง */ }
  }
  window.UNLOCK_THEME = { WALLS, PADS, APPS, DEVICES, MODES, clean, resolve, pickId, fileFor, device, appOf, slotIdx, GREET };
  if (!touch && !/[?&]ut=1/.test(location.search)) return;   // คอม: หน้ารหัสเดิม (ทดสอบบนคอมต่อท้าย ?ut=1)
  const obs = new MutationObserver(() => { if (document.getElementById('applock') || document.getElementById('owner-lock')) scan(); });
  const go = () => { obs.observe(document.body, { childList: true, subtree: true }); scan(); setTimeout(refresh, 400); };
  if (document.body) go(); else document.addEventListener('DOMContentLoaded', go);
})();
