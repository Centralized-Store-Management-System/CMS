/* fin-pages-statement.js — Statement ค่าใช้จ่าย (PDF ทางการ + Excel) ตามช่วงวันที่
 *
 * ขอบเขตข้อมูล: ใช้ action "documents" (kind=expense) ซึ่งเซิร์ฟเวอร์กรองตามสิทธิ์แล้ว (finance-api/scope.ts)
 *   Owner / ฝ่ายบัญชี = ทุกแผนกทุกสาขา · Manager = สาขาตัวเอง · Back Office = แผนกตัวเอง · Staff = ของตัวเอง
 *   หน้านี้ "กรองเพิ่ม" ได้อย่างเดียว (ช่วงวันที่ / สาขา / สถานะ) ไม่มีทางเห็นกว้างกว่าที่เซิร์ฟเวอร์ส่งมา
 * PDF / Excel ใช้ตัวสร้างของหลังร้าน (js/report-export.js → window.ReportExport) หน้าตาชุดเดียวกับรายงานอื่น
 * ไฟล์ใหม่ ไม่แก้หน้าเดิม · ลงทะเบียนผ่าน FIN.page() */
(function () {
  'use strict';
  const F = window.FIN; if (!F || !F.page) return;
  const { api, esc, baht } = F;

  const TYPE_TH = { expense_request: 'ขอเบิกค่าใช้จ่าย', expense: 'รายจ่าย', purchase_invoice: 'ใบแจ้งหนี้ซื้อ', credit_note: 'ใบลดหนี้', debit_note: 'ใบเพิ่มหนี้' };
  const STATUS_TH = { draft: 'ร่าง', submitted: 'ส่งตรวจแล้ว', approved: 'อนุมัติแล้ว', posted: 'ลงบัญชีแล้ว', paid: 'จ่ายแล้ว', voided: 'ยกเลิก', reversed: 'กลับรายการ', returned: 'ตีกลับ' };
  const STATUS_SETS = {
    active: { label: 'ทุกสถานะ ยกเว้นยกเลิก / กลับรายการ', ok: s => s !== 'voided' && s !== 'reversed' },
    approved: { label: 'อนุมัติแล้วขึ้นไป (อนุมัติ / ลงบัญชี / จ่ายแล้ว)', ok: s => ['approved', 'posted', 'paid'].includes(s) },
    pending: { label: 'ยังไม่อนุมัติ (ร่าง / ส่งตรวจ / ตีกลับ)', ok: s => ['draft', 'submitted', 'returned'].includes(s) },
    all: { label: 'ทุกสถานะ', ok: () => true },
  };
  const th = (m, k) => m[k] || k || '';
  const pad = n => String(n).padStart(2, '0');
  const now = new Date(), Y = now.getFullYear(), Mo = now.getMonth() + 1;
  const lastDay = (y, m) => new Date(y, m, 0).getDate();
  const ST = { rows: [], from: `${Y}-${pad(Mo)}-01`, to: `${Y}-${pad(Mo)}-${pad(lastDay(Y, Mo))}`, branch: '', status: 'active', loading: false, err: '', scope: '', scopeLabel: '' };

  const cmsBranches = () => { const S0 = (typeof S !== 'undefined' ? S : window.S); return (S0 && S0.t && S0.t.branches) || []; };
  const brName = code => { if (!String(code || '').trim()) return 'Back Office'; const b = cmsBranches().find(x => x.code === code); return (b && b.name) || code; };
  const brOf = d => String(d.branch_eff || d.branch_code || '').trim();
  const day = v => String(v || '').slice(0, 10);
  const thD0 = s => s ? new Date(s + 'T00:00:00').toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: '2-digit' }) : '';
  const thD = s => thD0(day(s));
  const thLong = s => s ? new Date(s + 'T00:00:00').toLocaleDateString('th-TH', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
  const n = v => Number(v) || 0;
  // ยอดจริงจากการเคลียร์ (17 ธ.ค. 2569): เคลียร์ตรวจแล้ว = จ่ายจริง · เงินคืน · ค่าใช้จ่ายจริง (= ที่ลงบัญชี / P&L)
  //   ยังไม่เคลียร์ = ยอดตามคำขอ · จ่ายแล้วจากรับ-จ่ายเงิน (paid_total)
  const cleared = d => d.clearance_status === 'verified' && d.clearance_expense != null;
  const actualOf = d => cleared(d) ? n(d.clearance_expense) : n(d.grand_total);
  const paidOf = d => cleared(d) ? n(d.clearance_paid) : n(d.paid_total);
  const refundOf = d => cleared(d) ? n(d.clearance_refund) : 0;
  // รหัสค่าใช้จ่าย (17 ธ.ค. 2569): ลงบัญชีแล้ว = ตามสมุดรายวัน (แยกตามใบเสร็จ · ตรงกับ P&L) · ยังไม่ลง = ตามเอกสาร
  const codesOf = d => Array.isArray(d.expense_codes) ? d.expense_codes.filter(c => c && c.code) : [];
  const fmt2 = v => n(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const codesText = d => codesOf(d).map(c => `${c.code} ${c.name || ''}`.trim() + (codesOf(d).length > 1 ? ' ' + fmt2(c.amount) : '')).join(' · ');
  const owedOf = d => Math.max(0, Math.round((actualOf(d) - (paidOf(d) - refundOf(d))) * 100) / 100);

  async function fetchAll() {
    const out = [];
    for (let off = 0; off < 5000; off += 200) {
      const r = await api.get('documents', { kind: 'expense', limit: 200, offset: off });
      const list = (r && r.items) || [];
      if (r && r.scopeLabel) { ST.scope = r.scope; ST.scopeLabel = r.scopeLabel; }
      out.push(...list);
      if (list.length < 200) break;
    }
    return out;
  }
  function filtered() {
    const okS = (STATUS_SETS[ST.status] || STATUS_SETS.active).ok;
    return ST.rows.filter(d => {
      const dt = day(d.document_date);   // ตัดเวลาออก — ถ้าเซิร์ฟเวอร์ส่งแบบมีเวลา วันสุดท้ายของช่วงจะหลุด
      if (ST.from && dt < ST.from) return false;
      if (ST.to && dt > ST.to) return false;
      if (ST.branch === '__central' && brOf(d)) return false;
      if (ST.branch && ST.branch !== '__central' && brOf(d) !== ST.branch) return false;
      return okS(d.status);
    }).sort((a, b) => day(a.document_date).localeCompare(day(b.document_date)) || String(a.document_number).localeCompare(String(b.document_number)));
  }

  /** ข้อมูลรายงานรูปแบบเดียวกับ ReportExport (kpis + sheets) */
  function buildRep(list) {
    const sum = (l, f) => l.reduce((s, d) => s + n(typeof f === 'function' ? f(d) : d[f]), 0);
    const tot = sum(list, actualOf), paid = sum(list, paidOf), refund = sum(list, refundOf), owed = sum(list, owedOf), req = sum(list, 'grand_total');
    const group = (key, label) => {
      const g = {};
      list.forEach(d => { const k = key(d); (g[k] = g[k] || { n: 0, sub: 0, vat: 0, wht: 0, net: 0 }); g[k].n++; g[k].sub += n(d.subtotal); g[k].vat += n(d.vat_total); g[k].wht += n(d.wht_total); g[k].net += actualOf(d); });
      return Object.entries(g).sort((a, b) => b[1].net - a[1].net).map(([k, v]) => [label(k), v.n, r2(v.sub), r2(v.vat), r2(v.wht), r2(v.net)]);
    };
    const r2 = v => Math.round(v * 100) / 100;
    const sumCols = [{ h: 'จำนวน', w: 9, t: 'int' }, { h: 'ก่อน VAT', w: 14, t: 'money' }, { h: 'VAT', w: 12, t: 'money' }, { h: 'หัก ณ ที่จ่าย', w: 13, t: 'money' }, { h: 'ค่าใช้จ่ายจริง (บาท)', w: 15, t: 'money' }];
    const totRow = label => [label, list.length, r2(sum(list, 'subtotal')), r2(sum(list, 'vat_total')), r2(sum(list, 'wht_total')), r2(tot)];
    const byBranch = group(brOf, brName), byType = group(d => d.document_type, k => th(TYPE_TH, k)), byStatus = group(d => d.status, k => th(STATUS_TH, k));
    const brLbl = ST.branch === '__central' ? 'Back Office' : ST.branch ? `${brName(ST.branch)} (${ST.branch})` : 'ทุกสาขาในขอบเขต';
    const sheets = [];
    if (byBranch.length > 1) sheets.push({ name: 'สรุปตามสาขา', heading: 'สรุปตามสาขา', cols: [{ h: 'สาขา', w: 22 }, ...sumCols], rows: byBranch, total: totRow('รวม') });
    sheets.push({ name: 'สรุปตามประเภท', heading: 'สรุปตามประเภทเอกสาร', cols: [{ h: 'ประเภท', w: 20 }, ...sumCols], rows: byType, total: totRow('รวม') });
    sheets.push({ name: 'สรุปตามสถานะ', heading: 'สรุปตามสถานะ', cols: [{ h: 'สถานะ', w: 16 }, ...sumCols], rows: byStatus, total: totRow('รวม') });
    // สรุปตามรหัสค่าใช้จ่าย (ยอดตามสมุดรายวัน = P&L เมื่อลงบัญชีแล้ว)
    const gc = {};
    list.forEach(d => codesOf(d).forEach(c => { (gc[c.code] = gc[c.code] || { name: c.name || '', n: 0, sum: 0 }); gc[c.code].n++; gc[c.code].sum += n(c.amount); }));
    const codeRows = Object.keys(gc).sort().map(k => [k, gc[k].name, gc[k].n, r2(gc[k].sum)]);
    if (codeRows.length) sheets.push({ name: 'สรุปตามรหัสค่าใช้จ่าย', heading: 'สรุปตามรหัสค่าใช้จ่าย (ลงบัญชีแล้ว = ยอดตาม P&L ก่อน VAT ที่ขอคืนได้)',
      cols: [{ h: 'รหัส', w: 10 }, { h: 'ค่าใช้จ่าย', w: 30 }, { h: 'จำนวนเอกสาร', w: 12, t: 'int' }, { h: 'ยอด (บาท)', w: 15, t: 'money' }],
      rows: codeRows, total: ['รวม', '', codeRows.reduce((a, r) => a + r[2], 0), r2(codeRows.reduce((a, r) => a + r[3], 0))] });
    sheets.push({
      name: 'รายการค่าใช้จ่าย', heading: 'รายการค่าใช้จ่าย',
      cols: [{ h: 'วันที่', w: 11 }, { h: 'เลขที่เอกสาร', w: 16 }, { h: 'ประเภท', w: 14 }, { h: 'คู่ค้า / ผู้รับเงิน', w: 22 }, { h: 'อ้างอิง', w: 12 }, { h: 'รายการ', w: 26 }, { h: 'รหัสค่าใช้จ่าย', w: 28 }, { h: 'สาขา', w: 14 }, { h: 'ผู้ขอ', w: 14 }, { h: 'สถานะ', w: 11 }, { h: 'ก่อน VAT', w: 12, t: 'money' }, { h: 'VAT', w: 10, t: 'money' }, { h: 'หัก ณ ที่จ่าย', w: 11, t: 'money' }, { h: 'สุทธิ (ตามคำขอ)', w: 12, t: 'money' }, { h: 'จ่ายจริง', w: 11, t: 'money' }, { h: 'เงินคืน', w: 10, t: 'money' }, { h: 'ค่าใช้จ่ายจริง', w: 12, t: 'money' }, { h: 'ค้างจ่าย', w: 11, t: 'money' }],
      rows: list.map(d => [thD(d.document_date), d.document_number || '', th(TYPE_TH, d.document_type), d.partner_name || '', d.reference || '', d.item_desc || '', codesText(d), brOf(d) ? brName(brOf(d)) : 'Back Office' + (d.department ? ' · ' + d.department : ''), d.created_by_name || '', th(STATUS_TH, d.status), r2(n(d.subtotal)), r2(n(d.vat_total)), r2(n(d.wht_total)), r2(n(d.grand_total)), r2(paidOf(d)), r2(refundOf(d)), r2(actualOf(d)), r2(owedOf(d))]),
      total: ['รวม ' + list.length + ' รายการ', '', '', '', '', '', '', '', '', '', r2(sum(list, 'subtotal')), r2(sum(list, 'vat_total')), r2(sum(list, 'wht_total')), r2(req), r2(paid), r2(refund), r2(tot), r2(owed)]
    });
    const tag = `${ST.from.replace(/-/g, '')}-${ST.to.replace(/-/g, '')}`;
    return {
      key: 'EXS', title: 'Statement ค่าใช้จ่าย', landscape: true,
      docNo: `EXS-${tag}-${ST.branch && ST.branch !== '__central' ? ST.branch : ST.branch ? 'HQ' : 'ALL'}`,
      period: `ตั้งแต่ ${thLong(ST.from)} ถึง ${thLong(ST.to)}`, branch: brLbl,
      lock: ST.scope && ST.scope !== 'all' ? 'ขอบเขตข้อมูล: ' + ST.scopeLabel : 'ขอบเขตข้อมูล: ทุกแผนก ทุกสาขา',
      filter: STATUS_SETS[ST.status].label,
      fileName: `Statement ค่าใช้จ่าย ${ST.from} ถึง ${ST.to}`,
      kpis: [['ค่าใช้จ่ายจริง', baht(tot)], ['จำนวนเอกสาร', list.length + ' รายการ'], ['จ่ายแล้ว (หักเงินคืน)', baht(paid - refund)], ['เงินคืน', baht(refund)], ['ค้างจ่าย', baht(owed)], ['ภาษีซื้อ (VAT)', baht(sum(list, 'vat_total'))]],
      sheets,
      signers: ['ผู้จัดทำ', 'ผู้ตรวจสอบ (บัญชี)', 'ผู้อนุมัติ'],
      note: 'ค่าใช้จ่ายจริง = ยอดหลังเคลียร์ (จ่ายจริง − เงินคืน · ตรงกับที่ลงบัญชี) ถ้ายังไม่เคลียร์ใช้ยอดตามคำขอ · ยอดจากเอกสารรายจ่าย / ขอเบิกค่าใช้จ่าย / ใบแจ้งหนี้ซื้อในระบบ Finance ตามวันที่เอกสาร · สาขาของเอกสารเก่าที่ไม่ได้บันทึกสาขา อนุมานจากสาขาของผู้สร้างเอกสาร'
    };
  }

  function view() {
    const list = filtered(), rep = buildRep(list), rx = window.ReportExport;
    /* ทุกตัวเลือกต้องติด selected ตามค่าจริง — เดิมสองตัวแรกไม่ติด: เลือก "ส่วนกลาง" แล้วจอวาดใหม่ กล่องกลับไปโชว์ "ทุกสาขา"
     * แต่ยังกรองส่วนกลางอยู่ (รายการหาย 0) และกดเลือก "ทุกสาขา" ซ้ำก็ไม่เกิด change → ออกจากสภาพนี้ไม่ได้ (เจ้าของร้านเจอ 9 ธ.ค. 2569) */
    const sel = v => ST.branch === v ? ' selected' : '';
    const brOpts = [`<option value=""${sel('')}>ทุกสาขาในขอบเขต</option>`, `<option value="__central"${sel('__central')}>Back Office (ไม่สังกัดสาขา)</option>`]
      .concat(cmsBranches().map(b => `<option value="${esc(b.code)}"${ST.branch === b.code ? ' selected' : ''}>${esc(b.name)}</option>`)).join('');
    const stOpts = Object.entries(STATUS_SETS).map(([k, v]) => `<option value="${k}"${ST.status === k ? ' selected' : ''}>${esc(v.label)}</option>`).join('');
    const quick = [['เดือนนี้', 0], ['เดือนก่อน', -1], ['ไตรมาสนี้', 'q'], ['ปีนี้', 'y']].map(([l, k]) => `<button class="fm-btn fm-btn-sm" data-q="${k}">${l}</button>`).join('');
    const main = rep.sheets[rep.sheets.length - 1];
    return F.head('EXPENSE STATEMENT', 'Statement ค่าใช้จ่าย', 'เลือกช่วงวันที่ แล้วดาวน์โหลดเป็น PDF แบบเอกสารทางการ หรือ Excel แยกแผ่นงาน') + `
      <div class="fm-panel">
        <div class="fm-toolbar" style="align-items:flex-end">
          <label class="fm-field"><span>ตั้งแต่วันที่</span><input type="date" id="xs-from" value="${esc(ST.from)}"></label>
          <label class="fm-field"><span>ถึงวันที่</span><input type="date" id="xs-to" value="${esc(ST.to)}"></label>
          <label class="fm-field"><span>สาขา</span><select id="xs-br">${brOpts}</select></label>
          <label class="fm-field"><span>สถานะ</span><select id="xs-st">${stOpts}</select></label>
        </div>
        <div class="fm-toolbar">${quick}<span style="flex:1"></span>
          <button class="fm-btn" id="xs-reload">ดึงข้อมูลใหม่</button>
          <button class="fm-btn" id="xs-xlsx"${list.length && rx ? '' : ' disabled'}>Excel</button>
          <button class="fm-btn fm-btn-primary" id="xs-pdf"${list.length && rx ? '' : ' disabled'}>PDF Statement</button>
        </div>
      </div>
      ${ST.err ? `<div class="fm-notice bad"><span>!</span><div><b>ดึงข้อมูลไม่สำเร็จ</b><small>${esc(ST.err)}</small></div></div>` : ''}
      ${ST.scope && ST.scope !== 'all' ? `<div class="fm-notice"><span>ⓘ</span><div><b>คุณกำลังดู ${esc(ST.scopeLabel)}</b><small>Statement จะมีเฉพาะเอกสารในขอบเขตนี้ · ผู้ที่เห็นทุกแผนกทุกสาขาคือเจ้าของร้านและฝ่ายบัญชี</small></div></div>` : ''}
      ${rx ? '' : '<div class="fm-notice warn"><span>!</span><div><b>ยังสร้าง PDF ไม่ได้</b><small>เปิดหน้านี้จากเมนู Finance & Accounting ในหลังร้าน</small></div></div>'}
      <div class="fm-kpis">${rep.kpis.slice(0, 4).map(([k, v]) => `<div class="fm-kpi"><div class="fm-kpi-label">${esc(k)}</div><strong>${esc(v)}</strong></div>`).join('')}</div>
      <div class="fm-panel"><div class="fm-panel-head"><div><h2>${list.length} รายการ</h2><p>${esc(rep.period)} · ${esc(rep.branch)}</p></div></div>
        ${list.length ? `<div class="fm-table-wrap"><table class="fm-table compact"><thead><tr>${main.cols.map(c => `<th${c.t ? ' class="num"' : ''}>${esc(c.h)}</th>`).join('')}</tr></thead><tbody>${
          main.rows.slice(0, 300).map(r => `<tr>${r.map((v, i) => `<td${main.cols[i].t ? ' class="num"' : ''}>${esc(main.cols[i].t ? baht(v) : v)}</td>`).join('')}</tr>`).join('')
        }</tbody></table></div>${list.length > 300 ? '<p class="fm-muted">แสดง 300 รายการแรก — PDF / Excel ได้ครบทุกรายการ</p>' : ''}`
          : '<div class="fm-empty"><b>ไม่มีรายการในช่วงที่เลือก</b><small>ลองเปลี่ยนช่วงวันที่หรือสถานะ</small></div>'}
      </div>`;
  }

  function setQuick(k) {
    const d = new Date(); let y = d.getFullYear(), m = d.getMonth() + 1, a, b;
    if (k === 'y') { a = `${y}-01-01`; b = `${y}-12-31`; }
    else if (k === 'q') { const q0 = Math.floor((m - 1) / 3) * 3 + 1; a = `${y}-${pad(q0)}-01`; b = `${y}-${pad(q0 + 2)}-${pad(lastDay(y, q0 + 2))}`; }
    else { m += Number(k); if (m < 1) { m += 12; y--; } a = `${y}-${pad(m)}-01`; b = `${y}-${pad(m)}-${pad(lastDay(y, m))}`; }
    ST.from = a; ST.to = b;
  }
  async function load(host) {
    ST.loading = true; ST.err = '';
    try { ST.rows = await fetchAll(); } catch (e) { ST.err = (e && e.message) || String(e); ST.rows = []; }
    ST.loading = false; draw(host);
  }
  function draw(host) {
    host.innerHTML = view();
    const on = (sel, ev, fn) => host.querySelectorAll(sel).forEach(el => el.addEventListener(ev, fn));
    on('#xs-from', 'change', e => { ST.from = e.target.value; draw(host); });
    on('#xs-to', 'change', e => { ST.to = e.target.value; draw(host); });
    on('#xs-br', 'change', e => { ST.branch = e.target.value; draw(host); });
    on('#xs-st', 'change', e => { ST.status = e.target.value; draw(host); });
    on('[data-q]', 'click', e => { setQuick(e.currentTarget.dataset.q); draw(host); });
    on('#xs-reload', 'click', () => load(host));
    on('#xs-pdf', 'click', () => { const rx = window.ReportExport; if (rx) rx.toPdf(buildRep(filtered()), ST.from.slice(0, 7)); });
    on('#xs-xlsx', 'click', async e => {
      const rx = window.ReportExport, b = e.currentTarget; if (!rx) return;
      b.disabled = true; const t = b.textContent; b.textContent = 'กำลังสร้างไฟล์…';
      try { await rx.toExcel(buildRep(filtered()), ST.from.slice(0, 7)); } catch (err) { F.toast ? F.toast('สร้างไฟล์ไม่สำเร็จ: ' + err.message, 'bad') : alert(err.message); }
      b.disabled = false; b.textContent = t;
    });
  }

  F.page('statement', {
    title: 'Statement ค่าใช้จ่าย',
    async render(host) { host.innerHTML = '<div class="fm-loading"><span class="fm-spin"></span>กำลังดึงรายการ…</div>'; await load(host); },
  });
  window.FinStatement = { buildRep, ST, filtered };   // ให้เทสต์เรียกได้
})();
