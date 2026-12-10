/* เงินเดือนเป็นข้อมูลส่วนตัว (10 ธ.ค. 2569 · กติกาเจ้าของ)
 * · เห็นได้เฉพาะ "ของตัวเอง" · Owner เห็นทุกคน (ผู้อนุมัติสุดท้าย) · คนอื่นเห็น XXXX ทุกหน้า ทุกอุปกรณ์
 * · ใส่เงินเดือนได้ตอนเพิ่มพนักงานใหม่ · บันทึกแล้วเป็น XXXX · ปรับทีหลังต้องยื่นคำขอ (หัวหน้าแผนก → HR Manager → Owner)
 * · Payroll: HR ยังรันได้ ใส่เงินได้อื่น (เบี้ยเลี้ยง / โบนัส / หักอื่น) — ยอดจริงคิดที่เซิร์ฟเวอร์ตอนปิดงวด
 * ตัวจริงอยู่ที่เซิร์ฟเวอร์ (cms-server-src 73_SalaryPrivacy.gs ส่ง XXXX มาเลย) · ไฟล์นี้: แสดงผล + กันค่า XXXX ไม่ให้ถูกบันทึกทับ
 * + ซ่อนให้ทันทีระหว่างรอเซิร์ฟเวอร์อัปเดต · ไม่แก้ไฟล์เดิม (wrap DB.upsertMany / openForm / calcPayroll) · fmt('XXXX') = 'XXXX' (core.js) */
(function () {
  const MASK = 'XXXX';
  const MONEY = ['rate', 'base', 'absentDed', 'lateDed', 'otPay', 'holPay', 'gross', 'sso', 'employerSso', 'tax', 'net', 'branchSplit'];
  const full = () => !!(S.me && S.me.role === 'owner');
  const self = () => String((S.me && S.me.empId) || '');
  const REAL = Symbol('salary');   // ซ่อนแบบคืนได้: ถ้าแถวนั้นเป็นของตัวเอง (รู้ empId ทีหลัง) แสดงตัวเลขจริงกลับมา
  const maskEmp = e => {
    if (!e) return;
    if (String(e.id) === self()) { if (e.rateMasked && e[REAL] !== undefined) { e.rate = e[REAL]; delete e.rateMasked; } return; }
    if (!e.rateMasked && e.rate !== '' && e.rate != null) { e[REAL] = e.rate; e.rate = MASK; e.rateMasked = true; }
  };
  const maskPay = r => {
    if (!r) return;
    if (String(r.empId) === self()) { if (r.salaryMasked && r[REAL]) { Object.assign(r, r[REAL]); delete r.salaryMasked; } return; }
    if (!r.salaryMasked) { const keep = {}; MONEY.forEach(k => { if (k in r) { keep[k] = r[k]; r[k] = MASK; } }); r[REAL] = keep; r.salaryMasked = true; }
  };
  const SAL = window.SALARY_PRIVACY = { MASK, full, masked: e => !!(e && e.rateMasked) };

  // 1) ข้อมูลในเครื่อง: ใครไม่ใช่ Owner เห็นเงินเดือนคนอื่นเป็น XXXX (ซ่อนตอนอ่าน ครอบคลุมทุกทางที่ข้อมูลเข้ามา: เข้าระบบ / โหลดใหม่ / LiveSync / บันทึก)
  function guard(table, mask) {
    let rows = S.t[table] || [], key = '';
    Object.defineProperty(S.t, table, {
      configurable: true, enumerable: true,
      get() {   // ตรวจซ้ำเมื่อข้อมูล/ผู้ใช้เปลี่ยนเท่านั้น (empById ถูกเรียกถี่)
        if (S.me && !full() && Array.isArray(rows)) { const k = rows.length + '|' + S.rev + '|' + self(); if (k !== key || rows !== guard.last[table]) { rows.forEach(mask); key = k; guard.last[table] = rows; } }
        return rows;
      },
      set(v) { rows = v; key = ''; }
    });
  }
  guard.last = {};
  if (typeof S !== 'undefined' && S.t) { guard('employees', maskEmp); guard('payroll', maskPay); }

  // 2) บันทึก: ค่า XXXX ไม่ถูกส่งไปทับของจริง (เงินเดือน / ยอดสลิป)
  if (typeof DB !== 'undefined' && DB.upsertMany) {
    const base = DB.upsertMany.bind(DB);
    DB.upsertMany = function (table, rows) {
      if (!full() && (table === 'employees' || table === 'payroll')) {
        rows = (rows || []).map(r => {
          const o = { ...r };
          if (table === 'employees') {
            const cur = o.id && (S.t.employees || []).find(e => e.id === o.id);
            if (String(o.rate) === MASK || (cur && cur.rateMasked)) delete o.rate;   // พนักงานเดิม: ปรับเงินเดือนผ่านคำขอเท่านั้น
            delete o.rateMasked;
          } else { MONEY.forEach(k => { if (String(o[k]) === MASK) delete o[k]; }); delete o.salaryMasked; }
          return o;
        });
      }
      return base(table, rows);
    };
  }

  // 3) ฟอร์มพนักงาน: ช่องอัตราค่าจ้างของพนักงานเดิม = XXXX แก้ไม่ได้ + บอกทางยื่นคำขอ · พนักงานใหม่ใส่ได้ตามเดิม
  if (typeof openForm === 'function') {
    const baseForm = openForm;
    openForm = function (o) {
      const lock = o && o.data && o.data.rateMasked && Array.isArray(o.fields) && o.fields.some(f => f.k === 'rate');
      if (lock) o = { ...o, fields: o.fields.map(f => f.k === 'rate' ? { ...f, type: 'text', req: 0, help: 'ปรับเงินเดือน: ยื่นคำขอ → หัวหน้าแผนก → HR Manager → Owner อนุมัติ' } : f) };
      const sh = baseForm.apply(this, [o].concat([].slice.call(arguments, 1)));
      if (lock) {
        const el = document.querySelector('.sheet [data-k="rate"]') || (sh && sh.querySelector && sh.querySelector('[data-k="rate"]'));
        if (el) { el.value = MASK; el.readOnly = true; el.setAttribute('aria-readonly', 'true'); el.classList.add('sal-lock'); }
      }
      return sh;
    };
  }

  // 4) Payroll: แถวของคนอื่นแสดง XXXX (เงินได้อื่นที่ HR ใส่ยังเห็น/แก้ได้) — ยอดจริงคิดที่เซิร์ฟเวอร์ตอนปิดงวด
  if (typeof calcPayroll === 'function') {
    const baseCalc = calcPayroll;
    calcPayroll = function () {
      const rows = baseCalc.apply(this, arguments);
      if (full() || !Array.isArray(rows)) return rows;
      return rows.map(r => {
        const e = r.emp || empById(r.empId);
        if (String(r.empId) === self() || !(r.salaryMasked || (e && e.rateMasked))) return r;
        const o = { ...r }; MONEY.forEach(k => { if (k in o) o[k] = MASK; }); o.salaryMasked = true; return o;
      });
    };
  }

  const st = document.createElement('style');
  st.textContent = '.sal-lock{background:color-mix(in srgb,var(--muted) 10%,transparent);letter-spacing:.15em;cursor:not-allowed}';
  document.head.appendChild(st);
})();
