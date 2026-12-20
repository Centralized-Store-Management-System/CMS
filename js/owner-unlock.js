/* Owner App › Theme › Unlock Screen (20 ธ.ค. 2569 · เจ้าของร้าน)
 * หน้าปลดล็อกแอปด้วยรหัส 6 หลัก บนมือถือ / iPad · ตั้งแยก 4 แอป (Owner · Staff · Finance Controller · HR Controller)
 * วอลเปเปอร์ติดระบบ 20 แบบ (window.UNLOCK_THEME จาก js/unlock-theme.js) + รูปของร้านเองแยกอุปกรณ์ · ปุ่มรหัส 6 แบบ · โหมด แบบเดียว / สุ่ม / วันละแบบ / ตามช่วงเวลา
 * บันทึกค่า theme-api key unlock_screen · อัปโหลดรูป theme-api action upload (หน้าเว็บครอป/ย่อเป็น JPG ก่อนส่ง) · ไม่แตะรหัส / การปลดล็อก */
'use strict';
const OUL = {
  base: (typeof AMZ_API === 'string' && AMZ_API) ? AMZ_API.replace(/\/[^/]*$/, '') : '',
  data: null, draft: null, app: 'staff', same: false, busy: false, up: '',
  modes: [['fixed', 'แบบเดียว'], ['random', 'สุ่มทุกครั้งที่เปิด'], ['daily', 'วันละแบบ'], ['time', 'ตามช่วงเวลา (เช้า/กลางวัน/บ่าย/เย็น/ดึก)']],
  size: { iphone: [1170, 2532, '1170 × 2532'], android: [1080, 2400, '1080 × 2400'], ipad_p: [1536, 2048, '1536 × 2048'], ipad_l: [2048, 1536, '2048 × 1536'] },
  REC: { owner: ['gold', 'marble', 'city', 'aurora', 'emerald', 'forest'], staff: ['forest', 'latte', 'beans', 'matcha', 'sunrise', 'rain', 'andaman'], fin: ['graph', 'copper', 'marble', 'city'], hr: ['people', 'coral', 'blossom', 'sunrise', 'mist'] },
};
const oulT = () => window.UNLOCK_THEME;
async function oulFetch(path, method, body) {
  const r = await fetch(OUL.base + path, { method: method || 'GET', headers: { 'content-type': 'application/json', 'x-cms-session': S.token || '' }, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' });
  let p = null; try { p = await r.json(); } catch (e) { /* */ }
  if (!r.ok || !p || !p.ok) throw new Error((p && p.error) || 'ทำไม่สำเร็จ (' + r.status + ')');
  return p;
}
const oulCopy = x => JSON.parse(JSON.stringify(x));
function oulPreview(cfg, app) {
  const T = oulT(), r = T.resolve(T.clean(cfg), app, new Date(), 'iphone'), a = r.a;
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'ลืมรหัส', '0', '⌫'];
  const greet = a.greet ? T.GREET[T.slotIdx(new Date().getHours())] : 'สวัสดี';
  return `<div class="oul-ph ink-${r.ink} p-${a.pad}${r.gold ? ' gold' : ''}${a.blur ? ' blur' : ''}" style="background:${esc(r.bg)}" aria-label="ตัวอย่างหน้าปลดล็อก">
    ${r.deco.map(st => `<i class="oul-deco" style="${esc(st)}"></i>`).join('')}
    ${a.avatar ? '<span class="oul-av">สช</span>' : ''}<b class="oul-hi">${esc(greet)} คุณสมชาย</b><span class="oul-sub">ใส่รหัสปลดล็อกแอป 6 หลัก</span>
    <span class="oul-dots"><i class="on"></i><i class="on"></i><i></i><i></i><i></i><i></i></span>
    <span class="oul-padw"><span class="oul-pad">${keys.map(k => `<span class="oul-k${k.length > 1 && k !== '⌫' ? ' t' : ''}">${k}</span>`).join('')}</span></span></div>`;
}
function oulPage() {
  const T = oulT(), c = OUL.draft, a = c.apps[OUL.app], changed = JSON.stringify(c) !== JSON.stringify(OUL.data.config) || OUL.same;
  const multi = a.mode !== 'fixed', rec = OUL.REC[OUL.app] || [];
  const thumbs = T.WALLS.map((w, i) => ({ id: w.id, name: (i + 1) + '. ' + w.name, bg: w.bg, deco: w.deco, rec: rec.includes(w.id) }))
    .concat(c.uploads.map(u => ({ id: 'u:' + u.id, name: u.name, bg: (T.fileFor(u, 'iphone') ? 'url("' + T.fileFor(u, 'iphone') + '") center/cover #ccc' : '#ccc'), deco: [], own: true })));
  const th = thumbs.map(t => { const on = a.picks.includes(t.id); return `<button type="button" class="oul-th${on ? ' on' : ''}" data-oul-pick="${esc(t.id)}" aria-pressed="${on}" title="${esc(t.name)}">
      <span class="oul-thi" style="background:${esc(t.bg)}">${t.deco.map(st => `<i class="oul-deco" style="${esc(st)}"></i>`).join('')}${on ? '<em>✓</em>' : ''}${t.rec ? '<u>แนะนำ</u>' : ''}${t.own ? '<u class="own">ของร้าน</u>' : ''}</span><small>${esc(t.name)}</small></button>`; }).join('');
  const ups = c.uploads.map((u, i) => `<div class="oul-up"><div class="oul-uph"><input type="text" maxlength="40" value="${esc(u.name)}" data-oul-upname="${i}" aria-label="ชื่อชุดรูป"><button type="button" class="oul-x" data-oul-updel="${i}">ลบชุดนี้</button></div>
      <div class="oul-slots">${Object.keys(T.DEVICES).map(d => `<label class="oul-slot${u.files[d] ? ' has' : ''}" style="${u.files[d] ? 'background-image:url(' + JSON.stringify(u.files[d]).slice(1, -1) + ')' : ''}"><b>${T.DEVICES[d]}</b><small>${OUL.size[d][2]} px</small>
        <span>${OUL.up === u.id + d ? 'กำลังอัปโหลด…' : u.files[d] ? 'เปลี่ยนรูป' : '＋ อัปโหลดรูป'}</span><input type="file" accept="image/jpeg,image/png,image/webp" data-oul-file="${i}" data-oul-dev="${d}" hidden></label>`).join('')}</div></div>`).join('');
  const pads = Object.entries(T.PADS).map(([k, l]) => `<button type="button" class="oul-padt${a.pad === k ? ' on' : ''}" data-oul-pad="${k}" aria-pressed="${a.pad === k}"><span class="oul-mini p-${k}"><span class="oul-padw"><span class="oul-pad"><span class="oul-k">1</span><span class="oul-k">2</span><span class="oul-k">3</span></span></span></span>${l}</button>`).join('');
  const sw = (k, t, d) => `<label class="oul-sw${a[k] ? ' on' : ''}"><input type="checkbox" data-oul-opt="${k}"${a[k] ? ' checked' : ''}><span class="oul-tg" aria-hidden="true"></span><span><b>${t}</b><small>${d}</small></span></label>`;
  return `<div class="oc-card oul"><h2>Unlock Screen</h2>
    <p class="muted">หน้าใส่รหัส 6 หลักตอนเปิดแอปบนมือถือ / iPad · ตั้งแยกได้ทีละแอป · เปลี่ยนแล้วเครื่องเห็นภายใน 1–2 นาที (ตอนเปิดแอปครั้งถัดไป) · คอมใช้หน้ารหัสเดิม · รหัส 6 หลักและการปลดล็อกด้วยใบหน้า/ลายนิ้วมือทำงานเหมือนเดิม</p>
    <style>
      .oul-tabs{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:12px 0}.oul-tabs button,.oul-seg button{font:inherit;font-weight:600;font-size:14px;height:40px;padding:0 16px;border-radius:999px;border:1px solid #cfdcd5;background:#fff;color:#24392f;cursor:pointer}
      .oul-tabs button[aria-pressed=true],.oul-seg button[aria-pressed=true]{background:#17694A;border-color:#17694A;color:#fff}.oul-seg{display:flex;gap:6px;flex-wrap:wrap}.oul-seg button{height:36px;font-size:13px}
      .oul-grid{display:flex;gap:18px;align-items:flex-start;flex-wrap:wrap}.oul-main{flex:999 1 520px;min-width:0;display:grid;gap:16px}.oul-side{flex:1 1 260px;max-width:300px;display:grid;gap:10px;justify-items:center;position:sticky;top:12px}
      .oul-box{border:1px solid #dfe8e3;border-radius:16px;padding:16px;background:#fff;display:grid;gap:12px}.oul-box>b{font-size:15.5px}
      .oul-ths{display:grid;grid-template-columns:repeat(auto-fill,minmax(66px,1fr));gap:8px}.oul-th{border:0;background:none;padding:0;cursor:pointer;display:grid;gap:3px;font:inherit;color:#4b5f55;text-align:center}
      .oul-thi{position:relative;display:block;aspect-ratio:9/17;border-radius:10px;overflow:hidden;outline:1px solid #dfe8e3;outline-offset:1px}.oul-th.on .oul-thi{outline:3px solid #17694A;outline-offset:2px}
      .oul-thi em{position:absolute;right:4px;top:4px;width:18px;height:18px;border-radius:50%;background:#17694A;color:#fff;font:normal 600 11px/18px sans-serif;z-index:2}.oul-thi u{position:absolute;left:3px;bottom:3px;font-size:9.5px;text-decoration:none;background:rgba(255,255,255,.9);color:#17694A;border-radius:6px;padding:0 4px;z-index:2}.oul-thi u.own{color:#8a4b00}
      .oul-th small{font-size:10.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .oul-deco{position:absolute;display:block}
      .oul-up{border:1px solid #e4ece7;border-radius:12px;padding:10px;display:grid;gap:8px}.oul-uph{display:flex;gap:8px;align-items:center}.oul-uph input{flex:1;font:inherit;height:38px;border:1px solid #d6e3dc;border-radius:10px;padding:0 10px}
      .oul-slots{display:grid;grid-template-columns:repeat(auto-fit,minmax(118px,1fr));gap:8px}.oul-slot{border:1.5px dashed #b9cfc3;border-radius:12px;padding:10px;display:grid;gap:3px;cursor:pointer;background:#fafcfb center/cover no-repeat;min-height:92px;align-content:end}
      .oul-slot.has{border-style:solid;color:#fff;text-shadow:0 1px 4px rgba(0,0,0,.6)}.oul-slot small{font-size:11px;opacity:.85}.oul-slot span{font-size:12.5px;font-weight:600;color:#17694A}.oul-slot.has span{color:#fff}
      .oul-slot:focus-within{outline:2px solid #17694A}.oul-x{border:0;background:none;color:#b42318;cursor:pointer;font:inherit;font-size:13px}
      .oul-pads{display:grid;grid-template-columns:repeat(auto-fit,minmax(96px,1fr));gap:8px}.oul-padt{font:inherit;font-size:13px;font-weight:600;border:1.5px solid #dfe8e3;border-radius:12px;background:#fff;padding:10px 6px;cursor:pointer;display:grid;gap:8px;justify-items:center;color:#24392f}.oul-padt.on{border-color:#17694A;background:#F1F8F4}
      .oul-mini{width:72px;height:50px;border-radius:9px;background:#1a5a43;padding:9px 7px;box-sizing:border-box;color:#fff;display:block}.oul-mini,.oul-mini *{color:#fff}.oul-mini.p-sheet .oul-padw *{color:#1f2d27}.oul-mini .oul-pad{font-size:9px;gap:3px 4px;grid-template-columns:repeat(3,15px);justify-content:center;max-width:none}.oul-mini .oul-k{width:15px}
      .oul-sws{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:10px 16px}.oul-sw{display:flex;gap:10px;cursor:pointer}.oul-sw input{position:absolute;opacity:0}.oul-sw b{display:block;font-size:14px}.oul-sw small{color:#5b6b63;font-size:12px}
      .oul-tg{flex:none;width:40px;height:24px;border-radius:12px;background:#cfdcd5;position:relative;margin-top:2px}.oul-tg::after{content:"";position:absolute;top:3px;left:3px;width:18px;height:18px;border-radius:50%;background:#fff;transition:transform .15s}.oul-sw.on .oul-tg{background:#17694A}.oul-sw.on .oul-tg::after{transform:translateX(16px)}.oul-sw input:focus-visible+.oul-tg{outline:2px solid #17694A}
      .oul-ph{position:relative;overflow:hidden;width:240px;height:500px;border-radius:34px;display:flex;flex-direction:column;align-items:center;gap:8px;padding:62px 16px 0;box-sizing:border-box;box-shadow:0 18px 36px -18px rgba(20,40,30,.55)}
      .oul-ph>*:not(.oul-deco){position:relative}.oul-ph.ink-l,.oul-ph.ink-l *{color:#fff;opacity:1}.oul-ph.ink-d,.oul-ph.ink-d *{color:#1f2d27;opacity:1}.oul-ph.p-sheet .oul-padw,.oul-ph.p-sheet .oul-padw *{color:#1f2d27}.oul-ph.gold.p-ring .oul-k:not(.t){color:#f3d98b}
      .oul-av{width:52px;height:52px;border-radius:50%;display:grid;place-items:center;font-weight:600;border:2px solid currentColor;opacity:.9}.oul-hi{font-size:15px}.oul-sub{font-size:11.5px}
      .oul-dots{display:flex;gap:10px;margin:4px 0 12px}.oul-dots i{width:9px;height:9px;border-radius:50%;border:2px solid currentColor}.oul-dots i.on{background:currentColor}
      .oul-padw{display:block;width:100%}.oul-pad{display:grid;grid-template-columns:repeat(3,1fr);gap:9px 16px;font-size:21px;max-width:170px;margin:0 auto}
      .oul-k{aspect-ratio:1;border-radius:50%;display:grid;place-items:center}.oul-k.t{font-size:9px;aspect-ratio:auto}
      .p-glass .oul-k:not(.t){background:rgba(255,255,255,.17);border:1px solid rgba(255,255,255,.22)}.ink-d.p-glass .oul-k:not(.t){background:rgba(255,255,255,.55)}
      .p-ring .oul-k:not(.t){border:1.5px solid currentColor}.gold.p-ring .oul-k:not(.t){border-color:#d4af37;color:#f3d98b}
      .p-tile .oul-k:not(.t){border-radius:12px;aspect-ratio:1.25;background:rgba(255,255,255,.15)}.ink-d.p-tile .oul-k:not(.t){background:rgba(31,45,39,.07)}
      .p-pill .oul-k:not(.t){border-radius:999px;aspect-ratio:1.55;background:rgba(255,255,255,.2)}.ink-d.p-pill .oul-k:not(.t){background:#fff}
      .p-sheet .oul-padw{position:absolute;left:0;right:0;bottom:0;background:rgba(255,255,255,.95);color:#1f2d27;border-radius:22px 22px 0 0;padding:14px 12px 18px}.p-sheet .oul-k:not(.t){border-radius:12px;aspect-ratio:1.45;background:#eef2f0}
      .oul-mini.p-sheet .oul-padw{position:static;border-radius:6px;padding:4px}.blur .oul-k{backdrop-filter:blur(8px)}
      .oul-bar{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:16px}
    </style>
    <div class="oul-tabs" role="group" aria-label="เลือกแอป">${Object.entries(T.APPS).map(([k, l]) => `<button type="button" data-oul-app="${k}" aria-pressed="${OUL.app === k}">${l}</button>`).join('')}
      <label style="margin-left:auto;display:flex;gap:8px;align-items:center;font-size:13.5px"><input type="checkbox" data-oul-same${OUL.same ? ' checked' : ''}> ใช้แบบของแท็บนี้กับทุกแอป (ตอนบันทึก)</label></div>
    <div class="oul-grid"><div class="oul-main">
      <div class="oul-box"><b>วอลเปเปอร์ · ${esc(T.APPS[OUL.app])}</b>
        <div class="oul-seg" role="group" aria-label="โหมด">${OUL.modes.map(([k, l]) => `<button type="button" data-oul-mode="${k}" aria-pressed="${a.mode === k}">${l}</button>`).join('')}</div>
        <small class="muted">${multi ? 'กดเพื่อเพิ่ม/เอาออก · เลือกไว้ ' + a.picks.length + ' แบบ' : 'กดเลือก 1 แบบ'} · ป้าย "แนะนำ" = เหมาะกับแอปนี้ · ทุกแบบใช้ได้ทุกแอป</small>
        <div class="oul-ths">${th}</div></div>
      <div class="oul-box"><b>รูปของร้านเอง (แยกตามอุปกรณ์)</b>
        <small class="muted">JPG / PNG / WebP · ระบบครอปให้พอดีจอและย่อก่อนส่ง · ไม่ใส่รูปของอุปกรณ์ไหน = ใช้รูปที่ใกล้ที่สุด · ชุดรูปขึ้นในรายการวอลเปเปอร์ด้านบนให้เลือก / สุ่มได้ทุกแอป · ไม่เกิน 20 ชุด</small>
        ${ups || '<p class="muted" style="margin:0">ยังไม่มีรูปของร้าน</p>'}
        <div><button type="button" class="btn" data-oul-upadd${c.uploads.length >= 20 ? ' disabled' : ''}>＋ เพิ่มชุดรูปของร้าน</button></div></div>
      <div class="oul-box"><b>รูปแบบปุ่มรหัส</b><div class="oul-pads">${pads}</div>
        <div class="oul-sws">${sw('avatar', 'แสดงรูปโปรไฟล์ / ตัวย่อชื่อ', 'แอปที่ผูกเครื่องแล้ว')}${sw('greet', 'คำทักทายตามช่วงเวลา', 'อรุณสวัสดิ์ · สวัสดีตอนเย็น …')}${sw('blur', 'เบลอพื้นหลังใต้ปุ่ม', 'อ่านง่ายขึ้นบนรูปที่ลายเยอะ')}${sw('haptic', 'สั่นเบาๆ เมื่อกด', 'Android (iPhone ไม่รองรับ)')}</div></div>
    </div>
    <div class="oul-side"><b style="justify-self:start">ตัวอย่าง · ${esc(T.APPS[OUL.app])}</b>${oulPreview(c, OUL.app)}
      <small class="muted" style="text-align:center">${multi ? 'แสดงแบบที่จะขึ้นตอนนี้ · ' + esc(OUL.modes.find(m => m[0] === a.mode)[1]) : ''}</small></div></div>
    <div class="oul-bar"><button class="btn primary" data-oul-save${changed && !OUL.busy ? '' : ' disabled'}>${OUL.busy ? 'กำลังบันทึก…' : 'บันทึก'}</button>${changed ? '<button class="btn" data-oul-reset>ยกเลิกที่แก้</button>' : ''}
      <span class="muted">${OUL.data.updated_by ? 'แก้ล่าสุดโดย ' + esc(OUL.data.updated_by) + ' · ' + esc(new Date(OUL.data.updated_at).toLocaleString('th-TH')) : 'ยังไม่เคยตั้งค่า (ทุกแอปใช้หน้าตาเดิม)'}</span></div>
    <p id="oul-msg" role="status"></p></div>`;
}
function oulRender(msg, bad) {
  const y = window.scrollY; ocMain(oulPage()); window.scrollTo(0, y);
  const m = document.getElementById('oul-msg'); if (m && msg) { m.textContent = msg; m.className = 'status ' + (bad ? 'bad' : 'ok'); }
}
async function ocUnlockLoad() {
  try {
    if (!oulT()) throw new Error('ไม่พบไฟล์วอลเปเปอร์ (js/unlock-theme.js)');
    const p = await oulFetch('/theme-api?key=unlock_screen&admin=1');
    p.config = oulT().clean(p.config); OUL.data = p; OUL.draft = oulCopy(p.config); OUL.same = false;
    oulRender();
  } catch (e) { ocMain(`<div class="oc-card"><h2>Unlock Screen</h2><p class="status bad">${esc(e.message)}</p></div>`); }
}
/** ครอปกลางภาพให้พอดีอุปกรณ์ + ย่อ → JPG (ส่งได้ไม่เกิน 3 MB) */
function oulCrop(file, w, h) {
  return new Promise((ok, no) => {
    const img = new Image(), u = URL.createObjectURL(file);
    img.onload = () => {
      const s = Math.max(w / img.naturalWidth, h / img.naturalHeight), sw = w / s, sh = h / s;
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      cv.getContext('2d').drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, 0, 0, w, h);
      URL.revokeObjectURL(u);
      let q = 0.84, out = cv.toDataURL('image/jpeg', q);
      while (out.length > 3.6e6 && q > 0.5) { q -= 0.1; out = cv.toDataURL('image/jpeg', q); }
      ok(out);
    };
    img.onerror = () => { URL.revokeObjectURL(u); no(new Error('อ่านรูปไม่ได้ ลองไฟล์ JPG / PNG')); };
    img.src = u;
  });
}
document.addEventListener('change', async e => {
  if (!OUL.draft || !e.target.closest || !e.target.closest('.oul')) return;
  const t = e.target, a = OUL.draft.apps[OUL.app];
  if (t.matches('[data-oul-same]')) { OUL.same = t.checked; return oulRender(); }
  if (t.dataset.oulOpt) { a[t.dataset.oulOpt] = t.checked; return oulRender(); }
  if (t.dataset.oulUpname !== undefined) { OUL.draft.uploads[+t.dataset.oulUpname].name = t.value.trim().slice(0, 40) || 'รูปของร้าน'; return oulRender(); }
  if (t.dataset.oulFile !== undefined && t.files && t.files[0]) {
    const up = OUL.draft.uploads[+t.dataset.oulFile], d = t.dataset.oulDev, f = t.files[0];
    if (!/^image\/(jpeg|png|webp)$/.test(f.type)) return oulRender('รองรับเฉพาะ JPG / PNG / WebP', true);
    if (f.size > 25e6) return oulRender('ไฟล์ใหญ่เกินไป (เกิน 25 MB)', true);
    OUL.up = up.id + d; oulRender();
    try {
      const data = await oulCrop(f, OUL.size[d][0], OUL.size[d][1]);
      const r = await oulFetch('/theme-api', 'POST', { action: 'upload', key: 'unlock_screen', id: up.id, pose: d, data });
      up.files[d] = r.url; OUL.up = '';
      oulRender('อัปโหลดแล้ว · กดบันทึกเพื่อใช้จริง');
    } catch (err) { OUL.up = ''; oulRender(err.message, true); }
  }
});
document.addEventListener('click', async e => {
  if (!OUL.draft || !e.target.closest || !e.target.closest('.oul')) return;
  const c = OUL.draft, a = c.apps[OUL.app], q = s => e.target.closest(s);
  let b;
  if ((b = q('[data-oul-app]'))) { OUL.app = b.dataset.oulApp; return oulRender(); }
  if ((b = q('[data-oul-mode]'))) { a.mode = b.dataset.oulMode; if (a.mode === 'fixed') a.picks = a.picks.slice(0, 1); return oulRender(); }
  if ((b = q('[data-oul-pick]'))) {
    const id = b.dataset.oulPick;
    if (a.mode === 'fixed') a.picks = [id];
    else if (a.picks.includes(id)) { if (a.picks.length > 1) a.picks = a.picks.filter(x => x !== id); }
    else a.picks.push(id);
    return oulRender();
  }
  if ((b = q('[data-oul-pad]'))) { a.pad = b.dataset.oulPad; return oulRender(); }
  if (q('[data-oul-upadd]')) { if (c.uploads.length >= 20) return; c.uploads.push({ id: 'u' + Math.random().toString(36).slice(2, 10), name: 'รูปของร้าน ' + (c.uploads.length + 1), files: {} }); return oulRender(); }
  if ((b = q('[data-oul-updel]'))) {
    const up = c.uploads[+b.dataset.oulUpdel]; c.uploads.splice(+b.dataset.oulUpdel, 1);
    Object.values(c.apps).forEach(x => { x.picks = x.picks.filter(p => p !== 'u:' + up.id); if (!x.picks.length) x.picks = ['forest']; });
    return oulRender('ลบชุดรูปแล้ว · กดบันทึกเพื่อใช้จริง');
  }
  if (q('[data-oul-reset]')) { OUL.draft = oulCopy(OUL.data.config); OUL.same = false; return oulRender(); }
  if (q('[data-oul-save]')) {
    const cfg = oulCopy(c);
    cfg.uploads = cfg.uploads.filter(u => Object.keys(u.files).length);   // ชุดที่ยังไม่มีรูป ไม่บันทึก
    const live = new Set(cfg.uploads.map(u => 'u:' + u.id));
    Object.values(cfg.apps).forEach(x => { x.picks = x.picks.filter(p => p.indexOf('u:') !== 0 || live.has(p)); if (!x.picks.length) x.picks = ['forest']; });
    if (OUL.same) Object.keys(cfg.apps).forEach(k => { cfg.apps[k] = oulCopy(cfg.apps[OUL.app]); });
    OUL.busy = true; oulRender();
    try {
      const r = await oulFetch('/theme-api', 'POST', { key: 'unlock_screen', config: cfg });
      OUL.data = { ...OUL.data, config: oulT().clean(r.config), updated_by: r.updated_by, updated_at: r.updated_at, version: r.version };
      OUL.draft = oulCopy(OUL.data.config); OUL.busy = false; OUL.same = false;
      try { localStorage.setItem('amz.unlock.v1', JSON.stringify(r.config)); } catch (err) { /* */ }
      oulRender(r.notice || 'บันทึกแล้ว');
    } catch (err) { OUL.busy = false; oulRender(err.message, true); }
  }
});
