/* กำไรขาดทุนรายเดือน (Accounting › Monthly P&L · Owner เท่านั้น) — เจ้าของร้านกำหนด 12 ธ.ค. 2569
 * รายรับ  ← ปิดยอดรายวัน (สะสมทั้งเดือน โอนเข้างบตอนปิดเดือน) + รายได้อื่นที่ลงบัญชีใน Finance
 * รายจ่าย ← Finance ทั้งหมด หลัง Owner อนุมัติ (จัดหมวดด้วยรหัสรายจ่ายกลาง · chart_of_accounts.pnl_group)
 *   เงินเดือน   = HR ปิดงวด → กด "ส่งเงินเดือนให้ Finance" (js/payroll-finance.js) → Owner อนุมัติ
 *   วัตถุดิบ / ตัดจำหน่าย = ปุ่ม "สร้างรายการสิ้นเดือน" (finance-api month-end.create) → Owner อนุมัติ
 *   ค่าเช่า / ค่าคงที่ = บิลประจำเดือน (Finance สร้างบิลรออนุมัติให้ทุกต้นเดือน) · อื่น ๆ = ใบเบิก / บิล
 * หักเฉพาะปิดงาน ลงบัญชีแล้ว ทุกเดือน (เจ้าของร้าน 17 ธ.ค. 2569) · อนุมัติแล้วแต่ยังไม่ปิดงาน = รอปิดงาน ไม่หัก · รออนุมัติแสดงอย่างเดียว
 * ยังไม่เข้า Finance (เงินเดือน / วัตถุดิบ / ตัดจำหน่าย) = แสดงเป็น "ประมาณการ" สีเทา ไม่หัก
 * Back Office (ไม่สังกัดสาขา) = ต้นทุนบริษัท แยกการ์ดของตัวเอง แยกตามแผนก (เจ้าของร้าน 14 ธ.ค. 2569 · ไม่ปันเข้าสาขาแล้ว)
 *   กำไรบริษัท = กำไรสาขารวม − ค่าใช้จ่าย Back Office · ปิดเดือน = เซิร์ฟเวอร์ตรวจยอดซ้ำแล้วล็อก snapshot (Back Office ปิดด้วย)
 * ไฟล์ใหม่ ไม่แก้ mod-acct.js — เมนูย่อยของ Accounting */
(function () {
  'use strict';
  const API = String(window.AMZ_API || '').replace(/\/backoffice[^/]*$/, '') + '/finance-api';   // ที่อยู่จาก js/config.js
  const SYS = [];   // ทุกหมวดมาจาก Finance (ตรงกับ SYSTEM_GROUPS ใน finance-api/pnl.ts)
  const SEC = [
    ['rev', 'รายรับ'], ['salary', '1 · พนักงาน (เงินเดือน OT สวัสดิการ)'], ['occupancy', '2 · ค่าเช่า ค่าบริการพื้นที่ น้ำ ไฟ เน็ต'], ['cogs', '3 · วัตถุดิบและบรรจุภัณฑ์'],
    ['franchise', '4 · แฟรนไชส์'], ['selling', '5 · ค่าใช้จ่ายการขาย'], ['operating', '6 · ค่าใช้จ่ายดำเนินงาน'], ['amort', '7 · ค่าเสื่อม / ตัดจำหน่าย'], ['bo', '8 · Back Office · ค่าใช้จ่ายบริษัท (แยกแผนก)'],
  ];
  const GROUP_OF = { salary: 'salary', welfare: 'salary', occupancy: 'occupancy', cogs: 'cogs', cogs_extra: 'cogs', franchise: 'franchise', selling: 'selling', operating: 'operating', amort: 'amort' };
  const NO_DEPT = 'ไม่ระบุแผนก', BO = '';
  const unitName = b => b ? branchName(b) : 'Back Office';
  const SRC = { sales: 'ปิดยอดรายวัน', fin: 'ลงบัญชีแล้ว', adj: 'ปรับปรุง (ลบ/แก้ไข)', finOk: 'อนุมัติแล้ว', est: 'ประมาณการ · ยังไม่เข้า Finance', pend: 'รออนุมัติ', bo: 'Back Office' };
  const P = { data: {}, loading: {}, err: {}, full: false, open: null, unit: '' };
  if (!document.querySelector('link[href*="css/pnl-month.css"]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'css/pnl-month.css?v=1.3.0'; document.head.appendChild(l); }
  const tok = () => String(S.token || '');

  async function call(method, params) {
    const h = { 'x-cms-session': tok() };
    let res;
    if (method === 'GET') res = await fetch(API + '?' + new URLSearchParams(params), { headers: h, cache: 'no-store' });
    else res = await fetch(API, { method: 'POST', headers: { ...h, 'content-type': 'application/json' }, body: JSON.stringify(params), cache: 'no-store' });
    const j = await res.json().catch(() => ({}));
    if (!res.ok || !j.ok) throw new Error(j.error || 'เชื่อมต่อ Finance ไม่สำเร็จ');
    return j.data;
  }
  function load(m, force) {
    // ได้ข้อผิดพลาดแล้ว (เช่น 403 ไม่มีสิทธิ์) = ไม่ยิงซ้ำเองทุกครั้งที่วาดหน้า · กด "ลองใหม่" (force) เท่านั้น (20 ธ.ค. 2569 · เคยยิงวนนาทีละ ~80 ครั้ง)
    if (P.loading[m] || ((P.data[m] || P.err[m]) && !force)) return;
    P.loading[m] = true; P.err[m] = '';
    call('GET', { action: 'pnl-month', month: m }).then(d => { P.data[m] = d; }).catch(e => { P.err[m] = e.message; })
      .finally(() => { P.loading[m] = false; if (S.route && S.route.sub === 'pnlm') App.render(); });
  }

  /* ---------- คำนวณ ---------- */
  const add = (L, group, code, label, amount, source, extra) => { if (Math.abs(amount) >= 0.005) L.push({ group, code, label, amount: r2(amount), source, ...(extra || {}) }); };
  function branchesOf(m, d) {
    const codes = new Set(S.t.branches.filter(b => brOpenBy(b.code, m) && b.status !== 'ปิด').map(b => b.code));
    (d.sales || []).forEach(s => codes.add(s.branch_code));
    (d.saved || []).forEach(s => codes.add(s.branch_code));
    (d.finance || []).forEach(r => { if (r.branch_code) codes.add(r.branch_code); });
    return [...codes].filter(Boolean).sort();
  }
  function payParts(m, d) {
    const dim = daysIn(m), f = d.current ? new Date().getDate() / dim : 1;
    const rows = typeof payAll === 'function' ? payAll(m, f) : [];
    return { rows, f };
  }
  function salaryOf(rows, b) {   // b = '' → Back Office
    let t = 0;
    rows.forEach(r => { const w = num((r.split || {})[b]); if (w) t += (num(r.gross) + num(r.employerSso)) * w; });
    return t;
  }
  // นับเข้า P&L เฉพาะ 'ปิดงาน ลงบัญชีแล้ว' ทุกเดือน (เจ้าของร้าน 17 ธ.ค. 2569) · อนุมัติแล้วแต่ยังไม่ปิดงาน = รอปิดงาน ไม่หัก
  const deducted = (d, r) => r.state === 'posted';
  // รายการปรับปรุง (ลบ/แก้ไขค่าใช้จ่าย · 19 ธ.ค. 2569): แยกแถวของตัวเอง ป้าย "ลบรายการ/แก้ไข เลขที่: เหตุผล" · รายการเดิมยังแสดงตามปกติ
  const adjKey = r => r.adj_id ? '|adj:' + r.adj_id + ':' + (num(r.amount) < 0 ? '-' : '+') : '';
  const adjLabel = r => (r.adj_kind === 'delete' ? 'ลบรายการ ' : num(r.amount) < 0 ? 'แก้ไข (ยอดเดิม) ' : 'แก้ไข (ยอดใหม่) ') + (r.adj_doc || '') + (r.adj_reason ? ': ' + r.adj_reason : '');
  const finFor = (d, b) => (d.finance || []).filter(r => r.branch_code === b && deducted(d, r));
  const signed = r => r.account_type === 'revenue' ? -num(r.amount) : num(r.amount);
  function revenueNet(d, b) {
    const s = (d.sales || []).find(x => x.branch_code === b) || {};
    const k = d.vat_registered ? 1 / 1.07 : 1;
    return { store_gross: num(s.store), delivery_gross: num(s.delivery), store: num(s.store) * k, delivery: num(s.delivery) * k, days: num(s.days), cups: num(s.cups), over_short: num(s.over_short) };
  }
  /** งบของสาขาเดียว (ไม่รวม Back Office) · บรรทัด est = ประมาณการ ไม่รวมในยอด */
  function statement(m, d, b, ctx) {
    const L = [], rv = revenueNet(d, b), me = (d.month_end || {})[b] || {};
    add(L, 'rev', '4010', 'ยอดขายหน้าร้าน' + (d.vat_registered ? ' (หลังหัก VAT)' : ''), rv.store, 'sales');
    add(L, 'rev', '4020', 'ยอดขายเดลิเวอรี่' + (d.vat_registered ? ' (หลังหัก VAT)' : ''), rv.delivery, 'sales');
    const by = {};
    finFor(d, b).forEach(r => {
      const k = r.account_code + '|' + r.account_type + adjKey(r);
      const x = by[k] = by[k] || { code: r.account_code, name: r.account_name + (r.adj_id ? ' · ' + adjLabel(r) : ''), grp: r.pnl_group, rev: r.account_type === 'revenue', amount: 0, ok: false, adj: !!r.adj_id };
      x.amount += num(r.amount); if (r.state === 'approved') x.ok = true;
    });
    Object.values(by).sort((a, c) => a.code.localeCompare(c.code)).forEach(x => {
      if (x.rev) return add(L, 'rev', x.code, x.name, x.amount, x.adj ? 'adj' : x.ok ? 'finOk' : 'fin');
      add(L, GROUP_OF[x.grp] || 'operating', x.code, x.name + (!x.adj && (x.code === '5900' || !x.code) ? ' ⚠ ยังไม่ระบุหมวด' : ''), x.amount, x.adj ? 'adj' : x.ok ? 'finOk' : 'fin');
    });
    // ยังไม่เข้า Finance → ประมาณการ (ไม่หัก)
    if (d.payroll && ['not_sent', 'returned'].includes(d.payroll.sent)) add(L, 'salary', '51xx', 'เงินเดือนประมาณการจาก HR (ยังไม่ส่ง Finance)', salaryOf(ctx.pay.rows, b), 'est', { est: true });
    if (!me.stock && typeof usage === 'function') { const u = usage(m, b); add(L, 'cogs', '50xx', 'วัตถุดิบใช้ไปจากสต็อก (ยังไม่สร้างรายการสิ้นเดือน)', u.issue + u.waste + u.adj, 'est', { est: true }); }
    const fe = typeof brFees === 'function' ? brFees(b) : {};
    if (!me.amort && fe.investment && fe.amortMonths > 0 && brOpenBy(b, m)) add(L, 'amort', '5801', 'ตัดจำหน่ายเงินลงทุน (ยังไม่สร้างรายการสิ้นเดือน)', fe.investment / fe.amortMonths, 'est', { est: true });
    const finDeduct = r2((d.finance || []).filter(r => r.branch_code === b && !SYS.includes(r.pnl_group) && r.state === 'posted').reduce((a, r) => a + signed(r), 0));
    const pending = (d.finance || []).filter(r => r.branch_code === b && !deducted(d, r));
    return { b, lines: L, rv, finDeduct, pending, totals: totals(L) };
  }
  /** Back Office = ต้นทุนบริษัท แยกแผนก (ทุกบรรทัดมี dept) · ค่าใช้จ่ายอยู่หมวด bo (cat = หมวดจริงไว้ใส่สี) */
  function salaryByDept(rows, depts) {
    const o = {}; rows.forEach(r => { const w = num((r.split || {})['']); if (!w) return; const k = depts[r.empId] || NO_DEPT; o[k] = (o[k] || 0) + (num(r.gross) + num(r.employerSso)) * w; }); return o;
  }
  /** ป้ายแผนก = รหัสถาวร + ชื่อปัจจุบัน (เปลี่ยนชื่อแผนกแล้วไม่แตกเป็นสองแผนก · 14 ธ.ค. 2569) */
  const deptLabel = (d, no) => no ? no + ' · ' + ((d.dept_names || {})[no] || no) : NO_DEPT;
  function boStatement(m, d, ctx) {
    const L = [], by = {};
    finFor(d, BO).forEach(r => {
      const dp = deptLabel(d, r.department_no), k = dp + '|' + r.account_code + '|' + r.account_type + adjKey(r);
      const x = by[k] = by[k] || { dept: dp, code: r.account_code, name: r.account_name + (r.adj_id ? ' · ' + adjLabel(r) : ''), grp: r.pnl_group, rev: r.account_type === 'revenue', amount: 0, ok: false, adj: !!r.adj_id };
      x.amount += num(r.amount); if (r.state === 'approved') x.ok = true;
    });
    Object.values(by).sort((a, c) => (a.dept + a.code).localeCompare(c.dept + c.code)).forEach(x => {
      if (x.rev) return add(L, 'rev', x.code, x.name, x.amount, x.adj ? 'adj' : x.ok ? 'finOk' : 'fin', { dept: x.dept });
      add(L, 'bo', x.code, x.name + (!x.adj && (x.code === '5900' || !x.code) ? ' ⚠ ยังไม่ระบุหมวด' : ''), x.amount, x.adj ? 'adj' : x.ok ? 'finOk' : 'fin', { dept: x.dept, cat: GROUP_OF[x.grp] || 'operating' });
    });
    if (d.payroll && ['not_sent', 'returned'].includes(d.payroll.sent))
      Object.entries(salaryByDept(ctx.pay.rows, d.depts || {})).forEach(([no, v]) => { const dp = deptLabel(d, no === NO_DEPT ? '' : no); add(L, 'bo', '51xx', 'เงินเดือนประมาณการจาก HR (ยังไม่ส่ง Finance)', v, 'est', { est: true, dept: dp, cat: 'salary' }); });
    const finDeduct = r2((d.finance || []).filter(r => r.branch_code === BO && r.state === 'posted').reduce((a, r) => a + signed(r), 0));
    const pending = (d.finance || []).filter(r => r.branch_code === BO && !deducted(d, r));
    return { b: BO, bo: true, lines: L, rv: revenueNet(d, BO), finDeduct, pending, totals: totals(L) };
  }
  /** แผนกใน Back Office: ยอดจ่ายจริง + ประมาณการ เรียงจากมากไปน้อย */
  function deptsOf(lines) {
    const o = {}; lines.filter(l => l.dept && l.group !== 'rev').forEach(l => { const x = o[l.dept] = o[l.dept] || { dept: l.dept, cost: 0, est: 0 }; if (l.est) x.est += l.amount; else x.cost += l.amount; });
    return Object.values(o).sort((a, c) => (c.cost - a.cost) || (c.est - a.est));
  }
  function totals(L) {
    const real = L.filter(l => !l.est);
    const rev = real.filter(l => l.group === 'rev').reduce((a, l) => a + l.amount, 0), cost = real.filter(l => l.group !== 'rev').reduce((a, l) => a + l.amount, 0);
    const est = L.filter(l => l.est).reduce((a, l) => a + l.amount, 0);
    return { revenue: r2(rev), cost: r2(cost), profit: r2(rev - cost), est: r2(est) };
  }
  function build(m, d) {
    const bs = branchesOf(m, d), pay = payParts(m, d);
    const ctx = { pay };
    const st = {}; bs.forEach(b => { st[b] = statement(m, d, b, ctx); });
    st[BO] = boStatement(m, d, ctx);
    const hasBO = st[BO].lines.length > 0 || (d.saved || []).some(x => x.branch_code === BO) || (d.finance || []).some(r => r.branch_code === BO);
    return { bs, st, ctx, hasBO };
  }
  /** งบที่ใช้แสดง: ปิดแล้ว = snapshot · ยังไม่ปิด = คิดสด */
  function shown(d, B, b) {
    const sv = (d.saved || []).find(x => x.branch_code === b);
    if (sv && sv.status === 'closed' && sv.snapshot) return { b, lines: sv.snapshot.lines, totals: { est: 0, ...sv.snapshot.totals }, closed: true, snap: sv.snapshot, saved: sv, pending: [] };
    return B.st[b];
  }
  function merge(list) {
    const L = [];
    list.forEach(s => s.lines.forEach(l => {
      const lab = l.source === 'bo' || l.est ? l.label.split(' × ')[0] : l.label;
      const x = L.find(y => y.group === l.group && y.code === l.code && y.label === lab && !!y.est === !!l.est && (y.dept || '') === (l.dept || ''));
      if (x) x.amount = r2(x.amount + l.amount); else L.push({ ...l, label: lab });
    }));
    return { lines: L, totals: totals(L), pending: list.flatMap(s => s.pending || []) };
  }
  // เงินเดือน: HR ส่ง → Finance ตรวจ → Owner อนุมัติ → เข้างบ (14 ธ.ค. 2569)
  const PAY_TODO = { returned: 'Finance ตีกลับเงินเดือนให้ HR', pending: 'เงินเดือนรอ Finance ตรวจ', checked: 'เงินเดือนรอ Owner อนุมัติ' };
  const PAY_TXT = { not_sent: 'HR ปิดงวดแล้ว · รอ HR กดส่งให้ Finance', returned: 'Finance ตีกลับให้ HR แก้ · รอ HR ส่งใหม่', pending: 'HR ส่งแล้ว · รอ Finance ตรวจ', checked: 'Finance ตรวจแล้ว · รอ Owner อนุมัติ', posted: 'Owner อนุมัติแล้ว · เข้างบแล้ว' };
  /** สถานะ 5 ขั้นของสาขา + สิ่งที่ค้าง */
  function stepsOf(d, B, b) {
    const sv = (d.saved || []).find(x => x.branch_code === b) || {};
    if (sv.status === 'closed') return { done: 5, todo: [], closed: true, needME: false };
    const todo = [], st = B.st[b] || { lines: [] }, isBO = b === BO;
    const s = (d.sales || []).find(x => x.branch_code === b), days = s ? num(s.days) : 0;
    const open = (((typeof branchBy === 'function' && branchBy(b)) || {}).openDate || '').slice(0, 10);
    const first = open > d.month + '-01' && open.startsWith(d.month) ? Number(open.slice(8)) : 1;
    const last = d.current ? new Date().getDate() - 1 : daysIn(d.month), need = Math.max(0, last - first + 1);
    const salesOk = isBO || days >= need; if (!salesOk) todo.push(`ขาดปิดยอด ${need - days} วัน`);
    const pay = d.payroll || {}, payOk = !pay.total || pay.sent === 'posted';
    if (!payOk && !d.current) todo.push(pay.closed < pay.total ? 'HR ยังไม่ปิดงวดเงินเดือน' : PAY_TODO[pay.sent] || 'HR ยังไม่ส่งเงินเดือน');
    const me = (d.month_end || {})[b] || {}, kinds = Object.keys(me);
    const wantME = !isBO && (st.lines.some(l => l.est && l.group !== 'salary' && l.group !== 'bo') || (days > 0 && !me.sales));
    const meOk = !wantME && kinds.every(k => me[k] === 'posted');
    if (!d.current) { if (wantME) todo.push('ยังไม่สร้างรายการสิ้นเดือน'); else if (!meOk) todo.push('รายการสิ้นเดือนรออนุมัติ'); }
    const waiting = (d.finance || []).filter(r => r.branch_code === b && r.state === 'approved').length, unc = (d.unclassified || []).filter(r => r.branch_code === b).length;
    const finOk = !(d.past && waiting) && !unc;
    if (d.past && waiting) todo.push(`ใบเบิกค้างลงบัญชี ${waiting} ใบ`);
    if (unc) todo.push(`ใบเบิกไม่ระบุหมวด ${unc} ใบ`);
    const pend = (d.finance || []).filter(r => r.branch_code === b && r.state === 'pending').length;
    if (pend) todo.push(`รออนุมัติ ${pend} รายการ`);
    return { done: [salesOk, payOk, meOk, finOk].filter(Boolean).length, todo, closed: false, needME: wantME };
  }

  /* ---------- หน้าการ์ด (แบบที่เจ้าของร้านเลือก) ---------- */
  const SVG = p => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const ICO = {
    salary: SVG('<circle cx="9" cy="8" r="3.2"/><path d="M3 20c.6-3.4 3-5.5 6-5.5s5.4 2.1 6 5.5"/><path d="M16 4.6a3 3 0 0 1 0 6M18 14.8c1.7.8 2.8 2.6 3 5.2"/>'),
    cogs: SVG('<path d="M5 9h12v5a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5z"/><path d="M17 10h1.5a2.5 2.5 0 0 1 0 5H17M9 3c-.8 1 .8 2 0 3M13 3c-.8 1 .8 2 0 3"/>'),
    occupancy: SVG('<path d="M4 10.5 12 4l8 6.5V20H4z"/><path d="M9.5 20v-5h5v5"/>'),
    franchise: SVG('<circle cx="12" cy="9" r="5"/><path d="m9 13.4-1.5 7 4.5-2.4 4.5 2.4-1.5-7"/>'),
    selling: SVG('<path d="M4 7h16l-1.5 9.5a2 2 0 0 1-2 1.5h-9a2 2 0 0 1-2-1.5z"/><path d="M9 7a3 3 0 0 1 6 0"/>'),
    operating: SVG('<path d="M14.7 6.3a4 4 0 0 0-5.4 5.2L4 16.8 7.2 20l5.3-5.3a4 4 0 0 0 5.2-5.4l-2.4 2.4-2.6-.6-.6-2.6z"/>'),
    amort: SVG('<path d="M4 19h16M7 16V9M12 16V5M17 16v-4"/>'),
    bo: SVG('<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 9h8M8 13h8M8 17h5"/>'),
    rev: SVG('<circle cx="12" cy="12" r="8.5"/><path d="M12 8v8M8 12h8"/>'),
    check: SVG('<path d="m5 12.5 4.2 4.2L19 7"/>'),
    plus: SVG('<circle cx="12" cy="12" r="8.5"/><path d="M12 8v8M8 12h8"/>'),
    repeat: SVG('<path d="M17 2.5 20 5.5l-3 3"/><path d="M4 11V9.5a4 4 0 0 1 4-4h12M7 21.5 4 18.5l3-3"/><path d="M20 13v1.5a4 4 0 0 1-4 4H4"/>'),
  };
  const CAT = [['salary', 'พนักงาน', 's-labor', g => g === 'salary'], ['cogs', 'วัตถุดิบ', 's-cogs', g => g === 'cogs'], ['occupancy', 'ค่าเช่า น้ำ ไฟ', 's-rent', g => g === 'occupancy'],
    ['franchise', 'แฟรนไชส์', 's-fr', g => g === 'franchise'], ['other', 'อื่น ๆ', 's-other', g => !['salary', 'cogs', 'occupancy', 'franchise', 'rev'].includes(g)]];
  const colorOf = g => ({ salary: 's-labor', cogs: 's-cogs', occupancy: 's-rent', franchise: 's-fr', rev: 's-profit' }[g] || 's-other');
  const curM = () => today().slice(0, 7);
  const shortM = m => new Date(m + '-01T00:00:00').toLocaleDateString('th-TH', { month: 'short' });
  const pct = (a, b) => b ? (a / b * 100).toFixed(1) + '%' : '–';

  function ring(n) {
    const r = 19, c = 2 * Math.PI * r, full = n >= 5;
    return `<svg class="pnlc-ring" viewBox="0 0 46 46" role="img" aria-label="ทำแล้ว ${n} จาก 5 ขั้น"><circle cx="23" cy="23" r="${r}" fill="none" stroke="var(--sunk)" stroke-width="5"/>` +
      `<circle cx="23" cy="23" r="${r}" fill="none" stroke="var(${full ? '--ok' : '--warn'})" stroke-width="5" stroke-linecap="round" stroke-dasharray="${(c * n / 5).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 23 23)"/>` +
      (full ? `<g transform="translate(14 14)" style="color:var(--ok)">${ICO.check}</g>` : `<text x="23" y="27" text-anchor="middle" font-size="12" fill="currentColor">${n}/5</text>`) + '</svg>';
  }
  function catsOf(lines) { return CAT.map(c => ({ key: c[0], label: c[1], color: c[2], v: lines.filter(l => !l.est && c[3](l.group)).reduce((a, l) => a + l.amount, 0) })); }
  function monthStrip(d) {
    const cm = curM(), ms = [], addM = (x, n) => { const [y, k] = x.split('-').map(Number); return new Date(Date.UTC(y, k - 1 + n, 1)).toISOString().slice(0, 7); };
    for (let i = 5; i >= 0; i--) ms.push(addM(cm, -i));
    const by = {}; (d.history || []).filter(x => x.status === 'closed' && x.totals).forEach(x => { by[x.month] = (by[x.month] || 0) + num(x.totals.profit); });
    return { ms, by, html: `<div class="pnlc-months" role="tablist" aria-label="เลือกเดือน">${ms.map(m => `<button role="tab" aria-selected="${m === d.month}" class="${m === d.month ? 'on' : ''}" data-a="pnlmGo:${m}">${esc(shortM(m))}<small>${m === cm ? 'สะสม' : by[m] !== undefined ? fmt(by[m] / 1000) + 'k' : 'รอปิด'}</small></button>`).join('')}</div>` };
  }
  function cardsView() {
    const m = S.month, d = P.data[m];
    const B = build(m, d), list = B.bs.map(b => ({ b, st: shown(d, B, b), step: stepsOf(d, B, b) }));
    const boX = B.hasBO ? { b: BO, st: shown(d, B, BO), step: stepsOf(d, B, BO) } : null, units = boX ? [...list, boX] : list;
    const all = merge(units.map(x => x.st)), t = all.totals, cm = curM();
    const brProfit = list.reduce((a, x) => a + x.st.totals.profit, 0), boCost = boX ? -boX.st.totals.profit : 0;
    const strip = monthStrip(d);
    const spark = strip.ms.map(x => x === m ? t.profit : strip.by[x]), mx = Math.max(1, ...spark.filter(v => v !== undefined).map(Math.abs));
    const allClosed = units.length && units.every(x => x.step.closed);
    const status = allClosed ? 'ปิดเดือนแล้ว' : m === cm ? 'สะสมถึงวันนี้ · ยอดขายยังไม่โอน' : 'รอปิดเดือน';
    let h = strip.html;
    h += `<section class="pnlc-hero"><p class="pnlc-k">${m === cm ? 'กำไรบริษัทสะสมถึงวันนี้' : 'กำไรสุทธิบริษัท'} · ${esc(thMonth(m))}</p>
      <p class="pnlc-big ${t.profit < 0 ? 'neg' : ''}">${fmt(t.profit)} <small>บาท</small></p>
      <p class="pnlc-sub">ขายได้ ${fmt(t.revenue)} · อัตรากำไร ${pct(t.profit, t.revenue)} · ${status}</p>
      ${boX ? `<p class="pnlc-sub pnlc-eq">กำไรสาขารวม <b>${fmt(brProfit)}</b> − ค่าใช้จ่าย Back Office <b>${fmt(boCost)}</b> = <b>${fmt(t.profit)}</b></p>` : ''}
      ${t.est ? `<p class="pnlc-sub">+ ยังไม่เข้า Finance (ประมาณการ) ${fmt(t.est)} บาท — ถ้ารวมแล้วกำไรราว ${fmt(t.profit - t.est)}</p>` : ''}
      <div class="pnlc-spark" aria-hidden="true">${strip.ms.map((x, i) => `<i class="${x === m ? 'on' : ''}${spark[i] !== undefined && spark[i] < 0 ? ' neg' : ''}" style="height:${spark[i] === undefined ? 4 : Math.max(4, Math.abs(spark[i]) / mx * 44)}px"></i>`).join('')}</div></section>`;
    const drift = d.drift || [];
    if (drift.length) h += `<p class="note warn"><b>ตัวเลขเปลี่ยนหลังปิดเดือน:</b> ${drift.map(x => esc(unitName(x.branch_code))).join(', ')} — ดูส่วนต่างที่ "ดูงบเต็ม"</p>`;
    if (!allClosed && d.past) h += flowBox(d, units);
    if (!units.length) return h + empty('ยังไม่มีสาขาที่เปิดในเดือนนี้');
    if (list.length) h += `<p class="pnlc-h pnlc-sec">สาขา · กำไรก่อนค่าใช้จ่ายบริษัท</p>`;
    h += list.map(({ b, st, step }) => {
      const T = st.totals, cats = catsOf(st.lines), ct = cats.reduce((a, c) => a + Math.max(0, c.v), 0) || 1, open = P.open === b;
      return `<article class="pnlc-card${open ? ' open' : ''}"><div class="pnlc-tap" data-a="pnlmOpen:${esc(b)}" role="button" tabindex="0" aria-expanded="${open}">
        <div class="pnlc-row">${ring(step.closed ? 5 : step.done)}<div class="pnlc-main"><b>${esc(branchName(b))}</b><span>ขาย ${fmt(T.revenue)} · จ่าย ${fmt(T.cost)}</span></div>
          <div class="pnlc-amt ${T.profit < 0 ? 'neg' : ''}"><b>${fmt(T.profit)}</b><span>${pct(T.profit, T.revenue)}</span></div></div>
        <div class="pnlc-stack" role="img" aria-label="สัดส่วนค่าใช้จ่าย">${cats.filter(c => c.v > 0).map(c => `<span style="width:${(c.v / ct * 100).toFixed(2)}%;background:var(--${c.color})"></span>`).join('')}</div>
        <div class="pnlc-legend">${cats.filter(c => c.v > 0).map(c => `<span><i style="background:var(--${c.color})"></i>${esc(c.label)} ${Math.round(c.v / ct * 100)}%</span>`).join('') || '<span>ยังไม่มีรายจ่ายที่อนุมัติ</span>'}</div>
        ${step.todo.length ? `<div class="pnlc-todo">${step.todo.map(x => `<span>${esc(x)}</span>`).join('')}</div>` : step.closed ? `<div class="pnlc-todo ok"><span>ปิดเดือนแล้ว · ตัวเลขล็อก</span></div>` : ''}
        ${open ? '' : '<p class="pnlc-hint">แตะเพื่อดูรายการ</p>'}</div>
        ${open ? cardDetail(d, b, st, step) : ''}
      </article>`;
    }).join('');
    if (boX) h += `<p class="pnlc-h pnlc-sec">Back Office · ต้นทุนบริษัท (แยกแผนก)</p>` + boCard(d, boX);
    if (!allClosed && d.past) h += `<button class="btn primary block pnlc-close" data-a="pnlmCloseAll">ปิดเดือน${esc(thMonth(m).split(' ')[0])} ทุกสาขา${boX ? ' + Back Office' : ''}</button>`;
    h += recurringBox(d);
    h += `<div class="actions"><a class="btn sm" href="#fin/expflow">${ICO.plus} บันทึกค่าใช้จ่ายใน Finance</a><a class="btn sm" href="#fin/income/new" title="เงินคืนจากผู้ขาย ค่าส่งเสริมการขาย ขายของเก่า ฯลฯ (ไม่ใช่ยอดขายหน้าร้าน)">${ICO.plus} รายได้อื่น</a><button class="btn sm" data-a="pnlmFull:">ดูงบเต็มทั้งบริษัท</button><button class="btn sm" data-a="pnlmReload">โหลดใหม่</button></div>`;
    return h;
  }
  const DEPT_C = ['s-labor', 's-rent', 's-fr', 's-cogs', 's-other', 'brand'];
  function boCard(d, x) {
    const T = x.st.totals, cost = T.cost, ds = deptsOf(x.st.lines), tot = ds.reduce((a, z) => a + Math.max(0, z.cost), 0) || 1, open = P.open === '@BO';
    const col = i => DEPT_C[i % DEPT_C.length];
    return `<article class="pnlc-card pnlc-bo${open ? ' open' : ''}"><div class="pnlc-tap" data-a="pnlmOpen:@BO" role="button" tabindex="0" aria-expanded="${open}">
      <div class="pnlc-row">${ring(x.step.closed ? 5 : x.step.done)}<div class="pnlc-main"><b>Back Office</b><span>${ds.length} แผนก · จ่าย ${fmt(cost)}${T.revenue ? ` · รายได้อื่น ${fmt(T.revenue)}` : ''}</span></div>
        <div class="pnlc-amt neg"><b>${fmt(T.profit)}</b><span>ต้นทุนบริษัท</span></div></div>
      <div class="pnlc-stack" role="img" aria-label="ค่าใช้จ่ายแยกแผนก">${ds.map((z, i) => z.cost > 0 ? `<span style="width:${(z.cost / tot * 100).toFixed(2)}%;background:var(--${col(i)})"></span>` : '').join('')}</div>
      <div class="pnlc-legend">${ds.map((z, i) => `<span><i style="background:var(--${col(i)})"></i>${esc(z.dept)} ${fmt(z.cost)}${z.est ? ` <em class="muted">(+ประมาณการ ${fmt(z.est)})</em>` : ''}</span>`).join('') || '<span>ยังไม่มีค่าใช้จ่ายที่อนุมัติ</span>'}</div>
      ${x.step.todo.length ? `<div class="pnlc-todo">${x.step.todo.map(z => `<span>${esc(z)}</span>`).join('')}</div>` : x.step.closed ? '<div class="pnlc-todo ok"><span>ปิดเดือนแล้ว · ตัวเลขล็อก</span></div>' : ''}
      ${open ? '' : '<p class="pnlc-hint">แตะเพื่อดูรายการแยกแผนก</p>'}</div>
      ${open ? boDetail(d, x) : ''}</article>`;
  }
  function boDetail(d, x) {
    const st = x.st, ds = deptsOf(st.lines);
    const row = (l, cls) => `<li class="${cls || ''}"><span class="pnlc-ic" style="--c:var(--${colorOf(l.cat || l.group)})">${ICO[l.cat || l.group] || ICO.operating}</span><span class="pnlc-it"><b>${esc(l.label)}${l.code && !/x/.test(l.code) ? ` <small class="muted">${esc(l.code)}</small>` : ''}</b><em>${esc(SRC[l.source] || l.source)}</em></span><span class="pnlc-v">${fmt(l.amount)}</span></li>`;
    let h = '<div class="pnlc-detail">';
    ds.forEach(z => {
      const L = st.lines.filter(l => l.dept === z.dept && l.group !== 'rev');
      h += `<p class="pnlc-h pnlc-dept"><span>${esc(z.dept)}</span><b>${fmt(z.cost)}</b></p><ul>${L.filter(l => !l.est).sort((a, c) => c.amount - a.amount).map(l => row(l)).join('') || '<li class="muted">ยังไม่มีรายจ่ายที่อนุมัติ</li>'}</ul>`;
      const E = L.filter(l => l.est); if (E.length) h += `<ul class="est">${E.map(l => row(l, 'est')).join('')}</ul>`;
    });
    const rev = st.lines.filter(l => l.group === 'rev' && !l.est);
    if (rev.length) h += `<p class="pnlc-h">รายได้อื่น (Back Office)</p><ul>${rev.map(l => row({ ...l, label: l.label + ' · ' + l.dept })).join('')}</ul>`;
    const pend = (st.pending || []).filter(r => r.state === 'pending' || r.state === 'approved');
    if (pend.length) h += `<p class="pnlc-h">รออนุมัติ / รอปิดงาน (ไม่หัก)</p><ul class="est">${pend.map(r => row({ group: GROUP_OF[r.pnl_group] || 'operating', code: r.account_code, label: r.account_name + ' · ' + deptLabel(d, r.department_no), amount: num(r.amount), source: r.state === 'approved' ? 'อนุมัติแล้ว · รอลงบัญชี' : 'รออนุมัติ' }, 'est')).join('')}</ul>`;
    h += `<div class="pnlc-acts">${x.step.closed ? '<button class="btn" data-a="pnlmReopenBO">เปิดเดือนเพื่อแก้ไข</button>' : `<a class="btn" href="#fin/expflow">${ICO.plus} บันทึกค่าใช้จ่าย (เลือก Back Office · แผนก)</a>`}<button class="btn" data-a="pnlmFull:@BO">ดูงบเต็ม Back Office</button></div></div>`;
    return h;
  }
  /** ขั้นตอนปิดเดือน (เดือนก่อน): เงินเดือน → รายการสิ้นเดือน → อนุมัติ → ปิด */
  function flowBox(d, list) {
    const pay = d.payroll || {}, needME = list.some(x => !x.step.closed && x.step.needME);
    const pend = (d.finance || []).filter(r => r.state === 'pending').length;
    const step = (ok, t, s, btn) => `<li class="${ok ? 'ok' : ''}"><span class="pnlc-dot">${ok ? ICO.check : ''}</span><span class="pnlc-it"><b>${t}</b><em>${s}</em></span>${!ok && btn ? btn : ''}</li>`;
    const payOk = !pay.total || pay.sent === 'posted';
    return `<section class="pnlc-flow"><p class="pnlc-h">ขั้นตอนปิดเดือน</p><ul>
      ${step(payOk, 'เงินเดือน', !pay.total ? 'ไม่มีงวดเงินเดือน' : pay.closed < pay.total ? `HR ยังไม่ปิดงวด (${pay.closed}/${pay.total} คน)` : PAY_TXT[pay.sent] || pay.sent, pay.sent === 'checked' ? '<a class="btn sm primary" href="#fin/approvals">อนุมัติเงินเดือน</a>' : pay.sent === 'pending' ? '<a class="btn sm" href="#fin/paydocs">ดูเอกสารประกอบ</a>' : '<a class="btn sm" href="#pay">ไปหน้า Payroll</a>')}
      ${step(!needME, 'รายการสิ้นเดือน', needME ? 'วัตถุดิบใช้ไป · ตัดจำหน่าย · ยอดขาย ยังไม่ได้สร้าง' : 'สร้างแล้ว', '<button class="btn sm primary" data-a="pnlmMonthEnd">สร้างรายการสิ้นเดือน</button>')}
      ${step(!pend, 'อนุมัติใน Finance (ค่าใช้จ่าย)', pend ? `รออนุมัติ ${pend} รายการ` : 'ไม่มีรายการค้าง', '<a class="btn sm" href="#fin/approvals">ไปอนุมัติ</a>')}
    </ul></section>`;
  }
  function recurringBox(d) {
    const rec = (d.recurring || []).filter(r => r.active);
    if (!rec.length) return `<section class="pnlc-flow"><p class="pnlc-h">บิลประจำเดือน</p><p class="pnlc-sub" style="margin:0">ยังไม่มี — เปิดบิลค่าเช่า/ค่า CAM ที่อนุมัติแล้วใน Finance แล้วกด "ทำซ้ำทุกเดือน" ระบบจะสร้างบิลรออนุมัติให้ทุกต้นเดือน</p></section>`;
    return `<section class="pnlc-flow"><p class="pnlc-h">บิลประจำเดือน (สร้างให้อัตโนมัติทุกต้นเดือน)</p><ul>${rec.map(r => {
      const [no, stt] = String(r.this_month || '').split('|');
      const label = no ? (stt === 'posted' ? 'เดือนนี้ลงบัญชีแล้ว' : stt === 'approved' ? 'เดือนนี้อนุมัติแล้ว' : 'เดือนนี้รออนุมัติ') + ' · ' + no : 'จะสร้างต้นเดือนหน้า';
      return `<li class="${stt === 'posted' || stt === 'approved' ? 'ok' : ''}"><span class="pnlc-ic" style="--c:var(--s-rent)">${ICO.repeat}</span><span class="pnlc-it"><b>${esc(r.reference || r.document_number)} · ${esc(r.branch_code ? branchName(r.branch_code) : 'Back Office')}</b><em>${esc(label)} · รหัส ${esc(r.codes || '')}</em></span><span class="pnlc-v">${fmt(r.grand_total)}</span></li>`;
    }).join('')}</ul></section>`;
  }
  function cardDetail(d, b, st, step) {
    const row = (l, cls) => `<li class="${cls || ''}"><span class="pnlc-ic" style="--c:var(--${colorOf(l.group)})">${ICO[l.group] || ICO.operating}</span><span class="pnlc-it"><b>${esc(l.label.split(' × ')[0])}${l.code && !/x|BO/.test(l.code) ? ` <small class="muted">${esc(l.code)}</small>` : ''}</b><em>${esc(SRC[l.source] || l.source)}</em></span><span class="pnlc-v">${fmt(l.amount)}</span></li>`;
    const rev = st.lines.filter(l => l.group === 'rev' && !l.est), cost = st.lines.filter(l => l.group !== 'rev' && !l.est).sort((a, c) => c.amount - a.amount), est = st.lines.filter(l => l.est);
    const pend = (st.pending || []).filter(r => r.state === 'pending' || r.state === 'approved');
    let h = `<div class="pnlc-detail"><p class="pnlc-h">รายรับ</p><ul>${rev.map(l => row(l)).join('') || '<li class="muted">ยังไม่มียอดขาย</li>'}</ul>`;
    h += `<p class="pnlc-h">รายจ่าย (จาก Finance)</p><ul>${cost.map(l => row(l)).join('') || '<li class="muted">ยังไม่มีรายจ่ายที่อนุมัติ</li>'}</ul>`;
    if (est.length) h += `<p class="pnlc-h">ยังไม่เข้า Finance · ประมาณการ (ไม่หัก)</p><ul class="est">${est.map(l => row(l, 'est')).join('')}</ul>`;
    if (pend.length) h += `<p class="pnlc-h">รออนุมัติ / รอปิดงาน (ไม่หัก)</p><ul class="est">${pend.map(r => row({ group: GROUP_OF[r.pnl_group] || 'operating', code: r.account_code, label: r.account_name, amount: num(r.amount), source: r.state === 'approved' ? 'อนุมัติแล้ว · รอลงบัญชี' : 'รออนุมัติ' }, 'est')).join('')}</ul>`;
    h += `<div class="pnlc-acts">${step.closed ? `<button class="btn" data-a="pnlmReopenB:${esc(b)}">เปิดเดือนเพื่อแก้ไข</button>` : `<a class="btn" href="#fin/expflow">${ICO.plus} บันทึกค่าใช้จ่าย</a>`}<button class="btn" data-a="pnlmFull:${esc(b)}">ดูงบเต็ม</button></div></div>`;
    return h;
  }

  /* ---------- งบเต็ม ---------- */
  const srcChip = l => `<span class="chip${l.est ? ' warn' : l.source === 'sales' ? ' info' : ''}">${esc(SRC[l.source] || l.source)}</span>`;
  function table(view) {
    let h = '<table class="stmt pnlm"><caption class="vh">งบกำไรขาดทุน</caption>';
    SEC.forEach(([g, t]) => {
      const L = view.lines.filter(l => l.group === g && !l.est);
      if (!L.length && g !== 'rev') return;
      h += `<tr class="sub"><td>${esc(t)}</td><td>${fmt(L.reduce((a, l) => a + l.amount, 0))}</td></tr>`;
      const line = l => `<tr class="ind"><td><span class="muted">${esc(l.code)}</span> ${esc(l.label)}${g === 'rev' && l.dept ? ' · Back Office ' + esc(l.dept) : ''} ${srcChip(l)}</td><td>${fmt(l.amount)}</td></tr>`;
      if (g !== 'bo') return L.forEach(l => { h += line(l); });
      deptsOf(L).forEach(z => {   // Back Office: หัวข้อย่อยต่อแผนก
        h += `<tr class="ind dept"><td><b>แผนก ${esc(z.dept)}</b></td><td><b>${fmt(z.cost)}</b></td></tr>`;
        L.filter(l => l.dept === z.dept).forEach(l => { h += line(l); });
      });
    });
    const t = view.totals;
    h += `<tr class="total"><td>${view.bo ? 'ต้นทุน Back Office สุทธิ' : t.profit >= 0 ? 'กำไรสุทธิ' : 'ขาดทุนสุทธิ'}${t.revenue ? ` <small>${(t.profit / t.revenue * 100).toFixed(1)}%</small>` : ''}</td><td>${fmt(t.profit)}</td></tr>`;
    const est = view.lines.filter(l => l.est);
    if (est.length) h += `<tr class="sub"><td>ยังไม่เข้า Finance · ประมาณการ (ไม่รวมในกำไร)</td><td>${fmt(est.reduce((a, l) => a + l.amount, 0))}</td></tr>` + est.map(l => `<tr class="ind"><td>${esc(l.label)}${l.dept ? ' · Back Office ' + esc(l.dept) : ''} ${srcChip(l)}</td><td>${fmt(l.amount)}</td></tr>`).join('');
    return h + '</table>';
  }
  function detailView() {
    const m = S.month, d = P.data[m];
    const B = build(m, d), isBO = P.unit === '@BO', b = isBO ? BO : S.branch;
    const units = B.hasBO ? [...B.bs, BO] : B.bs;
    const list = isBO ? [shown(d, B, BO)] : b ? [shown(d, B, b)].filter(Boolean) : units.map(x => shown(d, B, x));
    if (b && !isBO && !list.length) return `<div class="actions"><button class="btn sm" data-a="pnlmCards">← กลับหน้าการ์ด</button></div>` + empty('ไม่มีข้อมูลสาขานี้ในเดือนนี้');
    const one = isBO || !!b, v = one ? { ...list[0], bo: isBO } : merge(list), t = v.totals;
    const sv = one ? (d.saved || []).find(x => x.branch_code === b) : null, closed = !!(sv && sv.status === 'closed');
    let h = `<div class="actions" style="margin-top:0"><button class="btn sm" data-a="pnlmCards">← กลับหน้าการ์ด</button>${one ? '<button class="btn sm" data-a="pnlmBr:">ดูทั้งบริษัท</button>' : ''}${!isBO && B.hasBO ? '<button class="btn sm" data-a="pnlmFull:@BO">ดู Back Office</button>' : ''}</div>`;
    if (!one && B.hasBO) { const bo = list[list.length - 1], br = list.slice(0, -1).reduce((a, x) => a + x.totals.profit, 0); h += `<p class="note">กำไรสาขารวม <b>${fmt(br)}</b> − ค่าใช้จ่าย Back Office <b>${fmt(-bo.totals.profit)}</b> = กำไรบริษัท <b>${fmt(t.profit)}</b></p>`; }
    h += `<div class="sumbox"><p class="big ${t.profit < 0 ? 'neg' : ''}">${baht(t.profit)}</p><p>${isBO ? 'ต้นทุน Back Office' : t.profit >= 0 ? 'กำไร' : 'ขาดทุน'} ${esc(thMonth(m))} ${isBO ? '(แยกแผนก)' : b ? esc(branchName(b)) : 'ทั้งบริษัท'} <span class="chip ${closed ? 'ok' : 'warn'}">${closed ? 'ปิดเดือนแล้ว' : d.current ? 'สะสมถึงวันนี้' : 'ยังไม่ปิดเดือน'}</span></p>
      <p class="muted">รายรับ ${fmt(t.revenue)} · ต้นทุน ${fmt(t.cost)}${t.revenue ? ` · อัตรากำไร ${(t.profit / t.revenue * 100).toFixed(1)}%` : ''}</p></div>`;
    const notes = [];
    if (!closed) notes.push(`ยอดขายมาจากปิดยอดรายวัน <b>ยังไม่โอนเข้างบ</b> จนกว่าจะปิดเดือน · รายจ่ายทั้งหมดมาจาก Finance ${d.current ? '(ปิดงาน ลงบัญชีแล้ว)' : '(ลงบัญชีแล้วเท่านั้น)'}`);
    (d.drift || []).filter(x => !one || x.branch_code === b).forEach(x => notes.push(`<b class="neg">ตัวเลขเปลี่ยนหลังปิดเดือน</b> ${esc(unitName(x.branch_code))}: ${x.sales ? `ปิดยอดรายวัน ${x.sales > 0 ? '+' : ''}${fmt(x.sales)} บาท ` : ''}${x.finance ? `Finance ${x.finance > 0 ? '+' : ''}${fmt(x.finance)} บาท` : ''} — ตรวจแล้วเปิดเดือนเพื่อปิดใหม่`));
    h += notes.map(n => `<p class="note">${n}</p>`).join('');
    h += `<div class="group pad">${table(v)}</div>`;
    if (one && closed) h += `<p class="note">ปิดเดือนเมื่อ ${esc(thDate(String(sv.closed_at || '').slice(0, 10)))} — ตัวเลขล็อกแล้ว</p><div class="actions"><button class="btn" data-a="${isBO ? 'pnlmReopenBO' : 'pnlmReopen'}">เปิดเดือนเพื่อแก้ไข</button></div>`;
    const unc = (d.unclassified || []).filter(r => !one || r.branch_code === b);
    if (unc.length) h += `<h3 class="h3">ค่าใช้จ่ายที่ยังไม่ระบุหมวด (${unc.length})</h3><p class="note">ลงบัญชีแล้วแต่ไม่ได้เลือกรหัส จึงอยู่ใน "อื่น ๆ" — ให้ Finance ทำใบปรับปรุงย้ายเข้ารหัสที่ถูก</p><div class="group">${unc.map(r => statRow(esc(r.document_number) + ' · ' + esc(r.description || ''), fmt(r.amount), esc(r.branch_code ? branchName(r.branch_code) : 'Back Office' + (r.department ? ' · ' + r.department : '')))).join('')}</div>`;
    return h;
  }
  function view() {
    const m = S.month, d = P.data[m];
    if (!tok()) return empty('ต้องเข้าสู่ระบบก่อน');
    if (!d) { load(m); return P.err[m] ? `<p class="note warn">${esc(P.err[m])}</p><div class="actions"><button class="btn" data-a="pnlmReload">ลองใหม่</button></div>` : '<div class="pnlc-skel"><i></i><i></i><i></i></div><p class="note">กำลังรวมข้อมูลจาก Finance · ปิดยอดรายวัน · HR · สต็อก…</p>'; }
    return P.full ? detailView() : cardsView();
  }

  /* ---------- การกระทำ ---------- */
  async function closeAll(btn) {
    const m = S.month;
    P.data[m] = await call('GET', { action: 'pnl-month', month: m });
    const d = P.data[m], B = build(m, d);
    const bs = (B.hasBO ? [...B.bs, BO] : B.bs).filter(b => ((d.saved || []).find(x => x.branch_code === b) || {}).status !== 'closed');
    if (!bs.length) return toast('ปิดครบทุกสาขาแล้ว');
    const block = bs.map(b => [b, stepsOf(d, B, b)]).filter(x => x[1].done < 4);
    if (block.length) { App.render(); return toast('ยังทำไม่ครบ: ' + block.map(x => unitName(x[0]) + ' (' + x[1].todo.join(', ') + ')').join(' · ')); }
    const profit = bs.reduce((a, b) => a + B.st[b].totals.profit, 0);
    return armed(btn, async () => {
      const fail = [];
      await busy(btn, async () => {
        for (const b of bs) {
          const s = B.st[b];
          try { await call('POST', { action: 'pnl.close', month: m, ...(b ? { branch_code: b } : { back_office: true }), snapshot: { lines: s.lines.filter(l => !l.est), finance_deduct: s.finDeduct, sales: { store_gross: s.rv.store_gross, delivery_gross: s.rv.delivery_gross } } }); }
          catch (e) { fail.push(unitName(b) + ': ' + e.message); }
        }
      }, 'กำลังปิดเดือน…');
      toast(fail.length ? 'ปิดไม่สำเร็จ ' + fail.join(' · ') : 'ปิดเดือนแล้ว ยอดขายโอนเข้างบและล็อกตัวเลข'); load(m, true);
    }, `ยืนยันปิด ${bs.filter(Boolean).length} สาขา${bs.includes(BO) ? ' + Back Office' : ''} · กำไรบริษัท ${fmt(profit)} บาท`);
  }
  async function monthEnd(btn) {
    const m = S.month;
    return armed(btn, async () => {
      try {
        const r = await busy(btn, () => call('POST', { action: 'month-end.create', month: m }), 'กำลังสร้าง…');
        toast(`สร้างรายการสิ้นเดือน ${r.created} รายการ · รอ Owner อนุมัติใน Finance${r.skipped.length ? ` (ลงบัญชีไปแล้ว ${r.skipped.length})` : ''}`);
      } catch (e) { toast(e.message); }
      load(m, true);
    }, 'สร้างวัตถุดิบใช้ไป · ตัดจำหน่าย · ยอดขาย ของทุกสาขา?');
  }
  async function reopen(btn, unit) {
    const reason = (prompt('เหตุผลที่เปิดเดือนนี้เพื่อแก้ไข') || '').trim();
    if (reason.length < 3) return toast('ต้องระบุเหตุผล');
    const b = unit === undefined ? (P.unit === '@BO' ? BO : S.branch) : unit;
    await busy(btn, () => call('POST', { action: 'pnl.reopen', month: S.month, ...(b ? { branch_code: b } : { back_office: true }), reason }));
    toast('เปิดเดือนแล้ว'); load(S.month, true);
  }
  const setBr = c => { if (typeof setBranch === 'function') setBranch(c || ''); else S.branch = c || ''; };
  Object.assign(ACT, {
    pnlmReload: () => { delete P.data[S.month]; load(S.month, true); App.render(); },
    pnlmGo: m => { S.month = m; App.render(); },
    pnlmOpen: b => { P.open = P.open === b ? null : b; App.render(); },
    pnlmFull: b => { P.full = true; P.unit = b === '@BO' ? '@BO' : ''; if (b !== '@BO') setBr(b); App.render(); },
    pnlmCards: () => { P.full = false; App.render(); },
    pnlmBr: c => { P.unit = ''; setBr(c); App.render(); },
    pnlmCloseAll: (a, btn) => closeAll(btn).catch(e => toast(e.message)),
    pnlmMonthEnd: (a, btn) => monthEnd(btn).catch(e => toast(e.message)),
    pnlmReopen: (a, btn) => reopen(btn).catch(e => toast(e.message)),
    pnlmReopenB: (b, btn) => { setBr(b); return reopen(btn, b).catch(e => toast(e.message)); },
    pnlmReopenBO: (a, btn) => reopen(btn, BO).catch(e => toast(e.message)),
  });
  document.addEventListener('keydown', e => { const t = e.target; if ((e.key === 'Enter' || e.key === ' ') && t.classList && t.classList.contains('pnlc-tap')) { e.preventDefault(); t.click(); } });

  /* ---------- Excel / PDF (ใช้รูปแบบรายงานกลาง js/report-export.js) ---------- */
  function report(m) {
    const d = P.data[m]; if (!d) throw new Error('รอโหลดข้อมูลให้เสร็จก่อน');
    const B = build(m, d), isBO = P.full && P.unit === '@BO', one = isBO || !!S.branch;
    const units = isBO ? [BO] : S.branch ? [S.branch] : (B.hasBO ? [...B.bs, BO] : B.bs);
    const list = units.map(b => shown(d, B, b)).filter(Boolean);
    const v = one ? list[0] : merge(list), t = v.totals;
    const secName = g => (SEC.find(x => x[0] === g) || [, g])[1];
    const rows = [];
    SEC.forEach(([g]) => v.lines.filter(l => l.group === g && !l.est).forEach(l => rows.push([secName(g), l.code, l.label + (l.dept ? ' · Back Office ' + l.dept : ''), SRC[l.source] || l.source, r2(l.amount)])));
    const allClosed = list.length && list.every(s => s.closed);
    const bo = list.find(s => s.b === BO), boL = bo ? bo.lines.filter(l => !l.est && l.group !== 'rev') : [];
    const sheets = [
      { name: 'สรุปตามหมวด', heading: 'สรุปตามหมวด',
        cols: [{ h: 'หมวด', w: 34 }, { h: 'จำนวนเงิน (บาท)', w: 18, t: 'money' }, { h: 'สัดส่วนต่อรายรับ (%)', w: 18, t: 'num' }],
        rows: SEC.map(([g, n]) => { const a = v.lines.filter(l => l.group === g && !l.est).reduce((x, l) => x + l.amount, 0); return [n, r2(a), t.revenue ? r2(a / t.revenue * 100) : 0]; }).filter(r => r[1]),
        total: [isBO ? 'ต้นทุน Back Office สุทธิ' : t.profit >= 0 ? 'กำไรสุทธิ' : 'ขาดทุนสุทธิ', r2(t.profit), t.revenue ? r2(t.profit / t.revenue * 100) : 0] },
    ];
    if (!one && list.length > 1) sheets.push({ name: 'เทียบสาขา', heading: 'สาขา และ Back Office',
      cols: [{ h: 'หน่วย', w: 24 }, { h: 'รายรับ', w: 16, t: 'money' }, { h: 'ค่าใช้จ่าย', w: 16, t: 'money' }, { h: 'กำไร', w: 16, t: 'money' }, { h: 'อัตรากำไร (%)', w: 14, t: 'num' }],
      rows: list.map(s => [s.b === BO ? 'Back Office (ต้นทุนบริษัท)' : branchName(s.b), s.totals.revenue, s.totals.cost, s.totals.profit, s.totals.revenue ? r2(s.totals.profit / s.totals.revenue * 100) : 0]),
      total: ['กำไรบริษัท', t.revenue, t.cost, t.profit, t.revenue ? r2(t.profit / t.revenue * 100) : 0] });
    if (boL.length) sheets.push({ name: 'Back Office แยกแผนก', heading: 'Back Office · ค่าใช้จ่ายแยกแผนก',
      cols: [{ h: 'แผนก', w: 20 }, { h: 'รหัส', w: 8 }, { h: 'รายการ', w: 36 }, { h: 'ที่มา', w: 16 }, { h: 'จำนวนเงิน (บาท)', w: 16, t: 'money' }],
      rows: deptsOf(boL).flatMap(z => boL.filter(l => l.dept === z.dept).map(l => [z.dept, l.code, l.label, SRC[l.source] || l.source, r2(l.amount)])),
      total: ['รวม Back Office', '', '', '', r2(boL.reduce((a, l) => a + l.amount, 0))] });
    sheets.push({ name: 'รายการ', heading: 'รายการตามรหัส',
      cols: [{ h: 'หมวด', w: 30 }, { h: 'รหัส', w: 8 }, { h: 'รายการ', w: 36 }, { h: 'ที่มา', w: 16 }, { h: 'จำนวนเงิน (บาท)', w: 16, t: 'money' }],
      rows, total: ['', '', isBO ? 'ต้นทุน Back Office สุทธิ' : t.profit >= 0 ? 'กำไรสุทธิ' : 'ขาดทุนสุทธิ', '', r2(t.profit)] });
    return {
      key: 'PNL', title: isBO ? 'ค่าใช้จ่าย Back Office รายเดือน (แยกแผนก)' : 'งบกำไรขาดทุนรายเดือน', landscape: false,
      branch: isBO ? 'Back Office' : S.branch ? branchName(S.branch) : 'ทั้งบริษัท',
      lock: allClosed ? 'ปิดเดือนแล้ว — ตัวเลขล็อก' : 'ยังไม่ปิดเดือน — ตัวเลขอาจเปลี่ยน (ยอดขายยังไม่โอน · รายจ่ายจาก Finance ที่อนุมัติแล้ว)',
      kpis: isBO ? [['ค่าใช้จ่าย', fmt(t.cost)], ['รายได้อื่น', fmt(t.revenue)], ['ต้นทุนสุทธิ', fmt(-t.profit)], ['แผนก', String(deptsOf(v.lines).length)]]
        : [['รายรับ', fmt(t.revenue)], ['ค่าใช้จ่าย', fmt(t.cost)], [t.profit >= 0 ? 'กำไรสุทธิ' : 'ขาดทุนสุทธิ', fmt(t.profit)], ['อัตรากำไร', pct(t.profit, t.revenue)]],
      sheets,
      note: 'รายรับจากปิดยอดรายวัน · รายจ่ายทั้งหมดจาก Finance ที่ผ่านการอนุมัติ · Back Office = ต้นทุนบริษัท ไม่ปันเข้าสาขา (กำไรบริษัท = กำไรสาขารวม − Back Office)' + (t.est ? ` · ยังไม่เข้า Finance (ประมาณการ ไม่รวม) ${fmt(t.est)} บาท` : ''),
    };
  }
  function regExport() { if (window.ReportExport && window.ReportExport.R && !window.ReportExport.R['acct/pnlm']) window.ReportExport.R['acct/pnlm'] = report; }
  regExport(); window.addEventListener('load', regExport);

  // เมนูย่อยใต้ Accounting (สิทธิ์ pnl = Owner)
  const acct = (typeof MODS !== 'undefined' ? MODS : []).find(x => x.key === 'acct');
  if (acct && Array.isArray(acct.subs) && !acct.subs.some(x => x.key === 'pnlm'))
    acct.subs.push({ key: 'pnlm', label: 'Monthly P&L', perm: ['pnl'], month: true, view });
  // หน้าปิดยอดรายวัน: ยอดสะสมรอโอนเข้ากำไรขาดทุนตอนปิดเดือน
  const ds = acct && Array.isArray(acct.subs) ? acct.subs.find(x => x.key === 'sales') : null;
  if (ds && !ds.__pnlm) { const v0 = ds.view; ds.view = function () { return v0.apply(this, arguments) + '<p class="note">ยอดของเดือนนี้สะสมไว้ก่อน จะโอนเข้า <b>กำไรขาดทุนรายเดือน</b> เมื่อ Owner ปิดเดือน · แก้หรือเพิ่มยอดย้อนหลังได้ (เลือกวันที่ในฟอร์ม) · แก้หลังปิดเดือน ระบบแจ้งส่วนต่างให้ Owner เห็น</p>'; }; ds.__pnlm = 1; }
  window.PNLM = { build, statement, boStatement, deptsOf, totals, merge, P, stepsOf, report, shown, SEC, call };   // ให้ชุดทดสอบ + หน้า YTD (js/pnl-ytd.js) ใช้สูตรเดียวกัน
})();
