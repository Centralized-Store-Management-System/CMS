/* Owner App › Theme › Set PIN Screen (19 ธ.ค. 2569 · เจ้าของร้าน)
 * เลือกภาพหน้าตั้ง PIN ครั้งแรก (พนักงาน / Finance-HR Controller ใหม่ · js/setup-hero.js) — กรอบเต็มจอ + ภาพ 5 แบบชุดเดียวกับหน้าเข้าสู่ระบบ แต่ตั้งแยกกันได้
 * โหมด: แบบเดียว · สุ่มทุกครั้งที่เปิด · เปลี่ยนวันละแบบ · ตามช่วงเวลา
 * บันทึกที่ Edge Function theme-api key setup_screen (Owner เท่านั้น · ตรวจที่เซิร์ฟเวอร์ ด้วยกติกาเดียวกับ login_screen)
 * ดูตัวอย่างหน้าจริง: index.html?shr=<แบบ> (ยังไม่เข้าระบบ) · ต้องโหลดหลัง owner-login-screen.js (ใช้รายชื่อแบบ OLS.designs) */
'use strict';
const OSS = {
  url: (typeof AMZ_API === 'string' && AMZ_API) ? AMZ_API.replace(/\/[^/]*$/, '/theme-api') : '',   // js/config.js
  get designs() { return (typeof OLS === 'object' && OLS.designs) || []; },   // ชุดภาพเดียวกับ Log in Screen (owner-login-screen.js)
  modes: [
    ['fixed', 'แบบเดียว', 'ทุกคนเห็นแบบเดียวกันตลอด'],
    ['random', 'สุ่มทุกครั้งที่เปิด', 'สุ่มจากแบบที่ติ๊กไว้'],
    ['daily', 'เปลี่ยนวันละแบบ', 'วนตามแบบที่ติ๊กไว้ วันละแบบ'],
    ['time', 'ตามช่วงเวลา', 'เลือกแบบของแต่ละช่วงในวัน'],
  ],
  slots: [['morning', 'เช้า', '05:00–11:59'], ['afternoon', 'บ่าย', '12:00–16:59'], ['evening', 'เย็น', '17:00–20:59'], ['night', 'ค่ำ', '21:00–04:59']],
  data: null, draft: null, busy: false,
};
async function ossFetch(method, body) {
  const r = await fetch(OSS.url + (method === 'GET' ? '?key=setup_screen&admin=1' : ''), { method, headers: { 'content-type': 'application/json', 'x-cms-session': S.token || '' }, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' });
  let p = null; try { p = await r.json(); } catch (e) { /* */ }
  if (!r.ok || !p || !p.ok) throw new Error((p && p.error) || (r.status === 404 ? 'ยังไม่ได้ติดตั้งเซิร์ฟเวอร์ Theme' : 'โหลดไม่สำเร็จ (' + r.status + ')'));
  return p;
}
function ossName(k) { const d = OSS.designs.find(x => x.key === k); return d ? d.name : k; }
function ossPage() {
  const c = OSS.draft, saved = OSS.data;
  const card = d => {
    const pickOne = c.mode === 'fixed', inPool = c.pool.includes(d.key);
    const on = pickOne ? c.design === d.key : (c.mode === 'time' ? Object.values(c.time).includes(d.key) : inPool);
    const ctl = pickOne ? `<input type="radio" name="oss-design" value="${d.key}"${c.design === d.key ? ' checked' : ''} data-oss-design>`
      : c.mode === 'time' ? '' : `<input type="checkbox" value="${d.key}"${inPool ? ' checked' : ''} data-oss-pool>`;
    return `<label class="oss-card${on ? ' on' : ''}"><img src="assets/login/${d.key}.jpg" alt="ตัวอย่าง ${esc(d.name)}" loading="lazy">
      <span class="oss-cap">${ctl}<span><b>${esc(d.name)}</b><small>${esc(d.th)}</small></span><a class="oss-pv" href="index.html?shr=${d.key}" target="_blank" rel="noopener" title="เปิดดูตัวอย่างหน้าจริง">ดูตัวอย่าง ↗</a></span></label>`;
  };
  const opts = sel => OSS.designs.map(d => `<option value="${d.key}"${sel === d.key ? ' selected' : ''}>${esc(d.name)} · ${esc(d.th)}</option>`).join('');
  const changed = JSON.stringify(c) !== JSON.stringify(saved.config);
  return `<div class="oc-card oss"><h2>Set PIN Screen</h2>
    <p class="muted">ภาพหน้าตั้ง PIN ครั้งแรก — พนักงานใหม่ · Finance / HR Controller ใหม่เห็นหน้านี้ตอนเปิดใช้บัญชี (เต็มจอแบบเดียวกับหน้าเข้าสู่ระบบ) · เปลี่ยนแล้วเห็นผลภายใน 1–2 นาที</p>
    <style>
      .oss-modes{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin:14px 0}
      .oss-mode{border:1.5px solid #dfe8e3;border-radius:14px;padding:12px 14px;cursor:pointer;display:flex;gap:10px;align-items:flex-start;background:#fff}
      .oss-mode.on{border-color:#17694A;background:#F1F8F4}.oss-mode b{display:block;font-size:14.5px}.oss-mode small{color:#5b6b63}
      .oss-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:14px}
      .oss-card{border:2px solid #e3ece7;border-radius:16px;overflow:hidden;background:#fff;cursor:pointer;display:block;transition:border-color .15s,box-shadow .15s}
      .oss-card.on{border-color:#17694A;box-shadow:0 0 0 4px rgba(23,105,74,.14)}
      .oss-card img{display:block;width:100%;aspect-ratio:16/10;object-fit:cover;background:#eef3f0}
      .oss-cap{display:flex;align-items:center;gap:10px;padding:10px 12px}.oss-cap>span{flex:1;min-width:0}.oss-cap b{display:block;font-size:14px}.oss-cap small{color:#5b6b63}
      .oss-cap input{width:18px;height:18px;accent-color:#17694A;flex:none}.oss-pv{font-size:12.5px;white-space:nowrap}
      .oss-time{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;margin:14px 0}
      .oss-time label{display:block;border:1px solid #dfe8e3;border-radius:12px;padding:10px 12px;background:#fff}.oss-time b{font-size:14px}.oss-time small{color:#5b6b63;margin-left:6px}
      .oss-time select{width:100%;margin-top:6px;padding:8px;border-radius:10px;border:1px solid #cfdcd5;font:inherit}
      .oss-bar{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:16px}.oss-bar .muted{font-size:13px}
      @media (max-width:600px){.oss-grid{grid-template-columns:1fr 1fr}.oss-cap{flex-wrap:wrap}.oss-pv{width:100%}}
    </style>
    <h3 style="margin:16px 0 0">วิธีแสดง</h3>
    <div class="oss-modes">${OSS.modes.map(([k, l, s]) => `<label class="oss-mode${c.mode === k ? ' on' : ''}"><input type="radio" name="oss-mode" value="${k}"${c.mode === k ? ' checked' : ''} data-oss-mode><span><b>${l}</b><small>${s}</small></span></label>`).join('')}</div>
    ${c.mode === 'time' ? `<div class="oss-time">${OSS.slots.map(([k, l, h]) => `<label><b>${l}</b><small>${h}</small><select data-oss-slot="${k}">${opts(c.time[k])}</select></label>`).join('')}</div>` : ''}
    <h3 style="margin:16px 0 10px">${c.mode === 'fixed' ? 'เลือกแบบ' : c.mode === 'time' ? 'แบบทั้งหมด' : 'ติ๊กแบบที่ใช้ (อย่างน้อย 2 แบบ)'}</h3>
    <div class="oss-grid">${OSS.designs.map(card).join('')}</div>
    <div class="oss-bar"><button class="btn primary" data-oss-save${changed && !OSS.busy ? '' : ' disabled'}>${OSS.busy ? 'กำลังบันทึก…' : 'บันทึก'}</button>${changed ? '<button class="btn" data-oss-reset>ยกเลิกที่แก้</button>' : ''}
      <span class="muted">${saved.updated_by ? `แก้ล่าสุดโดย ${esc(saved.updated_by)} · ${esc(new Date(saved.updated_at).toLocaleString('th-TH'))}` : 'ยังไม่เคยตั้งค่า (ใช้ Coffee Cup)'}</span></div>
    <p id="oss-msg" role="status"></p></div>`;
}
function ossRender(msg, bad) { ocMain(ossPage()); const m = document.getElementById('oss-msg'); if (m && msg) { m.textContent = msg; m.className = 'status ' + (bad ? 'bad' : 'ok'); } }
async function ocSetupScreenLoad() {
  try {
    OSS.data = await ossFetch('GET');
    OSS.draft = JSON.parse(JSON.stringify(OSS.data.config));
    ossRender();
  } catch (e) { ocMain(`<div class="oc-card"><h2>Set PIN Screen</h2><p class="status bad">${esc(e.message)}</p></div>`); }
}
document.addEventListener('change', e => {
  const t = e.target; if (!OSS.draft || !t.closest || !t.closest('.oss')) return;
  const c = OSS.draft;
  if (t.matches('[data-oss-mode]')) c.mode = t.value;
  else if (t.matches('[data-oss-design]')) c.design = t.value;
  else if (t.matches('[data-oss-pool]')) { c.pool = OSS.designs.map(d => d.key).filter(k => k === t.value ? t.checked : c.pool.includes(k)); }
  else if (t.matches('[data-oss-slot]')) c.time[t.dataset.ossSlot] = t.value;
  else return;
  ossRender();
});
document.addEventListener('click', async e => {
  const b = e.target.closest && e.target.closest('[data-oss-save],[data-oss-reset]'); if (!b || !OSS.draft) return;
  if (b.matches('[data-oss-reset]')) { OSS.draft = JSON.parse(JSON.stringify(OSS.data.config)); return ossRender(); }
  const c = OSS.draft;
  if ((c.mode === 'random' || c.mode === 'daily') && c.pool.length < 2) return ossRender('ติ๊กอย่างน้อย 2 แบบ', true);
  OSS.busy = true; ossRender();
  try {
    const r = await ossFetch('POST', { key: 'setup_screen', config: c });
    OSS.data = { ...OSS.data, config: r.config, updated_by: r.updated_by, updated_at: r.updated_at, version: r.version };
    OSS.draft = JSON.parse(JSON.stringify(r.config)); OSS.busy = false;
    try { localStorage.setItem('amz.setup.screen.v1', JSON.stringify(r.config)); } catch (err) { /* เครื่องนี้เห็นทันที */ }
    ossRender(r.notice || 'บันทึกแล้ว');
  } catch (err) { OSS.busy = false; ossRender(err.message, true); }
});
