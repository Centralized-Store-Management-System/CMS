/* ใบสมัครงานออนไลน์ (apply.html · 10 ธ.ค. 2569) — ผู้สมัครกรอกเอง → recruit-api → HR › Recruitment
 * เบา: ไม่ใช้ไลบรารี · รูปย่อเหลือ ≤ 900px ก่อนส่ง · ไม่เก็บข้อมูลค้างในเครื่องหลังส่งสำเร็จ */
(function () {
  const BASE = String(window.AMZ_API || '').replace(/\/[^/]+$/, '') + '/recruit-api';
  const $ = s => document.querySelector(s), app = $('#app'), started = Date.now();
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const opt = (arr, ph) => `<option value="">${ph}</option>` + arr.map(x => typeof x === 'string' ? `<option>${esc(x)}</option>` : `<option value="${esc(x.code)}">${esc(x.name)}</option>`).join('');
  const chips = (name, arr, type = 'checkbox') => `<div class="chips">${arr.map(x => `<label><input type="${type}" name="${name}" value="${esc(x)}"> ${esc(x)}</label>`).join('')}</div>`;
  const field = (k, label, req, html) => `<div${/full/.test(k) ? ' class="full"' : ''}><label for="${k.split(' ')[0]}">${label}${req ? ' <b>*</b>' : ''}</label>${html}</div>`;
  const inp = (k, type = 'text', extra = '') => `<input id="${k}" name="${k}" type="${type}" ${extra}>`;
  let photo = '', resume = '';

  async function load() {
    try {
      const r = await fetch(BASE + '?action=form'); const j = await r.json();
      if (!j.ok) throw new Error(j.error || 'โหลดไม่สำเร็จ');
      render(j);
    } catch (e) { app.innerHTML = `<section><h2>เปิดใบสมัครไม่ได้</h2><p class="muted">${esc(e.message)} — ลองใหม่อีกครั้ง หรือติดต่อร้านโดยตรง</p></section>`; }
  }
  function expBlock(i) {
    return `<div class="exp" data-exp="${i}"><div class="grid">
      ${field('company' + i, 'ที่ทำงาน / ร้าน', 0, inp('company' + i))}${field('role' + i, 'ตำแหน่ง', 0, inp('role' + i))}
      ${field('period' + i, 'ระยะเวลา', 0, inp('period' + i, 'text', 'placeholder="เช่น 2565–2567 หรือ 8 เดือน"'))}${field('reason' + i, 'เหตุที่ออก', 0, inp('reason' + i))}</div></div>`;
  }
  function render(d) {
    const today = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
    app.innerHTML = `<form id="f" novalidate>
      <section><h2>1. งานที่สมัคร</h2><div class="grid">
        ${field('position', 'ตำแหน่ง', 1, `<select id="position" name="position">${opt(d.positions, 'เลือกตำแหน่ง')}</select>`)}
        ${field('branch', 'สาขาที่สมัคร', 1, `<select id="branch" name="branch">${opt(d.branches, 'เลือกสาขา')}</select>`)}
        ${field('type full', 'ประเภทงาน', 1, chips('type', d.types, 'radio'))}
        ${field('days full', 'วันที่ทำงานได้', 1, chips('days', d.days))}
        ${field('shifts full', 'ช่วงเวลาที่สะดวก', 0, chips('shifts', d.shifts))}
        ${field('startDate', 'เริ่มงานได้ตั้งแต่', 0, inp('startDate', 'date', `min="${today}"`))}
        ${field('expectedPay', 'ค่าจ้างที่คาดหวัง', 0, inp('expectedPay', 'text', 'placeholder="เช่น 12,000 / เดือน หรือ 50 / ชม."'))}
      </div></section>
      <section><h2>2. ข้อมูลส่วนตัว</h2><div class="grid">
        ${field('firstName', 'ชื่อ', 1, inp('firstName', 'text', 'autocomplete="given-name"'))}${field('lastName', 'นามสกุล', 1, inp('lastName', 'text', 'autocomplete="family-name"'))}
        ${field('nickname', 'ชื่อเล่น', 0, inp('nickname'))}${field('birthDate', 'วันเกิด', 1, inp('birthDate', 'date', `max="${today}"`))}
        ${field('phone', 'เบอร์โทร', 1, inp('phone', 'tel', 'inputmode="tel" autocomplete="tel" placeholder="0812345678"'))}${field('lineId', 'LINE ID', 0, inp('lineId'))}
        ${field('email full', 'อีเมล', 0, inp('email', 'email', 'autocomplete="email"'))}
        ${field('address full', 'ที่อยู่ปัจจุบัน', 1, `<textarea id="address" name="address" autocomplete="street-address"></textarea>`)}
        <div class="full"><label>รูปถ่าย (ไม่บังคับ)</label><div class="photo"><img id="pv" alt=""><input id="photo" type="file" accept="image/*"></div></div>
      </div></section>
      <section><h2>3. การศึกษา</h2><div class="grid">
        ${field('eduLevel', 'วุฒิสูงสุด', 0, `<select id="eduLevel" name="eduLevel">${opt(d.edu, 'เลือกวุฒิ')}</select>`)}
        ${field('eduStatus', 'สถานะ', 0, `<select id="eduStatus" name="eduStatus">${opt(['จบแล้ว', 'กำลังเรียน'], 'เลือก')}</select>`)}
        ${field('eduSchool full', 'สถาบัน', 0, inp('eduSchool'))}
      </div></section>
      <section><h2>4. ประสบการณ์ทำงาน</h2><div id="exps">${expBlock(0)}</div>
        <button type="button" class="ghost" id="addExp">+ เพิ่มที่ทำงาน</button>
        <div class="grid" style="margin-top:8px">
          ${field('barista full', 'เคยชงกาแฟ / ใช้เครื่องเอสเพรสโซไหม', 0, chips('barista', ['ไม่เคย', 'เคยบ้าง', 'ชำนาญ'], 'radio'))}
          ${field('skills full', 'ทักษะอื่น / ภาษา', 0, `<textarea id="skills" name="skills" placeholder="เช่น ภาษาอังกฤษพอสื่อสารได้ · ทำเบเกอรี่ได้"></textarea>`)}
          <div class="full"><label>แนบเรซูเม่ (ไม่บังคับ · รูปหรือ PDF ไม่เกิน 5 MB)</label><input id="resume" type="file" accept="image/*,application/pdf"></div>
        </div></section>
      <section><h2>5. อื่นๆ</h2><div class="grid">
        ${field('emergencyName', 'ผู้ติดต่อฉุกเฉิน', 1, inp('emergencyName'))}${field('emergencyRelation', 'ความสัมพันธ์', 0, inp('emergencyRelation', 'text', 'placeholder="เช่น แม่ พี่"'))}
        ${field('emergencyPhone', 'เบอร์ผู้ติดต่อฉุกเฉิน', 1, inp('emergencyPhone', 'tel', 'inputmode="tel"'))}
        ${field('source', 'รู้จักร้านจาก', 0, `<select id="source" name="source">${opt(d.sources, 'เลือก')}</select>`)}
        ${field('note full', 'อยากบอกอะไรเพิ่มเติม', 0, `<textarea id="note" name="note"></textarea>`)}
      </div>
      <div class="hp" aria-hidden="true"><label>เว็บไซต์<input name="website" tabindex="-1" autocomplete="off"></label></div></section>
      <section><h2>6. ยืนยัน</h2>
        <p class="consent">${esc(d.consent.text)}</p>
        <label class="check"><input type="checkbox" id="consent"> ยินยอมให้เก็บและใช้ข้อมูลตามข้างบน</label>
        <label class="check"><input type="checkbox" id="truth"> ข้าพเจ้ายืนยันว่าข้อมูลในใบสมัครเป็นความจริง</label>
        <button class="primary" id="send" type="submit">ส่งใบสมัคร</button><p class="err" id="err" role="alert"></p></section>
    </form>`;
    let n = 1;
    $('#addExp').onclick = () => { if (n < 3) $('#exps').insertAdjacentHTML('beforeend', expBlock(n++)); if (n >= 3) $('#addExp').hidden = true; };
    $('#photo').onchange = async e => { photo = ''; const f = e.target.files[0]; if (f) { photo = await shrink(f); $('#pv').src = photo; } };
    $('#resume').onchange = async e => {
      resume = ''; const f = e.target.files[0]; if (!f) return;
      if (f.type.startsWith('image/')) resume = await shrink(f, 1600);
      else if (f.type === 'application/pdf' && f.size <= 5e6) resume = await asData(f);
      else { e.target.value = ''; alert('ไฟล์ต้องเป็นรูป หรือ PDF ไม่เกิน 5 MB'); }
    };
    $('#f').onsubmit = send;
  }
  const asData = f => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(f); });
  async function shrink(f, max = 900) {
    const url = await asData(f), img = new Image(); img.src = url; await img.decode().catch(() => {});
    const k = Math.min(1, max / Math.max(img.width || max, img.height || max)), c = document.createElement('canvas');
    c.width = Math.round((img.width || max) * k); c.height = Math.round((img.height || max) * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.82);
  }
  async function send(e) {
    e.preventDefault();
    const f = e.target, v = k => (f.elements[k] ? f.elements[k].value : '').trim(), all = k => [...f.querySelectorAll(`[name="${k}"]:checked`)].map(x => x.value);
    const body = {
      position: v('position'), branch: v('branch'), type: all('type')[0] || '', days: all('days'), shifts: all('shifts'), startDate: v('startDate'), expectedPay: v('expectedPay'),
      firstName: v('firstName'), lastName: v('lastName'), nickname: v('nickname'), birthDate: v('birthDate'), phone: v('phone'), lineId: v('lineId'), email: v('email'), address: v('address'),
      eduLevel: v('eduLevel'), eduStatus: v('eduStatus'), eduSchool: v('eduSchool'),
      experience: [...f.querySelectorAll('[data-exp]')].map(x => { const i = x.dataset.exp; return { company: v('company' + i), role: v('role' + i), period: v('period' + i), reason: v('reason' + i) }; }),
      barista: all('barista')[0] || '', skills: v('skills'), emergencyName: v('emergencyName'), emergencyRelation: v('emergencyRelation'), emergencyPhone: v('emergencyPhone'),
      source: v('source'), note: v('note'), website: v('website'), consent: $('#consent').checked, truth: $('#truth').checked,
      photo, resume, elapsed: Date.now() - started,
    };
    const btn = $('#send'), err = $('#err'); err.textContent = ''; btn.disabled = true; btn.textContent = 'กำลังส่ง…';
    try {
      const r = await fetch(BASE + '?action=apply', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      const j = await r.json().catch(() => ({ ok: false, error: 'ส่งไม่สำเร็จ' }));
      if (!j.ok) throw new Error(j.error || 'ส่งไม่สำเร็จ');
      app.innerHTML = `<section class="done"><h2>ส่งใบสมัครแล้ว ขอบคุณครับ/ค่ะ</h2><p>เลขอ้างอิง <b>${esc(j.no)}</b></p><p class="muted">ร้านจะติดต่อกลับทางเบอร์โทรที่ให้ไว้ เพื่อนัดสัมภาษณ์</p></section>`;
      window.scrollTo(0, 0);
    } catch (x) { err.textContent = x.message; btn.disabled = false; btn.textContent = 'ส่งใบสมัคร'; }
  }
  load();
})();
