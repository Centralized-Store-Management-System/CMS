/* Schedule › Roster: ตารางรายเดือนของ Back Office (คนที่ไม่สังกัดสาขา — HR · Finance · IT ฯลฯ)
 *
 * เจ้าของร้านขอ: ตั้งตารางทำงานรายวันของ Back Office ได้เหมือนพนักงานสาขา (เดิมตั้งได้แค่รูปแบบกะรายสัปดาห์ที่แท็บ Back Office)
 * กติกาเดิมที่ยังคงไว้ (js/schedule-central.js):
 *   - สาขาไม่เห็นตารางของ Back Office → ส่วนนี้แสดงเฉพาะคนที่ดูแลทุกสาขา (allBranch: Owner · Admin · HR ฯลฯ)
 *   - ไม่นับในกำลังคนของสาขา → ตารางแยกใต้ตารางสาขา ไม่รวมในแถว "มี/ต้องการ"
 *   - ตารางที่บันทึกไม่มีสาขา (branch = '') · Role ที่ไม่ต้องลงเวลา (noClockRoles เช่น Final Verifier) ไม่แสดง
 * ต่อท้าย view เดิมของ Roster (ไม่แก้ mod-schedule.js) · ใช้ saveSchedule() ตัวเดียวกับตารางสาขา
 */
'use strict';
(function () {
  if (typeof modBy !== 'function') return;
  const mod = modBy('sched'), sub = mod && (mod.subs || []).find(s => s.key === 'month');
  if (!sub || sub.__bo) return;
  sub.__bo = 1;

  const maySee = () => typeof canSeeBO === 'function' ? canSeeBO() : typeof allBranch === 'function' && allBranch();   // กลุ่ม: js/role-groups.js
  const noClock = () => (typeof noClockRoles === 'function' ? noClockRoles() : new Set(['verifier']));
  function emps(m) {
    const first = m + '-01', last = m + '-' + pad(daysIn(m)), co = typeof isCompanyLevel === 'function' ? isCompanyLevel : null, nc = noClock();
    return (S.t.employees || []).filter(e => (typeof empGroup === 'function' ? empGroup(e) === 'bo' : (co ? co(e, e.role) : !String(e.branch || '').trim()) && !nc.has(e.role))
      && workingIn(e, first, last)).sort(byRole);
  }
  // กะที่ใช้ได้: กะกลาง (ไม่ผูกสาขา) ก่อน ถ้ายังไม่มีก็ใช้ทุกกะ
  const boShifts = () => { const c = (S.t.shifts || []).filter(s => !s.branch); return c.length ? c : (S.t.shifts || []); };
  const entryOf = (empId, d) => (S.t.schedule || []).find(r => r.empId === empId && r.date === d);
  function curVal(empId, d) {
    const r = entryOf(empId, d);
    if (!r || !String(r.shift || '').trim()) return '';
    const c = Calc.upper(r.shift);
    return Calc.isOffCode(c) ? 'OFF' : c;
  }

  function cell(e, d, ctx, T, edit) {
    if (!employed(e, d)) return '<td><button class="cellbtn elsewhere" disabled aria-label="ยังไม่ได้เริ่มงาน"><span class="pill">·</span></button></td>';
    const k = d + '|' + e.id, pend = S.f.boPend && k in S.f.boPend;
    const p = Calc.planFor(e, d, ctx), lv = typeof leaveOn === 'function' ? leaveOn(e.id, d) : null;
    const cur = pend ? S.f.boPend[k] : curVal(e.id, d);
    const cls = ['cellbtn'];
    let text;
    if (pend) { text = cur === 'OFF' ? 'หยุด' : cur || 'ตามรูปแบบ'; cls.push('dirty'); }
    else if (lv) { cls.push('leave'); text = 'ลา'; }
    else if (p.off) { cls.push('off'); text = 'หยุด'; }
    else if (p.name === 'กำหนดเวลาเอง') { cls.push('custom'); text = (p.start || '').replace(':00', ''); }
    else text = p.code || '•';
    if (!pend && p.source !== 'ตารางงาน') cls.push('def');
    const code = pend ? cur : p.code, color = (pend ? cur === 'OFF' : p.off) ? 'var(--muted)' : shiftColor(code);
    const tip = `${shortName(e)} ${thDate(d)}: ${lv ? lv.type + ' (' + lv.status + ')' : planLabel(p)}${p.source !== 'ตารางงาน' ? ' (' + p.source + ')' : ''}`;
    const face = `<span class="${cls.join(' ')}" style="--sc:${color}" aria-hidden="true"><span class="pill">${esc(text)}</span></span>`;
    if (!edit || lv) return `<td><button class="${cls.join(' ')}" style="--sc:${color}" disabled title="${esc(tip)}" aria-label="${esc(tip)}"><span class="pill">${esc(text)}</span></button></td>`;
    const pat = ((typeof timeCtx === 'function' ? timeCtx().patterns : {})[e.id] || {})['d' + Calc.weekday(d)], pc = Calc.upper(pat || '');
    const def = !pc ? 'เวลาปกติ' : Calc.isOffCode(pc) ? 'หยุด' : pc;
    const o = (v, t) => `<option value="${esc(v)}"${cur === v ? ' selected' : ''}>${esc(t)}</option>`;
    const list = boShifts(), codes = list.map(s => Calc.upper(s.code));
    let opts = o('', `ตามรูปแบบกะ (${def})`) + list.map(s => o(Calc.upper(s.code), `${s.code} · ${s.name} ${s.start}–${s.end}`)).join('');
    if (cur && cur !== 'OFF' && !codes.includes(cur)) { const s = shiftByCode(cur); opts += o(cur, s ? `${s.code} · ${s.name} ${s.start}–${s.end}` : cur); }
    opts += o('OFF', 'หยุด');
    return `<td><div class="cellpick">${face}<select data-bocell="${esc(e.id)}/${d}" title="${esc(tip)}" aria-label="${esc(tip)}">${opts}</select></div></td>`;
  }

  function section() {
    const m = S.month, list = emps(m);
    if (!list.length) return '';
    const dates = monthDates(m), T = today(), ctx = schedView(), hol = ctx.hol || {};
    const edit = can('schedule_edit') && !frozenMonth(m);
    const pendN = Object.keys(S.f.boPend || {}).length;
    let h = `<h3 class="h3" id="bo-roster">ตารางงาน Back Office ${esc(thMonth(m))}</h3>
      <p class="note" style="margin-top:0">คนที่ไม่สังกัดสาขา · ไม่นับในกำลังคนของสาขา และสาขาไม่เห็นตารางนี้ · ช่องที่ไม่ได้ตั้ง = ตามรูปแบบกะที่แท็บ Back Office${boShifts().some(s => !s.branch) ? '' : ' · ยังไม่มีกะกลาง (สร้างที่แท็บ Shifts เว้นช่องสาขาว่าง)'}</p>`;
    if (pendN) h += `<div class="group pad savebar"><span class="main"><b>แก้ไขแล้ว ${pendN} ช่อง</b><span class="sb-note"> ยังไม่ได้บันทึก</span></span><button class="btn" data-a="boRosterDiscard">ยกเลิก</button><button class="btn primary" data-a="boRosterSave">บันทึกตาราง Back Office</button></div>`;
    const head = `<tr><th class="rname">Back Office</th>${dates.map(d => { const wd = Calc.weekday(d); const c = [hol[d] ? 'hol' : '', wd === 0 || wd === 6 ? 'wkend' : '', d === T ? 'today' : ''].join(' '); return `<th class="${c}" title="${esc(hol[d] || '')}">${+d.slice(8)}<small>${WD[wd]}</small></th>`; }).join('')}<th>รวม</th></tr>`;
    const rows = list.map(e => {
      let mins = 0, days = 0;
      dates.forEach(d => { const p = Calc.planFor(e, d, ctx); if (!p.off && p.source !== 'ค่าตั้งต้น' && employed(e, d)) { days++; mins += Calc.planMinutes(p, S.settings); } });
      return `<tr><td class="rname"><b>${esc(shortName(e))}</b><small>${esc(e.position || ROLE_NAME[e.role] || '')}</small></td>${dates.map(d => cell(e, d, ctx, T, edit)).join('')}<td class="wk">${hrsShort(mins)}<br>${days} วัน</td></tr>`;
    }).join('');
    return h + `<div class="roster-wrap bo"><table class="roster"><thead>${head}</thead><tbody>${rows}</tbody></table></div>`;
  }

  const v0 = sub.view;
  sub.view = function () {
    const h = v0.apply(this, arguments);
    let extra = '';
    try { if (maySee()) extra = section(); } catch (e) { console.warn('roster-backoffice', e); }
    if (!extra) return h;
    // วางต่อจากตารางสาขา (ก่อนส่วนตรวจตาราง/ชั่วโมง) จะได้ไม่ต้องเลื่อนลงไปท้ายหน้า
    let at = h.indexOf('<h3 class="h3">ตรวจตาราง');
    if (at < 0) at = h.indexOf('<h3 class="h3">ชั่วโมงตามตาราง');
    return at < 0 ? h + extra : h.slice(0, at) + extra + h.slice(at);
  };

  // เลือกกะ: เก็บไว้ก่อน กดบันทึกครั้งเดียว (เหมือนตารางสาขา)
  document.addEventListener('change', ev => {
    const sel = ev.target && ev.target.closest && ev.target.closest('select[data-bocell]');
    if (!sel) return;
    const [empId, d] = sel.dataset.bocell.split('/'), k = d + '|' + empId;
    S.f.boPend = S.f.boPend || {};
    if (sel.value === curVal(empId, d)) delete S.f.boPend[k]; else S.f.boPend[k] = sel.value;
    keep();
  });
  function keep() {
    const w = document.querySelector('.roster-wrap.bo'), st = w ? [w.scrollLeft, w.scrollTop] : null, y = window.scrollY;
    App.render();
    const w2 = document.querySelector('.roster-wrap.bo'); if (w2 && st) { w2.scrollLeft = st[0]; w2.scrollTop = st[1]; }
    window.scrollTo(0, y);
  }
  // ปุ่ม data-a ลงทะเบียนที่ ACT โดยตรง (defMod รวม acts ไปแล้วตอนสร้างโมดูล)
  ACT.boRosterDiscard = () => { S.f.boPend = {}; keep(); };
  ACT.boRosterSave = async () => {
    const pend = S.f.boPend || {}, rows = Object.entries(pend).map(([k, v]) => { const [date, empId] = k.split('|'); return { date, empId, branch: '', shift: v, start: '', end: '' }; });
    if (!rows.length) return;
    S.f.boPend = {};
    rows.forEach(r => { r.id = r.date + '_' + r.empId; DB.local('schedule', r); });
    keep();
    try { await saveSchedule(rows); toast(`บันทึกตาราง Back Office ${rows.length} ช่อง`); keep(); }
    catch (e) { S.f.boPend = { ...pend, ...S.f.boPend }; keep(); toast('บันทึกไม่สำเร็จ ช่องที่แก้ยังอยู่ กดบันทึกอีกครั้ง: ' + e.message); }
  };
})();
