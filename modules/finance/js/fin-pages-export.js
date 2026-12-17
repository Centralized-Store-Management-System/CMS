/* fin-pages-export.js — Export รายการการเงินทุกสาขา (เจ้าของร้านสั่ง: ดูได้ว่ารายการไหนมาจาก Location ไหน)
 *
 * ครอบคลุม "ทุกเอกสารการเงิน" — เบิกค่าใช้จ่าย · รายรับ/ลูกหนี้ · รายจ่าย/เจ้าหนี้ ฯลฯ
 *
 * เรื่องสาขา (Location) — อ่านก่อนแก้:
 *   finance.documents เพิ่งมีคอลัมน์ branch_code · เอกสารที่สร้างหลังจากนี้จะบันทึกสาขาไว้จริง
 *   เอกสารเก่า 10 รายการไม่มีค่านี้ เพราะ 8 รายการ "ลงบัญชีแล้ว" และ finance.guard_locked_transition()
 *   ห้ามแก้ทุกคอลัมน์ของเอกสารที่ปิดแล้ว (ถูกต้องตามหลักบัญชี — จะแก้ต้องออกใบกลับรายการ)
 *   → หน้านี้จึง "อนุมาน" สาขาจากผู้สร้างเอกสาร (created_by → ผู้ใช้ CMS → สาขาหลัก)
 *     และ **ติดป้ายว่าอนุมาน** ไม่ปนกับของที่บันทึกไว้จริง · ในไฟล์ CSV แยกเป็นคอลัมน์ "ที่มาของสาขา"
 *
 * ไฟล์ใหม่ ไม่แก้หน้าเดิม · ลงทะเบียนผ่าน FIN.page() เหมือนหน้าอื่น
 */
(function () {
  'use strict';
  const F = window.FIN; if (!F || !F.page) return;
  const { api, esc, baht } = F;

  const TYPE_TH = {
    expense_request: 'ขอเบิกค่าใช้จ่าย', expense: 'รายจ่าย', purchase_invoice: 'ใบแจ้งหนี้ซื้อ',
    sales_invoice: 'ใบแจ้งหนี้ขาย', receipt: 'ใบเสร็จรับเงิน', credit_note: 'ใบลดหนี้', debit_note: 'ใบเพิ่มหนี้',
  };
  const STATUS_TH = {
    draft: 'ร่าง', submitted: 'ส่งตรวจแล้ว', approved: 'อนุมัติแล้ว', posted: 'ลงบัญชีแล้ว',
    paid: 'จ่ายแล้ว', voided: 'ยกเลิก', reversed: 'กลับรายการ', returned: 'ตีกลับ',
  };
  const th = (m, k) => m[k] || k || '';

  /* ทะเบียนสาขาและผู้ใช้จากฝั่ง CMS (หน้านี้ฝังอยู่ในหลังร้าน จึงอ่านได้ตรง ๆ ไม่ต้องยิง API เพิ่ม) */
  function cmsBranches() {
    const S0 = (typeof S !== 'undefined' ? S : window.S), t = S0 && S0.t;
    return (t && t.branches) || [];
  }
  function branchNameOf(code) {
    if (!String(code || '').trim()) return 'Back Office';
    const b = cmsBranches().find(x => x.code === code);
    return (b && b.name) || code;
  }
  /** คืน [รหัสสาขา, ที่มา] — เซิร์ฟเวอร์คำนวณมาให้แล้ว (branch_eff / branch_src)
   *  recorded = เอกสารบันทึกสาขาไว้เอง · creator = ถอยไปใช้สาขาของผู้สร้าง · none = ไม่สังกัดสาขา */
  const SRC_TH = { recorded: 'บันทึกไว้', creator: 'จากผู้สร้างเอกสาร', none: 'Back Office' };
  function branchOf(d) {
    const code = String(d.branch_eff || d.branch_code || '').trim();
    const src = d.branch_src || (code ? 'recorded' : 'none');
    return [code, SRC_TH[src] || src];
  }

  const ST = { rows: [], from: '', to: '', branch: '', kind: '', loading: false, err: '', scope: '', scopeLabel: '' };

  async function fetchAll() {
    const out = [];
    for (let off = 0; off < 5000; off += 200) {
      const p = { limit: 200, offset: off, strict: 1 };   // Export: พนักงานได้เฉพาะสาขา/แผนกตัวเอง · Owner และแผนก Finance ได้ทุกที่ (ตัดสินที่เซิร์ฟเวอร์)
      if (ST.kind) p.kind = ST.kind;
      const r = await api.get('documents', p);
      const list = (r && r.items) || [];
      // เซิร์ฟเวอร์เป็นคนกำหนดว่าเห็นของใครได้บ้าง (finance-api/scope.ts) — เก็บคำอธิบายมาบอกผู้ใช้ตรงๆ
      if (r && r.scopeLabel) { ST.scope = r.scope; ST.scopeLabel = r.scopeLabel; }
      out.push(...list);
      if (list.length < 200) break;
    }
    return out;
  }

  function filtered() {
    return ST.rows.filter(d => {
      if (ST.from && String(d.document_date) < ST.from) return false;
      if (ST.to && String(d.document_date) > ST.to) return false;
      if (ST.branch === '__central') return !branchOf(d)[0];
      if (ST.branch && branchOf(d)[0] !== ST.branch) return false;
      return true;
    });
  }

  const COLUMNS = ['เลขที่เอกสาร', 'วันที่', 'ประเภท', 'สถานะ', 'สาขา', 'รหัสสาขา', 'ที่มาของสาขา',
    'ผู้สร้างเอกสาร', 'คู่ค้า', 'เลขที่อ้างอิง', 'รายการ', 'รหัสค่าใช้จ่าย', 'ก่อน VAT', 'VAT', 'หัก ณ ที่จ่าย', 'รวมสุทธิ (ตามคำขอ)',
    'สถานะเคลียร์', 'จ่ายจริง', 'เงินคืน (โอนคืน)', 'ค่าใช้จ่ายจริง', 'วันที่เคลียร์', 'เลขอ้างอิงการจ่าย'];
  const MONEY_COLS = [12, 13, 14, 15, 17, 18, 19];   // คอลัมน์ที่เป็นตัวเงิน (จัดชิดขวา + ใส่ทศนิยม)
  // ยอดจริง (17 ธ.ค. 2569): เคลียร์ตรวจแล้ว = ค่าใช้จ่ายจริง = จ่ายจริง − เงินคืน (ตรงกับที่ลงบัญชี / P&L) · ยังไม่เคลียร์ = ยอดตามคำขอ
  const cleared = d => d.clearance_status === 'verified' && d.clearance_expense != null;
  const actualOf = d => cleared(d) ? Number(d.clearance_expense) || 0 : Number(d.grand_total) || 0;
  const dead = d => d.status === 'voided' || d.status === 'reversed';   // ยกเลิก / กลับรายการ ไม่รวมยอด
  const d10 = v => String(v || '').slice(0, 10);
  // รหัสค่าใช้จ่าย (17 ธ.ค. 2569): ลงบัญชีแล้ว = ตามสมุดรายวัน (แยกตามใบเสร็จ · ตรงกับ P&L) · ยังไม่ลง = ตามเอกสาร
  const codesOf = d => Array.isArray(d.expense_codes) ? d.expense_codes.filter(c => c && c.code) : [];
  const fmt2 = v => (Number(v) || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const codesText = d => codesOf(d).map(c => `${c.code} ${c.name || ''}`.trim() + (codesOf(d).length > 1 ? ' ' + fmt2(c.amount) : '')).join(' · ');
  const CLR_TH = { draft: 'ร่าง', submitted: 'รอตรวจ', owner_approved: 'เจ้าของอนุมัติ', verified: 'ตรวจแล้ว', returned: 'ตีกลับ' };

  function aoa(list) {
    return [COLUMNS].concat(list.map(d => {
      const [code, src] = branchOf(d);
      return [d.document_number || '', d10(d.document_date), th(TYPE_TH, d.document_type), th(STATUS_TH, d.status),
        code ? branchNameOf(code) : 'Back Office' + (d.department ? ' · ' + d.department : ''), code || '', src,
        d.created_by_name || (d.created_by === 'owner' ? 'เจ้าของร้าน' : (d.created_by || '')),
        d.partner_name || '', d.reference || '', d.item_desc || '', codesText(d),
        Number(d.subtotal) || 0, Number(d.vat_total) || 0, Number(d.wht_total) || 0, Number(d.grand_total) || 0,
        d.clearance_status ? (CLR_TH[d.clearance_status] || d.clearance_status) : 'ยังไม่เคลียร์',
        d.clearance_paid != null ? Number(d.clearance_paid) : d.clearance_amount == null ? '' : Number(d.clearance_amount),
        d.clearance_refund == null ? '' : Number(d.clearance_refund),
        dead(d) ? 0 : actualOf(d),
        d10(d.clearance_date), d.clearance_ref || ''];
    }));
  }

  function download(list) {
    const cell = v => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
    const csv = aoa(list).map(r => r.map(cell).join(',')).join('\n');
    const name = 'รายการการเงิน' + (ST.branch ? '-' + branchNameOf(ST.branch === '__central' ? '' : ST.branch) : '-ทุกสาขา')
      + (ST.from || ST.to ? `-${ST.from || 'เริ่มต้น'}_${ST.to || 'ล่าสุด'}` : '') + '.csv';
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));   // BOM ให้ Excel อ่านภาษาไทยถูก
    a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  function summary(list) {
    const by = {};
    list.forEach(d => {
      const [code] = branchOf(d);
      const k = code || '__central' + (d.department ? ':' + d.department : '');   // ไม่สังกัดสาขา แยกตามแผนก
      (by[k] = by[k] || { n: 0, sum: 0 }).n++;
      if (!dead(d)) by[k].sum += actualOf(d);
    });
    const keys = Object.keys(by).sort();
    if (!keys.length) return '';
    return `<table class="fm-table"><thead><tr><th>สาขา</th><th style="text-align:right">จำนวนรายการ</th><th style="text-align:right">ค่าใช้จ่ายจริง (ไม่รวมยกเลิก)</th></tr></thead><tbody>${
      keys.map(k => `<tr><td>${esc(k.startsWith('__central') ? 'Back Office' + (k.includes(':') ? ' · ' + k.split(':')[1] : '') : branchNameOf(k))}</td><td style="text-align:right">${by[k].n}</td><td style="text-align:right">${baht(by[k].sum)}</td></tr>`).join('')
    }<tr><td><b>รวมทุกสาขา</b></td><td style="text-align:right"><b>${list.length}</b></td><td style="text-align:right"><b>${baht(list.reduce((s, d) => s + (dead(d) ? 0 : actualOf(d)), 0))}</b></td></tr></tbody></table>`;
  }

  function byCode(list) {
    const g = {};
    list.filter(d => !dead(d)).forEach(d => codesOf(d).forEach(c => { const k = c.code; (g[k] = g[k] || { name: c.name || '', n: 0, sum: 0 }); g[k].n++; g[k].sum += Number(c.amount) || 0; }));
    const keys = Object.keys(g).sort();
    if (!keys.length) return '';
    const tot = keys.reduce((s, k) => s + g[k].sum, 0);
    return `<table class="fm-table"><thead><tr><th>รหัส</th><th>ค่าใช้จ่าย</th><th style="text-align:right">จำนวนเอกสาร</th><th style="text-align:right">ยอด</th></tr></thead><tbody>${
      keys.map(k => `<tr><td>${esc(k)}</td><td>${esc(g[k].name)}</td><td style="text-align:right">${g[k].n}</td><td style="text-align:right">${baht(g[k].sum)}</td></tr>`).join('')
    }<tr><td colspan="3"><b>รวม</b></td><td style="text-align:right"><b>${baht(tot)}</b></td></tr></tbody></table><p class="fm-muted" style="margin:6px 0 0">ลงบัญชีแล้วใช้ยอดตามสมุดรายวัน (ก่อน VAT ที่ขอคืนได้ · ตรงกับ P&L) · ยังไม่ลงบัญชีใช้ยอดตามเอกสาร · ไม่รวมใบยกเลิก</p>`;
  }

  function view() {
    const list = filtered();
    const guessed = list.filter(d => branchOf(d)[1] === 'อนุมานจากผู้ขอ').length;
    const brOpts = ['<option value="">ทุกสาขา</option>', '<option value="__central">Back Office (ไม่สังกัดสาขา)</option>']
      .concat(cmsBranches().filter(b => ST.scope === 'all' || ST.rows.some(d => branchOf(d)[0] === b.code)).map(b => `<option value="${esc(b.code)}"${ST.branch === b.code ? ' selected' : ''}>${esc(b.name)}</option>`)).join('');   // ไม่ใช่ผู้เห็นทั้งหมด: แสดงเฉพาะสาขาที่มีในขอบเขตตัวเอง
    return `
      <div class="fm-card">
        <div class="fm-row" style="gap:10px;flex-wrap:wrap;align-items:flex-end">
          <label>ตั้งแต่วันที่<input type="date" id="fx-from" value="${esc(ST.from)}"></label>
          <label>ถึงวันที่<input type="date" id="fx-to" value="${esc(ST.to)}"></label>
          <label>สาขา<select id="fx-br">${brOpts}</select></label>
          <label>ประเภท<select id="fx-kind">
            <option value=""${ST.kind ? '' : ' selected'}>ทุกเอกสาร</option>
            <option value="expense"${ST.kind === 'expense' ? ' selected' : ''}>รายจ่าย / เบิกค่าใช้จ่าย</option>
            <option value="income"${ST.kind === 'income' ? ' selected' : ''}>รายรับ / ลูกหนี้</option>
          </select></label>
          <button class="fm-btn" id="fx-reload">ดึงข้อมูลใหม่</button>
          <button class="fm-btn fm-btn-primary" id="fx-csv"${list.length ? '' : ' disabled'}>ดาวน์โหลด CSV (${list.length})</button>
        </div>
      </div>
      ${ST.err ? `<div class="fm-notice"><span>⚠</span><div><b>ดึงข้อมูลไม่สำเร็จ</b><small>${esc(ST.err)}</small></div></div>` : ''}
      ${ST.scope && ST.scope !== 'all' ? `<div class="fm-notice"><span>ⓘ</span><div><b>คุณกำลังดู ${esc(ST.scopeLabel)}</b><small>ไฟล์ที่ดาวน์โหลดจะมีเท่าที่เห็นในหน้านี้ · ผู้ที่เห็นทุกแผนกทุกสาขาคือเจ้าของร้านและแผนก Finance (ยกเว้น Finance Controller)</small></div></div>` : ''}
      ${guessed ? `<div class="fm-notice"><span>ⓘ</span><div><b>${guessed} รายการยังไม่ได้บันทึกสาขาไว้</b><small>เป็นเอกสารที่สร้างก่อนระบบเก็บสาขา ระบบอนุมานให้จากสาขาของผู้สร้างเอกสาร และกำกับไว้ในคอลัมน์ "ที่มาของสาขา" ว่า “อนุมานจากผู้ขอ” — เอกสารที่ลงบัญชีแล้วแก้ย้อนหลังไม่ได้ตามหลักบัญชี เอกสารที่สร้างใหม่จะบันทึกสาขาไว้จริง</small></div></div>` : ''}
      <div class="fm-card"><h3>สรุปตามสาขา</h3>${summary(list) || '<p class="fm-muted">ไม่มีรายการในช่วงที่เลือก</p>'}</div>
      ${ST.kind !== 'income' && byCode(list) ? `<div class="fm-card"><h3>สรุปตามรหัสค่าใช้จ่าย</h3>${byCode(list)}</div>` : ''}
      <div class="fm-card"><h3>รายการ ${list.length} รายการ</h3>
        <div style="overflow:auto"><table class="fm-table"><thead><tr>${COLUMNS.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${
          aoa(list).slice(1, 201).map(r => `<tr>${r.map((v, i) => {
            const m = MONEY_COLS.indexOf(i) >= 0;
            return `<td${m ? ' style="text-align:right"' : ''}>${esc(m && v !== '' ? baht(v) : v)}</td>`;
          }).join('')}</tr>`).join('')
        }</tbody></table></div>
        ${list.length > 200 ? '<p class="fm-muted">แสดง 200 รายการแรก — ไฟล์ CSV จะได้ครบทุกรายการ</p>' : ''}
      </div>`;
  }

  async function load(host) {
    ST.loading = true; ST.err = '';
    try { ST.rows = await fetchAll(); } catch (e) { ST.err = (e && e.message) || String(e); ST.rows = []; }
    ST.loading = false;
    draw(host);
  }
  function draw(host) {
    host.innerHTML = view();
    const on = (id, ev, fn) => { const el = host.querySelector('#' + id); if (el) el.addEventListener(ev, fn); };
    on('fx-from', 'change', e => { ST.from = e.target.value; draw(host); });
    on('fx-to', 'change', e => { ST.to = e.target.value; draw(host); });
    on('fx-br', 'change', e => { ST.branch = e.target.value; draw(host); });
    on('fx-kind', 'change', e => { ST.kind = e.target.value; load(host); });
    on('fx-reload', 'click', () => load(host));
    on('fx-csv', 'click', () => download(filtered()));
  }

  F.page('export', {
    title: 'Export รายการทุกสาขา',
    async render(host) {
      host.innerHTML = '<div class="fm-card"><p class="fm-muted">กำลังดึงรายการ…</p></div>';
      await load(host);
    },
  });
})();
