/* ตารางงาน Back Office — ตำแหน่งที่ "ไม่ใช่พนักงานสาขา" (HR · Finance · IT Advance · Final Verifier)
 *
 * กติกาที่เจ้าของร้านกำหนดไว้ (อย่าเปลี่ยนโดยไม่ถาม):
 *   - ตำแหน่งระดับบริษัทไม่สังกัดสาขา → ไม่เข้าตารางงานและไม่นับในกำลังคนที่ต้องการต่อกะของสาขา
 *   - **สาขาไม่เห็นตารางและไม่ตั้งกะของ Back Office** → แท็บนี้เปิดให้เฉพาะคนที่ไม่สังกัดสาขา
 *   - เวลาทำงาน "กำหนดรายตำแหน่ง ไม่เหมือนกัน" → สร้างกะของตัวเองที่แท็บ Shifts แล้วตั้ง "ใช้ที่" = Back Office
 *     (เดิมเขียนไว้ผิดว่าให้ "เว้นช่องว่าง" ซึ่งแปลว่าใช้ได้ทุกสาขา กะ Back Office จึงไปโผล่ในตารางของสาขาด้วย
 *      ขอบเขตกะอยู่ที่ SHIFT_BO / shiftsFor() ใน js/core.js)
 *   - ลงเวลาเฉพาะตอนไปสาขา ไม่บังคับรัศมี (ดู js/clock.js) → ไม่ต้องมีกะทุกวัน เว้นวันที่ไม่เข้าสาขาได้
 *   - Final Verifier ไม่มีกะ ไม่มีตารางงาน → เว้นว่างทั้งแถว = ถูกต้องแล้ว
 *
 * ใครเห็นแท็บนี้: คนที่ไม่สังกัดสาขา (scope '*' → Owner · Admin · HR · Final Verifier)
 *   ให้สิทธิ์คนอื่นเพิ่ม: ดันคีย์ PERM เข้า S.me.perms ที่ grant() — จุดเดียว
 *   Owner ผ่าน can() เสมออยู่แล้ว ไม่ต้องให้สิทธิ์
 *
 * ปัญหาที่แก้: `pPatterns()` กรองคนด้วย `e.branch === b` คนที่ไม่สังกัดสาขาจึงไม่โผล่ที่ไหนเลย
 *   ตั้งกะประจำสัปดาห์ให้ไม่ได้ · แท็บนี้ใช้ปุ่ม แปรงระบายกะ และการบันทึกชุดเดียวกับของเดิม
 *   (`data-a="patCell:"` → `patTap` → `patSave`)
 *
 * ต่อยอดของเดิมทั้งหมด ไม่แก้ `mod-schedule.js`
 */
'use strict';
(function () {
  if (typeof modBy !== 'function') return;
  const m = modBy('sched');
  if (!m || !m.subs || m.__bo) return;
  m.__bo = 1;

  const PERM = '__bosched';
  /** ไม่สังกัดสาขา = เห็นแท็บนี้ · เพิ่มเงื่อนไขให้สิทธิ์คนอื่นได้ที่บรรทัดนี้จุดเดียว */
  const maySee = () => typeof canSeeBO === 'function' ? canSeeBO() : typeof allBranch === 'function' && allBranch();   // กลุ่ม: js/role-groups.js
  function grant() {
    if (!S.me) return;
    const has = (S.me.perms || []).indexOf(PERM) >= 0;
    if (maySee() && !has) S.me.perms = (S.me.perms || []).concat(PERM);
    else if (!maySee() && has) S.me.perms = (S.me.perms || []).filter(k => k !== PERM);
  }
  if (typeof renderNav === 'function') {
    const r0 = renderNav;
    window.renderNav = function () { grant(); return r0.apply(this, arguments); };
  }

  /** พนักงานที่ไม่สังกัดสาขา — ตัดสินจากระดับ org. ชุดเดียวกับที่ใช้ทั้งระบบ (hr-position-perms.js) */
  function centralEmps() {
    const co = typeof isCompanyLevel === 'function' ? isCompanyLevel : null;
    return (S.t.employees || [])
      .filter(e => e.status !== 'ลาออก' && (typeof empGroup === 'function' ? empGroup(e) === 'bo' : co ? co(e, e.role) : !String(e.branch || '').trim()))
      .sort(typeof byRole === 'function' ? byRole : undefined);
  }

  function pBackOffice() {
    const edit = typeof can === 'function' && can('schedule_edit');
    const emps = centralEmps();
    let h = '<p class="note">ตารางของตำแหน่งที่ไม่สังกัดสาขา — ไม่เข้าตารางงานของสาขา และไม่ถูกนับในกำลังคนที่ต้องการต่อกะ '
      + 'พนักงานสาขาไม่เห็นหน้านี้ · เวลาทำงานกำหนดรายตำแหน่ง สร้างกะของตัวเองที่แท็บ Shifts แล้วตั้ง "ใช้ที่" = Back Office '
      + 'ลงเวลาเฉพาะตอนไปสาขา ไม่บังคับรัศมี จึงเว้นวันที่ไม่เข้าสาขาไว้ได้ '
      + 'ตำแหน่งที่ทำงานตามรอบเอกสาร เช่น Final Verifier เว้นว่างทั้งแถวไว้ได้เลย</p>';
    if (!emps.length) return h + `<div class="group">${empty('ยังไม่มีพนักงานที่ไม่สังกัดสาขา')}</div>`;
    const pendN = Object.keys(S.f.patPend || {}).length;
    if (pendN) h += `<div class="group pad" style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">`
      + `<span class="main">แก้รูปแบบกะ ${pendN} คน ยังไม่ได้บันทึก</span>`
      + `<button class="btn" data-a="patDiscard">ยกเลิก</button><button class="btn primary" data-a="patSave">บันทึก</button></div>`;
    h += `<div class="roster-wrap"><table class="roster pat"><thead><tr><th class="rname">Back Office</th>${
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

  // แท็บของตัวเอง ต่อท้าย Shift Patterns — perm คุมการมองเห็น (allowedSubs ใน app.js ใช้ can())
  const at = m.subs.findIndex(s => s.key === 'pattern');
  m.subs.splice(at < 0 ? m.subs.length : at + 1, 0,
    { key: 'backoffice', label: 'Back Office', perm: [PERM], view: pBackOffice });
})();
