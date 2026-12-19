// Finance: เบิก–เคลียร์ค่าใช้จ่าย — หน้าเดียวจบตามแผนภาพ
// ขอเบิก → Owner อนุมัติ → จ่ายเงิน + เคลียร์ (ใช้จริง/เงินคืน) → Owner ตรวจเคลียร์ → ผู้ตรวจสุดท้าย → ปิดงาน (ลงบัญชี + รายงาน)
// ทุกขั้นส่งกลับให้ผู้เบิกแก้ได้ · ผู้ใช้แต่ละคนเห็นเฉพาะปุ่มที่ทำได้ตอนนี้ (API ตรวจสิทธิ์ซ้ำทุกครั้ง)
(function () {
  const F = window.FIN;
  if (!F) return;
  const { api, esc, baht, money, thDate, thDateTime, run, table } = F;

  const STEPS = [
    ['draft', 'ขอเบิก', 'กรอก + แนบเอกสาร'],
    ['request_review', 'Owner อนุมัติ', 'อนุมัติวงเงิน'],
    ['to_clear', 'จ่ายเงิน + เคลียร์', 'สลิป ใบเสร็จ เงินคืน'],
    ['clear_review', 'Finance Controller ตรวจเคลียร์', 'ตรวจยอดจริง · เอกสาร'],
    ['verify', 'Owner ปิดงาน', 'อนุมัติ · ลงบัญชี'],
    ['closed', 'ปิดงาน', 'ลงบัญชีอัตโนมัติ'],
  ];
  const STAGE = {
    draft: ['ร่าง · รอส่งขออนุมัติ', 'n'], request_review: ['รอ Owner อนุมัติ', 'warn'], to_clear: ['รอจ่ายเงิน / เคลียร์', 'info'],
    clear_review: ['รอ Finance Controller ตรวจเคลียร์', 'warn'], verify: ['รอ Owner ปิดงาน', 'warn'], closed: ['ปิดงานแล้ว', 'ok'], cancelled: ['ยกเลิก', 'mute'],
  };
  const TODO = { draft: 'แก้ไข / ส่งขออนุมัติ', request_review: 'อนุมัติคำขอ', to_clear: 'บันทึกจ่ายเงิน + เคลียร์', clear_review: 'ตรวจเคลียร์', verify: 'ปิดงาน (อนุมัติ + ลงบัญชี)' };
  const WAIT = { draft: 'ผู้เบิกส่งขออนุมัติ', request_review: 'Owner อนุมัติคำขอ', to_clear: 'ผู้เบิกบันทึกจ่ายเงินและเคลียร์', clear_review: 'Finance Controller ตรวจเคลียร์', verify: 'Owner ปิดงาน' };
  const RETURNED = { owner_request: 'ส่งคำขอกลับ', owner_clear: 'ส่งเคลียร์กลับ (ขั้นตรวจเคลียร์)', verifier: 'Owner ส่งกลับ (ขั้นปิดงาน)' };
  const FILE = {
    quotation: 'ใบเสนอราคา', supporting: 'เอกสารประกอบ', meeting: 'เอกสารประกอบประชุม', receipt_invoice: 'ใบเสร็จ / ใบแจ้งหนี้', tax_invoice: 'ใบกำกับภาษี',
    payment_evidence: 'หลักฐานการจ่าย (สลิป)', refund_evidence: 'หลักฐานคืนเงิน', wht_document: 'หนังสือรับรองหัก ณ ที่จ่าย',
  };
  const REQ_FILES = ['quotation', 'supporting', 'meeting', 'receipt_invoice', 'tax_invoice'];   // meeting = เอกสารประกอบประชุม (คำขอเดินทาง · 17 ธ.ค. 2569)
  const CLR_FILES = ['payment_evidence', 'receipt_invoice', 'tax_invoice', 'wht_document', 'refund_evidence', 'supporting'];
  const EVENT = {
    'document:submitted': 'ส่งขออนุมัติ', 'document:director_endorsed': 'Finance Controller เห็นชอบ', 'document:recalled': 'ผู้เบิกเรียกคืนมาแก้', 'expense_clearance:recalled': 'ผู้เบิกเรียกคืนเคลียร์มาแก้', 'document:approved': 'Owner อนุมัติคำขอ', 'document:returned': 'Owner ส่งคำขอกลับ', 'document:cancelled': 'ยกเลิกคำขอ', 'document:rejected': 'ไม่อนุมัติ', 'expense_clearance:rejected': 'ไม่อนุมัติการเคลียร์',
    'document:reversed': 'กลับรายการบัญชี', 'expense_clearance:submitted': 'ส่งเคลียร์', 'expense_clearance:owner_approved': 'ตรวจเคลียร์ผ่าน',
    'expense_clearance:returned': 'ส่งเคลียร์กลับ (ขั้นตรวจเคลียร์)', 'expense_clearance:verifier_returned': 'Owner ส่งกลับ (ขั้นปิดงาน)',
    'expense_clearance:resubmitted_to_verifier': 'แก้ไขแล้ว ส่งกลับไปผู้ตรวจ', 'expense_clearance:verified': 'Owner ปิดงาน ลงบัญชีแล้ว',
  };
  const ACCEPT = '.pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp';
  const role = () => (F.session && F.session.actor && F.session.actor.role) || '';
  const stepIdx = st => st === 'closed' ? 5 : STEPS.findIndex(s => s[0] === st);
  // ลำดับ (16 ธ.ค. 2569): คำขอ → Owner · เคลียร์ → Finance Controller ตรวจ → Owner ปิดงาน · ไม่มี Controller ในระบบ = Owner ทุกขั้น
  const dirWait = () => false;   // 16 ธ.ค. 2569: คำขอไป Owner โดยตรง (ไม่มีขั้น Finance Controller เห็นชอบ)
  const noDir = it => it && it.has_director === false;
  const stageBadge = (st, it) => { const x = it && it.rejected ? ['ไม่อนุมัติ', 'bad'] : dirWait(st, it) ? ['รอ Finance Controller เห็นชอบ', 'warn'] : noDir(it) && st === 'clear_review' ? ['รอ Owner ตรวจเคลียร์', 'warn'] : STAGE[st] || [st, 'n']; return `<span class="fm-badge ${x[1]}">${esc(x[0])}</span>`; };
  const kb = n => Math.max(1, Math.round(Number(n || 0) / 1024)) + ' KB';
  let tab = 'todo';

  function stepper(stage, returned, it) {
    const idx = stepIdx(stage);
    // ไม่มี Controller คนอื่นตรวจได้ (ไม่มีในระบบ / ผู้เบิกเป็น Finance Controller เอง) → ขั้น 4 = Owner ตรวจแทน (17 ธ.ค. 2569)
    const steps = noDir(it) ? STEPS.map(s => s[0] === 'clear_review' ? [s[0], 'Owner ตรวจเคลียร์', 'แทน Finance Controller · ตรวจยอด · เอกสาร'] : s) : STEPS;
    return `<ol class="ff-stepper" aria-label="ขั้นตอน">${steps.map((s, i) => {
      const cls = stage === 'closed' || i < idx ? 'done' : i === idx ? (returned ? 'now back' : 'now') : '';
      return `<li class="ff-step ${cls}"${i === idx ? ' aria-current="step"' : ''}><i>${stage === 'closed' || i < idx ? '✓' : i + 1}</i><b>${esc(s[1])}</b><small>${esc(s[2])}</small></li>`;
    }).join('')}</ol>`;
  }
  const dots = (stage, returned) => { const idx = stepIdx(stage); return `<div class="ff-dots">${STEPS.map((_, i) => `<span class="${stage === 'closed' || i < idx ? 'on' : i === idx ? (returned ? 'back' : 'on') : ''}"></span>`).join('')}</div>`; };

  async function openFile(btn, id) {
    const tabw = window.open('about:blank', '_blank');
    const r = await run(btn, () => api.get('expense-clearance-file-url', { file_id: id }));
    if (r && r.url) { if (tabw) tabw.location.href = r.url; else window.location.href = r.url; } else if (tabw) tabw.close();
  }
  async function uploadMany(action, fields, files, btn) {
    let n = 0;
    for (const f of files) {
      if (f.size > 20 * 1024 * 1024) { F.toast(f.name + ': ไฟล์ใหญ่เกิน 20 MB', 'bad'); continue; }
      const ok = await run(btn, () => F.upload(action, fields, f));
      if (ok) n++;
    }
    if (n) F.toast('แนบแล้ว ' + n + ' ไฟล์', 'ok');
    return n;
  }
  const uploader = (key, cats, hint) => `<div class="ff-up" data-up="${key}"><select aria-label="ประเภทเอกสาร">${cats.map(c => `<option value="${c}">${esc(FILE[c])}</option>`).join('')}</select>
    <label class="fm-btn fm-btn-light">＋ แนบไฟล์<input type="file" multiple accept="${ACCEPT}"></label>${hint ? `<small class="fm-muted">${hint}</small>` : ''}</div>`;

  // ---------- รายการ ----------
  async function list(el) {
    const canNew = F.can('request');
    el.innerHTML = F.head('EXPENSE', 'ค่าใช้จ่าย', 'ขอเบิก → Owner อนุมัติ → จ่ายเงิน + เคลียร์ → Finance Controller ตรวจเคลียร์ → Owner ปิดงาน (ลงบัญชีให้อัตโนมัติ → P&L)',
      (F.can('write') ? '<button class="fm-btn fm-btn-light" data-go="#expense/new">＋ บิลผู้ขาย</button> ' : '') + (canNew ? '<button class="fm-btn fm-btn-light" data-go="#expflow/travel">✈ ขออนุมัติเดินทาง</button> <button class="fm-btn fm-btn-primary" data-go="#expflow/new">＋ ขอเบิกใหม่</button>' : '')) +
      `<div class="fm-tabs" id="ffTabs"></div><div class="fm-toolbar"><input type="search" id="ffQ" placeholder="ค้นหา รายการ / เลขที่ / ผู้เบิก / ร้าน" style="flex:1;min-width:200px"></div><div id="ffList">${F.loading()}</div>`;
    let data = null;
    const draw = () => {
      const c = data.counts || {};
      const open = ['draft', 'request_review', 'to_clear', 'clear_review', 'verify'].reduce((a, k) => a + (c[k] || 0), 0);
      // ค้างจ่าย (Owner · ฝ่ายบัญชี) แทนเมนู รายจ่าย / เจ้าหนี้ เดิม (14 ธ.ค. 2569)
      F.$('#ffTabs', el).innerHTML = [['todo', 'ต้องทำ', c.todo], ['open', 'กำลังดำเนินการ', open], ['closed', 'ปิดแล้ว', c.closed], ['all', 'ทั้งหมด', null], ...(F.can('write') ? [['ap', 'ค้างจ่าย', data.ap ? data.ap.length : null]] : [])]
        .map(([k, t, n]) => `<button data-tab="${k}" class="${k === tab ? 'on' : ''}">${t}${n != null ? ' (' + n + ')' : ''}</button>`).join('');
      if (tab === 'ap') { F.$('#ffList', el).innerHTML = apView(data.ap || []); return; }
      const items = data.items || [];
      F.$('#ffList', el).innerHTML = items.length ? `<div class="ff-list">${items.map(it => `<a class="ff-item" href="#expflow/${esc(it.id)}">
          <div class="ff-item-main"><b>${esc(it.title || 'คำขอเบิก')}</b>${F.travel ? F.travel.tag(it) : ''}<small>${esc(it.document_number)}${' · ' + esc(F.branch(it.branch_code, it.department))} · ${esc(thDate(it.document_date))}${it.payee ? ' · ' + esc(it.payee) : ''} · ผู้เบิก ${esc(it.created_by_name || '')}</small></div>
          <div class="ff-item-side"><b>${baht(it.clearance && it.stage === 'closed' ? it.clearance.expense : it.amount)}</b>${stageBadge(it.stage, it)}</div>
          ${it.stage !== 'cancelled' ? dots(it.stage, it.returned) : ''}
          ${it.returned ? `<div class="ff-flag">${esc(RETURNED[it.returned])}${it.return_note ? ': ' + esc(it.return_note) : ''}</div>` : ''}
          ${it.my_action ? `<div class="ff-todo">→ ต้องทำ: ${esc(it.returned ? 'แก้ไขแล้วส่งใหม่' : dirWait(it.stage, it) && role() === 'verifier' ? 'เห็นชอบคำขอ' : TODO[it.stage] || '')}</div>` : ''}
        </a>`).join('')}</div>`
        : `<div class="fm-panel"><div class="fm-empty"><b>${tab === 'todo' ? 'ไม่มีงานที่ต้องทำ 🎉' : 'ยังไม่มีรายการ'}</b><small>${canNew ? 'กด "＋ ขอเบิกใหม่" เพื่อเริ่ม' : 'รายการที่ต้องตรวจจะขึ้นที่นี่'}</small></div></div>`;
    };
    const load = async () => {
      F.$('#ffList', el).innerHTML = F.loading();
      const q = F.$('#ffQ', el).value.trim();
      const [d, ap] = await Promise.all([api.get('expense-flow', { tab: tab === 'ap' ? 'all' : tab, q }),
        F.can('write') ? api.get('documents', { kind: 'expense', status: 'posted', q, limit: 200 }).then(r => (r.items || []).filter(x => Number(x.grand_total) - Number(x.paid_total || 0) > 0.004)).catch(() => []) : Promise.resolve(null)]);
      data = { ...d, ap };
      draw();
    };
    /** แท็บค้างจ่าย: เอกสารรายจ่ายที่ลงบัญชีแล้วแต่ยังจ่ายไม่ครบ (บิลผู้ขาย · ใบเบิกที่ยังไม่โอน) */
    const apView = rows => rows.length ? `<section class="fm-panel">${table([
        { h: 'วันที่', f: x => thDate(x.document_date) },
        { h: 'เลขที่', f: x => `<b>${esc(x.document_number)}</b><span class="sub">${esc(F.L.docType[x.document_type] || '')} · ${esc(F.branch(x.branch_eff != null ? x.branch_eff : x.branch_code, x.department))}</span>` },
        { h: 'จ่ายให้', f: x => esc(x.partner_name || x.reference || '–') },
        { h: 'ยอดรวม', num: 1, f: x => money(x.grand_total) },
        { h: 'ค้างจ่าย', num: 1, f: x => `<b>${money(Number(x.grand_total) - Number(x.paid_total || 0))}</b>` },
        { h: '', cls: 'acts', f: x => `<button class="fm-btn fm-btn-sm" data-go="#document/${esc(x.id)}">เปิด / บันทึกจ่าย</button>` },
      ], rows)}<p class="sub" style="margin:10px 0 0">รวมค้างจ่าย ${money(rows.reduce((a, x) => a + Number(x.grand_total) - Number(x.paid_total || 0), 0))} บาท · ${rows.length} รายการ</p></section>`
      : '<div class="fm-panel"><div class="fm-empty"><b>ไม่มียอดค้างจ่าย</b><small>เอกสารที่ลงบัญชีแล้วจ่ายครบทุกใบ</small></div></div>';
    el.addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) { tab = b.dataset.tab; load().catch(err => { F.$('#ffList', el).innerHTML = F.errorBox(err.message); }); } });
    let t; F.$('#ffQ', el).addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => load().catch(() => {}), 300); });
    await load();
  }

  // ---------- ขอเบิก (ฟอร์มง่าย 1 รายการ) ----------
  async function requestForm(el, id, travelPreset) {
    if (!F.can('request')) { el.innerHTML = F.errorBox('บทบาทของคุณขอเบิกไม่ได้'); return; }
    const vatReg = !!(F.session.company && F.session.company.vatRegistered);
    const [accounts, item] = await Promise.all([F.accounts().catch(() => []), id ? api.get('expense-flow-item', { id }) : null]);
    const d = item && item.document, l0 = item && item.lines[0];
    if (item && (item.lines.length > 1 || !item.actions.edit_request)) { F.nav('#document/edit:' + id); return; }
    const gross = l0 ? Number(l0.line_total) + Number(l0.vat_amount || 0) : '';
    const accOpts = F.codeOpts(accounts, ['expense'], l0 && l0.account_code);   // รหัสรายจ่ายกลาง ต้องเลือก (12 ธ.ค. 2569)
    const vat0 = l0 ? Number(l0.vat_rate) > 0 : false, wht0 = l0 ? Number(l0.wht_rate || 0) : 0;
    el.innerHTML = F.head('EXPENSE REQUEST', id ? 'แก้ไขคำขอ ' + d.document_number : 'ขอเบิกค่าใช้จ่าย', 'กรอกข้อมูล แนบใบเสนอราคา/เอกสารประกอบ แล้วกด "ส่งขออนุมัติ"',
      `<button class="fm-btn fm-btn-light" data-go="${id ? '#expflow/' + esc(id) : '#expflow'}">← กลับ</button>`) +
      `<form class="fm-panel" id="ffReq" autocomplete="off">
        <div class="fm-notice" style="margin:0 0 12px"><span>#</span><div><b>เลขที่เอกสาร: ${id ? esc(d.document_number) : 'ออกให้อัตโนมัติเมื่อบันทึก'}</b><small>${id ? esc(F.branch(d.branch_code, d.department)) : 'ขึ้นต้น EXP- ตามเดือน · บันทึกแล้วจะแสดงเลขที่ให้ทันที'}</small></div></div>
        <div class="fm-form-grid">
          <label class="fm-field fm-field-full"><span>ซื้อ / จ่ายค่าอะไร *</span><input name="description" required maxlength="300" placeholder="เช่น ซื้อแก้วกาแฟ 500 ใบ" value="${esc(l0 ? l0.description : '')}"></label>
          <label class="fm-field"><span>จำนวนเงินที่ขอเบิก (บาท) *</span><input name="amount" type="number" inputmode="decimal" min="0.01" step="0.01" required value="${esc(gross)}"></label>
          <label class="fm-field"><span>วันที่</span><input name="document_date" type="date" required value="${esc(d ? F.d10(d.document_date) : F.today())}"></label>
          <label class="fm-field"><span>จ่ายให้ (ร้าน / ผู้รับเงิน)</span><input name="reference" maxlength="120" value="${esc(d ? d.reference || '' : '')}"></label>
          <label class="fm-field"><span>หมวดค่าใช้จ่าย *</span><select name="account_code" required>${accOpts}</select></label>
          ${window.finBranchOpts ? `<label class="fm-field"><span>สาขา (Location)</span><select name="branch_code">${window.finBranchOpts(d)}</select><small class="sub">ค่าเริ่มต้นคือสาขาของคุณ · บันทึกแล้วเอกสารอยู่สาขานี้ แม้ย้ายสาขาทีหลัง</small></label>` : ''}
          ${vatReg ? `<label class="fm-check fm-field-full"><input type="checkbox" name="vat" ${vat0 ? 'checked' : ''}> มีใบกำกับภาษีเต็มรูป (มีชื่อและเลขผู้เสียภาษีของบริษัท) · ยอดข้างบนรวม VAT 7% แล้ว<small class="sub">ใบเสร็จธรรมดา / ใบกำกับอย่างย่อจากปั๊มหรือร้านสะดวกซื้อ ไม่ต้องติ๊ก — ยืนยันชนิดใบกำกับอีกครั้งตอนเคลียร์</small></label>` : ''}
          <label class="fm-field"><span>หัก ณ ที่จ่าย</span><select name="wht_rate">${[0, 1, 2, 3, 5, 10].map(v => `<option value="${v}" ${v === wht0 ? 'selected' : ''}>${v ? v + '%' : 'ไม่หัก'}</option>`).join('')}</select></label>
          <label class="fm-field fm-field-full"><span>หมายเหตุ</span><textarea name="notes" rows="2" maxlength="2000">${esc(d ? d.notes || '' : '')}</textarea></label>
          <p class="fm-muted fm-field-full ff-age-note">ใบเสร็จที่ใช้เบิก/เคลียร์ ต้องมีอายุไม่เกิน 30 วัน นับจากวันที่ในใบเสร็จ</p>
        </div>
        <p class="ff-preview" id="ffPrev"></p>
        ${id ? '' : `<div class="fm-field fm-field-full"><span>แนบเอกสาร (ไม่บังคับ)</span><div class="ff-up"><select name="cat">${REQ_FILES.map(c => `<option value="${c}">${esc(FILE[c])}</option>`).join('')}</select><input type="file" name="files" multiple accept="${ACCEPT}"></div></div>`}
        <div class="fm-form-actions"><button type="button" class="fm-btn fm-btn-light" data-save="wht" title="บันทึกคำขอเป็นร่าง แล้วกรอกหนังสือรับรองหัก ณ ที่จ่าย (50 ทวิ) ต่อ">บันทึก + สร้างหนังสือหัก ณ ที่จ่าย</button><button type="button" class="fm-btn fm-btn-light" data-save="draft">บันทึกร่าง</button><button type="button" class="fm-btn fm-btn-primary" data-save="submit">ส่งขออนุมัติ</button></div>
        ${F.can('write') ? `<small class="fm-muted">หลายรายการ / เลือกผู้ขายในระบบ → <a href="#expense/new">ใช้ฟอร์มรายจ่ายแบบละเอียด</a></small>` : ''}
      </form>`;
    const form = F.$('#ffReq', el);
    if (F.travel) F.travel.mountForm(form, d, travelPreset);
    const vals = () => {
      const fd = new FormData(form), amount = Math.round(Number(fd.get('amount')) * 100) / 100, vat = vatReg && fd.get('vat') === 'on', wht = Number(fd.get('wht_rate') || 0);
      const base = vat ? Math.round(amount * 100 / 107 * 100) / 100 : amount, vatAmt = Math.round((amount - base) * 100) / 100, whtAmt = Math.round(base * wht) / 100;
      return { fd, amount, vat, wht, base, vatAmt, whtAmt, net: Math.round((base + vatAmt - whtAmt) * 100) / 100 };
    };
    const prev = () => { const v = vals(); F.$('#ffPrev', el).textContent = v.amount > 0 ? `ยอดขอเบิกสุทธิ ${baht(v.net)}` + (v.vat || v.wht ? ` (ก่อน VAT ${money(v.base)}${v.vat ? ' · VAT ' + money(v.vatAmt) : ''}${v.wht ? ' · หัก ณ ที่จ่าย ' + money(v.whtAmt) : ''})` : '') : ''; };
    form.addEventListener('input', prev); prev();
    // เลือกหมวดค่าใช้จ่าย → เติมอัตราหัก ณ ที่จ่ายตามที่ผูกไว้ในผังบัญชี (แก้ได้) · 14 ธ.ค. 2569
    form.account_code.addEventListener('change', () => { const a = accounts.find(x => x.account_code === form.account_code.value); if (a && a.wht_rate != null) { form.wht_rate.value = String(a.wht_rate); prev(); } });
    form.addEventListener('click', async e => {
      const b = e.target.closest('[data-save]'); if (!b) return;
      if (!form.reportValidity()) return;
      const v = vals(), submit = b.dataset.save === 'submit', wht = b.dataset.save === 'wht';
      const tv = F.travel ? F.travel.read(form) : {}, tm = F.travel ? F.travel.check(tv) : '';
      if (tm) { F.toast(tm, 'bad'); return; }
      const body = { document_type: 'expense', document_date: v.fd.get('document_date'), reference: v.fd.get('reference'), notes: v.fd.get('notes'),
        ...(form.branch_code ? { branch_code: form.branch_code.value } : {}),
        vat_rate: v.vat ? 7 : 0, vat_inclusive: v.vat, wht_rate: v.wht, ...tv,
        lines: [{ description: v.fd.get('description'), quantity: 1, unit_price: v.amount, account_code: v.fd.get('account_code') || null }] };
      const r = await run(b, async () => {
        let docId = id, docNo = id ? d.document_number : '';
        if (id) await api.post('document.update', { ...body, document_id: id });
        else { const cr = await api.post('document.create', body, { idem: F.idem() }); docId = cr.id; docNo = cr.document_number || ''; }
        const files = !id && form.querySelector('[name=files]') ? [...form.querySelector('[name=files]').files] : [];
        for (const f of files) await F.upload('expense-request.file.upload', { document_id: docId, category: v.fd.get('cat') }, f);
        if (submit) await api.post('document.submit', { document_id: docId });
        return { id: docId, no: docNo };
      }, x => (x && x.no ? 'เลขที่ ' + x.no + ' · ' : '') + (submit ? 'ส่งขออนุมัติแล้ว' : wht ? 'บันทึกคำขอแล้ว — กรอกหนังสือรับรองหัก ณ ที่จ่ายต่อ' : 'บันทึกร่างแล้ว'));
      if (r) { F.refreshBadges(); F.nav(wht ? '#wht50/new:' + r.id : '#expflow/' + r.id); }
    });
  }

  // ---------- รายละเอียด + ปุ่มตามขั้น ----------
  async function detail(el, id) {
    const [r] = await Promise.all([api.get('expense-flow-item', { id }), F.receipts ? null : F.load('receipts').catch(() => null)]);   // ใบเสร็จหลายใบ (fin-receipts.js)
    const { item: it, document: d, clearance: c, files, events, actions: a } = r;
    const wht = r.wht || [], whtOn = wht.filter(w => w.status === 'active');
    const reqFiles = files.filter(f => f.stage === 'request'), clrFiles = files.filter(f => f.stage === 'clearance');
    const evidence = clrFiles.filter(f => f.file_category === 'payment_evidence').length;
    const canDelReq = a.edit_request, canDelClr = a.clear && c && ['draft', 'returned'].includes(c.status);
    const fileList = (arr, canDel) => arr.length ? `<div class="ff-files">${arr.map(f => `<div class="ff-file"><div><b>${esc(FILE[f.file_category] || f.file_category)}</b><small>${esc(f.original_name)} · ${kb(f.size_bytes)}</small></div>
        <button type="button" class="fm-btn fm-btn-sm fm-btn-light" data-open="${esc(f.id)}">เปิด</button>${canDel ? `<button type="button" class="fm-btn fm-btn-sm fm-btn-ghost" data-del="${esc(f.id)}" aria-label="ลบไฟล์">ลบ</button>` : ''}</div>`).join('')}</div>`
      : '<p class="fm-muted" style="margin:0">ยังไม่มีไฟล์</p>';

    // กล่อง "สิ่งที่ต้องทำตอนนี้"
    let act = '';
    const amount = Number(d.grand_total);
    if (a.submit_request) act = `<section class="fm-panel ff-act"><h2>ขั้นที่ 1 · ตรวจรายละเอียด แนบเอกสาร แล้วส่งขออนุมัติ</h2><p>Owner จะได้รับคำขอทันที</p>
        ${uploader('req', REQ_FILES)}<div class="ff-btns" style="margin-top:12px"><button class="fm-btn fm-btn-primary" data-do="submit-request">ส่งขออนุมัติ</button>
        <button class="fm-btn fm-btn-light" data-go="#expflow/edit:${esc(d.id)}">แก้ไขคำขอ</button><button class="fm-btn fm-btn-ghost" data-do="void">ยกเลิกคำขอ</button></div></section>`;
    else if (a.endorse_request) act = `<section class="fm-panel ff-act"><h2>เห็นชอบคำขอเบิก ${baht(amount)}</h2><p>Finance Controller ตรวจรายละเอียดและเอกสาร · เห็นชอบแล้วส่งต่อให้ Owner อนุมัติวงเงิน</p>
        <div class="ff-btns"><button class="fm-btn fm-btn-primary" data-do="endorse-request">เห็นชอบ ส่ง Owner</button><button class="fm-btn fm-btn-light" data-do="return-request">ส่งกลับให้แก้</button>${a.reject_request ? '<button class="fm-btn fm-btn-ghost ff-rej" data-do="reject-request">ไม่อนุมัติ</button>' : ''}</div></section>`;
    else if (a.approve_request || a.return_request) act = `<section class="fm-panel ff-act"><h2>อนุมัติคำขอเบิก ${baht(amount)}</h2><p>อนุมัติ = ให้ผู้เบิกจ่ายเงินได้ไม่เกินวงเงินนี้ (ยังไม่ลงบัญชีจนกว่าจะเคลียร์และปิดงาน)${dirWait('request_review', it) ? ' · <b>Finance Controller ยังไม่เห็นชอบ</b> — Owner อนุมัติแทนได้' : it.endorsed ? ' · Finance Controller เห็นชอบแล้ว' : ''}</p>
        <div class="ff-btns">${a.approve_request ? '<button class="fm-btn fm-btn-primary" data-do="approve-request">อนุมัติวงเงิน</button>' : ''}<button class="fm-btn fm-btn-light" data-do="return-request">ส่งกลับให้แก้</button>${a.reject_request ? '<button class="fm-btn fm-btn-ghost ff-rej" data-do="reject-request">ไม่อนุมัติ</button>' : ''}</div></section>`;
    else if (a.clear) act = clearForm(d, c, r.pay_accounts, evidence, clrFiles);
    else if (a.approve_clearance || a.return_clearance) act = `<section class="fm-panel ff-act"><h2>ตรวจเคลียร์</h2><p>ตรวจยอดจ่ายจริง ใบเสร็จ และเงินคืน แล้วอนุมัติ หรือส่งกลับให้แก้</p>${sumBox(c)}${taxInvReview(d, a)}
        <div class="ff-btns">${a.approve_clearance ? '<button class="fm-btn fm-btn-primary" data-do="approve-clearance">อนุมัติเคลียร์</button>' : ''}<button class="fm-btn fm-btn-light" data-do="return-clearance">ส่งกลับให้แก้</button>${a.reject_clearance ? '<button class="fm-btn fm-btn-ghost ff-rej" data-do="reject-clearance">ไม่อนุมัติ</button>' : ''}</div></section>`;
    else if (a.verify) act = `<section class="fm-panel ff-act"><h2>Owner ปิดงาน</h2><p>ยืนยันแล้วระบบจะปิดงาน ลงบัญชี และอัปเดตรายงาน/แดชบอร์ดให้ทันที</p>${sumBox(c)}${taxInvReview(d, a)}
        <ul class="ff-check"><li class="${reqFiles.length ? 'ok' : 'no'}">เอกสารตอนขอเบิก ${reqFiles.length} ไฟล์</li><li class="${evidence ? 'ok' : 'no'}">หลักฐานการจ่ายเงิน ${evidence} ไฟล์</li>
        <li class="${clrFiles.some(f => ['receipt_invoice', 'tax_invoice'].includes(f.file_category)) ? 'ok' : 'no'}">ใบเสร็จ / ใบกำกับภาษี</li>${Number(d.vat_total) > 0 ? `<li class="${d.tax_invoice_type && (d.tax_invoice_type !== 'full' || d.partner_tax_id) ? 'ok' : 'no'}">ระบุชนิดใบกำกับภาษีแล้ว${d.tax_invoice_type ? ' · ' + esc(TI_LABEL[d.tax_invoice_type]) : ' (ยังไม่ระบุ — ปิดงานไม่ได้)'}</li>` : ''}${Number(d.wht_total) > 0 || whtOn.length ? `<li class="${whtOn.length ? 'ok' : 'no'}">หนังสือรับรองหัก ณ ที่จ่าย (50 ทวิ) ${whtOn.length} ฉบับ</li>` : ''}${Number(c.refund_amount) > 0 ? `<li class="${clrFiles.some(f => f.file_category === 'refund_evidence') ? 'ok' : 'no'}">หลักฐานคืนเงิน ${baht(c.refund_amount)}</li>` : ''}</ul>
        <label class="fm-check"><input type="checkbox" id="ffConfirm"> ตรวจเอกสารและหลักฐานทั้งหมดแล้ว ครบถ้วนและถูกต้อง</label>
        <div class="ff-btns" style="margin-top:12px"><button class="fm-btn fm-btn-primary" data-do="verify">ยืนยัน ปิดงาน</button><button class="fm-btn fm-btn-light" data-do="verifier-return">ส่งกลับให้แก้</button>${a.reject_clearance ? '<button class="fm-btn fm-btn-ghost ff-rej" data-do="reject-clearance">ไม่อนุมัติ</button>' : ''}</div></section>`;
    else if (it.stage === 'closed') act = `<div class="fm-notice"><span>✓</span><div><b>ปิดงานแล้ว${c && c.journal_number ? ' · ลงบัญชี ' + esc(c.journal_number) : ''}</b><small>${c ? 'ค่าใช้จ่ายจริง ' + baht(c.actual_expense_amount) + (Number(c.refund_amount) > 0 ? ' · คืนเงิน ' + baht(c.refund_amount) : '') + ' · ' : ''}รายงานและแดชบอร์ดอัปเดตแล้ว
        ${c && c.journal_entry_id && !['manager', 'staff'].includes(role()) ? ` · <a href="#journal/${esc(c.journal_entry_id)}">ดูรายการบัญชี</a>` : ''}</small></div></div>`;
    else if (it.rejected) act = `<div class="fm-notice bad"><span>✕</span><div><b>ไม่อนุมัติ — ปิดเรื่องแล้ว</b><small>${esc(it.reject_note || '')}${c && Number(c.actual_paid_amount) > 0 ? ' · ถ้าใช้เงินบริษัทจ่ายไปแล้ว ผู้เบิกต้องคืนเงิน ' + baht(c.actual_paid_amount) + ' ให้บริษัท (รายการนี้ไม่ลงบัญชี)' : ''} · ถ้ายังต้องเบิก ให้ทำคำขอใหม่</small></div></div>`;
    else if (it.stage !== 'cancelled') act = `<div class="fm-notice warn"><span>⏳</span><div><b>รอ ${esc(dirWait(it.stage, it) ? 'Finance Controller เห็นชอบคำขอ' : noDir(it) && it.stage === 'clear_review' ? 'Owner ตรวจเคลียร์' : WAIT[it.stage] || '')}</b><small>${a.attach_request ? 'แนบเอกสารเพิ่มได้ด้านล่าง' : 'ระบบจะขึ้นในรายการ "ต้องทำ" ของผู้รับผิดชอบ'}</small></div></div>` +
      (a.attach_request && it.stage === 'request_review' ? `<section class="fm-panel">${uploader('req', REQ_FILES)}</section>` : '');
    // เรียกคืน (16 ธ.ค. 2569): ผู้เบิกดึงกลับมาแก้เอง ไม่ต้องรอส่งกลับ/ไม่อนุมัติ
    if (a.recall_request || a.recall_clearance) act += `<section class="fm-panel ff-recall"><p style="margin:0 0 8px">กรอกไม่ครบหรือแนบเอกสารผิด? เรียกคืนมาแก้เองได้ก่อน${a.recall_request ? ' Owner อนุมัติ' : ' Finance Controller ตรวจ'}</p>
        <div class="ff-btns"><button class="fm-btn fm-btn-light" data-do="${a.recall_request ? 'recall-request' : 'recall-clearance'}">↩ เรียกคืนมาแก้ไข</button></div></section>`;
    if (!a.clear && !a.approve_clearance && !a.return_clearance && !a.verify && a.tax_invoice_edit) act += `<section class="fm-panel">${taxInvReview(d, a)}</section>`;
    const block = a.self_blocked || a.sod_blocked;

    el.innerHTML = F.head(d.document_number, it.title || 'คำขอเบิก', `${esc(F.branch(d.branch_code, d.department))} · ผู้เบิก ${esc(d.created_by_name)} · ${esc(thDate(d.document_date))}${it.payee ? ' · จ่ายให้ ' + esc(it.payee) : ''}`,
      '<button class="fm-btn fm-btn-light" data-go="#expflow">← รายการเบิก</button>') +
      (it.stage === 'cancelled' ? '' : stepper(it.stage, it.returned, it)) +
      (it.returned ? `<div class="fm-notice bad"><span>↩</span><div><b>${esc(RETURNED[it.returned])}</b><small>${esc(it.return_note || '')} — แก้ไขแล้วส่งใหม่</small></div></div>` : '') +
      (block ? `<div class="fm-notice"><span>ⓘ</span><div><b>${esc(block)}</b></div></div>` : '') + act +
      `<div class="fm-grid2">
        <section class="fm-panel"><div class="fm-panel-head"><h2>คำขอเบิก</h2>${stageBadge(it.stage, it)}</div>${F.travel ? F.travel.card(d) : ''}
          <dl class="fm-dl"><dt>เลขที่เอกสาร</dt><dd><b>${esc(d.document_number || '–')}</b></dd><dt>สาขา</dt><dd>${esc(F.branch(d.branch_code, d.department))}</dd><dt>ยอดที่อนุมัติ/ขอเบิก</dt><dd><b>${baht(amount)}</b></dd>
          ${Number(d.vat_total) ? `<dt>VAT</dt><dd>${baht(d.vat_total)}</dd>` : ''}${Number(d.vat_total) || d.tax_invoice_type ? `<dt>ใบกำกับภาษี</dt><dd>${taxInvText(d)}</dd>` : ''}${Number(d.wht_total) ? `<dt>หัก ณ ที่จ่าย</dt><dd>${baht(d.wht_total)}</dd>` : ''}
          <dt>รายการ</dt><dd>${r.lines.map(l => esc(l.description) + (r.lines.length > 1 ? ' · ' + baht(Number(l.line_total) + Number(l.vat_amount || 0)) : '')).join('<br>')}</dd>
          ${d.notes ? `<dt>หมายเหตุ</dt><dd>${esc(d.notes)}</dd>` : ''}${d.approved_by_name ? `<dt>อนุมัติคำขอโดย</dt><dd>${esc(d.approved_by_name)}</dd>` : ''}</dl>
          <h3 class="ff-h3">เอกสารตอนขอเบิก</h3>${fileList(reqFiles, canDelReq)}</section>
        <section class="fm-panel"><div class="fm-panel-head"><h2>การจ่ายเงิน / เคลียร์</h2></div>
          ${c ? `${sumBox(c)}<dl class="fm-dl"><dt>เลขที่เอกสาร</dt><dd><b>${esc(d.document_number || '–')}</b> · ${esc(F.branch(d.branch_code, d.department))}</dd>${c.journal_number ? `<dt>เลขที่ลงบัญชี</dt><dd>${esc(c.journal_number)}</dd>` : ''}<dt>วันที่จ่าย</dt><dd>${esc(thDate(c.payment_date))}</dd><dt>ช่องทาง</dt><dd>${esc(F.L.method[c.payment_method] || c.payment_method)}${c.payment_account_name ? ' · ' + esc(c.payment_account_code + ' ' + c.payment_account_name) : ''}</dd>
            ${c.reference_number ? `<dt>เลขอ้างอิง</dt><dd>${esc(c.reference_number)}</dd>` : ''}${c.notes ? `<dt>หมายเหตุ</dt><dd>${esc(c.notes)}</dd>` : ''}
            ${c.owner_approved_by_name ? `<dt>ตรวจเคลียร์ผ่านโดย</dt><dd>${esc(c.owner_approved_by_name)}</dd>` : ''}${c.verified_by_name ? `<dt>ปิดงาน ลงบัญชีโดย</dt><dd>${esc(c.verified_by_name)} · ${esc(thDateTime(c.verified_at))}</dd>` : ''}</dl>
            <h3 class="ff-h3">หลักฐานการจ่าย / ใบเสร็จ</h3>${fileList(clrFiles, canDelClr)}` : `<p class="fm-muted" style="margin:0">เลขที่เอกสาร <b>${esc(d.document_number || '–')}</b> · ยังไม่ได้บันทึกการจ่ายเงิน</p>`}</section>
      </div>
      ${whtPanel(d, wht, a)}
      <section class="fm-panel"><div class="fm-panel-head"><h2>ประวัติ</h2></div>${events.length ? `<ol class="ff-time">${events.map(e => `<li class="${/return/.test(e.action) ? 'bad' : ''}"><div><b>${esc(EVENT[e.entity_type + ':' + e.action] || e.action)}</b>
        <small>${esc(e.actor_name)} · ${esc(thDateTime(e.created_at))}${e.note ? ' · ' + esc(e.note) : ''}</small></div></li>`).join('')}</ol>` : '<p class="fm-muted" style="margin:0">ยังไม่มีประวัติ</p>'}</section>`;
    wire(el, r);
    mountReceipts(el, r);
    // ลบ / แก้ไขรายการที่ลงบัญชีแล้ว (19 ธ.ค. 2569 · fin-adjust.js)
    if (['posted', 'reversed'].includes(r.document.status)) F.load('adjust').then(() => F.adjust && F.adjust.mount(el, r.document)).catch(() => {});
  }

  // ใบเสร็จหลายใบ (15 ธ.ค. 2569): fin-receipts.js วางตารางใบเสร็จแทนส่วนใบกำกับใบเดียว (เอกสารที่ไม่มีหัก ณ ที่จ่าย)
  function mountReceipts(el, r) {
    if (!F.receipts) return;
    const a = r.actions, d = r.document, clr = F.$('#ffClr', el);
    const mode = a.clear ? 'clear' : a.tax_invoice_edit && (a.approve_clearance || a.verify || a.return_clearance || a.verifier_return) ? 'review' : 'view';
    F.receipts.mount(el, { r, mode, approved: Number(d.grand_total), rules: r.receipt_rules || null,
      // อายุใบเสร็จ: ผู้เบิกนับถึงวันนี้ · ผู้ตรวจนับถึงวันที่ส่งเคลียร์
      refDate: () => mode === 'clear' || !r.clearance || !r.clearance.submitted_at ? F.today() : F.d10(r.clearance.submitted_at),
      paid: clr ? () => Number(clr.actual_paid_amount.value || 0) : () => r.clearance ? Number(r.clearance.actual_paid_amount) : null,
      expense: mode === 'review' ? () => Number(r.clearance.actual_expense_amount) : null,
      paymentDate: () => clr ? clr.payment_date.value : r.clearance ? F.d10(r.clearance.payment_date) : F.today(),
      onTotal: sum => { if (!clr || !(sum > 0)) return; clr.actual_expense_amount.value = sum; clr.dispatchEvent(new Event('input')); },
      // แนบรูปใบเสร็จรายใบ: บันทึกร่าง → อัปโหลด → ผูกไฟล์กับใบนั้น → โหลดใหม่
      attach: async (i, file) => run(null, async () => {
        const v = wireVals(el, d, clr, false);
        const s = await api.post('expense-clearance.submit', v);
        const up = await F.upload('expense-clearance.file.upload', { clearance_id: s.id, category: v.receipts[i].receipt_type === 'full' ? 'tax_invoice' : 'receipt_invoice' }, file);
        v.receipts[i].file_id = up.id;
        await api.post('expense-clearance.submit', v);
        F.reload();
      }, 'แนบรูปใบเสร็จแล้ว'),
      save: (list, btn) => run(btn, () => api.post('expense-clearance.receipts', { document_id: d.id, receipts: list }), 'บันทึกรายการใบเสร็จแล้ว').then(x => x && F.reload()),
    });
  }
  function wireVals(el, d, clr, submit) {
    const fd = new FormData(clr);
    return { document_id: d.id, submit, payment_date: fd.get('payment_date'), payment_method: fd.get('payment_method'),
      payment_account_id: ['credit_card', 'other'].includes(fd.get('payment_method')) ? fd.get('payment_account_id') || null : null,
      actual_paid_amount: Number(fd.get('actual_paid_amount')), actual_expense_amount: Number(fd.get('actual_expense_amount')),
      reference_number: fd.get('reference_number'), notes: fd.get('notes'), ...(F.receipts ? F.receipts.read(el) : {}) };
  }

  // หนังสือรับรองหัก ณ ที่จ่าย (50 ทวิ) ที่ผูกกับคำขอนี้
  function whtPanel(d, wht, a) {
    if (!wht.length && !a.wht_create) return '';
    const need = Number(d.wht_total) > 0 && !wht.some(w => w.status === 'active');
    return `<section class="fm-panel" id="ffWht"><div class="fm-panel-head"><div><h2>หนังสือรับรองหัก ณ ที่จ่าย (50 ทวิ)</h2><p>${need ? 'คำขอนี้มีหัก ณ ที่จ่าย ' + baht(d.wht_total) + ' — สร้างหนังสือแล้วพิมพ์ให้ผู้รับเงิน' : 'บันทึกแล้วแนบกับคำขอนี้อัตโนมัติ · พิมพ์ 2 ฉบับ (ผู้รับเงิน / เก็บเป็นหลักฐาน)'}</p></div>
      ${a.wht_create ? `<button class="fm-btn ${need ? 'fm-btn-primary' : 'fm-btn-light'}" data-go="#wht50/new:${esc(d.id)}">＋ สร้างหนังสือหัก ณ ที่จ่าย</button>` : ''}</div>
      ${wht.length ? `<div class="ff-files">${wht.map(w => `<div class="ff-file${w.status === 'active' ? '' : ' ff-void'}"><div><b>${esc(w.cert_number)} · ${esc(({ pnd3: 'ภ.ง.ด.3', pnd53: 'ภ.ง.ด.53', pnd1a: 'ภ.ง.ด.1ก', pnd1a_special: 'ภ.ง.ด.1ก พิเศษ', pnd2: 'ภ.ง.ด.2', pnd2a: 'ภ.ง.ด.2ก', pnd3a: 'ภ.ง.ด.3ก' })[w.form_type] || w.form_type)}</b>
          <small>${esc(thDate(w.issue_date))} · จ่าย ${baht(w.total_amount)} · หักภาษี ${baht(w.total_tax)}${w.status === 'active' ? '' : ' · ยกเลิกแล้ว' + (w.void_reason ? ': ' + esc(w.void_reason) : '')}</small></div>
          ${w.status === 'active' ? `<button type="button" class="fm-btn fm-btn-sm fm-btn-primary" data-wht-print="${esc(w.id)}">พิมพ์</button><button type="button" class="fm-btn fm-btn-sm fm-btn-light" data-go="#wht50/${esc(w.id)}">ดู</button>
          ${a.wht_edit ? `<button type="button" class="fm-btn fm-btn-sm fm-btn-light" data-go="#wht50/edit:${esc(w.id)}">แก้ไข</button>` : ''}${a.wht_create ? `<button type="button" class="fm-btn fm-btn-sm fm-btn-ghost" data-wht-void="${esc(w.id)}">ยกเลิก</button>` : ''}` : ''}</div>`).join('')}</div>`
        : '<p class="fm-muted" style="margin:0">ยังไม่มีหนังสือรับรอง</p>'}</section>`;
  }

  // ใบกำกับภาษี (14 ธ.ค. 2569 · เจ้าของร้าน): เต็มรูปเท่านั้นที่ขอคืนภาษีซื้อได้ · อย่างย่อ / ไม่มี = VAT เป็นค่าใช้จ่ายเต็มจำนวน
  // บริษัทจด VAT → แสดงทุกคำขอ (ตอนขอเบิกไม่ได้ติ๊ก VAT แต่ได้ใบกำกับเต็มรูป → ระบบแยก VAT จากยอดเดิมให้) · เต็มรูปต้องกรอกผู้ขาย
  const TI_LABEL = { full: 'ใบกำกับภาษีเต็มรูป', abbreviated: 'ใบกำกับภาษีอย่างย่อ', none: 'ไม่มีใบกำกับภาษี' };
  const TI_HINT = { full: 'มีชื่อ ที่อยู่ และเลขผู้เสียภาษีของบริษัท → ขอคืนภาษีซื้อได้', abbreviated: 'ใบเสร็จจากปั๊ม / ร้านสะดวกซื้อ → ภาษีเป็นค่าใช้จ่าย', none: 'บิลเงินสด / ไม่มีใบกำกับ → ภาษีเป็นค่าใช้จ่าย' };
  const vatReg = () => !!(F.session.company && F.session.company.vatRegistered);
  const hasVat = d => Number(d.vat_total) > 0;
  const showTi = d => vatReg() || hasVat(d) || !!d.tax_invoice_type;
  const brTxt = b => !b || /^0+$/.test(b) ? 'สำนักงานใหญ่' : 'สาขา ' + b;
  function taxInvText(d) {
    if (!d.tax_invoice_type) return hasVat(d) ? '<span class="fm-badge warn">ยังไม่ระบุ</span>' : 'ยังไม่ระบุ';
    if (d.tax_invoice_type !== 'full') return esc(TI_LABEL[d.tax_invoice_type]) + (hasVat(d) ? ' · ภาษีรวมเป็นค่าใช้จ่าย' : '');
    return `${esc(TI_LABEL.full)} · เลขที่ ${esc(d.tax_invoice_no || '–')} · ${esc(thDate(d.tax_invoice_date))}` +
      (d.partner_tax_id ? `<br><small>ผู้ขาย ${esc(d.partner_name || '')} · เลขผู้เสียภาษี ${esc(d.partner_tax_id)} · ${esc(brTxt(d.partner_branch))}</small>` : '<br><span class="fm-badge warn">ยังไม่มีข้อมูลผู้ขาย</span>');
  }
  function taxInvFields(d, id) {
    if (!vatReg()) return '';
    const t = d.tax_invoice_type || (hasVat(d) ? '' : 'none');
    const gross = Number(d.subtotal) + Number(d.vat_total), br = d.partner_branch || '00000', head = /^0+$/.test(br);
    const split = hasVat(d) ? '' : `<p class="fm-muted ff-ti-split" ${t === 'full' ? '' : 'hidden'}>ตอนขอเบิกไม่ได้ระบุ VAT — ระบบจะแยก VAT ออกจากยอด ${baht(gross)} ให้ (ประมาณ ค่าใช้จ่าย ${baht(Math.round(gross * 100 / 107 * 100) / 100)} + ภาษีซื้อ ${baht(gross - Math.round(gross * 100 / 107 * 100) / 100)} · ยอดจ่ายเท่าเดิม)</p>`;
    return `<div class="ff-ti" id="${id}"><h3 class="ff-h3">ใบกำกับภาษี${hasVat(d) ? ' · VAT ' + baht(d.vat_total) : ''} <span class="fm-badge${t ? '' : ' warn'}">${t ? esc(TI_LABEL[t]) : 'ต้องเลือกก่อนส่ง'}</span></h3>
      <div class="fa-radio"><div class="wt-chips">${Object.keys(TI_LABEL).map(k => `<label class="wt-chip" title="${esc(TI_HINT[k])}"><input type="radio" name="${id}_type" value="${k}" ${t === k ? 'checked' : ''}> ${esc(TI_LABEL[k])}</label>`).join('')}</div></div>
      <p class="fm-muted ff-ti-hint">${esc(t ? TI_HINT[t] : 'เลือกตามใบที่ได้รับจริง — ใบกำกับเต็มรูปเท่านั้นที่ขอคืนภาษีได้')}</p>${split}
      <div class="ff-ti-full" ${t === 'full' ? '' : 'hidden'}>
        <div class="fm-form-grid">
          <label class="fm-field"><span>เลขที่ใบกำกับภาษี *</span><input name="${id}_no" maxlength="40" value="${esc(d.tax_invoice_no || '')}"></label>
          <label class="fm-field"><span>วันที่ใบกำกับภาษี *</span><input type="date" name="${id}_date" max="${F.today()}" value="${esc(d.tax_invoice_date ? F.d10(d.tax_invoice_date) : '')}"></label>
        </div>
        <h4 class="ff-ti-sub">ผู้ขาย (ตามที่พิมพ์ในใบกำกับภาษี)</h4>
        <div class="fm-form-grid">
          <label class="fm-field fm-field-full"><span>ชื่อบริษัท / ร้าน *</span><input name="${id}_vname" maxlength="200" placeholder="เช่น บริษัท โฮม โปรดักส์ เซ็นเตอร์ จำกัด (มหาชน)" value="${esc(d.partner_name || d.reference || '')}"></label>
          <label class="fm-field"><span>เลขประจำตัวผู้เสียภาษี (13 หลัก) *</span><input name="${id}_vtax" inputmode="numeric" maxlength="17" placeholder="0105xxxxxxxxx" value="${esc(d.partner_tax_id || '')}"></label>
          <label class="fm-field"><span>สำนักงานใหญ่ / สาขา *</span><select name="${id}_vhq"><option value="hq" ${head ? 'selected' : ''}>สำนักงานใหญ่</option><option value="br" ${head ? '' : 'selected'}>สาขา</option></select></label>
          <label class="fm-field ff-ti-br" ${head ? 'hidden' : ''}><span>เลขที่สาขา (5 หลัก) *</span><input name="${id}_vbr" inputmode="numeric" maxlength="5" placeholder="00012" value="${esc(head ? '' : br)}"></label>
          <label class="fm-field fm-field-full"><span>ที่อยู่ผู้ขาย (ไม่บังคับ)</span><input name="${id}_vaddr" maxlength="300" value="${esc(d.partner_address || '')}"></label>
        </div>
      </div></div>`;
  }
  function taxInvRead(el, id) {
    const box = F.$('#' + id, el); if (!box) return {};
    const q = n => box.querySelector(`[name=${id}_${n}]`), type = (box.querySelector(`[name=${id}_type]:checked`) || {}).value || '';
    if (type !== 'full') return { tax_invoice_type: type || null };
    const hq = q('vhq').value === 'hq';
    return { tax_invoice_type: type, tax_invoice_no: q('no').value.trim(), tax_invoice_date: q('date').value || null,
      vendor_name: q('vname').value.trim(), vendor_tax_id: q('vtax').value.replace(/[\s-]/g, ''), vendor_branch: hq ? '00000' : q('vbr').value.trim().padStart(5, '0'), vendor_address: q('vaddr').value.trim() };
  }
  function taxInvCheck(v, need) {
    if (!v.tax_invoice_type) return need ? 'เลือกชนิดใบกำกับภาษีก่อน (เต็มรูป / อย่างย่อ / ไม่มี)' : '';
    if (v.tax_invoice_type !== 'full') return '';
    if (!v.tax_invoice_no || !v.tax_invoice_date) return 'ใบกำกับเต็มรูป: กรอกเลขที่และวันที่ใบกำกับภาษี';
    if (!v.vendor_name) return 'ใบกำกับเต็มรูป: กรอกชื่อบริษัท / ร้านผู้ขาย';
    if (!/^\d{13}$/.test(v.vendor_tax_id)) return 'เลขประจำตัวผู้เสียภาษีของผู้ขายต้องเป็นตัวเลข 13 หลัก';
    if (!/^\d{5}$/.test(v.vendor_branch)) return 'เลขที่สาขาของผู้ขายต้องเป็นตัวเลข (สำนักงานใหญ่ = 00000)';
    return '';
  }
  function taxInvReview(d, a) {
    if (!showTi(d)) return '';
    if (!a.tax_invoice_edit) return hasVat(d) || d.tax_invoice_type ? `<p class="ff-ti-line"><b>ใบกำกับภาษี:</b> ${taxInvText(d)}</p>` : '';
    return taxInvFields(d, 'ffTiR') + `<div class="ff-btns"><button class="fm-btn fm-btn-light" data-do="save-tax-invoice">บันทึกข้อมูลใบกำกับภาษี</button><small class="fm-muted">Owner / ฝ่ายบัญชี ตรวจ ติ๊ก และแก้ให้ได้จนกว่าจะปิดงาน</small></div>`;
  }

  function sumBox(c) {
    return `<div class="ff-sum"><div><small>จ่ายไป</small><b>${baht(c.actual_paid_amount)}</b></div><div><small>ใช้จริง</small><b>${baht(c.actual_expense_amount)}</b></div><div><small>คืนเงิน</small><b>${baht(c.refund_amount)}</b></div></div>`;
  }

  function clearForm(d, c, accounts, evidence, clrFiles) {
    const amount = Number(d.grand_total), paid = c ? Number(c.actual_paid_amount) : amount, exp = c ? Number(c.actual_expense_amount) : amount;
    const method = c ? c.payment_method : 'cash';
    const accOpts = '<option value="">— เลือกบัญชี —</option>' + (accounts || []).map(x => `<option value="${esc(x.id)}" ${c && c.payment_account_id === x.id ? 'selected' : ''}>${esc(x.code + ' ' + x.name)}</option>`).join('');
    return `<section class="fm-panel ff-act"><h2>ขั้นที่ 3 · บันทึกจ่ายเงิน + เคลียร์ · ${esc(d.document_number || '')}</h2><p>${esc(F.branch(d.branch_code, d.department))} · วงเงินที่อนุมัติ ${baht(amount)} · แนบสลิป/ใบเสร็จ ถ้าใช้ไม่หมดให้ใส่ยอดใช้จริง ระบบคำนวณเงินคืนให้</p>
      <form id="ffClr" class="fm-form-grid three" autocomplete="off">
        <label class="fm-field"><span>วันที่จ่ายเงิน *</span><input type="date" name="payment_date" required value="${esc(c ? F.d10(c.payment_date) : F.today())}"></label>
        <label class="fm-field"><span>จ่ายด้วย *</span><select name="payment_method">${Object.entries(F.L.method).map(([k, v]) => `<option value="${k}" ${k === method ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select></label>
        <label class="fm-field" id="ffAcc" ${['credit_card', 'other'].includes(method) ? '' : 'hidden'}><span>บัญชีที่ใช้จ่าย *</span><select name="payment_account_id">${accOpts}</select></label>
        <label class="fm-field"><span>ยอดที่จ่ายไป (บาท) *</span><input type="number" name="actual_paid_amount" inputmode="decimal" step="0.01" min="0.01" max="${amount}" required value="${paid}"></label>
        <label class="fm-field"><span>ค่าใช้จ่ายจริง (ตามใบเสร็จ) *</span><input type="number" name="actual_expense_amount" inputmode="decimal" step="0.01" min="0.01" required value="${exp}"></label>
        <label class="fm-field"><span>เงินคืนบริษัท</span><input name="refund" readonly tabindex="-1" value="${money(Math.max(0, paid - exp))}"></label>
        <label class="fm-field"><span>เลขอ้างอิง (สลิป/ใบเสร็จ)</span><input name="reference_number" maxlength="120" value="${esc(c && c.reference_number || '')}"></label>
        <label class="fm-field fm-field-full"><span>หมายเหตุ</span><input name="notes" maxlength="1000" value="${esc(c && c.notes || '')}"></label>
      </form>
      ${taxInvFields(d, 'ffTi')}
      ${Number(d.wht_total) > 0 ? `<div class="fm-notice"><span>ⓘ</span><div><b>มีหัก ณ ที่จ่าย ${baht(d.wht_total)}</b><small>สร้าง/พิมพ์หนังสือรับรอง 50 ทวิ ได้ที่ส่วน "หนังสือรับรองหัก ณ ที่จ่าย" ด้านล่าง แล้วแนบสแกนฉบับที่เซ็นแล้วเป็น "หนังสือรับรองหัก ณ ที่จ่าย"</small></div></div>` : ''}
      <h3 class="ff-h3">แนบหลักฐาน ${evidence ? `<span class="fm-badge ok">สลิป ${evidence} ไฟล์</span>` : '<span class="fm-badge warn">ต้องแนบสลิปอย่างน้อย 1 ไฟล์</span>'}</h3>
      ${uploader('clr', CLR_FILES, 'PDF / รูปภาพ ไม่เกิน 20 MB · แนบได้หลายไฟล์')}
      <div class="ff-btns" style="margin-top:12px"><button class="fm-btn fm-btn-primary" data-do="submit-clearance">ส่งเคลียร์ให้ Owner</button><button class="fm-btn fm-btn-light" data-do="save-clearance">บันทึกร่าง</button></div></section>`;
  }

  // ใบเสร็จ/ใบกำกับที่ใช้เบิก-เคลียร์ ต้องมีอายุไม่เกินกำหนด (ค่าเริ่ม 30 วัน) — เตือนเท่านั้น ไม่บล็อก (15 ธ.ค. 2569)
  function tiAge(box, v, r) {
    if (!box) return;
    let w = box.querySelector('.ff-ti-age');
    if (!w) { box.querySelector('.ff-ti-full').insertAdjacentHTML('beforeend', '<p class="rc-warn ff-ti-age" hidden></p>'); w = box.querySelector('.ff-ti-age'); }
    const max = (r && r.receipt_rules && r.receipt_rules.maxAgeDays) || 30;
    const ref = !r || !r.clearance || !r.clearance.submitted_at || box.id === 'ffTi' ? F.today() : F.d10(r.clearance.submitted_at);
    const age = v ? Math.round((Date.parse(ref) - Date.parse(v)) / 864e5) : 0;
    w.hidden = !(age > max);
    w.textContent = age > max ? `⚠ ใบกำกับอายุ ${age} วัน เกินกำหนด ${max} วัน — ใบเสร็จที่ใช้เบิก/เคลียร์ ต้องมีอายุไม่เกิน ${max} วัน (ผู้อนุมัติพิจารณา)` : '';
  }
  function wire(el, r) {
    const { document: d, clearance: c } = r;
    const clr = F.$('#ffClr', el);
    const clrVals = (submit) => {
      const fd = new FormData(clr);
      return { document_id: d.id, submit, payment_date: fd.get('payment_date'), payment_method: fd.get('payment_method'),
        payment_account_id: ['credit_card', 'other'].includes(fd.get('payment_method')) ? fd.get('payment_account_id') || null : null,
        actual_paid_amount: Number(fd.get('actual_paid_amount')), actual_expense_amount: Number(fd.get('actual_expense_amount')),
        reference_number: fd.get('reference_number'), notes: fd.get('notes'), ...taxInvRead(el, 'ffTi'), ...(F.receipts ? F.receipts.read(el) : {}) };
    };
    // เลือกชนิดใบกำกับ → แสดงช่องเลขที่/วันที่ เฉพาะเต็มรูป
    el.querySelectorAll('.ff-ti').forEach(box => box.addEventListener('change', e => {
      if (e.target.matches('select[name$=_vhq]')) { box.querySelector('.ff-ti-br').hidden = e.target.value === 'hq'; return; }
      if (e.target.matches('input[type=date][name$=_date]')) { tiAge(box, e.target.value, r); return; }
      if (!e.target.matches('input[type=radio]')) return;
      box.querySelector('.ff-ti-full').hidden = e.target.value !== 'full';
      const sp = box.querySelector('.ff-ti-split'); if (sp) sp.hidden = e.target.value !== 'full';
      box.querySelector('.ff-ti-hint').textContent = TI_HINT[e.target.value] || '';
      const bd = box.querySelector('.ff-h3 .fm-badge'); if (bd) { bd.textContent = TI_LABEL[e.target.value] || ''; bd.classList.remove('warn'); }
    }));
    el.querySelectorAll('.ff-ti input[type=date][name$=_date]').forEach(i => i.value && tiAge(i.closest('.ff-ti'), i.value, r));
    if (clr) {
      clr.addEventListener('input', () => {
        const p = Number(clr.actual_paid_amount.value || 0), x = Number(clr.actual_expense_amount.value || 0);
        clr.refund.value = money(Math.max(0, Math.round((p - x) * 100) / 100));
        F.$('#ffAcc', el).hidden = !['credit_card', 'other'].includes(clr.payment_method.value);
      });
    }
    const saveDraft = async () => { if (!clr.reportValidity()) throw new Error('กรุณากรอกข้อมูลการจ่ายเงินให้ครบ'); return api.post('expense-clearance.submit', clrVals(false)); };
    el.querySelectorAll('[data-up] input[type=file]').forEach(inp => inp.addEventListener('change', async () => {
      const box = inp.closest('[data-up]'), files = [...inp.files], cat = box.querySelector('select').value, btn = box.querySelector('label');
      if (!files.length) return;
      let n = 0;
      if (box.dataset.up === 'req') n = await uploadMany('expense-request.file.upload', { document_id: d.id, category: cat }, files, btn);
      else {
        let cid = c && c.id;
        if (!cid || ['draft', 'returned'].includes(c.status)) { const s = await run(btn, saveDraft); if (!s) { inp.value = ''; return; } cid = s.id; }
        n = await uploadMany('expense-clearance.file.upload', { clearance_id: cid, category: cat }, files, btn);
      }
      inp.value = '';
      if (n) F.reload();
    }));
    el.addEventListener('click', async e => {
      const op = e.target.closest('[data-open]'); if (op) return openFile(op, op.dataset.open);
      const wp = e.target.closest('[data-wht-print]'); if (wp) { const w = window.open('', '_blank'); try { await F.load('wht50'); F.printWht(wp.dataset.whtPrint, w); } catch (err) { if (w) w.close(); F.toast(err.message, 'bad'); } return; }
      const wv = e.target.closest('[data-wht-void]');
      if (wv) { const why = await F.ask('ยกเลิกหนังสือรับรองหัก ณ ที่จ่าย', 'เลขที่เดิมจะไม่ถูกนำกลับมาใช้ (ออกฉบับใหม่ได้)', { input: true, required: true, label: 'เหตุผล', danger: true, ok: 'ยกเลิกหนังสือ' }); if (why && await run(wv, () => api.post('wht-certificate.void', { id: wv.dataset.whtVoid, reason: why }), 'ยกเลิกแล้ว')) F.reload(); return; }
      const del = e.target.closest('[data-del]');
      if (del) { if (await F.ask('ลบไฟล์', 'ลบไฟล์นี้ออกจากรายการ?', { ok: 'ลบ', danger: true }) && await run(del, () => api.post('expense-file.delete', { file_id: del.dataset.del }), 'ลบไฟล์แล้ว')) F.reload(); return; }
      const b = e.target.closest('[data-do]'); if (!b) return;
      const done = (msg) => async (fn) => { const out = await run(b, fn, msg); if (out) { F.refreshBadges(); F.reload(); } return out; };
      switch (b.dataset.do) {
        case 'submit-request': return done('ส่งขออนุมัติแล้ว')(() => api.post('document.submit', { document_id: d.id }));
        case 'void': { const why = await F.ask('ยกเลิกคำขอ', 'ยกเลิกคำขอนี้?', { input: true, required: true, label: 'เหตุผล', danger: true, ok: 'ยกเลิกคำขอ' }); if (why) return done('ยกเลิกแล้ว')(() => api.post('document.void', { document_id: d.id, reason: why })); return; }
        case 'approve-request': { if (await F.ask('อนุมัติคำขอเบิก', `อนุมัติวงเงิน <b>${baht(d.grand_total)}</b> ให้ผู้เบิกดำเนินการจ่าย?`, { ok: 'อนุมัติ' })) return done('อนุมัติแล้ว — รอผู้เบิกจ่ายเงินและเคลียร์')(() => api.post('document.approve', { document_id: d.id })); return; }
        case 'return-request': { const why = await F.ask('ส่งกลับให้แก้', 'บอกผู้เบิกว่าต้องแก้อะไร', { input: true, required: true, label: 'เหตุผล', ok: 'ส่งกลับ' }); if (why) return done('ส่งกลับแล้ว')(() => api.post('document.return', { document_id: d.id, note: why })); return; }
        case 'save-clearance': return done('บันทึกร่างแล้ว')(saveDraft);
        case 'submit-clearance': {
          if (!clr.reportValidity()) return;
          const v = clrVals(true);
          if (v.actual_expense_amount > v.actual_paid_amount) { F.toast('ค่าใช้จ่ายจริงมากกว่ายอดที่จ่าย — ถ้าใช้เกิน ให้ขอเบิกเพิ่ม', 'bad'); return; }
          if (!r.files.some(f => f.stage === 'clearance' && f.file_category === 'payment_evidence')) { F.toast('แนบหลักฐานการจ่ายเงิน (สลิป) อย่างน้อย 1 ไฟล์ก่อนส่ง', 'bad'); return; }
          { const m = F.receipts && F.receipts.active(el) ? F.receipts.check(el, true) : taxInvCheck(v, Number(d.vat_total) > 0); if (m) { F.toast(m, 'bad'); return; } }
          return done(x => x && x.next_step === 'final_verification' ? 'ส่งแล้ว — กลับไปที่ Owner ปิดงาน' : 'ส่งเคลียร์แล้ว — รอ Finance Controller ตรวจ')(() => api.post('expense-clearance.submit', v));
        }
        case 'save-tax-invoice': {
          const v = taxInvRead(el, 'ffTiR'), m = taxInvCheck(v, true);
          if (m) { F.toast(m, 'bad'); return; }
          return done('บันทึกข้อมูลใบกำกับภาษีแล้ว')(() => api.post('expense-clearance.tax-invoice', { document_id: d.id, ...v }));
        }
        case 'reject-request': return done(null)(() => F.reject(null, d.document_number, n => api.post('document.reject', { document_id: d.id, note: n })));
        case 'reject-clearance': return done(null)(() => F.reject(null, d.document_number, n => api.post('expense-clearance.reject', { clearance_id: c.id, note: n })));
        case 'recall-request': { if (!(await F.ask('เรียกคืนคำขอ', 'ดึงคำขอนี้กลับมาเป็นร่างเพื่อแก้ไข แล้วส่งขออนุมัติใหม่?', { ok: 'เรียกคืน' }))) return; return done('เรียกคืนแล้ว — แก้ไขแล้วกดส่งขออนุมัติใหม่')(() => api.post('document.recall', { document_id: d.id })); }
        case 'recall-clearance': { if (!(await F.ask('เรียกคืนเคลียร์', 'ดึงการเคลียร์นี้กลับมาแก้ไข แล้วส่งเคลียร์ใหม่?', { ok: 'เรียกคืน' }))) return; return done('เรียกคืนแล้ว — แก้ไขแล้วกดส่งเคลียร์ใหม่')(() => api.post('expense-clearance.recall', { clearance_id: c.id })); }
        case 'endorse-request': return done('เห็นชอบแล้ว — รอ Owner อนุมัติ')(() => api.post('document.endorse', { document_id: d.id }));
        case 'approve-clearance': return done('ตรวจเคลียร์ผ่านแล้ว — รอ Owner ปิดงาน')(() => api.post('expense-clearance.approve', { clearance_id: c.id }));
        case 'return-clearance': { const why = await F.ask('ส่งเคลียร์กลับให้แก้', 'บอกผู้เบิกว่าต้องแก้อะไร', { input: true, required: true, label: 'เหตุผล', ok: 'ส่งกลับ' }); if (why) return done('ส่งกลับแล้ว')(() => api.post('expense-clearance.return', { clearance_id: c.id, note: why })); return; }
        case 'verify': {
          if (!F.$('#ffConfirm', el).checked) { F.toast('กรุณาติ๊กยืนยันว่าตรวจเอกสารครบถ้วนแล้ว', 'bad'); return; }
          return done(x => 'ปิดงานแล้ว · ลงบัญชี ' + (x && x.journal_number || ''))(() => api.post('expense-clearance.verify', { clearance_id: c.id, confirm_complete: true }));
        }
        case 'verifier-return': { const why = await F.ask('ส่งกลับให้แก้', 'บอกผู้เบิกว่าต้องแก้อะไร', { input: true, required: true, label: 'เหตุผล', ok: 'ส่งกลับ' }); if (why) return done('ส่งกลับแล้ว')(() => api.post('expense-clearance.verifier-return', { clearance_id: c.id, note: why })); return; }
      }
    });
  }

  F.page('expflow', {
    title: 'เบิก–เคลียร์ค่าใช้จ่าย',
    async render(el, arg) {
      if (!F.travel) await F.load('travel').catch(() => null);   // คำขอเดินทาง (fin-travel.js)
      if (arg === 'new' || arg === 'travel') return requestForm(el, null, arg === 'travel');
      if (arg && arg.startsWith('edit:')) return requestForm(el, arg.slice(5));
      if (arg) return detail(el, arg);
      return list(el);
    },
  });
})();
