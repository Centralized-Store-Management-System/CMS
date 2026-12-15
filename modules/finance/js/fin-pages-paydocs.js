/* fin-pages-paydocs.js — Finance › บัญชี › เอกสารประกอบเงินเดือน (12 ธ.ค. 2569 · เจ้าของร้าน)
 * ให้ฝ่ายบัญชี / ผู้ตรวจสุดท้าย / Owner ตรวจเงินเดือนที่ HR ส่งเข้ามา และดูย้อนหลังได้ทุกเดือน:
 *   ลงเวลารายวัน · OT + ผู้อนุมัติ · การลา · คำขอแก้เวลา · ยอดที่ส่งต่อสาขา
 * ข้อมูล = สำเนา ณ ตอน HR กดส่ง (finance.payroll_evidence) · ไม่มีเงินรายคน (กติกา Salary Privacy)
 * PDF / Excel = js/payroll-evidence.js → js/report-export.js (หน้าตาเดียวกับรายงานหลังร้าน)
 * ไฟล์ใหม่ ไม่แก้หน้าเดิม · ลงทะเบียนผ่าน FIN.page() */
(function () {
  'use strict';
  const F = window.FIN; if (!F || !F.page) return;
  const { esc } = F;
  // ช่วงจ่ายเงินเดือน (15 ธ.ค. 2569): fin-payroll-pay.js โหลดคู่กับหน้านี้ (ตัวโหลดหน้า Finance รับไฟล์เดียวต่อหน้า)
  const PP_SRC = String((document.currentScript && document.currentScript.src) || '').replace(/fin-pages-paydocs\.js.*$/, 'fin-payroll-pay.js?v=1.0.0');
  if (PP_SRC && !window.FinPayrollPay && !document.querySelector('script[data-fpp]')) { const sc = document.createElement('script'); sc.src = PP_SRC; sc.dataset.fpp = '1'; document.head.appendChild(sc); }
  const pad = x => String(x).padStart(2, '0');
  const now = new Date(), prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const ST = { month: `${prev.getFullYear()}-${pad(prev.getMonth() + 1)}`, ev: null, err: '' };
  const thMon = m => new Date(m + '-01T00:00:00').toLocaleDateString('th-TH', { month: 'long', year: 'numeric' });
  const thDT = d => d ? new Date(d).toLocaleString('th-TH', { day: 'numeric', month: 'short', year: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
  const fmt = v => (Number(v) || 0).toLocaleString('th-TH', { maximumFractionDigits: 2 });
  // HR ส่ง → Finance ตรวจ (หน้านี้) → Owner อนุมัติ → เข้างบกำไรขาดทุน (14 ธ.ค. 2569)
  const STATUS = { not_sent: ['HR ยังไม่ส่งเงินเดือนเดือนนี้', 'warn'], returned: ['ตีกลับให้ HR แล้ว · รอ HR ส่งใหม่', 'bad'], pending: ['HR ส่งแล้ว · รอ Finance ตรวจ', 'warn'], checked: ['Finance ตรวจแล้ว · รอ Owner อนุมัติ', 'warn'], posted: ['Owner อนุมัติแล้ว · ลงบัญชีแล้ว', 'ok'] };
  const CHECKERS = ['approver', 'accountant', 'verifier'];   // ตรงกับ PAY_CHECKERS ใน finance-api/payroll.ts
  const myRole = () => ((F.session || {}).actor || {}).role || '';

  async function load(host) {
    ST.err = ''; ST.ev = null;
    host.innerHTML = '<div class="fm-loading"><span class="fm-spin"></span>กำลังโหลดเอกสารประกอบ…</div>';
    try { if (!window.PAYDOC) throw new Error('ยังโหลดตัวสร้างรายงานไม่เสร็จ'); ST.ev = await window.PAYDOC.fetchEvidence(ST.month); }
    catch (e) { ST.err = e.message; }
    draw(host);
  }
  function draw(host) {
    const ev = ST.ev, d = (ev && ev.data) || {};
    const [lab, cls] = ev ? (STATUS[ev.status] || STATUS.not_sent) : ['', ''];
    let h = F.head('PAYROLL DOCUMENTS', 'เอกสารประกอบเงินเดือน', 'ลงเวลา · OT · การลา · แก้เวลา พร้อมผู้อนุมัติ — สำเนา ณ ตอน HR ส่ง ดูย้อนหลังได้ทุกเดือน',
      `<label class="fm-field" style="margin:0"><span>เดือน</span><input type="month" id="pdM" value="${esc(ST.month)}"></label>`);
    if (ST.err) return void (host.innerHTML = h + `<div class="fm-notice bad"><span>!</span><div><b>${esc(ST.err)}</b></div></div>`);
    const P = window.PAYDOC, ppl = d.people || [], ot = d.ot || [];
    const otAppr = ot.filter(o => o.status === 'อนุมัติ').reduce((a, o) => a + (Number(o.otOk !== '' && o.otOk != null ? o.otOk : o.minutes) || 0), 0);
    h += `<section class="fm-panel"><div class="fm-panel-head"><h2>${esc(thMon(ST.month))}</h2><span class="fm-badge ${cls}">${esc(lab)}</span></div>
      <p class="sub" style="margin:0 0 10px">${ev.snapshot ? `สำเนาที่ HR ส่งเมื่อ ${esc(thDT(ev.sent_at))} โดย ${esc(ev.sent_by || '')} — ตรงกับยอดที่ส่งเข้า Finance` : 'ยังไม่มีสำเนาที่ส่ง — แสดงข้อมูลล่าสุดจากระบบลงเวลา'}</p>
      <div class="fm-kpis">${[['พนักงาน', ppl.length + ' คน'], ['ชั่วโมงทำงาน', fmt(P.hrs(ppl.reduce((a, p) => a + (Number(p.workMin) || 0), 0)))], ['OT อนุมัติ', fmt(P.hrs(otAppr)) + ' ชม.'], ['คำขอ OT', ot.length + ' รายการ']].map(([k, v]) => `<div class="fm-kpi"><div class="fm-kpi-label">${esc(k)}</div><strong>${esc(v)}</strong></div>`).join('')}</div>
      <div class="fm-toolbar" style="margin:12px 0 0"><button class="fm-btn fm-btn-primary" data-pd="pdf">ดาวน์โหลด PDF</button><button class="fm-btn fm-btn-light" data-pd="xlsx">Excel</button>${ev.status === 'checked' && F.can('approve') ? '<button class="fm-btn fm-btn-primary" data-go="#approvals">ไปอนุมัติเงินเดือน</button>' : ''}</div>
      ${ev.status === 'pending' && CHECKERS.includes(myRole()) ? `<div class="fm-notice" style="margin:12px 0 0"><span>✓</span><div><b>ตรวจเงินเดือนก่อนส่งให้ Owner</b><small>เทียบชั่วโมงทำงาน OT และผู้อนุมัติ กับยอดที่ส่งเข้ามา แล้วเลือก</small>
        <div class="fm-toolbar" style="margin:8px 0 0"><button class="fm-btn fm-btn-primary" data-ck="ok">ตรวจแล้ว · ส่งให้ Owner อนุมัติ</button><button class="fm-btn fm-btn-light" data-ck="return">ส่งกลับให้ HR แก้</button><button class="fm-btn fm-btn-ghost ff-rej" data-ck="reject">ไม่อนุมัติ</button></div></div></div>` : ''}
      ${ev.status === 'pending' && !CHECKERS.includes(myRole()) ? '<p class="sub" style="margin:10px 0 0">รอฝ่าย Finance (Finance Manager · บัญชี · Finance Controller) ตรวจก่อน Owner จึงอนุมัติได้</p>' : ''}
      ${ev.status === 'checked' ? `<p class="sub" style="margin:10px 0 0">Finance ตรวจแล้ว${(ev.entries || [])[0] && ev.entries[0].checked_at ? ' เมื่อ ' + esc(thDT(ev.entries[0].checked_at)) : ''}</p>` : ''}
      ${ev.status === 'returned' ? `<p class="sub" style="margin:10px 0 0">เหตุผลที่ตีกลับ: ${esc(((ev.entries || []).find(e => e.note) || {}).note || '')}</p>` : ''}</section>`;
    if ((ev.entries || []).length) h += `<section class="fm-panel"><div class="fm-panel-head"><h2>ยอดที่ส่งเข้า Finance</h2></div>${F.table([
      { h: 'สาขา / แผนก', f: x => esc(F.branch(x.branch_code, [x.department_no, x.department].filter(Boolean).join(' '))) }, { h: 'เลขที่สมุดรายวัน', f: x => esc(x.journal_number) },
      { h: 'สถานะ', f: x => x.status === 'posted' ? '<span class="fm-badge ok">ลงบัญชีแล้ว</span>' : x.status === 'draft' ? '<span class="fm-badge bad">ตีกลับ</span>' : x.checked ? '<span class="fm-badge warn">ตรวจแล้ว · รอ Owner</span>' : '<span class="fm-badge warn">รอ Finance ตรวจ</span>' }, { h: 'ยอดรวม', num: 1, f: x => F.money(x.total) }], ev.entries, { compact: true })}</section>`;
    h += `<section class="fm-panel"><div class="fm-panel-head"><h2>OT และผู้อนุมัติ</h2></div>${F.table([
      { h: 'วันที่', f: x => esc(F.thDate ? F.thDate(x.date) : x.date) }, { h: 'พนักงาน', f: x => esc((ppl.find(p => p.empId === x.empId) || {}).name || x.empId) },
      { h: 'เวลา', f: x => esc([x.startTime, x.endTime].filter(Boolean).join('–')) }, { h: 'อนุมัติ (ชม.)', num: 1, f: x => x.status === 'อนุมัติ' ? fmt(P.hrs(x.otOk !== '' && x.otOk != null ? x.otOk : x.minutes)) : '–' },
      { h: 'สถานะ', f: x => esc(x.status || '') }, { h: 'ผู้อนุมัติ', f: x => esc(x.decidedBy || '–') }], ot, { compact: true, empty: 'ไม่มีคำขอ OT ในเดือนนี้' })}</section>`;
    h += `<p class="sub">รายละเอียดลงเวลารายวัน · การลา · คำขอแก้เวลา อยู่ในไฟล์ PDF / Excel · ไม่แสดงเงินเดือนรายคน (ตามกติกาการเห็นเงินเดือน)</p>`;
    host.innerHTML = h + '<div id="pdPay"></div>';
    const mountPay = () => window.FinPayrollPay && window.FinPayrollPay.mount(host.querySelector('#pdPay'), ST.month);
    if (window.FinPayrollPay) mountPay(); else setTimeout(mountPay, 800);
  }
  F.page('paydocs', {
    title: 'เอกสารประกอบเงินเดือน',
    async render(host) {
      host.onchange = e => { if (e.target.id === 'pdM' && /^\d{4}-\d{2}$/.test(e.target.value)) { ST.month = e.target.value; load(host); } };
      host.onclick = async e => {
        const ck = e.target.closest('[data-ck]');
        if (ck && ck.dataset.ck === 'reject') {
          if (await F.reject(ck, 'เงินเดือน' + thMon(ST.month), n => F.api.post('payroll.check', { month: ST.month, decision: 'reject', note: n }), 'ไม่อนุมัติแล้ว — HR ต้องส่งเงินเดือนชุดใหม่')) { F.refreshBadges && F.refreshBadges(); load(host); }
          return;
        }
        if (ck) {
          const ret = ck.dataset.ck === 'return';
          const note = ret ? await F.ask('ตีกลับเงินเดือนให้ HR', 'HR จะเห็นเหตุผล แก้ไขแล้วกดส่งใหม่', { input: true, required: true, label: 'เหตุผล' }) : '';
          if (ret && !note) return;
          if (!ret && !(await F.ask('ยืนยันตรวจเงินเดือน' + thMon(ST.month), 'ส่งต่อให้ Owner อนุมัติลงบัญชี', { ok: 'ตรวจแล้ว' }))) return;
          if (await F.run(ck, () => F.api.post('payroll.check', { month: ST.month, decision: ret ? 'return' : 'ok', note }), ret ? 'ตีกลับให้ HR แล้ว' : 'ตรวจแล้ว · ส่งให้ Owner อนุมัติ')) { F.refreshBadges && F.refreshBadges(); load(host); }
          return;
        }
        const b = e.target.closest('[data-pd]'); if (!b) return;
        const t = b.textContent; b.disabled = true; b.textContent = 'กำลังสร้าง…';
        try { await window.PAYDOC.open(ST.month, b.dataset.pd); } catch (er) { F.toast(er.message, 'bad'); }
        b.disabled = false; b.textContent = t;
      };
      await load(host);
    },
  });
  window.FinPaydocs = { ST };
})();
