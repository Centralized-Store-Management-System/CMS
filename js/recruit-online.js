/* ใบสมัครงานออนไลน์ — ฝั่ง HR (HR › Recruitment · 10 ธ.ค. 2569)
 * · ปุ่ม "ลิงก์สมัครงาน": คัดลอกลิงก์ / QR ไปติดหน้าร้าน · LINE OA · Facebook (หน้า apply.html)
 * · ผู้สมัครออนไลน์ (ช่องทาง "สมัครออนไลน์"): ปุ่ม "ดูใบสมัครเต็ม" → การศึกษา ประสบการณ์ ฯลฯ + พิมพ์ / บันทึก PDF
 * · "รับเข้าทำงาน": เติมชื่อเล่น วันเกิด ที่อยู่ ผู้ติดต่อฉุกเฉิน จากใบสมัครลงโปรไฟล์พนักงานให้
 * ข้อมูลเต็มอยู่ที่ public.job_applications ผ่าน Edge Function recruit-api (HR / Owner เท่านั้น) · ไม่แก้ mod-hr.js (wrap) */
(function () {
  const API = String(window.AMZ_API || '').replace(/\/[^/]+$/, '') + '/recruit-api';
  const APPLY_URL = new URL('apply.html', location.href.split('#')[0]).href;
  const ONLINE = 'สมัครออนไลน์';
  const cache = {};
  async function detail(id) {
    if (cache[id]) return cache[id];
    const r = await fetch(API + '?action=detail', { method: 'POST', headers: { 'content-type': 'application/json', 'x-cms-session': S.token || '' }, body: JSON.stringify({ id }) });
    const j = await r.json().catch(() => ({ ok: false, error: 'โหลดใบสมัครไม่สำเร็จ' }));
    if (!j.ok) throw new Error(j.error || 'โหลดใบสมัครไม่สำเร็จ');
    return (cache[id] = j.app);
  }
  const row = (k, v) => v ? `<div class="row"><span class="main"><span class="s">${esc(k)}</span><span class="t">${esc(v)}</span></span></div>` : '';
  const brName = c => { const b = (S.t.branches || []).find(x => x.code === c); return b ? b.name : c; };
  function html(a) {
    const d = a.data || {};
    const exp = (d.experience || []).map(x => `${x.company || '-'} · ${x.role || '-'}${x.period ? ' · ' + x.period : ''}${x.reason ? ' (ออกเพราะ ' + x.reason + ')' : ''}`).join('\n');
    return `<div class="ra-print">
      <div class="ra-head">${a.photo ? `<img src="${esc(a.photo)}" alt="">` : ''}<div><h3>ใบสมัครงาน · ${esc(d.firstName)} ${esc(d.lastName)}${d.nickname ? ' (' + esc(d.nickname) + ')' : ''}</h3>
        <p class="muted">สมัคร ${esc(new Date(a.created_at).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' }))} · เลขอ้างอิง ${esc(String(a.id).slice(-6).toUpperCase())}${d.under18 ? ' · <b>อายุต่ำกว่า 18 ปี</b>' : ''}</p></div></div>
      <div class="h2">งานที่สมัคร</div><div class="group">${row('ตำแหน่ง · สาขา', `${d.position} · ${brName(d.branch)}`)}${row('ประเภท · วัน · ช่วงเวลา', `${d.type} · ${(d.days || []).join(' ')}${(d.shifts || []).length ? ' · ' + d.shifts.join('/') : ''}`)}${row('เริ่มงานได้', d.startDate)}${row('ค่าจ้างที่คาดหวัง', d.expectedPay)}</div>
      <div class="h2">ข้อมูลส่วนตัว</div><div class="group">${row('วันเกิด', d.birthDate)}${row('เบอร์โทร', d.phone)}${row('LINE ID', d.lineId)}${row('อีเมล', d.email)}${row('ที่อยู่', d.address)}</div>
      <div class="h2">การศึกษา · ประสบการณ์</div><div class="group">${row('วุฒิ', [d.eduLevel, d.eduStatus, d.eduSchool].filter(Boolean).join(' · '))}${row('ที่ทำงานเดิม', exp)}${row('ชงกาแฟ', d.barista)}${row('ทักษะ', d.skills)}${a.resume ? `<div class="row"><span class="main"><span class="s">เรซูเม่</span><a class="t" href="${esc(a.resume)}" target="_blank" rel="noopener">เปิดไฟล์แนบ</a></span></div>` : ''}</div>
      <div class="h2">อื่นๆ</div><div class="group">${row('ผู้ติดต่อฉุกเฉิน', [d.emergencyName, d.emergencyRelation, d.emergencyPhone].filter(Boolean).join(' · '))}${row('รู้จักร้านจาก', d.source)}${row('เพิ่มเติม', d.note)}${row('ความยินยอม (PDPA)', `ยินยอมแล้ว · ${a.consent_version} · ${new Date(a.consent_at).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' })}`)}</div>
    </div>`;
  }
  async function showFull(id) {
    let a; try { a = await detail(id); } catch (e) { toast(e.message); return; }
    openSheet(`${html(a)}<div class="actions"><button class="btn" data-ra="print">พิมพ์ / บันทึก PDF</button><span class="grow"></span><button class="btn primary" data-ra="close">ปิด</button></div>`);
    const sh = document.querySelector('.sheet');
    sh.querySelector('[data-ra="close"]').onclick = () => closeSheet();
    sh.querySelector('[data-ra="print"]').onclick = () => { document.body.classList.add('ra-printing'); window.print(); setTimeout(() => document.body.classList.remove('ra-printing'), 500); };
  }
  async function showLink() {
    openSheet(`<h3>ลิงก์สมัครงาน</h3><p class="muted">ติด QR ที่หน้าร้าน หรือส่งลิงก์ใน LINE OA / Facebook · ใบสมัครเข้ามาที่หน้านี้เป็น "ใหม่"</p>
      <div class="group pad"><input class="ra-url" readonly value="${esc(APPLY_URL)}"><div class="ra-qr" id="raQr"><span class="muted">กำลังสร้าง QR…</span></div></div>
      <div class="actions"><button class="btn" data-ra="copy">คัดลอกลิงก์</button><a class="btn" href="${esc(APPLY_URL)}" target="_blank" rel="noopener">เปิดหน้าสมัคร</a><span class="grow"></span><button class="btn primary" data-ra="close">ปิด</button></div>`);
    const sh = document.querySelector('.sheet');
    sh.querySelector('[data-ra="close"]').onclick = () => closeSheet();
    sh.querySelector('[data-ra="copy"]').onclick = async () => { try { await navigator.clipboard.writeText(APPLY_URL); toast('คัดลอกลิงก์แล้ว'); } catch (e) { sh.querySelector('.ra-url').select(); } };
    try {   // โหลดตัวสร้าง QR เฉพาะตอนกด (ไม่ถ่วงหน้าเว็บ)
      if (!window.qrcode) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js'; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
      const q = window.qrcode(0, 'M'); q.addData(APPLY_URL); q.make();
      sh.querySelector('#raQr').innerHTML = q.createSvgTag({ cellSize: 6, margin: 2, scalable: true });
    } catch (e) { sh.querySelector('#raQr').innerHTML = '<span class="muted">สร้าง QR ไม่ได้ (ออฟไลน์) — ใช้ลิงก์แทน</span>'; }
  }

  // หน้า Recruitment: ปุ่มลิงก์สมัครงาน
  if (typeof pApp === 'function') {
    const basePApp = pApp;
    pApp = function () { return String(basePApp.apply(this, arguments)).replace('<button class="btn primary" data-a="newApp">', '<button class="btn" data-a="recruitLink">ลิงก์สมัครงาน</button> <button class="btn primary" data-a="newApp">'); };
  }
  const mod = typeof modBy === 'function' && modBy('hr');
  if (mod) mod.acts = { ...(mod.acts || {}), recruitLink: () => showLink() };

  // ผู้สมัครออนไลน์: ปุ่มดูใบสมัครเต็ม (ในฟอร์มผู้สมัครเดิม)
  if (typeof openForm === 'function') {
    const baseForm = openForm;
    openForm = function (o) {
      if (o && o.data && o.data.source === ONLINE && o.data.id && Array.isArray(o.fields) && o.fields.some(f => f.k === 'interviewDate'))
        o = { ...o, extra: [{ label: 'ดูใบสมัครเต็ม', fn: () => showFull(o.data.id) }, ...(o.extra || [])] };
      return baseForm.apply(this, [o].concat([].slice.call(arguments, 1)));
    };
  }
  // รับเข้าทำงาน: เติมข้อมูลจากใบสมัครลงโปรไฟล์พนักงาน
  let prefill = null;
  if (typeof hire === 'function') {
    const baseHire = hire;
    hire = async function (v) {
      prefill = null;
      if (v && v.source === ONLINE && v.id) {
        try {
          const d = (await detail(v.id)).data || {};
          prefill = { nickname: d.nickname, birthDate: d.birthDate, address: d.address, emergency: [d.emergencyName, d.emergencyRelation, d.emergencyPhone].filter(Boolean).join(' · '), firstName: d.firstName, lastName: d.lastName };
        } catch (e) { /* เปิดฟอร์มพนักงานตามเดิม */ }
      }
      return baseHire.apply(this, arguments);
    };
  }
  if (typeof openEmp === 'function') {
    const baseEmp = openEmp;
    openEmp = function (id, init) {
      if (!id && init && prefill) { const p = prefill; prefill = null; init = { ...init, ...Object.fromEntries(Object.entries(p).filter(([, x]) => x)) }; }
      return baseEmp.call(this, id, init, ...[].slice.call(arguments, 2));
    };
  }

  const st = document.createElement('style');
  st.textContent = `.ra-head{display:flex;gap:14px;align-items:center;margin-bottom:6px}.ra-head img{width:76px;height:76px;border-radius:50%;object-fit:cover}.ra-head h3{margin:0}
    .ra-url{width:100%;margin-bottom:12px}.ra-qr svg{width:220px;height:220px;display:block;margin:0 auto;background:#fff}.ra-print .row .t{white-space:pre-line}
    @media print{body.ra-printing>*:not(.scrim){display:none!important}body.ra-printing .scrim{position:static!important;background:none!important;display:block!important}body.ra-printing .sheet .actions{display:none!important}body.ra-printing .sheet{position:static!important;max-height:none!important;overflow:visible!important;box-shadow:none!important;transform:none!important;width:auto!important}}`;
  document.head.appendChild(st);
})();
