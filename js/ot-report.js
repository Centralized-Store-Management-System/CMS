/* Payroll › OT Report — รายงาน OT ทุกแผนก: ภาพรวม (Dashboard) + รายละเอียด + ข้อเตือนกฎหมาย + Excel / PDF ทางการ
 * - เข้าได้: ผู้มีสิทธิ์ payroll (เจ้าของร้านกำหนด 9 ธ.ค. 2569) · ขอบเขตพนักงานตามกลุ่มเดิม (empInScope: Manager เห็นสาขาตัวเอง)
 * - ชั่วโมง/ค่า OT ใช้ calcPayroll() ตัวเดียวกับหน้าเงินเดือน (เดือนที่ปิดงวดแล้วใช้ยอดที่ปิดไว้) → ตัวเลขตรงกันทุกสตางค์
 * - รายการรายครั้ง: คำขอ OT (otreq) + OT จากเวลาเข้าออกที่อนุมัติแล้ว (attendance) · แผนก = แผนกของตำแหน่ง (deptOfEmp)
 * - Export ผ่าน ReportExport (js/report-export.js) route 'pay/ot' — ปุ่ม Excel / PDF ขึ้นเองเหมือนหน้าอื่น
 * - ไฟล์ใหม่ อ่านอย่างเดียว ไม่บันทึกอะไร · เพิ่มแท็บย่อยให้โมดูล Payroll โดยไม่แก้ mod-payroll.js */
'use strict';
(function () {
  if (typeof MODS === 'undefined' || typeof App !== 'object' || typeof calcPayroll !== 'function') return;
  const mPay = MODS.find(m => m.key === 'pay'); if (!mPay || mPay.subs) return;
  const LAW_WEEK = 36 * 60;   // OT + OT วันหยุด รวมไม่เกิน 36 ชม./สัปดาห์ (กฎกระทรวง ตาม พ.ร.บ.คุ้มครองแรงงาน)
  const NONE = 'ไม่ระบุแผนก';
  const F = () => (S.f.ot = S.f.ot || { period: 'm', dept: '', status: 'อนุมัติ', open: '' });
  const addM = (m, n) => { const [y, k] = m.split('-').map(Number), d = new Date(Date.UTC(y, k - 1 + n, 1)); return d.toISOString().slice(0, 7); };
  const monthsOf = (end, p) => { const n = p === 'q' ? 3 : p === 'y' ? Number(end.slice(5, 7)) : 1; return Array.from({ length: n }, (_, i) => addM(end, i - n + 1)); };
  const periodLabel = (ms, p) => p === 'm' ? 'ประจำเดือน' + thMonth(ms[0]) : `${thMonth(ms[0])} – ${thMonth(ms[ms.length - 1])}`;
  const H = m => Math.round(num(m) / 60 * 100) / 100;
  const hfmt = m => H(m).toLocaleString('th-TH', { maximumFractionDigits: 2 });
  const bfmt = v => num(v).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const okMin = r => r.otOk !== '' && r.otOk != null ? num(r.otOk) : num(r.minutes);
  const deptOf = e => (typeof window.deptOfEmp === 'function' ? window.deptOfEmp(e) : '') || NONE;
  const brOf = e => (typeof empGroup === 'function' && e && empGroup(e) !== 'branch') || !e || !e.branch ? 'ส่วนกลาง' : branchName(e.branch);
  const weekKey = d => { const t = new Date(d + 'T00:00:00Z'), w = (t.getUTCDay() + 6) % 7; t.setUTCDate(t.getUTCDate() - w); return t.toISOString().slice(0, 10); };   // วันจันทร์ของสัปดาห์
  const WD = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];

  /* ---------- คำนวณ ---------- */
  function compute(end, p) {
    const f = F(), ms = monthsOf(end, p), first = ms[0] + '-01', last = ms[ms.length - 1] + '-31';
    const per = {};   // empId → { e, min, pay, gross }
    ms.forEach(m => calcPayroll(m).forEach(r => {
      const x = per[r.emp.id] = per[r.emp.id] || { e: r.emp, min: 0, pay: 0, gross: 0 };
      x.min += num(r.otMin); x.pay += num(r.otPay); x.gross += num(r.gross);
    }));
    const inScope = id => !!per[id];
    const deptOk = e => !f.dept || deptOf(e) === f.dept;
    // รายการรายครั้ง
    const reqs = (S.t.otreq || []).filter(r => r.date >= first && r.date <= last && inScope(r.empId)).map(r => ({
      src: 'คำขอ OT', id: r.id, empId: r.empId, date: r.date, time: [r.startTime, r.endTime].filter(Boolean).join('–'), ask: num(r.minutes),
      ok: r.status === 'อนุมัติ' ? okMin(r) : 0, status: r.status || 'รออนุมัติ', reason: r.reason || '', by: r.decidedBy || '', note: r.decideNote || '', created: r.createdAt || ''
    }));
    const att = (S.t.attendance || []).filter(a => a.date >= first && a.date <= last && inScope(a.empId) && num(a.otMin) > 0 && a.otStatus).map(a => ({
      src: 'เวลาเข้า-ออก', id: a.id, empId: a.empId, date: a.date, time: [a.inTime, a.outTime].filter(Boolean).join('–'), ask: num(a.otMin),
      ok: a.otStatus === 'อนุมัติ' ? (a.otOk !== '' && a.otOk != null ? num(a.otOk) : num(a.otMin)) : 0, status: a.otStatus, reason: '', by: '', note: '', created: ''
    }));
    const all = [...reqs, ...att].filter(r => deptOk(per[r.empId].e)).sort((a, b) => a.date.localeCompare(b.date));
    const shown = all.filter(r => f.status === 'all' || r.status === f.status);
    const approved = all.filter(r => r.status === 'อนุมัติ');
    const emps = Object.values(per).filter(x => deptOk(x.e));
    const rows = emps.map(x => {
      const mine = all.filter(r => r.empId === x.e.id);
      return { ...x, dept: deptOf(x.e), br: brOf(x.e), n: mine.filter(r => r.status === 'อนุมัติ').length, ask: sum(mine.filter(r => r.status !== 'ไม่อนุมัติ'), 'ask'), recs: mine };
    }).filter(x => x.min > 0 || x.recs.length).sort((a, b) => b.min - a.min);
    const tot = { min: sum(rows, 'min'), pay: sum(rows, 'pay'), gross: sum(emps, 'gross'), people: rows.filter(x => x.min > 0).length, pending: all.filter(r => r.status === 'รออนุมัติ').length };
    const by = key => { const o = {}; rows.forEach(x => { const k = x[key]; o[k] = o[k] || { min: 0, pay: 0, people: 0, n: 0 }; o[k].min += x.min; o[k].pay += x.pay; o[k].n += x.n; if (x.min > 0) o[k].people++; }); return Object.entries(o).sort((a, b) => (a[0] === NONE) - (b[0] === NONE) || b[1].min - a[1].min); };
    // แนวโน้ม: เดือนเดียว = รายวัน · หลายเดือน = รายเดือน
    const trend = {}; approved.forEach(r => { const k = p === 'm' ? r.date : r.date.slice(0, 7); trend[k] = (trend[k] || 0) + r.ok; });
    const wd = Array(7).fill(0); approved.forEach(r => { wd[new Date(r.date + 'T00:00:00').getDay()] += r.ok; });
    // ข้อเตือน
    const alerts = [];
    const wk = {}; approved.forEach(r => { const k = r.empId + '|' + weekKey(r.date); wk[k] = (wk[k] || 0) + r.ok; });
    Object.entries(wk).filter(([, v]) => v > LAW_WEEK).forEach(([k, v]) => { const [id, w] = k.split('|'); alerts.push({ lv: 'bad', t: `${shortName(per[id].e)} · OT ${hfmt(v)} ชม. ในสัปดาห์ที่เริ่ม ${thDate(w)} เกิน 36 ชม./สัปดาห์ตามกฎหมาย` }); });
    const st = S.settings || {}, flat = st.otRate === '' || st.otRate == null ? 50 : num(st.otRate), hpd = num(st.hoursPerDay) || 8;
    if (flat > 0) {
      const low = rows.filter(x => x.min > 0).filter(x => { const e = x.e, rt = num(e.rate), hr = e.payType === 'hourly' ? rt : e.payType === 'daily' ? rt / hpd : rt / 30 / hpd; return flat < hr * 1.5 - 0.005; });
      if (low.length) alerts.push({ lv: 'warn', t: `อัตรา OT คงที่ ${flat} บาท/ชม. ต่ำกว่า 1.5 เท่าของค่าจ้างรายชั่วโมง ${low.length} คน: ${low.slice(0, 6).map(x => shortName(x.e)).join(', ')}${low.length > 6 ? '…' : ''} (ตั้งอัตราที่ Settings)` });
    }
    const cut = approved.filter(r => r.ok < r.ask);
    if (cut.length) alerts.push({ lv: 'info', t: `อนุมัติลดชั่วโมง ${cut.length} ครั้ง (ขอ ${hfmt(sum(cut, 'ask'))} ชม. · อนุมัติ ${hfmt(sum(cut, 'ok'))} ชม.)` });
    const stale = all.filter(r => r.status === 'รออนุมัติ' && r.date < addDaysStr(today(), -3));
    if (stale.length) alerts.push({ lv: 'warn', t: `คำขอ OT ค้างอนุมัติเกิน 3 วัน ${stale.length} เรื่อง — ถ้าเลยรอบปิดงวดจะไม่ถูกคิดเงินในเดือนนั้น` });
    return { ms, p, rows, all, shown, approved, tot, dept: by('dept'), branch: by('br'), trend, wd, alerts, depts: [...new Set(Object.values(per).map(x => deptOf(x.e)))].sort() };
  }
  const addDaysStr = (d, n) => { const t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
  function previous(p) { const n = p === 'q' ? 3 : p === 'y' ? 12 : 1; try { return compute(addM(S.month, -n), p).tot; } catch (_) { return null; } }

  /* ---------- หน้าจอ ---------- */
  const delta = (a, b) => !b ? '' : `<small class="otr-d ${a >= b ? 'up' : 'down'}">${a >= b ? '▲' : '▼'} ${Math.abs(Math.round((a - b) / b * 100))}% จากช่วงก่อน</small>`;
  const bars = (list, unit, fmt) => { const mx = Math.max(1, ...list.map(x => x[1])); return list.map(([k, v, s]) => `<div class="otr-bar"><span class="otr-bl">${esc(k)}</span><span class="otr-tr"><i style="width:${Math.max(2, v / mx * 100)}%"></i></span><span class="otr-bv">${fmt(v)}${unit}${s ? ` <small>${s}</small>` : ''}</span></div>`).join('') || '<p class="muted">ไม่มีข้อมูล</p>'; };
  function trendSvg(t, p, ms) {
    let keys;
    if (p === 'm') { const n = Calc.daysInMonth(ms[0]); keys = Array.from({ length: n }, (_, i) => ms[0] + '-' + String(i + 1).padStart(2, '0')); } else keys = ms;
    const v = keys.map(k => H(t[k] || 0)), mx = Math.max(1, ...v), W = 600, Hh = 120, step = keys.length > 1 ? W / (keys.length - 1) : W;
    const pts = v.map((y, i) => `${(i * step).toFixed(1)},${(Hh - 8 - y / mx * (Hh - 24)).toFixed(1)}`).join(' ');
    const lab = keys.map((k, i) => (p === 'm' ? (i % 5 === 0 || i === keys.length - 1) : true) ? `<text x="${(i * step).toFixed(1)}" y="${Hh + 12}" text-anchor="${i === 0 ? 'start' : i === keys.length - 1 ? 'end' : 'middle'}">${p === 'm' ? Number(k.slice(8)) : thMonth(k).split(' ')[0].slice(0, 4)}</text>` : '').join('');
    return `<svg class="otr-svg" viewBox="-4 0 ${W + 8} ${Hh + 18}" role="img" aria-label="แนวโน้มชั่วโมง OT"><line x1="0" x2="${W}" y1="${Hh - 8}" y2="${Hh - 8}" class="ax"/><polyline points="${pts}" class="ln"/>${v.map((y, i) => y ? `<circle cx="${(i * step).toFixed(1)}" cy="${(Hh - 8 - y / mx * (Hh - 24)).toFixed(1)}" r="3"><title>${keys[i]}: ${y} ชม.</title></circle>` : '').join('')}${lab}<text x="0" y="10" class="mx">สูงสุด ${mx} ชม.</text></svg>`;
  }
  function view() {
    const f = F(), d = compute(S.month, f.period), prev = previous(f.period);
    const sel = (k, opts, v) => `<select class="otr-sel" data-otf="${k}" aria-label="${k}">${opts.map(([a, b]) => `<option value="${esc(a)}"${a === v ? ' selected' : ''}>${esc(b)}</option>`).join('')}</select>`;
    const pct = d.tot.gross ? (d.tot.pay / d.tot.gross * 100) : 0;
    let h = `<div class="otr-f">${sel('period', [['m', 'เดือนนี้'], ['q', 'ไตรมาส (3 เดือน)'], ['y', 'ตั้งแต่ต้นปี']], f.period)}${sel('dept', [['', 'ทุกแผนก'], ...d.depts.map(x => [x, x])], f.dept)}${sel('status', [['อนุมัติ', 'อนุมัติแล้ว'], ['รออนุมัติ', 'รออนุมัติ'], ['ไม่อนุมัติ', 'ไม่อนุมัติ'], ['all', 'ทุกสถานะ']], f.status)}<span class="muted">${esc(periodLabel(d.ms, f.period))}</span></div>`;
    h += `<div class="kpis otr-k">
      <div class="kpi"><b>${hfmt(d.tot.min)} ชม.</b><span>OT รวม (อนุมัติแล้ว)</span>${prev ? delta(d.tot.min, prev.min) : ''}</div>
      <div class="kpi"><b>฿${bfmt(d.tot.pay)}</b><span>ค่า OT รวม</span>${prev ? delta(d.tot.pay, prev.pay) : ''}</div>
      <div class="kpi"><b>${d.tot.people} คน</b><span>คนที่มี OT</span></div>
      <div class="kpi"><b>${pct.toFixed(1)}%</b><span>ของค่าแรงทั้งหมด</span></div>
      <div class="kpi"><b>${d.tot.pending} เรื่อง</b><span>รออนุมัติ${d.tot.pending ? ' · <a href="#approve">ไปอนุมัติ</a>' : ''}</span></div></div>`;
    h += `<div class="otr-g">
      <section class="otr-c"><h3>OT ตามแผนก</h3>${bars(d.dept.map(([k, v]) => [k, H(v.min), `฿${bfmt(v.pay)} · ${v.people} คน`]), ' ชม.', x => x.toLocaleString('th-TH'))}
        ${d.branch.length > 1 ? `<h3>OT ตามสาขา</h3>${bars(d.branch.map(([k, v]) => [k, H(v.min), `฿${bfmt(v.pay)}`]), ' ชม.', x => x.toLocaleString('th-TH'))}` : ''}
        <h3>แนวโน้ม${f.period === 'm' ? 'รายวัน' : 'รายเดือน'} (ชม.)</h3>${trendSvg(d.trend, f.period, d.ms)}</section>
      <section class="otr-c"><h3>ข้อเตือน</h3>${d.alerts.map(a => `<p class="otr-al ${a.lv}">${esc(a.t)}</p>`).join('') || '<p class="otr-al ok">ไม่พบเรื่องที่ต้องระวังในช่วงนี้</p>'}
        <h3>10 คนที่ OT มากที่สุด</h3>${bars(d.rows.filter(x => x.min > 0).slice(0, 10).map(x => [shortName(x.e), H(x.min), `฿${bfmt(x.pay)}`]), ' ชม.', x => x.toLocaleString('th-TH'))}
        <h3>วันในสัปดาห์</h3>${bars([1, 2, 3, 4, 5, 6, 0].map(i => [WD[i], H(d.wd[i])]), ' ชม.', x => x.toLocaleString('th-TH'))}</section></div>`;
    // ตารางรายคน จัดกลุ่มตามแผนก + ยอดรวมแผนก · กดแถว = รายการรายครั้ง
    const groups = {}; d.rows.forEach(x => (groups[x.dept] = groups[x.dept] || []).push(x));
    const order = d.dept.map(([k]) => k).filter(k => groups[k]);
    const recRows = x => { const l = x.recs.filter(r => f.status === 'all' || r.status === f.status); return l.length ? `<tr class="otr-sub"><td colspan="8"><table class="otr-in"><tr><th>วันที่</th><th>เวลา</th><th>ที่มา</th><th class="r">ขอ (ชม.)</th><th class="r">อนุมัติ (ชม.)</th><th>สถานะ</th><th>เหตุผล / หมายเหตุ</th><th>ผู้อนุมัติ</th></tr>${l.map(r => `<tr><td>${thDate(r.date, { weekday: 'short', day: 'numeric', month: 'short' })}</td><td>${esc(r.time)}</td><td>${esc(r.src)}</td><td class="r">${hfmt(r.ask)}</td><td class="r">${r.status === 'อนุมัติ' ? hfmt(r.ok) : '–'}</td><td><span class="chip ${r.status === 'อนุมัติ' ? 'ok' : r.status === 'ไม่อนุมัติ' ? 'bad' : 'warn'}">${esc(r.status)}</span></td><td>${esc([r.reason, r.note].filter(Boolean).join(' · '))}</td><td>${esc(r.by)}</td></tr>`).join('')}</table></td></tr>` : `<tr class="otr-sub"><td colspan="8" class="muted">ไม่มีรายการตามสถานะที่เลือก</td></tr>`; };
    h += `<h3 class="h3">รายละเอียดรายคน <span class="muted">กดชื่อเพื่อดูรายการรายครั้ง</span></h3><div class="group otr-tw"><table class="otr-t"><thead><tr><th>พนักงาน</th><th class="mh">ตำแหน่ง</th><th class="mh">สาขา</th><th class="r">ครั้ง</th><th class="r">ขอ (ชม.)</th><th class="r">อนุมัติ (ชม.)</th><th class="r">ค่า OT (บาท)</th><th class="r">เฉลี่ย/ชม.</th></tr></thead><tbody>
      ${order.map(k => `<tr class="otr-dh"><td colspan="8">${esc(k)}</td></tr>${groups[k].map(x => `<tr class="otr-r" data-a="otOpen:${esc(x.e.id)}" aria-expanded="${f.open === x.e.id}"><td><b>${esc(x.e.code || '')}</b> ${esc(shortName(x.e))}</td><td class="mh">${esc(x.e.position || '')}</td><td class="mh">${esc(x.br)}</td><td class="r">${x.n}</td><td class="r">${hfmt(x.ask)}</td><td class="r">${hfmt(x.min)}</td><td class="r">${bfmt(x.pay)}</td><td class="r">${x.min ? bfmt(x.pay / H(x.min)) : '–'}</td></tr>${f.open === x.e.id ? recRows(x) : ''}`).join('')}
        <tr class="otr-st"><td>รวม ${esc(k)}</td><td class="mh"></td><td class="mh"></td><td class="r">${sum(groups[k], 'n')}</td><td class="r">${hfmt(sum(groups[k], 'ask'))}</td><td class="r">${hfmt(sum(groups[k], 'min'))}</td><td class="r">${bfmt(sum(groups[k], 'pay'))}</td><td></td></tr>`).join('') || '<tr><td colspan="8" class="muted" style="text-align:center;padding:20px">ไม่มี OT ในช่วงนี้</td></tr>'}
      </tbody>${d.rows.length ? `<tfoot><tr><td>รวมทั้งหมด</td><td class="mh"></td><td class="mh"></td><td class="r">${sum(d.rows, 'n')}</td><td class="r">${hfmt(sum(d.rows, 'ask'))}</td><td class="r">${hfmt(d.tot.min)}</td><td class="r">${bfmt(d.tot.pay)}</td><td></td></tr></tfoot>` : ''}</table></div>
      <p class="note">ชั่วโมงและค่า OT คำนวณแบบเดียวกับหน้าเงินเดือน (เดือนที่ปิดงวดแล้วใช้ยอดที่ปิดไว้) · OT นับเฉพาะที่อนุมัติแล้ว ใช้นาทีที่ผู้อนุมัติแก้ถ้ามี · แผนกมาจากตำแหน่งงาน (HR › Positions) · กฎหมายกำหนด OT รวม OT วันหยุดไม่เกิน 36 ชม./สัปดาห์</p>`;
    return `<div class="otr">${h}</div>`;
  }

  /* ---------- Export (Excel / PDF ทางการ ผ่าน ReportExport) ---------- */
  function report(m) {
    const f = F(), d = compute(m, f.period);
    const totMin = d.tot.min || 1;
    return {
      key: 'OT', title: 'รายงานการทำงานล่วงเวลา (OT)', landscape: true,
      period: periodLabel(d.ms, f.period), docNo: `RPT-OT-${d.ms[0].replace('-', '')}${d.ms.length > 1 ? '-' + d.ms[d.ms.length - 1].replace('-', '') : ''}`,
      filter: [f.dept ? 'แผนก ' + f.dept : 'ทุกแผนก', f.status === 'all' ? 'ทุกสถานะ' : 'สถานะ ' + f.status].join(' · '),
      lock: 'เอกสารลับ — มีข้อมูลค่าจ้างพนักงาน',
      fileName: `รายงาน OT ${periodLabel(d.ms, f.period)}`,
      signers: ['ผู้จัดทำ (HR)', 'ผู้ตรวจสอบ', 'ผู้อนุมัติ'],
      kpis: [['OT รวม', hfmt(d.tot.min) + ' ชม.'], ['ค่า OT รวม', bfmt(d.tot.pay) + ' บาท'], ['คนที่มี OT', d.tot.people + ' คน'], ['สัดส่วนต่อค่าแรง', (d.tot.gross ? d.tot.pay / d.tot.gross * 100 : 0).toFixed(1) + '%'], ['รออนุมัติ', d.tot.pending + ' เรื่อง']],
      sheets: [
        { name: 'สรุปตามแผนก', heading: 'สรุปตามแผนก', sumCols: [1, 2, 3, 4],
          cols: [{ h: 'แผนก', w: 24 }, { h: 'จำนวนคน', w: 10, t: 'int' }, { h: 'จำนวนครั้ง', w: 11, t: 'int' }, { h: 'ชั่วโมง OT', w: 12, t: 'hrs' }, { h: 'ค่า OT (บาท)', w: 15, t: 'money' }, { h: 'สัดส่วน (%)', w: 11, t: 'num' }],
          rows: d.dept.map(([k, v]) => [k, v.people, v.n, H(v.min), Math.round(v.pay * 100) / 100, Math.round(v.min / totMin * 10000) / 100]),
          total: ['รวม', d.tot.people, sum(d.dept, ([, v]) => v.n), H(d.tot.min), Math.round(d.tot.pay * 100) / 100, d.tot.min ? 100 : 0] },
        { name: 'สรุปรายคน', heading: 'สรุปรายพนักงาน', sumCols: [6, 7, 8, 9],
          cols: [{ h: 'ลำดับ', w: 6, t: 'int' }, { h: 'รหัส', w: 9 }, { h: 'ชื่อ - นามสกุล', w: 26 }, { h: 'แผนก', w: 16 }, { h: 'ตำแหน่ง', w: 16 }, { h: 'สาขา', w: 16 }, { h: 'จำนวนครั้ง', w: 10, t: 'int' }, { h: 'ขอ (ชม.)', w: 10, t: 'hrs' }, { h: 'อนุมัติ (ชม.)', w: 11, t: 'hrs' }, { h: 'ค่า OT (บาท)', w: 14, t: 'money' }, { h: 'เฉลี่ย/ชม.', w: 11, t: 'money' }],
          rows: d.rows.map((x, i) => [i + 1, x.e.code || '', (x.e.firstName || x.e.lastName) ? fullName(x.e) : shortName(x.e), x.dept, x.e.position || '', x.br, x.n, H(x.ask), H(x.min), Math.round(x.pay * 100) / 100, x.min ? Math.round(x.pay / H(x.min) * 100) / 100 : '']),
          total: ['', '', 'รวม', '', '', '', sum(d.rows, 'n'), H(sum(d.rows, 'ask')), H(d.tot.min), Math.round(d.tot.pay * 100) / 100, ''] },
        { name: 'รายการ OT', heading: 'รายการ OT รายครั้ง', sumCols: [6, 7],
          cols: [{ h: 'วันที่', w: 16 }, { h: 'รหัส', w: 9 }, { h: 'ชื่อ', w: 18 }, { h: 'แผนก', w: 15 }, { h: 'เวลา', w: 12 }, { h: 'ที่มา', w: 12 }, { h: 'ขอ (ชม.)', w: 9, t: 'hrs' }, { h: 'อนุมัติ (ชม.)', w: 10, t: 'hrs' }, { h: 'สถานะ', w: 11 }, { h: 'ผู้อนุมัติ', w: 14 }, { h: 'เหตุผล / หมายเหตุ', w: 30 }],
          rows: d.shown.map(r => { const e = empById(r.empId) || {}; return [thDate(r.date, { weekday: 'short', day: 'numeric', month: 'short', year: '2-digit' }), e.code || '', shortName(e), deptOf(e), r.time, r.src, H(r.ask), r.status === 'อนุมัติ' ? H(r.ok) : 0, r.status, r.by, [r.reason, r.note].filter(Boolean).join(' · ')]; }),
          total: ['รวม ' + d.shown.length + ' รายการ', '', '', '', '', '', H(sum(d.shown, 'ask')), H(sum(d.shown, r => r.status === 'อนุมัติ' ? r.ok : 0)), '', '', ''] },
        { name: 'ข้อเตือน', heading: 'ข้อเตือนตามกฎหมายแรงงานและการอนุมัติ',
          cols: [{ h: 'ระดับ', w: 10 }, { h: 'รายละเอียด', w: 100 }],
          rows: d.alerts.map(a => [{ bad: 'สำคัญ', warn: 'ควรตรวจ', info: 'แจ้งให้ทราบ' }[a.lv] || '', a.t]) }
      ],
      note: 'ชั่วโมงและค่า OT คำนวณแบบเดียวกับหน้าเงินเดือน (เดือนที่ปิดงวดแล้วใช้ยอดที่ปิดไว้) · นับเฉพาะ OT ที่อนุมัติแล้ว · กฎหมายกำหนด OT รวม OT วันหยุดไม่เกิน 36 ชม./สัปดาห์ · เอกสารนี้มีข้อมูลค่าจ้าง ใช้ภายในเท่านั้น'
    };
  }
  if (window.ReportExport && ReportExport.R) ReportExport.R['pay/ot'] = report;

  /* ---------- แท็บย่อยของ Payroll ---------- */
  mPay.subs = [{ key: 'run', label: 'Payroll', view: mPay.view, month: true }, { key: 'ot', label: 'OT Report', view, month: true, perm: ['payroll'] }];
  if (typeof ACT === 'object') ACT.otOpen = id => { const f = F(); f.open = f.open === id ? '' : id; App.render(); };
  document.addEventListener('change', e => { const s = e.target.closest && e.target.closest('[data-otf]'); if (!s) return; const f = F(); f[s.dataset.otf] = s.value; f.open = ''; App.render(); });

  const css = document.createElement('style');
  css.textContent = `.otr-f{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 12px}.otr-sel{min-height:40px;border-radius:10px;border:1px solid var(--line);padding:0 10px;background:var(--surface,#fff);color:var(--ink);font:inherit}
  .otr-k{grid-template-columns:repeat(5,minmax(0,1fr))}.otr-k .kpi{display:flex;flex-direction:column}.otr-d{font-size:12px;margin-top:2px}.otr-d.up{color:#A33A2F}.otr-d.down{color:#1D6B3F}
  .otr-g{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:12px;margin:12px 0}.otr-c{background:var(--surface,#fff);border:1px solid var(--line);border-radius:16px;padding:14px 16px}
  .otr-c h3{font-size:14px;margin:12px 0 8px;color:var(--ink)}.otr-c h3:first-child{margin-top:0}
  .otr-bar{display:grid;grid-template-columns:110px minmax(0,1fr) auto;gap:8px;align-items:center;margin:6px 0;font-size:13px;color:var(--ink)}.otr-bl{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .otr-tr{height:10px;border-radius:6px;background:color-mix(in srgb,var(--ink) 7%,transparent);overflow:hidden}.otr-tr i{display:block;height:100%;background:var(--brand);border-radius:6px}.otr-bv{white-space:nowrap;font-variant-numeric:tabular-nums}.otr-bv small{color:var(--muted)}
  .otr-svg{width:100%;height:auto}.otr-svg .ln{fill:none;stroke:var(--brand);stroke-width:2.5}.otr-svg circle{fill:var(--brand)}.otr-svg .ax{stroke:var(--line)}.otr-svg text{font-size:11px;fill:var(--muted)}
  .otr-al{margin:6px 0;padding:8px 10px;border-radius:10px;font-size:13px}.otr-al.bad{background:#FBE6E4;color:#7A2A22}.otr-al.warn{background:#FBEFD9;color:#5C3A08}.otr-al.info{background:#E6F0FA;color:#1F4E79}.otr-al.ok{background:#E3F2E8;color:#1D6B3F}
  .otr-tw{overflow-x:auto;padding:0}.otr-t{width:100%;border-collapse:collapse;font-size:13.5px;color:var(--ink)}.otr-t th{text-align:left;font-weight:600;color:var(--muted);padding:10px;border-bottom:1px solid var(--line);white-space:nowrap}
  .otr-t td{padding:10px;border-bottom:1px solid var(--line)}.otr-t .r{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}.otr-dh td{background:color-mix(in srgb,var(--brand) 8%,var(--surface,#fff));font-weight:700;color:var(--ink)}
  .otr-r{cursor:pointer}.otr-r:hover td{background:color-mix(in srgb,var(--ink) 4%,transparent)}.otr-st td{font-weight:600;background:color-mix(in srgb,var(--ink) 3%,transparent)}.otr-t tfoot td{font-weight:700;border-top:2px solid var(--brand)}
  .otr-in{width:100%;border-collapse:collapse;font-size:12.5px}.otr-in th,.otr-in td{padding:6px 8px;border-bottom:1px dashed var(--line)}.otr-sub>td{background:color-mix(in srgb,var(--ink) 2%,transparent);padding:4px 10px 10px}
  @media(max-width:900px){.otr-k{grid-template-columns:repeat(2,minmax(0,1fr))}.otr-g{grid-template-columns:1fr}}
  @media(max-width:640px){.otr-t .mh{display:none}.otr-t th,.otr-t td{padding:8px 6px}.otr-in td,.otr-in th{white-space:nowrap}.otr-bar{grid-template-columns:72px minmax(0,1fr) auto}}`;
  document.head.appendChild(css);
})();
