/* fin-travel.js — คำขออนุมัติการเดินทาง (15 ธ.ค. 2569 · เจ้าของร้าน)
 * ใช้ฟอร์มและขั้นตอนเดียวกับขอเบิก (ขอ → Owner อนุมัติ → จ่าย + เคลียร์ใบเสร็จ → ตรวจ → ปิดงาน)
 * เพิ่ม: จุดหมาย · วันไป–กลับ · วัตถุประสงค์ · ผู้เดินทาง → documents.expense_kind = 'travel' (รายงานค่าใช้จ่ายแยกได้ที่ "ค่าใช้จ่ายตามหมวด")
 * fin-pages-flow.js เรียก F.travel.mountForm() ในฟอร์มขอเบิก · F.travel.read() ตอนบันทึก · F.travel.card() ในหน้ารายละเอียด */
(function () {
  'use strict';
  const F = window.FIN; if (!F) return;
  const esc = F.esc;
  const days = (a, b) => Math.round((new Date(b) - new Date(a)) / 864e5) + 1;

  function mountForm(form, d, preset) {
    const t = (d && d.travel) || {}, travel = d ? d.expense_kind === 'travel' : !!preset;
    const html = `<div class="tv-box fm-field-full" id="tvBox">
      <div class="fa-radio"><div class="wt-chips"><label class="wt-chip"><input type="radio" name="expense_kind" value="general" ${travel ? '' : 'checked'}> ค่าใช้จ่ายทั่วไป</label>
        <label class="wt-chip"><input type="radio" name="expense_kind" value="travel" ${travel ? 'checked' : ''}> ✈ ขออนุมัติการเดินทาง</label></div></div>
      <div class="fm-form-grid tv-fields" ${travel ? '' : 'hidden'}>
        <label class="fm-field fm-field-full"><span>จุดหมาย / สถานที่ *</span><input name="tv_destination" maxlength="200" placeholder="เช่น เชียงใหม่ — ประชุมแฟรนไชส์" value="${esc(t.destination || '')}"></label>
        <label class="fm-field"><span>วันเดินทางไป *</span><input type="date" name="tv_start" value="${esc(t.start_date || '')}"></label>
        <label class="fm-field"><span>วันเดินทางกลับ *</span><input type="date" name="tv_end" value="${esc(t.end_date || '')}"></label>
        <label class="fm-field fm-field-full"><span>ผู้เดินทาง *</span><input name="tv_travelers" maxlength="300" placeholder="ชื่อ คั่นด้วย ," value="${esc(t.travelers || '')}"></label>
        <label class="fm-field fm-field-full"><span>วัตถุประสงค์ *</span><textarea name="tv_purpose" rows="2" maxlength="500">${esc(t.purpose || '')}</textarea></label>
        <p class="fm-muted fm-field-full tv-hint">ใส่ยอดประมาณการรวม (ค่าเดินทาง ที่พัก เบี้ยเลี้ยง) ในช่อง "จำนวนเงินที่ขอเบิก" · ตอนเคลียร์เพิ่มใบเสร็จแยกตามหมวดได้</p>
      </div></div>`;
    const grid = form.querySelector('.fm-form-grid');
    grid.insertAdjacentHTML('afterbegin', html);
    const box = F.$('#tvBox', form);
    const sync = () => {
      const on = form.querySelector('[name=expense_kind]:checked').value === 'travel';
      box.querySelector('.tv-fields').hidden = !on;
      const desc = form.querySelector('[name=description]');
      if (desc) desc.closest('label').querySelector('span').textContent = on ? 'หัวข้อการเดินทาง *' : 'ซื้อ / จ่ายค่าอะไร *';
    };
    box.addEventListener('change', sync); sync();
  }
  function read(form) {
    const box = F.$('#tvBox', form); if (!box) return {};
    const kind = form.querySelector('[name=expense_kind]:checked').value;
    if (kind !== 'travel') return { expense_kind: 'general' };
    const v = n => form.querySelector(`[name=${n}]`).value.trim();
    return { expense_kind: 'travel', travel: { destination: v('tv_destination'), start_date: v('tv_start'), end_date: v('tv_end'), travelers: v('tv_travelers'), purpose: v('tv_purpose') } };
  }
  function check(v) {
    if (v.expense_kind !== 'travel') return '';
    const t = v.travel;
    if (!t.destination) return 'กรอกจุดหมาย / สถานที่';
    if (!t.start_date || !t.end_date) return 'ระบุวันเดินทางไปและกลับ';
    if (t.end_date < t.start_date) return 'วันเดินทางกลับต้องไม่ก่อนวันเดินทางไป';
    if (!t.travelers) return 'กรอกชื่อผู้เดินทาง';
    if (!t.purpose) return 'กรอกวัตถุประสงค์';
    return '';
  }
  function card(d) {
    if (!d || d.expense_kind !== 'travel' || !d.travel) return '';
    const t = d.travel;
    return `<div class="tv-card"><b>✈ การเดินทาง · ${esc(t.destination)}</b>
      <dl><dt>วันที่</dt><dd>${esc(F.thDate(t.start_date))} – ${esc(F.thDate(t.end_date))} (${days(t.start_date, t.end_date)} วัน)</dd>
      <dt>ผู้เดินทาง</dt><dd>${esc(t.travelers)}</dd><dt>วัตถุประสงค์</dt><dd>${esc(t.purpose)}</dd></dl></div>`;
  }
  const tag = it => it && it.kind === 'travel' ? `<span class="fm-badge info tv-tag">✈ เดินทาง${it.travel_dest ? ' · ' + esc(it.travel_dest) : ''}</span>` : '';
  F.travel = { mountForm, read, check, card, tag };
})();
