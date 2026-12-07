/* ผู้บริหารสูงสุด (Owner · Final Verifier) ไม่อยู่ในการคำนวณใดๆ: เงินเดือน · ตารางงาน · สิทธิ์ลา
 *
 * เจ้าของร้านกำหนด (7 ธ.ค. 2569): Owner และ Final Verifier เป็นผู้บริหารลำดับสูงสุด ไม่คิดเงินเดือน ไม่จัดตาราง ไม่นับวันลา
 *   - ใครคือผู้บริหาร: Role 'owner' + Role ที่ไม่ต้องลงเวลา (settings.noClockRoles · ค่าเริ่มต้น verifier) → isExecEmp() จุดเดียว
 *   - ยังอยู่ใน HR (ข้อมูลพนักงาน) และเข้าระบบ/อนุมัติได้ตามปกติ — ตัดเฉพาะการคำนวณ
 * แก้พร้อมกัน: สิทธิ์พักร้อนเกิดเมื่อทำงานครบ 1 ปี (ตั้งค่าเขียนไว้แล้ว และหน้าอนุมัติ/สรุปตารางใช้กติกานี้)
 *   แต่การคำนวณเงินเดือน (Calc.payroll) ยังให้สิทธิ์พักร้อนเต็มตั้งแต่วันแรก → ลาพักร้อนก่อนครบปีได้ค่าจ้าง ไม่ตรงกัน
 * ต่อยอดของเดิม (wrap) ไม่แก้ calc.js / mod-payroll.js / mod-time.js · ฝั่งเซิร์ฟเวอร์คู่กัน: 69_ExecExclude.gs
 */
'use strict';
(function () {
  const noClock = () => (typeof noClockRoles === 'function' ? noClockRoles() : new Set(['verifier']));
  if (typeof window.isExecEmp !== 'function') window.isExecEmp = e => !!e && (e.role === 'owner' || noClock().has(e.role));   // ตัวจริงอยู่ js/role-groups.js

  /* ---------- เงินเดือน ---------- */
  if (typeof Calc === 'object' && Calc && !Calc.__exec) {
    Calc.__exec = 1;
    const pe0 = Calc.payrollEmps;
    Calc.payrollEmps = function (emps) { return pe0.apply(this, arguments).filter(e => !isExecEmp(e)); };
    const p0 = Calc.payroll;
    // พักร้อน: ยังทำงานไม่ครบ 1 ปีภายในสิ้นเดือนนั้น = สิทธิ์ 0 (ลาพักร้อน = ไม่ได้ค่าจ้าง)
    Calc.payroll = function (x) {
      try {
        const e = x && x.emp, m = x && x.month;
        if (e && e.startDate && m) {
          const last = m + '-' + Calc.pad(Calc.daysInMonth(m));
          if (Calc.addDays(String(e.startDate), 365) > last) x = { ...x, st: { ...(x.st || {}), annualDays: 0 } };
        }
      } catch (_) { /* คำนวณตามเดิม */ }
      return p0.call(this, x);
    };
  }

  /* ---------- วันนี้ของสาขา (หน้า Today ของ Manager) + ตารางงานวันนี้ (ภาพรวม Owner) ----------
   * todayRoster() เดิมรวมทุกคนที่ inBr() ผ่าน — คนที่ไม่มีสาขา (Back Office / ผู้บริหาร) ผ่านทุกสาขา
   * → Manager สาขาเห็น Final Verifier + HR ขึ้น "ยังไม่ลงเวลา" (เจ้าของร้านเจอ 7 ธ.ค. 2569)
   * กติกา: ผู้บริหารไม่ขึ้นเลย · Back Office (ไม่มีสาขา) ขึ้นเฉพาะเมื่อวันนี้ไปทำงานที่สาขาจริง
   *        หรือคนดูเป็น Owner / เป็นคน Back Office เอง (ดูทีมส่วนกลางของตัวเอง) */
  if (typeof todayRoster === 'function' && !todayRoster.__exec) {
    const tr0 = todayRoster;
    todayRoster = function () {
      const R = tr0.apply(this, arguments);
      try {
        const me = S.me || {}, myE = me.empId && S.t.employees.find(e => e.id === me.empId);
        const seeBO = typeof canSeeBO === 'function' ? canSeeBO() : me.role === 'owner' || (myE && !myE.branch);
        const isBO = e => typeof empGroup === 'function' ? empGroup(e) === 'bo' : !e.branch;
        return R.filter(r => !isExecEmp(r.e) && (!isBO(r.e) || seeBO || (r.p && r.p.branch)));
      } catch (_) { return R; }
    };
    todayRoster.__exec = 1;
  }

  if (typeof modBy !== 'function') return;

  /* ---------- สิทธิ์ลา (Time › Leave) ---------- */
  const tm = modBy('time'), lv = tm && (tm.subs || []).find(s => s.key === 'leave');
  if (lv && !lv.__exec) {
    lv.__exec = 1;
    const v0 = lv.view;
    lv.view = function () {
      const h = v0.apply(this, arguments);
      try {
        const a = h.indexOf('<h3 class="h3">สิทธิ์ลาที่ใช้ไป</h3>'); if (a < 0) return h;
        const b = h.indexOf('<p class="note">', a); if (b < 0) return h;
        const y = S.month.slice(0, 4), st = S.settings || {}, endY = y + '-12-31';
        const used = (eid, t) => sum(S.t.leaves.filter(l => l.empId === eid && l.type === t && l.status === 'อนุมัติ' && (l.dateFrom || '').startsWith(y)), 'days');
        const rows = activeEmps().filter(e => !isExecEmp(e)).map(e => {
          const yet = e.startDate && addDays(String(e.startDate), 365) > endY;
          const an = yet ? 'พักร้อน ยังไม่ครบ 1 ปี' : `พักร้อน ${fmtQ(used(e.id, 'ลาพักร้อน'))}/${st.annualDays}`;
          return `<div class="row static">${avatar(e)}<span class="main"><span class="t">${esc(shortName(e))}</span><span class="s">ป่วย ${fmtQ(used(e.id, 'ลาป่วย'))}/${st.sickPaidDays}, กิจ ${fmtQ(used(e.id, 'ลากิจ'))}/${st.personalPaidDays}, ${an}, ขาดงาน ${fmtQ(used(e.id, 'ขาดงาน'))} วัน</span></span></div>`;
        }).join('') || empty('ยังไม่มีพนักงาน');
        return h.slice(0, a) + `<h3 class="h3">สิทธิ์ลาที่ใช้ไป</h3><div class="group">${rows}</div>` + '<p class="note" style="margin-bottom:0">Owner และ Final Verifier (ผู้บริหารสูงสุด) ไม่นับสิทธิ์ลา เงินเดือน และตารางงาน</p>' + h.slice(b);
      } catch (_) { return h; }
    };
  }

  /* ---------- ตารางงาน (Schedule › Back Office: รูปแบบกะรายสัปดาห์) ---------- */
  const sm = modBy('sched'), bo = sm && (sm.subs || []).find(s => s.key === 'backoffice');
  if (bo && !bo.__exec) {
    bo.__exec = 1;
    const v1 = bo.view;
    bo.view = function () {
      // ตารางนี้ใช้ S.t.employees ตรงๆ → ซ่อนผู้บริหารเฉพาะระหว่างวาด (ไม่แก้ข้อมูลจริง)
      const all = S.t.employees;
      try { S.t.employees = all.filter(e => !isExecEmp(e)); return v1.apply(this, arguments); } finally { S.t.employees = all; }
    };
  }
})();
