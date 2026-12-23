/* app-icon.js — ไอคอนแอปตามแบบที่ Owner เลือก (Owner App › Theme › App Icon · 23 ธ.ค. 2569 · เจ้าของร้าน)
 * โหลดใน <head> ต่อจาก <link rel="manifest"> ทุกหน้าที่ติดตั้งเป็นแอปได้ (index · owner · clock · staff-portal · finance-controller · hr-controller · apps)
 * ทำ: เปลี่ยน manifest (Android / คอม) · apple-touch-icon (iPhone / iPad) · favicon · รูปไอคอนบนหน้า (ปุ่มติดตั้ง / หน้ากำลังเปิด / ลิงก์แอป · รูปที่มี data-ai-keep ไม่แตะ)
 *   ไปเป็นไฟล์ของแบบนั้นใน icons/set/<แบบ>/ (สร้างด้วย tools/app-icons.py · ชื่อไฟล์เดิม → ไฟล์อื่นที่อ่านชื่อ manifest ยังทำงานเหมือนเดิม)
 * แอป: owner · staff (หลังร้าน / Staff Portal) · clock (ลงเวลา) · fin · hr (Controller · ตาม manifest ตอนนั้น — controller-portal.js สลับได้)
 * ค่า theme-api key app_icons (สาธารณะ) · จำในเครื่อง amz.appicon.v1 · **รหัสแบบต้องตรงกับ theme-api/app-icons.js + tools/app-icons.py**
 * ข้อจำกัดของเครื่อง: ไอคอนที่ติดตั้งไว้แล้ว iPhone/iPad ไม่เปลี่ยนเอง (ลบไอคอนแล้วเพิ่มลงหน้าจอโฮมใหม่) · Android อัปเดตเองภายหลัง (บางเครื่อง) หรือติดตั้งใหม่ */
(function () {
  'use strict';
  const STYLES = ['default', 'royal', 'cream', 'midnight', 'latte', 'matcha', 'sunrise', 'ocean', 'mono', 'noir', 'glass', 'berry', 'line'];
  const NAMES = { default: 'แบบเดิม', royal: 'เขียวทอง', cream: 'ครีมเขียว', midnight: 'กลางคืน', latte: 'ลาเต้', matcha: 'มัทฉะ', sunrise: 'อาทิตย์ขึ้น', ocean: 'ทะเล', mono: 'ขาวเรียบ', noir: 'ดำทอง', glass: 'กระจก', berry: 'เบอร์รี่', line: 'เส้นทอง' };
  const APPS = { owner: 'Owner', staff: 'Staff Portal', clock: 'ลงเวลา', fin: 'Finance Controller', hr: 'HR Controller' };
  const KEY = { owner: 'owner', staff: 'app', clock: 'clock', fin: 'ctrl-fin', hr: 'ctrl-hr' };   // แอป → ชื่อไฟล์ไอคอน
  const BY_KEY = Object.fromEntries(Object.entries(KEY).map(([a, k]) => [k, a]));
  const MAN = { 'owner.webmanifest': 'owner', 'manifest.webmanifest': 'staff', 'staff-portal.webmanifest': 'staff', 'clock.webmanifest': 'clock', 'finance-controller.webmanifest': 'fin', 'hr-controller.webmanifest': 'hr' };
  const CACHE = 'amz.appicon.v1';
  const ICON_RE = /^(.*?)icons\/(?:set\/[a-z]+\/)?(owner|app|clock|ctrl-fin|ctrl-hr)-(192|512|apple|maskable)\.png(\?.*)?$/;
  const MAN_RE = /^(.*?)(?:icons\/set\/[a-z]+\/)?((?:owner|manifest|staff-portal|clock|finance-controller|hr-controller)\.webmanifest)(\?.*)?$/;

  function clean(c) {
    const src = (c && c.apps && typeof c.apps === 'object') ? c.apps : {};
    const apps = {};
    Object.keys(APPS).forEach(a => { apps[a] = STYLES.includes(src[a]) ? src[a] : 'default'; });
    return { apps };
  }
  let cfg = clean(null);
  try { cfg = clean(JSON.parse(localStorage.getItem(CACHE) || 'null')); } catch (e) { /* */ }
  const pv = /[?&]ai=([a-z]+)/.exec(location.search);
  if (pv && STYLES.includes(pv[1])) Object.keys(cfg.apps).forEach(a => { cfg.apps[a] = pv[1]; });   // ดูตัวอย่าง ?ai=<แบบ>

  /** ที่อยู่ไฟล์ไอคอน · size = 192 | 512 | apple */
  function src(app, style, size) {
    const k = KEY[app] || 'app', s = style || cfg.apps[app] || 'default';
    return s === 'default' ? 'icons/' + k + '-' + size + '.png' : 'icons/set/' + s + '/' + k + '-' + size + '.png';
  }
  function swapIcon(url, appOverride) {
    const m = ICON_RE.exec(url || '');
    if (!m) return url;
    const app = appOverride || BY_KEY[m[2]], s = cfg.apps[app] || 'default';
    let size = m[3], k = KEY[app] || m[2];
    if (s !== 'default' && size === 'maskable') size = '512';   // ชุดใหม่ใช้ภาพ 512 เป็น maskable ได้
    return m[1] + (s === 'default' ? 'icons/' : 'icons/set/' + s + '/') + k + '-' + size + '.png';
  }
  function manApp() {
    const l = document.querySelector('link[rel="manifest"]'), m = l && MAN_RE.exec(l.getAttribute('href') || '');
    return m ? MAN[m[2]] : '';
  }
  let busy = false;
  function apply() {
    if (busy) return; busy = true;
    try {
      const l = document.querySelector('link[rel="manifest"]');
      if (l) {
        const h = l.getAttribute('href') || '', m = MAN_RE.exec(h);
        if (m) {
          const s = cfg.apps[MAN[m[2]]] || 'default';
          const want = m[1] + (s === 'default' ? '' : 'icons/set/' + s + '/') + m[2] + (m[3] || '');
          if (want !== h) l.setAttribute('href', want);
        }
      }
      const app = manApp();
      document.querySelectorAll('link[rel="apple-touch-icon"],link[rel="icon"]').forEach(x => {
        const h = x.getAttribute('href') || '', w = swapIcon(h, app || undefined);   // ไอคอนของหน้า = แอปที่จะติดตั้ง (หลังร้านที่ Controller เปิด = แอป Controller)
        if (w !== h) x.setAttribute('href', w);
      });
      document.querySelectorAll('img[src*="icons/"]:not([data-ai-keep])').forEach(x => {
        const h = x.getAttribute('src') || '', w = swapIcon(h);
        if (w !== h) x.setAttribute('src', w);
      });
    } finally { busy = false; }
  }
  apply();
  new MutationObserver(apply).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['href', 'src'] });
  async function refresh() {
    try {
      const base = (typeof AMZ_API === 'string' && AMZ_API) ? AMZ_API.replace(/\/[^/]*$/, '') : '';
      if (!base) return;   // หน้าที่ไม่โหลด config.js (หน้ากำลังเปิดของแอป) ใช้ค่าที่จำในเครื่อง
      const r = await fetch(base + '/theme-api?key=app_icons', { cache: 'no-store' }), p = await r.json();
      if (p && p.ok && p.config) {
        const c = clean(p.config);
        try { localStorage.setItem(CACHE, JSON.stringify(c)); } catch (e) { /* */ }
        if (!/[?&]ai=/.test(location.search)) { cfg = c; apply(); }
      }
    } catch (e) { /* ใช้ค่าในเครื่อง */ }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(refresh, 300)); else setTimeout(refresh, 300);
  window.APP_ICON = { STYLES, NAMES, APPS, KEY, clean, src, swapIcon, apply, get config() { return cfg; }, set config(c) { cfg = clean(c); apply(); } };
})();
