/* Owner App › Theme › Weather Effects (20 ธ.ค. 2569 · เจ้าของร้าน)
 * ลูกเล่นบนฝั่งภาพหน้าเข้าสู่ระบบ (js/login-weather.js): เทศกาล → อากาศจริง (ค่าเริ่ม ภาคใต้ · กรมอุตุฯ) → ฤดูกาล
 * ปุ่มหมุดจางๆ = ดูอากาศตรงที่เครื่องอยู่ · คำทักทาย AI แต่งใหม่ทุกวันแยก 5 ช่วงเวลา (ลบคำที่ไม่ชอบได้ = ไม่ใช้อีก) + คำที่ Owner เพิ่มเอง
 * บันทึกค่า theme-api key login_weather (Owner) · คำทักทายวันนี้ / สถานะ = wx-api action admin · ban · regen */
'use strict';
const OWX = {
  base: (typeof AMZ_API === 'string' && AMZ_API) ? AMZ_API.replace(/\/[^/]*$/, '') : '',
  modes: [['auto', 'อัตโนมัติ', 'เทศกาล → อากาศจริง → ฤดูกาล'], ['fest', 'เทศกาล/ฤดูกาล', 'ไม่ใช้ข้อมูลอากาศ'], ['fixed', 'เลือกเอง', 'แบบเดียวตลอด'], ['off', 'ปิด', 'ไม่มีลูกเล่น']],
  effects: [['rain', 'ฝนตก'], ['storm', 'ฝนฟ้าคะนอง'], ['cloud', 'เมฆมาก'], ['fog', 'หมอก'], ['sun', 'แดดจ้า'], ['heat', 'ร้อนจัด'], ['night', 'กลางคืน'], ['cool', 'ลมหนาว'], ['snow', 'หิมะ (คริสต์มาส)'], ['newyear', 'ปีใหม่ (พลุ)'], ['cny', 'ตรุษจีน (โคมแดง)'], ['valentine', 'วาเลนไทน์ (หัวใจ)'], ['songkran', 'สงกรานต์ (หยดน้ำ)'], ['loy', 'ลอยกระทง (โคมลอย)']],
  regions: [['south', 'ภาคใต้'], ['south_w', 'ภาคใต้ฝั่งอันดามัน'], ['south_e', 'ภาคใต้ฝั่งอ่าวไทย'], ['bkk', 'กรุงเทพฯ และปริมณฑล'], ['central', 'ภาคกลาง'], ['north', 'ภาคเหนือ'], ['northeast', 'ภาคอีสาน'], ['east', 'ภาคตะวันออก']],
  fests: [['newyear', 'ปีใหม่ · พลุ', '28 ธ.ค.–2 ม.ค.'], ['cny', 'ตรุษจีน · โคมแดง', 'วันตรุษจีน ±3 วัน'], ['valentine', 'วาเลนไทน์ · หัวใจ', '13–14 ก.พ.'], ['songkran', 'สงกรานต์ · หยดน้ำ', '12–16 เม.ย.'], ['loy', 'ลอยกระทง · โคมลอย', 'วันเพ็ญเดือน 12 ±1 วัน'], ['snow', 'คริสต์มาส · หิมะ', '20–26 ธ.ค.']],
  levels: [['s', 'น้อย'], ['m', 'กลาง'], ['l', 'มาก']],
  greets: [['daily', 'วันละแบบ', 'ทุกเครื่องเห็นเหมือนกัน'], ['random', 'สุ่มทุกครั้ง', 'เปิดหน้าใหม่ได้คำใหม่'], ['fixed', 'แบบเดียว', 'คำแรกของรายการ'], ['off', 'ปิด', 'ไม่แสดงคำทักทาย']],
  slots: [['morning', 'เช้า', '05–11 น.'], ['noon', 'กลางวัน', '11–14 น.'], ['afternoon', 'บ่าย', '14–18 น.'], ['evening', 'เย็น–ค่ำ', '18–22 น.'], ['night', 'ดึก', '22–05 น.']],
  DEF: { mode: 'auto', fixed: 'rain', region: 'south', level: 'm', here: true, flash: true, temp: false, greet: 'daily', ai: true, fests: ['newyear', 'cny', 'valentine', 'songkran', 'loy', 'snow'], extra: [] },
  data: null, draft: null, ai: null, busy: false, newSlot: 'all',
};
async function owxFetch(path, method, body) {
  const r = await fetch(OWX.base + path, { method: method || 'GET', headers: { 'content-type': 'application/json', 'x-cms-session': S.token || '' }, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' });
  let p = null; try { p = await r.json(); } catch (e) { /* */ }
  if (!r.ok || !p || !p.ok) throw new Error((p && p.error) || (r.status === 404 ? 'ยังไม่ได้ติดตั้งเซิร์ฟเวอร์' : 'โหลดไม่สำเร็จ (' + r.status + ')'));
  return p;
}
function owxPage() {
  const c = OWX.draft, saved = OWX.data, ai = OWX.ai, changed = JSON.stringify(c) !== JSON.stringify(saved.config);
  const seg = (name, list, cur) => `<div class="owx-seg">${list.map(([k, l, d]) => `<label class="${cur === k ? 'on' : ''}"><input type="radio" name="owx-${name}" value="${k}" data-owx="${name}"${cur === k ? ' checked' : ''}>${l}${d ? `<small>${d}</small>` : ''}</label>`).join('')}</div>`;
  const sw = (key, title, sub) => `<label class="owx-sw${c[key] ? ' on' : ''}"><input type="checkbox" data-owx="${key}"${c[key] ? ' checked' : ''}><span class="owx-tg" aria-hidden="true"></span><span><b>${title}</b><small>${sub}</small></span></label>`;
  const st = ai && ai.status || {};
  const wxLine = !st.tmd ? '<span class="owx-warn">ยังไม่ได้เชื่อมกรมอุตุฯ — ตอนนี้ใช้เทศกาล/ฤดูกาล/กลางคืนแทน (ต้องตั้งรหัส TMD_TOKEN)</span>'
    : ai.wx ? `${esc(ai.wx.t || '')}${ai.wx.temp != null ? ' · ' + ai.wx.temp + '°' : ''} <small class="muted">(${esc(new Date(ai.wx.at).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }))} น.)</small>`
    : `<span class="owx-warn">ยังดึงอากาศไม่ได้${st.tmdLast && st.tmdLast.err ? ' — ' + esc(st.tmdLast.err) : ''}</span>`;
  const aiNote = !st.ai ? '<span class="owx-warn">ยังไม่ได้ตั้งค่า AI — ใช้คำทักทายติดระบบ</span>' : st.aiLast && st.aiLast.err ? `<span class="owx-warn">${esc(st.aiLast.err)} — ใช้คำติดระบบแทนชั่วคราว</span>` : '<span class="muted">AI แต่งให้ใหม่ทุกวัน · ไม่ระบุตัวพนักงาน · ไม่ส่งข้อมูลร้านให้ AI</span>';
  const slotRows = OWX.slots.map(([k, l, d]) => {
    const x = ai && ai.slots && ai.slots[k], now = ai && ai.slot === k;
    return `<div class="owx-slot${now ? ' now' : ''}"><div class="owx-sh"><b>${l}</b><small>${d}${now ? ' · ตอนนี้' : ''}</small>${now && st.ai ? '<button class="owx-mini" data-owx-regen="' + k + '">แต่งใหม่</button>' : ''}</div>
      ${x && x.lines && x.lines.length ? `<ul>${x.lines.map(t => `<li>${esc(t)} <button class="owx-x" data-owx-ban="${esc(t)}" title="ลบคำนี้ (ไม่ใช้อีก)" aria-label="ลบคำนี้">✕</button></li>`).join('')}</ul>` : '<p class="muted">ยังไม่มีคำจาก AI (ใช้คำติดระบบ)</p>'}</div>`;
  }).join('');
  const own = c.extra.map((x, i) => `<li><span class="owx-tag">${x.slot === 'all' ? 'ทุกช่วง' : (OWX.slots.find(s => s[0] === x.slot) || [0, x.slot])[1]}</span>${esc(x.text)} <button class="owx-x" data-owx-del="${i}" aria-label="ลบ">✕</button></li>`).join('');
  return `<div class="oc-card owx"><h2>Weather Effects</h2>
    <p class="muted">ลูกเล่นบนฝั่งภาพหน้าเข้าสู่ระบบ (คอม = ฝั่งภาพ · มือถือ = แถบภาพด้านบน) ตามอากาศจริง ฤดูกาล และเทศกาล · ไม่แตะฝั่งช่องกรอก · เปลี่ยนแล้วเห็นผลภายใน 1–2 นาที</p>
    <style>
      .owx-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:16px;margin-top:12px}
      .owx-box{border:1px solid #dfe8e3;border-radius:16px;padding:16px;background:#fff;display:grid;gap:12px;align-content:start}
      .owx-box>b{font-size:15.5px}
      .owx-seg{display:flex;gap:8px;flex-wrap:wrap}.owx-seg label{flex:1;min-width:84px;text-align:center;border:1.5px solid #dfe8e3;border-radius:12px;padding:8px;cursor:pointer;background:#fff;font-weight:600;font-size:14px}
      .owx-seg label small{display:block;font-weight:400;color:#5b6b63;font-size:11.5px}.owx-seg label.on{border-color:#17694A;background:#F1F8F4;color:#17694A}.owx-seg input{position:absolute;opacity:0;pointer-events:none}
      .owx-sw{display:flex;gap:12px;align-items:flex-start;cursor:pointer}.owx-sw input{position:absolute;opacity:0;pointer-events:none}.owx-sw b{display:block;font-size:14px}.owx-sw small{color:#5b6b63;font-size:12.5px}
      .owx-tg{flex:none;width:40px;height:24px;border-radius:12px;background:#cfdcd5;position:relative;transition:background .15s;margin-top:2px}
      .owx-tg::after{content:"";position:absolute;top:3px;left:3px;width:18px;height:18px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.2);transition:transform .15s}
      .owx-sw.on .owx-tg{background:#17694A}.owx-sw.on .owx-tg::after{transform:translateX(16px)}
      .owx-sw input:focus-visible+.owx-tg,.owx-seg input:focus-visible+*{outline:2px solid #17694A}
      .owx select,.owx input[type=text]{font:inherit;height:40px;border:1px solid #d6e3dc;border-radius:10px;padding:0 10px;background:#fff;max-width:100%}
      .owx-row{display:flex;justify-content:space-between;gap:10px;align-items:center;border-top:1px solid #edf2ef;padding-top:10px;font-size:14px}
      .owx-warn{color:#9a5b00}
      .owx-fest{display:grid;gap:8px}.owx-fest label{display:flex;justify-content:space-between;gap:8px;align-items:center;cursor:pointer;font-size:14px}.owx-fest small{color:#5b6b63}
      .owx-slots{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px}
      .owx-slot{border:1px solid #e4ece7;border-radius:12px;padding:10px 12px;font-size:13.5px}.owx-slot.now{border-color:#17694A;background:#F6FBF8}
      .owx-sh{display:flex;gap:8px;align-items:baseline;flex-wrap:wrap}.owx-sh small{color:#5b6b63}.owx-sh .owx-mini{margin-left:auto}
      .owx-slot ul,.owx-own{margin:6px 0 0;padding:0;list-style:none;display:grid;gap:4px}.owx-slot p{margin:6px 0 0}
      .owx-x{border:0;background:none;color:#b42318;cursor:pointer;font-size:12px;padding:2px 6px;border-radius:6px}.owx-x:hover{background:#fdecea}
      .owx-mini{font:inherit;font-size:12px;border:1px solid #dfe8e3;border-radius:999px;padding:3px 10px;background:#fff;cursor:pointer;color:#17694A}
      .owx-tag{display:inline-block;font-size:11.5px;background:#eef4f1;border-radius:999px;padding:1px 8px;margin-right:6px;color:#33574a}
      .owx-add{display:flex;gap:8px;flex-wrap:wrap}.owx-add input{flex:1;min-width:180px}
      .owx-pv{display:flex;gap:6px;flex-wrap:wrap}.owx-pv a{font-size:12.5px;border:1px solid #dfe8e3;border-radius:999px;padding:3px 10px;text-decoration:none;color:#17694A}
      .owx-bar{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:16px}
    </style>
    <div class="owx-grid">
      <div class="owx-box"><b>เปิดใช้ลูกเล่น</b>${seg('mode', OWX.modes, c.mode)}
        ${c.mode === 'fixed' ? `<label>ลูกเล่นที่ใช้ <select data-owx="fixed">${OWX.effects.map(([k, l]) => `<option value="${k}"${c.fixed === k ? ' selected' : ''}>${l}</option>`).join('')}</select></label>` : ''}
        <div class="owx-pv"><span class="muted" style="font-size:12.5px">ดูตัวอย่างบนหน้าจริง:</span>${OWX.effects.map(([k, l]) => `<a href="index.html?lw=${k}" target="_blank" rel="noopener">${l} ↗</a>`).join('')}</div></div>
      <div class="owx-box"><b>อากาศจริงจากที่ไหน</b>
        <label>พื้นที่ค่าเริ่มต้น (ทุกเครื่องเห็นเหมือนกัน)<br><select data-owx="region">${OWX.regions.map(([k, l]) => `<option value="${k}"${c.region === k ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
        <div class="owx-row"><span>แหล่งข้อมูล</span><b>กรมอุตุนิยมวิทยา (ข้อมูลเปิด)</b></div>
        <div class="owx-row"><span>ดึงใหม่ทุก</span><b>30 นาที (เซิร์ฟเวอร์ · ไม่ใช่เครื่องผู้ใช้)</b></div>
        <div class="owx-row"><span>อากาศตอนนี้</span><span>${ai ? wxLine : '<span class="muted">กำลังโหลด…</span>'}</span></div>
        ${sw('here', 'ปุ่มหมุดจางๆ "ดูอากาศที่นี่"', 'มุมภาพ · กดแล้วเบราว์เซอร์ถามตำแหน่ง · แสดงอากาศตรงที่เครื่องอยู่ชั่วคราว · ไม่เก็บตำแหน่ง')}</div>
      <div class="owx-box"><b>หน้าตา</b><div><small class="muted">ความแรง</small>${seg('level', OWX.levels, c.level)}</div>
        ${sw('flash', 'ฟ้าแลบตอนพายุ', 'แสงจางๆ นานๆ ครั้ง ไม่กะพริบรัว')}
        ${sw('temp', 'ป้ายอุณหภูมิใต้คำทักทาย', 'เช่น 27° ฝนปานกลาง · ภาคใต้')}
        <small class="muted">เครื่องที่ตั้ง "ลดการเคลื่อนไหว" = ภาพนิ่ง · มือถือใช้น้อยลง · หยุดเมื่อสลับแท็บ</small></div>
      <div class="owx-box"><b>เทศกาล</b><div class="owx-fest">${OWX.fests.map(([k, l, d]) => `<label><span>${l}</span><span><small>${d}</small> <input type="checkbox" data-owx-fest="${k}"${c.fests.includes(k) ? ' checked' : ''}></span></label>`).join('')}</div></div>
    </div>
    <div class="owx-box" style="margin-top:16px"><b>คำทักทายพนักงาน</b>${seg('greet', OWX.greets, c.greet)}
      ${sw('ai', 'ให้ AI แต่งคำทักทายใหม่ทุกวัน', 'แยก 5 ช่วงเวลา ตามอากาศ วันในสัปดาห์ และเทศกาล · ปิด = ใช้คำติดระบบ + คำที่เพิ่มเอง')}
      <div>${aiNote}</div>
      ${c.ai ? `<div><small class="muted">คำทักทายวันนี้จาก AI (กด ✕ = ลบและไม่ใช้อีก · มีผลทันที)</small><div class="owx-slots">${ai ? slotRows : '<p class="muted">กำลังโหลด…</p>'}</div></div>` : ''}
      <div><small class="muted">คำทักทายที่เพิ่มเอง (ผสมกับคำของ AI / ติดระบบ · ไม่เกิน 60 คำ · ยาวไม่เกิน 60 ตัวอักษร)</small>
        <ul class="owx-own">${own || '<li class="muted">ยังไม่มี</li>'}</ul>
        <div class="owx-add" style="margin-top:8px"><select data-owx-newslot aria-label="ช่วงเวลา"><option value="all">ทุกช่วง</option>${OWX.slots.map(([k, l]) => `<option value="${k}"${OWX.newSlot === k ? ' selected' : ''}>${l}</option>`).join('')}</select>
          <input type="text" maxlength="60" placeholder="เช่น ขอให้วันนี้เป็นวันที่ดีนะ" data-owx-newtext aria-label="คำทักทายใหม่"><button class="btn" data-owx-add>＋ เพิ่ม</button></div></div>
    </div>
    <div class="owx-bar"><button class="btn primary" data-owx-save${changed && !OWX.busy ? '' : ' disabled'}>${OWX.busy ? 'กำลังบันทึก…' : 'บันทึก'}</button>${changed ? '<button class="btn" data-owx-reset>ยกเลิกที่แก้</button>' : ''}
      <a href="index.html" target="_blank" rel="noopener" style="font-size:13px">ดูหน้าจริง ↗</a>
      <span class="muted">${saved.updated_by ? `แก้ล่าสุดโดย ${esc(saved.updated_by)} · ${esc(new Date(saved.updated_at).toLocaleString('th-TH'))}` : 'ยังไม่เคยตั้งค่า (อัตโนมัติ · ภาคใต้ · คำทักทายวันละแบบจาก AI)'}</span></div>
    <p id="owx-msg" role="status"></p></div>`;
}
function owxRender(msg, bad) {
  const y = window.scrollY; ocMain(owxPage()); window.scrollTo(0, y);
  const m = document.getElementById('owx-msg'); if (m && msg) { m.textContent = msg; m.className = 'status ' + (bad ? 'bad' : 'ok'); }
}
async function owxLoadAi() {
  try { OWX.ai = await owxFetch('/wx-api?action=admin'); } catch (e) { OWX.ai = { slots: {}, status: { tmd: false, ai: false, aiLast: { err: e.message } } }; }
  if (OWX.draft && document.querySelector('.owx')) owxRender();
}
async function ocWeatherLoad() {
  try {
    OWX.data = await owxFetch('/theme-api?key=login_weather&admin=1');
    OWX.data.config = Object.assign(JSON.parse(JSON.stringify(OWX.DEF)), OWX.data.config);
    OWX.draft = JSON.parse(JSON.stringify(OWX.data.config));
    owxRender(); owxLoadAi();
  } catch (e) { ocMain(`<div class="oc-card"><h2>Weather Effects</h2><p class="status bad">${esc(e.message)}</p></div>`); }
}
document.addEventListener('change', e => {
  if (!OWX.draft || !e.target.closest || !e.target.closest('.owx')) return;
  const t = e.target, k = t.dataset.owx;
  if (t.dataset.owxNewslot !== undefined) { OWX.newSlot = t.value; return; }
  if (t.dataset.owxFest) { const f = t.dataset.owxFest; OWX.draft.fests = t.checked ? [...new Set([...OWX.draft.fests, f])] : OWX.draft.fests.filter(x => x !== f); return owxRender(); }
  if (!k) return;
  OWX.draft[k] = t.type === 'checkbox' ? t.checked : t.value;
  owxRender();
});
document.addEventListener('click', async e => {
  if (!OWX.draft || !e.target.closest || !e.target.closest('.owx')) return;
  const del = e.target.closest('[data-owx-del]');
  if (del) { OWX.draft.extra.splice(Number(del.dataset.owxDel), 1); return owxRender(); }
  if (e.target.closest('[data-owx-add]')) {
    const i = document.querySelector('[data-owx-newtext]'), text = (i && i.value || '').replace(/\s+/g, ' ').trim();
    if (!text) return; if (text.length > 60) return owxRender('ยาวเกิน 60 ตัวอักษร', true);
    if (OWX.draft.extra.length >= 60) return owxRender('เพิ่มได้ไม่เกิน 60 คำ', true);
    OWX.draft.extra.push({ slot: OWX.newSlot, text }); return owxRender('เพิ่มแล้ว · กดบันทึกเพื่อใช้จริง');
  }
  const ban = e.target.closest('[data-owx-ban]');
  if (ban) {
    try { const r = await owxFetch('/wx-api', 'POST', { action: 'ban', text: ban.dataset.owxBan }); await owxLoadAi(); owxRender(r.notice); } catch (err) { owxRender(err.message, true); }
    return;
  }
  const regen = e.target.closest('[data-owx-regen]');
  if (regen) {
    regen.disabled = true; regen.textContent = 'กำลังแต่ง…';
    try { const r = await owxFetch('/wx-api', 'POST', { action: 'regen', slot: regen.dataset.owxRegen }); await owxLoadAi(); owxRender(r.notice); } catch (err) { owxRender(err.message, true); }
    return;
  }
  const b = e.target.closest('[data-owx-save],[data-owx-reset]'); if (!b) return;
  if (b.matches('[data-owx-reset]')) { OWX.draft = JSON.parse(JSON.stringify(OWX.data.config)); return owxRender(); }
  OWX.busy = true; owxRender();
  try {
    const r = await owxFetch('/theme-api', 'POST', { key: 'login_weather', config: OWX.draft });
    OWX.data = { ...OWX.data, config: r.config, updated_by: r.updated_by, updated_at: r.updated_at, version: r.version };
    OWX.draft = JSON.parse(JSON.stringify(r.config)); OWX.busy = false;
    try { localStorage.setItem('amz.login.weather.v1', JSON.stringify(r.config)); } catch (err) { /* */ }
    owxRender(r.notice || 'บันทึกแล้ว');
  } catch (err) { OWX.busy = false; owxRender(err.message, true); }
});
