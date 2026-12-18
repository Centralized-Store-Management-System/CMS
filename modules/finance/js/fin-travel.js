/* fin-travel.js — คำขออนุมัติการเดินทาง (15 ธ.ค. 2569 · เจ้าของร้าน)
 * ใช้ฟอร์มและขั้นตอนเดียวกับขอเบิก (ขอ → Owner อนุมัติ → จ่าย + เคลียร์ใบเสร็จ → ตรวจ → ปิดงาน)
 * → documents.expense_kind = 'travel' (รายงานค่าใช้จ่ายแยกได้ที่ "ค่าใช้จ่ายตามหมวด")
 * fin-pages-flow.js เรียก F.travel.mountForm() ในฟอร์มขอเบิก · F.travel.read() ตอนบันทึก · F.travel.card() ในหน้ารายละเอียด
 * 17 ธ.ค. 2569 (เจ้าของร้าน) ออกแบบใหม่:
 *  - ต้นทาง → ปลายทาง ค้นหาอำเภอ/จังหวัดทั้งประเทศ (data/th-districts.json · พิมพ์เองได้) + สถานที่ (ไม่บังคับ)
 *  - "เดินทางโดย" แทนหัวข้อ (เครื่องบิน · รถยนต์ น้ำมัน/ไฟฟ้า/แก๊ส · รถบัส · เรือ) → รายการในเอกสารตั้งชื่อให้เอง
 *  - ผู้เดินทาง ค่าเริ่มต้น = ผู้เบิก · Owner / Controller เลือกพนักงานคนอื่นเพิ่มได้ (travel.people · เซิร์ฟเวอร์ตรวจซ้ำ)
 *  - ประมาณการแยกตามหมวด (แถว + ＋ เพิ่มรายการ · 18 ธ.ค. 2569) → รวมเป็นยอดขอเบิก · นับวัน/คืนให้
 *  - ซ่อนช่องที่ไม่ใช้กับการเดินทาง: จ่ายให้ · ใบกำกับเต็มรูป · หัก ณ ที่จ่าย (ใบเสร็จแยกใส่ตอนเคลียร์) */
(function () {
  'use strict';
  const F = window.FIN; if (!F) return;
  const esc = F.esc;
  const SRC = (document.currentScript && document.currentScript.src) || '';
  const DATA_URL = SRC ? new URL('../data/th-districts.json?v=1', SRC).href : 'data/th-districts.json?v=1';
  const MODES = [['plane', 'เครื่องบิน'], ['car_fuel', 'รถยนต์ - น้ำมัน'], ['car_ev', 'รถยนต์ - ไฟฟ้า'], ['car_gas', 'รถยนต์ - แก๊ส'], ['bus', 'รถบัส'], ['boat', 'เรือ']];
  const modeLabel = k => (MODES.find(m => m[0] === k) || [])[1] || '';
  const days = (a, b) => Math.round((new Date(b) - new Date(a)) / 864e5) + 1;
  const span = (a, b) => { if (!a || !b || b < a) return ''; const n = days(a, b); return n + ' วัน' + (n > 1 ? ' ' + (n - 1) + ' คืน' : ''); };
  const num = v => Math.round(Number(v || 0) * 100) / 100;

  // ---------- อำเภอ / จังหวัด (โหลดครั้งเดียวเมื่อเริ่มพิมพ์) ----------
  let geo = null;
  const loadGeo = () => geo || (geo = fetch(DATA_URL).then(r => r.json()).then(j => {
    const pv = {}; j.p.forEach(p => { pv[p[0]] = p[1]; });
    const list = j.p.map(p => ({ t: 'p', name: p[1], en: p[2], prov: p[1], label: 'จ.' + p[1] }));
    j.d.forEach(d => {
      const prov = pv[d[0].slice(0, 2)] || '', bkk = d[1].startsWith('เขต');
      const short = d[1].replace(/^อำเภอ|^เขต/, '');
      list.push({ t: 'd', name: short, en: d[2], prov, district: bkk ? d[1] : 'อำเภอ' + short, label: (bkk ? d[1] : 'อ.' + short) + ' ' + (prov === 'กรุงเทพมหานคร' ? 'กรุงเทพฯ' : 'จ.' + prov) });
    });
    return list;
  }).catch(() => { geo = null; return []; }));
  const norm = s => String(s || '').toLowerCase().replace(/^(อำเภอ|อ\.|เขต|จังหวัด|จ\.)\s*/, '').replace(/\s+/g, '');
  function searchGeo(list, q) {
    const n = norm(q); if (!n) return [];
    const hit = [];
    for (const x of list) {
      const a = norm(x.name), p = norm(x.prov), e = x.en.toLowerCase().replace(/\s+/g, '');
      const s = a.startsWith(n) ? 0 : e.startsWith(n) ? 1 : (x.t === 'd' && p.startsWith(n)) ? 3 : a.includes(n) ? 2 : -1;
      if (s >= 0) hit.push([s + (x.t === 'p' ? -0.5 : 0), x]);
    }
    return hit.sort((a, b) => a[0] - b[0]).slice(0, 10).map(h => h[1]);
  }

  // ---------- ผู้เดินทาง ----------
  let peopleP = null;
  const loadPeople = () => peopleP || (peopleP = F.api.get('travel.people').catch(() => ({ me: null, self_name: (F.session && F.session.actor && F.session.actor.displayName) || '', can_pick: false, people: [] })));

  function mountForm(form, d, preset) {
    const t = (d && d.travel) || {}, travel = d ? d.expense_kind === 'travel' : !!preset;
    const html = `<div class="tv-box fm-field-full" id="tvBox">
      <div class="fa-radio"><div class="wt-chips"><label class="wt-chip"><input type="radio" name="expense_kind" value="general" ${travel ? '' : 'checked'}> ค่าใช้จ่ายทั่วไป</label>
        <label class="wt-chip"><input type="radio" name="expense_kind" value="travel" ${travel ? 'checked' : ''}> ✈ ขออนุมัติการเดินทาง</label></div></div>
      <div class="fm-form-grid tv-fields" ${travel ? '' : 'hidden'}>
        <label class="fm-field tv-dest tv-from"><span>ต้นทาง (จาก) *</span><input name="tv_origin" maxlength="200" autocomplete="off" placeholder="อำเภอ / จังหวัดที่ออกเดินทาง" value="${esc(t.origin || '')}">
          <input type="hidden" name="tv_o_province" value="${esc(t.origin_province || '')}"><input type="hidden" name="tv_o_district" value="${esc(t.origin_district || '')}">
          <div class="tv-sug" hidden></div></label>
        <label class="fm-field tv-dest"><span>ปลายทาง (อำเภอ / จังหวัด) *</span><input name="tv_destination" maxlength="200" autocomplete="off" placeholder="พิมพ์ชื่ออำเภอหรือจังหวัด เช่น กะทู้ / ภูเก็ต" value="${esc(t.province || t.district ? [t.district, t.province].filter(Boolean).join(' ') : (t.destination || ''))}">
          <input type="hidden" name="tv_province" value="${esc(t.province || '')}"><input type="hidden" name="tv_district" value="${esc(t.district || '')}">
          <div class="tv-sug" hidden></div></label>
        <label class="fm-field"><span>สถานที่ปลายทาง (ไม่บังคับ)</span><input name="tv_place" maxlength="150" placeholder="เช่น สำนักงานใหญ่ / โรงแรม / ศูนย์ประชุม" value="${esc(t.place || '')}"></label>
        <label class="fm-field"><span>เดินทางโดย *</span><select name="tv_mode"><option value="">— เลือก —</option>${MODES.map(m => `<option value="${m[0]}" ${t.mode === m[0] ? 'selected' : ''}>${m[1]}</option>`).join('')}</select></label>
                <label class="fm-field"><span>วันเดินทางไป *</span><input type="date" name="tv_start" value="${esc(t.start_date || '')}"></label>
        <label class="fm-field"><span>วันเดินทางกลับ *</span><input type="date" name="tv_end" value="${esc(t.end_date || '')}"></label>
        <div class="fm-field fm-field-full tv-span-box"><span>ระยะเวลา</span><b class="tv-span">—</b></div>
        <div class="fm-field fm-field-full"><span>ผู้เดินทาง *</span><div class="tv-people"><div class="tv-chips"></div><select class="tv-add" hidden><option value="">＋ เพิ่มพนักงาน…</option></select></div><small class="fm-muted tv-pnote"></small></div>
        <label class="fm-field fm-field-full"><span>วัตถุประสงค์ *</span><textarea name="tv_purpose" rows="2" maxlength="500" placeholder="เช่น ประชุมแฟรนไชส์ประจำไตรมาส / อบรมพนักงานสาขาใหม่">${esc(t.purpose || '')}</textarea></label>
        <div class="fm-field fm-field-full tv-est-box"><span>ประมาณการค่าใช้จ่าย (ไม่บังคับ · แยกตามหมวด · รวมเป็นยอดขอเบิกให้)</span>
          <div class="tv-est-list"></div>
          <div class="tv-est-foot"><button type="button" class="fm-btn fm-btn-light tv-est-add">＋ เพิ่มรายการ</button><b class="tv-est-sum"></b></div></div>
        <p class="fm-muted fm-field-full tv-hint">ประมาณการเป็นยอดขออนุมัติ · ตอนเคลียร์แนบใบเสร็จตามจริง แยกหมวดได้เหมือนกัน · ใบกำกับภาษี / หัก ณ ที่จ่าย ใส่ตอนเคลียร์</p>
      </div></div>`;
    const grid = form.querySelector('.fm-form-grid');
    grid.insertAdjacentHTML('afterbegin', html);
    const box = F.$('#tvBox', form), q = n => form.querySelector(`[name=${n}]`);
    const fieldOf = n => { const el = q(n); return el ? el.closest('label, .fm-field, .fm-check') : null; };
    const descLbl = fieldOf('description'), descSpan = descLbl && descLbl.querySelector('span');
    const dateSpan = fieldOf('document_date') && fieldOf('document_date').querySelector('span');
    const hideWhenTravel = [fieldOf('reference'), fieldOf('vat'), fieldOf('wht_rate'), descLbl, form.querySelector('[data-save=wht]')].filter(Boolean);
    const ageNote = form.querySelector('.ff-age-note');

    // ผู้เดินทาง: [{ id, name }]
    let people = [];
    if (Array.isArray(t.traveler_ids) && t.traveler_ids.length) {
      const names = String(t.travelers || '').split(/\s*,\s*/);
      people = t.traveler_ids.map((id, i) => ({ id, name: names.length === t.traveler_ids.length ? names[i] : id }));
      if (names.length !== t.traveler_ids.length) people = [{ id: '', name: t.travelers }];
    } else if (t.travelers) people = [{ id: '', name: t.travelers }];
    let canPick = false;
    const chips = box.querySelector('.tv-chips'), add = box.querySelector('.tv-add');
    const drawChips = () => {
      chips.innerHTML = people.length ? people.map((p, i) => `<span class="tv-chip">${esc(p.name)}${canPick && people.length > 1 ? `<button type="button" data-tv-rm="${i}" aria-label="เอาออก">×</button>` : ''}</span>`).join('') : '<span class="fm-muted">กำลังโหลด…</span>';
      if (canPick) [...add.options].forEach(o => { if (o.value) o.disabled = people.some(p => p.id === o.value); });
    };
    loadPeople().then(r => {
      canPick = !!r.can_pick;
      if (!people.length) people = [{ id: (r.me && r.me.id) || '', name: r.self_name || '' }];
      if (canPick && r.people && r.people.length) {
        const byBr = {}; r.people.forEach(p => { (byBr[p.branch || 'Back Office'] = byBr[p.branch || 'Back Office'] || []).push(p); });
        add.insertAdjacentHTML('beforeend', Object.keys(byBr).map(b => `<optgroup label="${esc(F.branch ? F.branch(b === 'Back Office' ? '' : b) : b)}">${byBr[b].map(p => `<option value="${esc(p.id)}" data-name="${esc(p.name)}">${esc(p.name)}${p.nickname ? ' (' + esc(p.nickname) + ')' : ''}${p.position ? ' · ' + esc(p.position) : ''}</option>`).join('')}</optgroup>`).join(''));
        add.hidden = false;
      }
      box.querySelector('.tv-pnote').textContent = canPick ? 'ค่าเริ่มต้นคือผู้เบิก · เลือกพนักงานเพิ่มได้ (Owner / Controller)' : 'ผู้เดินทาง = ผู้เบิก · ถ้าเดินทางหลายคน ให้ Owner / Controller เป็นผู้ยื่นแทน';
      drawChips();
    });
    add.addEventListener('change', () => {
      const o = add.selectedOptions[0]; if (!o || !o.value) return;
      // ค่าเริ่มต้นที่ไม่มีรหัสพนักงาน (เช่น Owner) แทนที่ด้วยคนที่เลือก
      if (people.length === 1 && !people[0].id) people = [];
      if (!people.some(p => p.id === o.value)) people.push({ id: o.value, name: o.dataset.name });
      add.value = ''; drawChips();
    });
    chips.addEventListener('click', e => { const b = e.target.closest('[data-tv-rm]'); if (!b) return; people.splice(Number(b.dataset.tvRm), 1); drawChips(); });
    box._people = () => people;

    // ต้นทาง / ปลายทาง: แนะนำอำเภอ/จังหวัด (พิมพ์เองได้)
    function geoBox(inp, pv, dt) {
      const sug = inp.closest('.tv-dest').querySelector('.tv-sug');
      let sel = -1, items = [];
      const pick = x => { inp.value = x.label; pv.value = x.prov; dt.value = x.t === 'd' ? x.district : ''; sug.hidden = true; sync(); };
      const showSug = async () => {
        const list = await loadGeo(); items = searchGeo(list, inp.value); sel = -1;
        sug.innerHTML = items.map((x, i) => `<button type="button" data-i="${i}">${esc(x.label)}<small>${esc(x.en)}</small></button>`).join('');
        sug.hidden = !items.length;
      };
      inp.addEventListener('input', () => { pv.value = ''; dt.value = ''; showSug(); });
      inp.addEventListener('focus', () => { loadGeo(); if (inp.value && !pv.value) showSug(); });
      inp.addEventListener('keydown', e => {
        if (sug.hidden) return;
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length; [...sug.children].forEach((b, i) => b.classList.toggle('on', i === sel)); }
        else if (e.key === 'Enter' && sel >= 0) { e.preventDefault(); pick(items[sel]); }
        else if (e.key === 'Escape') sug.hidden = true;
      });
      sug.addEventListener('mousedown', e => { const b = e.target.closest('[data-i]'); if (b) { e.preventDefault(); pick(items[Number(b.dataset.i)]); } });
      inp.addEventListener('blur', () => setTimeout(() => { sug.hidden = true; }, 150));
    }
    const dest = q('tv_destination'), orig = q('tv_origin');
    geoBox(orig, q('tv_o_province'), q('tv_o_district'));
    geoBox(dest, q('tv_province'), q('tv_district'));
    // คำขอใหม่: ต้นทางค่าเริ่มต้น = ต้นทางครั้งก่อนของเครื่องนี้ (แก้ได้)
    if (!d && !orig.value) { try { const o = JSON.parse(localStorage.getItem('amz.fin.tvOrigin') || 'null'); if (o && o.label) { orig.value = o.label; q('tv_o_province').value = o.prov || ''; q('tv_o_district').value = o.district || ''; } } catch (e) { /* ไม่มี storage */ } }

    // ประมาณการแยกตามหมวด (18 ธ.ค. 2569 · เจ้าของร้าน): แถวละ 1 หมวด แบบตารางใบเสร็จตอนเคลียร์ · ＋ เพิ่มรายการ
    //   ตัวเลือกหมวด = ชุดเดียวกับช่อง "หมวดค่าใช้จ่าย" ของฟอร์ม · เอกสารเดิม (estimate 3 ช่อง) แปลงเป็นแถว 5901 / 5906 / 5907
    const acSel = q('account_code');
    const codeOpts = acSel ? [...acSel.options].filter(o => o.value).map(o => [o.value, o.textContent.trim()]) : [];
    const hasCode = c => codeOpts.some(o => o[0] === c);
    const SUGGEST = ['5901', '5906', '5907', '5908'];
    const estList = box.querySelector('.tv-est-list');
    const estRow = (x = {}) => `<div class="tv-est-row"><select data-k="code" aria-label="หมวดค่าใช้จ่าย"><option value="">— หมวด —</option>${codeOpts.map(o => `<option value="${esc(o[0])}" ${o[0] === x.code ? 'selected' : ''}>${esc(o[1])}</option>`).join('')}</select>
      <input data-k="amount" type="number" min="0" step="0.01" inputmode="decimal" placeholder="ยอด (บาท)" value="${x.amount ? esc(x.amount) : ''}">
      <input data-k="note" maxlength="100" placeholder="รายละเอียด (ไม่บังคับ)" value="${esc(x.note || '')}">
      <button type="button" class="tv-est-rm" aria-label="ลบรายการ">×</button></div>`;
    const nextCode = () => { const used = [...estList.querySelectorAll('[data-k=code]')].map(e => e.value); return SUGGEST.find(c => hasCode(c) && !used.includes(c)) || ''; };
    let init = Array.isArray(t.estimate_items) ? t.estimate_items : [];
    if (!init.length && t.estimate) init = [['5901', t.estimate.transport], ['5906', t.estimate.lodging], ['5907', t.estimate.allowance]].filter(x => Number(x[1]) > 0).map(x => ({ code: x[0], amount: x[1] }));
    estList.innerHTML = (init.length ? init : [{ code: hasCode('5901') ? '5901' : '' }]).map(estRow).join('');
    box.querySelector('.tv-est-add').addEventListener('click', () => { estList.insertAdjacentHTML('beforeend', estRow({ code: nextCode() })); sync(); estList.lastElementChild.querySelector('[data-k=amount]').focus(); });
    estList.addEventListener('click', e => { const b = e.target.closest('.tv-est-rm'); if (!b) return; b.closest('.tv-est-row').remove(); if (!estList.children.length) estList.insertAdjacentHTML('beforeend', estRow({})); sync(); });
    const estItems = () => [...estList.querySelectorAll('.tv-est-row')].map(r => {
      const g = k => r.querySelector(`[data-k=${k}]`), c = g('code').value;
      return { code: c, name: c ? ((codeOpts.find(o => o[0] === c) || [])[1] || '').replace(/^\d+\s*[·\-–]?\s*/, '') : '', amount: num(g('amount').value), note: g('note').value.trim() };
    });
    box._estItems = estItems;
    const estSum = () => estItems().reduce((a, x) => a + x.amount, 0);

    const on = () => form.querySelector('[name=expense_kind]:checked').value === 'travel';
    function sync() {
      const tv = on();
      box.querySelector('.tv-fields').hidden = !tv;
      hideWhenTravel.forEach(el => { el.hidden = tv; });
      if (ageNote) ageNote.hidden = tv;
      if (dateSpan) dateSpan.textContent = tv ? 'วันที่ยื่นคำขอ' : 'วันที่';
      if (descSpan) descSpan.textContent = 'ซื้อ / จ่ายค่าอะไร *';
      box.querySelector('.tv-span').textContent = span(q('tv_start').value, q('tv_end').value) || '—';
      const amt = q('amount');
      if (tv) {
        // รายการในเอกสาร = "เดินทาง <จุดหมาย> · <วิธีเดินทาง>" (ไม่ต้องพิมพ์หัวข้อเอง)
        const desc = q('description'), place = q('tv_place').value.trim();
        if (desc) desc.value = ('เดินทาง ' + (orig.value.trim() ? orig.value.trim() + ' → ' : '') + (dest.value.trim() || '…') + (place ? ' (' + place + ')' : '') + (q('tv_mode').value ? ' · ' + modeLabel(q('tv_mode').value) : '')).slice(0, 300);
        if (q('wht_rate')) q('wht_rate').value = '0';
        if (q('cat') && q('cat').value === 'quotation' && [...q('cat').options].some(o => o.value === 'meeting')) q('cat').value = 'meeting';
        if (q('vat')) q('vat').checked = false;
        const s = estSum();
        if (amt) { amt.readOnly = s > 0; if (s > 0) amt.value = s.toFixed(2); }
        box.querySelector('.tv-est-sum').textContent = s > 0 ? 'รวม ' + F.money(s) : '';
        estList.querySelectorAll('.tv-est-row').forEach(r => { r.classList.toggle('tv-est-bad', num(r.querySelector('[data-k=amount]').value) > 0 && !r.querySelector('[data-k=code]').value); });
        const ac = q('account_code');   // ค่าเริ่มต้น 5901 ค่าขนส่ง/เดินทาง (เปลี่ยนได้)
        if (ac && !ac.value && [...ac.options].some(o => o.value === '5901')) ac.value = '5901';
      } else {
        if (amt) amt.readOnly = false;
        const desc = q('description'); if (desc && /^เดินทาง /.test(desc.value)) desc.value = '';
      }
    }
    box.addEventListener('change', sync); box.addEventListener('input', sync);
    form.addEventListener('change', e => { if (!box.contains(e.target)) setTimeout(sync); });   // เปลี่ยนหมวด → หัก ณ ที่จ่ายกลับเป็น 0
    sync();
  }
  function read(form) {
    const box = F.$('#tvBox', form); if (!box) return {};
    const kind = form.querySelector('[name=expense_kind]:checked').value;
    if (kind !== 'travel') return { expense_kind: 'general' };
    const v = n => { const el = form.querySelector(`[name=${n}]`); return el ? el.value.trim() : ''; };
    const people = (box._people ? box._people() : []).filter(p => p.name);
    const place = v('tv_place'), dest = v('tv_destination');
    const items = (box._estItems ? box._estItems() : []).filter(x => x.amount > 0);
    const origin = v('tv_origin');
    try { if (origin) localStorage.setItem('amz.fin.tvOrigin', JSON.stringify({ label: origin, prov: v('tv_o_province'), district: v('tv_o_district') })); } catch (e) { /* ไม่มี storage */ }
    const travel = { origin, origin_province: v('tv_o_province'), origin_district: v('tv_o_district'),
      destination: (dest + (place ? ' · ' + place : '')).slice(0, 200), province: v('tv_province'), district: v('tv_district'), place, mode: v('tv_mode'),
      start_date: v('tv_start'), end_date: v('tv_end'), travelers: people.map(p => p.name).join(', '), traveler_ids: people.map(p => p.id).filter(Boolean), purpose: v('tv_purpose') };
    if (items.length) travel.estimate_items = items;
    return { expense_kind: 'travel', travel };
  }
  function check(v) {
    if (v.expense_kind !== 'travel') return '';
    const t = v.travel;
    if (!t.origin) return 'เลือกต้นทาง (จาก)';
    if (!t.destination) return 'เลือกปลายทาง (อำเภอ / จังหวัด)';
    if (!t.mode) return 'เลือกวิธีเดินทาง (เดินทางโดย)';
    if (!t.start_date || !t.end_date) return 'ระบุวันเดินทางไปและกลับ';
    if (t.end_date < t.start_date) return 'วันเดินทางกลับต้องไม่ก่อนวันเดินทางไป';
    if (!t.travelers) return 'เลือกผู้เดินทาง';
    if (!t.purpose) return 'กรอกวัตถุประสงค์';
    if ((t.estimate_items || []).some(x => !x.code)) return 'ประมาณการ: เลือกหมวดค่าใช้จ่ายให้ทุกรายการที่มียอด';
    return '';
  }
  function card(d) {
    if (!d || d.expense_kind !== 'travel' || !d.travel) return '';
    const t = d.travel, e = t.estimate;
    const est = Array.isArray(t.estimate_items) && t.estimate_items.length
      ? t.estimate_items.map(x => esc(x.code + ' ' + (x.name || '')) + (x.note ? ' (' + esc(x.note) + ')' : '') + ' ' + esc(F.money(x.amount))).join('<br>')
      : e ? [['ค่าเดินทาง', e.transport], ['ค่าที่พัก', e.lodging], ['เบี้ยเลี้ยง', e.allowance]].filter(x => Number(x[1]) > 0).map(x => esc(x[0]) + ' ' + esc(F.money(x[1]))).join(' · ') : '';
    return `<div class="tv-card"><b>✈ การเดินทาง · ${esc(t.destination)}</b>
      <dl>${t.origin ? `<dt>เส้นทาง</dt><dd>${esc(t.origin)} → ${esc(t.destination)}</dd>` : ''}${t.mode ? `<dt>เดินทางโดย</dt><dd>${esc(modeLabel(t.mode))}</dd>` : ''}<dt>วันที่</dt><dd>${esc(F.thDate(t.start_date))} – ${esc(F.thDate(t.end_date))} (${esc(span(t.start_date, t.end_date))})</dd>
      <dt>ผู้เดินทาง</dt><dd>${esc(t.travelers)}</dd><dt>วัตถุประสงค์</dt><dd>${esc(t.purpose)}</dd>${est ? `<dt>ประมาณการ</dt><dd>${est}</dd>` : ''}</dl></div>`;
  }
  const tag = it => it && it.kind === 'travel' ? `<span class="fm-badge info tv-tag">✈ เดินทาง${it.travel_dest ? ' · ' + esc(it.travel_dest) : ''}</span>` : '';
  F.travel = { mountForm, read, check, card, tag, modes: MODES, searchGeo, loadGeo };
})();
