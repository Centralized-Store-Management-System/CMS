/* Owner App › Theme › Mascot (19 ธ.ค. 2569 · เจ้าของร้าน)
 * ตัวการ์ตูนยืนบนช่อง Username มุมขวาของการ์ดหน้าเข้าสู่ระบบ (js/login-mascot.js)
 * ตั้งค่า: แสดง / ไม่แสดง · ขนาด เล็ก-กลาง-ใหญ่ · ทักทาย (แตะตัว / กรอกชื่อเสร็จ / กด Sign in = ดีใจ · เข้าไม่ผ่าน = ส่ายตัว)
 * 20 ธ.ค. 2569 (เจ้าของร้าน "Mascot เพิ่มได้ 20 แบบ เดี๋ยวฉันโหลดขึ้นไป แบบแรนด้อมได้คล้ายกับ theme"):
 *   คลัง Mascot = แบบติดระบบ + อัปโหลดเองได้ 20 แบบ (GIF / WebP / PNG ≤ 3 MB · ท่าปกติ + ท่าดีใจไม่บังคับ)
 *   การแสดง: แบบเดียว · สุ่มทุกครั้งที่เปิดหน้า · วันละแบบ (เลือกได้ว่าแบบไหนอยู่ในรายการสุ่ม)
 *   ตอนอัปโหลด หน้าเว็บหาขอบเขตตัวการ์ตูน (ตัดขอบใส · ทุกเฟรมถ้าเบราว์เซอร์รองรับ) เก็บเป็น crop ในค่า → หน้าเข้าสู่ระบบแสดงพอดีกล่อง
 * บันทึกที่ Edge Function theme-api key login_mascot (Owner เท่านั้น · ตรวจค่าที่เซิร์ฟเวอร์ theme-api/login-mascot.js · ภาพ assets.ts) */
'use strict';
const OMA = {
  url: (typeof AMZ_API === 'string' && AMZ_API) ? AMZ_API.replace(/\/[^/]*$/, '/theme-api') : '',
  sizes: [['s', 'เล็ก'], ['m', 'กลาง'], ['l', 'ใหญ่']],
  modes: [['fixed', 'แบบเดียว', 'ใช้แบบที่เลือกตลอด'], ['random', 'สุ่มทุกครั้ง', 'เปิดหน้าใหม่ได้แบบใหม่'], ['daily', 'วันละแบบ', 'ทุกเครื่องเห็นแบบเดียวกันทั้งวัน']],
  px: { s: 95, m: 112, l: 129 }, MAX: 20, MAX_BYTES: 3 * 1024 * 1024,
  BUILT: { id: 'builtin', name: 'ติดระบบ', idle: { url: 'assets/mascot/idle.webp', crop: { x: 0, y: 0, w: 1, h: 1, r: 234 / 240 } }, cheer: { url: 'assets/mascot/cheer.webp', crop: { x: 0, y: 0, w: 1, h: 1, r: 234 / 240 } } },
  data: null, draft: null, busy: false, up: '', cheer: '', preview: '',
};
async function omaFetch(method, body) {
  const r = await fetch(OMA.url + (method === 'GET' ? '?key=login_mascot&admin=1' : ''), { method, headers: { 'content-type': 'application/json', 'x-cms-session': S.token || '' }, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' });
  let p = null; try { p = await r.json(); } catch (e) { /* */ }
  if (!r.ok || !p || !p.ok) throw new Error((p && p.error) || (r.status === 404 ? 'ยังไม่ได้ติดตั้งเซิร์ฟเวอร์ Theme' : r.status === 413 ? 'ไฟล์ใหญ่เกิน 3 MB' : 'โหลดไม่สำเร็จ (' + r.status + ')'));
  return p;
}
const omaItems = () => [OMA.BUILT, ...(OMA.draft.items || [])];
const omaById = id => omaItems().find(i => i.id === id);
const omaInPool = id => !OMA.draft.pool.length || OMA.draft.pool.includes(id);
/** ภาพในกล่อง W×H (ตัดขอบตาม crop · ชิดล่างกลาง) — สูตรเดียวกับ js/login-mascot.js fit() */
function omaFit(pose, W, H) {
  const c = pose.crop; let cw = W, ch = W / c.r; if (ch > H) { ch = H; cw = H * c.r; }
  const iw = cw / c.w, ih = ch / c.h;
  return `width:${iw.toFixed(1)}px;height:${ih.toFixed(1)}px;left:${((W - cw) / 2 - c.x * iw).toFixed(1)}px;top:${(H - ch - c.y * ih).toFixed(1)}px`;
}
function omaFig(m, W, H, pose) {
  const p = pose === 'cheer' && m.cheer ? m.cheer : m.idle;
  return `<span class="oma-fig" style="width:${W}px;height:${H}px"><img src="${esc(p.url)}" alt="" style="${omaFit(p, W, H)}" draggable="false"></span>`;
}
function omaPage() {
  const c = OMA.draft, saved = OMA.data, h = OMA.px[c.size];
  const changed = JSON.stringify(c) !== JSON.stringify(saved.config);
  const shown = omaById(OMA.preview) || omaById(c.mode === 'fixed' ? c.pick : (c.pool[0] || c.pick)) || OMA.BUILT;
  const sw = (key, on, title, sub) => `<label class="oma-sw${on ? ' on' : ''}"><input type="checkbox" data-oma="${key}"${on ? ' checked' : ''}><span class="oma-tg" aria-hidden="true"></span><span><b>${title}</b><small>${sub}</small></span></label>`;
  const n = c.items.length, full = n >= OMA.MAX;
  const card = m => {
    const fixed = c.mode === 'fixed', sel = fixed ? c.pick === m.id : omaInPool(m.id), own = m.id !== 'builtin';
    return `<div class="oma-it${sel ? ' sel' : ''}" data-oma-it="${esc(m.id)}">
      <button class="oma-pic" data-oma-show="${esc(m.id)}" title="ดูในตัวอย่าง · แตะอีกครั้งดูท่าดีใจ">${omaFig(m, 96, 96, OMA.cheer === m.id ? 'cheer' : 'idle')}</button>
      ${own ? `<input class="oma-name" data-oma-name="${esc(m.id)}" value="${esc(m.name)}" maxlength="40" aria-label="ชื่อ Mascot">` : `<b class="oma-name">${esc(m.name)}</b>`}
      <label class="oma-pick">${fixed ? `<input type="radio" name="oma-pick" data-oma-pick="${esc(m.id)}"${sel ? ' checked' : ''}> ใช้แบบนี้` : `<input type="checkbox" data-oma-pool="${esc(m.id)}"${sel ? ' checked' : ''}> อยู่ในรายการสุ่ม`}</label>
      <div class="oma-acts">${own ? `<label class="oma-mini">${m.cheer ? 'เปลี่ยนท่าดีใจ' : '＋ ท่าดีใจ'}<input type="file" accept="image/gif,image/webp,image/png" data-oma-up="cheer" data-id="${esc(m.id)}" hidden></label>
        ${m.cheer ? `<button class="oma-mini" data-oma-nocheer="${esc(m.id)}">ลบท่าดีใจ</button>` : ''}<button class="oma-mini bad" data-oma-del="${esc(m.id)}">ลบ</button>` : '<small class="muted">ท่าปกติ + ท่าดีใจ</small>'}</div>
    </div>`;
  };
  const pw = Math.round(h * Math.min(1.6, shown.idle.crop.r));
  return `<div class="oc-card oma"><h2>Mascot</h2>
    <p class="muted">ตัวการ์ตูนยืนบนช่อง Username มุมขวาของหน้าเข้าสู่ระบบ — ไม่บังช่องกรอก หัวข้อ หรือปุ่ม · จอเล็กจนวางไม่พอจะซ่อนเอง · เปลี่ยนแล้วเห็นผลภายใน 1–2 นาที</p>
    <style>
      .oma-wrap{display:grid;grid-template-columns:minmax(260px,340px) 1fr;gap:22px;align-items:start;margin-top:14px}
      .oma-pv{background:linear-gradient(160deg,#0f5c40,#17694A);border-radius:20px;padding:26px 22px;position:sticky;top:12px}
      .oma-card{position:relative;background:#fff;border-radius:18px;padding:22px 18px 18px;box-shadow:0 18px 40px -22px rgba(0,0,0,.5)}
      .oma-card b.t{display:block;font-size:22px;font-weight:600}.oma-card .s{color:#5b6b63;font-size:13px;margin:2px 0 14px;padding-right:${pw + 6}px}
      .oma-card .l{font-size:13px;font-weight:600;margin-bottom:6px}.oma-card .i{height:44px;border:1px solid #dfe8e3;border-radius:12px;background:#f7faf8;color:#8a978f;font-size:14px;display:flex;align-items:center;padding:0 12px}
      .oma-card .p{height:44px;border-radius:12px;background:#17694A;margin-top:12px}
      .oma-iw{position:relative}.oma-m{position:absolute;right:6px;bottom:calc(100% - 4px);cursor:pointer;filter:drop-shadow(0 6px 6px rgba(16,36,27,.16))}
      .oma-m.off{opacity:.18;filter:grayscale(1)}
      .oma-fig{position:relative;display:block;overflow:hidden}.oma-fig img{position:absolute;max-width:none;pointer-events:none}
      .oma-pv small{display:block;color:#d6eadf;margin-top:10px;font-size:12.5px}
      .oma-opts{display:grid;gap:14px}
      .oma-sw{display:flex;gap:12px;align-items:flex-start;border:1.5px solid #dfe8e3;border-radius:14px;padding:12px 14px;cursor:pointer;background:#fff}
      .oma-sw.on{border-color:#17694A;background:#F1F8F4}.oma-sw input{position:absolute;opacity:0;pointer-events:none}
      .oma-sw b{display:block;font-size:14.5px}.oma-sw small{color:#5b6b63}
      .oma-tg{flex:none;width:40px;height:24px;border-radius:12px;background:#cfdcd5;position:relative;transition:background .15s;margin-top:2px}
      .oma-tg::after{content:"";position:absolute;top:3px;left:3px;width:18px;height:18px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.2);transition:transform .15s}
      .oma-sw.on .oma-tg{background:#17694A}.oma-sw.on .oma-tg::after{transform:translateX(16px)}
      .oma-seg{display:flex;gap:8px;flex-wrap:wrap}.oma-seg label{flex:1;min-width:90px;text-align:center;border:1.5px solid #dfe8e3;border-radius:12px;padding:9px 10px;cursor:pointer;background:#fff;font-weight:600}
      .oma-seg label small{display:block;font-weight:400;color:#5b6b63;font-size:11.5px}
      .oma-seg label.on{border-color:#17694A;background:#F1F8F4;color:#17694A}.oma-seg input{position:absolute;opacity:0;pointer-events:none}
      .oma-lib{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px;margin-top:6px}
      .oma-it{border:1.5px solid #dfe8e3;border-radius:16px;padding:10px;display:grid;gap:6px;justify-items:center;background:#fff;text-align:center}
      .oma-it.sel{border-color:#17694A;background:#F1F8F4}
      .oma-pic{border:0;background:repeating-conic-gradient(#f1f5f3 0 25%,#fff 0 50%) 0 0/14px 14px;border-radius:12px;padding:6px;cursor:pointer}
      .oma-name{width:100%;font:inherit;font-weight:600;font-size:13.5px;text-align:center;border:1px solid transparent;border-radius:8px;padding:3px 4px;background:transparent}
      input.oma-name:hover,input.oma-name:focus{border-color:#cfdcd5;background:#fff}
      .oma-pick{font-size:12.5px;display:flex;gap:6px;align-items:center;cursor:pointer}
      .oma-acts{display:flex;gap:6px;flex-wrap:wrap;justify-content:center}
      .oma-mini{font:inherit;font-size:12px;border:1px solid #dfe8e3;border-radius:999px;padding:3px 10px;background:#fff;cursor:pointer;color:#17694A}
      .oma-mini.bad{color:#b42318;border-color:#f2d0cc}
      .oma-add{border:2px dashed #b9cfc3;border-radius:16px;display:grid;place-items:center;align-content:center;gap:4px;padding:16px;cursor:pointer;color:#17694A;font-weight:600;min-height:180px;text-align:center;background:#fafcfb}
      .oma-add.dis{opacity:.5;cursor:not-allowed}.oma-add small{font-weight:400;color:#5b6b63;font-size:12px}
      .oma-bar{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:18px}.oma-bar .muted{font-size:13px}
      @media (max-width:720px){.oma-wrap{grid-template-columns:1fr}.oma-pv{position:static}}
    </style>
    <div class="oma-wrap">
      <div class="oma-pv" aria-label="ตัวอย่างการ์ดหน้าเข้าสู่ระบบ"><div class="oma-card">
        <b class="t">Sign in</b><p class="s">เข้าสู่ระบบด้วยชื่อผู้ใช้และ PIN 6 หลัก</p>
        <div class="l">Username</div><div class="oma-iw"><div class="i">เช่น staff_somchaij</div>
        <span class="oma-m${c.on ? '' : ' off'}" data-oma-tap="${esc(shown.id)}" title="แตะเพื่อดูท่าดีใจ">${omaFig(shown, pw, h, OMA.cheer === shown.id ? 'cheer' : 'idle')}</span></div><div class="p"></div>
      </div><small>ตัวอย่าง: ${esc(shown.name)}${c.mode !== 'fixed' ? ' · หน้าจริงสุ่มตามรายการ' : ''}</small></div>
      <div class="oma-opts">
        ${sw('on', c.on, 'แสดงตัวการ์ตูน', 'บนหน้าเข้าสู่ระบบหลัก (ลิงก์หลัก · แอป Controller)')}
        <div><b style="display:block;margin-bottom:8px">การแสดง</b><div class="oma-seg">${OMA.modes.map(([k, l, d]) => `<label class="${c.mode === k ? 'on' : ''}"><input type="radio" name="oma-mode" value="${k}" data-oma="mode"${c.mode === k ? ' checked' : ''}>${l}<small>${d}</small></label>`).join('')}</div></div>
        <div><b style="display:block;margin-bottom:8px">ขนาด</b><div class="oma-seg">${OMA.sizes.map(([k, l]) => `<label class="${c.size === k ? 'on' : ''}"><input type="radio" name="oma-size" value="${k}" data-oma="size"${c.size === k ? ' checked' : ''}>${l}</label>`).join('')}</div>
          <small class="muted">มือถือจอเล็กระบบย่อให้เองเพื่อไม่ทับข้อความ</small></div>
        ${sw('react', c.react, 'ทักทาย', 'แตะตัว / กรอกชื่อผู้ใช้เสร็จ / กด Sign in = ท่าดีใจ (ไม่มีท่าดีใจ = เด้งตัว) · เข้าไม่ผ่าน = ส่ายตัว')}
      </div>
    </div>
    <h3 style="margin:22px 0 4px">คลัง Mascot <small class="muted">(${n} / ${OMA.MAX} แบบที่อัปโหลด + แบบติดระบบ)</small></h3>
    <p class="muted" style="margin:0 0 6px">${c.mode === 'fixed' ? 'เลือก "ใช้แบบนี้" 1 แบบ' : 'ติ๊กแบบที่ให้สุ่ม' + (c.pool.length ? '' : ' (ตอนนี้: ทุกแบบ)')} · ไฟล์ GIF / WebP / PNG ไม่เกิน 3 MB · พื้นหลังโปร่งใสสวยที่สุด · ระบบตัดขอบว่างรอบตัวการ์ตูนให้เอง</p>
    <div class="oma-lib">${omaItems().map(card).join('')}
      <label class="oma-add${full || OMA.up ? ' dis' : ''}">${OMA.up ? 'กำลังอัปโหลด…' : full ? 'ครบ ' + OMA.MAX + ' แบบแล้ว' : '＋ เพิ่ม Mascot'}<small>${full ? 'ลบแบบเดิมก่อนเพิ่มใหม่' : 'เลือกไฟล์ท่าปกติ (ท่าดีใจเพิ่มทีหลังได้)'}</small>
        <input type="file" accept="image/gif,image/webp,image/png" data-oma-up="idle" hidden${full || OMA.up ? ' disabled' : ''}></label></div>
    <div class="oma-bar"><button class="btn primary" data-oma-save${changed && !OMA.busy && !OMA.up ? '' : ' disabled'}>${OMA.busy ? 'กำลังบันทึก…' : 'บันทึก'}</button>${changed ? '<button class="btn" data-oma-reset>ยกเลิกที่แก้</button>' : ''}
      <a href="index.html" target="_blank" rel="noopener" style="font-size:13px">ดูหน้าจริง ↗</a>
      <span class="muted">${saved.updated_by ? `แก้ล่าสุดโดย ${esc(saved.updated_by)} · ${esc(new Date(saved.updated_at).toLocaleString('th-TH'))}` : 'ยังไม่เคยตั้งค่า (แสดง · ขนาดกลาง · ทักทาย · แบบติดระบบ)'}</span></div>
    <p id="oma-msg" role="status"></p></div>`;
}
function omaRender(msg, bad) {
  const y = window.scrollY, ae = document.activeElement, f = ae && ae.dataset && ae.dataset.omaName;
  ocMain(omaPage()); window.scrollTo(0, y);
  if (f) { const i = document.querySelector(`[data-oma-name="${f}"]`); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }
  const m = document.getElementById('oma-msg'); if (m && msg) { m.textContent = msg; m.className = 'status ' + (bad ? 'bad' : 'ok'); }
}
async function ocMascotLoad() {
  try {
    OMA.data = await omaFetch('GET');
    const cf = OMA.data.config = Object.assign({ on: true, size: 'm', react: true, mode: 'fixed', pick: 'builtin', pool: [], items: [] }, OMA.data.config);   // ค่าที่บันทึกก่อนมีคลัง = แบบติดระบบ
    OMA.draft = JSON.parse(JSON.stringify(cf));
    omaRender();
  } catch (e) { ocMain(`<div class="oc-card"><h2>Mascot</h2><p class="status bad">${esc(e.message)}</p></div>`); }
}
/** ขอบเขตตัวการ์ตูน (ส่วนที่ไม่ใส) รวมทุกเฟรม — ImageDecoder (Chrome/Edge/Android) · เบราว์เซอร์อื่นใช้เฟรมแรก + เผื่อขอบ */
async function omaCrop(file) {
  const scan = (src, W, H, acc) => {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(src, 0, 0, W, H);
    const d = g.getImageData(0, 0, W, H).data;
    for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (d[(y * W + x) * 4 + 3] > 24) {
      if (x < acc.x0) acc.x0 = x; if (x > acc.x1) acc.x1 = x; if (y < acc.y0) acc.y0 = y; if (y > acc.y1) acc.y1 = y;
    }
  };
  const acc = { x0: 1e9, y0: 1e9, x1: -1, y1: -1 }; let W = 0, H = 0, all = false;
  try {
    if (typeof ImageDecoder === 'function' && await ImageDecoder.isTypeSupported(file.type)) {
      const dec = new ImageDecoder({ data: await file.arrayBuffer(), type: file.type }); await dec.tracks.ready;
      const n = Math.min(dec.tracks.selectedTrack ? dec.tracks.selectedTrack.frameCount : 1, 120);
      for (let i = 0; i < n; i++) { const { image } = await dec.decode({ frameIndex: i }); W = image.displayWidth; H = image.displayHeight; scan(image, W, H, acc); image.close(); }
      dec.close(); all = n > 0;
    }
  } catch (e) { /* ใช้เฟรมแรก */ }
  if (!all) {
    const url = URL.createObjectURL(file);
    try { const im = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; }); W = im.naturalWidth; H = im.naturalHeight; scan(im, W, H, acc); }
    finally { URL.revokeObjectURL(url); }
  }
  if (!W || !H) throw new Error('อ่านภาพไม่ได้');
  if (acc.x1 < 0) return { x: 0, y: 0, w: 1, h: 1, r: Math.round(Math.min(5, Math.max(0.2, W / H)) * 10000) / 10000 };   // ใสทั้งภาพ = ใช้ทั้งภาพ
  const pad = all ? 0.02 : 0.08;   // เฟรมแรกอย่างเดียว เผื่อท่าขยับออกนอกกรอบ
  const x0 = Math.max(0, acc.x0 - W * pad), x1 = Math.min(W, acc.x1 + 2 + W * pad), y0 = Math.max(0, acc.y0 - H * pad), y1 = Math.min(H, acc.y1 + 2);
  const r4 = v => Math.round(v * 10000) / 10000;
  return { x: r4(x0 / W), y: r4(y0 / H), w: r4((x1 - x0) / W), h: r4((y1 - y0) / H), r: r4(Math.min(5, Math.max(0.2, (x1 - x0) / (y1 - y0)))) };
}
async function omaUpload(file, pose, id) {
  if (!file) return;
  if (!/^image\/(gif|webp|png)$/.test(file.type)) return omaRender('รองรับเฉพาะ GIF / WebP / PNG', true);
  if (file.size > OMA.MAX_BYTES) return omaRender('ไฟล์ใหญ่เกิน 3 MB (ไฟล์นี้ ' + (file.size / 1048576).toFixed(1) + ' MB)', true);
  if (pose === 'idle' && OMA.draft.items.length >= OMA.MAX) return omaRender('ครบ ' + OMA.MAX + ' แบบแล้ว ลบแบบเดิมก่อน', true);
  const newId = id || ('m' + Date.now().toString(36) + Math.floor(Math.random() * 36).toString(36));
  OMA.up = newId; omaRender();
  try {
    const crop = await omaCrop(file);
    const data = await new Promise((ok, no) => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.onerror = () => no(new Error('อ่านไฟล์ไม่ได้')); fr.readAsDataURL(file); });
    const r = await omaFetch('POST', { action: 'upload', key: 'login_mascot', id: newId, pose, data });
    const p = { url: r.url, crop };
    if (pose === 'idle') {
      OMA.draft.items.push({ id: newId, name: (file.name.replace(/\.[^.]+$/, '').replace(/[<>]/g, '').trim() || 'Mascot ' + (OMA.draft.items.length + 1)).slice(0, 40), idle: p, cheer: null });
      if (OMA.draft.pool.length) OMA.draft.pool.push(newId);   // รายการสุ่มที่เลือกไว้ = เพิ่มแบบใหม่เข้าไปด้วย
      OMA.preview = newId;
    } else { const it = OMA.draft.items.find(i => i.id === id); if (it) it.cheer = p; }
    OMA.up = ''; omaRender('อัปโหลดแล้ว — กด "บันทึก" เพื่อใช้งานจริง');
  } catch (e) { OMA.up = ''; omaRender(e.message, true); }
}
document.addEventListener('change', e => {
  const t = e.target; if (!OMA.draft || !t.closest || !t.closest('.oma')) return;
  if (t.dataset.omaUp) return omaUpload(t.files && t.files[0], t.dataset.omaUp, t.dataset.id || '');
  if (t.dataset.omaPick) { OMA.draft.pick = t.dataset.omaPick; OMA.preview = t.dataset.omaPick; return omaRender(); }
  if (t.dataset.omaPool) {
    const all = omaItems().map(i => i.id);
    let pool = OMA.draft.pool.length ? OMA.draft.pool.slice() : all.slice();
    pool = t.checked ? [...new Set([...pool, t.dataset.omaPool])] : pool.filter(x => x !== t.dataset.omaPool);
    if (!pool.length) return omaRender('ต้องมีอย่างน้อย 1 แบบในรายการสุ่ม', true);
    OMA.draft.pool = pool.length === all.length ? [] : all.filter(x => pool.includes(x));   // ครบทุกแบบ = ว่าง (รวมแบบที่เพิ่มทีหลังอัตโนมัติ)
    return omaRender();
  }
  if (t.dataset.omaName) { const it = OMA.draft.items.find(i => i.id === t.dataset.omaName); if (it) it.name = t.value.replace(/[<>]/g, '').trim().slice(0, 40) || it.name; return omaRender(); }
  if (!t.dataset.oma) return;
  if (t.dataset.oma === 'size' || t.dataset.oma === 'mode') OMA.draft[t.dataset.oma] = t.value; else OMA.draft[t.dataset.oma] = t.checked;
  omaRender();
});
document.addEventListener('click', async e => {
  if (!OMA.draft || !e.target.closest || !e.target.closest('.oma')) return;
  const cheerOf = id => { OMA.cheer = id; omaRender(); setTimeout(() => { if (OMA.cheer === id) { OMA.cheer = ''; omaRender(); } }, 2000); };
  const tap = e.target.closest('[data-oma-tap]'); if (tap) return cheerOf(tap.dataset.omaTap);
  const show = e.target.closest('[data-oma-show]');
  if (show) { const id = show.dataset.omaShow; if (OMA.preview === id) return cheerOf(id); OMA.preview = id; return omaRender(); }
  const del = e.target.closest('[data-oma-del]');
  if (del) {
    const id = del.dataset.omaDel, it = OMA.draft.items.find(i => i.id === id);
    if (!it || !confirm('ลบ Mascot "' + it.name + '" ? (มีผลเมื่อกดบันทึก)')) return;
    OMA.draft.items = OMA.draft.items.filter(i => i.id !== id); OMA.draft.pool = OMA.draft.pool.filter(x => x !== id);
    if (OMA.draft.pick === id) OMA.draft.pick = 'builtin';
    if (OMA.draft.pool.length === 1 && OMA.draft.mode !== 'fixed') { OMA.draft.pick = OMA.draft.pool[0]; OMA.draft.mode = 'fixed'; OMA.draft.pool = []; }
    if (OMA.preview === id) OMA.preview = '';
    return omaRender();
  }
  const noc = e.target.closest('[data-oma-nocheer]');
  if (noc) { const it = OMA.draft.items.find(i => i.id === noc.dataset.omaNocheer); if (it) it.cheer = null; return omaRender(); }
  const b = e.target.closest('[data-oma-save],[data-oma-reset]'); if (!b) return;
  if (b.matches('[data-oma-reset]')) { OMA.draft = JSON.parse(JSON.stringify(OMA.data.config)); OMA.preview = ''; return omaRender(); }
  OMA.busy = true; omaRender();
  try {
    const r = await omaFetch('POST', { key: 'login_mascot', config: OMA.draft });
    OMA.data = { ...OMA.data, config: r.config, updated_by: r.updated_by, updated_at: r.updated_at, version: r.version };
    OMA.draft = JSON.parse(JSON.stringify(r.config)); OMA.busy = false;
    try { localStorage.setItem('amz.login.mascot.v1', JSON.stringify(r.config)); } catch (err) { /* เครื่องนี้เห็นทันที */ }
    omaRender(r.notice || 'บันทึกแล้ว');
  } catch (err) { OMA.busy = false; omaRender(err.message, true); }
});
