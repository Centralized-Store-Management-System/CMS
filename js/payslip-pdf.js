/* สลิปเงินเดือน PDF (Payroll) — แทนสลิปเดิมที่พิมพ์ทั้งหน้าเว็บด้วย window.print()
 * เดิมบน iPad / แอปบนหน้าจอโฮม กด "พิมพ์หรือบันทึกเป็น PDF" แล้วไม่ได้ไฟล์ (เจ้าของร้านแจ้ง 8 ธ.ค. 2569)
 * - สลิปรายคน: ปุ่ม "สลิปเงินเดือน" ในหน้ารายละเอียดพนักงาน (แทน openSlip เดิมของ mod-payroll.js)
 * - สลิปทั้งงวด: ปุ่ม "สลิปทุกคน (PDF)" บนหน้า Payroll — แผ่นละคน ใช้รายชื่อชุดเดียวกับหน้า (calcPayroll ตามขอบเขตสิทธิ์)
 * - หน้าต่างเอกสารใช้ ReportExport.openDoc (report-export.js) มีปุ่มพิมพ์ / ปิด
 * - เลขบัญชีแสดงแค่ 4 ตัวท้าย — สลิปมักถูกส่งต่อเป็นไฟล์
 * ไฟล์ใหม่ ไม่แก้ mod-payroll.js */
'use strict';
(function () {
  if (typeof calcPayroll !== 'function' || typeof App !== 'object') return;
  const RX = () => window.ReportExport;
  const m2 = v => num(v).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const maskAcct = a => { const d = String(a || '').replace(/\D/g, ''); return d.length > 4 ? 'xxx-x-x' + d.slice(-4) : String(a || ''); };

  /** จำนวนเงินเป็นตัวอักษรไทย เช่น 12,345.50 → หนึ่งหมื่นสองพันสามร้อยสี่สิบห้าบาทห้าสิบสตางค์ */
  function bahtText(n) {
    n = Math.round(Math.abs(num(n)) * 100) / 100;
    const D = ['', 'หนึ่ง', 'สอง', 'สาม', 'สี่', 'ห้า', 'หก', 'เจ็ด', 'แปด', 'เก้า'], U = ['', 'สิบ', 'ร้อย', 'พัน', 'หมื่น', 'แสน'];
    const part = s => {
      let out = ''; const L = s.length;
      for (let i = 0; i < L; i++) {
        const d = +s[i], pos = L - i - 1;
        if (!d) continue;
        if (pos === 0 && d === 1 && L > 1) out += 'เอ็ด';
        else if (pos === 1 && d === 2) out += 'ยี่';
        else if (pos === 1 && d === 1) out += '';
        else out += D[d];
        out += U[pos];
      }
      return out;
    };
    const read = s => { s = String(+s); if (s.length <= 6) return part(s); return read(s.slice(0, -6)) + 'ล้าน' + part(s.slice(-6)); };
    const [b, st] = n.toFixed(2).split('.');
    const bt = +b ? read(b) + 'บาท' : (+st ? '' : 'ศูนย์บาท');
    return bt + (+st ? read(st) + 'สตางค์' : 'ถ้วน');
  }

  function slipHTML(r) {
    const e = r.emp || {}, rx = RX(), period = r.period || S.month;
    const earn = [], ded = [];
    earn.push([r.payType === 'monthly' ? 'เงินเดือน' : r.payType === 'daily' ? `ค่าจ้างรายวัน (${num(r.workDays)} วัน)` : `ค่าจ้างรายชั่วโมง (${hrsShort(r.workMin)})`, r.base]);
    if (num(r.otPay)) earn.push([`ค่าล่วงเวลา (${num(r.otMin)} นาที)`, r.otPay]);
    if (num(r.holPay)) earn.push(['ค่าทำงานในวันหยุด', r.holPay]);
    if (num(r.allowance)) earn.push(['เบี้ยเลี้ยง / ค่าตำแหน่ง', r.allowance]);
    if (num(r.bonus)) earn.push(['โบนัส / คอมมิชชัน', r.bonus]);
    if (num(r.absentDed)) ded.push([`วันที่ไม่ได้ทำงาน (${num(r.absent) + num(r.unpaid)} วัน)`, r.absentDed]);
    if (num(r.lateDed)) ded.push([`มาสาย (${num(r.lateMin)} นาที)`, r.lateDed]);
    ded.push(['ประกันสังคม', r.sso]);
    if (num(r.tax)) ded.push(['ภาษีหัก ณ ที่จ่าย', r.tax]);
    if (num(r.otherDed)) ded.push(['หักอื่น ๆ (มีหนังสือยินยอม)', r.otherDed]);
    const rows = Math.max(earn.length, ded.length, 4);
    const line = i => `<tr><td>${earn[i] ? esc(earn[i][0]) : ''}</td><td class="r">${earn[i] ? m2(earn[i][1]) : ''}</td><td>${ded[i] ? esc(ded[i][0]) : ''}</td><td class="r">${ded[i] ? m2(ded[i][1]) : ''}</td></tr>`;
    const dedTotal = ded.reduce((s, x) => s + num(x[1]), 0);
    // ยอดรวมเงินได้ = รายได้ทุกรายการ (ก่อนหักขาด/สาย) — gross ในระบบหักขาด/สายไว้แล้ว จึงแสดงขาด/สายในฝั่งรายการหัก
    const earnTotal = earn.reduce((s, x) => s + num(x[1]), 0);
    const M = rx.meta({ key: 'PAY', docNo: `PS-${period.replace('-', '')}-${e.code || r.empId}`, period: 'งวดเดือน' + thMonth(period), branch: e.branch ? branchName(e.branch) : 'Back Office', lock: null }, period);
    return `<div class="doc slip">
      ${rx.docHead(M, [['รหัสพนักงาน', e.code || '-']])}
      ${r.closed ? '' : '<div class="draft">ฉบับร่าง — งวดนี้ยังไม่ปิด ตัวเลขอาจเปลี่ยน</div>'}
      <h1>ใบแจ้งเงินเดือน <span class="en">PAY SLIP</span></h1><div class="period">${esc(M.period)} · <b class="conf">ลับเฉพาะ</b></div>
      <table class="info"><tr><th>ชื่อ - นามสกุล</th><td>${esc(fullName(e))}</td><th>ตำแหน่ง</th><td>${esc(e.position || '-')}</td></tr>
        <tr><th>สาขา</th><td>${esc(M.branch)}</td><th>บัญชีรับเงิน</th><td>${esc([e.bank, maskAcct(e.bankAcct)].filter(Boolean).join(' ') || '-')}</td></tr>
        <tr><th>วันทำงาน</th><td>${num(r.workDays)} วัน</td><th>สาย / OT</th><td>${num(r.lateMin)} นาที / ${num(r.otMin)} นาที</td></tr></table>
      <table class="t pay"><thead><tr><th>รายได้</th><th>จำนวนเงิน (บาท)</th><th>รายการหัก</th><th>จำนวนเงิน (บาท)</th></tr></thead>
        <tbody>${Array.from({ length: rows }, (_, i) => line(i)).join('')}</tbody>
        <tfoot><tr><td>รวมรายได้</td><td class="r">${m2(earnTotal)}</td><td>รวมรายการหัก</td><td class="r">${m2(dedTotal)}</td></tr></tfoot></table>
      <div class="net"><div><span>เงินได้สุทธิ</span><small>${esc(bahtText(r.net))}</small></div><b>${m2(r.net)} บาท</b></div>
      <p class="note">หักขาดงานและมาสายคิดตามเวลาที่ไม่ได้ทำงานจริงเท่านั้น (พ.ร.บ.คุ้มครองแรงงาน มาตรา 76) · ภาษีหัก ณ ที่จ่ายเป็นยอดประมาณการรายเดือน</p>
      ${rx.signBlock(['ผู้จ่ายเงิน', 'ผู้รับเงิน'])}
      <div class="foot"><span>เอกสารนี้ออกจากระบบหลังร้าน ${esc(M.printed)}</span><span>${esc(M.docNo)}</span></div></div>`;
  }
  const SLIP_CSS = `
      .slip{page-break-after:always;break-after:page}.slip:last-child{page-break-after:auto;break-after:auto}
      h1 .en{font-size:10pt;color:#5b6761;font-weight:500;letter-spacing:1.5px;margin-left:6px}.conf{color:#9C2B23}
      .draft{margin:10px 0 0;padding:6px 10px;border:1px dashed #b7791f;background:#fff8ea;color:#8a5a12;text-align:center;font-size:9pt;font-weight:600}
      .info{width:100%;border-collapse:collapse;margin:16px 0 12px;font-size:9.5pt}.info th{width:16%;text-align:left;font-weight:500;color:#5b6761;padding:5px 8px;background:#f4f7f5;border:.5pt solid #d5ddd8}.info td{padding:5px 8px;border:.5pt solid #d5ddd8;font-weight:600}
      .t.pay td:nth-child(odd){width:34%}.t.pay td:nth-child(even){width:16%}.t.pay tbody td{height:24px}
      .net{display:flex;justify-content:space-between;align-items:center;gap:16px;margin-top:12px;padding:12px 16px;border:1.5pt solid #1F4E3D;border-radius:6px;background:#E8F0EA}
      .net span{display:block;font-weight:700;font-size:11pt}.net small{color:#3d4a44;font-size:9pt}.net b{font-size:17pt;color:#1F4E3D;white-space:nowrap}
      @media(max-width:640px){.info tr{display:grid;grid-template-columns:38% 62%}.info th{width:auto}.net{flex-direction:column;align-items:flex-start}}`;

  function openSlips(list, title) {
    const rx = RX();
    if (!rx || !rx.openDoc) { toast('โหลดตัวสร้าง PDF ไม่สำเร็จ ลองรีเฟรชหน้า'); return; }
    if (!list.length) { toast('ไม่มีพนักงานในงวดนี้'); return; }
    rx.openDoc({ title, sub: `${list.length} คน · A4 แนวตั้ง แผ่นละคน`, landscape: false, docNo: '', body: list.map(slipHTML).join(''), css: SLIP_CSS });
  }

  // สลิปรายคน: แทนของเดิม (mod-payroll.js เรียก openSlip(r) จากปุ่ม "สลิปเงินเดือน")
  window.openSlip = openSlip = function (r) { openSlips([r], `สลิปเงินเดือน ${shortName(r.emp)} ${thMonth(r.period || S.month)}`); };

  // สลิปทุกคนในงวด: ปุ่มบนหน้า Payroll
  function inject() {
    if (!S.me || !S.route || S.route.mod !== 'pay' || (S.route.sub && S.route.sub !== 'run') || document.getElementById('ps-bar')) return;   // แท็บ OT Report มีปุ่มรายงานของตัวเอง
    const view = document.getElementById('view'); if (!view) return;
    const bar = document.createElement('div');
    bar.id = 'ps-bar'; bar.className = 'actions'; bar.style.marginTop = '0';
    bar.innerHTML = `<span class="muted" style="align-self:center">สลิปเงินเดือน${esc(thMonth(S.month))}</span><span class="grow"></span><button class="btn" data-ps="all">${icon('download')}สลิปทุกคน (PDF)</button>`;
    const box = view.querySelector('.sumbox');
    if (box && box.parentNode === view) box.after(bar); else view.prepend(bar);
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-ps="all"]');
    if (!b) return;
    openSlips(calcPayroll(S.month), `สลิปเงินเดือน ${thMonth(S.month)}${S.branch ? ' ' + branchName(S.branch) : ''}`);
  });
  const r0 = App.render.bind(App);
  App.render = function () { const out = r0.apply(this, arguments); try { inject(); } catch (e) { /* ไม่ให้กระทบหน้าอื่น */ } return out; };
  window.PaySlip = { bahtText, slipHTML };   // ให้เทสต์เรียกได้
})();
