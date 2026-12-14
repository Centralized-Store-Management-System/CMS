/* Cost Insights ส่วนเติม (14 ธ.ค. 2569 · เจ้าของร้าน: "ไม่วิเคราะห์เพิ่มเติมเหรอว่าควรเพิ่มอะไรอีก ออกแบบมาได้เลย")
 * ตัวเลขทั้งหมดคำนวณที่ finance-api (insights-plus.ts) จากข้อมูลจริงของบริษัท — หน้านี้แค่แสดง
 *   top    : เดือนนี้จะจบที่เท่าไร (จ่ายแล้ว + รออนุมัติ + บิลประจำที่ยังไม่ออก + ประมาณการเงินเดือน/วัตถุดิบ) + ค้างจ่ายผู้ขาย
 *   mid    : ต้นทุนต่อแก้ว + จุดคุ้มทุนรายสาขา + ทั้งบริษัท (รวม Back Office)
 *   follow : การ์ด AI ใบที่ 4 — ติดตามผลคำแนะนำเดือนก่อน
 *   bottom : ความครบของข้อมูล + ลิงก์ไปแก้
 * ไฟล์ใหม่ — cost-insights.js เรียกผ่าน window.COSTI_PLUS (ถ้าไม่โหลดไฟล์นี้ หน้าเดิมยังทำงานปกติ) */
(function () {
  'use strict';
  if (!document.querySelector('link[href*="css/cost-insights-plus.css"]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'css/cost-insights-plus.css?v=1.0.0'; document.head.appendChild(l); }
  const f2 = v => (Number(v) || 0).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });   // บาท/แก้ว
  const r0 = v => Math.round(Number(v) || 0);
  const pct = (a, b) => (b ? Math.max(0, Math.min(100, a / b * 100)) : 0).toFixed(1);
  const KIND = { actual: ['ยืนยันแล้ว', 'k-act'], pending: ['รออนุมัติ', 'k-pen'], recurring: ['บิลประจำ', 'k-rec'], estimate: ['ประมาณ', 'k-est'] };
  const thDateTime = typeof window.thDateTime === 'function' ? window.thDateTime : (v => new Date(v).toLocaleString('th-TH', { day: 'numeric', month: 'short', year: '2-digit', hour: '2-digit', minute: '2-digit' }));
  const brName = k => (typeof branchName === 'function' ? branchName(k) : k);

  /** เดือนนี้จะจบที่เท่าไร */
  function top(d) {
    const p = d.plus && d.plus.projection; if (!p) return '';
    const est = r0(p.total - p.sure), diffCls = p.diff > 0 ? 'neg' : 'pos';
    return `<section class="ci-card cip-proj"><div class="cip-ph"><div><p class="ci-k">${esc(thMonth(p.month))} น่าจะจบที่ประมาณ</p>
        <p class="ci-big">${fmt(p.total)} <small>บาท</small></p>
        <p class="ci-sub">ยืนยันแล้ว/อยู่ในระบบ ${fmt(p.sure)}${est > 0 ? ` · ประมาณเพิ่ม ${fmt(est)}` : ''}${p.base ? ` · เทียบค่ากลางของบริษัท ${fmt(p.base)} <b class="${diffCls}">${p.diff > 0 ? '+' : ''}${fmt(p.diff)} (${p.pct > 0 ? '+' : ''}${p.pct}%)</b>` : ''}</p></div></div>
      <div class="cip-seg" role="img" aria-label="สัดส่วนค่าใช้จ่ายเดือนนี้">${p.lines.filter(l => l.amount > 0).map(l => `<i class="${KIND[l.kind][1]}" style="width:${pct(l.amount, p.total)}%" title="${esc(l.label)} ${fmt(l.amount)}"></i>`).join('')}</div>
      <ul class="cip-lines">${p.lines.map(l => `<li><span class="cip-k ${KIND[l.kind][1]}">${KIND[l.kind][0]}</span><span>${esc(l.label)}</span><b>${fmt(l.amount)}</b></li>`).join('')}</ul>
      ${p.ap && p.ap.n ? `<p class="cip-ap">ค้างจ่ายผู้ขาย ${p.ap.n} ใบ <b>${fmt(p.ap.amount)}</b> บาท — เงินสดที่ต้องเตรียม (ลงเป็นค่าใช้จ่ายแล้ว ไม่ได้นับซ้ำ) <a href="#fin/expflow">ดูค้างจ่าย</a></p>` : ''}
    </section>`;
  }

  /** ต้นทุนต่อแก้ว + จุดคุ้มทุน */
  function branchTile(b) {
    if (!b.ready) return `<div class="cip-br off"><b>${esc(brName(b.key))}</b><p class="muted">${esc(b.reason)}</p></div>`;
    const safe = b.margin_pct != null && b.margin_pct >= 0, scale = Math.max(b.sales_day, b.be_day || 0) * 1.15 || 1;
    const parts = [['material', 'วัตถุดิบ'], ['labor', 'ค่าแรง'], ['place', 'สถานที่'], ['franchise', 'แฟรนไชส์'], ['other', 'อื่น ๆ']].filter(([k]) => b.per_cup[k] > 0);
    const profitCup = b.ticket && b.cost_per_cup != null ? b.ticket - b.cost_per_cup : null;
    return `<div class="cip-br"><div class="cip-bh"><b>${esc(brName(b.key))}</b><span>${esc(thMonth(b.month))} · ปิดยอด ${b.days}/${b.days_in} วัน</span></div>
      ${b.be_day != null ? `<div class="cip-gauge" role="img" aria-label="ยอดขายต่อวันเทียบจุดคุ้มทุน">
          <div class="cip-track"><i class="${safe ? 'ok' : 'bad'}" style="width:${pct(b.sales_day, scale)}%"></i><em style="left:${pct(b.be_day, scale)}%"></em></div>
          <p><span>ขายได้เฉลี่ย <b>${fmt(b.sales_day)}</b> บาท/วัน${b.cups_day ? ` (${fmt(b.cups_day)} แก้ว)` : ''}</span><span>จุดคุ้มทุน <b>${fmt(b.be_day)}</b> บาท/วัน${b.be_cups_day ? ` ≈ ${fmt(b.be_cups_day)} แก้ว` : ''}</span></p>
          <p class="cip-verdict ${safe ? 'pos' : 'neg'}">${safe ? `ยอดขายลดได้อีก ${b.margin_pct}% ก่อนเริ่มขาดทุน` : `ยังต่ำกว่าจุดคุ้มทุน ${Math.abs(b.margin_pct)}% — ต้องเพิ่มยอดขายหรือลดต้นทุนคงที่`}</p></div>`
        : '<p class="muted">ต้นทุนผันแปรสูงเกือบเท่ายอดขาย — คำนวณจุดคุ้มทุนไม่ได้</p>'}
      ${b.cups ? `<div class="cip-cup"><p><span>ราคาเฉลี่ย/แก้ว <b>${f2(b.ticket)}</b></span><span>ต้นทุน/แก้ว <b>${f2(b.cost_per_cup)}</b>${b.cost_per_cup_median ? ` <small class="${b.cost_per_cup > b.cost_per_cup_median ? 'neg' : 'pos'}">(ปกติ ${f2(b.cost_per_cup_median)})</small>` : ''}</span>${profitCup != null ? `<span>เหลือ/แก้ว <b class="${profitCup >= 0 ? 'pos' : 'neg'}">${f2(profitCup)}</b></span>` : ''}</p>
          <div class="cip-cupbar">${parts.map(([k, l]) => `<i class="c-${k}" style="width:${pct(b.per_cup[k], Math.max(b.ticket, b.cost_per_cup))}%" title="${l} ${f2(b.per_cup[k])} บาท/แก้ว (${b.pct[k]}% ของยอดขาย)"></i>`).join('')}</div>
          <p class="cip-legend">${parts.map(([k, l]) => `<span><i class="c-${k}"></i>${l} ${f2(b.per_cup[k])}</span>`).join('')}</p></div>`
        : '<p class="muted cip-small">ยังไม่มีจำนวนแก้วในปิดยอดรายวัน — ใส่จำนวนแก้วเพื่อดูต้นทุนต่อแก้ว</p>'}
      <p class="muted cip-small">ต้นทุนคงที่ ${fmt(b.fixed)}/เดือน · ผันแปร ${b.variable_pct}% ของยอดขาย${b.basis === 'median' ? ' (ค่ากลางของสาขาเอง)' : ' (เดือนเดียว)'}</p></div>`;
  }
  function mid(d) {
    const e = d.plus && d.plus.economics; if (!e || !e.branches.length) return '';
    const c = e.company;
    return `<section class="ci-card"><p class="ci-h">ต้นทุนต่อแก้ว และจุดคุ้มทุน</p>
      <div class="cip-brs">${e.branches.map(branchTile).join('')}</div>
      ${c ? `<div class="cip-co"><span>ทั้งบริษัท (รวม Back Office ${fmt(c.bo_fixed)} บาท)</span><b>ต้องมียอดขาย ≥ ${fmt(c.be_month)} บาท/เดือน</b>${c.sales_run_rate ? `<span class="${c.sales_run_rate >= c.be_month ? 'pos' : 'neg'}">ยอดขายตอนนี้ (ปรับเป็นเต็มเดือน) ${fmt(c.sales_run_rate)}</span>` : ''}</div>` : ''}
      <p class="muted cip-small">ต้นทุนผันแปร = วัตถุดิบ · แฟรนไชส์ · ค่าใช้จ่ายการขาย (ขึ้นลงตามยอดขาย) · ที่เหลือนับเป็นต้นทุนคงที่ · จุดคุ้มทุน = ต้นทุนคงที่ ÷ (1 − สัดส่วนผันแปร) · Back Office ไม่ปันเข้าสาขา</p></section>`;
  }

  /** การ์ด AI ใบที่ 4: ติดตามผลคำแนะนำ */
  const ST = { done: ['ลดได้ตามคาด', 'ok'], partial: ['ลดได้บางส่วน', ''], none: ['ยังไม่ลด', 'warn'], unknown: ['ยังวัดไม่ได้', ''] };
  function follow(d) {
    const f = d.plus && d.plus.follow; if (!f) return '';
    const got = f.items.reduce((a, x) => a + Math.max(0, x.saved), 0);
    return `<article class="ci-ac"><header><span class="ci-no">4</span><b>ติดตามผลคำแนะนำ</b>${f.items.length ? `<span class="chip ${got ? 'ok' : ''}">ลดได้จริง ${fmt(got)} บาท</span>` : ''}</header>
      ${f.items.length ? `<p class="muted ci-small">คำแนะนำวันที่ ${esc(thDateTime(f.since))} เทียบค่าใช้จ่ายจริง ${esc(thMonth(f.measured_month))}</p><ul class="cip-fu">${f.items.map(x => `<li>
          <div><b>${esc(x.action)}</b><span class="chip ${ST[x.status][1]}">${ST[x.status][0]}</span></div>
          <p>${esc(x.code)}${x.where ? ' · ' + esc(x.where) : ''} · ${esc(thMonth(x.base_month))} ${fmt(x.base)} → ${fmt(x.now)} <b class="${x.saved > 0 ? 'pos' : 'neg'}">${x.saved > 0 ? 'ลด ' : 'เพิ่ม '}${fmt(Math.abs(x.saved))}</b> (คาดไว้ ${fmt(x.save_min)}–${fmt(x.save_max)})</p></li>`).join('')}</ul>`
        : `<p class="muted">ระบบจะวัดผลคำแนะนำที่ผูกรหัสค่าใช้จ่ายให้เองหลังจบเดือน — ${f.waiting ? `ตอนนี้มีผลวิเคราะห์ที่รอวัดผล ${f.waiting} ครั้ง` : 'ยังไม่มีคำแนะนำที่วัดผลได้'}</p>`}</article>`;
  }

  /** ความครบของข้อมูล */
  function bottom(d) {
    const q = d.plus && d.plus.quality; if (!q) return '';
    return `<section class="ci-card cip-q"><div class="cip-qh"><p class="ci-h" style="margin:0">ความครบของข้อมูล</p><span class="chip ${q.score === q.of ? 'ok' : 'warn'}">${q.score}/${q.of}</span></div>
      <p class="muted cip-small">ข้อมูลยิ่งครบ ตัวเลขและคำแนะนำของ AI ยิ่งแม่น</p>
      <ul class="cip-ql">${q.checks.map(c => `<li class="${c.ok ? 'ok' : 'warn'}"><i aria-hidden="true">${c.ok ? '✓' : '!'}</i><span><b>${esc(c.title)}</b><em>${esc(c.detail)}</em></span>${!c.ok && c.fix ? `<a class="btn sm" href="${esc(c.fix)}">${esc(c.fix_label)}</a>` : ''}</li>`).join('')}</ul></section>`;
  }
  window.COSTI_PLUS = { top, mid, follow, bottom };
})();
