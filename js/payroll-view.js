/* Payroll ดูอย่างเดียว — สิทธิ์ที่ได้จาก Access Request ซึ่ง Owner อนุมัติ (เจ้าของร้านกำหนด 11 ธ.ค. 2569)
 * - ไม่แก้กติกาเงินเดือนเดิม / เซิร์ฟเวอร์หลัก / ค่าเริ่มต้นสิทธิ์ตาม Role · สิทธิ์ `payroll_view` แยกจาก `payroll`
 * - อัตราค่าจ้างมาจาก staff-request-api?action=payroll-view (อ่านข้อมูลพนักงานเดิมแบบอ่านอย่างเดียว · ตรวจสิทธิ์ทุกครั้ง · บันทึกทุกครั้ง)
 *   เฉพาะพนักงานสาขาที่ดูแล ไม่รวม Back Office / ผู้บริหาร · ไม่มีเลขบัญชี/บัตร · เก็บในหน่วยความจำเท่านั้น ไม่ลงเครื่อง
 * - ดูอย่างเดียว: ไม่มีปิดงวด / เปิดงวด / ไฟล์โอนเงิน / สลิป / แก้เบี้ยเลี้ยง-โบนัส (เซิร์ฟเวอร์ก็ไม่ให้เขียน เพราะไม่มีสิทธิ์ payroll)
 * - หมดอายุ (ไม่เกิน 7 วัน) หรือ Owner ยกเลิกสิทธิ์ → เรียกครั้งถัดไปไม่ได้ทันที → ล้างตัวเลขออกจากหน้า
 * ต่อยอด calcPayroll / openPay / view ของ Payroll (wrap) */
(function () {
  if (typeof calcPayroll !== 'function' || typeof modBy !== 'function') return;
  const PV = 'payroll_view', URL_ = String(window.AMZ_API || '').replace(/\/backoffice[^/]*$/, '') + '/staff-request-api';
  const ST = { emps: null, until: '', no: '', at: 0, err: '', busy: false };
  window.PAYROLL_VIEW = ST;
  (window.LOCAL_PERMS || (window.LOCAL_PERMS = new Set(['reqadmin']))).add(PV);   // เซิร์ฟเวอร์หลักไม่รู้จักสิทธิ์นี้ (เหมือน reqadmin)

  const granted = () => !!(S.me && ((S.me.perms || []).includes(PV) || ((window.SPECIAL_ACCESS && window.SPECIAL_ACCESS.list) || []).some(g => g.perm === PV)));
  /** ใช้โหมดดูอย่างเดียว: มีสิทธิ์ดู แต่ไม่มีสิทธิ์ Payroll เต็ม (HR / Owner ใช้หน้าเดิม) */
  const active = () => !!(S.me && S.me.role !== 'owner' && granted() && !(S.me.perms || []).includes('payroll'));
  window.payrollViewOnly = active;

  // เปิดเมนู Payroll ให้คนที่มีสิทธิ์ดู (ไม่แตะสิทธิ์อื่น)
  const mod = modBy('pay');
  if (mod && !mod.perm.includes(PV)) mod.perm = [...mod.perm, PV];
  function ensurePerm() { if (S.me && granted() && !(S.me.perms || []).includes(PV)) S.me.perms = [...(S.me.perms || []), PV]; }

  // ตัวเลขที่ได้รับอนุญาต → แสดงจริง (salary-privacy.js ถามผ่าน hook นี้)
  window.SALARY_GRANT = e => !!(active() && ST.emps && e && ST.emps[e.id]);

  async function load(force) {
    if (!active() || ST.busy || (!force && ST.emps && Date.now() - ST.at < 300000)) return;
    ST.busy = true;
    try {
      const r = await fetch(URL_ + '?action=payroll-view', { method: 'POST', cache: 'no-store', headers: { 'content-type': 'application/json', 'x-cms-session': S.token, 'x-cms-kind': 'user' }, body: JSON.stringify({ month: S.month || '' }) });
      const j = await r.json().catch(() => ({ ok: false, error: 'เชื่อมต่อไม่ได้' }));
      if (!j.ok) { ST.emps = null; ST.err = j.error || 'ดูเงินเดือนไม่ได้'; }
      else { ST.emps = Object.fromEntries((j.emps || []).map(e => [e.id, e])); ST.until = j.until || ''; ST.no = j.no || ''; ST.err = ''; }
      ST.at = Date.now();
    } catch (_) { ST.err = 'เชื่อมต่อไม่ได้'; }
    finally { ST.busy = false; }
    S.rev++;
    if (S.route && S.route.mod === 'pay' && typeof App === 'object') App.render();
  }

  // คิดเงินเดือนด้วยอัตราที่ได้รับอนุญาต: ใส่ชั่วคราวระหว่างคำนวณ (สำเนา) แล้วคืนของเดิม — ไม่แตะข้อมูลที่จำไว้ในเครื่อง
  const calc0 = calcPayroll;
  window.calcPayroll = calcPayroll = function (month, f, all) {
    if (!active() || all) return calc0.apply(this, arguments);   // all = งบกำไรขาดทุน/แดชบอร์ด: ไม่ใช้ตัวเลขจากสิทธิ์นี้ (เหมือนเดิม)
    if (!ST.emps) return [];
    const raw = S.t.employees;
    try {
      S.t.employees = raw.map(e => ST.emps[e.id] ? { ...e, payType: ST.emps[e.id].payType || 'monthly', rate: ST.emps[e.id].rate, ssoEnrolled: ST.emps[e.id].ssoEnrolled } : e);
      return calc0.call(this, month, f, true).filter(r => ST.emps[r.empId]);   // ขอบเขตตัดสินที่เซิร์ฟเวอร์แล้ว (ST.emps = เฉพาะคนที่อนุญาต)
    } finally { S.t.employees = raw; }
  };

  // หน้า Payroll: แถบบอกสถานะ + ซ่อนปุ่มที่ไม่ใช่การดู
  const vw = mod.view;
  const banner = () => {
    const d = ST.until ? new Date(ST.until + 'T00:00:00').toLocaleDateString('th-TH', { day: 'numeric', month: 'short' }) : '';
    if (ST.err) return `<div class="group pad"><p class="note bad" style="margin:0">${esc(ST.err)}</p></div>`;
    return `<div class="group pad pv-banner"><p class="note" style="margin:0"><b>ดูอย่างเดียว</b> · สิทธิ์จากคำขอ ${esc(ST.no)}${d ? ' · ใช้ได้ถึง ' + esc(d) : ''} · เฉพาะพนักงานสาขาที่ดูแล · ตัวเลขคิดจากเวลาทำงานล่าสุด (ร่าง) · ปิดงวด / ไฟล์โอนเงิน / สลิป เป็นของ HR และ Owner · ทุกครั้งที่เปิดดูถูกบันทึก</p></div>`;
  };
  mod.view = function () {
    if (!active()) return vw.apply(this, arguments);
    ensurePerm(); load();
    if (!ST.emps && !ST.err) return '<p class="loading">กำลังโหลดข้อมูลเงินเดือน…</p>';
    const h = vw.apply(this, arguments);
    return banner() + h.replace(/<div class="actions">(?:(?!<\/div>)[\s\S])*data-a="(?:closePay|reopenPay|payCsv)"[\s\S]*?<\/div>/, '');
  };
  (mod.subs || []).forEach(s => { if (s.key === 'run' && s.view === vw) s.view = mod.view; });
  // กันการกดผ่านทางอื่น (เซิร์ฟเวอร์ก็ไม่ให้เขียนอยู่แล้ว)
  ['closePay', 'reopenPay', 'payCsv'].forEach(k => {
    const f0 = (mod.acts || {})[k] || ACT[k]; if (!f0) return;
    const f = function () { if (active()) return toast('สิทธิ์นี้ดูได้อย่างเดียว — ปิดงวด / ไฟล์โอนเงิน เป็นของ HR และ Owner'); return f0.apply(this, arguments); };
    if (mod.acts) mod.acts[k] = f; ACT[k] = f;
  });
  // แผ่นรายละเอียด: ตัดช่องแก้ไข ปุ่มบันทึก และสลิป
  const pay0 = (mod.acts || {}).pay || ACT.pay;
  if (pay0) {
    const f = function () {
      const r = pay0.apply(this, arguments);
      if (active()) {
        const sh = [...document.querySelectorAll('.sheet')].pop();
        if (sh) { sh.querySelectorAll('.form, [data-act="save"], [data-act="slip"]').forEach(x => x.remove()); sh.insertAdjacentHTML('beforeend', '<p class="note">ดูอย่างเดียว</p>'); }
      }
      return r;
    };
    if (mod.acts) mod.acts.pay = f; ACT.pay = f;
  }
  if (!document.getElementById('pv-css')) {
    const st = document.createElement('style'); st.id = 'pv-css';
    st.textContent = 'body.pv-ro #ps-bar{display:none!important}';
    document.head.appendChild(st);
  }
  // สถานะต่อการวาดหน้า: class บน body · สิทธิ์หาย → ล้างตัวเลข
  if (typeof App === 'object' && App.render && !App.render.__pv) {
    const r0 = App.render;
    App.render = function () {
      ensurePerm();
      const on = active();
      document.body.classList.toggle('pv-ro', on);
      if (!on && ST.emps) { ST.emps = null; ST.until = ''; }
      return r0.apply(this, arguments);
    };
    App.render.__pv = 1;
  }
  // แถบเมนู (Special Access วาดตอนได้รายการสิทธิ์) — ใส่สิทธิ์ดูก่อนวาด เมนู Payroll จะได้ขึ้น
  if (typeof renderNav === 'function') { const rn = renderNav; window.renderNav = renderNav = function () { ensurePerm(); return rn.apply(this, arguments); }; }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && active() && S.route && S.route.mod === 'pay') load(true); });
})();
