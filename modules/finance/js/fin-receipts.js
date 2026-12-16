/* fin-receipts.js — ใบเสร็จหลายใบในการเคลียร์ 1 ครั้ง (15 ธ.ค. 2569 · เจ้าของร้าน)
 * ผู้เบิกกด "＋ เพิ่มใบเสร็จ" ทีละใบ: ชนิด (เต็มรูป / อย่างย่อ / ไม่มี) · ร้าน · ยอดรวมตามใบ · หมวดค่าใช้จ่าย · วันที่ · รูปใบเสร็จ
 *   เต็มรูป = + เลขผู้เสียภาษีร้าน · สำนักงานใหญ่/สาขา · เลขที่ใบกำกับ
 * ค่าใช้จ่ายจริง = ผลรวมใบเสร็จ (ระบบคิดเอง) · เตือน: ใบกำกับซ้ำกับที่เคยเบิก · ใบกำกับเกินกำหนดขอคืนภาษี · ใบเสร็จอายุเกิน 30 วัน · ยอดเกินที่จ่าย/วงเงิน
 * เลือกร้านเดิมได้ (พิมพ์ชื่อ/เลขภาษี) · ใช้กับเอกสารที่ไม่มีหัก ณ ที่จ่าย (มีหัก = ใบกำกับใบเดียวแบบเดิม)
 * fin-pages-flow.js เรียก F.receipts.mount() หลังวาดหน้า · read() / check() ตอนบันทึก */
(function () {
  'use strict';
  const F = window.FIN; if (!F) return;
  const esc = F.esc, api = F.api;
  const TYPES = { full: 'ใบกำกับเต็มรูป', abbreviated: 'ใบกำกับอย่างย่อ', none: 'ไม่มีใบกำกับ (บิลเงินสด)' };
  const r2 = n => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
  const baht = n => '฿' + Number(n || 0).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  // อายุใบเสร็จ (วัน) นับถึงวันที่อ้างอิง — เกินกำหนด (ค่าเริ่ม 30 วัน) = เตือน ไม่บล็อก (เจ้าของร้านกำหนด 15 ธ.ค. 2569)
  const ageDays = (d, ref) => Math.round((Date.parse(ref.slice(0, 10)) - Date.parse(d.slice(0, 10))) / 864e5);
  const months = (a, b) => { const [y1, m1] = a.slice(0, 7).split('-').map(Number), [y2, m2] = b.slice(0, 7).split('-').map(Number); return (y2 - y1) * 12 + (m2 - m1); };
  const vatReg = () => !!(F.session.company && F.session.company.vatRegistered);
  const brTxt = b => !b || /^0+$/.test(b) ? 'สำนักงานใหญ่' : 'สาขา ' + b;

  /** โหมดใบเสร็จ: เอกสารไม่มีหัก ณ ที่จ่าย */
  const usable = d => !(Number(d.wht_total) > 0);

  function codeOpts(codes, sel) {
    return '<option value="">— เลือกหมวด —</option>' + (codes || []).map(c => `<option value="${esc(c.code)}" ${c.code === sel ? 'selected' : ''}>${esc(c.code + ' ' + c.name)}</option>`).join('');
  }
  function rowHtml(x, codes, canFile) {
    const t = x.receipt_type || 'none', head = !x.vendor_branch || /^0+$/.test(x.vendor_branch);
    return `<div class="rc-row" data-rc-row>
      <div class="rc-top"><b class="rc-no"></b>
        <select data-k="receipt_type" aria-label="ชนิดใบเสร็จ">${Object.entries(TYPES).filter(([k]) => vatReg() || k !== 'full' || t === 'full').map(([k, v]) => `<option value="${k}" ${k === t ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select>
        <button type="button" class="fm-btn fm-btn-ghost rc-del" data-rc="del" title="ลบใบนี้">✕</button></div>
      <div class="rc-grid">
        <label class="fm-field rc-wide"><span>ร้าน / ผู้ขาย *</span><input data-k="vendor_name" list="rcVendors" maxlength="200" value="${esc(x.vendor_name || '')}" placeholder="พิมพ์ชื่อ เลขภาษี หรือเบอร์โทร เพื่อดึงจากฐานข้อมูล Vendor"></label>
        <div class="rc-pick rc-wide" hidden></div>
        <label class="fm-field"><span>ยอดรวมตามใบ (บาท) *</span><input data-k="amount" type="number" inputmode="decimal" step="0.01" min="0.01" value="${x.amount != null ? esc(x.amount) : ''}"></label>
        <label class="fm-field"><span>หมวดค่าใช้จ่าย *</span><select data-k="account_code">${codeOpts(codes, x.account_code)}</select></label>
        <label class="fm-field"><span>วันที่ใบเสร็จ${t === 'full' ? ' *' : ''}</span><input data-k="receipt_date" type="date" max="${F.today()}" value="${esc(x.receipt_date ? F.d10(x.receipt_date) : '')}"></label>
        <div class="rc-full" ${t === 'full' ? '' : 'hidden'}>
          <label class="fm-field"><span>เลขผู้เสียภาษีร้าน (13 หลัก) *</span><input data-k="vendor_tax_id" inputmode="numeric" maxlength="17" value="${esc(x.vendor_tax_id || '')}"></label>
          <label class="fm-field"><span>สำนักงานใหญ่ / สาขา</span><select data-k="hq"><option value="hq" ${head ? 'selected' : ''}>สำนักงานใหญ่</option><option value="br" ${head ? '' : 'selected'}>สาขา</option></select></label>
          <label class="fm-field" data-br ${head ? 'hidden' : ''}><span>เลขที่สาขา</span><input data-k="vendor_branch" inputmode="numeric" maxlength="5" value="${esc(head ? '' : x.vendor_branch || '')}"></label>
          <label class="fm-field"><span>เลขที่ใบกำกับ *</span><input data-k="tax_invoice_no" maxlength="40" value="${esc(x.tax_invoice_no || '')}"></label>
          <label class="fm-field rc-wide rc-addr"><span>ที่อยู่ผู้ขาย * <small class="rc-src">${x.vendor_address ? '· จากฐานข้อมูล Vendor' : ''}</small></span><textarea data-k="vendor_address" rows="2" maxlength="300" placeholder="กรอกตามใบกำกับ (ดึงให้เองเมื่อเลือกร้านจากฐานข้อมูล Vendor)">${esc(x.vendor_address || '')}</textarea></label>
        </div>
      </div>
      <input type="hidden" data-k="file_id" value="${esc(x.file_id || '')}">
      <div class="rc-foot"><span class="rc-msg"></span>${canFile ? `<label class="fm-btn fm-btn-light rc-file">📎 ${x.file_name ? 'เปลี่ยนรูป' : 'แนบรูปใบเสร็จ'}<input type="file" accept="application/pdf,image/*" data-rc="file" hidden></label>` : ''}<small class="rc-fname">${x.file_name ? '📄 ' + esc(x.file_name) : ''}</small></div>
    </div>`;
  }

  function editor(r, o) {
    const list = r.receipts && r.receipts.length ? r.receipts : [defaultRow(r)];
    return `<div class="rc-box" id="ffRc" data-mode="${o.review ? 'review' : 'clear'}"><h3 class="ff-h3">ใบเสร็จ <span class="fm-badge" id="rcCount"></span></h3>
      <p class="fm-muted rc-intro">ใบเสร็จ 1 ใบ = 1 รายการ · ค่าใช้จ่ายจริงคิดจากยอดรวมใบเสร็จ · ${vatReg() ? 'ใบกำกับเต็มรูปเท่านั้นที่ขอคืนภาษีซื้อได้' : 'บริษัทยังไม่ได้จด VAT — ยอดทั้งใบเป็นค่าใช้จ่าย'}</p>
      <div class="rc-list">${list.map(x => rowHtml(x, r.codes, o.files)).join('')}</div>
      <datalist id="rcVendors"></datalist>
      <button type="button" class="fm-btn fm-btn-light" data-rc="add">＋ เพิ่มใบเสร็จ</button>
      <div class="rc-sum" id="rcSum"></div></div>`;
  }
  function defaultRow(r) {
    const d = r.document, c = r.clearance, l = (r.lines || [])[0] || {};
    return { receipt_type: d.tax_invoice_type || (Number(d.vat_total) > 0 && vatReg() ? 'full' : 'none'), vendor_name: d.partner_name || d.reference || '',
      amount: c ? Number(c.actual_expense_amount) : Number(d.grand_total), account_code: l.account_code || '', receipt_date: d.tax_invoice_date || '',
      vendor_tax_id: d.partner_tax_id || '', vendor_branch: d.partner_branch || '', tax_invoice_no: d.tax_invoice_no || '', vendor_address: d.partner_address || '' };
  }

  /** อ่านรายการจากหน้าจอ */
  function rows(el) {
    const box = F.$('#ffRc', el); if (!box) return null;
    return [...box.querySelectorAll('[data-rc-row]')].map(row => {
      const q = k => row.querySelector(`[data-k=${k}]`), t = q('receipt_type').value, hq = q('hq').value === 'hq';
      return { receipt_type: t, vendor_name: q('vendor_name').value.trim(), amount: q('amount').value === '' ? null : Number(q('amount').value), account_code: q('account_code').value,
        receipt_date: q('receipt_date').value || null, file_id: q('file_id').value || null,
        vendor_tax_id: t === 'full' ? q('vendor_tax_id').value.replace(/[\s-]/g, '') : null, vendor_branch: t === 'full' ? (hq ? '00000' : q('vendor_branch').value.trim().padStart(5, '0')) : null,
        tax_invoice_no: t === 'full' ? q('tax_invoice_no').value.trim() : null,
        vendor_address: t === 'full' ? q('vendor_address').value.trim() : null };
    });
  }
  function total(list) { return r2((list || []).reduce((a, x) => a + (Number(x.amount) || 0), 0)); }

  /** ตรวจก่อนส่ง (เหมือนเซิร์ฟเวอร์) · คืนข้อความผิดข้อแรก หรือ '' */
  function check(el, submit) {
    const list = rows(el); if (!list) return '';
    if (submit && !list.length) return 'เพิ่มใบเสร็จอย่างน้อย 1 ใบ';
    for (let i = 0; i < list.length; i++) {
      const x = list[i], at = `ใบเสร็จใบที่ ${i + 1}: `;
      if (!(x.amount > 0)) return at + 'กรอกยอดเงิน';
      if (!x.account_code) return at + 'เลือกหมวดค่าใช้จ่าย';
      if (!submit) continue;
      if (!x.vendor_name) return at + 'กรอกชื่อร้าน';
      if (x.receipt_type === 'full') {
        if (!/^\d{13}$/.test(x.vendor_tax_id || '')) return at + 'เลขผู้เสียภาษีร้านต้องเป็นตัวเลข 13 หลัก';
        if (!/^\d{5}$/.test(x.vendor_branch || '')) return at + 'เลขที่สาขาต้องเป็นตัวเลข (สำนักงานใหญ่ = 00000)';
        if (!x.tax_invoice_no) return at + 'กรอกเลขที่ใบกำกับ';
        if (!x.receipt_date) return at + 'ระบุวันที่ใบกำกับ';
        if (!x.vendor_address && F.$('#ffRc', el).dataset.mode !== 'review') return at + 'กรอกที่อยู่ผู้ขาย (หรือเลือกร้านจากฐานข้อมูล Vendor ให้ดึงมาเอง)';
      }
    }
    return '';
  }

  /** ค่าที่ส่งไปเซิร์ฟเวอร์ (ต่อท้ายค่าฟอร์มเคลียร์) */
  function read(el) {
    const all = rows(el); if (!all) return {};
    const list = all.filter(x => x.amount > 0);   // แถวที่ยังไม่กรอกยอด ไม่ส่ง (ตอนส่งจริง check() เตือนก่อน)
    return list.length ? { receipts: list, actual_expense_amount: total(list) } : { receipts: [] };
  }

  function refresh(el, ctx) {
    const box = F.$('#ffRc', el); if (!box) return;
    const list = rows(el), sum = total(list), rules = Object.assign({ vatRate: 7, claimMonths: 6, maxAgeDays: 30 }, ctx.rules || {});
    const pd = ctx.paymentDate ? ctx.paymentDate() : F.today(), ref = ctx.refDate ? ctx.refDate() : F.today();
    const old = [];
    let vat = 0;
    box.querySelectorAll('[data-rc-row]').forEach((row, i) => {
      row.querySelector('.rc-no').textContent = 'ใบที่ ' + (i + 1);
      const x = list[i], msg = row.querySelector('.rc-msg');
      row.querySelector('.rc-full').hidden = x.receipt_type !== 'full';
      row.querySelector('[data-br]').hidden = row.querySelector('[data-k=hq]').value === 'hq';
      let m = '';
      if (x.receipt_type === 'full' && vatReg() && x.amount > 0) {
        const late = x.receipt_date && months(x.receipt_date, pd) > rules.claimMonths;
        if (late) m = `⚠ ใบกำกับเกิน ${rules.claimMonths} เดือน ขอคืนภาษีไม่ได้ — บันทึกเป็นค่าใช้จ่ายเต็มจำนวน`;
        else { const base = r2(x.amount * 100 / (100 + rules.vatRate)), v = r2(x.amount - base); vat += v; m = `ค่าใช้จ่าย ${baht(base)} + ภาษีซื้อขอคืนได้ ${baht(v)}`; }
      } else if (x.amount > 0) m = 'ค่าใช้จ่ายเต็มจำนวน ' + baht(x.amount);
      if (x.receipt_date && rules.maxAgeDays > 0) {
        const age = ageDays(x.receipt_date, ref);
        if (age > rules.maxAgeDays) { old.push(i + 1); m = `⚠ ใบเสร็จอายุ ${age} วัน เกินกำหนด ${rules.maxAgeDays} วัน` + (m ? ' · ' + m : ''); }
      }
      if (row.dataset.dup) m = '⚠ ' + row.dataset.dup + (m ? ' · ' + m : '');
      msg.textContent = m; msg.classList.toggle('warn', /⚠/.test(m));
    });
    F.$('#rcCount', box).textContent = list.length + ' ใบ';
    const paid = ctx.paid ? ctx.paid() : null, approved = Number(ctx.approved || 0), exp = ctx.expense ? ctx.expense() : null;
    const warn = [];
    if (old.length) warn.push(`ใบเสร็จใบที่ ${old.join(', ')} อายุเกิน ${rules.maxAgeDays} วัน — ใบเสร็จที่ใช้เบิก/เคลียร์ ต้องมีอายุไม่เกิน ${rules.maxAgeDays} วัน (ผู้อนุมัติพิจารณา)`);
    if (paid != null && sum > paid + 0.004) warn.push(`ยอดใบเสร็จเกินยอดที่จ่ายไป ${baht(r2(sum - paid))} — ถ้าใช้เกินวงเงิน ต้องทำคำขอเบิกเพิ่ม`);
    if (approved && sum > approved + 0.004) warn.push(`ยอดใบเสร็จเกินวงเงินที่อนุมัติ ${baht(approved)}`);
    if (exp != null && Math.abs(sum - exp) > 0.004) warn.push(`ยอดรวมใบเสร็จต้องเท่าค่าใช้จ่ายจริง ${baht(exp)} (ถ้ายอดเปลี่ยน ให้ส่งกลับผู้เบิก)`);
    F.$('#rcSum', box).innerHTML = `<div><small>รวมใบเสร็จ</small><b>${baht(sum)}</b></div>${paid != null ? `<div><small>จ่ายไป</small><b>${baht(paid)}</b></div><div><small>เงินคืนบริษัท</small><b>${baht(Math.max(0, r2(paid - sum)))}</b></div>` : ''}${vatReg() ? `<div><small>ภาษีซื้อขอคืนได้</small><b>${baht(vat)}</b></div>` : ''}` +
      (warn.length ? `<p class="rc-warn">${warn.map(esc).join('<br>')}</p>` : '');
    if (ctx.onTotal) ctx.onTotal(sum);
  }

  let vendorCache = [];
  async function vendors(q) {
    try { const r = await api.get('expense-receipt.vendors', { q }); vendorCache = r.items || []; } catch (e) { vendorCache = []; }
    return vendorCache;
  }
  /* ดึงจากฐานข้อมูล Vendor (16 ธ.ค. 2569 · เจ้าของร้าน): เลือกร้าน = เติมชื่อ เลขภาษี สาขา ที่อยู่ให้เอง
   * หลายรายการ (สาขาต่างกัน / เบอร์เดียวกัน) = ให้เลือกเอง ไม่เลือกให้ · ไม่แตะเลขที่/วันที่ใบกำกับที่ผู้ใช้กรอก */
  function applyVendor(row, v) {
    const q = k => row.querySelector(`[data-k=${k}]`), hq = /^0+$/.test(v.branch || '00000');
    q('vendor_name').value = v.name; q('vendor_tax_id').value = v.tax_id; q('hq').value = hq ? 'hq' : 'br'; q('vendor_branch').value = hq ? '' : v.branch;
    const br = row.querySelector('[data-br]'); if (br) br.hidden = hq;
    const a = q('vendor_address'), src = row.querySelector('.rc-src');
    if (v.address) { a.value = v.address; a.readOnly = true; if (src) src.textContent = '· จากฐานข้อมูล Vendor'; }
    else { a.readOnly = false; if (src) src.textContent = '· ฐานข้อมูลยังไม่มีที่อยู่ กรอกครั้งเดียวระบบจำให้'; }
    row.dataset.vendorId = v.id || '';
    const pk = row.querySelector('.rc-pick'); if (pk) { pk.hidden = true; pk.innerHTML = ''; }
  }
  function choose(row, list) {
    const pk = row.querySelector('.rc-pick'); if (!pk) return;
    pk._list = list; pk.hidden = false;
    pk.innerHTML = `<label class="fm-field"><span>พบ ${list.length} รายการ เลือกร้านที่ถูกต้อง</span><select data-k="vendor_pick"><option value="">— เลือก —</option>${list.map((v, i) => `<option value="${i}">${esc(v.name + ' · ' + v.tax_id + ' · ' + brTxt(v.branch) + (v.phone ? ' · ' + v.phone : ''))}</option>`).join('')}</select></label>`;
  }
  function unlock(row) {
    const a = row.querySelector('[data-k=vendor_address]'), src = row.querySelector('.rc-src');
    if (a && a.readOnly) { a.readOnly = false; if (src) src.textContent = ''; }
    delete row.dataset.vendorId;
  }
  async function lookupTax(row) {
    const tax = row.querySelector('[data-k=vendor_tax_id]').value.replace(/[\s-]/g, '');
    if (!/^\d{13}$/.test(tax)) return;
    const l = (await vendors(tax)).filter(v => v.tax_id === tax);
    if (l.length === 1) applyVendor(row, l[0]); else if (l.length > 1) choose(row, l);
  }
  async function dupCheck(el, row, docId) {
    const q = k => row.querySelector(`[data-k=${k}]`);
    const tax = q('vendor_tax_id').value.replace(/[\s-]/g, ''), no = q('tax_invoice_no').value.trim();
    delete row.dataset.dup;
    if (/^\d{13}$/.test(tax) && no) {
      try { const r = await api.get('expense-receipt.dup', { document_id: docId, tax_id: tax, no }); if (r.items && r.items.length) row.dataset.dup = 'ใบกำกับนี้เคยใช้เบิกแล้วใน ' + r.items.join(', '); } catch (e) { /* ไม่บล็อก — เซิร์ฟเวอร์ตรวจซ้ำตอนส่ง */ }
    }
    // ใบซ้ำในการเคลียร์เดียวกัน
    const key = tax + '|' + no.toUpperCase(), all = [...el.querySelectorAll('[data-rc-row]')];
    if (no && all.filter(rw => rw.querySelector('[data-k=vendor_tax_id]').value.replace(/[\s-]/g, '') + '|' + rw.querySelector('[data-k=tax_invoice_no]').value.trim().toUpperCase() === key).length > 1) row.dataset.dup = 'ใบกำกับซ้ำกับใบอื่นในรายการนี้';
  }

  /** วางลงหน้าเบิก–เคลียร์ · ctx: { r, mode: 'clear'|'review'|'view', paid(), expense(), paymentDate(), approved, onTotal(sum), attach(i, file), save() } */
  function mount(el, ctx) {
    const r = ctx.r, d = r.document;
    if (!usable(d)) return false;
    if (ctx.mode === 'view') {
      if (!r.receipts || !r.receipts.length) return false;
      const ti = F.$('.ff-ti-line', el); if (ti) ti.remove();
      // วางในแผง "การจ่ายเงิน / เคลียร์" ก่อนหัวข้อหลักฐาน · ไม่มี = ต่อท้ายแผงตรวจ
      const ev = [...el.querySelectorAll('h3.ff-h3')].find(h => /หลักฐานการจ่าย/.test(h.textContent));
      if (ev) ev.insertAdjacentHTML('beforebegin', table(r.receipts));
      else { const host = el.querySelector('.ff-act .ff-sum') || el.querySelector('.ff-act'); if (!host) return false; host.insertAdjacentHTML('afterend', table(r.receipts)); }
      return true;
    }
    if (ctx.mode === 'review' && !(r.receipts && r.receipts.length)) return false;
    const anchor = F.$(ctx.mode === 'clear' ? '#ffTi' : '#ffTiR', el) || (ctx.mode === 'clear' ? F.$('#ffClr', el) : el.querySelector('.ff-act .ff-sum'));
    if (!anchor) return false;
    const html = editor(r, { review: ctx.mode === 'review', files: ctx.mode === 'clear' });
    if (anchor.id === 'ffTi' || anchor.id === 'ffTiR') {
      const btns = anchor.id === 'ffTiR' && anchor.nextElementSibling && anchor.nextElementSibling.querySelector('[data-do=save-tax-invoice]') ? anchor.nextElementSibling : null;
      anchor.insertAdjacentHTML('afterend', html); anchor.remove();
      if (btns) btns.remove();
    } else anchor.insertAdjacentHTML('afterend', html);
    const box = F.$('#ffRc', el);
    if (ctx.mode === 'review') box.insertAdjacentHTML('beforeend', '<div class="ff-btns"><button type="button" class="fm-btn fm-btn-light" data-rc="save">บันทึกรายการใบเสร็จ</button><small class="fm-muted">Owner / ฝ่ายบัญชี แก้ชนิด ร้าน หมวด ได้ก่อนปิดงาน · ยอดรวมต้องเท่าเดิม</small></div>');
    // รายการตรวจขั้นสุดท้าย: แทนข้อ "ชนิดใบกำกับ" ระดับเอกสาร
    const li = [...el.querySelectorAll('.ff-check li')].find(x => /ชนิดใบกำกับภาษี/.test(x.textContent));
    if (li) { const fullBad = r.receipts.filter(x => x.receipt_type === 'full' && (!x.tax_invoice_no || !x.vendor_tax_id)).length; li.className = fullBad ? 'no' : 'ok'; li.textContent = `ใบเสร็จ ${r.receipts.length} ใบ${fullBad ? ` · เต็มรูปข้อมูลไม่ครบ ${fullBad} ใบ` : ' · ข้อมูลครบ'}`; }
    const exp = ctx.mode === 'clear' ? F.$('#ffClr [name=actual_expense_amount]', el) : null;
    if (exp) { exp.readOnly = true; exp.title = 'คิดจากยอดรวมใบเสร็จ'; exp.closest('label').querySelector('span').textContent = 'ค่าใช้จ่ายจริง (รวมใบเสร็จ)'; }
    const again = () => refresh(el, ctx);
    box.addEventListener('input', again);
    box.addEventListener('change', async e => {
      const row = e.target.closest('[data-rc-row]');
      if (row && e.target.dataset.k === 'vendor_name') {
        const val = e.target.value.trim(), dg = val.replace(/[^0-9]/g, '');
        const l = vendorCache.filter(x => x.name === val || x.tax_id === val || (dg.length >= 9 && String(x.phone || '').replace(/[^0-9]/g, '') === dg));
        if (l.length === 1) applyVendor(row, l[0]); else if (l.length > 1) choose(row, l);
      }
      if (row && e.target.dataset.k === 'vendor_pick') { const pk = row.querySelector('.rc-pick'), v = pk && pk._list && pk._list[Number(e.target.value)]; if (v) applyVendor(row, v); }
      if (row && e.target.dataset.k === 'vendor_tax_id') { unlock(row); await lookupTax(row); }
      if (row && ['vendor_tax_id', 'tax_invoice_no', 'vendor_name'].includes(e.target.dataset.k)) await dupCheck(el, row, d.id);
      if (e.target.dataset.rc === 'file' && e.target.files[0] && ctx.attach) {
        const i = [...box.querySelectorAll('[data-rc-row]')].indexOf(row);
        const m = check(el, false); if (m) { F.toast(m, 'bad'); e.target.value = ''; return; }
        await ctx.attach(i, e.target.files[0]); return;
      }
      again();
    });
    let t = 0;
    box.addEventListener('keyup', e => {
      if (e.target.dataset.k !== 'vendor_name') return;
      clearTimeout(t); t = setTimeout(async () => {
        const l = await vendors(e.target.value.trim());
        F.$('#rcVendors', box).innerHTML = l.map(v => `<option value="${esc(v.name)}">${esc(v.tax_id + ' · ' + brTxt(v.branch) + (v.phone ? ' · ' + v.phone : ''))}</option>`).join('');
      }, 250);
    });
    box.addEventListener('click', async e => {
      const b = e.target.closest('[data-rc]'); if (!b) return;
      if (b.dataset.rc === 'add') {
        const last = rows(el).slice(-1)[0] || {};
        F.$('.rc-list', box).insertAdjacentHTML('beforeend', rowHtml({ receipt_type: 'none', account_code: last.account_code || '', receipt_date: last.receipt_date || '' }, r.codes, ctx.mode === 'clear'));
        const nr = box.querySelectorAll('[data-rc-row]'); nr[nr.length - 1].querySelector('[data-k=vendor_name]').focus();
        again();
      }
      if (b.dataset.rc === 'del') {
        if (box.querySelectorAll('[data-rc-row]').length <= 1) { F.toast('ต้องมีใบเสร็จอย่างน้อย 1 ใบ', 'bad'); return; }
        b.closest('[data-rc-row]').remove(); again();
      }
      if (b.dataset.rc === 'save' && ctx.save) {
        const m = check(el, true); if (m) { F.toast(m, 'bad'); return; }
        await ctx.save(read(el).receipts, b);
      }
    });
    vendors('');
    again();
    return true;
  }

  function table(list) {
    const vat = r2(list.reduce((a, x) => a + (x.claimable ? Number(x.vat_amount) : 0), 0));
    return `<div class="rc-box rc-view"><h3 class="ff-h3">ใบเสร็จ <span class="fm-badge">${list.length} ใบ</span></h3>
      <div class="fm-table-wrap"><table class="fm-table rc-table"><thead><tr><th>#</th><th>ชนิด</th><th>ร้าน</th><th>ใบกำกับ</th><th>หมวด</th><th class="num">ยอด</th><th class="num">ภาษีซื้อ</th><th>รูป</th></tr></thead><tbody>
      ${list.map(x => `<tr><td>${x.line_no}</td><td>${esc(TYPES[x.receipt_type] || x.receipt_type)}</td><td>${esc(x.vendor_name || '–')}${x.vendor_tax_id ? `<span class="sub">${esc(x.vendor_tax_id)} · ${esc(brTxt(x.vendor_branch))}</span>` : ''}${x.vendor_address ? `<span class="sub">${esc(x.vendor_address)}</span>` : ''}</td>
        <td>${x.tax_invoice_no ? esc(x.tax_invoice_no) + (x.receipt_date ? `<span class="sub">${esc(F.thDate(F.d10(x.receipt_date)))}</span>` : '') : '–'}</td><td>${esc(x.account_code)}</td>
        <td class="num">${baht(x.amount)}</td><td class="num">${x.claimable && Number(x.vat_amount) > 0 ? baht(x.vat_amount) : '–'}</td><td>${x.file_name ? '📄' : '–'}</td></tr>`).join('')}
      </tbody><tfoot><tr><td colspan="5">รวม</td><td class="num">${baht(list.reduce((a, x) => a + Number(x.amount), 0))}</td><td class="num">${vat ? baht(vat) : '–'}</td><td></td></tr></tfoot></table></div></div>`;
  }

  // ใบกำกับใบเดียว (เอกสารที่มีหัก ณ ที่จ่าย · fin-pages-flow taxInvFields): กรอกเลขภาษี 13 หลัก → ดึงชื่อ สาขา ที่อยู่จากฐานข้อมูล Vendor
  document.addEventListener('change', async e => {
    const t = e.target; if (!t || !t.name || !/_vtax$/.test(t.name)) return;
    const pre = t.name.slice(0, -4), box = t.closest('[id]') || document, q = n => box.querySelector(`[name="${pre}${n}"]`);
    const tax = t.value.replace(/[\s-]/g, ''); if (!/^\d{13}$/.test(tax)) return;
    const l = (await vendors(tax)).filter(v => v.tax_id === tax);
    if (l.length !== 1) { if (l.length > 1) F.toast(`พบ ${l.length} สาขาของเลขภาษีนี้ — กรอกสาขาเอง หรือเลือกที่ฐานข้อมูล Vendor`); return; }
    const v = l[0], hq = /^0+$/.test(v.branch || '00000');
    if (q('vname') && !q('vname').value.trim()) q('vname').value = v.name;
    if (q('vhq')) { q('vhq').value = hq ? 'hq' : 'br'; q('vhq').dispatchEvent(new Event('change', { bubbles: true })); }
    if (q('vbr')) q('vbr').value = hq ? '' : v.branch;
    if (q('vaddr') && v.address) q('vaddr').value = v.address;
    F.toast('ดึงข้อมูลผู้ขายจากฐานข้อมูล Vendor แล้ว');
  });

  F.receipts = { mount, read, check, rows, total, usable, active: el => !!F.$('#ffRc', el) && !!F.$('#ffRc', el).querySelector('[data-rc-row]') };
})();
