/* Owner App › Theme › Set PIN Screen (19 ธ.ค. 2569 · เจ้าของร้าน)
 * เลือกภาพหน้าตั้ง PIN ครั้งแรก (พนักงาน / Controller ใหม่ · js/setup-hero.js)
 * โหมด: แบบเดียว · สุ่มทุกครั้งที่เปิด · เปลี่ยนวันละแบบ · บันทึกที่ theme-api key setup_screen (Owner เท่านั้น · ตรวจที่เซิร์ฟเวอร์)
 * ภาพมาจาก js/setup-art.js (ชุดเดียวกับหน้าจริง) · รายชื่อแบบต้องตรงกับ supabase/functions/theme-api/setup-screen.js */
'use strict';
const OSS = {
  url: (typeof AMZ_API === 'string' && AMZ_API) ? AMZ_API.replace(/\/[^/]*$/, '/theme-api') : '',
  modes: [
    ['fixed', 'แบบเดียว', 'ทุกคนเห็นภาพเดียวกันตลอด'],
    ['random', 'สุ่มทุกครั้งที่เปิด', 'สุ่มจากภาพที่ติ๊กไว้'],
    ['daily', 'เปลี่ยนวันละแบบ', 'วนตามภาพที่ติ๊กไว้ วันละภาพ'],
  ],
  data: null, draft: null, busy: false,
};
const ossKeys = () => Object.keys(window.SETUP_ART || {});
async function ossFetch(method, body) {
  const r = await fetch(OSS.url + (method === 'GET' ? '?key=setup_screen&admin=1' : ''), { method, headers: { 'content-type': 'application/json', 'x-cms-session': S.token || '' }, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' });
  let p = null; try { p = await r.json(); } catch (e) { /* */ }
  if (!r.ok || !p || !p.ok) throw new Error((p && p.error) || 'โหลดไม่สำเร็จ (' + r.status + ')');
  return p;
}
function ossPage() {
  const c = OSS.draft, saved = OSS.data, A = window.SETUP_ART || {};
  const card = k => {
    const one = c.mode === 'fixed', inPool = c.pool.includes(k), on = one ? c.design === k : inPool;
    const ctl = one ? `<input type="radio" name="oss-design" value="${k}"${c.design === k ? ' checked' : ''} data-oss-design>` : `<input type="checkbox" value="${k}"${inPool ? ' checked' : ''} data-oss-pool>`;
    return `<label class="oss-card${on ? ' on' : ''}"><span class="oss-img">${window.setupArtSvg(k, 'oss-svg')}<span class="oss-badge">Log in &amp; Password Management</span></span>
      <span class="oss-cap">${ctl}<span><b>${esc(A[k][0])}</b><small>${esc(A[k][1])}</small></span></span></label>`;
  };
  const changed = JSON.stringify(c) !== JSON.stringify(saved.config);
  return `<div class="oc-card oss"><h2>Set PIN Screen</h2>
    <p class="muted">ภาพหน้าตั้ง PIN ครั้งแรก — พนักงานใหม่ · Finance / HR Controller ใหม่เห็นหน้านี้ตอนเปิดใช้บัญชี · เปลี่ยนแล้วเห็นผลภายใน 1–2 นาที</p>
    <style>
      .oss-modes{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin:14px 0}
      .oss-mode{border:1.5px solid #dfe8e3;border-radius:14px;padding:12px 14px;cursor:pointer;display:flex;gap:10px;align-items:flex-start;background:#fff}
      .oss-mode.on{border-color:#17694A;background:#F1F8F4}.oss-mode b{display:block;font-size:14.5px}.oss-mode small{color:#5b6b63}
      .oss-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:14px}
      .oss-card{border:2px solid #e3ece7;border-radius:16px;overflow:hidden;background:#fff;cursor:pointer;display:block;transition:border-color .15s,box-shadow .15s}
      .oss-card.on{border-color:#17694A;box-shadow:0 0 0 4px rgba(23,105,74,.14)}
      .oss-img{position:relative;display:block;aspect-ratio:16/9}.oss-svg{position:absolute;inset:0;width:100%;height:100%;display:block}
      .oss-badge{position:absolute;left:10px;bottom:10px;font-size:10.5px;background:#FAEEDA;color:#633806;padding:2px 7px;border-radius:5px}
      .oss-cap{display:flex;align-items:center;gap:10px;padding:10px 12px}.oss-cap>span{flex:1;min-width:0}.oss-cap b{display:block;font-size:14px}.oss-cap small{color:#5b6b63}
      .oss-cap input{width:18px;height:18px;accent-color:#17694A;flex:none}
      .oss-bar{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:16px}.oss-bar .muted{font-size:13px}
      @media (max-width:600px){.oss-grid{grid-template-columns:1fr 1fr}}
    </style>
    <h3 style="margin:16px 0 0">วิธีแสดง</h3>
    <div class="oss-modes">${OSS.modes.map(([k, l, s]) => `<label class="oss-mode${c.mode === k ? ' on' : ''}"><input type="radio" name="oss-mode" value="${k}"${c.mode === k ? ' checked' : ''} data-oss-mode><span><b>${l}</b><small>${s}</small></span></label>`).join('')}</div>
    <h3 style="margin:16px 0 10px">${c.mode === 'fixed' ? 'เลือกภาพ' : 'ติ๊กภาพที่ใช้ (อย่างน้อย 2 ภาพ)'}</h3>
    <div class="oss-grid">${ossKeys().map(card).join('')}</div>
    <div class="oss-bar"><button class="btn primary" data-oss-save${changed && !OSS.busy ? '' : ' disabled'}>${OSS.busy ? 'กำลังบันทึก…' : 'บันทึก'}</button>${changed ? '<button class="btn" data-oss-reset>ยกเลิกที่แก้</button>' : ''}
      <span class="muted">${saved.updated_by ? `แก้ล่าสุดโดย ${esc(saved.updated_by)} · ${esc(new Date(saved.updated_at).toLocaleString('th-TH'))}` : 'ยังไม่เคยตั้งค่า (ใช้ Coffee Cup)'}</span></div>
    <p id="oss-msg" role="status"></p></div>`;
}
function ossRender(msg, bad) { ocMain(ossPage()); const m = document.getElementById('oss-msg'); if (m && msg) { m.textContent = msg; m.className = 'status ' + (bad ? 'bad' : 'ok'); } }
async function ocSetupScreenLoad() {
  try {
    if (!window.SETUP_ART) throw new Error('ไม่พบชุดภาพ (js/setup-art.js)');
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
  else if (t.matches('[data-oss-pool]')) c.pool = ossKeys().filter(k => k === t.value ? t.checked : c.pool.includes(k));
  else return;
  ossRender();
});
document.addEventListener('click', async e => {
  const b = e.target.closest && e.target.closest('[data-oss-save],[data-oss-reset]'); if (!b || !OSS.draft) return;
  if (b.matches('[data-oss-reset]')) { OSS.draft = JSON.parse(JSON.stringify(OSS.data.config)); return ossRender(); }
  const c = OSS.draft;
  if (c.mode !== 'fixed' && c.pool.length < 2) return ossRender('ติ๊กอย่างน้อย 2 ภาพ', true);
  OSS.busy = true; ossRender();
  try {
    const r = await ossFetch('POST', { key: 'setup_screen', config: c });
    OSS.data = { ...OSS.data, config: r.config, updated_by: r.updated_by, updated_at: r.updated_at, version: r.version };
    OSS.draft = JSON.parse(JSON.stringify(r.config)); OSS.busy = false;
    try { localStorage.setItem('amz.setup.screen.v1', JSON.stringify(r.config)); } catch (err) { /* */ }
    ossRender(r.notice || 'บันทึกแล้ว');
  } catch (err) { OSS.busy = false; ossRender(err.message, true); }
});
