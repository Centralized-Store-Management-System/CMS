/* เงินเดือนเห็นตามกลุ่มพนักงาน (10 ธ.ค. 2569 · กติกาเจ้าของ)
 * · กลุ่มสาขา (Manager · Staff): HR ทุกคน + Owner + เจ้าตัว เห็นตัวเลข (HR ทำเงินเดือน: สาย ขาด OT เบี้ยขยัน เงินได้อื่น) · Manager สาขาไม่เห็นของลูกน้อง
 * · กลุ่ม Back Office (HR · IT/Admin · Finance ฯลฯ): HR Manager + Owner + เจ้าตัว
 *     เงินเดือนตายตัว: ไม่คิด OT / ทำงานวันหยุด / เบี้ยขยัน / เงินได้อื่น · ยังหักขาดงาน ลาไม่รับค่าจ้าง สาย ประกันสังคม ภาษี
 * · คนอื่นเห็น XXXX ทุกหน้า ทุกอุปกรณ์ · ใส่เงินเดือนได้ตอนเพิ่มพนักงานใหม่ · ปรับทีหลัง = Owner หรือ Staff Request › Salary (HR)
 * ตัวจริงอยู่ที่เซิร์ฟเวอร์ (cms-server-src 73_SalaryPrivacy.gs ส่ง XXXX มาเลย + ธง S.me.salaryBO ของ HR Manager)
 * ไฟล์นี้: แสดงผลตามกติกาเดียวกัน + กันค่า XXXX ไม่ให้ถูกบันทึกทับ + สูตร Back Office · ไม่แก้ไฟล์เดิม (wrap) · fmt('XXXX') = 'XXXX' (core.js) */
(function () {
  const MASK = 'XXXX';
  const MONEY = ['rate', 'base', 'absentDed', 'lateDed', 'otPay', 'holPay', 'allowance', 'bonus', 'otherDed', 'gross', 'sso', 'employerSso', 'tax', 'net', 'branchSplit'];
  const BO_EXTRA = ['allowance', 'bonus', 'otherDed'];
  const me = () => (typeof S !== 'undefined' && S.me) || null;
  const full = () => !!(me() && me().role === 'owner');
  const self = () => String((me() && me().empId) || '');
  // กลุ่ม (ตรงกับเซิร์ฟเวอร์: manager / staff / Role ที่ไม่รู้จัก = สาขา · ที่เหลือ = Back Office)
  const group = e => { const r = String((e && e.role) || '').toLowerCase(); return ['hr', 'admin', 'owner', 'verifier'].includes(r) ? 'bo' : 'branch'; };
  const canSee = e => {
    const m = me(); if (!m || !e) return true;
    if (m.role === 'owner' || String(e.id) === self()) return true;
    if (m.salaryAll === true) return true;   // HR Controller เห็นทุกคน (19 ธ.ค. 2569 · เจ้าของร้าน · เซิร์ฟเวอร์ gas-overlay.ts ส่งธงมา)
    if (typeof window.SALARY_GRANT === 'function' && window.SALARY_GRANT(e)) return true;   // Payroll ดูอย่างเดียว ที่ Owner อนุมัติ (payroll-view.js)
    return group(e) === 'branch' ? m.role === 'hr' : m.salaryBO === true;
  };
  let rawEmps = [];
  const empOf = id => rawEmps.find(e => String(e.id) === String(id)) || { id, role: '' };
  const REAL = Symbol('salary');   // ซ่อนแบบคืนได้: รู้สิทธิ์/ตัวตนทีหลัง (เช่น ได้ธง salaryBO) แสดงตัวเลขจริงกลับมา
  const maskEmp = e => {
    if (!e) return;
    if (canSee(e)) { if (e.rateMasked && e[REAL] !== undefined) { e.rate = e[REAL]; delete e.rateMasked; } return; }
    if (!e.rateMasked && e.rate !== '' && e.rate != null) { e[REAL] = e.rate; e.rate = MASK; e.rateMasked = true; }
  };
  const maskPay = r => {
    if (!r) return;
    if (canSee(empOf(r.empId))) { if (r.salaryMasked && r[REAL]) { Object.assign(r, r[REAL]); delete r.salaryMasked; } return; }
    if (!r.salaryMasked) { const keep = {}; MONEY.forEach(k => { if (k in r) { keep[k] = r[k]; r[k] = MASK; } }); r[REAL] = keep; r.salaryMasked = true; }
  };
  window.SALARY_PRIVACY = { MASK, full, canSee, group, masked: e => !!(e && e.rateMasked) };

  // 1) ข้อมูลในเครื่อง: ซ่อนตอนอ่าน ครอบคลุมทุกทางที่ข้อมูลเข้ามา (เข้าระบบ / โหลดใหม่ / LiveSync / บันทึก)
  function guard(table, mask) {
    let rows = S.t[table] || [], key = '';
    Object.defineProperty(S.t, table, {
      configurable: true, enumerable: true,
      get() {   // ตรวจซ้ำเมื่อข้อมูล/ผู้ใช้เปลี่ยนเท่านั้น (empById ถูกเรียกถี่)
        if (table === 'employees') rawEmps = Array.isArray(rows) ? rows : [];
        if (me() && !full() && Array.isArray(rows)) { const k = rows.length + '|' + S.rev + '|' + self() + '|' + (me().salaryBO ? 1 : 0) + (me().salaryAll ? 1 : 0); if (k !== key || rows !== guard.last[table]) { rows.forEach(mask); key = k; guard.last[table] = rows; } }
        return rows;
      },
      set(v) { rows = v; key = ''; if (table === 'employees') rawEmps = Array.isArray(v) ? v : []; }
    });
  }
  guard.last = {};
  if (typeof S !== 'undefined' && S.t) { guard('employees', maskEmp); guard('payroll', maskPay); }

  // 2) สูตร Back Office: เงินเดือนตายตัว — ตัด OT / ทำงานวันหยุด / เงินได้อื่น ก่อนเข้าสูตรกลาง (เหมือนเซิร์ฟเวอร์ salBoInput_)
  if (typeof Calc === 'object' && Calc.payroll) {
    const baseCalc = Calc.payroll;
    Calc.payroll = function (x) {
      if (!x || !x.emp || group(x.emp) !== 'bo') return baseCalc(x);
      const id = x.emp.id, y = { ...x };
      y.att = (x.att || []).map(a => a.empId === id ? { ...a, otStatus: '', otOk: '', otMin: 0, holiday: '' } : a);
      y.otreq = (x.otreq || []).filter(r => r.empId !== id);
      y.saved = x.saved ? { ...x.saved, allowance: 0, bonus: 0, otherDed: 0 } : x.saved;
      return baseCalc(y);
    };
  }

  // 3) บันทึก: ค่า XXXX ไม่ถูกส่งไปทับของจริง · Back Office ไม่มีเงินได้อื่น
  if (typeof DB !== 'undefined' && DB.upsertMany) {
    const base = DB.upsertMany.bind(DB);
    DB.upsertMany = function (table, rows, ...rest) {   // ส่งตัวเลือกอื่นต่อ (fast.js ใช้ opt.wait)
      if (table === 'employees' || table === 'payroll') {
        rows = (rows || []).map(r => {
          const o = { ...r };
          if (table === 'employees') {
            const cur = o.id && rawEmps.find(e => e.id === o.id);
            if (!full() && (String(o.rate) === MASK || (cur && cur.rateMasked))) delete o.rate;   // พนักงานเดิม: ปรับเงินเดือนผ่าน Owner / คำขอ
            delete o.rateMasked;
          } else {
            MONEY.forEach(k => { if (String(o[k]) === MASK) delete o[k]; }); delete o.salaryMasked;
            if (group(empOf(o.empId)) === 'bo') BO_EXTRA.forEach(k => { o[k] = 0; });
          }
          return o;
        });
      }
      return base(table, rows, ...rest);
    };
  }

  // 4) ฟอร์มพนักงานเดิม: ช่องเงินเดือนแก้ไม่ได้ถ้าไม่ใช่ Owner (มองไม่เห็น = XXXX · เห็น = ตัวเลขแต่ล็อก) → ยื่นคำขอ · พนักงานใหม่ใส่ได้
  if (typeof openForm === 'function') {
    const baseForm = openForm;
    openForm = function (o) {
      const isEmp = o && o.data && Array.isArray(o.fields) && o.fields.some(f => f.k === 'rate') && o.data.id && rawEmps.some(e => e.id === o.data.id);
      const lock = isEmp && !full();
      if (lock) o = { ...o, fields: o.fields.map(f => f.k === 'rate' ? { ...f, type: 'text', req: 0, help: 'ปรับเงินเดือน: Staff Request › Salary (HR) → HR Manager → Owner อนุมัติ' } : f) };
      const sh = baseForm.apply(this, [o].concat([].slice.call(arguments, 1)));
      if (lock) {
        const el = document.querySelector('.sheet [data-k="rate"]');
        if (el) { if (o.data.rateMasked) el.value = MASK; el.readOnly = true; el.setAttribute('aria-readonly', 'true'); el.classList.add('sal-lock'); }
      }
      return sh;
    };
  }

  // 5) Payroll: แถวที่มองไม่เห็น = XXXX · แผ่นรายละเอียด: มองไม่เห็น → ข้อมูลเวลา/การลาแทนตัวเงิน + ไม่มีสลิป · Back Office → ไม่มีช่องเงินได้อื่น
  if (typeof calcPayroll === 'function') {
    const baseCalcP = calcPayroll;
    calcPayroll = function () {
      const rows = baseCalcP.apply(this, arguments);
      if (full() || !Array.isArray(rows)) return rows;
      return rows.map(r => {
        const e = r.emp || empOf(r.empId);
        if (canSee(e) && !r.salaryMasked) return r;
        const o = { ...r }; MONEY.forEach(k => { if (k in o) o[k] = MASK; }); o.salaryMasked = true; return o;
      });
    };
  }
  if (typeof openPay === 'function') {
    const basePay = openPay;
    openPay = function (empId) {
      const res = basePay.apply(this, arguments);
      const sh = document.querySelector('.sheet'); if (!sh) return res;
      const e = empOf(empId), r = (typeof calcPayroll === 'function' ? calcPayroll(S.month) : []).find(x => x.empId === empId) || {};
      if (!canSee(e) || r.salaryMasked) {
        const g = sh.querySelector('.stmt'), box = g && g.closest('.group');
        const lv = [num(r.paidLeave) ? `ลาได้ค่าจ้าง ${r.paidLeave} วัน` : '', num(r.unpaid) ? `ลาไม่รับค่าจ้าง ${r.unpaid} วัน` : '', num(r.absent) ? `ขาดงาน ${r.absent} วัน` : ''].filter(Boolean).join(' · ') || 'ไม่มีลา/ขาดงาน';
        if (box) box.outerHTML = `<div class="group pad sal-info"><b>ข้อมูลที่ใช้คิดเงินเดือน</b><p>ลงเวลา ${r.workDays || 0} วัน · สาย ${r.lateMin || 0} นาที${group(e) === 'branch' ? ` · OT ${Math.round(num(r.otMin) / 6) / 10} ชม.` : ''}</p><p>${esc(lv)}</p><p class="muted">ยอดเงินคำนวณโดยระบบ · เห็นเฉพาะเจ้าตัว · ${group(e) === 'bo' ? 'HR Manager' : 'HR'} · Owner</p></div>`;
        const slip = sh.querySelector('[data-act="slip"]'); if (slip) slip.remove();
      }
      if (group(e) === 'bo') {
        BO_EXTRA.forEach(k => { const el = sh.querySelector(`[data-k="${k}"]`); if (el) el.closest('.field').hidden = true; });
        const form = sh.querySelector('.form'); if (form) form.insertAdjacentHTML('beforebegin', '<p class="note">Back Office: เงินเดือนตายตัว ไม่คิด OT / เบี้ยขยัน / เงินได้อื่น (ยังหักขาดงาน ลาไม่รับค่าจ้าง สาย)</p>');
      }
      return res;
    };
  }

  const st = document.createElement('style');
  st.textContent = '.sal-lock{background:color-mix(in srgb,var(--muted) 10%,transparent);letter-spacing:.15em;cursor:not-allowed}.sal-info p{margin:.35em 0 0}';
  document.head.appendChild(st);
})();
