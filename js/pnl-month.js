/* กำไรขาดทุนรายเดือน (Accounting › Monthly P&L · Owner เท่านั้น) — 12 ธ.ค. 2569 เจ้าของร้านกำหนด
 * ข้อมูลไหลมาจากทุกระบบ แยกหมวดด้วยรหัสรายจ่ายกลาง (ผังบัญชี Finance · pnl_group):
 *   รายรับ    ← ปิดยอดรายวัน (โอนเข้างบตอนปิดเดือน) + รายได้อื่นที่ Owner กรอก
 *   เงินเดือน ← HR (งวดที่ปิดแล้ว / เดือนนี้ = ประมาณการจากเวลาทำงานถึงวันนี้) แบ่งสาขาตามชั่วโมงทำงานจริง
 *   วัตถุดิบ  ← สต็อก (เบิกใช้ ของเสีย ปรับยอด)   แฟรนไชส์ / POS / ตัดจำหน่าย ← สัญญาสาขา
 *   ค่าเช่า น้ำ ไฟ ← ใบเบิก Finance ของรหัสนั้น ถ้าไม่มี = Owner กรอกเอง
 *   ค่าใช้จ่ายอื่น ← Finance: เดือนนี้หักที่อนุมัติแล้ว + ลงบัญชีแล้ว · เดือนก่อนหักเฉพาะลงบัญชีแล้ว · รออนุมัติแสดงอย่างเดียว
 *   Back Office (เงินเดือน HR/Finance/IT + ใบเบิกที่ไม่สังกัดสาขา) ปันเข้าสาขาตามสัดส่วนยอดขาย
 * ปิดเดือน = เซิร์ฟเวอร์ (finance-api pnl.close) ตรวจยอดซ้ำ แล้วล็อก snapshot · ตัวเลขต้นทางเปลี่ยนหลังปิด → ขึ้นส่วนต่าง
 * ไฟล์ใหม่ ไม่แก้ mod-acct.js — เพิ่มเป็นเมนูย่อยของ Accounting */
(function () {
  'use strict';
  const API = String(window.AMZ_API || '').replace(/\/backoffice[^/]*$/, '') + '/finance-api';   // ที่อยู่จาก js/config.js
  const SYS = ['salary', 'cogs', 'franchise', 'amort'];
  const MANUAL = { '5201': 'ค่าเช่าพื้นที่', '5202': 'ค่าบริการพื้นที่ (CAM)', '5301': 'ค่าไฟฟ้า', '5302': 'ค่าน้ำประปา', '5303': 'ค่าอินเทอร์เน็ต / โทรศัพท์' };
  const SEC = [
    ['rev', 'รายรับ'], ['salary', '1 · เงินเดือนพนักงาน (HR)'], ['occupancy', '2 · ค่าเช่า ค่าบริการพื้นที่ น้ำ ไฟ เน็ต'], ['cogs', '3 · วัตถุดิบ'],
    ['franchise', '4 · แฟรนไชส์ (ตามสัญญาสาขา)'], ['selling', '5 · ค่าใช้จ่ายการขาย'], ['operating', '6 · ค่าใช้จ่ายดำเนินงาน'], ['amort', '7 · ตัดจำหน่ายเงินลงทุน'], ['bo', '8 · Back Office (ปันส่วนตามยอดขาย)'],
  ];
  const SRC = { sales: 'ปิดยอดรายวัน', owner: 'กรอกเอง', hr: 'HR', hrEst: 'HR ประมาณการ', stock: 'สต็อก', contract: 'สัญญาสาขา', fin: 'Finance', finOk: 'Finance อนุมัติแล้ว', bo: 'Back Office' };
  const P = { data: {}, loading: {}, err: {} };
  if (!document.querySelector('link[href*="css/pnl-month.css"]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'css/pnl-month.css?v=1.0.0'; document.head.appendChild(l); }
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
    if (P.loading[m] || (P.data[m] && !force)) return;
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
    return [...codes].filter(Boolean).sort();
  }
  function payParts(m, d) {
    const cur = d.current, dim = daysIn(m), f = cur ? new Date().getDate() / dim : 1;
    const rows = typeof payAll === 'function' ? payAll(m, f) : [];
    const est = rows.some(r => !r.closed);
    return { est, rows, f };
  }
  function salaryOf(rows, b) {   // b = '' → Back Office
    const o = { base: 0, ot: 0, hol: 0, other: 0, sso: 0 };
    rows.forEach(r => {
      const w = num((r.split || {})[b]); if (!w) return;
      o.base += (num(r.base) - num(r.absentDed) - num(r.lateDed)) * w; o.ot += num(r.otPay) * w; o.hol += num(r.holPay) * w;
      o.other += (num(r.allowance) + num(r.bonus)) * w; o.sso += num(r.employerSso) * w;
    });
    return o;
  }
  const deducted = (d, r) => d.past ? r.state === 'posted' : r.state !== 'pending';
  function finFor(d, b) { return (d.finance || []).filter(r => r.branch_code === b && deducted(d, r)); }
  function revenueNet(d, b) {
    const s = (d.sales || []).find(x => x.branch_code === b) || {};
    const k = d.vat_registered ? 1 / 1.07 : 1;
    return { store_gross: num(s.store), delivery_gross: num(s.delivery), store: num(s.store) * k, delivery: num(s.delivery) * k, days: num(s.days), cups: num(s.cups), over_short: num(s.over_short) };
  }
  /** งบของสาขาเดียว (รวมส่วนที่ปันจาก Back Office) */
  function statement(m, d, b, ctx) {
    const L = [], saved = (d.saved || []).find(x => x.branch_code === b) || {};
    const rv = revenueNet(d, b);
    add(L, 'rev', '4010', 'ยอดขายหน้าร้าน (เงินสด QR บัตร อื่น ๆ)' + (d.vat_registered ? ' หลังหัก VAT' : ''), rv.store, 'sales');
    add(L, 'rev', '4020', 'ยอดขายเดลิเวอรี่' + (d.vat_registered ? ' หลังหัก VAT' : ''), rv.delivery, 'sales');
    add(L, 'rev', '4100', 'รายได้อื่น', num(saved.other_income), 'owner');
    const sal = salaryOf(ctx.pay.rows, b), hs = ctx.pay.est ? 'hrEst' : 'hr';
    add(L, 'salary', '5101', 'เงินเดือนพื้นฐาน (หักขาด ลา สายแล้ว)', sal.base, hs); add(L, 'salary', '5102', 'ค่าล่วงเวลา (OT)', sal.ot, hs);
    add(L, 'salary', '5103', 'ค่าทำงานวันหยุด', sal.hol, hs); add(L, 'salary', '5104', 'เบี้ยขยัน / โบนัส / เงินได้อื่น', sal.other, hs);
    add(L, 'salary', '5105', 'ประกันสังคมส่วนนายจ้าง', sal.sso, hs);
    const fin = finFor(d, b), finBy = {};
    fin.forEach(r => { const k = r.account_code; finBy[k] = finBy[k] || { amount: 0, name: r.account_name, group: r.pnl_group || 'operating', ok: false }; finBy[k].amount += num(r.amount); if (r.state === 'approved') finBy[k].ok = true; });
    Object.keys(MANUAL).forEach(c => {
      const f = finBy[c];
      if (f && f.amount) add(L, 'occupancy', c, MANUAL[c], f.amount, f.ok ? 'finOk' : 'fin');
      else add(L, 'occupancy', c, MANUAL[c], num((saved.manual || {})[c]), 'owner', { manual: true });
    });
    const u = typeof usage === 'function' ? usage(m, b) : { issue: 0, waste: 0, adj: 0 };
    add(L, 'cogs', '5001', 'วัตถุดิบที่เบิกใช้', u.issue, 'stock'); add(L, 'cogs', '5002', 'ของเสีย / หมดอายุ', u.waste, 'stock');
    add(L, 'cogs', '5002', 'ส่วนต่างจากการตรวจนับ', u.adj, 'stock');
    const fe = brFees(b), revNet = rv.store + rv.delivery, open = brOpenBy(b, m);
    add(L, 'franchise', '5401', `ค่า Royalty ${fe.royaltyPct}% ของยอดขาย`, revNet * fe.royaltyPct / 100, 'contract');
    add(L, 'franchise', '5402', `ค่าการตลาดแฟรนไชส์ ${fe.marketingPct}% ของยอดขาย`, revNet * fe.marketingPct / 100, 'contract');
    if (open) add(L, 'franchise', '5403', 'ค่าเช่าเครื่อง POS', fe.pos, 'contract');
    if (open && fe.amortMonths > 0 && fe.investment) add(L, 'amort', '5801', 'ตัดจำหน่ายเงินลงทุนเปิดร้าน', fe.investment / fe.amortMonths, 'contract');
    Object.entries(finBy).forEach(([c, f]) => {
      if (MANUAL[c] || SYS.includes(f.group)) return;
      const g = f.group === 'cogs_extra' ? 'cogs' : f.group === 'welfare' ? 'operating' : ['occupancy', 'selling', 'operating'].includes(f.group) ? f.group : 'operating';
      add(L, g, c, f.name + (c === '5900' || !c ? ' ⚠ ยังไม่ระบุหมวด' : ''), f.amount, f.ok ? 'finOk' : 'fin');
    });
    const share = ctx.share[b] || 0;
    add(L, 'bo', '51xx', `เงินเดือน Back Office × ${Math.round(share * 100)}%`, ctx.boSalary * share, 'bo');
    add(L, 'bo', '5xxx', `ค่าใช้จ่าย Back Office (Finance) × ${Math.round(share * 100)}%`, ctx.boFin * share, 'bo');
    const finDeduct = r2((d.finance || []).filter(r => r.branch_code === b && !SYS.includes(r.pnl_group) && r.state === 'posted').reduce((a, r) => a + num(r.amount), 0));
    return { b, lines: L, rv, saved, finDeduct, totals: totals(L) };
  }
  function totals(L) {
    const rev = L.filter(l => l.group === 'rev').reduce((a, l) => a + l.amount, 0), cost = L.filter(l => l.group !== 'rev').reduce((a, l) => a + l.amount, 0);
    return { revenue: r2(rev), cost: r2(cost), profit: r2(rev - cost) };
  }
  function build(m, d) {
    const bs = branchesOf(m, d), pay = payParts(m, d);
    const revs = bs.map(b => { const r = revenueNet(d, b); return r.store + r.delivery; }), tot = revs.reduce((a, v) => a + v, 0);
    const share = {}; bs.forEach((b, i) => { share[b] = tot > 0 ? revs[i] / tot : 1 / (bs.length || 1); });
    const bo = salaryOf(pay.rows, '');
    const ctx = { pay, share, boSalary: bo.base + bo.ot + bo.hol + bo.other + bo.sso, boFin: finFor(d, '').filter(r => !SYS.includes(r.pnl_group)).reduce((a, r) => a + num(r.amount), 0) };
    const st = {}; bs.forEach(b => { st[b] = statement(m, d, b, ctx); });
    return { bs, st, ctx };
  }
  /** งบที่ใช้แสดง: ปิดแล้ว = snapshot · ยังไม่ปิด = คิดสด */
  function shown(d, B, b) {
    const sv = (d.saved || []).find(x => x.branch_code === b);
    if (sv && sv.status === 'closed' && sv.snapshot) return { b, lines: sv.snapshot.lines, totals: sv.snapshot.totals, closed: true, snap: sv.snapshot, saved: sv };
    return B.st[b];
  }
  function merge(list) {
    const L = []; list.forEach(s => s.lines.forEach(l => { const x = L.find(y => y.group === l.group && y.code === l.code && y.label.split(' × ')[0] === l.label.split(' × ')[0]); if (x) x.amount = r2(x.amount + l.amount); else L.push({ ...l, label: l.group === 'bo' ? l.label.split(' × ')[0] : l.label }); }));
    return { lines: L, totals: totals(L) };
  }

  /* ---------- หน้าจอ ---------- */
  const srcChip = s => `<span class="chip${s === 'hrEst' || s === 'sales' ? ' warn' : s === 'owner' ? ' info' : ''}">${esc(SRC[s] || s)}</span>`;
  function table(view, d, editable) {
    let h = '<table class="stmt pnlm"><caption class="vh">งบกำไรขาดทุน</caption>';
    SEC.forEach(([g, t]) => {
      const L = view.lines.filter(l => l.group === g);
      const manual = editable && g === 'occupancy';
      if (!L.length && !manual && g !== 'rev') return;
      h += `<tr class="sub"><td>${esc(t)}</td><td>${fmt(L.reduce((a, l) => a + l.amount, 0))}</td></tr>`;
      L.filter(l => !(manual && l.manual)).forEach(l => { h += `<tr class="ind"><td><span class="muted">${esc(l.code)}</span> ${esc(l.label)} ${srcChip(l.source)}</td><td>${fmt(l.amount)}</td></tr>`; });
      if (manual) h += `<tr class="ind"><td colspan="2"><small class="muted">ช่องว่าง = ยังไม่มีใบเบิกใน Finance · กรอกยอดทั้งเดือนแล้วกด "บันทึกค่าที่กรอก" ด้านล่าง</small></td></tr>` + manualRows(d, view);
      if (editable && g === 'rev') h += `<tr class="ind"><td><label>4100 รายได้อื่น <span class="chip info">กรอกเอง</span> <input class="pnlm-in" type="number" min="0" step="0.01" inputmode="decimal" data-k="other" value="${esc(num(view.saved && view.saved.other_income) || '')}" aria-label="รายได้อื่น"></label></td><td></td></tr>`;
    });
    const t = view.totals;
    h += `<tr class="total"><td>${t.profit >= 0 ? 'กำไรสุทธิ' : 'ขาดทุนสุทธิ'}${t.revenue ? ` <small>${(t.profit / t.revenue * 100).toFixed(1)}%</small>` : ''}</td><td>${fmt(t.profit)}</td></tr></table>`;
    return h;
  }
  function manualRows(d, view) {
    const prev = ((d.prev_manual || []).find(x => x.branch_code === view.b) || {}).manual || {}, mine = (view.saved && view.saved.manual) || {};
    return Object.entries(MANUAL).map(([c, label]) => {
      const fromFin = view.lines.find(l => l.code === c && !l.manual);
      if (fromFin) return '';
      const has = mine[c] !== undefined, v = has ? mine[c] : prev[c];
      return `<tr class="ind"><td><label><span class="muted">${c}</span> ${esc(label)} <span class="chip info">กรอกเอง</span>${!has && prev[c] !== undefined ? ' <span class="chip warn">ค่าเดือนก่อน ยังไม่บันทึก</span>' : ''} <input class="pnlm-in" type="number" min="0" step="0.01" inputmode="decimal" data-k="${c}" value="${esc(v === undefined ? '' : v)}" aria-label="${esc(label)}"></label></td><td>${has ? fmt(mine[c]) : '–'}</td></tr>`;
    }).join('');
  }
  function history(d, b) {
    const by = {}; (d.history || []).filter(x => x.status === 'closed' && x.totals && (!b || x.branch_code === b)).forEach(x => { by[x.month] = (by[x.month] || 0) + num(x.totals.profit); });
    const ms = Object.keys(by).sort().slice(-12);
    if (!ms.length) return '<p class="note">ยังไม่มีเดือนที่ปิดแล้ว — ปิดเดือนแรกแล้วกราฟย้อนหลังจะขึ้นที่นี่</p>';
    const mx = Math.max(1, ...ms.map(k => Math.abs(by[k])));
    return `<div class="pnlm-hist" role="img" aria-label="กำไรย้อนหลังเดือนที่ปิดแล้ว">${ms.map(k => `<button class="pnlm-bar" data-a="pnlmGo:${k}" title="${esc(thMonth(k))} ${fmt(by[k])}"><small>${fmt(by[k] / 1000)}k</small><i class="${by[k] < 0 ? 'neg' : ''}${k === d.month ? ' on' : ''}" style="height:${Math.max(4, Math.abs(by[k]) / mx * 70)}px"></i><small>${esc(thMonth(k).split(' ')[0].slice(0, 6))}</small></button>`).join('')}</div>`;
  }
  function view() {
    const m = S.month, d = P.data[m];
    if (!tok()) return empty('ต้องเข้าสู่ระบบก่อน');
    if (!d) { load(m); return P.err[m] ? `<p class="note warn">${esc(P.err[m])}</p><div class="actions"><button class="btn" data-a="pnlmReload">ลองใหม่</button></div>` : '<p class="note">กำลังโหลดข้อมูลจาก HR · สต็อก · Finance · ปิดยอดรายวัน…</p>'; }
    const B = build(m, d), b = S.branch;
    const list = b ? [shown(d, B, b)].filter(Boolean) : B.bs.map(x => shown(d, B, x));
    if (b && !list.length) return empty('ไม่มีข้อมูลสาขานี้ในเดือนนี้');
    const v = b ? list[0] : merge(list);
    const sv = b ? (d.saved || []).find(x => x.branch_code === b) : null, closed = !!(sv && sv.status === 'closed');
    const allClosed = B.bs.length && B.bs.every(x => ((d.saved || []).find(y => y.branch_code === x) || {}).status === 'closed');
    const editable = !!b && !closed;
    const t = v.totals;
    let h = `<div class="sumbox"><p class="big ${t.profit < 0 ? 'neg' : ''}">${baht(t.profit)}</p><p>${t.profit >= 0 ? 'กำไร' : 'ขาดทุน'} ${esc(thMonth(m))} ${b ? esc(branchName(b)) : 'ทุกสาขา'} <span class="chip ${closed || (!b && allClosed) ? 'ok' : 'warn'}">${closed || (!b && allClosed) ? 'ปิดเดือนแล้ว' : d.current ? 'สะสมถึงวันนี้' : 'ยังไม่ปิดเดือน'}</span></p>
      <p class="muted">รายรับ ${fmt(t.revenue)} · ต้นทุน ${fmt(t.cost)}${t.revenue ? ` · อัตรากำไร ${(t.profit / t.revenue * 100).toFixed(1)}%` : ''}</p></div>`;
    h += `<h3 class="h3">กำไรย้อนหลัง</h3>${history(d, b)}`;
    const notes = [];
    if (!closed) notes.push(`ยอดขายมาจากปิดยอดรายวัน <b>ยังไม่โอนเข้างบ</b> จนกว่าจะปิดเดือน (ตอนนี้แสดงเป็นยอดสะสม) · ${d.current ? 'เดือนนี้หักรายจ่ายที่อนุมัติแล้วและลงบัญชีแล้ว' : 'เดือนก่อนหักเฉพาะรายจ่ายที่ลงบัญชีแล้ว'}`);
    (d.drift || []).filter(x => !b || x.branch_code === b).forEach(x => notes.push(`<b class="neg">ตัวเลขเปลี่ยนหลังปิดเดือน</b> ${esc(branchName(x.branch_code))}: ${x.sales ? `ปิดยอดรายวัน ${x.sales > 0 ? '+' : ''}${fmt(x.sales)} บาท ` : ''}${x.finance ? `รายจ่าย Finance ${x.finance > 0 ? '+' : ''}${fmt(x.finance)} บาท` : ''} — ตรวจแล้วเปิดเดือนเพื่อปิดใหม่`));
    if (!closed && B.ctx.pay.est) notes.push(d.current ? 'เงินเดือนเป็นประมาณการจากเวลาทำงานถึงวันนี้ จนกว่า HR จะปิดงวด' : `<b>งวดเงินเดือนยังไม่ปิด</b>${d.payroll.total ? ` (ปิดแล้ว ${d.payroll.closed}/${d.payroll.total} คน)` : ''} — เงินเดือนตอนนี้เป็นประมาณการ ปิดเดือนได้หลัง HR ปิดงวด`);
    const pend = (d.finance || []).filter(r => r.state === 'pending' && (!b || r.branch_code === b)), pendAmt = pend.reduce((a, r) => a + num(r.amount), 0);
    if (pendAmt) notes.push(`ใบเบิกรออนุมัติ ${fmt(pendAmt)} บาท (ยังไม่หัก)`);
    if (d.past) { const ap = (d.finance || []).filter(r => r.state === 'approved' && (!b || r.branch_code === b)).reduce((a, r) => a + num(r.amount), 0); if (ap) notes.push(`<b>อนุมัติแล้วแต่ยังไม่ลงบัญชี ${fmt(ap)} บาท</b> — ยังไม่หัก ให้ผู้เบิกเคลียร์และผู้ตรวจลงบัญชีก่อนปิดเดือน`); }
    if (b && !closed) { const s = (d.sales || []).find(x => x.branch_code === b); const days = s ? s.days : 0, need = d.current ? new Date().getDate() - 1 : daysIn(m); if (days < need) notes.push(`ปิดยอดรายวันแล้ว ${days} จาก ${need} วัน`); if (s && s.over_short) notes.push(`เงินสดขาด/เกินสะสม ${fmt(s.over_short)} บาท`); }
    // ทุกสาขา: ช่องกรอกค่าเช่า/ค่าไฟ/รายได้อื่น อยู่ในหน้าของแต่ละสาขา → ปุ่มเลือกสาขาให้เห็นชัด (เจ้าของร้านหาไม่เจอ 12 ธ.ค. 2569)
    if (!b && B.bs.length) h += `<div class="group pad pnlm-pick"><p class="note" style="margin:0 0 8px"><b>กรอกค่าเช่า ค่าบริการพื้นที่ ค่าไฟ ค่าน้ำ ค่าเน็ต และรายได้อื่น</b> — เลือกสาขา${d.past ? ' (ปิดเดือนทีละสาขาในหน้านั้นด้วย)' : ''}</p><div class="actions" style="margin:0">${B.bs.map(x => `<button class="btn" data-a="pnlmBr:${esc(x)}">${esc(branchName(x))}</button>`).join('')}</div></div>`;
    if (b) h += `<div class="actions" style="margin-top:0"><button class="btn sm" data-a="pnlmBr:">← ดูรวมทุกสาขา</button></div>`;
    h += notes.map(n => `<p class="note">${n}</p>`).join('');
    h += `<div class="group pad">${table(v, d, editable)}</div>`;
    if (editable) h += `<div class="actions"><button class="btn" data-a="pnlmSave">บันทึกค่าที่กรอก</button>${d.past ? `<button class="btn primary" data-a="pnlmClose">ปิดเดือน ${esc(branchName(b))}</button>` : ''}</div>`;
    if (b && closed) h += `<p class="note">ปิดเดือนเมื่อ ${esc(thDate(String(sv.closed_at || '').slice(0, 10)))} — ตัวเลขล็อกแล้ว</p><div class="actions"><button class="btn" data-a="pnlmReopen">เปิดเดือนเพื่อแก้ไข</button></div>`;
    const sys = (d.finance || []).filter(r => SYS.includes(r.pnl_group) && deducted(d, r) && (!b || r.branch_code === b));
    if (sys.length) h += `<h3 class="h3">จ่ายจริงผ่าน Finance (ไว้เทียบ ไม่หักซ้ำ)</h3><div class="group">${sys.map(r => statRow(`${esc(r.account_code)} ${esc(r.account_name)}`, fmt(r.amount), esc(branchName(r.branch_code)) + ' · งบคิดจาก ' + ({ salary: 'HR', cogs: 'สต็อก', franchise: 'สัญญาสาขา', amort: 'สัญญาสาขา' }[r.pnl_group] || ''))).join('')}</div>`;
    const unc = (d.unclassified || []).filter(r => !b || r.branch_code === b);
    if (unc.length) h += `<h3 class="h3">ค่าใช้จ่ายที่ยังไม่ระบุหมวด (${unc.length})</h3><p class="note">ลงบัญชีแล้วแต่ไม่ได้เลือกรหัสรายจ่าย จึงอยู่ใน "อื่น ๆ" — ให้ Finance ทำใบปรับปรุงย้ายเข้ารหัสที่ถูก</p><div class="group">${unc.map(r => statRow(esc(r.document_number) + ' · ' + esc(r.description || ''), fmt(r.amount), esc(r.branch_code ? branchName(r.branch_code) : 'Back Office' + (r.department ? ' · ' + r.department : '')))).join('')}</div>`;
    h += `<div class="actions"><button class="btn" data-a="pnlmReload">โหลดใหม่</button><button class="btn" data-a="pnlmCsv">ส่งออก CSV</button></div>`;
    return h;
  }

  /* ---------- การกระทำ ---------- */
  function readInputs() {
    const manual = {}; let other = 0;
    document.querySelectorAll('.pnlm-in').forEach(i => { const k = i.dataset.k, v = i.value.trim(); if (k === 'other') other = num(v); else if (v !== '') manual[k] = num(v); });
    return { manual, other };
  }
  async function save(btn) {
    const { manual, other } = readInputs();
    await busy(btn, () => call('POST', { action: 'pnl.save', month: S.month, branch_code: S.branch, manual, other_income: other }));
    toast('บันทึกแล้ว'); load(S.month, true);
  }
  async function close(btn) {
    const m = S.month, b = S.branch, d = P.data[m];
    const { manual, other } = readInputs();
    await call('POST', { action: 'pnl.save', month: m, branch_code: b, manual, other_income: other });   // ค่าที่กรอกล่าสุดก่อนล็อก
    P.data[m] = await call('GET', { action: 'pnl-month', month: m });
    const BB = build(m, P.data[m]), s = BB.st[b];
    if (!s) return toast('ไม่พบข้อมูลสาขานี้');
    if (BB.ctx.pay.est) { App.render(); return toast('งวดเงินเดือนเดือนนี้ยังไม่ปิด — ให้ HR ปิดงวดก่อนปิดเดือน'); }
    return armed(btn, async () => {
      await busy(btn, () => call('POST', { action: 'pnl.close', month: m, branch_code: b, snapshot: { lines: s.lines, finance_deduct: s.finDeduct, sales: { store_gross: s.rv.store_gross, delivery_gross: s.rv.delivery_gross } } }), 'กำลังปิดเดือน…');
      toast('ปิดเดือนแล้ว ยอดขายโอนเข้างบและล็อกตัวเลข'); load(m, true);
    }, `ยืนยันปิดเดือน: กำไร ${fmt(s.totals.profit)} บาท`);
  }
  async function reopen(btn) {
    const reason = (prompt('เหตุผลที่เปิดเดือนนี้เพื่อแก้ไข') || '').trim();
    if (reason.length < 3) return toast('ต้องระบุเหตุผล');
    await busy(btn, () => call('POST', { action: 'pnl.reopen', month: S.month, branch_code: S.branch, reason }));
    toast('เปิดเดือนแล้ว'); load(S.month, true);
  }
  function csv() {
    const m = S.month, d = P.data[m]; if (!d) return;
    const B = build(m, d), list = S.branch ? [shown(d, B, S.branch)] : B.bs.map(x => shown(d, B, x)), v = S.branch ? list[0] : merge(list);
    const rows = [['หมวด', 'รหัส', 'รายการ', 'ที่มา', 'จำนวนเงิน'], ...v.lines.map(l => [(SEC.find(x => x[0] === l.group) || [, l.group])[1], l.code, l.label, SRC[l.source] || l.source, r2(l.amount)]),
      ['', '', 'รายรับรวม', '', v.totals.revenue], ['', '', 'ต้นทุนรวม', '', v.totals.cost], ['', '', 'กำไรสุทธิ', '', v.totals.profit]];
    showText('กำไรขาดทุน ' + thMonth(m) + (S.branch ? ' ' + branchName(S.branch) : ''), toCsv(rows), `pnl-month-${m}${S.branch ? '-' + S.branch : ''}.csv`);
  }
  Object.assign(ACT, {
    pnlmReload: () => { delete P.data[S.month]; load(S.month, true); App.render(); },
    pnlmSave: (a, btn) => save(btn).catch(e => toast(e.message)),
    pnlmClose: (a, btn) => close(btn).catch(e => toast(e.message)),
    pnlmReopen: (a, btn) => reopen(btn).catch(e => toast(e.message)),
    pnlmCsv: () => csv(),
    pnlmGo: m => { S.month = m; App.render(); },
    pnlmBr: c => { if (typeof setBranch === 'function') setBranch(c); else S.branch = c; App.render(); },
  });

  // เมนูย่อยใหม่ใต้ Accounting (สิทธิ์ pnl = Owner)
  const acct = (typeof MODS !== 'undefined' ? MODS : []).find(x => x.key === 'acct');
  if (acct && Array.isArray(acct.subs) && !acct.subs.some(x => x.key === 'pnlm'))
    acct.subs.push({ key: 'pnlm', label: 'Monthly P&L', perm: ['pnl'], month: true, view });
  // หน้าปิดยอดรายวัน: บอกให้รู้ว่ายอดสะสมรอโอนเข้ากำไรขาดทุนตอนปิดเดือน
  const ds = acct && Array.isArray(acct.subs) ? acct.subs.find(x => x.key === 'sales') : null;
  if (ds && !ds.__pnlm) { const v0 = ds.view; ds.view = function () { return v0.apply(this, arguments) + '<p class="note">ยอดของเดือนนี้สะสมไว้ก่อน จะโอนเข้า <b>กำไรขาดทุนรายเดือน</b> เมื่อ Owner ปิดเดือน · แก้ยอดหลังปิดเดือน ระบบจะแจ้งส่วนต่างให้ Owner เห็น</p>'; }; ds.__pnlm = 1; }
  window.PNLM = { build, statement, totals, merge, P };   // ให้ชุดทดสอบเรียกได้
})();
