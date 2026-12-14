/* เอกสารประกอบการจ่ายเงินเดือน (12 ธ.ค. 2569 · เจ้าของร้าน: "Record ลงเวลา export PDF สวยงาม + ตาราง OT + ผู้อนุมัติ ไว้ให้ Finance ตรวจสอบหรือดูย้อนหลัง")
 * ข้อมูลจาก finance-api ?action=payroll-evidence (ส่งแล้ว = สำเนา ณ ตอน HR กดส่ง · ยังไม่ส่ง = ล่าสุด)
 * รายงาน: สรุปรายคน · OT + ผู้อนุมัติ · การลา · คำขอแก้เวลา · ลงเวลารายวัน · ยอดที่ส่ง Finance ต่อสาขา
 * ไม่มีเงินรายคน (กติกา Salary Privacy) · PDF / Excel ใช้ตัวสร้างกลาง js/report-export.js (หน้าตาเดียวกับรายงานอื่น)
 * ใช้ทั้งหน้า Payroll (HR) และ Finance › เอกสารประกอบเงินเดือน */
(function () {
  'use strict';
  const API = String(window.AMZ_API || '').replace(/\/backoffice[^/]*$/, '') + '/finance-api';
  const n = v => Number(v) || 0;
  const hrs = m => Math.round(n(m) / 60 * 100) / 100;
  const S0 = () => (typeof S !== 'undefined' ? S : window.S);
  const brName = c => { if (!String(c || '').trim()) return 'Back Office'; const t = S0() && S0().t; const b = t && (t.branches || []).find(x => x.code === c); return (b && b.name) || c; };
  const thD = d => d ? new Date(String(d).slice(0, 10) + 'T00:00:00').toLocaleDateString('th-TH', { weekday: 'short', day: 'numeric', month: 'short' }) : '';
  const thDT = d => d ? new Date(d).toLocaleString('th-TH', { day: 'numeric', month: 'short', year: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
  const thMon = m => new Date(m + '-01T00:00:00').toLocaleDateString('th-TH', { month: 'long', year: 'numeric' });
  const ST = { approved: 'อนุมัติ', pending: 'รออนุมัติ', rejected: 'ไม่อนุมัติ' };

  async function fetchEvidence(m) {
    const res = await fetch(API + '?action=payroll-evidence&month=' + encodeURIComponent(m), { headers: { 'x-cms-session': String((S0() && S0().token) || '') }, cache: 'no-store' });
    const j = await res.json().catch(() => ({}));
    if (!res.ok || !j.ok) throw new Error(j.error || 'โหลดเอกสารประกอบไม่สำเร็จ');
    return j.data;
  }
  /** สร้างรายงานจากข้อมูลเซิร์ฟเวอร์ (รูปแบบเดียวกับ ReportExport.R) */
  function report(ev, m) {
    const d = ev.data || {}, ppl = d.people || [], byId = Object.fromEntries(ppl.map(p => [p.empId, p]));
    const who = id => { const p = byId[id]; return p ? (p.name || p.nickname || p.code) + (p.code ? ' (' + p.code + ')' : '') : id; };
    const otApproved = o => o.status === 'อนุมัติ' ? (o.otOk !== '' && o.otOk != null ? n(o.otOk) : n(o.minutes)) : 0;
    const ot = d.ot || [], lv = d.leaves || [], fx = d.fixes || [], att = d.attendance || [];
    const otAppr = ot.reduce((a, o) => a + otApproved(o), 0);
    const lvDays = lv.filter(l => l.status === 'อนุมัติ').reduce((a, l) => a + n(l.days), 0);
    const sent = ev.status === 'posted' ? 'ส่ง Finance แล้ว · Owner อนุมัติแล้ว' : ev.status === 'pending' ? 'ส่ง Finance แล้ว · รอ Owner อนุมัติ' : 'ยังไม่ส่ง Finance';
    const lock = ev.snapshot ? `${sent} · สำเนา ณ ${thDT(ev.sent_at)} โดย ${ev.sent_by || ''}` : `${sent} · ข้อมูลล่าสุด (ยังไม่ใช่สำเนาที่ส่ง)`;
    const sheets = [
      { name: 'สรุปรายคน', heading: 'สรุปเวลาทำงานรายคน (ตามงวดเงินเดือนที่ปิด)',
        cols: [{ h: 'รหัส', w: 9 }, { h: 'ชื่อ', w: 22 }, { h: 'ตำแหน่ง', w: 16 }, { h: 'สาขา', w: 14 }, { h: 'วันทำงาน', w: 9, t: 'num' }, { h: 'ชม.ทำงาน', w: 10, t: 'num' },
          { h: 'สาย (นาที)', w: 9, t: 'int' }, { h: 'OT (ชม.)', w: 9, t: 'num' }, { h: 'ขาด (วัน)', w: 8, t: 'num' }, { h: 'ลาไม่รับค่าจ้าง', w: 10, t: 'num' }, { h: 'ลารับค่าจ้าง', w: 10, t: 'num' }],
        rows: ppl.map(p => [p.code, p.name || p.nickname, p.position, brName(p.branch), p.workDays, hrs(p.workMin), p.lateMin, hrs(p.otMin), p.absent, p.unpaid, p.paidLeave]),
        total: ['รวม ' + ppl.length + ' คน', '', '', '', ppl.reduce((a, p) => a + n(p.workDays), 0), hrs(ppl.reduce((a, p) => a + n(p.workMin), 0)), ppl.reduce((a, p) => a + n(p.lateMin), 0),
          hrs(ppl.reduce((a, p) => a + n(p.otMin), 0)), ppl.reduce((a, p) => a + n(p.absent), 0), ppl.reduce((a, p) => a + n(p.unpaid), 0), ppl.reduce((a, p) => a + n(p.paidLeave), 0)] },
      { name: 'OT', heading: 'คำขอ OT และผู้อนุมัติ',
        cols: [{ h: 'วันที่', w: 13 }, { h: 'พนักงาน', w: 22 }, { h: 'สาขา', w: 12 }, { h: 'เวลา', w: 12 }, { h: 'ขอ (ชม.)', w: 8, t: 'num' }, { h: 'อนุมัติ (ชม.)', w: 9, t: 'num' },
          { h: 'สถานะ', w: 10 }, { h: 'เหตุผล', w: 20 }, { h: 'ผู้อนุมัติ', w: 14 }, { h: 'อนุมัติเมื่อ', w: 15 }],
        rows: ot.map(o => [thD(o.date), who(o.empId), brName(o.branch), [o.startTime, o.endTime].filter(Boolean).join('–'), hrs(o.minutes), hrs(otApproved(o)), ST[o.status] || o.status, o.reason, o.decidedBy, thDT(o.decidedAt)]),
        total: ['รวม ' + ot.length + ' รายการ', '', '', '', hrs(ot.reduce((a, o) => a + n(o.minutes), 0)), hrs(otAppr), '', '', '', ''] },
      { name: 'การลา', heading: 'การลาที่ทับเดือนนี้ และผู้อนุมัติ',
        cols: [{ h: 'พนักงาน', w: 22 }, { h: 'ประเภท', w: 14 }, { h: 'ตั้งแต่', w: 13 }, { h: 'ถึง', w: 13 }, { h: 'วัน', w: 6, t: 'num' }, { h: 'สถานะ', w: 10 }, { h: 'เหตุผล', w: 20 }, { h: 'ผู้อนุมัติ', w: 14 }, { h: 'อนุมัติเมื่อ', w: 15 }],
        rows: lv.map(l => [who(l.empId), l.type, thD(l.dateFrom), thD(l.dateTo || l.dateFrom), n(l.days), ST[l.status] || l.status, l.reason, l.decidedBy, thDT(l.decidedAt)]),
        total: ['อนุมัติแล้วรวม', '', '', '', lvDays, '', '', '', ''] },
      { name: 'แก้เวลา', heading: 'คำขอแก้เวลาและผู้อนุมัติ',
        cols: [{ h: 'วันที่', w: 13 }, { h: 'พนักงาน', w: 22 }, { h: 'เข้า', w: 8 }, { h: 'ออก', w: 8 }, { h: 'เหตุผล', w: 24 }, { h: 'สถานะ', w: 10 }, { h: 'ผู้อนุมัติ', w: 14 }, { h: 'อนุมัติเมื่อ', w: 15 }],
        rows: fx.map(f => [thD(f.date), who(f.empId), f.inTime, f.outTime, f.reason, ST[f.status] || f.status, f.decidedBy, thDT(f.decidedAt)]) },
      { name: 'ลงเวลารายวัน', heading: 'บันทึกลงเวลารายวัน',
        cols: [{ h: 'วันที่', w: 13 }, { h: 'พนักงาน', w: 22 }, { h: 'สาขา', w: 12 }, { h: 'เข้า', w: 7 }, { h: 'ออก', w: 7 }, { h: 'ชม.', w: 7, t: 'num' }, { h: 'สาย (นาที)', w: 8, t: 'int' },
          { h: 'OT อนุมัติ (ชม.)', w: 10, t: 'num' }, { h: 'หมายเหตุ', w: 18 }, { h: 'ช่องทาง', w: 9 }, { h: 'ผู้อนุมัติ', w: 12 }],
        rows: att.map(a => [thD(a.date), who(a.empId), brName(a.branch), a.inTime, a.outTime, hrs(a.workMin), n(a.lateMin),
          a.otStatus === 'อนุมัติ' ? hrs(a.otOk !== '' && a.otOk != null ? a.otOk : a.otMin) : 0,
          [a.holiday ? 'วันหยุด' : '', a.offWork ? 'ทำงานวันหยุด' + (a.offStatus ? ' (' + a.offStatus + ')' : '') : '', a.note].filter(Boolean).join(' · '), a.source, a.decidedBy]),
        total: ['รวม ' + att.length + ' รายการ', '', '', '', '', hrs(att.reduce((a, x) => a + n(x.workMin), 0)), att.reduce((a, x) => a + n(x.lateMin), 0), '', '', '', ''] },
    ];
    const units = (d.units && d.units.length ? d.units : []).map(u => [brName(u.branch_code) + (!u.branch_code && u.department ? ' · ' + u.department : ''), n(u.total), ((ev.entries || []).find(e => (e.branch_code || '') === (u.branch_code || '') && (e.department || '') === (u.department || '')) || {}).journal_number || '']);
    if (units.length) sheets.push({ name: 'ยอดส่ง Finance', heading: 'ยอดเงินเดือนที่ส่งเข้า Finance (ยอดรวมต่อสาขา · Back Office แยกแผนก)',
      cols: [{ h: 'สาขา', w: 22 }, { h: 'ยอดรวม (บาท) · เงินเดือน + OT + เงินได้อื่น + ประกันสังคมนายจ้าง', w: 30, t: 'money' }, { h: 'เลขที่สมุดรายวัน', w: 18 }],
      rows: units, total: ['รวม', units.reduce((a, u) => a + u[1], 0), ''] });
    return {
      key: 'PAYDOC', title: 'เอกสารประกอบการจ่ายเงินเดือน', landscape: true, docNo: 'PAYDOC-' + m.replace('-', ''), branch: 'ทุกสาขา',
      period: 'งวดเงินเดือน' + thMon(m), lock, fileName: 'เอกสารประกอบเงินเดือน ' + thMon(m),
      kpis: [['พนักงาน', ppl.length + ' คน'], ['ชั่วโมงทำงาน', hrs(ppl.reduce((a, p) => a + n(p.workMin), 0)).toLocaleString('th-TH')], ['OT อนุมัติ', hrs(otAppr).toLocaleString('th-TH') + ' ชม.'], ['ลาอนุมัติ', lvDays + ' วัน'], ['สถานะ', sent.split(' · ')[0]]],
      sheets, signers: ['ผู้จัดทำ (HR)', 'ผู้ตรวจสอบ (Finance)', 'ผู้อนุมัติ (Owner)'],
      note: 'ไม่แสดงเงินเดือนรายคน (ตามกติกาการเห็นเงินเดือน) · OT นับเฉพาะที่อนุมัติ · ชั่วโมงทำงานตามงวดเงินเดือนที่ HR ปิด',
    };
  }
  async function open(m, kind, btn) {
    const RE = window.ReportExport; if (!RE) throw new Error('ยังโหลดตัวสร้างรายงานไม่เสร็จ ลองอีกครั้ง');
    const ev = await fetchEvidence(m), rep = report(ev, m);
    if (kind === 'xlsx') return RE.toExcel(rep, m);
    return RE.toPdf(rep, m);
  }
  window.PAYDOC = { fetchEvidence, report, open, hrs };
})();
