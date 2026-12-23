/* Owner App › Theme › App Icon (23 ธ.ค. 2569 · เจ้าของร้าน "สร้าง icon app ให้สวยงาม มีหลายแบบ เปลี่ยนได้ ทุกแอพ รวมถึง controller")
 * ไอคอนแอปบนหน้าจอโฮม 12 แบบ + แบบเดิม · ตั้งแยก 5 แอป (Owner · Staff Portal · ลงเวลา · Finance Controller · HR Controller)
 * ภาพจาก icons/set/<แบบ>/ (tools/app-icons.py) · ตัวเปลี่ยนไอคอนบนหน้าแอป = js/app-icon.js (window.APP_ICON) · บันทึก theme-api key app_icons */
'use strict';
const OAI = { base: (typeof AMZ_API === 'string' && AMZ_API) ? AMZ_API.replace(/\/[^/]*$/, '') : '', data: null, draft: null, busy: false };
const oaiCopy = x => JSON.parse(JSON.stringify(x));
async function oaiFetch(path, method, body) {
  const r = await fetch(OAI.base + path, { method: method || 'GET', headers: { 'content-type': 'application/json', 'x-cms-session': S.token || '' }, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' });
  let p = null; try { p = await r.json(); } catch (e) { /* */ }
  if (!r.ok || !p || !p.ok) throw new Error((p && p.error) || 'ทำไม่สำเร็จ (' + r.status + ')');
  return p;
}
function oaiImg(app, style, size, cls) {
  return `<img class="${cls || ''}" data-ai-keep src="${esc(window.APP_ICON.src(app, style, size || 192))}" alt="" loading="lazy" width="60" height="60">`;
}
function oaiPage() {
  const A = window.APP_ICON, c = OAI.draft.apps, changed = JSON.stringify(OAI.draft) !== JSON.stringify(OAI.data.config);
  const all = A.STYLES.find(s => Object.values(c).every(v => v === s)) || '';
  const SHORT = { owner: 'Owner', staff: 'Staff Portal', clock: 'ลงเวลา', fin: 'Finance', hr: 'HR' };   // ชื่อใต้ไอคอนบนหน้าจอโฮมจริงสั้นแบบนี้
  const home = Object.keys(A.APPS).map(a => `<span class="oai-hi">${oaiImg(a, c[a], 192)}<small>${esc(SHORT[a] || A.APPS[a])}</small></span>`).join('');
  const allRow = A.STYLES.map(s => `<button type="button" class="oai-all${all === s ? ' on' : ''}" data-oai-all="${s}" aria-pressed="${all === s}" title="${esc(A.NAMES[s])}">
      <span class="oai-four">${['owner', 'staff', 'fin', 'hr'].map(a => oaiImg(a, s, 192)).join('')}</span><small>${esc(A.NAMES[s])}</small></button>`).join('');
  const rows = Object.keys(A.APPS).map(a => `<div class="oai-box"><div class="oai-rh">${oaiImg(a, c[a], 192, 'big')}<span><b>${esc(A.APPS[a])}</b><small>แบบที่เลือก: ${esc(A.NAMES[c[a]])}</small></span></div>
      <div class="oai-ths" role="group" aria-label="แบบไอคอน ${esc(A.APPS[a])}">${A.STYLES.map(s => `<button type="button" class="oai-th${c[a] === s ? ' on' : ''}" data-oai-app="${a}" data-oai-style="${s}" aria-pressed="${c[a] === s}" title="${esc(A.NAMES[s])}">${oaiImg(a, s, 192)}${c[a] === s ? '<em>✓</em>' : ''}<small>${esc(A.NAMES[s])}</small></button>`).join('')}</div></div>`).join('');
  return `<div class="oc-card oai"><h2>App Icon</h2>
    <p class="muted">ไอคอนของแอปบนหน้าจอโฮม (มือถือ · iPad · คอม) · เลือกแยกได้ทีละแอป หรือใช้แบบเดียวกันทุกแอป · ใช้กับการติดตั้งครั้งถัดไป และไอคอนในหน้าระบบ (ปุ่มติดตั้ง · หน้ากำลังเปิด) ภายใน 1–2 นาที</p>
    <style>
      .oai-grid{display:flex;gap:18px;align-items:flex-start;flex-wrap:wrap}.oai-main{flex:999 1 520px;min-width:0;display:grid;gap:14px}.oai-side{flex:1 1 250px;max-width:290px;display:grid;gap:10px;position:sticky;top:12px}
      .oai-box{border:1px solid #dfe8e3;border-radius:16px;padding:14px;background:#fff;display:grid;gap:12px}.oai-box>b{font-size:15.5px}
      .oai img{display:block;border-radius:22%;width:100%;height:auto;aspect-ratio:1;box-shadow:0 2px 6px rgba(16,36,27,.18)}
      .oai-rh{display:flex;gap:12px;align-items:center}.oai-rh img.big{width:52px;flex:none}.oai-rh b{display:block;font-size:15.5px;color:#1f2d27}.oai-rh small{color:#5b6b63;font-size:12.5px}
      .oai-ths{display:grid;grid-template-columns:repeat(auto-fill,minmax(64px,1fr));gap:10px 8px}
      .oai-th,.oai-all{border:0;background:none;padding:4px;border-radius:14px;cursor:pointer;display:grid;gap:4px;font:inherit;color:#4b5f55;text-align:center;position:relative}
      .oai-th.on,.oai-all.on{background:#E6F2EC;outline:2px solid #17694A}.oai-th:focus-visible,.oai-all:focus-visible{outline:3px solid #E7B873}
      .oai-th small,.oai-all small{font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .oai-th em{position:absolute;right:0;top:0;width:18px;height:18px;border-radius:50%;background:#17694A;color:#fff;font:normal 600 11px/18px sans-serif}
      .oai-alls{display:grid;grid-template-columns:repeat(auto-fill,minmax(78px,1fr));gap:10px 8px}.oai-four{display:grid;grid-template-columns:1fr 1fr;gap:4px}
      .oai-ph{border-radius:34px;padding:34px 16px 26px;background:linear-gradient(160deg,#5a7d8f,#2b3f4d 55%,#1c2a33);box-shadow:0 14px 34px -14px rgba(0,0,0,.5);display:grid;grid-template-columns:repeat(4,1fr);gap:16px 10px;align-content:start;min-height:360px;border:6px solid #111}
      .oai-hi{display:grid;gap:5px;justify-items:center}.oai-hi img{width:100%;max-width:56px}.oai-hi small{color:#fff;font-size:10.5px;text-align:center;line-height:1.2;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-shadow:0 1px 3px rgba(0,0,0,.6)}
      .oai-help{font-size:13px;color:#3e5148;background:#F6FAF8;border:1px solid #dfe8e3;border-radius:14px;padding:12px 14px;display:grid;gap:6px}.oai-help b{font-size:13.5px}.oai-help ol{margin:0;padding-left:20px;display:grid;gap:3px}
      .oai-bar{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:16px}
      @media(max-width:640px){.oai-side{position:static;max-width:none}.oai-ph{min-height:0}}
    </style>
    <div class="oai-grid"><div class="oai-main">
      <div class="oai-box"><b>ใช้แบบเดียวกันทุกแอป</b><small class="muted">กดครั้งเดียว ทุกแอปเปลี่ยนเป็นชุดเดียวกัน (สัญลักษณ์แต่ละแอปต่างกัน แยกออกง่าย) · ปรับรายแอปได้ด้านล่าง</small><div class="oai-alls">${allRow}</div></div>
      ${rows}
    </div>
    <div class="oai-side"><b>ตัวอย่างหน้าจอโฮม</b><div class="oai-ph" aria-label="ตัวอย่างไอคอนบนหน้าจอโฮม">${home}</div>
      <div class="oai-help"><b>เครื่องที่ติดตั้งแอปไว้แล้ว</b>
        <span>ไอคอนบนเครื่องไม่เปลี่ยนเอง ต้องเพิ่มใหม่ (ข้อมูลและการผูกเครื่องอยู่ครบ)</span>
        <b>iPhone / iPad</b><ol><li>กดค้างที่ไอคอนเดิม → ลบออกจากหน้าจอโฮม</li><li>เปิดลิงก์แอปใน Safari</li><li>กดปุ่มแชร์ → "เพิ่มไปยังหน้าจอโฮม"</li></ol>
        <b>Android</b><span>ติดตั้งใหม่จากปุ่มติดตั้ง หรือรอเครื่องอัปเดตไอคอนเอง (บางรุ่น ภายใน 1 วัน)</span></div></div></div>
    <div class="oai-bar"><button class="btn primary" data-oai-save${changed && !OAI.busy ? '' : ' disabled'}>${OAI.busy ? 'กำลังบันทึก…' : 'บันทึก'}</button>${changed ? '<button class="btn" data-oai-reset>ยกเลิกที่แก้</button>' : ''}
      <span class="muted">${OAI.data.updated_by ? 'แก้ล่าสุดโดย ' + esc(OAI.data.updated_by) + ' · ' + esc(new Date(OAI.data.updated_at).toLocaleString('th-TH')) : 'ยังไม่เคยตั้งค่า (ทุกแอปใช้ไอคอนเดิม)'}</span></div>
    <p id="oai-msg" role="status"></p></div>`;
}
function oaiRender(msg, bad) {
  const y = window.scrollY; ocMain(oaiPage()); window.scrollTo(0, y);
  const m = document.getElementById('oai-msg'); if (m && msg) { m.textContent = msg; m.className = 'status ' + (bad ? 'bad' : 'ok'); }
}
async function ocAppIconLoad() {
  try {
    if (!window.APP_ICON) throw new Error('ไม่พบไฟล์ไอคอนแอป (js/app-icon.js)');
    const p = await oaiFetch('/theme-api?key=app_icons&admin=1');
    p.config = window.APP_ICON.clean(p.config); OAI.data = p; OAI.draft = oaiCopy(p.config);
    oaiRender();
  } catch (e) { ocMain(`<div class="oc-card"><h2>App Icon</h2><p class="status bad">${esc(e.message)}</p></div>`); }
}
document.addEventListener('click', async e => {
  if (!OAI.draft || !e.target.closest || !e.target.closest('.oai')) return;
  const q = s => e.target.closest(s), c = OAI.draft.apps;
  let b;
  if ((b = q('[data-oai-style]'))) { c[b.dataset.oaiApp] = b.dataset.oaiStyle; return oaiRender(); }
  if ((b = q('[data-oai-all]'))) { Object.keys(c).forEach(a => { c[a] = b.dataset.oaiAll; }); return oaiRender(); }
  if (q('[data-oai-reset]')) { OAI.draft = oaiCopy(OAI.data.config); return oaiRender(); }
  if (q('[data-oai-save]')) {
    OAI.busy = true; oaiRender();
    try {
      const r = await oaiFetch('/theme-api', 'POST', { key: 'app_icons', config: OAI.draft });
      OAI.data = { ...OAI.data, config: window.APP_ICON.clean(r.config), updated_by: r.updated_by, updated_at: r.updated_at, version: r.version };
      OAI.draft = oaiCopy(OAI.data.config); OAI.busy = false;
      try { localStorage.setItem('amz.appicon.v1', JSON.stringify(OAI.data.config)); } catch (err) { /* */ }
      window.APP_ICON.config = OAI.data.config;   // ไอคอนของหน้านี้ (แอป Owner) เปลี่ยนทันที
      oaiRender(r.notice || 'บันทึกแล้ว');
    } catch (err) { OAI.busy = false; oaiRender(err.message, true); }
  }
});
