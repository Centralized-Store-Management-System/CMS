/* Accounting › YTD P&L — กำไรขาดทุนสะสมทั้งปี (14 ธ.ค. 2569 · เจ้าของร้าน: "ไม่มี Dashboard P&L YTD หรอ" → หน้าใหม่แยกใน Accounting)
 * ใช้สูตรเดียวกับ Monthly P&L ทุกบาท: ดึง pnl-month ทีละเดือนแล้วคำนวณด้วย window.PNLM (build · shown) — ไม่มีสูตรซ้ำ
 *   เดือนที่ปิดแล้ว = snapshot ที่ล็อกไว้ · ยังไม่ปิด = คิดสด (เดือนนี้ = อนุมัติแล้ว + ลงบัญชีแล้ว · เดือนก่อน = ลงบัญชีแล้ว)
 *   ประมาณการ (ยังไม่เข้า Finance) ไม่รวมในยอด แสดงแยก
 * Owner เท่านั้น (สิทธิ์ pnl · เซิร์ฟเวอร์ pnl-month เช็ก Owner อีกชั้น) */
(function () {
  'use strict';
  if (!document.querySelector('link[href*="css/pnl-ytd.css"]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'css/pnl-ytd.css?v=1.0.0'; document.head.appendChild(l); }
  const Y = { year: Number(String(new Date().toISOString()).slice(0, 4)), unit: '*', data: {}, err: '', busy: false, done: 0, of: 0 };
  const curM = () => { const d = new Date(Date.now() + 7 * 3600e3); return d.toISOString().slice(0, 7); };
  const monthsOf = y => { const c = curM(), out = []; for (let i = 1; i <= 12; i++) { const m = y + '-' + String(i).padStart(2, '0'); if (m <= c) out.push(m); } return out; };
  const shortM = m => new Date(m + '-01T00:00:00').toLocaleDateString('th-TH', { month: 'short' });
  const pct = (a, b) => b ? Math.round(a / b * 1000) / 10 : null;
  const COST_KEYS = ['salary', 'occupancy', 'cogs', 'franchise', 'selling', 'operating', 'amort', 'bo'];

  /** โหลดทุกเดือนของปี (ทีละ 3 เดือนพร้อมกัน) */
  async function load(force) {
    const P = window.PNLM; if (!P || !P.call) { Y.err = 'ยังโหลดหน้า Monthly P&L ไม่เสร็จ'; return; }
    const ms = monthsOf(Y.year).filter(m => force || !Y.data[m]);
    if (!ms.length || Y.busy) return;
    Y.busy = true; Y.err = ''; Y.done = 0; Y.of = ms.length; rerender();
    try {
      for (let i = 0; i < ms.length; i += 3) {
        await Promise.all(ms.slice(i, i + 3).map(m => P.call('GET', { action: 'pnl-month', month: m }).then(d => { Y.data[m] = d; if (P.P) P.P.data[m] = d; Y.done++; rerender(); })));
      }
    } catch (e) { Y.err = e.message; }
    finally { Y.busy = false; rerender(); }
  }
  const rerender = () => { if (S.route && S.route.sub === 'pnlytd') App.render(); };

  /** สรุปหนึ่งเดือน: ต่อหน่วย (สาขา / Back Office) ด้วยสูตรของ Monthly P&L */
  function monthSum(m) {
    const d = Y.data[m]; if (!d) return null;
    const P = window.PNLM, B = P.build(m, d);
    const units = [...B.bs, ...(B.hasBO ? [''] : [])];
    const by = {};
    units.forEach(u => {
      const s = P.shown(d, B, u); if (!s) return;
      const grp = {}; COST_KEYS.forEach(k => { grp[k] = 0; });
      let rev = 0, est = 0;
      (s.lines || []).forEach(l => { if (l.est) { est += l.amount; return; } if (l.group === 'rev') rev += l.amount; else grp[l.group] = (grp[l.group] || 0) + l.amount; });
      by[u] = { unit: u, closed: !!s.closed, revenue: r2(rev), cost: r2(COST_KEYS.reduce((a, k) => a + grp[k], 0)), groups: grp, est: r2(est) };
      by[u].profit = r2(by[u].revenue - by[u].cost);
    });
    return { month: m, units: by, closed: units.length > 0 && units.every(u => by[u] && by[u].closed) };
  }
  /** รวมตามหน่วยที่เลือก (* = ทั้งบริษัท = สาขารวม − Back Office) */
  function pick(ms, unit) {
    return ms.map(x => {
      const us = Object.values(x.units).filter(u => unit === '*' || u.unit === unit);
      const g = {}; COST_KEYS.forEach(k => { g[k] = r2(us.reduce((a, u) => a + (u.groups[k] || 0), 0)); });
      const revenue = r2(us.reduce((a, u) => a + u.revenue, 0)), cost = r2(us.reduce((a, u) => a + u.cost, 0));
      return { month: x.month, closed: x.closed, revenue, cost, profit: r2(revenue - cost), est: r2(us.reduce((a, u) => a + u.est, 0)), groups: g };
    });
  }
  function calc() {
    const ms = monthsOf(Y.year).map(monthSum).filter(Boolean);
    const rows = pick(ms, Y.unit);
    let cum = 0; rows.forEach(r => { cum = r2(cum + r.profit); r.cum = cum; });
    const sum = k => r2(rows.reduce((a, r) => a + r[k], 0));
    const tot = { revenue: sum('revenue'), cost: sum('cost'), profit: sum('profit'), est: sum('est'), groups: {} };
    COST_KEYS.forEach(k => { tot.groups[k] = r2(rows.reduce((a, r) => a + r.groups[k], 0)); });
    const units = {};
    ms.forEach(x => Object.values(x.units).forEach(u => { const t = units[u.unit] = units[u.unit] || { unit: u.unit, revenue: 0, cost: 0, profit: 0 }; t.revenue = r2(t.revenue + u.revenue); t.cost = r2(t.cost + u.cost); t.profit = r2(t.profit + u.profit); }));
    return { rows, tot, units: Object.values(units).sort((a, b) => (a.unit === '') - (b.unit === '') || a.unit.localeCompare(b.unit)), closedN: ms.filter(x => x.closed).length, n: ms.length };
  }

  /* ---------- หน้าจอ ---------- */
  function chart(rows) {
    if (!rows.length) return '';
    const W = 640, H = 210, pad = 28, max = Math.max(1, ...rows.map(r => Math.max(r.revenue, r.cost))), cmin = Math.min(0, ...rows.map(r => r.cum)), cmax = Math.max(1, ...rows.map(r => r.cum));
    const bw = (W - pad * 2) / rows.length, y = v => H - pad - v / max * (H - pad * 2), yc = v => H - pad - (v - cmin) / ((cmax - cmin) || 1) * (H - pad * 2);
    const bars = rows.map((r, i) => { const x = pad + i * bw; return `<rect class="yt-rev" x="${x + bw * .14}" y="${y(r.revenue)}" width="${bw * .34}" height="${H - pad - y(r.revenue)}" rx="3"><title>${shortM(r.month)} รายรับ ${fmt(r.revenue)}</title></rect>
      <rect class="yt-cost" x="${x + bw * .52}" y="${y(r.cost)}" width="${bw * .34}" height="${H - pad - y(r.cost)}" rx="3"><title>${shortM(r.month)} ค่าใช้จ่าย ${fmt(r.cost)}</title></rect>
      <text x="${x + bw / 2}" y="${H - 8}" text-anchor="middle">${shortM(r.month)}</text>`; }).join('');
    const line = rows.map((r, i) => `${pad + i * bw + bw / 2},${yc(r.cum)}`).join(' ');
    return `<svg class="yt-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="รายรับ ค่าใช้จ่าย และกำไรสะสมรายเดือน">${bars}
      <polyline class="yt-cum" points="${line}" fill="none"/>${rows.map((r, i) => `<circle class="yt-cum-dot" cx="${pad + i * bw + bw / 2}" cy="${yc(r.cum)}" r="3.5"><title>กำไรสะสม ${fmt(r.cum)}</title></circle>`).join('')}</svg>
      <p class="yt-legend"><span><i class="yt-rev"></i>รายรับ</span><span><i class="yt-cost"></i>ค่าใช้จ่าย</span><span><i class="yt-cum"></i>กำไรสะสม</span></p>`;
  }
  function view() {
    if (!S.token) return empty('ต้องเข้าสู่ระบบก่อน');
    const ms = monthsOf(Y.year), missing = ms.filter(m => !Y.data[m]);
    if (missing.length && !Y.busy && !Y.err) setTimeout(() => load(), 0);
    const years = [Y.year - 1, Y.year, ...(Y.year < Number(curM().slice(0, 4)) ? [Y.year + 1] : [])].filter((v, i, a) => a.indexOf(v) === i && v <= Number(curM().slice(0, 4)));
    let h = `<div class="yt-top"><div class="ci-seg" role="tablist" aria-label="ปี">${years.map(y => `<button role="tab" aria-selected="${y === Y.year}" class="${y === Y.year ? 'on' : ''}" data-a="ytY:${y}">${y + 543}</button>`).join('')}</div>
      <button class="btn sm" data-a="ytReload"${Y.busy ? ' disabled' : ''}>โหลดใหม่</button></div>`;
    if (Y.err) h += `<p class="note warn">${esc(Y.err)}</p>`;
    if (Y.busy || missing.length) return h + `<div class="pnlc-skel"><i></i><i></i><i></i></div><p class="note">กำลังรวมกำไรขาดทุน ${Y.done}/${Y.of || missing.length} เดือน…</p>`;
    const c = calc(), units = c.units.map(u => u.unit);
    h += `<div class="ci-seg yt-units" role="tablist" aria-label="หน่วย"><button class="${Y.unit === '*' ? 'on' : ''}" data-a="ytU:*">ทั้งบริษัท</button>${units.map(u => `<button class="${Y.unit === u ? 'on' : ''}" data-a="ytU:${u || '_'}">${esc(u ? branchName(u) : 'Back Office')}</button>`).join('')}</div>`;
    const t = c.tot, mg = pct(t.profit, t.revenue);
    h += `<section class="yt-hero ${t.profit >= 0 ? 'pos' : 'neg'}"><div><p class="ci-k">กำไร${t.profit >= 0 ? '' : 'ขาดทุน'}สะสม ${esc(Y.unit === '*' ? 'ทั้งบริษัท' : Y.unit ? branchName(Y.unit) : 'Back Office')} · ม.ค.–${shortM(c.rows.length ? c.rows[c.rows.length - 1].month : Y.year + '-01')} ${Y.year + 543}</p>
        <p class="ci-big">${fmt(t.profit)} <small>บาท</small></p><p class="ci-sub">${mg != null ? `อัตรากำไร ${mg}% · ` : ''}ปิดงบแล้ว ${c.closedN}/${c.n} เดือน${Y.unit === '*' ? ' · กำไรบริษัท = กำไรสาขารวม − Back Office' : ''}</p></div>
      <div class="yt-kpis"><div><span>รายรับ</span><b>${fmt(t.revenue)}</b></div><div><span>ค่าใช้จ่าย</span><b>${fmt(t.cost)}</b></div>${t.est ? `<div class="est"><span>ประมาณการที่ยังไม่เข้า Finance (ไม่รวม)</span><b>${fmt(t.est)}</b></div>` : ''}</div></section>`;
    h += `<section class="ci-card"><p class="ci-h">รายเดือน</p>${chart(c.rows)}</section>`;
    // ตารางตามหมวด × เดือน
    const secName = k => ((window.PNLM.SEC || []).find(s => s[0] === k) || [k, k])[1];
    const gRows = COST_KEYS.filter(k => t.groups[k]);
    h += `<section class="ci-card"><p class="ci-h">กำไรขาดทุนตามหมวด</p><div class="yt-scroll"><table class="yt-tbl"><thead><tr><th>รายการ</th>${c.rows.map(r => `<th>${shortM(r.month)}${r.closed ? ' <span title="ปิดงบแล้ว">🔒</span>' : ''}</th>`).join('')}<th>รวม YTD</th><th>% รายรับ</th></tr></thead><tbody>
      <tr class="rev"><td>รายรับ</td>${c.rows.map(r => `<td>${fmt(r.revenue)}</td>`).join('')}<td><b>${fmt(t.revenue)}</b></td><td>100%</td></tr>
      ${gRows.map(k => `<tr><td>${esc(secName(k))}</td>${c.rows.map(r => `<td>${r.groups[k] ? fmt(r.groups[k]) : '–'}</td>`).join('')}<td><b>${fmt(t.groups[k])}</b></td><td>${pct(t.groups[k], t.revenue) ?? '–'}${t.revenue ? '%' : ''}</td></tr>`).join('')}
      <tr class="tot"><td>ค่าใช้จ่ายรวม</td>${c.rows.map(r => `<td>${fmt(r.cost)}</td>`).join('')}<td><b>${fmt(t.cost)}</b></td><td>${pct(t.cost, t.revenue) ?? '–'}${t.revenue ? '%' : ''}</td></tr>
      <tr class="pf"><td>กำไร (ขาดทุน)</td>${c.rows.map(r => `<td class="${r.profit >= 0 ? 'pos' : 'neg'}">${fmt(r.profit)}</td>`).join('')}<td class="${t.profit >= 0 ? 'pos' : 'neg'}"><b>${fmt(t.profit)}</b></td><td>${mg ?? '–'}${mg != null ? '%' : ''}</td></tr>
      <tr class="cum"><td>กำไรสะสม</td>${c.rows.map(r => `<td class="${r.cum >= 0 ? 'pos' : 'neg'}">${fmt(r.cum)}</td>`).join('')}<td></td><td></td></tr>
    </tbody></table></div></section>`;
    if (Y.unit === '*' && c.units.length) h += `<section class="ci-card"><p class="ci-h">สาขา และ Back Office (สะสมทั้งปี)</p><div class="yt-scroll"><table class="yt-tbl"><thead><tr><th>หน่วย</th><th>รายรับ</th><th>ค่าใช้จ่าย</th><th>กำไร (ขาดทุน)</th><th>อัตรากำไร</th></tr></thead><tbody>
      ${c.units.map(u => `<tr${u.unit === '' ? ' class="bo"' : ''}><td>${esc(u.unit ? branchName(u.unit) : 'Back Office · ต้นทุนบริษัท')}</td><td>${fmt(u.revenue)}</td><td>${fmt(u.cost)}</td><td class="${u.profit >= 0 ? 'pos' : 'neg'}">${fmt(u.profit)}</td><td>${u.unit && u.revenue ? pct(u.profit, u.revenue) + '%' : '–'}</td></tr>`).join('')}
      <tr class="tot"><td>ทั้งบริษัท</td><td>${fmt(t.revenue)}</td><td>${fmt(t.cost)}</td><td class="${t.profit >= 0 ? 'pos' : 'neg'}">${fmt(t.profit)}</td><td>${mg ?? '–'}${mg != null ? '%' : ''}</td></tr></tbody></table></div></section>`;
    h += `<p class="note">ใช้สูตรเดียวกับ Monthly P&L · เดือนที่ปิดงบแล้ว (🔒) ใช้ตัวเลขที่ล็อกไว้ · เดือนอื่นคิดจากรายการที่ลงบัญชีแล้ว (เดือนนี้รวมที่อนุมัติแล้ว) · ประมาณการที่ยังไม่เข้า Finance ไม่รวมในยอด</p>`;
    return h;
  }
  Object.assign(ACT, {
    ytY: y => { Y.year = Number(y) || Y.year; App.render(); },
    ytU: u => { Y.unit = u === '_' ? '' : u; App.render(); },
    ytReload: () => { Y.data = {}; load(true); },
  });
  function report() {
    const c = calc(); if (!c.rows.length) throw new Error('รอโหลดข้อมูลให้เสร็จก่อน');
    const secName = k => ((window.PNLM.SEC || []).find(s => s[0] === k) || [k, k])[1];
    const cols = [{ h: 'รายการ', w: 30 }, ...c.rows.map(r => ({ h: shortM(r.month), w: 11, t: 'money' })), { h: 'รวม YTD', w: 13, t: 'money' }];
    const line = (name, f, tot) => [name, ...c.rows.map(f), tot];
    return {
      key: 'PLYTD', title: 'กำไรขาดทุนสะสม ' + (Y.year + 543), landscape: true, branch: Y.unit === '*' ? 'ทั้งบริษัท' : Y.unit ? branchName(Y.unit) : 'Back Office',
      kpis: [['รายรับ', fmt(c.tot.revenue)], ['ค่าใช้จ่าย', fmt(c.tot.cost)], ['กำไร (ขาดทุน)', fmt(c.tot.profit)], ['ปิดงบแล้ว', c.closedN + '/' + c.n + ' เดือน']],
      sheets: [
        { name: 'ตามหมวด', heading: 'กำไรขาดทุนรายเดือนตามหมวด', cols, rows: [line('รายรับ', r => r.revenue, c.tot.revenue), ...COST_KEYS.filter(k => c.tot.groups[k]).map(k => line(secName(k), r => r.groups[k], c.tot.groups[k])),
          line('ค่าใช้จ่ายรวม', r => r.cost, c.tot.cost), line('กำไร (ขาดทุน)', r => r.profit, c.tot.profit), line('กำไรสะสม', r => r.cum, '')] },
        { name: 'สาขาและ Back Office', heading: 'สะสมทั้งปีตามหน่วย', cols: [{ h: 'หน่วย', w: 30 }, { h: 'รายรับ', w: 14, t: 'money' }, { h: 'ค่าใช้จ่าย', w: 14, t: 'money' }, { h: 'กำไร (ขาดทุน)', w: 14, t: 'money' }],
          rows: c.units.map(u => [u.unit ? branchName(u.unit) : 'Back Office', u.revenue, u.cost, u.profit]) },
      ],
      note: 'สูตรเดียวกับ Monthly P&L · เดือนที่ปิดงบแล้วใช้ตัวเลขที่ล็อกไว้ · ประมาณการที่ยังไม่เข้า Finance ไม่รวม',
    };
  }
  function regExport() { if (window.ReportExport && window.ReportExport.R && !window.ReportExport.R['acct/pnlytd']) window.ReportExport.R['acct/pnlytd'] = report; }
  regExport(); window.addEventListener('load', regExport);
  // เมนูย่อยใต้ Accounting ต่อจาก Monthly P&L (สิทธิ์ pnl = Owner)
  const acct = (typeof MODS !== 'undefined' ? MODS : []).find(x => x.key === 'acct');
  if (acct && Array.isArray(acct.subs) && !acct.subs.some(x => x.key === 'pnlytd')) {
    const i = acct.subs.findIndex(x => x.key === 'pnlm');
    acct.subs.splice(i >= 0 ? i + 1 : acct.subs.length, 0, { key: 'pnlytd', label: 'YTD P&L', perm: ['pnl'], view });
  }
  window.PNLYTD = { Y, calc, monthSum, pick, view, report };   // ให้ชุดทดสอบเรียกได้
})();
