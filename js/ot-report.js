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
  const brOf = e => (typeof empGroup === 'function' && e && empGroup(e) !== 'branch') || !e || !e.branch ? 'Back Office' : branchName(e.branch);
  const weekKey = d => { const t = new Date(d + 'T00:00:00Z'), w = (t.getUTCDay() + 6) % 7; t.setUTCDate(t.getUTCDate() - w); return t.toISOString().slice(0, 10); };   // วันจันทร์ของสัปดาห์
  const WD = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];
  const WDF = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์'];
  const tminA = t => { const m = /^(\d{1,2}):(\d{2})/.exec(t || ''); return m ? Number(m[1]) * 60 + Number(m[2]) : 0; };
  const minToT = m => { m = ((Math.round(m) % 1440) + 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
  const hr2 = h => String(h % 24).padStart(2, '0') + ':00';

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
      src: 'คำขอ OT', id: r.id, empId: r.empId, date: r.date, st: r.startTime || '', time: [r.startTime, r.endTime].filter(Boolean).join('–'), ask: num(r.minutes),
      ok: r.status === 'อนุมัติ' ? okMin(r) : 0, status: r.status || 'รออนุมัติ', reason: r.reason || '', by: r.decidedBy || '', note: r.decideNote || '', created: r.createdAt || ''
    }));
    const att = (S.t.attendance || []).filter(a => a.date >= first && a.date <= last && inScope(a.empId) && num(a.otMin) > 0 && a.otStatus).map(a => ({
      src: 'เวลาเข้า-ออก', id: a.id, empId: a.empId, date: a.date, st: a.outTime ? minToT(tminA(a.outTime) - (a.otOk !== '' && a.otOk != null ? num(a.otOk) : num(a.otMin))) : '', time: [a.inTime, a.outTime].filter(Boolean).join('–'), ask: num(a.otMin),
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
    const off = approved.filter(r => r.src === 'คำขอ OT').filter(r => { const x = (S.t.otreq || []).find(o => o.id === r.id); return x && workCheck(x.empId, x.date, x.startTime, x.endTime, x.id).warns.length; });
    if (off.length) alerts.push({ lv: 'warn', t: `OT ที่อนุมัติแล้ว ${off.length} รายการ เวลาไม่ตรงกับเวลางาน (ทับกะ / เลยเวลาออกงาน / ไม่มีเวลาเข้า-ออก) — ตรวจที่แท็บ Manage OT` });
    const stale = all.filter(r => r.status === 'รออนุมัติ' && r.date < addDaysStr(today(), -3));
    if (stale.length) alerts.push({ lv: 'warn', t: `คำขอ OT ค้างอนุมัติเกิน 3 วัน ${stale.length} เรื่อง — ถ้าเลยรอบปิดงวดจะไม่ถูกคิดเงินในเดือนนั้น` });
    return { ms, p, rows, all, shown, approved, tot, dept: by('dept'), branch: by('br'), trend, wd, alerts, depts: [...new Set(Object.values(per).map(x => deptOf(x.e)))].sort() };
  }
  const addDaysStr = (d, n) => { const t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
  function previous(p) { const n = p === 'q' ? 3 : p === 'y' ? 12 : 1; try { return compute(addM(S.month, -n), p).tot; } catch (_) { return null; } }


  /* ---------- วิเคราะห์ช่วงเวลา OT (จากข้อมูลจริง: นาที OT ที่อนุมัติแล้ว กระจายลงชั่วโมงที่เกิดจริง) ----------
   * - ตาราง วัน × ชั่วโมง · ชั่วโมง/วัน/สัปดาห์ของเดือนที่หนาแน่นที่สุด · เวลาเริ่ม OT ที่พบบ่อย · สัดส่วน OT ในวันหยุด
   * - หลายเดือน: สรุปช่วงพีคแยกรายเดือน · คาดการณ์: 8 สัปดาห์ล่าสุด วันไหนมี OT กี่สัปดาห์ (ไม่ใช่การเดา) */
  function analyze(d) {
    const recs = d.approved.filter(r => r.ok > 0 && r.st);
    const hm = Array.from({ length: 7 }, () => Array(24).fill(0)), hour = Array(24).fill(0), wom = Array(5).fill(0), dom = {};
    let offMin = 0;
    const spread = (r, add) => { let t = tminA(r.st), left = r.ok; const w = new Date(r.date + 'T00:00:00').getDay(); while (left > 0) { const h = Math.floor(t / 60) % 24, take = Math.min(left, 60 - (t % 60)); add(h, take, t >= 1440 ? (w + 1) % 7 : w); t += take; left -= take; } };
    recs.forEach(r => {
      spread(r, (h, m, w) => { hm[w][h] += m; hour[h] += m; });
      const day = Number(r.date.slice(8)); wom[Math.min(4, Math.floor((day - 1) / 7))] += r.ok; dom[r.date] = (dom[r.date] || 0) + r.ok;
      const e = empById(r.empId); let off = false; try { const pl = e && planOf(e, r.date); off = !!(pl && (pl.off || pl.pubHoliday)); } catch (_) { /* ไม่มีแผน */ }
      if (off) offMin += r.ok;
    });
    const total = recs.reduce((a, r) => a + r.ok, 0);
    const wd = Array(7).fill(0); recs.forEach(r => { wd[new Date(r.date + 'T00:00:00').getDay()] += r.ok; });
    const argmax = a => a.reduce((b, v, i) => v > a[b] ? i : b, 0);
    // ช่วง 2 ชม. ติดกันที่หนาแน่นที่สุด
    let pk = 0; for (let h = 0; h < 24; h++) if (hour[h] + hour[(h + 1) % 24] > hour[pk] + hour[(pk + 1) % 24]) pk = h;
    const starts = recs.map(r => tminA(r.st)).sort((a, b) => a - b), med = starts.length ? starts[Math.floor(starts.length / 2)] : 0;
    const days = Object.entries(dom).sort((a, b) => b[1] - a[1]);
    const top3 = days.slice(0, 3).reduce((a, x) => a + x[1], 0);
    const ins = [];
    if (total) {
      ins.push(`ช่วงพีค ${hr2(pk)}–${hr2(pk + 2)} มี OT ${hfmt(hour[pk] + hour[(pk + 1) % 24])} ชม. (${Math.round((hour[pk] + hour[(pk + 1) % 24]) / total * 100)}% ของทั้งหมด)`);
      ins.push(`วันที่มี OT มากที่สุด: ${WDF[argmax(wd)]} ${hfmt(wd[argmax(wd)])} ชม. · น้อยที่สุด: ${WDF[wd.indexOf(Math.min(...wd))]}`);
      ins.push(`OT มักเริ่มเวลา ${minToT(med)} น. (ค่ากลาง) · เฉลี่ยครั้งละ ${hfmt(total / recs.length)} ชม. จาก ${recs.length} ครั้ง`);
      ins.push(`สัปดาห์ที่ ${argmax(wom) + 1} ของเดือน (วันที่ ${argmax(wom) * 7 + 1}–${Math.min(31, argmax(wom) * 7 + 7)}) มี OT หนาแน่นที่สุด ${hfmt(wom[argmax(wom)])} ชม.`);
      if (days.length >= 3) ins.push(`3 วันที่หนักที่สุด (${days.slice(0, 3).map(x => thDate(x[0])).join(', ')}) รวม ${Math.round(top3 / total * 100)}% ของ OT ทั้งหมด`);
      ins.push(offMin ? `OT ในวันหยุดตามตาราง/วันหยุดนักขัตฤกษ์ ${hfmt(offMin)} ชม. (${Math.round(offMin / total * 100)}%) — คิดอัตราวันหยุด` : 'ไม่มี OT ในวันหยุดตามตาราง');
    }
    // แยกรายเดือน (ดูหลายเดือน)
    const months = d.ms.length > 1 ? d.ms.map(m => {
      const l = recs.filter(r => r.date.startsWith(m)); const hh = Array(24).fill(0), ww = Array(7).fill(0), dd = {};
      l.forEach(r => { spread(r, (h, mm) => { hh[h] += mm; }); ww[new Date(r.date + 'T00:00:00').getDay()] += r.ok; dd[r.date] = (dd[r.date] || 0) + r.ok; });
      const t = l.reduce((a, r) => a + r.ok, 0), bd = Object.entries(dd).sort((a, b) => b[1] - a[1])[0];
      return { m, t, n: l.length, wd: t ? WDF[argmax(ww)] : '–', hr: t ? `${hr2(argmax(hh))}–${hr2(argmax(hh) + 1)}` : '–', day: bd ? `${thDate(bd[0])} (${hfmt(bd[1])} ชม.)` : '–' };
    }) : [];
    // คาดการณ์จากรูปแบบจริง 8 สัปดาห์ล่าสุด
    const t0 = today(), from = addDaysStr(t0, -55);
    const ids = new Set(d.rows.map(x => x.e.id));
    const look = [...(S.t.otreq || []).filter(r => r.status === 'อนุมัติ' && ids.has(r.empId) && r.date >= from && r.date <= t0).map(r => ({ date: r.date, st: r.startTime })),
      ...(S.t.attendance || []).filter(a => a.otStatus === 'อนุมัติ' && num(a.otMin) > 0 && ids.has(a.empId) && a.date >= from && a.date <= t0).map(a => ({ date: a.date, st: a.outTime ? minToT(tminA(a.outTime) - num(a.otMin)) : '' }))];
    const weeksWith = Array.from({ length: 7 }, () => new Set()), stH = Array.from({ length: 7 }, () => Array(24).fill(0));
    look.forEach(r => { const w = new Date(r.date + 'T00:00:00').getDay(); weeksWith[w].add(weekKey(r.date)); if (r.st) stH[w][Math.floor(tminA(r.st) / 60) % 24]++; });
    const forecast = [1, 2, 3, 4, 5, 6, 0].map(w => ({ w, pct: Math.round(weeksWith[w].size / 8 * 100), at: stH[w].some(Boolean) ? hr2(argmax(stH[w])) : '' })).filter(x => x.pct > 0).sort((a, b) => b.pct - a.pct);
    return { hm, hour, wom, total, ins, months, forecast, pk, look: look.length };
  }
  function heat(a) {
    const used = []; for (let h = 0; h < 24; h++) if (a.hm.some(r => r[h])) used.push(h);
    if (!used.length) return '';
    let lo = Math.min(...used), hi = Math.max(...used); while (hi - lo < 5) { if (lo > 0) lo--; if (hi - lo < 5 && hi < 23) hi++; if (lo === 0 && hi === 23) break; }
    const hrs = []; for (let h = lo; h <= hi; h++) hrs.push(h);
    const mx = Math.max(1, ...a.hm.flat());
    const cell = v => { const k = v / mx; return `<td title="${hfmt(v)} ชม." style="background:${v ? `rgba(14,94,62,${(0.12 + k * 0.88).toFixed(2)})` : 'transparent'};color:${k > .5 ? '#fff' : '#12201A'}">${v ? (Math.round(v / 6) / 10).toLocaleString('th-TH') : ''}</td>`; };
    return `<div class="otr-hw"><table class="otr-heat"><thead><tr><th></th>${hrs.map(h => `<th>${String(h).padStart(2, '0')}</th>`).join('')}</tr></thead><tbody>${[1, 2, 3, 4, 5, 6, 0].map(w => `<tr><th>${WD[w]}</th>${hrs.map(h => cell(a.hm[w][h])).join('')}</tr>`).join('')}</tbody></table></div><p class="otr-cap">ตัวเลข = ชั่วโมง OT ที่เกิดในชั่วโมงนั้น · สีเข้ม = หนาแน่น</p>`;
  }
  function clock(a) {
    const R = 92, C = 120, mx = Math.max(1, ...a.hour);
    const seg = a.hour.map((v, h) => {
      if (!v) return '';
      const r = 34 + (R - 34) * v / mx, a0 = (h / 24) * 2 * Math.PI - Math.PI / 2, a1 = ((h + 1) / 24) * 2 * Math.PI - Math.PI / 2;
      const p = (rad, ang) => `${(C + rad * Math.cos(ang)).toFixed(1)},${(C + rad * Math.sin(ang)).toFixed(1)}`;
      return `<path d="M${p(34, a0)} L${p(r, a0)} A${r.toFixed(1)},${r.toFixed(1)} 0 0 1 ${p(r, a1)} L${p(34, a1)} A34,34 0 0 0 ${p(34, a0)} Z" class="${h === a.pk || h === (a.pk + 1) % 24 ? 'pk' : ''}"><title>${hr2(h)}–${hr2(h + 1)} · ${hfmt(v)} ชม.</title></path>`;
    }).join('');
    const ticks = [0, 3, 6, 9, 12, 15, 18, 21].map(h => { const ang = (h / 24) * 2 * Math.PI - Math.PI / 2; return `<text x="${(C + 108 * Math.cos(ang)).toFixed(1)}" y="${(C + 108 * Math.sin(ang) + 4).toFixed(1)}">${String(h).padStart(2, '0')}</text>`; }).join('');
    return `<svg class="otr-clock" viewBox="0 0 240 240" role="img" aria-label="OT ตามชั่วโมงของวัน"><circle cx="${C}" cy="${C}" r="${R}" class="ring"/><circle cx="${C}" cy="${C}" r="34" class="hole"/>${seg}${ticks}<text x="${C}" y="${C - 2}" class="c1">${a.total ? hr2(a.pk) : '–'}</text><text x="${C}" y="${C + 14}" class="c2">${a.total ? 'ช่วงพีค' : 'ยังไม่มีข้อมูล'}</text></svg>`;
  }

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
    const an = analyze(d);
    h += `<div class="otr-g"><div class="otr-col">
      <section class="otr-c"><h3>OT ตามแผนก</h3>${bars(d.dept.map(([k, v]) => [k, H(v.min), `฿${bfmt(v.pay)} · ${v.people} คน`]), ' ชม.', x => x.toLocaleString('th-TH'))}
        ${d.branch.length > 1 ? `<h3>OT ตามสาขา</h3>${bars(d.branch.map(([k, v]) => [k, H(v.min), `฿${bfmt(v.pay)}`]), ' ชม.', x => x.toLocaleString('th-TH'))}` : ''}
        <h3>แนวโน้ม${f.period === 'm' ? 'รายวัน' : 'รายเดือน'} (ชม.)</h3>${trendSvg(d.trend, f.period, d.ms)}</section>
      <section class="otr-c otr-an"><h3>วิเคราะห์ช่วงเวลา OT</h3>
        ${an.total ? `<ul class="otr-ins">${an.ins.map(x => `<li>${esc(x)}</li>`).join('')}</ul><h3>วัน × ชั่วโมง</h3>${heat(an)}
        <h3>สัปดาห์ของเดือน</h3>${bars(an.wom.map((v, i) => [`สัปดาห์ ${i + 1} (${i * 7 + 1}–${i === 4 ? 31 : i * 7 + 7})`, H(v)]), ' ชม.', x => x.toLocaleString('th-TH'))}
        ${an.months.length ? `<h3>พีครายเดือน</h3><table class="otr-mt"><tr><th>เดือน</th><th class="r">ชม.</th><th>วันที่มี OT มากสุด</th><th>ชั่วโมงพีค</th><th>วันที่หนักสุด</th></tr>${an.months.map(x => `<tr><td>${esc(thMonth(x.m))}</td><td class="r">${hfmt(x.t)}</td><td>${esc(x.wd)}</td><td>${esc(x.hr)}</td><td>${esc(x.day)}</td></tr>`).join('')}</table>` : ''}`
          : '<p class="muted">ยังไม่มี OT ที่อนุมัติแล้วในช่วงนี้ — เมื่อมีข้อมูล ระบบจะวิเคราะห์วัน เวลา และช่วงพีคให้</p>'}</section></div>
      <div class="otr-col"><section class="otr-c"><h3>ข้อเตือน</h3>${d.alerts.map(a => `<p class="otr-al ${a.lv}">${esc(a.t)}</p>`).join('') || '<p class="otr-al ok">ไม่พบเรื่องที่ต้องระวังในช่วงนี้</p>'}
        <h3>10 คนที่ OT มากที่สุด</h3>${bars(d.rows.filter(x => x.min > 0).slice(0, 10).map(x => [shortName(x.e), H(x.min), `฿${bfmt(x.pay)}`]), ' ชม.', x => x.toLocaleString('th-TH'))}
        <h3>วันในสัปดาห์</h3>${bars([1, 2, 3, 4, 5, 6, 0].map(i => [WD[i], H(d.wd[i])]), ' ชม.', x => x.toLocaleString('th-TH'))}</section>
      <section class="otr-c otr-fill"><h3>OT รอบ 24 ชั่วโมง</h3>${clock(an)}
        <h3>คาดการณ์จาก 8 สัปดาห์ล่าสุด</h3>${an.forecast.length ? `<ul class="otr-fc">${an.forecast.slice(0, 5).map(x => `<li><b>${WDF[x.w]}</b><span class="otr-tr"><i style="width:${x.pct}%"></i></span><span>${x.pct}% ของสัปดาห์${x.at ? ` · มักเริ่ม ${x.at}` : ''}</span></li>`).join('')}</ul><p class="otr-cap">นับจาก OT ที่อนุมัติแล้ว ${an.look} ครั้ง ในช่วง ${thDate(addDaysStr(today(), -55))} – ${thDate(today())} · ใช้วางกะ/เตรียมคนล่วงหน้า</p>` : '<p class="muted">ยังไม่มี OT ใน 8 สัปดาห์ล่าสุด</p>'}</section></div></div>`;
    // ตารางรายคน จัดกลุ่มตามแผนก + ยอดรวมแผนก · กดแถว = รายการรายครั้ง
    const groups = {}; d.rows.forEach(x => (groups[x.dept] = groups[x.dept] || []).push(x));
    const order = d.dept.map(([k]) => k).filter(k => groups[k]);
    const recRows = x => { const l = x.recs.filter(r => f.status === 'all' || r.status === f.status); return l.length ? `<tr class="otr-sub"><td colspan="8"><table class="otr-in"><tr><th>วันที่</th><th>เวลา</th><th>ที่มา</th><th class="r">ขอ (ชม.)</th><th class="r">อนุมัติ (ชม.)</th><th>สถานะ</th><th>เหตุผล / หมายเหตุ</th><th>ผู้อนุมัติ</th><th></th></tr>${l.map(r => `<tr><td>${thDate(r.date, { weekday: 'short', day: 'numeric', month: 'short' })}</td><td>${esc(r.time)}</td><td>${esc(r.src)}</td><td class="r">${hfmt(r.ask)}</td><td class="r">${r.status === 'อนุมัติ' ? hfmt(r.ok) : '–'}</td><td><span class="chip ${r.status === 'อนุมัติ' ? 'ok' : r.status === 'ไม่อนุมัติ' ? 'bad' : 'warn'}">${esc(r.status)}</span></td><td>${esc([r.reason, r.note].filter(Boolean).join(' · '))}</td><td>${esc(r.by)}</td><td>${r.src === 'คำขอ OT' && !closedFor(r.empId, r.date) ? `<button class="btn sm" data-a="otEdit:${esc(r.id)}">แก้ไข</button>` : ''}</td></tr>`).join('')}</table></td></tr>` : `<tr class="otr-sub"><td colspan="8" class="muted">ไม่มีรายการตามสถานะที่เลือก</td></tr>`; };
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


  /* ================= Manage OT: แก้ไข / ลบ / เพิ่ม OT (เจ้าของร้านขอ 9 ธ.ค. 2569: บางรายการผิดพลาด) =================
   * - แก้เฉพาะคำขอ OT (otreq) · OT จากเวลาเข้า-ออก แก้ที่ Time Attendance
   * - ตรวจกับเวลางานจริงทุกครั้ง: กะตามตาราง (planOf) + เวลาเข้า-ออก (attendance) ของพนักงานวันนั้น
   *   OT ทับเวลากะ / เลยเวลาออกงาน / ไม่มีเวลาเข้า-ออก = เตือน ต้องติ๊กยืนยันก่อนบันทึก "อนุมัติ"
   * - เดือนที่ปิดงวดเงินเดือนแล้ว หรือ Data Lock = แก้/ลบไม่ได้ (ตัวเลขในสลิปต้องตรงกับที่จ่ายจริง)
   * - บันทึกผ่าน DB.upsertMany / DB.remove ตัวเดิม → หน้าเงินเดือน / อนุมัติ / รายงาน เห็นค่าใหม่ทันที */
  const tmin = t => { const m = /^(\d{1,2}):(\d{2})/.exec(t || ''); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
  const span = (a, b) => { const x = tmin(a), y = tmin(b); if (x == null || y == null) return 0; return y > x ? y - x : y + 1440 - x; };   // ข้ามเที่ยงคืนได้
  const closedFor = (empId, date) => {
    const m = String(date || '').slice(0, 7);
    if (typeof frozenMonth === 'function' && frozenMonth(m)) return 'เดือน' + thMonth(m) + ' ล็อกข้อมูลแล้ว (Data Lock)';
    if ((S.t.payroll || []).some(p => p.period === m && p.empId === empId && p.status === 'ปิดงวดแล้ว')) return 'เงินเดือน' + thMonth(m) + ' ของพนักงานคนนี้ปิดงวดแล้ว — เปิดงวดที่หน้า Payroll ก่อนจึงแก้ได้';
    return '';
  };
  function workCheck(empId, date, start, end, skipId) {
    const e = empById(empId), out = { warns: [], att: null, plan: null, mins: Math.floor(span(start, end) / 15) * 15 };   // ปัดลงทีละ 15 นาที เหมือนแอปพนักงาน (clock.js otMinOf)
    if (!e || !date) return out;
    out.att = (S.t.attendance || []).find(a => a.empId === empId && a.date === date && a.inTime) || null;
    // กะของวันนั้น: ใช้ที่บันทึกไว้ตอนลงเวลาก่อน (เหมือนตัวตรวจฝั่งฐานข้อมูล ot_findings) · ไม่มี = ตารางงาน/รูปแบบกะ (planOf)
    if (out.att && out.att.planStart && out.att.planEnd) out.plan = { name: 'กะตอนลงเวลา', start: out.att.planStart, end: out.att.planEnd, off: false };
    else { try { out.plan = planOf(e, date); } catch (_) { out.plan = null; } }
    const s = tmin(start), en = tmin(end), endAbs = s != null && en != null ? (en > s ? en : en + 1440) : null;
    if (!out.mins) out.warns.push('ระบุเวลาเริ่ม–สิ้นสุด OT ให้ถูกต้อง');
    if (out.mins > 12 * 60) out.warns.push('OT ยาวเกิน 12 ชม. ในครั้งเดียว — ตรวจเวลาอีกครั้ง');
    const minOT = (S.settings || {}).otMinMinutes === '' || (S.settings || {}).otMinMinutes == null ? 30 : num(S.settings.otMinMinutes);
    if (out.mins && out.mins < minOT) out.warns.push(`OT ${out.mins} นาที ต่ำกว่า OT ขั้นต่ำที่นับ ${minOT} นาที (Settings)`);
    if (out.plan && !out.plan.off && out.plan.end && s != null) {
      const ps = tmin(out.plan.start), pe = tmin(out.plan.end);
      if (ps != null && pe != null && s < pe && endAbs > ps) out.warns.push(`OT ทับเวลากะตามตาราง (${out.plan.start}–${out.plan.end}) — OT ควรเริ่มหลังเลิกกะ`);
    }
    if (!out.att) out.warns.push('ไม่พบเวลาเข้า-ออกงานของพนักงานวันนี้ — ตรวจว่ามาทำงานจริง');
    else if (out.att.outTime && endAbs != null) {
      const o = tmin(out.att.outTime), oAbs = o != null && tmin(out.att.inTime) != null && o < tmin(out.att.inTime) ? o + 1440 : o;
      if (oAbs != null && endAbs > oAbs + 5) out.warns.push(`OT สิ้นสุด ${end} หลังเวลาออกงานจริง ${out.att.outTime}`);
    } else if (out.att && !out.att.outTime && date < today()) out.warns.push('พนักงานยังไม่ได้ลงเวลาออกงานวันนี้ — ตรวจเวลาออกจริงก่อน');
    const dup = (S.t.otreq || []).filter(r => r.id !== skipId && r.empId === empId && r.date === date && r.status !== 'ไม่อนุมัติ').find(r => { const a = tmin(r.startTime), b = tmin(r.endTime); return a != null && b != null && s != null && s < (b > a ? b : b + 1440) && endAbs > a; });
    if (dup) out.warns.push(`ซ้อนกับ OT อีกรายการ (${dup.startTime}–${dup.endTime} · ${dup.status})`);
    return out;
  }
  const workBox = (w, e) => `<div class="otm-wk"><b>เวลางานของ ${esc(e ? shortName(e) : '')} วันนั้น</b><span>กะตามตาราง: ${w.plan ? (w.plan.off ? 'วันหยุด' : esc(`${w.plan.name || ''} ${w.plan.start || ''}–${w.plan.end || ''}`)) : '–'}</span><span>เข้า–ออกจริง: ${w.att ? esc(`${w.att.inTime || '–'} – ${w.att.outTime || 'ยังไม่ออก'}`) : 'ไม่มีบันทึก'}</span><span>OT ที่กรอก: ${w.mins ? hfmt(w.mins) + ' ชม.' : '–'}</span>${w.warns.length ? `<ul>${w.warns.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '<em>ตรงกับเวลางาน</em>'}</div>`;
  // ชื่อในรายการ: รหัส ชื่อเล่น — ตำแหน่ง (แผนก) · เดิมโชว์แค่แผนก ทำให้เข้าใจผิดว่าเป็นตำแหน่ง
  const posName = e => { const p = typeof HR_POSITIONS !== 'undefined' && Array.isArray(HR_POSITIONS) ? HR_POSITIONS.find(x => (e.positionId && x.id === e.positionId) || (e.positionCode && x.position_code === e.positionCode)) : null; return (p && p.name_th) || e.position || ''; };
  const brLbl = e => { const b = brOf(e); return b === 'Back Office' || /^สาขา/.test(b) ? b : 'สาขา' + b; };   // ส่วนกลาง = ไม่สังกัดสาขา (Back Office)
  const empLabel = e => { const d = deptOf(e), ps = posName(e); return `${e.code || ''} ${shortName(e)}${ps ? ' — ' + ps : ''}${d && d !== NONE ? ' (แผนก ' + d + ')' : ''} · ${brLbl(e)}`.trim(); };
  function scopedEmps() { const ms = monthsOf(S.month, 'y'); const ids = new Set(); ms.slice(-1).forEach(m => calcPayroll(m).forEach(r => ids.add(r.emp.id))); return (S.t.employees || []).filter(e => ids.has(e.id)); }
  function openOT(id) {
    const r0 = id ? (S.t.otreq || []).find(x => x.id === id) : null;
    if (id && !r0) return toast('ไม่พบรายการ (อาจถูกลบไปแล้ว)');
    const lockMsg = r0 && closedFor(r0.empId, r0.date);
    const emps = scopedEmps();
    const data = r0 ? { empId: r0.empId, date: r0.date, startTime: r0.startTime, endTime: r0.endTime, otOk: r0.otOk !== '' && r0.otOk != null ? r0.otOk : '', status: r0.status || 'รออนุมัติ', reason: r0.reason || '', decideNote: r0.decideNote || '', confirm: false }
      : { empId: '', date: today(), startTime: '', endTime: '', otOk: '', status: 'อนุมัติ', reason: '', decideNote: '', confirm: false };
    const fields = [
      { k: 'empId', label: 'พนักงาน', type: 'select', req: 1, options: emps.map(e => [e.id, empLabel(e)]) },   // req → ฟอร์มใส่ "เลือก" ให้เอง (เดิมซ้ำ 2 บรรทัด)
      { k: 'date', label: 'วันที่', type: 'date', req: 1, half: 1 }, { k: 'status', label: 'สถานะ', type: 'select', half: 1, options: [['รออนุมัติ', 'รออนุมัติ'], ['อนุมัติ', 'อนุมัติ'], ['ไม่อนุมัติ', 'ไม่อนุมัติ']] },
      { k: 'startTime', label: 'เริ่ม OT', type: 'time', req: 1, half: 1 }, { k: 'endTime', label: 'สิ้นสุด OT', type: 'time', req: 1, half: 1 },
      { k: 'otOk', label: 'นาทีที่อนุมัติ (ว่าง = เท่าที่ขอ)', type: 'number', half: 1 }, { k: 'reason', label: 'เหตุผล OT', half: 1 },
      { k: 'decideNote', label: 'หมายเหตุการแก้ไข (พนักงานเห็น)', type: 'textarea', rows: 2, req: id ? 1 : 0 },
      { k: 'confirm', label: 'ยืนยันบันทึก แม้เวลา OT ไม่ตรงกับเวลางานด้านบน', type: 'check' }
    ];
    const live = sh => {
      const g = k => { const el = sh.querySelector(`[data-k="${k}"]`); return el ? (el.type === 'checkbox' ? el.checked : el.value) : ''; };
      const w = workCheck(g('empId'), g('date'), g('startTime'), g('endTime'), id);
      let box = sh.querySelector('.otm-wk-host'); if (!box) { box = document.createElement('div'); box.className = 'otm-wk-host'; const f = sh.querySelector('.form'); if (f) f.after(box); }
      box.innerHTML = g('empId') && g('date') ? workBox(w, empById(g('empId'))) : '';
      const c = sh.querySelector('[data-k="confirm"]'); if (c) c.closest('.field').hidden = !w.warns.length;
      const lk = closedFor(g('empId'), g('date')); const sv = sh.querySelector('[data-act="save"]'); if (sv) { sv.disabled = !!lk; sv.title = lk; }
      if (lk) box.insertAdjacentHTML('afterbegin', `<p class="otr-al bad">${esc(lk)}</p>`);
    };
    openForm({
      title: id ? 'แก้ไข OT' : 'เพิ่ม OT', sub: id ? `${esc(shortName(empById(r0.empId) || {}))} · ขอเมื่อ ${esc(String(r0.createdAt || '').slice(0, 10) || '–')} · ทุกการแก้ไขบันทึกชื่อผู้แก้` : 'บันทึก OT ย้อนหลังแทนพนักงาน (เช่น ลืมขอในแอป)',
      fields, data, live, saveLabel: 'บันทึก', savedMsg: id ? 'แก้ไข OT แล้ว' : 'เพิ่ม OT แล้ว',
      onDelete: id && !lockMsg ? async () => { await DB.remove('otreq', id); } : null,
      onSave: async v => {
        const lk = closedFor(v.empId, v.date); if (lk) throw new Error(lk);
        const w = workCheck(v.empId, v.date, v.startTime, v.endTime, id);
        if (!w.mins) throw new Error('ระบุเวลาเริ่ม–สิ้นสุด OT ให้ถูกต้อง');
        const hard = w.warns.filter(x => /ซ้อนกับ OT/.test(x));
        if (hard.length) throw new Error(hard[0]);
        if (w.warns.length && v.status === 'อนุมัติ' && !(v.confirm === true || v.confirm === 'true')) throw new Error('เวลา OT ไม่ตรงกับเวลางาน: ' + w.warns[0] + ' — ติ๊ก "ยืนยันบันทึก" ถ้าตรวจแล้วถูกต้อง');
        const ok = v.otOk === '' || v.otOk == null ? '' : Math.max(0, Math.min(num(v.otOk), w.mins));
        const now = new Date().toISOString(), who = (S.me && S.me.name) || '';
        const e = empById(v.empId) || {};
        const stamp = `${id ? 'แก้ไข' : 'บันทึก'}โดย ${who} ${new Date().toLocaleDateString('th-TH', { day: 'numeric', month: 'short' })}`;
        const row = { ...(r0 || {}), id: id || ('ot_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)), empId: v.empId, branch: (r0 && r0.branch) || (w.plan && w.plan.branch) || e.branch || '',
          date: v.date, startTime: v.startTime, endTime: v.endTime, minutes: w.mins, otOk: ok, reason: v.reason || '', status: v.status,
          decideNote: [String(v.decideNote || '').trim(), stamp].filter(Boolean).join(' · '), updatedAt: now };
        if (!r0) { row.by = who; row.createdAt = now; }
        if (!r0 || r0.status !== v.status || String(r0.otOk ?? '') !== String(ok)) { row.decidedBy = who; row.decidedAt = now; }
        await DB.upsertMany('otreq', [row]);
      }
    });
  }
  function manageView() {
    const f = F(); f.q = f.q || '';
    const ms = monthsOf(S.month, f.period), first = ms[0] + '-01', last = ms[ms.length - 1] + '-31';
    const ids = new Set(); ms.forEach(m => calcPayroll(m).forEach(r => ids.add(r.emp.id)));
    const q = f.q.trim().toLowerCase();
    const ms_ = f.mstatus || 'all';   // ตัวกรองสถานะของหน้านี้แยกจาก OT Report (ค่าเริ่มต้น = ทุกสถานะ)
    const list = (S.t.otreq || []).filter(r => r.date >= first && r.date <= last && ids.has(r.empId) && (ms_ === 'all' || (r.status || 'รออนุมัติ') === ms_))
      .filter(r => { const e = empById(r.empId) || {}; return (!f.dept || deptOf(e) === f.dept) && (!q || [e.code, shortName(e), fullName(e), r.reason].join(' ').toLowerCase().includes(q)); })
      .sort((a, b) => b.date.localeCompare(a.date) || String(a.startTime).localeCompare(String(b.startTime)));
    const depts = [...new Set((S.t.employees || []).filter(e => ids.has(e.id)).map(deptOf))].sort();
    const sel = (k, opts, v) => `<select class="otr-sel" data-otf="${k}">${opts.map(([a, b]) => `<option value="${esc(a)}"${a === v ? ' selected' : ''}>${esc(b)}</option>`).join('')}</select>`;
    const rows = list.map(r => {
      const e = empById(r.empId) || {}, w = workCheck(r.empId, r.date, r.startTime, r.endTime, r.id), lk = closedFor(r.empId, r.date);
      const okm = r.status === 'อนุมัติ' ? okMin(r) : 0;
      return `<tr><td>${thDate(r.date, { weekday: 'short', day: 'numeric', month: 'short' })}</td><td><b>${esc(e.code || '')}</b> ${esc(shortName(e))}<small class="muted"> · ${esc([posName(e), deptOf(e) !== NONE ? 'แผนก ' + deptOf(e) : '', brLbl(e)].filter(Boolean).join(' · '))}</small></td><td>${esc([r.startTime, r.endTime].filter(Boolean).join('–'))}</td><td class="r">${hfmt(r.minutes)}</td><td class="r">${r.status === 'อนุมัติ' ? hfmt(okm) : '–'}</td>
        <td><span class="chip ${r.status === 'อนุมัติ' ? 'ok' : r.status === 'ไม่อนุมัติ' ? 'bad' : 'warn'}">${esc(r.status || 'รออนุมัติ')}</span></td>
        <td>${w.warns.length ? `<span class="chip warn" title="${esc(w.warns.join(' · '))}">ตรวจเวลา ${w.warns.length}</span>` : '<span class="chip ok">ตรงเวลางาน</span>'}</td>
        <td class="r">${lk ? `<span class="chip" title="${esc(lk)}">ปิดงวด/ล็อก</span>` : `<button class="btn sm" data-a="otEdit:${esc(r.id)}">แก้ไข / ลบ</button>`}</td></tr>`;
    }).join('');
    const bad = list.filter(r => workCheck(r.empId, r.date, r.startTime, r.endTime, r.id).warns.length).length;
    return `<div class="otr"><div class="otr-f">${sel('period', [['m', 'เดือนนี้'], ['q', 'ไตรมาส (3 เดือน)'], ['y', 'ตั้งแต่ต้นปี']], f.period)}${sel('dept', [['', 'ทุกแผนก'], ...depts.map(x => [x, x])], f.dept)}${sel('mstatus', [['all', 'ทุกสถานะ'], ['อนุมัติ', 'อนุมัติแล้ว'], ['รออนุมัติ', 'รออนุมัติ'], ['ไม่อนุมัติ', 'ไม่อนุมัติ']], f.mstatus || 'all')}
      <input class="otr-sel" type="search" placeholder="ค้นหาชื่อ / รหัส / เหตุผล" value="${esc(f.q)}" data-otq><span class="grow"></span><button class="btn primary" data-a="otEdit:">+ เพิ่ม OT</button></div>
      ${bad ? `<p class="otr-al warn">มี ${bad} รายการที่เวลา OT ไม่ตรงกับเวลางาน (กะตามตาราง / เวลาเข้า-ออกจริง) — กด "แก้ไข / ลบ" เพื่อดูรายละเอียด</p>` : ''}
      <div class="group otr-tw"><table class="otr-t"><thead><tr><th>วันที่</th><th>พนักงาน</th><th>เวลา OT</th><th class="r">ขอ (ชม.)</th><th class="r">อนุมัติ (ชม.)</th><th>สถานะ</th><th>ตรวจกับเวลางาน</th><th></th></tr></thead><tbody>${rows || '<tr><td colspan="8" class="muted" style="text-align:center;padding:20px">ไม่มีรายการ OT ตามตัวกรอง</td></tr>'}</tbody></table></div>
      <p class="note">แก้ไข / ลบได้เฉพาะคำขอ OT · OT จากเวลาเข้า-ออก แก้ที่ Time Attendance · เดือนที่ปิดงวดเงินเดือนหรือล็อกข้อมูลแล้วแก้ไม่ได้ · ทุกการแก้ไขบันทึกชื่อผู้แก้ในหมายเหตุ และหน้าเงินเดือน / อนุมัติ / OT Report ใช้ค่าใหม่ทันที</p></div>`;
  }

  /* ---------- แท็บย่อยของ Payroll ---------- */
  mPay.subs = [{ key: 'run', label: 'Payroll', view: mPay.view, month: true }, { key: 'ot', label: 'OT Report', view, month: true, perm: ['payroll'] }, { key: 'otm', label: 'Manage OT', view: manageView, month: true, perm: ['payroll'] }];
  if (typeof ACT === 'object') { ACT.otOpen = id => { const f = F(); f.open = f.open === id ? '' : id; App.render(); }; ACT.otEdit = id => openOT(id || ''); }
  let qt = 0; document.addEventListener('input', e => { const s = e.target.closest && e.target.closest('[data-otq]'); if (!s) return; clearTimeout(qt); qt = setTimeout(() => { F().q = s.value; App.render(); const n = document.querySelector('[data-otq]'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 350); });
  document.addEventListener('change', e => { const s = e.target.closest && e.target.closest('[data-otf]'); if (!s) return; const f = F(); f[s.dataset.otf] = s.value; f.open = ''; App.render(); });

  const css = document.createElement('style');
  css.textContent = `.otr-f{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 12px}.otr-sel{min-height:40px;border-radius:10px;border:1px solid var(--line);padding:0 10px;background:var(--surface,#fff);color:var(--ink);font:inherit}
  .otr-k{grid-template-columns:repeat(5,minmax(0,1fr))}.otr-k .kpi{display:flex;flex-direction:column}.otr-d{font-size:12px;margin-top:2px}.otr-d.up{color:#A33A2F}.otr-d.down{color:#1D6B3F}
  .otr-g{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:12px;margin:12px 0;align-items:stretch}.otr-col{display:flex;flex-direction:column;gap:12px;min-width:0}.otr-col>.otr-c:last-child{flex:1}.otr-fill{display:flex;flex-direction:column}
  .otr-ins{margin:0 0 4px;padding-left:18px;font-size:13.5px;color:var(--ink);line-height:1.6}.otr-cap{font-size:12px;color:var(--muted);margin:4px 0 0}
  .otr-hw{overflow-x:auto}.otr-heat{border-collapse:separate;border-spacing:2px;font-size:11px;width:100%}.otr-heat th{font-weight:500;color:var(--muted);padding:2px}.otr-heat td{height:24px;min-width:22px;text-align:center;border-radius:4px;border:1px solid color-mix(in srgb,var(--ink) 6%,transparent);font-variant-numeric:tabular-nums}
  .otr-mt{width:100%;border-collapse:collapse;font-size:12.5px;color:var(--ink)}.otr-mt th{text-align:left;color:var(--muted);font-weight:500;padding:5px;border-bottom:1px solid var(--line)}.otr-mt td{padding:5px;border-bottom:1px solid var(--line)}.otr-mt .r{text-align:right}
  .otr-clock{display:block;width:min(100%,260px);margin:4px auto 8px}.otr-clock .ring{fill:color-mix(in srgb,var(--ink) 4%,transparent)}.otr-clock .hole{fill:var(--surface,#fff)}.otr-clock path{fill:color-mix(in srgb,var(--brand) 55%,var(--surface,#fff))}.otr-clock path.pk{fill:var(--brand)}.otr-clock text{font-size:10px;fill:var(--muted);text-anchor:middle}.otr-clock .c1{font-size:15px;font-weight:700;fill:var(--ink)}.otr-clock .c2{font-size:9.5px}
  .otr-fc{list-style:none;margin:0;padding:0;display:grid;gap:6px}.otr-fc li{display:grid;grid-template-columns:78px minmax(0,1fr) auto;gap:8px;align-items:center;font-size:13px;color:var(--ink)}.otr-fc span:last-child{color:var(--muted);white-space:nowrap}.otr-c{background:var(--surface,#fff);border:1px solid var(--line);border-radius:16px;padding:14px 16px}
  .otr-c h3{font-size:14px;margin:12px 0 8px;color:var(--ink)}.otr-c h3:first-child{margin-top:0}
  .otr-bar{display:grid;grid-template-columns:110px minmax(0,1fr) auto;gap:8px;align-items:center;margin:6px 0;font-size:13px;color:var(--ink)}.otr-bl{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .otr-tr{height:10px;border-radius:6px;background:color-mix(in srgb,var(--ink) 7%,transparent);overflow:hidden}.otr-tr i{display:block;height:100%;background:var(--brand);border-radius:6px}.otr-bv{white-space:nowrap;font-variant-numeric:tabular-nums}.otr-bv small{color:var(--muted)}
  .otr-svg{width:100%;height:auto}.otr-svg .ln{fill:none;stroke:var(--brand);stroke-width:2.5}.otr-svg circle{fill:var(--brand)}.otr-svg .ax{stroke:var(--line)}.otr-svg text{font-size:11px;fill:var(--muted)}
  .otr-al{margin:6px 0;padding:8px 10px;border-radius:10px;font-size:13px}.otr-al.bad{background:#FBE6E4;color:#7A2A22}.otr-al.warn{background:#FBEFD9;color:#5C3A08}.otr-al.info{background:#E6F0FA;color:#1F4E79}.otr-al.ok{background:#E3F2E8;color:#1D6B3F}
  .otr-tw{overflow-x:auto;padding:0}.otr-t{width:100%;border-collapse:collapse;font-size:13.5px;color:var(--ink)}.otr-t th{text-align:left;font-weight:600;color:var(--muted);padding:10px;border-bottom:1px solid var(--line);white-space:nowrap}
  .otr-t td{padding:10px;border-bottom:1px solid var(--line)}.otr-t .r{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}.otr-dh td{background:color-mix(in srgb,var(--brand) 8%,var(--surface,#fff));font-weight:700;color:var(--ink)}
  .otr-r{cursor:pointer}.otr-r:hover td{background:color-mix(in srgb,var(--ink) 4%,transparent)}.otr-st td{font-weight:600;background:color-mix(in srgb,var(--ink) 3%,transparent)}.otr-t tfoot td{font-weight:700;border-top:2px solid var(--brand)}
  .otr-in{width:100%;border-collapse:collapse;font-size:12.5px}.otr-in th,.otr-in td{padding:6px 8px;border-bottom:1px dashed var(--line)}.otr-sub>td{background:color-mix(in srgb,var(--ink) 2%,transparent);padding:4px 10px 10px}
  .otm-wk{margin:10px 0;padding:10px 12px;border-radius:12px;border:1px solid var(--line);background:color-mix(in srgb,var(--brand) 5%,var(--surface,#fff));display:grid;gap:3px;font-size:13.5px;color:var(--ink)}.otm-wk ul{margin:4px 0 0;padding-left:18px;color:#8A560F}.otm-wk em{color:#1D6B3F;font-style:normal}
  @media(max-width:900px){.otr-k{grid-template-columns:repeat(2,minmax(0,1fr))}.otr-g{grid-template-columns:1fr}}
  @media(max-width:640px){.otr-t .mh{display:none}.otr-t th,.otr-t td{padding:8px 6px}.otr-in td,.otr-in th{white-space:nowrap}.otr-bar{grid-template-columns:72px minmax(0,1fr) auto}}`;
  document.head.appendChild(css);
})();
