/* fin-pages-vendors.js — Dashboard Vendor (16 ธ.ค. 2569 · เจ้าของร้าน)
 * "Vendor ใดที่มีมูลค่าสูง หรือมี Transaction เยอะ และแยก card สินค้าที่ซื้อเยอะที่สุดในแต่ละ Vendor"
 * ข้อมูล finance-api ?action=vendor-insights (ปิดงาน/ลงบัญชีแล้วเท่านั้น · ยอดก่อน VAT ที่ขอคืนได้ · ผูกด้วย partner_id)
 * อ่านอย่างเดียว · Owner · ผู้อนุมัติ · ฝ่ายบัญชี · Controller */
(function () {
  'use strict';
  const F = window.FIN; if (!F) return;
  const { api, esc, baht } = F;
  const ST = { months: 12 };
  const br = b => (!b || /^0+$/.test(b)) ? 'สำนักงานใหญ่' : 'สาขา ' + b;
  const bar = (v, max) => `<span class="vd-bar"><i style="width:${max ? Math.max(3, Math.round(v * 100 / max)) : 0}%"></i></span>`;

  function rank(list, key, label) {
    const max = list.length ? Math.max(...list.map(v => v[key])) : 0;
    return `<section class="fm-panel vd-rank"><h2>${label}</h2>${list.length ? `<ol class="vd-list">${list.map((v, i) => `<li><b class="vd-n">${i + 1}</b>
      <span class="vd-who"><b>${esc(v.name)}</b><small>${esc(v.tax_id ? v.tax_id + ' · ' + br(v.branch) : '')}</small>${bar(v[key], max)}</span>
      <span class="vd-val">${key === 'total' ? baht(v.total) : v.count + ' รายการ'}<small>${key === 'total' ? v.count + ' รายการ' + (v.share ? ' · ' + v.share + '%' : '') : baht(v.total)}</small></span></li>`).join('')}</ol>` : '<p class="fm-muted">ยังไม่มีข้อมูล</p>'}</section>`;
  }
  function card(v) {
    const max = v.items.length ? v.items[0].amount : 0;
    return `<article class="fm-panel vd-card"><header><b>${esc(v.name)}</b><small>${esc([v.tax_id, br(v.branch), v.phone].filter(Boolean).join(' · '))}</small></header>
      <div class="vd-kpi"><span><small>ยอดซื้อ</small><b>${baht(v.total)}</b></span><span><small>รายการ</small><b>${v.count}</b></span><span><small>เฉลี่ย/รายการ</small><b>${baht(v.avg)}</b></span></div>
      <h3>สินค้า / รายการที่ซื้อเยอะที่สุด</h3>
      <ol class="vd-items">${v.items.map(x => `<li><span>${esc(x.name)}<small>${x.count} รายการ</small>${bar(x.amount, max)}</span><b>${baht(x.amount)}</b></li>`).join('')}</ol>
      <footer class="fm-muted">ซื้อล่าสุด ${esc(v.last ? F.thDate(v.last) : '–')}</footer></article>`;
  }

  async function render(el) {
    el.innerHTML = F.head('VENDOR DASHBOARD', 'Dashboard Vendor', 'ผู้ขายที่มีมูลค่าสูง · มีรายการเยอะ · สินค้าที่ซื้อเยอะที่สุดของแต่ละราย (นับเฉพาะที่ปิดงาน/ลงบัญชีแล้ว · ยอดก่อน VAT)',
      `<select id="vdM" aria-label="ช่วงเวลา">${[3, 6, 12, 24].map(m => `<option value="${m}" ${m === ST.months ? 'selected' : ''}>${m} เดือนล่าสุด</option>`).join('')}</select>`) +
      `<div id="vdBody">${F.loading ? F.loading() : ''}</div>`;
    F.$('#vdM', el).onchange = e => { ST.months = Number(e.target.value) || 12; load(el); };
    await load(el);
  }
  async function load(el) {
    const box = F.$('#vdBody', el);
    try {
      const d = await api.get('vendor-insights', { months: ST.months, top: 8 });
      if (!d.vendors) { box.innerHTML = '<div class="fm-notice"><span>ℹ</span><div><b>ยังไม่มีข้อมูลผู้ขาย</b><small>ข้อมูลขึ้นเมื่อปิดงานเคลียร์ที่มีใบกำกับเต็มรูป (ผูกผู้ขายจากเลขภาษี) หรือบิลผู้ขายที่ลงบัญชีแล้ว · เพิ่มผู้ขายได้ที่ ฐานข้อมูล Vendor</small></div></div>'; return; }
      box.innerHTML = `<div class="vd-sum"><div class="fm-panel"><small>ผู้ขาย</small><b>${d.vendors}</b></div><div class="fm-panel"><small>ยอดซื้อรวม</small><b>${baht(d.total)}</b></div><div class="fm-panel"><small>จำนวนรายการ</small><b>${d.transactions}</b></div></div>
        <div class="vd-two">${rank(d.top_value, 'total', 'มูลค่าสูงสุด')}${rank(d.top_count, 'count', 'รายการเยอะสุด')}</div>
        <h2 class="vd-h">สินค้าที่ซื้อเยอะที่สุดในแต่ละ Vendor</h2><div class="vd-cards">${d.cards.map(card).join('')}</div>`;
    } catch (e) { box.innerHTML = `<div class="fm-notice bad"><span>!</span><div><b>โหลดไม่สำเร็จ</b><small>${esc(e.message)}</small></div></div>`; }
  }

  if (!document.getElementById('vd-css')) {
    const s = document.createElement('style'); s.id = 'vd-css';
    s.textContent = [
      '.vd-sum{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:12px;margin-bottom:12px}.vd-sum .fm-panel{display:grid;gap:4px}.vd-sum b{font-size:22px}',
      '.vd-two{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:12px}',
      '.vd-list,.vd-items{list-style:none;margin:0;padding:0;display:grid;gap:10px}',
      '.vd-list li{display:grid;grid-template-columns:26px 1fr auto;gap:10px;align-items:center}',
      '.vd-n{width:26px;height:26px;border-radius:50%;display:grid;place-items:center;background:rgba(31,138,76,.1);font-size:13px}',
      '.vd-who,.vd-items li span{display:grid;gap:3px;min-width:0}.vd-who small,.vd-items small,.vd-card header small{opacity:.65;font-size:12px}',
      '.vd-val{text-align:right;display:grid}.vd-val small{opacity:.65;font-size:12px}',
      '.vd-bar{display:block;height:6px;border-radius:3px;background:rgba(0,0,0,.06)}.vd-bar i{display:block;height:100%;border-radius:3px;background:#1f8a4c}',
      '.vd-h{margin:18px 0 10px;font-size:17px}.vd-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:12px}',
      '.vd-card header{display:grid;gap:2px;margin-bottom:10px}.vd-card h3{font-size:13px;margin:12px 0 8px;opacity:.8}',
      '.vd-kpi{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.vd-kpi span{display:grid}.vd-kpi small{opacity:.65;font-size:11px}',
      '.vd-items li{display:grid;grid-template-columns:1fr auto;gap:10px;align-items:center}.vd-card footer{margin-top:10px;font-size:12px}'
    ].join('');
    document.head.appendChild(s);
  }
  F.page('vendor-dash', { title: 'Dashboard Vendor', render });
})();
