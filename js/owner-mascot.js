/* Owner App › Theme › Mascot (19 ธ.ค. 2569 · เจ้าของร้าน)
 * ตัวการ์ตูนยืนบนช่อง Username มุมขวาของการ์ดหน้าเข้าสู่ระบบ (js/login-mascot.js)
 * ตั้งค่า: แสดง / ไม่แสดง · ขนาด เล็ก-กลาง-ใหญ่ · ทักทาย (แตะตัว / กรอกชื่อเสร็จ / กด Sign in = ดีใจ · เข้าไม่ผ่าน = ส่ายตัว)
 * บันทึกที่ Edge Function theme-api key login_mascot (Owner เท่านั้น · ตรวจค่าที่เซิร์ฟเวอร์ theme-api/login-mascot.js) */
'use strict';
const OMA = {
  url: (typeof AMZ_API === 'string' && AMZ_API) ? AMZ_API.replace(/\/[^/]*$/, '/theme-api') : '',
  sizes: [['s', 'เล็ก'], ['m', 'กลาง'], ['l', 'ใหญ่']],
  px: { s: 95, m: 112, l: 129 },
  data: null, draft: null, busy: false, cheer: false,
};
async function omaFetch(method, body) {
  const r = await fetch(OMA.url + (method === 'GET' ? '?key=login_mascot&admin=1' : ''), { method, headers: { 'content-type': 'application/json', 'x-cms-session': S.token || '' }, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' });
  let p = null; try { p = await r.json(); } catch (e) { /* */ }
  if (!r.ok || !p || !p.ok) throw new Error((p && p.error) || (r.status === 404 ? 'ยังไม่ได้ติดตั้งเซิร์ฟเวอร์ Theme' : 'โหลดไม่สำเร็จ (' + r.status + ')'));
  return p;
}
function omaPage() {
  const c = OMA.draft, saved = OMA.data, h = OMA.px[c.size];
  const changed = JSON.stringify(c) !== JSON.stringify(saved.config);
  const sw = (key, on, title, sub) => `<label class="oma-sw${on ? ' on' : ''}"><input type="checkbox" data-oma="${key}"${on ? ' checked' : ''}><span class="oma-tg" aria-hidden="true"></span><span><b>${title}</b><small>${sub}</small></span></label>`;
  return `<div class="oc-card oma"><h2>Mascot</h2>
    <p class="muted">ตัวการ์ตูนยืนบนช่อง Username มุมขวาของหน้าเข้าสู่ระบบ — ไม่บังช่องกรอก หัวข้อ หรือปุ่ม · จอเล็กจนวางไม่พอจะซ่อนเอง · เปลี่ยนแล้วเห็นผลภายใน 1–2 นาที</p>
    <style>
      .oma-wrap{display:grid;grid-template-columns:minmax(260px,360px) 1fr;gap:22px;align-items:start;margin-top:14px}
      .oma-pv{background:linear-gradient(160deg,#0f5c40,#17694A);border-radius:20px;padding:26px 22px}
      .oma-card{position:relative;background:#fff;border-radius:18px;padding:22px 18px 18px;box-shadow:0 18px 40px -22px rgba(0,0,0,.5)}
      .oma-card b.t{display:block;font-size:22px;font-weight:600}.oma-card .s{color:#5b6b63;font-size:13px;margin:2px 0 14px;padding-right:${Math.round(h * .975) + 6}px}
      .oma-card .l{font-size:13px;font-weight:600;margin-bottom:6px}.oma-card .i{height:44px;border:1px solid #dfe8e3;border-radius:12px;background:#f7faf8;color:#8a978f;font-size:14px;display:flex;align-items:center;padding:0 12px}
      .oma-card .p{height:44px;border-radius:12px;background:#17694A;margin-top:12px}
      .oma-iw{position:relative}.oma-m{position:absolute;right:6px;bottom:calc(100% - 4px);height:${h}px;cursor:pointer;filter:drop-shadow(0 6px 6px rgba(16,36,27,.16))}
      .oma-m.off{opacity:.18;filter:grayscale(1)}
      .oma-opts{display:grid;gap:12px}
      .oma-sw{display:flex;gap:12px;align-items:flex-start;border:1.5px solid #dfe8e3;border-radius:14px;padding:12px 14px;cursor:pointer;background:#fff}
      .oma-sw.on{border-color:#17694A;background:#F1F8F4}.oma-sw input{position:absolute;opacity:0;pointer-events:none}
      .oma-sw b{display:block;font-size:14.5px}.oma-sw small{color:#5b6b63}
      .oma-tg{flex:none;width:40px;height:24px;border-radius:12px;background:#cfdcd5;position:relative;transition:background .15s;margin-top:2px}
      .oma-tg::after{content:"";position:absolute;top:3px;left:3px;width:18px;height:18px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.2);transition:transform .15s}
      .oma-sw.on .oma-tg{background:#17694A}.oma-sw.on .oma-tg::after{transform:translateX(16px)}
      .oma-sz{display:flex;gap:8px}.oma-sz label{flex:1;text-align:center;border:1.5px solid #dfe8e3;border-radius:12px;padding:10px;cursor:pointer;background:#fff;font-weight:600}
      .oma-sz label.on{border-color:#17694A;background:#F1F8F4;color:#17694A}.oma-sz input{position:absolute;opacity:0;pointer-events:none}
      .oma-poses{display:flex;gap:14px;align-items:flex-end}.oma-poses figure{margin:0;text-align:center}.oma-poses img{height:84px}.oma-poses figcaption{font-size:12.5px;color:#5b6b63}
      .oma-bar{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:18px}.oma-bar .muted{font-size:13px}
      @media (max-width:720px){.oma-wrap{grid-template-columns:1fr}}
    </style>
    <div class="oma-wrap">
      <div class="oma-pv" aria-label="ตัวอย่างการ์ดหน้าเข้าสู่ระบบ"><div class="oma-card">
        <b class="t">Sign in</b><p class="s">เข้าสู่ระบบด้วยชื่อผู้ใช้และ PIN 6 หลัก</p>
        <div class="l">Username</div><div class="oma-iw"><div class="i">เช่น staff_somchaij</div>
        <img class="oma-m${c.on ? '' : ' off'}" src="assets/mascot/${OMA.cheer ? 'cheer' : 'idle'}.webp" alt="" data-oma-tap title="แตะเพื่อดูท่าดีใจ"></div><div class="p"></div>
      </div></div>
      <div class="oma-opts">
        ${sw('on', c.on, 'แสดงตัวการ์ตูน', 'บนหน้าเข้าสู่ระบบหลัก (ลิงก์หลัก · แอป Controller)')}
        <div><b style="display:block;margin-bottom:8px">ขนาด</b><div class="oma-sz">${OMA.sizes.map(([k, l]) => `<label class="${c.size === k ? 'on' : ''}"><input type="radio" name="oma-size" value="${k}" data-oma="size"${c.size === k ? ' checked' : ''}>${l}</label>`).join('')}</div>
          <small class="muted">ใหญ่ = ใช้ได้เต็มที่บนคอม · มือถือจอเล็กระบบย่อให้เองเพื่อไม่ทับข้อความ</small></div>
        ${sw('react', c.react, 'ทักทาย', 'แตะตัว / กรอกชื่อผู้ใช้เสร็จ / กด Sign in = ดีใจ · เข้าไม่ผ่าน = ส่ายตัว')}
        <div class="oma-poses"><figure><img src="assets/mascot/idle.webp" alt="ท่าปกติ"><figcaption>ท่าปกติ</figcaption></figure><figure><img src="assets/mascot/cheer.webp" alt="ท่าดีใจ"><figcaption>ท่าดีใจ</figcaption></figure>
          <a href="index.html" target="_blank" rel="noopener" style="margin-left:auto;font-size:13px">ดูหน้าจริง ↗</a></div>
      </div>
    </div>
    <div class="oma-bar"><button class="btn primary" data-oma-save${changed && !OMA.busy ? '' : ' disabled'}>${OMA.busy ? 'กำลังบันทึก…' : 'บันทึก'}</button>${changed ? '<button class="btn" data-oma-reset>ยกเลิกที่แก้</button>' : ''}
      <span class="muted">${saved.updated_by ? `แก้ล่าสุดโดย ${esc(saved.updated_by)} · ${esc(new Date(saved.updated_at).toLocaleString('th-TH'))}` : 'ยังไม่เคยตั้งค่า (แสดง · ขนาดกลาง · ทักทาย)'}</span></div>
    <p id="oma-msg" role="status"></p></div>`;
}
function omaRender(msg, bad) { ocMain(omaPage()); const m = document.getElementById('oma-msg'); if (m && msg) { m.textContent = msg; m.className = 'status ' + (bad ? 'bad' : 'ok'); } }
async function ocMascotLoad() {
  try {
    OMA.data = await omaFetch('GET');
    OMA.draft = JSON.parse(JSON.stringify(OMA.data.config));
    omaRender();
  } catch (e) { ocMain(`<div class="oc-card"><h2>Mascot</h2><p class="status bad">${esc(e.message)}</p></div>`); }
}
document.addEventListener('change', e => {
  const t = e.target; if (!OMA.draft || !t.closest || !t.closest('.oma') || !t.dataset.oma) return;
  if (t.dataset.oma === 'size') OMA.draft.size = t.value; else OMA.draft[t.dataset.oma] = t.checked;
  omaRender();
});
document.addEventListener('click', async e => {
  const tap = e.target.closest && e.target.closest('[data-oma-tap]');
  if (tap && OMA.draft) { OMA.cheer = true; tap.src = 'assets/mascot/cheer.webp'; setTimeout(() => { OMA.cheer = false; const m = document.querySelector('[data-oma-tap]'); if (m) m.src = 'assets/mascot/idle.webp'; }, 2000); return; }
  const b = e.target.closest && e.target.closest('[data-oma-save],[data-oma-reset]'); if (!b || !OMA.draft) return;
  if (b.matches('[data-oma-reset]')) { OMA.draft = JSON.parse(JSON.stringify(OMA.data.config)); return omaRender(); }
  OMA.busy = true; omaRender();
  try {
    const r = await omaFetch('POST', { key: 'login_mascot', config: OMA.draft });
    OMA.data = { ...OMA.data, config: r.config, updated_by: r.updated_by, updated_at: r.updated_at, version: r.version };
    OMA.draft = JSON.parse(JSON.stringify(r.config)); OMA.busy = false;
    try { localStorage.setItem('amz.login.mascot.v1', JSON.stringify(r.config)); } catch (err) { /* เครื่องนี้เห็นทันที */ }
    omaRender(r.notice || 'บันทึกแล้ว');
  } catch (err) { OMA.busy = false; omaRender(err.message, true); }
});
