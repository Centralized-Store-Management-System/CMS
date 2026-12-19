/* fin-pages-expcat.js — ค่าใช้จ่ายตามหมวด (15 ธ.ค. 2569 · เจ้าของร้าน)
 * "เพิ่ม menu ค่าใช้จ่ายต่าง ๆ ของหมวดหมู่ ไม่เอารายละเอียด แต่สามารถกดเข้าไปดูได้ หรือเป็น pop up window"
 * หน้าหลัก = การ์ดสรุปตามหมวด (หมวดเดียวกับกำไรขาดทุน) → รหัสค่าใช้จ่าย + ยอด · กดรหัส = หน้าต่างรายการ (กดต่อไปเอกสารได้)
 * ตัวกรอง: เดือน · สาขา / Back Office · ประเภท (ทั้งหมด / ทั่วไป / ✈ การเดินทาง) · การเดินทางแสดงรายทริปด้วย
 * ฐานตัวเลขเดียวกับกำไรขาดทุน (finance-api expense-categories) · Owner · ผู้อนุมัติ · ฝ่ายบัญชี */
(function () {
  'use strict';
  const F = window.FIN; if (!F) return;
  const { api, esc, baht } = F;
  const GROUP = { salary: 'พนักงาน (เงินเดือน OT)', welfare: 'สวัสดิการพนักงาน', occupancy: 'ค่าเช่า ค่าบริการพื้นที่ น้ำ ไฟ เน็ต', cogs: 'วัตถุดิบ', cogs_extra: 'วัตถุดิบนอกระบบ · บรรจุภัณฑ์ · น้ำแข็ง',
    franchise: 'แฟรนไชส์', selling: 'ค่าใช้จ่ายการขาย', operating: 'ค่าใช้จ่ายดำเนินงาน', amort: 'ค่าเสื่อม / ตัดจำหน่าย', other: 'ยังไม่ระบุหมวด' };
  const ST = { month: F.thisMonth(), kind: 'all', unit: '' };
  const STATE = { posted: ['ลงบัญชีแล้ว', 'ok'], approved: ['อนุมัติแล้ว รอลงบัญชี', 'info'] };
  const TRIP = { draft: 'ร่าง', pending_review: 'รออนุมัติ', approved: 'อนุมัติแล้ว', posted: 'ปิดงานแล้ว' };

  function unitOpts() {
    const opts = [['', 'ทุกสาขา + Back Office'], ['@bo', 'Back Office']];
    if (window.finBranchOpts) {
      const s = document.createElement('select'); s.innerHTML = window.finBranchOpts({ branch_code: '' });
      [...s.options].filter(o => o.value).forEach(o => opts.push([o.value, o.textContent]));
    }
    return opts.map(([v, t]) => `<option value="${esc(v)}" ${v === ST.unit ? 'selected' : ''}>${esc(t)}</option>`).join('');
  }
  const kindChips = () => [['all', 'ทั้งหมด'], ['general', 'ค่าใช้จ่ายทั่วไป'], ['travel', '✈ การเดินทาง']]
    .map(([k, t]) => `<button type="button" class="${k === ST.kind ? 'on' : ''}" data-kind="${k}">${t}</button>`).join('');

  async function render(el) {
    el.innerHTML = F.head('EXPENSES BY CATEGORY', 'ค่าใช้จ่ายตามหมวด', 'สรุปตามหมวด · กดรหัสค่าใช้จ่ายเพื่อดูรายการ · ฐานเดียวกับกำไรขาดทุน',
      `<input type="month" id="ecMonth" value="${esc(ST.month)}"><select id="ecUnit" aria-label="สาขา">${unitOpts()}</select>`) +
      `<div class="fm-tabs ec-kind" id="ecKind">${kindChips()}</div><div id="ecBody">${F.loading ? F.loading() : '<p class="fm-muted">กำลังโหลด…</p>'}</div>`;
    F.$('#ecMonth', el).onchange = e => { ST.month = e.target.value || F.thisMonth(); load(el); };
    F.$('#ecUnit', el).onchange = e => { ST.unit = e.target.value; load(el); };
    F.$('#ecKind', el).onclick = e => { const b = e.target.closest('[data-kind]'); if (!b) return; ST.kind = b.dataset.kind; F.$('#ecKind', el).innerHTML = kindChips(); load(el); };
    el.addEventListener('click', e => {
      const c = e.target.closest('[data-code]'); if (c) { e.preventDefault(); popup(c.dataset.code, c.dataset.name); }
    });
    await load(el);
  }

  async function load(el) {
    const body = F.$('#ecBody', el);
    try {
      const d = await api.get('expense-categories', { month: ST.month, kind: ST.kind, unit: ST.unit });
      const top = d.groups.length ? d.groups[0] : null;
      body.innerHTML = `<div class="ec-total"><div><small>ค่าใช้จ่ายรวม · ${esc(F.monthName(d.month))}</small><b>${baht(d.total)}</b></div>
          <div><small>จำนวนหมวด</small><b>${d.groups.length}</b></div>${top ? `<div><small>หมวดสูงสุด</small><b>${esc(GROUP[top.group] || top.group)}</b></div>` : ''}
          ${d.current ? '<p class="fm-muted">เดือนนี้รวมเอกสารที่อนุมัติแล้วแต่ยังไม่ลงบัญชี (เหมือนกำไรขาดทุน)</p>' : ''}</div>` +
        (d.groups.length ? `<div class="ec-grid">${d.groups.map(g => card(g, d.total)).join('')}</div>` : '<div class="fm-panel"><div class="fm-empty"><b>ไม่มีค่าใช้จ่ายในเดือนนี้</b><small>ลองเปลี่ยนเดือน สาขา หรือประเภท</small></div></div>') +
        (d.trips && d.trips.length ? trips(d.trips) : '');
    } catch (err) { body.innerHTML = F.errorBox(err.message || String(err)); }
  }
  function card(g, total) {
    const pct = total > 0 ? Math.round(g.total / total * 1000) / 10 : 0;
    return `<section class="fm-panel ec-card"><div class="ec-head"><h2>${esc(GROUP[g.group] || g.group)}</h2><b>${baht(g.total)}</b></div>
      <div class="ec-bar"><span style="width:${Math.min(100, Math.max(0, pct))}%"></span></div><small class="fm-muted">${pct}% ของทั้งหมด</small>
      <ul class="ec-codes">${g.codes.map(c => `<li><button type="button" class="ec-code" data-code="${esc(c.code)}" data-name="${esc(c.name)}"><span>${esc(c.code)} ${esc(c.name)}<small>${c.count} รายการ${c.approved ? ' · รอลงบัญชี ' + baht(c.approved) : ''}</small></span><b>${baht(c.total)}</b></button></li>`).join('')}</ul></section>`;
  }
  function trips(list) {
    return `<section class="fm-panel"><div class="fm-panel-head"><h2>✈ การเดินทางเดือนนี้</h2><span class="fm-badge">${list.length} ทริป</span></div>
      <div class="fm-table-wrap"><table class="fm-table"><thead><tr><th>ทริป</th><th>วันที่</th><th>ผู้เดินทาง</th><th>สาขา</th><th class="num">วงเงิน</th><th class="num">ใช้จริง</th><th>สถานะ</th></tr></thead><tbody>
      ${list.map(t => { const v = t.travel || {}; return `<tr><td><a href="#expflow/${esc(t.id)}">${esc(t.document_number)}</a><span class="sub">${esc(v.destination || '')}</span></td>
        <td>${v.start_date ? esc(F.thDate(v.start_date)) + ' – ' + esc(F.thDate(v.end_date)) : '–'}</td><td>${esc(v.travelers || '')}</td><td>${esc(F.branch(t.branch_code, t.department))}</td>
        <td class="num">${baht(t.grand_total)}</td><td class="num">${t.clr_status === 'verified' ? baht(t.actual_expense_amount) : '–'}</td><td>${esc(TRIP[t.status] || t.status)}</td></tr>`; }).join('')}
      </tbody></table></div></section>`;
  }

  async function popup(code, name) {
    const m = F.modal(`${code} ${name} · ${F.monthName(ST.month)}`, '<p class="fm-muted">กำลังโหลด…</p>', { wide: true });
    try {
      const d = await api.get('expense-category-items', { month: ST.month, kind: ST.kind, unit: ST.unit, code });
      const body = m.el;
      body.innerHTML = `<p class="ec-pop-total">${d.items.length} รายการ · รวม <b>${baht(d.total)}</b>${d.more ? ' (แสดง 500 รายการล่าสุด)' : ''}</p>
        <div class="fm-table-wrap"><table class="fm-table"><thead><tr><th>วันที่</th><th>เอกสาร</th><th>รายการ</th><th>สาขา</th><th>สถานะ</th><th class="num">ยอด</th></tr></thead><tbody>
        ${d.items.map(x => `<tr><td>${esc(F.thDate(F.d10(x.date)))}</td><td>${x.document_id ? `<a href="#expflow/${esc(x.document_id)}" data-close>${esc(x.document_number || x.ref_no)}</a>` : esc(x.ref_no)}${x.kind === 'travel' ? `<span class="sub">✈ ${esc(x.travel_dest || 'เดินทาง')}</span>` : ''}</td>
          <td>${x.adj_id ? `<b>${x.adj_kind === 'delete' ? 'ลบรายการ' : 'แก้ไขรายการ'}</b> · เหตุผล: ${esc(x.adj_reason || '')}` : esc(x.description || '')}</td><td>${esc(F.branch(x.branch_code, x.department))}</td><td>${x.adj_id ? '<span class="fm-badge warn">ปรับปรุง</span>' : `<span class="fm-badge ${STATE[x.state][1]}">${STATE[x.state][0]}</span>`}</td><td class="num">${baht(x.amount)}</td></tr>`).join('')}
        </tbody></table></div>`;
    } catch (err) { m.el.innerHTML = F.errorBox(err.message || String(err)); }
  }

  F.page('expcat', { title: 'ค่าใช้จ่ายตามหมวด', render });
})();
