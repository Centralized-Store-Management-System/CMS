/* Owner App › Theme › Log in Screen (18 ธ.ค. 2569 · เจ้าของร้าน)
 * เลือกภาพหน้าเข้าสู่ระบบหลัก (index.html) — ทุกคนเห็นหน้านี้ก่อนเข้าระบบ
 * โหมด: แบบเดียว · สุ่มทุกครั้งที่เปิด · เปลี่ยนวันละแบบ · ตามช่วงเวลา
 * บันทึกที่ Edge Function theme-api key login_screen (Owner เท่านั้น · ตรวจที่เซิร์ฟเวอร์) → หน้าเข้าสู่ระบบอ่านค่าเองภายใน 1–2 นาที
 * รายชื่อแบบต้องตรงกับ js/login-hero.js (DESIGNS) และ supabase/functions/theme-api/login-screen.js (ชุดทดสอบตรวจ)
 * กลุ่มเมนู Theme: หน้าเกี่ยวกับหน้าตาระบบอื่นๆ จะย้าย/เพิ่มมาอยู่กลุ่มนี้ภายหลัง */
'use strict';
const OLS = {
  url: (typeof AMZ_API === 'string' && AMZ_API) ? AMZ_API.replace(/\/[^/]*$/, '/theme-api') : '',   // js/config.js
  designs: [
    { key: 'cup', name: 'Coffee Cup', th: 'ถ้วยกาแฟลาเต้อาร์ต' },
    { key: 'forest', name: 'Forest Lines', th: 'เส้นวง + ไอน้ำ' },
    { key: 'latte', name: 'Iced Latte', th: 'ลาเต้เย็น' },
    { key: 'cart', name: 'Coffee Cart', th: 'รถเข็นกาแฟ' },
    { key: 'pastel', name: 'Pastel', th: 'พาสเทลสดใส' },
    { key: 'beans', name: 'Roasted Beans', th: 'เมล็ดคั่ว โทนน้ำตาล' },
    { key: 'matcha', name: 'Matcha Latte', th: 'ชาเขียวมัทฉะ' },
    { key: 'night', name: 'Night Café', th: 'คาเฟ่ยามค่ำ พระจันทร์' },
    { key: 'sunrise', name: 'Morning Sunrise', th: 'พระอาทิตย์ยามเช้า' },
    { key: 'bakery', name: 'Bakery Corner', th: 'ครัวซองต์ + กาแฟ (พื้นครีม)' },
    { key: 'drip', name: 'Pour Over', th: 'ดริปกาแฟ โทนเทาฟ้า' },
    { key: 'frappe', name: 'Iced Frappe', th: 'ช็อกโกแลตปั่น วิปครีม' },
  ],
  modes: [
    ['fixed', 'แบบเดียว', 'ทุกคนเห็นแบบเดียวกันตลอด'],
    ['random', 'สุ่มทุกครั้งที่เปิด', 'สุ่มจากแบบที่ติ๊กไว้'],
    ['daily', 'เปลี่ยนวันละแบบ', 'วนตามแบบที่ติ๊กไว้ วันละแบบ'],
    ['time', 'ตามช่วงเวลา', 'เลือกแบบของแต่ละช่วงในวัน'],
  ],
  slots: [['morning', 'เช้า', '05:00–11:59'], ['afternoon', 'บ่าย', '12:00–16:59'], ['evening', 'เย็น', '17:00–20:59'], ['night', 'ค่ำ', '21:00–04:59']],
  data: null, draft: null, busy: false,
};
async function olsFetch(method, body) {
  const r = await fetch(OLS.url + (method === 'GET' ? '?key=login_screen&admin=1' : ''), { method, headers: { 'content-type': 'application/json', 'x-cms-session': S.token || '' }, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' });
  let p = null; try { p = await r.json(); } catch (e) { /* */ }
  if (!r.ok || !p || !p.ok) throw new Error((p && p.error) || (r.status === 404 ? 'ยังไม่ได้ติดตั้งเซิร์ฟเวอร์ Theme' : 'โหลดไม่สำเร็จ (' + r.status + ')'));
  return p;
}
function olsName(k) { const d = OLS.designs.find(x => x.key === k); return d ? d.name : k; }
function olsPage() {
  const c = OLS.draft, saved = OLS.data;
  const card = d => {
    const pickOne = c.mode === 'fixed', inPool = c.pool.includes(d.key);
    const on = pickOne ? c.design === d.key : (c.mode === 'time' ? Object.values(c.time).includes(d.key) : inPool);
    const ctl = pickOne ? `<input type="radio" name="ols-design" value="${d.key}"${c.design === d.key ? ' checked' : ''} data-ols-design>`
      : c.mode === 'time' ? '' : `<input type="checkbox" value="${d.key}"${inPool ? ' checked' : ''} data-ols-pool>`;
    return `<label class="ols-card${on ? ' on' : ''}"><img src="assets/login/${d.key}.jpg" alt="ตัวอย่าง ${esc(d.name)}" loading="lazy">
      <span class="ols-cap">${ctl}<span><b>${esc(d.name)}</b><small>${esc(d.th)}</small></span><a class="ols-pv" href="index.html?lh=${d.key}" target="_blank" rel="noopener" title="เปิดดูตัวอย่างหน้าจริง">ดูตัวอย่าง ↗</a></span></label>`;
  };
  const opts = sel => OLS.designs.map(d => `<option value="${d.key}"${sel === d.key ? ' selected' : ''}>${esc(d.name)} · ${esc(d.th)}</option>`).join('');
  const changed = JSON.stringify(c) !== JSON.stringify(saved.config);
  return `<div class="oc-card ols"><h2>Log in Screen</h2>
    <p class="muted">ภาพหน้าเข้าสู่ระบบหลัก — ทุกคนเข้าระบบจากหน้านี้ · เปลี่ยนแล้วเครื่องอื่นเห็นภายใน 1–2 นาที (เปิดหน้าใหม่)</p>
    <style>
      .ols-modes{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin:14px 0}
      .ols-mode{border:1.5px solid #dfe8e3;border-radius:14px;padding:12px 14px;cursor:pointer;display:flex;gap:10px;align-items:flex-start;background:#fff}
      .ols-mode.on{border-color:#17694A;background:#F1F8F4}.ols-mode b{display:block;font-size:14.5px}.ols-mode small{color:#5b6b63}
      .ols-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:14px}
      .ols-card{border:2px solid #e3ece7;border-radius:16px;overflow:hidden;background:#fff;cursor:pointer;display:block;transition:border-color .15s,box-shadow .15s}
      .ols-card.on{border-color:#17694A;box-shadow:0 0 0 4px rgba(23,105,74,.14)}
      .ols-card img{display:block;width:100%;aspect-ratio:16/10;object-fit:cover;background:#eef3f0}
      .ols-cap{display:flex;align-items:center;gap:10px;padding:10px 12px}.ols-cap>span{flex:1;min-width:0}.ols-cap b{display:block;font-size:14px}.ols-cap small{color:#5b6b63}
      .ols-cap input{width:18px;height:18px;accent-color:#17694A;flex:none}.ols-pv{font-size:12.5px;white-space:nowrap}
      .ols-time{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;margin:14px 0}
      .ols-time label{display:block;border:1px solid #dfe8e3;border-radius:12px;padding:10px 12px;background:#fff}.ols-time b{font-size:14px}.ols-time small{color:#5b6b63;margin-left:6px}
      .ols-time select{width:100%;margin-top:6px;padding:8px;border-radius:10px;border:1px solid #cfdcd5;font:inherit}
      .ols-bar{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:16px}.ols-bar .muted{font-size:13px}
      @media (max-width:600px){.ols-grid{grid-template-columns:1fr 1fr}.ols-cap{flex-wrap:wrap}.ols-pv{width:100%}}
    </style>
    <h3 style="margin:16px 0 0">วิธีแสดง</h3>
    <div class="ols-modes">${OLS.modes.map(([k, l, s]) => `<label class="ols-mode${c.mode === k ? ' on' : ''}"><input type="radio" name="ols-mode" value="${k}"${c.mode === k ? ' checked' : ''} data-ols-mode><span><b>${l}</b><small>${s}</small></span></label>`).join('')}</div>
    ${c.mode === 'time' ? `<div class="ols-time">${OLS.slots.map(([k, l, h]) => `<label><b>${l}</b><small>${h}</small><select data-ols-slot="${k}">${opts(c.time[k])}</select></label>`).join('')}</div>` : ''}
    <h3 style="margin:16px 0 10px">${c.mode === 'fixed' ? 'เลือกแบบ' : c.mode === 'time' ? 'แบบทั้งหมด' : 'ติ๊กแบบที่ใช้ (อย่างน้อย 2 แบบ)'}</h3>
    <div class="ols-grid">${OLS.designs.map(card).join('')}</div>
    <div class="ols-bar"><button class="btn primary" data-ols-save${changed && !OLS.busy ? '' : ' disabled'}>${OLS.busy ? 'กำลังบันทึก…' : 'บันทึก'}</button>${changed ? '<button class="btn" data-ols-reset>ยกเลิกที่แก้</button>' : ''}
      <span class="muted">${saved.updated_by ? `แก้ล่าสุดโดย ${esc(saved.updated_by)} · ${esc(new Date(saved.updated_at).toLocaleString('th-TH'))}` : 'ยังไม่เคยตั้งค่า (ใช้ Coffee Cup)'}</span></div>
    <p id="ols-msg" role="status"></p></div>`;
}
function olsRender(msg, bad) { ocMain(olsPage()); const m = document.getElementById('ols-msg'); if (m && msg) { m.textContent = msg; m.className = 'status ' + (bad ? 'bad' : 'ok'); } }
async function ocLoginScreenLoad() {
  try {
    OLS.data = await olsFetch('GET');
    OLS.draft = JSON.parse(JSON.stringify(OLS.data.config));
    olsRender();
  } catch (e) { ocMain(`<div class="oc-card"><h2>Log in Screen</h2><p class="status bad">${esc(e.message)}</p></div>`); }
}
document.addEventListener('change', e => {
  const t = e.target; if (!OLS.draft || !t.closest || !t.closest('.ols')) return;
  const c = OLS.draft;
  if (t.matches('[data-ols-mode]')) c.mode = t.value;
  else if (t.matches('[data-ols-design]')) c.design = t.value;
  else if (t.matches('[data-ols-pool]')) { c.pool = OLS.designs.map(d => d.key).filter(k => k === t.value ? t.checked : c.pool.includes(k)); }
  else if (t.matches('[data-ols-slot]')) c.time[t.dataset.olsSlot] = t.value;
  else return;
  olsRender();
});
document.addEventListener('click', async e => {
  const b = e.target.closest && e.target.closest('[data-ols-save],[data-ols-reset]'); if (!b || !OLS.draft) return;
  if (b.matches('[data-ols-reset]')) { OLS.draft = JSON.parse(JSON.stringify(OLS.data.config)); return olsRender(); }
  const c = OLS.draft;
  if ((c.mode === 'random' || c.mode === 'daily') && c.pool.length < 2) return olsRender('ติ๊กอย่างน้อย 2 แบบ', true);
  OLS.busy = true; olsRender();
  try {
    const r = await olsFetch('POST', { key: 'login_screen', config: c });
    OLS.data = { ...OLS.data, config: r.config, updated_by: r.updated_by, updated_at: r.updated_at, version: r.version };
    OLS.draft = JSON.parse(JSON.stringify(r.config)); OLS.busy = false;
    try { localStorage.setItem('amz.login.screen.v1', JSON.stringify(r.config)); } catch (err) { /* เครื่องนี้เห็นทันที */ }
    olsRender(r.notice || 'บันทึกแล้ว');
  } catch (err) { OLS.busy = false; olsRender(err.message, true); }
});
