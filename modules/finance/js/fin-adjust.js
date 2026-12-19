/* fin-adjust.js — ขอลบ / ขอแก้ไข รายการค่าใช้จ่ายที่ลงบัญชีแล้ว (19 ธ.ค. 2569 · เจ้าของร้าน)
 * Finance Controller กดขอ → Owner อนุมัติ (หน้า "รออนุมัติ" หรือในเอกสาร) · Owner กดเอง = ทำทันที
 * ไม่ลบข้อมูลจริง: ลบ = กลับรายการทั้งเอกสาร · แก้ไข = รายการปรับปรุง (ยอดเดิม − / ยอดใหม่ +) ลงในเดือนเดิม
 * งบกำไรขาดทุน + รายงานค่าใช้จ่ายตามหมวด แสดงแถว "ปรับปรุง" พร้อมเหตุผล (รายการเดิมยังแสดง) · เดือนที่ปิดแล้วอัปเดตงบเดือนนั้นด้วย
 * เรียกจาก fin-pages-docs.js (หน้าเอกสาร) · fin-pages-flow.js (หน้าเบิก–เคลียร์) · fin-pages-main.js (หน้ารออนุมัติ)
 * API: finance-api adjust.list / adjust.request / adjust.decide / adjust.cancel (supabase/functions/finance-api/adjust.ts) */
(function () {
  'use strict';
  const F = window.FIN; if (!F) return;
  const { esc, api, run, baht } = F;
  const thDate = d => F.thDate(F.d10 ? F.d10(d) : String(d || '').slice(0, 10));
  const r2 = n => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
  const sum = ls => r2((ls || []).reduce((a, l) => a + Number(l.amount || 0), 0));
  const KIND = { delete: 'ลบรายการ', edit: 'แก้ไขรายการ' };
  const STATUS = { pending: ['รอ Owner อนุมัติ', 'warn'], approved: ['อนุมัติแล้ว · ทำแล้ว', 'ok'], rejected: ['ไม่อนุมัติ', 'bad'], cancelled: ['ยกเลิกคำขอ', 'mute'] };
  const unitText = s => s ? F.branch(s.branch_code, s.department) : '';
  const linesText = s => (s && s.lines || []).map(l => `${esc(l.account_code)} ${esc(l.account_name || '')} ${baht(l.amount)}`).join('<br>');
  const stateBox = (title, s) => s ? `<div class="fa-st"><b>${title}</b><small>${esc(thDate(s.date))} · ${esc(unitText(s))}</small><div>${linesText(s)}</div><small>รวม <b>${baht(sum(s.lines))}</b></small></div>` : '';

  if (!document.getElementById('fa-css')) {
    const st = document.createElement('style'); st.id = 'fa-css';
    st.textContent = `.fa-panel .fa-acts{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}.fa-item{border:1px solid var(--line,#e5e7eb);border-radius:12px;padding:10px 12px;margin-top:8px}
      .fa-item header{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.fa-cmp{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:8px}
      .fa-st{background:var(--soft,#f6f7f6);border-radius:10px;padding:8px 10px;font-size:13px}.fa-st b{display:block}.fa-st small{display:block;color:var(--muted,#667)}
      .fa-lines .fa-row{display:grid;grid-template-columns:1fr 130px 36px;gap:6px;margin-bottom:6px}.fa-note{font-size:12.5px;color:var(--muted,#667);margin:6px 0 0}
      @media (max-width:640px){.fa-cmp{grid-template-columns:1fr}.fa-lines .fa-row{grid-template-columns:1fr 100px 32px}}`;
    document.head.appendChild(st);
  }

  function itemHtml(x, can, me) {
    const [txt, cls] = STATUS[x.status] || [x.status, ''];
    const acts = [];
    if (x.status === 'pending' && can.decide) acts.push(`<button class="fm-btn fm-btn-sm fm-btn-ghost ff-rej" data-fa="reject" data-id="${esc(x.id)}">ไม่อนุมัติ</button>`, `<button class="fm-btn fm-btn-sm fm-btn-primary" data-fa="approve" data-id="${esc(x.id)}">อนุมัติ${x.kind === 'delete' ? 'ลบ' : 'แก้ไข'}</button>`);
    if (x.status === 'pending' && (x.requested_by === me || can.decide)) acts.push(`<button class="fm-btn fm-btn-sm fm-btn-light" data-fa="cancel" data-id="${esc(x.id)}">ยกเลิกคำขอ</button>`);
    return `<div class="fa-item"><header><b>${KIND[x.kind] || x.kind}</b>${x.document_number ? ` <a class="fm-link" href="#document/${esc(x.document_id)}">${esc(x.document_number)}</a>` : ''}<span class="fm-badge ${cls}">${esc(txt)}</span>
        <small class="fm-muted">ขอโดย ${esc(x.requested_name || x.requested_by)} · ${esc(F.thDateTime(x.requested_at))}</small></header>
      <p style="margin:6px 0 0">เหตุผล: ${esc(x.reason)}</p>
      ${x.kind === 'edit' ? `<div class="fa-cmp">${stateBox('เดิม', x.before)}${stateBox('ใหม่', x.after)}</div>` : x.before && x.before.lines ? `<div class="fa-cmp">${stateBox('รายการที่จะถูกลบ', x.before)}</div>` : ''}
      ${x.decision_note ? `<p class="fa-note">หมายเหตุ Owner: ${esc(x.decision_note)}</p>` : ''}
      ${x.snapshot_months && x.snapshot_months.length ? `<p class="fa-note">อัปเดตงบเดือนที่ปิดแล้ว: ${x.snapshot_months.map(esc).join(', ')}</p>` : ''}
      ${acts.length ? `<div class="fa-acts">${acts.join('')}</div>` : ''}</div>`;
  }

  async function decide(btn, id, done) {
    const a = btn.dataset.fa;
    let ok;
    if (a === 'approve') {
      const n = await F.ask('อนุมัติ', 'ระบบจะลงรายการปรับปรุงในเดือนเดิมทันที และอัปเดตงบกำไรขาดทุน (ไม่ลบข้อมูลเดิม ย้อนดูได้)', { input: true, label: 'หมายเหตุ (ไม่บังคับ)', ok: 'อนุมัติ' });
      if (n === null) return;
      ok = await run(btn, () => api.post('adjust.decide', { id, decision: 'approve', note: n || '' }), x => 'อนุมัติแล้ว · ลงรายการปรับปรุง ' + x.journals + ' รายการ' + (x.snapshot_months && x.snapshot_months.length ? ' · อัปเดตงบเดือนที่ปิดแล้ว' : ''));
    }
    if (a === 'reject') ok = await F.reject(btn, 'คำขอลบ/แก้ไข', n => api.post('adjust.decide', { id, decision: 'reject', note: n }));
    if (a === 'cancel') { if (!await F.ask('ยกเลิกคำขอ', 'ยกเลิกคำขอนี้? (ไม่มีอะไรเปลี่ยนในบัญชี)', { ok: 'ยกเลิกคำขอ' })) return; ok = await run(btn, () => api.post('adjust.cancel', { id }), 'ยกเลิกคำขอแล้ว'); }
    if (ok) { if (F.refreshBadges) F.refreshBadges(); done(); }
  }

  /** ฟอร์มแก้ไข: วันที่ · สาขา/Back Office + แผนก · รายการ (รหัส + ยอด) · เหตุผล */
  function editForm(d, r, owner, done) {
    const cur = r.current, o = r.options || { branches: [], departments: [], codes: [] };
    const codeOpt = sel => `<option value="" disabled ${sel ? '' : 'selected'}>— เลือกรหัส —</option>` + o.codes.map(c => `<option value="${esc(c.account_code)}" ${c.account_code === sel ? 'selected' : ''}>${esc(c.account_code + ' ' + c.account_name)}</option>`).join('');
    const row = (code, amt) => `<div class="fa-row"><select name="code" required>${codeOpt(code)}</select><input name="amt" type="number" step="0.01" min="0.01" value="${amt == null ? '' : esc(amt)}" required inputmode="decimal"><button type="button" class="fm-btn fm-btn-light fm-btn-sm" data-del title="ลบบรรทัด">✕</button></div>`;
    const m = F.modal((owner ? 'แก้ไขรายการ ' : 'ขอแก้ไขรายการ ') + d.document_number, `<form id="faForm" class="fm-form">
      <div class="fa-cmp" style="margin-top:0">${stateBox('รายการปัจจุบัน', cur)}<div class="fa-st"><b>แก้ได้ทุกอย่าง</b><small>ยอดเงิน · รหัสค่าใช้จ่าย · สาขา/แผนก · วันที่ — ระบบลงรายการปรับปรุง ไม่ลบของเดิม</small></div></div>
      <label class="fm-field"><span>วันที่ *</span><input type="date" name="date" value="${esc(cur.date)}" required></label>
      <label class="fm-field"><span>สาขา *</span><select name="unit"><option value="@bo" ${cur.branch_code ? '' : 'selected'}>Back Office</option>${o.branches.map(b => `<option value="${esc(b.code)}" ${b.code === cur.branch_code ? 'selected' : ''}>${esc(b.name)}</option>`).join('')}</select></label>
      <label class="fm-field" data-dept ${cur.branch_code ? 'hidden' : ''}><span>แผนก (Back Office) *</span><select name="dept"><option value="">— เลือกแผนก —</option>${o.departments.map(x => `<option value="${esc(x.no)}" ${x.no === cur.department_no ? 'selected' : ''}>${esc(x.no + ' · ' + x.name)}</option>`).join('')}</select></label>
      <div class="fm-field fm-field-full fa-lines"><span>รายการค่าใช้จ่าย (ยอดก่อน VAT) *</span><div data-rows>${cur.lines.map(l => row(l.account_code, l.amount)).join('')}</div>
        <button type="button" class="fm-btn fm-btn-light fm-btn-sm" data-add>＋ เพิ่มบรรทัด</button><p class="fa-note">รวมใหม่ <b data-total>${baht(sum(cur.lines))}</b> · เดิม ${baht(sum(cur.lines))} · ส่วนต่างลงบัญชีคู่เดิม (${esc(cur.offset_code)}) · ภาษีในเอกสารไม่เปลี่ยน</p></div>
      <label class="fm-field fm-field-full"><span>เหตุผล *</span><textarea name="reason" rows="2" maxlength="500" required placeholder="เช่น ลงรหัสผิด ค่าไฟต้องเป็นค่าโทรศัพท์"></textarea></label>
      <div class="fm-form-actions fm-field-full"><button type="button" class="fm-btn fm-btn-light" data-close>ยกเลิก</button><button class="fm-btn fm-btn-primary">${owner ? 'บันทึกการแก้ไข' : 'ส่งคำขอให้ Owner อนุมัติ'}</button></div></form>`, { wide: true });
    const f = m.el.querySelector('#faForm'), rows = f.querySelector('[data-rows]');
    const total = () => { f.querySelector('[data-total]').textContent = baht(r2([...rows.querySelectorAll('[name=amt]')].reduce((a, i) => a + Number(i.value || 0), 0))); };
    f.addEventListener('input', total);
    f.unit.onchange = () => { f.querySelector('[data-dept]').hidden = f.unit.value !== '@bo'; };
    f.querySelector('[data-add]').onclick = () => { rows.insertAdjacentHTML('beforeend', row('', null)); };
    rows.onclick = e => { if (e.target.closest('[data-del]') && rows.children.length > 1) { e.target.closest('.fa-row').remove(); total(); } };
    f.onsubmit = async e => {
      e.preventDefault();
      const lines = [...rows.querySelectorAll('.fa-row')].map(x => ({ account_code: x.querySelector('[name=code]').value, amount: Number(x.querySelector('[name=amt]').value) }));
      const bo = f.unit.value === '@bo';
      if (bo && !f.dept.value) { F.toast('Back Office ต้องเลือกแผนก', 'bad'); return; }
      const changes = { date: f.date.value, lines, ...(bo ? { back_office: true, department_no: f.dept.value } : { branch_code: f.unit.value }) };
      const x = await run(f.querySelector('.fm-btn-primary'), () => api.post('adjust.request', { document_id: d.id, kind: 'edit', reason: f.reason.value.trim(), changes }),
        y => y.status === 'approved' ? 'แก้ไขแล้ว · ลงรายการปรับปรุงในเดือนเดิม' : 'ส่งคำขอแล้ว — รอ Owner อนุมัติ');
      if (x) { m.close(); done(); }
    };
  }

  /** แผงในหน้าเอกสาร / หน้าเบิก–เคลียร์ */
  async function mount(el, d) {
    if (!d || !['expense', 'bill', 'payment_voucher'].includes(d.document_type) || !['posted', 'reversed'].includes(d.status)) return;
    let r;
    try { r = await api.get('adjust.list', { document_id: d.id }); } catch (_) { return; }
    const pending = r.items.some(x => x.status === 'pending');
    if (!r.items.length && !(r.can.request && r.current)) return;
    const owner = r.can.decide, me = F.session && F.session.actor && F.session.actor.ref;
    const box = document.createElement('section'); box.className = 'fm-panel fa-panel'; box.dataset.fa = 'panel';
    const btns = r.can.request && r.current && !pending
      ? `<div class="fa-acts"><button class="fm-btn fm-btn-light" data-fa="edit">✎ ${owner ? 'แก้ไขรายการ' : 'ขอแก้ไขรายการ'}</button><button class="fm-btn fm-btn-ghost ff-rej" data-fa="delete">🗑 ${owner ? 'ลบรายการ' : 'ขอลบรายการ'}</button></div>
         <p class="fa-note">${owner ? 'Owner ทำได้ทันที' : 'ส่งให้ Owner อนุมัติก่อน'} · ลงในเดือนเดิมของรายการ · งบกำไรขาดทุนแสดงแถว "ปรับปรุง" พร้อมเหตุผล (รายการเดิมยังแสดง)</p>` : '';
    box.innerHTML = `<div class="fm-panel-head"><h2>ลบ / แก้ไขรายการ</h2></div>${btns}${r.items.map(x => itemHtml({ ...x, document_id: d.id }, r.can, me)).join('')}`;
    const old = el.querySelector('[data-fa="panel"]'); if (old) old.remove();
    el.appendChild(box);
    const done = () => F.reload();
    box.onclick = async e => {
      const b = e.target.closest('[data-fa]'); if (!b || b === box) return;
      const a = b.dataset.fa;
      if (a === 'edit') return editForm(d, r, owner, done);
      if (a === 'delete') {
        const n = await F.ask(owner ? 'ลบรายการ ' + d.document_number : 'ขอลบรายการ ' + d.document_number,
          'ลบ = ถือว่ารายการนี้ไม่เคยเกิดขึ้น ทั้งค่าใช้จ่ายและการจ่ายเงิน (กลับรายการในเดือนเดิม · ไม่ลบข้อมูลจริง ย้อนดูได้) — ถ้าจ่ายเงินไปจริงแต่บันทึกผิด ให้ใช้ "แก้ไข" แทน' + (owner ? '' : '<br>คำขอจะส่งให้ Owner อนุมัติ'),
          { input: true, required: true, label: 'เหตุผล', danger: true, ok: owner ? 'ลบรายการ' : 'ส่งคำขอลบ' });
        if (!n) return;
        if (await run(b, () => api.post('adjust.request', { document_id: d.id, kind: 'delete', reason: n }), x => x.status === 'approved' ? 'ลบรายการแล้ว (กลับรายการ ' + x.journals + ' รายการ)' : 'ส่งคำขอลบแล้ว — รอ Owner อนุมัติ')) done();
        return;
      }
      await decide(b, b.dataset.id, done);
    };
  }

  /** หน้า "รออนุมัติ": คำขอลบ/แก้ไขที่รอ Owner */
  async function queue(el) {
    let r;
    try { r = await api.get('adjust.list'); } catch (_) { return; }
    if (!r.items.length) return;
    const me = F.session && F.session.actor && F.session.actor.ref;
    const box = document.createElement('section'); box.className = 'fm-panel fa-panel'; box.dataset.fa = 'queue';
    box.innerHTML = `<div class="fm-panel-head"><div><h2>ขอลบ / แก้ไขรายการค่าใช้จ่าย <span class="fm-badge warn">${r.items.length}</span></h2></div></div>${r.items.map(x => itemHtml(x, r.can, me)).join('')}`;
    const head = el.querySelector('.fm-page-head');
    if (head && head.nextSibling) el.insertBefore(box, head.nextSibling); else el.appendChild(box);
    box.onclick = e => { const b = e.target.closest('[data-fa][data-id]'); if (b) decide(b, b.dataset.id, () => F.reload()); };
  }

  F.adjust = { mount, queue, itemHtml };
})();
