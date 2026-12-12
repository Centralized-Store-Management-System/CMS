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
  const P = { data: {}, loading: {}, err: {}, full: false, open: null };
  if (!document.querySelector('link[href*="css/pnl-month.css"]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'css/pnl-month.css?v=1.1.1'; document.head.appendChild(l); }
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
  function detailView() {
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
    h = `<div class="actions" style="margin-top:0"><button class="btn sm" data-a="pnlmCards">← กลับหน้าการ์ด</button>${b ? '<button class="btn sm" data-a="pnlmBr:">ดูรวมทุกสาขา</button>' : ''}</div>` + h;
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

  /* ---------- หน้าการ์ด (แบบที่เจ้าของร้านเลือก 12 ธ.ค. 2569) ---------- */
  const SVG = p => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const ICO = {
    labor: SVG('<circle cx="9" cy="8" r="3.2"/><path d="M3 20c.6-3.4 3-5.5 6-5.5s5.4 2.1 6 5.5"/><path d="M16 4.6a3 3 0 0 1 0 6M18 14.8c1.7.8 2.8 2.6 3 5.2"/>'),
    cogs: SVG('<path d="M5 9h12v5a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5z"/><path d="M17 10h1.5a2.5 2.5 0 0 1 0 5H17M9 3c-.8 1 .8 2 0 3M13 3c-.8 1 .8 2 0 3"/>'),
    rent: SVG('<path d="M4 10.5 12 4l8 6.5V20H4z"/><path d="M9.5 20v-5h5v5"/>'),
    fr: SVG('<circle cx="12" cy="9" r="5"/><path d="m9 13.4-1.5 7 4.5-2.4 4.5 2.4-1.5-7"/>'),
    other: SVG('<circle cx="6" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18" cy="12" r="1.3"/>'),
    bolt: SVG('<path d="M13 3 5 13.5h6L10 21l8-10.5h-6z"/>'),
    drop: SVG('<path d="M12 3.5c3.3 4 5.5 7.1 5.5 10a5.5 5.5 0 0 1-11 0c0-2.9 2.2-6 5.5-10z"/>'),
    wifi: SVG('<path d="M4 9.5a12 12 0 0 1 16 0M7 13a7.5 7.5 0 0 1 10 0M10 16.4a3 3 0 0 1 4 0"/><circle cx="12" cy="19.2" r=".8"/>'),
    plus: SVG('<circle cx="12" cy="12" r="8.5"/><path d="M12 8v8M8 12h8"/>'),
    lock: SVG('<rect x="5" y="10.5" width="14" height="9.5" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>'),
    check: SVG('<path d="m5 12.5 4.2 4.2L19 7"/>'),
  };
  const CAT = [['labor', 'เงินเดือน', 's-labor', g => g === 'salary'], ['cogs', 'วัตถุดิบ', 's-cogs', g => g === 'cogs'], ['rent', 'ค่าเช่า น้ำ ไฟ', 's-rent', g => g === 'occupancy'],
    ['fr', 'แฟรนไชส์', 's-fr', g => g === 'franchise'], ['other', 'อื่น ๆ', 's-other', g => !['salary', 'cogs', 'occupancy', 'franchise', 'rev'].includes(g)]];
  const ENTRY = [['5201', 'ค่าเช่าพื้นที่', 'rent'], ['5202', 'ค่าบริการพื้นที่ (CAM)', 'rent'], ['5301', 'ค่าไฟฟ้า', 'bolt'], ['5302', 'ค่าน้ำประปา', 'drop'], ['5303', 'อินเทอร์เน็ต / โทรศัพท์', 'wifi']];
  const curM = () => today().slice(0, 7);
  const shortM = m => new Date(m + '-01T00:00:00').toLocaleDateString('th-TH', { month: 'short' });
  const pct = (a, b) => b ? (a / b * 100).toFixed(1) + '%' : '–';

  /** สถานะ 5 ขั้นของสาขา + สิ่งที่ค้าง */
  function stepsOf(d, B, b) {
    const sv = (d.saved || []).find(x => x.branch_code === b) || {}, closed = sv.status === 'closed';
    if (closed) return { done: 5, todo: [], closed: true };
    const todo = [];
    const s = (d.sales || []).find(x => x.branch_code === b), days = s ? num(s.days) : 0;
    const open = ((branchBy(b) || {}).openDate || '').slice(0, 10), first = open > d.month + '-01' && open.startsWith(d.month) ? Number(open.slice(8)) : 1;
    const last = d.current ? new Date().getDate() - 1 : daysIn(d.month), need = Math.max(0, last - first + 1);
    const salesOk = days >= need; if (!salesOk) todo.push(`ขาดปิดยอด ${need - days} วัน`);
    const payOk = !B.ctx.pay.est; if (!payOk && !d.current) todo.push('เงินเดือนยังไม่ปิดงวด');
    const fin = finFor(d, b), man = sv.manual || {};
    const miss = ENTRY.filter(([c]) => !fin.some(r => r.account_code === c && num(r.amount)) && man[c] === undefined);
    const fixOk = !miss.length; if (!fixOk) todo.push(miss.length === ENTRY.length ? 'ยังไม่กรอกค่าเช่า น้ำ ไฟ' : miss.map(x => x[1].split(' ')[0]).join(' ') + ' ยังไม่กรอก');
    const waiting = (d.finance || []).filter(r => r.branch_code === b && r.state === 'approved').length, unc = (d.unclassified || []).filter(r => r.branch_code === b).length;
    const finOk = !(d.past && waiting) && !unc;
    if (d.past && waiting) todo.push(`ใบเบิกค้างลงบัญชี ${waiting} ใบ`);
    if (unc) todo.push(`ใบเบิกไม่ระบุหมวด ${unc} ใบ`);
    const pend = (d.finance || []).filter(r => r.branch_code === b && r.state === 'pending').length;
    if (pend) todo.push(`รออนุมัติ ${pend} ใบ`);
    return { done: [salesOk, payOk, fixOk, finOk].filter(Boolean).length, todo, closed: false };
  }
  function ring(n) {
    const r = 19, c = 2 * Math.PI * r, full = n >= 5;
    return `<svg class="pnlc-ring" viewBox="0 0 46 46" role="img" aria-label="ทำแล้ว ${n} จาก 5 ขั้น"><circle cx="23" cy="23" r="${r}" fill="none" stroke="var(--sunk)" stroke-width="5"/>` +
      `<circle cx="23" cy="23" r="${r}" fill="none" stroke="var(${full ? '--ok' : '--warn'})" stroke-width="5" stroke-linecap="round" stroke-dasharray="${(c * n / 5).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 23 23)"/>` +
      (full ? `<g transform="translate(14 14)" style="color:var(--ok)">${ICO.check}</g>` : `<text x="23" y="27" text-anchor="middle" font-size="12" fill="currentColor">${n}/5</text>`) + '</svg>';
  }
  function catsOf(lines) { return CAT.map(c => ({ key: c[0], label: c[1], color: c[2], v: lines.filter(l => c[3](l.group)).reduce((a, l) => a + l.amount, 0) })); }
  function monthStrip(d) {
    const cm = curM(), ms = [], addM = (x, n) => { const [y, k] = x.split('-').map(Number); return new Date(Date.UTC(y, k - 1 + n, 1)).toISOString().slice(0, 7); }; for (let i = 5; i >= 0; i--) ms.push(addM(cm, -i));
    const by = {}; (d.history || []).filter(x => x.status === 'closed' && x.totals).forEach(x => { by[x.month] = (by[x.month] || 0) + num(x.totals.profit); });
    return { ms, by, html: `<div class="pnlc-months" role="tablist" aria-label="เลือกเดือน">${ms.map(m => `<button role="tab" aria-selected="${m === d.month}" class="${m === d.month ? 'on' : ''}" data-a="pnlmGo:${m}">${esc(shortM(m))}<small>${m === cm ? 'สะสม' : by[m] !== undefined ? fmt(by[m] / 1000) + 'k' : 'รอปิด'}</small></button>`).join('')}</div>` };
  }
  function cardsView() {
    const m = S.month, d = P.data[m];
    const B = build(m, d), list = B.bs.map(b => ({ b, st: shown(d, B, b), step: stepsOf(d, B, b) }));
    const all = merge(list.map(x => x.st)), t = all.totals, cm = curM();
    const strip = monthStrip(d);
    const spark = strip.ms.map(x => x === m ? t.profit : strip.by[x]), mx = Math.max(1, ...spark.filter(v => v !== undefined).map(Math.abs));
    const allClosed = list.length && list.every(x => x.step.closed);
    const status = allClosed ? 'ปิดเดือนแล้ว' : m === cm ? 'สะสมถึงวันนี้ · ยอดขายยังไม่โอน' : 'รอปิดเดือน';
    let h = strip.html;
    h += `<section class="pnlc-hero"><p class="pnlc-k">${m === cm ? 'กำไรสะสมถึงวันนี้' : 'กำไรสุทธิ'} · ${esc(thMonth(m))} · ทุกสาขา</p>
      <p class="pnlc-big ${t.profit < 0 ? 'neg' : ''}">${fmt(t.profit)} <small>บาท</small></p>
      <p class="pnlc-sub">ขายได้ ${fmt(t.revenue)} · อัตรากำไร ${pct(t.profit, t.revenue)} · ${status}</p>
      <div class="pnlc-spark" aria-hidden="true">${strip.ms.map((x, i) => `<i class="${x === m ? 'on' : ''}${spark[i] !== undefined && spark[i] < 0 ? ' neg' : ''}" style="height:${spark[i] === undefined ? 4 : Math.max(4, Math.abs(spark[i]) / mx * 44)}px"></i>`).join('')}</div></section>`;
    const drift = d.drift || [];
    if (drift.length) h += `<p class="note warn"><b>ตัวเลขเปลี่ยนหลังปิดเดือน:</b> ${drift.map(x => esc(branchName(x.branch_code))).join(', ')} — แตะ "ดูงบเต็ม" ของสาขานั้นเพื่อดูส่วนต่าง</p>`;
    if (!list.length) return h + empty('ยังไม่มีสาขาที่เปิดในเดือนนี้');
    h += list.map(({ b, st, step }) => {
      const T = st.totals, cats = catsOf(st.lines), ct = cats.reduce((a, c) => a + Math.max(0, c.v), 0) || 1, open = P.open === b;
      return `<article class="pnlc-card${open ? ' open' : ''}"><div class="pnlc-tap" data-a="pnlmOpen:${esc(b)}" role="button" tabindex="0" aria-expanded="${open}">
        <div class="pnlc-row">${ring(step.closed ? 5 : step.done)}<div class="pnlc-main"><b>${esc(branchName(b))}</b><span>ขาย ${fmt(T.revenue)} · จ่าย ${fmt(T.cost)}</span></div>
          <div class="pnlc-amt ${T.profit < 0 ? 'neg' : ''}"><b>${fmt(T.profit)}</b><span>${pct(T.profit, T.revenue)}</span></div></div>
        <div class="pnlc-stack" role="img" aria-label="สัดส่วนค่าใช้จ่าย">${cats.filter(c => c.v > 0).map(c => `<span style="width:${(c.v / ct * 100).toFixed(2)}%;background:var(--${c.color})"></span>`).join('')}</div>
        <div class="pnlc-legend">${cats.filter(c => c.v > 0).map(c => `<span><i style="background:var(--${c.color})"></i>${esc(c.label)} ${Math.round(c.v / ct * 100)}%</span>`).join('')}</div>
        ${step.todo.length ? `<div class="pnlc-todo">${step.todo.map(x => `<span>${esc(x)}</span>`).join('')}</div>` : step.closed ? `<div class="pnlc-todo ok"><span>ปิดเดือนแล้ว · ตัวเลขล็อก</span></div>` : ''}
        ${open ? '' : `<p class="pnlc-hint">แตะเพื่อดูรายการ${step.closed ? '' : ' และกรอกค่าเช่า ค่าไฟ'}</p>`}</div>
        ${open ? cardDetail(d, b, st, step) : ''}
      </article>`;
    }).join('');
    if (!allClosed) {
      if (d.past) h += `<button class="btn primary block pnlc-close" data-a="pnlmCloseAll">ปิดเดือน${esc(thMonth(m).split(' ')[0])} ทุกสาขา</button>`;
      h += `<button class="btn block pnlc-entry" data-a="pnlmEntry:">${ICO.plus} กรอกค่าเช่า น้ำ ไฟ รายได้อื่น ทุกสาขา</button>`;
    }
    h += `<div class="actions"><button class="btn sm" data-a="pnlmFull:">ดูงบเต็มทุกสาขา</button><button class="btn sm" data-a="pnlmCsv">ส่งออก CSV</button><button class="btn sm" data-a="pnlmReload">โหลดใหม่</button></div>`;
    return h;
  }
  function cardDetail(d, b, st, step) {
    const src = l => SRC[l.source] || l.source;
    const iconOf = l => l.code === '5301' ? 'bolt' : l.code === '5302' ? 'drop' : l.code === '5303' ? 'wifi' : (CAT.find(c => c[3](l.group)) || ['other'])[0];
    const colorOf = l => (CAT.find(c => c[3](l.group)) || [, , 's-other'])[2];
    const missing = !step.closed ? ENTRY.filter(([c]) => !st.lines.some(l => l.code === c)) : [];
    const rows = st.lines.filter(l => l.group !== 'rev').sort((a, c) => c.amount - a.amount).map(l =>
      `<li><span class="pnlc-ic" style="--c:var(--${colorOf(l)})">${ICO[iconOf(l)]}</span><span class="pnlc-it"><b>${esc(l.label.split(' × ')[0])}</b><em>${esc(src(l))}</em></span><span class="pnlc-v">${fmt(l.amount)}</span></li>`).join('');
    const miss = missing.map(([c, label, ic]) => `<li class="miss" data-a="pnlmEntry:${esc(b)}"><span class="pnlc-ic" style="--c:var(--warn)">${ICO[ic]}</span><span class="pnlc-it"><b>${esc(label)}</b><em>ยังไม่กรอก · แตะเพื่อกรอก</em></span><span class="pnlc-v">–</span></li>`).join('');
    const rev = st.lines.filter(l => l.group === 'rev').map(l => `<li><span class="pnlc-ic" style="--c:var(--s-profit)">${ICO.plus}</span><span class="pnlc-it"><b>${esc(l.label)}</b><em>${esc(src(l))}</em></span><span class="pnlc-v">${fmt(l.amount)}</span></li>`).join('');
    return `<div class="pnlc-detail"><p class="pnlc-h">รายรับ</p><ul>${rev || '<li class="muted">ยังไม่มียอดขาย</li>'}</ul><p class="pnlc-h">รายจ่าย</p><ul>${miss}${rows}</ul>
      <div class="pnlc-acts">${step.closed ? `<button class="btn" data-a="pnlmReopenB:${esc(b)}">เปิดเดือนเพื่อแก้ไข</button>` : `<button class="btn primary" data-a="pnlmEntry:${esc(b)}">${ICO.plus} กรอก / แก้ ค่าเช่า น้ำ ไฟ</button>`}<button class="btn" data-a="pnlmFull:${esc(b)}">ดูงบเต็ม</button></div></div>`;
  }
  function view() {
    const m = S.month, d = P.data[m];
    if (!tok()) return empty('ต้องเข้าสู่ระบบก่อน');
    if (!d) { load(m); return P.err[m] ? `<p class="note warn">${esc(P.err[m])}</p><div class="actions"><button class="btn" data-a="pnlmReload">ลองใหม่</button></div>` : '<div class="pnlc-skel"><i></i><i></i><i></i></div><p class="note">กำลังรวมข้อมูลจาก HR · สต็อก · Finance · ปิดยอดรายวัน…</p>'; }
    return P.full ? detailView() : cardsView();
  }

  /* ---------- หน้ากรอก (sheet) ---------- */
  function openEntry(only) {
    const m = S.month, d = P.data[m]; if (!d) return;
    const B = build(m, d);
    const bs = B.bs.filter(b => (only ? b === only : true) && ((d.saved || []).find(x => x.branch_code === b) || {}).status !== 'closed');
    if (!bs.length) return toast('เดือนนี้ปิดแล้ว — เปิดเดือนก่อนจึงแก้ได้');
    const sec = b => {
      const sv = (d.saved || []).find(x => x.branch_code === b) || {}, mine = sv.manual || {};
      const prev = ((d.prev_manual || []).find(x => x.branch_code === b) || {}).manual || {}, fin = finFor(d, b);
      const rows = ENTRY.map(([c, label, ic]) => {
        const f = fin.filter(r => r.account_code === c).reduce((a, r) => a + num(r.amount), 0);
        if (f) return `<li class="lock"><span class="pnlc-ic" style="--c:var(--s-rent)">${ICO[ic]}</span><span class="pnlc-it"><b>${esc(label)}</b><em>${ICO.lock} จากใบเบิก Finance</em></span><span class="pnlc-v">${fmt(f)}</span></li>`;
        const v = mine[c] !== undefined ? mine[c] : '';
        return `<li><span class="pnlc-ic" style="--c:var(--s-rent)">${ICO[ic]}</span><label class="pnlc-it" for="pe-${esc(b)}-${c}"><b>${esc(label)}</b>${prev[c] !== undefined ? `<button type="button" class="pnlc-prev" data-prev="${esc(b)}:${c}:${num(prev[c])}">เดือนก่อน ${fmt(prev[c])} · ใช้ค่านี้</button>` : '<em>ยังไม่เคยกรอก</em>'}</label>
          <span class="pnlc-money"><input id="pe-${esc(b)}-${c}" class="pnlc-in" data-b="${esc(b)}" data-k="${c}" type="text" inputmode="decimal" autocomplete="off" placeholder="0" value="${v === '' ? '' : esc(fmt(v))}"></span></li>`;
      }).join('');
      const other = num(sv.other_income);
      return `<section class="pnlc-sec" data-sec="${esc(b)}"><header><b>${esc(branchName(b))}</b><span>รวม <b data-sum="${esc(b)}">0</b> บาท</span></header><ul>${rows}
        <li><span class="pnlc-ic" style="--c:var(--s-profit)">${ICO.plus}</span><label class="pnlc-it" for="pe-${esc(b)}-other"><b>รายได้อื่น</b><em>บวกเข้ารายรับ เช่น ค่าเช่าช่วง ดอกเบี้ย</em></label><span class="pnlc-money"><input id="pe-${esc(b)}-other" class="pnlc-in" data-b="${esc(b)}" data-k="other" type="text" inputmode="decimal" autocomplete="off" placeholder="0" value="${other ? esc(fmt(other)) : ''}"></span></li></ul></section>`;
    };
    const sh = openSheet(`<div class="pnlc-sheet"><div class="pnlc-sh-head"><div><b>ค่าเช่า น้ำ ไฟ · ${esc(thMonth(m))}</b><span>กรอกยอดทั้งเดือน · ช่องที่มีใบเบิกแล้วระบบใส่ให้</span></div><button class="btn sm" data-x="close" aria-label="ปิด">ปิด</button></div>
      <div class="pnlc-sh-body">${bs.map(sec).join('')}</div>
      <div class="pnlc-sh-foot"><button class="btn" data-x="prev">ใช้ค่าเดือนก่อน</button><button class="btn primary" data-x="save">บันทึก</button></div><p class="err" id="pnlc-err" role="alert"></p></div>`);
    const parse = v => { const n = Number(String(v).replace(/[,\s฿]/g, '')); return Number.isFinite(n) && n >= 0 ? r2(n) : NaN; };
    const sums = () => bs.forEach(b => { let t = 0; sh.querySelectorAll(`.pnlc-in[data-b="${b}"]`).forEach(i => { if (i.dataset.k !== 'other') { const n = parse(i.value || 0); if (!isNaN(n)) t += n; } }); finFor(d, b).filter(r => ENTRY.some(e => e[0] === r.account_code)).forEach(r => { t += num(r.amount); }); const el = sh.querySelector(`[data-sum="${b}"]`); if (el) el.textContent = fmt(t); });
    sh.addEventListener('input', e => { if (e.target.classList.contains('pnlc-in')) { e.target.classList.toggle('bad', isNaN(parse(e.target.value || 0))); sums(); } });
    sh.addEventListener('focusout', e => { const i = e.target; if (i.classList && i.classList.contains('pnlc-in') && i.value.trim()) { const n = parse(i.value); if (!isNaN(n)) i.value = fmt(n); } });
    sh.addEventListener('click', async e => {
      const pv = e.target.closest('[data-prev]');
      if (pv) { const [b, c, v] = pv.dataset.prev.split(':'); const i = sh.querySelector(`.pnlc-in[data-b="${b}"][data-k="${c}"]`); if (i) { i.value = fmt(v); i.classList.remove('bad'); sums(); } return; }
      const x = e.target.closest('[data-x]'); if (!x) return;
      if (x.dataset.x === 'close') return closeSheet();
      if (x.dataset.x === 'prev') { sh.querySelectorAll('[data-prev]').forEach(p => { const [b, c, v] = p.dataset.prev.split(':'); const i = sh.querySelector(`.pnlc-in[data-b="${b}"][data-k="${c}"]`); if (i && !i.value.trim()) i.value = fmt(v); }); sums(); return; }
      if (x.dataset.x === 'save') {
        const err = sh.querySelector('#pnlc-err'); err.textContent = '';
        const bad = [...sh.querySelectorAll('.pnlc-in')].filter(i => i.value.trim() && isNaN(parse(i.value)));
        if (bad.length) { err.textContent = 'ตัวเลขไม่ถูกต้อง ' + bad.length + ' ช่อง (ใส่ได้เฉพาะตัวเลข)'; bad[0].focus(); return; }
        try {
          await busy(x, async () => {
            for (const b of bs) {
              const manual = {}; let other = 0;
              sh.querySelectorAll(`.pnlc-in[data-b="${b}"]`).forEach(i => { const v = i.value.trim(); if (i.dataset.k === 'other') other = v ? parse(v) : 0; else if (v) manual[i.dataset.k] = parse(v); });
              await call('POST', { action: 'pnl.save', month: m, branch_code: b, manual, other_income: other });
            }
          });
          closeSheet(); toast('บันทึกแล้ว'); load(m, true);
        } catch (er) { err.textContent = er.message; }
      }
    });
    sums();
  }
  async function closeAll(btn) {
    const m = S.month;
    P.data[m] = await call('GET', { action: 'pnl-month', month: m });
    const d = P.data[m], B = build(m, d);
    if (B.ctx.pay.est) { App.render(); return toast('งวดเงินเดือนเดือนนี้ยังไม่ปิด — ให้ HR ปิดงวดก่อน'); }
    const bs = B.bs.filter(b => ((d.saved || []).find(x => x.branch_code === b) || {}).status !== 'closed');
    if (!bs.length) return toast('ปิดครบทุกสาขาแล้ว');
    const todo = bs.map(b => [b, stepsOf(d, B, b).todo]).filter(x => x[1].length);
    const profit = bs.reduce((a, b) => a + B.st[b].totals.profit, 0);
    return armed(btn, async () => {
      const fail = [];
      await busy(btn, async () => {
        for (const b of bs) {
          const s = B.st[b];
          try { await call('POST', { action: 'pnl.close', month: m, branch_code: b, snapshot: { lines: s.lines, finance_deduct: s.finDeduct, sales: { store_gross: s.rv.store_gross, delivery_gross: s.rv.delivery_gross } } }); }
          catch (e) { fail.push(branchName(b) + ': ' + e.message); }
        }
      }, 'กำลังปิดเดือน…');
      toast(fail.length ? 'ปิดไม่สำเร็จ ' + fail.join(' · ') : 'ปิดเดือนแล้ว ยอดขายโอนเข้างบและล็อกตัวเลข'); load(m, true);
    }, todo.length ? `ยังค้าง ${todo.length} สาขา — แตะอีกครั้งเพื่อปิดเลย (กำไร ${fmt(profit)})` : `ยืนยันปิด ${bs.length} สาขา · กำไร ${fmt(profit)} บาท`);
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
    pnlmOpen: b => { P.open = P.open === b ? null : b; App.render(); },
    pnlmEntry: b => openEntry(b || ''),
    pnlmFull: b => { P.full = true; if (typeof setBranch === 'function') setBranch(b || ''); else S.branch = b || ''; App.render(); },
    pnlmCards: () => { P.full = false; App.render(); },
    pnlmCloseAll: (a, btn) => closeAll(btn).catch(e => toast(e.message)),
    pnlmReopenB: (b, btn) => { if (typeof setBranch === 'function') setBranch(b); else S.branch = b; return reopen(btn).catch(e => toast(e.message)); },
    pnlmBr: c => { if (typeof setBranch === 'function') setBranch(c); else S.branch = c; App.render(); },
  });

  document.addEventListener('keydown', e => { const t = e.target; if ((e.key === 'Enter' || e.key === ' ') && t.classList && t.classList.contains('pnlc-tap')) { e.preventDefault(); t.click(); } });
  // เมนูย่อยใหม่ใต้ Accounting (สิทธิ์ pnl = Owner)
  const acct = (typeof MODS !== 'undefined' ? MODS : []).find(x => x.key === 'acct');
  if (acct && Array.isArray(acct.subs) && !acct.subs.some(x => x.key === 'pnlm'))
    acct.subs.push({ key: 'pnlm', label: 'Monthly P&L', perm: ['pnl'], month: true, view });
  // หน้าปิดยอดรายวัน: บอกให้รู้ว่ายอดสะสมรอโอนเข้ากำไรขาดทุนตอนปิดเดือน
  const ds = acct && Array.isArray(acct.subs) ? acct.subs.find(x => x.key === 'sales') : null;
  if (ds && !ds.__pnlm) { const v0 = ds.view; ds.view = function () { return v0.apply(this, arguments) + '<p class="note">ยอดของเดือนนี้สะสมไว้ก่อน จะโอนเข้า <b>กำไรขาดทุนรายเดือน</b> เมื่อ Owner ปิดเดือน · แก้ยอดหลังปิดเดือน ระบบจะแจ้งส่วนต่างให้ Owner เห็น</p>'; }; ds.__pnlm = 1; }
  window.PNLM = { build, statement, totals, merge, P, stepsOf, openEntry };   // ให้ชุดทดสอบเรียกได้
})();
