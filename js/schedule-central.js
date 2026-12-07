/* กะประจำสัปดาห์ของตำแหน่งที่ "ไม่ใช่พนักงานสาขา" (HR · Finance · IT Advance · Final Verifier)
 *
 * กติกาที่เจ้าของร้านกำหนดไว้ (อย่าเปลี่ยนโดยไม่ถาม):
 *   - ตำแหน่งระดับบริษัทไม่สังกัดสาขา → ไม่เข้าตารางงานและไม่นับในกำลังคนที่ต้องการต่อกะของสาขา
 *   - เวลาทำงาน "กำหนดรายตำแหน่ง ไม่เหมือนกัน" → สร้างกะของตัวเองที่แท็บ Shifts เว้นช่อง "ใช้ที่สาขา" ว่าง
 *   - ลงเวลาเฉพาะตอนไปสาขา → ไม่ต้องมีกะทุกวัน เว้นวันที่ไม่เข้าสาขาไว้ได้
 *   - Final Verifier ไม่มีกะ ไม่มีตารางงาน → เว้นว่างทั้งแถว = ถูกต้องแล้ว ไม่ต้องใส่อะไร
 *
 * ปัญหาที่ไฟล์นี้แก้: `pPatterns()` กรองคนด้วย `e.branch === b` คนที่ไม่สังกัดสาขา (branch ว่าง)
 * จึงไม่โผล่ในหน้าไหนเลย ตั้งกะประจำสัปดาห์ให้ไม่ได้ → ต่อตาราง "ส่วนกลาง" ท้ายหน้าเดิม
 * ใช้ปุ่ม แปรงระบายกะ และการบันทึกชุดเดียวกับของเดิมทั้งหมด (`data-a="patCell:"` → `patTap` → `patSave`)
 *
 * ต่อยอดด้วยการ wrap view เดิม ไม่แก้ `mod-schedule.js`
 */
'use strict';
(function () {
  if (typeof modBy !== 'function') return;
  const m = modBy('sched'), sub = m && m.subs && m.subs.find(s => s.key === 'pattern');
  if (!sub || sub.__central) return;
  sub.__central = 1;

  /** พนักงานที่ไม่สังกัดสาขา — ตัดสินจากระดับ org. ชุดเดียวกับที่ใช้ทั้งระบบ (hr-position-perms.js) */
  function centralEmps() {
    const co = typeof isCompanyLevel === 'function' ? isCompanyLevel : null;
    return (S.t.employees || [])
      .filter(e => e.status !== 'ลาออก' && (co ? co(e, e.role) : !String(e.branch || '').trim()))
      .sort(typeof byRole === 'function' ? byRole : undefined);
  }

  function table(emps) {
    const edit = typeof can === 'function' && can('schedule_edit');
    let h = `<h3 class="h3">ส่วนกลาง — ไม่สังกัดสาขา ${emps.length} คน</h3>`;
    h += '<p class="note">ตำแหน่งระดับบริษัทไม่เข้าตารางงานของสาขา และไม่ถูกนับในกำลังคนที่ต้องการต่อกะ '
      + 'เวลาทำงานกำหนดรายตำแหน่ง สร้างกะของตัวเองที่แท็บ Shifts แล้วเว้นช่อง "ใช้ที่สาขา" ว่าง '
      + 'ลงเวลาเฉพาะตอนไปสาขา จึงเว้นวันที่ไม่เข้าสาขาไว้ได้ '
      + 'ตำแหน่งที่ทำงานตามรอบเอกสาร เช่น Final Verifier เว้นว่างทั้งแถวไว้ได้เลย</p>';
    h += `<div class="roster-wrap"><table class="roster pat"><thead><tr><th class="rname">ส่วนกลาง</th>${
      WEEK.map(w => `<th class="${w === 0 || w === 6 ? 'wkend' : ''}">${WD[w]}<small>${WD_FULL[w]}</small></th>`).join('')
    }<th>ต่อสัปดาห์</th></tr></thead><tbody>`;
    emps.forEach(e => {
      const x = patMinutes(e.id), bad = x.mins > MAX_WEEK_MIN || x.days > MAX_RUN;
      h += `<tr><td class="rname"><b>${esc(shortName(e))}</b><small>${esc(e.position || ROLE_NAME[e.role] || '')}</small></td>${
        WEEK.map(w => {
          const c = patVal(e.id, w);
          const dirty = S.f.patPend && S.f.patPend[e.id] && ('d' + w) in S.f.patPend[e.id];
          const off = Calc.isOffCode(c) && c !== '', none = c === '';
          const lbl = esc(shortName(e) + ' ' + WD_FULL[w] + ': ' + (none ? 'ยังไม่กำหนด' : c));
          return `<td><button class="cellbtn${off ? ' off' : ''}${none ? ' def' : ''}${dirty ? ' dirty' : ''}"${edit ? '' : ' disabled'}`
            + ` style="--sc:${off || none ? 'var(--muted)' : shiftColor(c)}" data-a="patCell:${e.id}/${w}" aria-label="${lbl}">`
            + `${none ? '' : esc(c)}</button></td>`;
        }).join('')
      }<td class="wk${bad ? ' bad' : ''}">${hrsShort(x.mins)}<br>${x.days} วัน</td></tr>`;
    });
    return h + '</tbody></table></div>';
  }

  const view0 = sub.view;
  sub.view = function () {
    let h = view0.apply(this, arguments);
    try {
      const emps = centralEmps();
      if (emps.length) h += table(emps);
    } catch (_) { /* ถ้าโครงหน้าเปลี่ยน ให้แสดงของเดิมไว้ก่อน ไม่ทำหน้าพัง */ }
    return h;
  };
})();
