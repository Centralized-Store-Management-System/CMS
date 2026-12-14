/* Finance › สินทรัพย์ถาวร (Fixed Asset Management · 14 ธ.ค. 2569 · เจ้าของร้าน)
 * #assets            ทะเบียน + สรุปมูลค่า + แท็บ "รอดำเนินการ" (Finance ตรวจ · Owner อนุมัติ · รอซื้อทดแทน) + ตัดจำหน่ายแล้ว
 * #asset/<id>        รายละเอียด · ค่าเสื่อมรายเดือน · ประวัติตัดจำหน่าย · สายของทดแทน (มาจากไหน เมื่อไหร่ ใครอนุมัติ)
 * #asset/new         ขึ้นทะเบียน (เกณฑ์ราคาตามตั้งค่า · ค่าเริ่ม 3,000 บาท) · #asset/new:rep=<id> = ของทดแทน · #asset/edit:<id>
 * ตัวเลขทั้งหมดคำนวณที่ finance-api/assets.ts — หน้านี้แสดงและส่งคำขอเท่านั้น */
(function () {
  'use strict';
  const F = window.FIN, { api, esc, money } = F;
  const KIND = { damaged: 'ชำรุด', lost: 'สูญหาย', sold: 'ขาย', scrapped: 'จำหน่ายทิ้ง' };
  const ST = { active: ['ใช้งาน', 'ok'], disposal_pending: ['รอตัดจำหน่าย', 'warn'], disposed: ['ตัดจำหน่ายแล้ว', 'mute'] };
  const DST = { reported: ['รอ Finance ตรวจ', 'warn'], checked: ['รอ Owner อนุมัติ', 'info'], approved: ['อนุมัติแล้ว', 'ok'], returned: ['ส่งกลับ', 'warn'], rejected: ['ไม่อนุมัติ', 'bad'], cancelled: ['ยกเลิก', 'mute'] };
  const badge = (m, k) => { const x = m[k] || [k, '']; return `<span class="fm-badge ${x[1]}">${esc(x[0])}</span>`; };
  const unit = (a, deps) => a.branch_code ? F.branch(a.branch_code) : 'Back Office' + (a.department_no ? ' · ' + a.department_no + ' ' + ((deps || []).find(d => d.no === a.department_no) || {}).name : '');
  const who = r => String(r || '').replace(/^u:/, '');
  let LAST = null;   // ผลล่าสุดของ assets (หมวด · แผนก · เกณฑ์ราคา)
  const load = () => api.get('assets').then(r => (LAST = r));

  /* ---------- ทะเบียน ---------- */
  async function list(el, tab) {
    const r = await load(), s = r.summary, set = r.settings;
    tab = tab || 'reg';
    const pend = r.disposals || [];
    el.innerHTML = F.head('FIXED ASSETS', 'สินทรัพย์ถาวร', `ขึ้นทะเบียนเมื่อราคาต่อชิ้นก่อน VAT ตั้งแต่ ${money(set.cap_threshold)} บาท และใช้งานเกิน 1 ปี · ต่ำกว่านั้นลงเป็นค่าใช้จ่าย (5603)`,
      (r.can.write ? '<button class="fm-btn fm-btn-primary" data-go="#asset/new">＋ ขึ้นทะเบียนสินทรัพย์</button>' : '') + (r.can.approve ? '<button class="fm-btn fm-btn-light" id="faSet">ตั้งค่า</button>' : '')) +
      `<div class="fa-kpis">
        <div><span>สินทรัพย์ใช้งาน</span><b>${s.count.toLocaleString('th-TH')}</b><small>${s.legacy ? 'รวมของเดิม ' + s.legacy + ' รายการ' : 'รายการ'}</small></div>
        <div><span>ราคาทุน</span><b>${money(s.cost)}</b><small>ไม่รวมของเดิมในเงินลงทุนเปิดร้าน</small></div>
        <div><span>ค่าเสื่อมสะสม (ลงบัญชีแล้ว)</span><b>${money(s.accum)}</b></div>
        <div class="hl"><span>มูลค่าคงเหลือ</span><b>${money(s.book)}</b></div>
        <div><span>ค่าเสื่อมเดือนนี้</span><b>${money(s.monthly)}</b><small>สร้างพร้อมรายการสิ้นเดือน</small></div>
      </div>
      <div class="fm-tabs" role="tablist"><button class="${tab === 'reg' ? 'on' : ''}" data-tab="reg">ทะเบียน</button><button class="${tab === 'pend' ? 'on' : ''}" data-tab="pend">รอดำเนินการ${pend.length ? ` <span class="fm-badge warn">${pend.length}</span>` : ''}</button><button class="${tab === 'gone' ? 'on' : ''}" data-tab="gone">ตัดจำหน่ายแล้ว</button></div>
      <div id="faBody"></div>`;
    const body = F.$('#faBody', el);
    const draw = t => {
      el.querySelectorAll('.fm-tabs [data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === t));
      if (t === 'pend') return body.innerHTML = pendView(r);
      const rows = r.items.filter(a => t === 'gone' ? a.status === 'disposed' : a.status !== 'disposed');
      body.innerHTML = `<div class="fa-filter"><input id="faQ" placeholder="ค้นหารหัส / ชื่อ / เลขเครื่อง" aria-label="ค้นหา"><select id="faC" aria-label="หมวด"><option value="">ทุกหมวด</option>${r.categories.map(c => `<option value="${esc(c.code)}">${esc(c.code + ' · ' + c.name)}</option>`).join('')}</select></div>
        <div class="fm-panel fm-table-wrap"><table class="fm-table fa-tbl"><thead><tr><th>รหัส</th><th>ชื่อ</th><th>สาขา / แผนก</th><th>เริ่มใช้</th><th class="num">ราคาทุน</th><th class="num">ค่าเสื่อมสะสม</th><th class="num">คงเหลือ</th><th>สถานะ</th></tr></thead>
        <tbody>${rows.map(a => `<tr data-go="#asset/${esc(a.id)}" data-q="${esc((a.asset_code + ' ' + a.name + ' ' + (a.serial_no || '')).toLowerCase())}" data-c="${esc(a.category_code)}" tabindex="0">
          <td><b>${esc(a.asset_code)}</b></td><td>${esc(a.name)}${a.source === 'legacy' ? ' <span class="fm-badge mute" title="อยู่ในเงินลงทุนเปิดร้าน · ตัดจำหน่ายก้อนเดียวตามเดิม">ของเดิม</span>' : ''}${a.replaces_code ? ` <span class="fm-badge info">ทดแทน ${esc(a.replaces_code)}</span>` : ''}${a.replaced_by_code ? ` <span class="fm-badge info">ทดแทนแล้วด้วย ${esc(a.replaced_by_code)}</span>` : ''}</td>
          <td>${esc(unit(a, r.departments))}</td><td>${F.thDate(a.in_service_date)}</td><td class="num">${money(a.cost)}</td><td class="num">${a.source === 'legacy' ? '–' : money(a.accum)}</td><td class="num">${a.book_value == null ? '–' : money(a.book_value)}</td><td>${badge(ST, a.status)}</td></tr>`).join('') || '<tr><td colspan="8" class="fm-muted">ยังไม่มีรายการ</td></tr>'}</tbody></table></div>`;
      const f = () => { const q = F.$('#faQ', body).value.trim().toLowerCase(), c = F.$('#faC', body).value; body.querySelectorAll('tbody tr[data-q]').forEach(tr => { tr.hidden = (q && !tr.dataset.q.includes(q)) || (c && tr.dataset.c !== c); }); };
      F.$('#faQ', body).oninput = f; F.$('#faC', body).onchange = f;
    };
    el.querySelectorAll('.fm-tabs [data-tab]').forEach(b => { b.onclick = () => draw(b.dataset.tab); });
    draw(tab);
    body.addEventListener('click', e => {
      const b = e.target.closest('[data-fa]'); if (!b) return;
      const [act, id] = b.dataset.fa.split(':');
      if (act === 'check') return decide('asset.dispose.check', id, 'ok', 'Finance ตรวจแล้ว · ส่ง Owner อนุมัติ', false);
      if (act === 'checkno') return decide('asset.dispose.check', id, 'return', 'ตีกลับให้ผู้แจ้งแล้ว', true);
      if (act === 'approve') return decide('asset.dispose.approve', id, 'approve', 'อนุมัติแล้ว · ลงบัญชีตัดจำหน่ายแล้ว', false);
      if (act === 'checkrej') return F.reject(null, 'แจ้งตัดจำหน่าย', n => api.post('asset.dispose.check', { id, decision: 'reject', note: n })).then(r => r && F.go('#assets/pend'));
      if (act === 'approverej') return F.reject(null, 'ตัดจำหน่ายสินทรัพย์', n => api.post('asset.dispose.approve', { id, decision: 'reject', note: n })).then(r => r && F.go('#assets/pend'));
      if (act === 'approveno') return decide('asset.dispose.approve', id, 'return', 'ตีกลับแล้ว', true);
    });
    const set0 = F.$('#faSet', el); if (set0) set0.onclick = () => settings(r);
  }
  function pendView(r) {
    const ds = r.disposals || [];
    if (!ds.length) return '<div class="fm-panel"><p class="fm-muted" style="margin:0">ไม่มีรายการรอดำเนินการ</p></div>';
    return `<div class="fa-pend">${ds.map(d => {
      const wait = d.status === 'approved';
      const btns = wait ? (r.can.write ? `<button class="fm-btn fm-btn-primary" data-go="#asset/new:rep=${esc(d.asset_id)}">＋ ขึ้นทะเบียนของทดแทน</button>` : '')
        : d.status === 'reported' && r.can.check ? `<button class="fm-btn fm-btn-ghost ff-rej" data-fa="checkrej:${esc(d.id)}">ไม่อนุมัติ</button><button class="fm-btn fm-btn-light" data-fa="checkno:${esc(d.id)}">ส่งกลับ</button><button class="fm-btn fm-btn-primary" data-fa="check:${esc(d.id)}">ตรวจแล้ว ส่ง Owner</button>`
        : d.status === 'checked' && r.can.approve ? `<button class="fm-btn fm-btn-ghost ff-rej" data-fa="approverej:${esc(d.id)}">ไม่อนุมัติ</button><button class="fm-btn fm-btn-light" data-fa="approveno:${esc(d.id)}">ส่งกลับ</button><button class="fm-btn fm-btn-primary" data-fa="approve:${esc(d.id)}">อนุมัติตัดจำหน่าย</button>` : '';
      return `<article class="fm-panel fa-card"><header><a data-go="#asset/${esc(d.asset_id)}"><b>${esc(d.asset_code)}</b> ${esc(d.name)}</a>${wait ? '<span class="fm-badge info">รอซื้อทดแทน</span>' : badge(DST, d.status)}</header>
        <p><b>${esc(KIND[d.kind] || d.kind)}</b> · ${F.thDate(d.event_date)} · ${esc(unit(d, r.departments))}${d.kind === 'sold' ? ' · ขายได้ ' + money(d.proceeds) + ' บาท' : ''}${d.source === 'legacy' ? ' · ของเดิม (ไม่ลงบัญชี)' : ''}</p>
        <p class="fm-muted">${esc(d.reason)}</p>
        ${d.replace_needed ? `<p>ซื้อทดแทน: ${esc(d.replace_note || 'ต้องซื้อทดแทน')}</p>` : ''}
        <p class="fm-muted fa-trail">แจ้งโดย ${esc(who(d.reported_by))} ${F.thDateTime(d.reported_at)}${d.checked_by ? ' · Finance ตรวจ ' + esc(who(d.checked_by)) + ' ' + F.thDateTime(d.checked_at) : ''}${d.approved_by ? ' · Owner อนุมัติ ' + F.thDateTime(d.approved_at) : ''}</p>
        ${btns ? `<div class="fm-form-actions">${btns}</div>` : ''}</article>`;
    }).join('')}</div>`;
  }
  async function decide(action, id, decision, okMsg, needNote) {
    const note = needNote ? await F.ask('เหตุผลที่ตีกลับ', 'ระบุเหตุผลให้ผู้แจ้งแก้ไข', { input: true, required: true, label: 'เหตุผล', ok: 'ตีกลับ', danger: true })
      : await F.ask('ยืนยัน', decision === 'approve' ? 'อนุมัติตัดจำหน่าย — ระบบจะลงบัญชีตัดราคาทุนและค่าเสื่อมสะสมทันที' : 'ยืนยันว่าตรวจรายการนี้แล้ว', { input: true, label: 'หมายเหตุ (ไม่บังคับ)', ok: 'ยืนยัน' });
    if (note == null) return;
    const r = await F.run(null, () => api.post(action, { id, decision, note }), okMsg);
    if (r) F.go('#assets/pend');
  }
  async function settings(r) {
    const m = F.modal('ตั้งค่าสินทรัพย์ถาวร', `<form id="faSetF" class="fm-form-grid">
      <label class="fm-field"><span>เกณฑ์ขึ้นทะเบียน (บาท/ชิ้น ก่อน VAT)</span><input name="cap_threshold" type="number" min="0" step="100" value="${r.settings.cap_threshold}"></label>
      <label class="fm-field"><span>มูลค่าซาก (บาท)</span><input name="salvage_value" type="number" min="0" step="1" value="${r.settings.salvage_value}"></label>
      <div class="fm-field-full"><p class="fm-muted" style="margin:0 0 6px">อายุการใช้งานตามหมวด (เดือน) — ใช้กับสินทรัพย์ที่ขึ้นทะเบียนใหม่</p>
      ${r.categories.map(c => `<div class="fa-catrow" data-id="${esc(c.id)}"><b>${esc(c.code)}</b><input name="n" value="${esc(c.name)}" aria-label="ชื่อหมวด"><input name="l" type="number" min="12" max="600" value="${c.useful_life_months}" aria-label="อายุ (เดือน)"></div>`).join('')}
      <div class="fa-catrow" data-id=""><input name="c" placeholder="รหัส" maxlength="5" aria-label="รหัสหมวดใหม่"><input name="n" placeholder="หมวดใหม่ (ไม่บังคับ)" aria-label="ชื่อหมวดใหม่"><input name="l" type="number" min="12" max="600" placeholder="60" aria-label="อายุ (เดือน)"></div></div>
      <div class="fm-form-actions fm-field-full"><button type="button" class="fm-btn fm-btn-light" data-close>ยกเลิก</button><button class="fm-btn fm-btn-primary">บันทึก</button></div></form>`);
    F.$('#faSetF', m.el).onsubmit = async e => {
      e.preventDefault(); const f = e.target;
      const cats = [...f.querySelectorAll('.fa-catrow')].map(x => ({ id: x.dataset.id || undefined, code: (x.querySelector('[name=c]') || {}).value, name: x.querySelector('[name=n]').value, useful_life_months: Number(x.querySelector('[name=l]').value) })).filter(c => c.id || (c.code && c.name));
      const ok = await F.run(f.querySelector('.fm-btn-primary'), () => api.post('asset.settings', { cap_threshold: Number(f.cap_threshold.value), salvage_value: Number(f.salvage_value.value), categories: cats }), 'บันทึกตั้งค่าแล้ว');
      if (ok) { m.close(); F.reload(); }
    };
  }

  /* ---------- รายละเอียด ---------- */
  async function view(el, id) {
    const [r, lst] = await Promise.all([api.get('asset', { id }), LAST ? Promise.resolve(LAST) : load()]);
    const a = r.asset, open = (r.disposals || []).find(d => ['reported', 'checked'].includes(d.status)), legacy = a.source === 'legacy';
    el.innerHTML = F.head('FIXED ASSET · ' + a.category_code, a.asset_code + ' · ' + a.name, `${esc(a.category_name)} · ${esc(unit(a, lst.departments))} · ${badge(ST, a.status)}`,
      `<button class="fm-btn fm-btn-light" data-go="#assets">← ทะเบียน</button>${lst.can.write && a.status !== 'disposed' ? `<button class="fm-btn fm-btn-light" data-go="#asset/edit:${esc(a.id)}">แก้ไข</button>` : ''}${lst.can.report && a.status === 'active' ? '<button class="fm-btn fm-btn-primary" id="faDisp">แจ้งชำรุด / ตัดจำหน่าย</button>' : ''}`);
    let h = `<div class="fa-kpis">
      <div><span>ราคาทุน (ก่อน VAT)</span><b>${money(a.cost)}</b><small>${legacy ? 'ของเดิม · อยู่ในเงินลงทุนเปิดร้าน' : 'ซาก ' + money(a.salvage_value)}</small></div>
      <div><span>ค่าเสื่อม/เดือน</span><b>${legacy ? '–' : money(a.monthly)}</b><small>${a.useful_life_months} เดือน (${(a.useful_life_months / 12).toFixed(1)} ปี) · เส้นตรง</small></div>
      <div><span>ค่าเสื่อมสะสม</span><b>${legacy ? '–' : money(a.accum)}</b><small>${legacy ? 'ตัดจำหน่ายก้อนเดียวต่อสาขา (5801)' : 'ลงบัญชีแล้ว · ตามตาราง ' + money(a.dep_due)}</small></div>
      <div class="hl"><span>มูลค่าคงเหลือ</span><b>${a.book_value == null ? '–' : money(a.book_value)}</b></div></div>`;
    // สายของทดแทน — มาจากไหน เมื่อไหร่ ใครอนุมัติ (เจ้าของร้าน: กำกับไว้เสมอ)
    if (r.replaces || (r.replaced_by || []).length) h += `<section class="fm-panel fa-chain"><h2>ประวัติการทดแทน</h2>
      ${r.replaces ? `<p>ใบนี้ <b>ทดแทน</b> <a data-go="#asset/${esc(r.replaces.id)}">${esc(r.replaces.asset_code)} ${esc(r.replaces.name)}</a>${r.replaces.kind ? ` — ${esc(KIND[r.replaces.kind] || '')} ${F.thDate(r.replaces.event_date)} · ${esc(r.replaces.reason || '')} · Owner อนุมัติ ${F.thDateTime(r.replaces.approved_at)}` : ''}</p>` : ''}
      ${(r.replaced_by || []).map(x => `<p>ถูก <b>ทดแทน</b> ด้วย <a data-go="#asset/${esc(x.id)}">${esc(x.asset_code)} ${esc(x.name)}</a> — ซื้อ ${F.thDate(x.acquired_date)} · ${money(x.cost)} บาท · ขึ้นทะเบียนโดย ${esc(who(x.created_by))}</p>`).join('')}</section>`;
    h += `<section class="fm-panel"><h2>ข้อมูล</h2><dl class="fa-dl">
      <dt>วันที่ซื้อ</dt><dd>${F.thDate(a.acquired_date)}</dd><dt>วันเริ่มใช้งาน</dt><dd>${F.thDate(a.in_service_date)}</dd>
      <dt>เลขเครื่อง / Serial</dt><dd>${esc(a.serial_no || '–')}</dd><dt>ที่ตั้ง</dt><dd>${esc(a.location || '–')}</dd>
      <dt>เอกสารซื้อ</dt><dd>${r.document ? `<a data-go="#expflow/${esc(r.document.id)}">${esc(r.document.document_number)}</a> · ${F.thDate(r.document.document_date)}` : '–'}${a.capitalize_entry_key ? ' · ย้ายจากค่าใช้จ่ายเป็นสินทรัพย์ (ใบปรับปรุงรอ Owner อนุมัติที่ Finance › อนุมัติ)' : ''}</dd>
      <dt>หมายเหตุ</dt><dd>${esc(a.note || '–')}</dd><dt>ขึ้นทะเบียนโดย</dt><dd>${esc(who(a.created_by))} · ${F.thDateTime(a.created_at)}</dd></dl></section>`;
    if ((r.disposals || []).length) h += `<section class="fm-panel"><h2>แจ้งชำรุด / ตัดจำหน่าย</h2>${r.disposals.map(d => `<div class="fa-disp">
      <p>${badge(DST, d.status)} <b>${esc(KIND[d.kind] || d.kind)}</b> · ${F.thDate(d.event_date)}${d.kind === 'sold' ? ' · ขายได้ ' + money(d.proceeds) : ''}${d.book_value != null ? ' · มูลค่าคงเหลือตอนอนุมัติ ' + money(d.book_value) : ''}${d.journal_number ? ' · สมุดรายวัน ' + esc(d.journal_number) : ''}</p>
      <p class="fm-muted">${esc(d.reason)}${d.replace_needed ? ' · ต้องซื้อทดแทน: ' + esc(d.replace_note || '') : ''}</p>
      <p class="fm-muted fa-trail">แจ้ง ${esc(who(d.reported_by))} ${F.thDateTime(d.reported_at)}${d.checked_by ? ' · Finance ตรวจ ' + esc(who(d.checked_by)) + ' ' + F.thDateTime(d.checked_at) : ''}${d.approved_by ? ' · Owner อนุมัติ ' + F.thDateTime(d.approved_at) : ''}${d.returned_by ? ' · ตีกลับ: ' + esc(d.return_note || '') : ''}</p></div>`).join('')}</section>`;
    if (!legacy) h += `<section class="fm-panel"><h2>ค่าเสื่อมราคารายเดือน</h2>${(r.depreciation || []).length ? `<div class="fm-table-wrap"><table class="fm-table"><thead><tr><th>เดือน</th><th class="num">ค่าเสื่อม</th><th>สมุดรายวัน</th><th>สถานะ</th></tr></thead><tbody>
      ${r.depreciation.map(x => `<tr><td>${esc(F.monthName ? F.monthName(x.month) : x.month)}</td><td class="num">${money(x.amount)}</td><td>${esc(x.journal_number || '–')}</td><td>${x.status === 'posted' ? '<span class="fm-badge ok">ลงบัญชีแล้ว</span>' : '<span class="fm-badge warn">รออนุมัติ</span>'}</td></tr>`).join('')}</tbody></table></div>`
      : '<p class="fm-muted">ยังไม่มี — ค่าเสื่อมสร้างพร้อม "รายการสิ้นเดือน" ทุกเดือน (Owner กดสร้างในหน้า Monthly P&L)</p>'}</section>`;
    el.insertAdjacentHTML('beforeend', h);
    const b = F.$('#faDisp', el); if (b) b.onclick = () => dispose(a, legacy);
  }
  function dispose(a, legacy) {
    const m = F.modal('แจ้งชำรุด / ตัดจำหน่าย · ' + a.asset_code, `<form id="faD" class="fm-form-grid">
      <div class="fm-field fm-field-full fa-radio"><span>เหตุ *</span><div class="wt-chips">${Object.entries(KIND).map(([k, v], i) => `<label class="wt-chip"><input type="radio" name="kind" value="${k}"${i ? '' : ' checked'}> ${v}</label>`).join('')}</div></div>
      <label class="fm-field"><span>วันที่เกิดเหตุ *</span><input name="event_date" type="date" required value="${F.today()}" max="${F.today()}"></label>
      <label class="fm-field" id="faP" hidden><span>ราคาขาย (ก่อน VAT)</span><input name="proceeds" type="number" min="0" step="0.01" value="0"></label>
      <label class="fm-field fm-field-full"><span>รายละเอียด *</span><textarea name="reason" required maxlength="1000" placeholder="ชำรุดอย่างไร · ซ่อมได้หรือไม่ · ใบประเมินช่าง (ถ้ามี)"></textarea></label>
      <label class="fm-check fm-field-full"><input type="checkbox" name="replace_needed"> ต้องซื้อทดแทน</label>
      <label class="fm-field fm-field-full" id="faR" hidden><span>รายละเอียดของทดแทน</span><input name="replace_note" maxlength="500" placeholder="รุ่น / ราคาประมาณ / ร้านที่จะซื้อ"></label>
      <div class="fm-notice fm-field-full" style="margin:0"><span>i</span><div><b>ขั้นตอน</b><small>แจ้ง → Finance ตรวจ → Owner อนุมัติ → ${legacy ? 'บันทึกประวัติ (ของเดิมไม่ลงบัญชีแยก)' : 'ระบบลงบัญชีตัดราคาทุน ค่าเสื่อมสะสม และกำไร/ขาดทุนให้อัตโนมัติ'} · ของทดแทนขึ้นทะเบียนแล้วผูกกับใบนี้</small></div></div>
      <div class="fm-form-actions fm-field-full"><button type="button" class="fm-btn fm-btn-light" data-close>ยกเลิก</button><button class="fm-btn fm-btn-primary">ส่งให้ Finance ตรวจ</button></div></form>`);
    const f = F.$('#faD', m.el);
    f.addEventListener('change', () => { F.$('#faP', m.el).hidden = f.kind.value !== 'sold'; F.$('#faR', m.el).hidden = !f.replace_needed.checked; });
    f.onsubmit = async e => {
      e.preventDefault();
      const ok = await F.run(f.querySelector('.fm-btn-primary'), () => api.post('asset.dispose', { asset_id: a.id, kind: f.kind.value, event_date: f.event_date.value, reason: f.reason.value, proceeds: Number(f.proceeds.value || 0), replace_needed: f.replace_needed.checked, replace_note: f.replace_note.value }), 'ส่งให้ Finance ตรวจแล้ว');
      if (ok) { m.close(); F.reload(); }
    };
  }

  /* ---------- ขึ้นทะเบียน / แก้ไข ---------- */
  async function form(el, id, rep) {
    const [r, cur, docs] = await Promise.all([load(), id ? api.get('asset', { id }) : null, api.get('documents', { kind: 'expense', limit: 200 }).catch(() => ({ items: [] }))]);
    const a = cur ? cur.asset : null, set = r.settings, started = a && (cur.depreciation || []).length > 0;
    const repA = rep ? (await api.get('asset', { id: rep })).asset : null;
    const choices = r.items.filter(x => (x.status !== 'active' && !x.replaced_by_code) || (rep && x.id === rep));
    const dItems = (docs.items || []).filter(d => ['approved', 'posted'].includes(d.status));
    const opts = (list, val, lab) => list.map(x => `<option value="${esc(val(x))}">${esc(lab(x))}</option>`).join('');
    el.innerHTML = F.head('FIXED ASSET', a ? 'แก้ไข ' + a.asset_code : repA ? 'ขึ้นทะเบียนของทดแทน ' + repA.asset_code : 'ขึ้นทะเบียนสินทรัพย์', a ? esc(a.name) : `ราคาต่อชิ้นก่อน VAT ตั้งแต่ ${money(set.cap_threshold)} บาท และใช้งานเกิน 1 ปี · รหัสออกให้อัตโนมัติตามหมวด`,
      `<button class="fm-btn fm-btn-light" data-go="${a ? '#asset/' + esc(a.id) : '#assets'}">← กลับ</button>`) +
      `<form id="faF" class="fm-panel fm-form-grid" novalidate>
        ${a ? '' : `<label class="fm-field"><span>หมวด *</span><select name="category_id" required>${opts(r.categories.filter(c => c.is_active), c => c.id, c => c.code + ' · ' + c.name + ' (' + c.useful_life_months + ' เดือน)')}</select></label>
        <div class="fm-field fa-radio"><span>ที่มา *</span><div class="wt-chips"><label class="wt-chip"><input type="radio" name="source" value="purchase" checked> ซื้อใหม่</label><label class="wt-chip"><input type="radio" name="source" value="legacy"> ของเดิม (เงินลงทุนเปิดร้าน)</label></div></div>`}
        <label class="fm-field fm-field-full"><span>ชื่อสินทรัพย์ *</span><input name="name" required maxlength="200" value="${esc(a ? a.name : repA ? repA.name : '')}" placeholder="เช่น เครื่องชงกาแฟ La Marzocco 2 หัว"></label>
        <label class="fm-field"><span>สาขา</span><select name="branch_code">${window.finBranchOpts ? window.finBranchOpts(a || repA || null) : '<option value="">Back Office</option>'}</select></label>
        <label class="fm-field" id="faDep"><span>แผนก (Back Office)</span><select name="department_no"><option value="">— เลือกแผนก —</option>${opts(r.departments || [], d => d.no, d => d.no + ' · ' + d.name)}</select></label>
        <label class="fm-field"><span>วันที่ซื้อ *</span><input name="acquired_date" type="date" required value="${a ? a.acquired_date : F.today()}"${started ? ' disabled' : ''}></label>
        <label class="fm-field"><span>วันเริ่มใช้งาน *</span><input name="in_service_date" type="date" required value="${a ? a.in_service_date : F.today()}"${started ? ' disabled' : ''}><small class="fm-muted">ค่าเสื่อมเริ่มนับจากวันนี้ (เดือนแรกคิดตามจำนวนวัน)</small></label>
        <label class="fm-field"><span>ราคาทุน ก่อน VAT (บาท) *</span><input name="cost" type="number" min="0" step="0.01" required value="${a ? a.cost : ''}"${started ? ' disabled' : ''}><small class="fm-muted" id="faTh"></small></label>
        <label class="fm-field"><span>อายุการใช้งาน (เดือน)</span><input name="useful_life_months" type="number" min="12" max="600" value="${a ? a.useful_life_months : ''}" placeholder="ตามหมวด"${started ? ' disabled' : ''}></label>
        ${a ? '' : `<label class="fm-field fm-field-full"><span>เอกสารซื้อ (ไม่บังคับ)</span><select name="source_document_id"><option value="">— ไม่ผูกเอกสาร —</option>${opts(dItems, d => d.id, d => d.document_number + ' · ' + F.d10(d.document_date) + ' · ' + money(d.grand_total) + ' บาท')}</select><small class="fm-muted">ถ้าตอนซื้อลงเป็นค่าใช้จ่าย ระบบสร้างใบปรับปรุงย้ายเป็นสินทรัพย์ (Dr 1500) ให้ Owner อนุมัติที่ Finance</small></label>
        <label class="fm-field fm-field-full"><span>ทดแทนของเดิม</span><select name="replaces_asset_id"><option value="">— ไม่ใช่ของทดแทน —</option>${opts(choices, x => x.id, x => x.asset_code + ' · ' + x.name + ' (' + (ST[x.status] || [''])[0] + ')')}</select></label>`}
        <label class="fm-field"><span>เลขเครื่อง / Serial</span><input name="serial_no" maxlength="100" value="${esc(a ? a.serial_no || '' : '')}"></label>
        <label class="fm-field"><span>ที่ตั้ง</span><input name="location" maxlength="200" value="${esc(a ? a.location || '' : '')}" placeholder="เช่น บาร์หน้าร้าน"></label>
        <label class="fm-field fm-field-full"><span>หมายเหตุ</span><textarea name="note" maxlength="1000">${esc(a ? a.note || '' : '')}</textarea></label>
        ${started ? '<div class="fm-notice fm-field-full" style="margin:0"><span>🔒</span><div><b>เริ่มคิดค่าเสื่อมแล้ว</b><small>ราคาทุน อายุ วันที่ แก้ไม่ได้ (ตัวเลขย้อนหลังจะเปลี่ยน) · ถ้าผิดให้ตัดจำหน่ายแล้วขึ้นทะเบียนใหม่</small></div></div>' : ''}
        <div class="fm-form-actions fm-field-full"><button class="fm-btn fm-btn-primary">${a ? 'บันทึกการแก้ไข' : 'ขึ้นทะเบียน'}</button></div></form>`;
    const f = F.$('#faF', el);
    if (rep && f.replaces_asset_id) f.replaces_asset_id.value = rep;
    if (a && a.department_no) f.department_no.value = a.department_no;
    const sync = () => {
      F.$('#faDep', el).hidden = !!f.branch_code.value;
      const legacy = f.source && f.source.value === 'legacy', c = Number(f.cost.value || 0), th = F.$('#faTh', el);
      th.textContent = legacy ? 'ของเดิม: ไม่คิดค่าเสื่อมแยก (อยู่ในเงินลงทุนเปิดร้าน) · ใส่ราคาโดยประมาณเพื่ออ้างอิง' : c && c < set.cap_threshold ? `ต่ำกว่าเกณฑ์ ${money(set.cap_threshold)} บาท — ลงเป็นค่าใช้จ่าย 5603 ไม่ต้องขึ้นทะเบียน` : '';
      th.classList.toggle('bad', !legacy && c > 0 && c < set.cap_threshold);
    };
    f.addEventListener('input', sync); f.addEventListener('change', sync); sync();
    f.onsubmit = async e => {
      e.preventDefault();
      const v = n => f.elements[n] ? f.elements[n].value : undefined;
      const body = { id: a ? a.id : undefined, name: v('name'), branch_code: v('branch_code'), department_no: v('branch_code') ? '' : v('department_no'), serial_no: v('serial_no'), location: v('location'), note: v('note') };
      if (!started) Object.assign(body, { acquired_date: v('acquired_date'), in_service_date: v('in_service_date'), cost: Number(v('cost')), useful_life_months: Number(v('useful_life_months')) || undefined });
      if (!a) Object.assign(body, { category_id: v('category_id'), source: f.source.value, source_document_id: v('source_document_id') || undefined, replaces_asset_id: v('replaces_asset_id') || undefined });
      const out = await F.run(f.querySelector('.fm-btn-primary'), () => api.post('asset.save', body), x => (a ? 'บันทึกแล้ว · ' : 'ขึ้นทะเบียนแล้ว · ') + x.asset_code + (x.capitalize_entry ? ' · สร้างใบปรับปรุงย้ายเป็นสินทรัพย์ รอ Owner อนุมัติ' : ''));
      if (out) F.go('#asset/' + out.id);
    };
  }

  F.page('assets', { title: 'สินทรัพย์ถาวร', nav: 'assets', render: (el, arg) => list(el, arg) });
  F.page('asset', {
    title: 'สินทรัพย์ถาวร', nav: 'assets',
    async render(el, arg) {
      if (arg === 'new') return form(el, null, null);
      if (arg.startsWith('new:rep=')) return form(el, null, arg.slice(8));
      if (arg.startsWith('edit:')) return form(el, arg.slice(5), null);
      return view(el, arg);
    },
  });
  window.FIN_ASSETS = { list, view, form };   // ให้ชุดทดสอบเรียกได้
})();
