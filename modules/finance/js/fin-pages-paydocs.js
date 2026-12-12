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
  const pad = x => String(x).padStart(2, '0');
  const now = new Date(), prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const ST = { month: `${prev.getFullYear()}-${pad(prev.getMonth() + 1)}`, ev: null, err: '' };
  const thMon = m => new Date(m + '-01T00:00:00').toLocaleDateString('th-TH', { month: 'long', year: 'numeric' });
  const thDT = d => d ? new Date(d).toLocaleString('th-TH', { day: 'numeric', month: 'short', year: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
  const fmt = v => (Number(v) || 0).toLocaleString('th-TH', { maximumFractionDigits: 2 });
  const STATUS = { not_sent: ['HR ยังไม่ส่งเงินเดือนเดือนนี้', 'warn'], pending: ['HR ส่งแล้ว · รอ Owner อนุมัติ', 'warn'], posted: ['Owner อนุมัติแล้ว · ลงบัญชีแล้ว', 'ok'] };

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
      <div class="fm-toolbar" style="margin:12px 0 0"><button class="fm-btn fm-btn-primary" data-pd="pdf">ดาวน์โหลด PDF</button><button class="fm-btn fm-btn-light" data-pd="xlsx">Excel</button>${ev.status === 'pending' && F.can('approve') ? '<button class="fm-btn fm-btn-light" data-go="#approvals">ไปอนุมัติเงินเดือน</button>' : ''}</div></section>`;
    if ((ev.entries || []).length) h += `<section class="fm-panel"><div class="fm-panel-head"><h2>ยอดที่ส่งเข้า Finance</h2></div>${F.table([
      { h: 'สาขา', f: x => esc(F.branch(x.branch_code, x.branch_code ? '' : 'Back Office')) }, { h: 'เลขที่สมุดรายวัน', f: x => esc(x.journal_number) },
      { h: 'สถานะ', f: x => x.status === 'posted' ? '<span class="fm-badge ok">ลงบัญชีแล้ว</span>' : '<span class="fm-badge warn">รออนุมัติ</span>' }, { h: 'ยอดรวม', num: 1, f: x => F.money(x.total) }], ev.entries, { compact: true })}</section>`;
    h += `<section class="fm-panel"><div class="fm-panel-head"><h2>OT และผู้อนุมัติ</h2></div>${F.table([
      { h: 'วันที่', f: x => esc(F.thDate ? F.thDate(x.date) : x.date) }, { h: 'พนักงาน', f: x => esc((ppl.find(p => p.empId === x.empId) || {}).name || x.empId) },
      { h: 'เวลา', f: x => esc([x.startTime, x.endTime].filter(Boolean).join('–')) }, { h: 'อนุมัติ (ชม.)', num: 1, f: x => x.status === 'อนุมัติ' ? fmt(P.hrs(x.otOk !== '' && x.otOk != null ? x.otOk : x.minutes)) : '–' },
      { h: 'สถานะ', f: x => esc(x.status || '') }, { h: 'ผู้อนุมัติ', f: x => esc(x.decidedBy || '–') }], ot, { compact: true, empty: 'ไม่มีคำขอ OT ในเดือนนี้' })}</section>`;
    h += `<p class="sub">รายละเอียดลงเวลารายวัน · การลา · คำขอแก้เวลา อยู่ในไฟล์ PDF / Excel · ไม่แสดงเงินเดือนรายคน (ตามกติกาการเห็นเงินเดือน)</p>`;
    host.innerHTML = h;
  }
  F.page('paydocs', {
    title: 'เอกสารประกอบเงินเดือน',
    async render(host) {
      host.onchange = e => { if (e.target.id === 'pdM' && /^\d{4}-\d{2}$/.test(e.target.value)) { ST.month = e.target.value; load(host); } };
      host.onclick = async e => {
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
