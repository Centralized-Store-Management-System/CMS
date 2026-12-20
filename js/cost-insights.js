/* วิเคราะห์ค่าใช้จ่าย (Accounting › Cost Insights · Owner เท่านั้น) — เจ้าของร้าน 14 ธ.ค. 2569
 * "ให้ระบบดึง AI ด้านการเงินมาทำงาน ไม่เอาแบบตายตัว เอาที่เกิดขึ้นจริง วิเคราะห์ในบริษัทได้ รวมถึงคาดการณ์แนวโน้มในการลดค่าใช้จ่าย"
 * ตัวเลข: finance-api ?action=cost-insights (ค่าใช้จ่ายที่อนุมัติ/ลงบัญชีแล้วจริง · เทียบกับประวัติของบริษัทเอง)
 * AI: finance-api cost-insights.ai (ส่งเฉพาะยอดรวมตามรหัส/สาขา/แผนก · เก็บผลไว้ดูย้อนหลัง)
 * ไฟล์ใหม่ — เมนูย่อยของ Accounting ต่อจาก Monthly P&L */
(function () {
  'use strict';
  const API = String(window.AMZ_API || '').replace(/\/backoffice[^/]*$/, '') + '/finance-api';
  const C = { data: {}, loading: {}, err: {}, n: 12, ai: null, aiBusy: false, aiErr: '', q: '', auto: {} };
  const STALE_MS = 24 * 3600 * 1000;   // ผลอัตโนมัติเก่ากว่า 1 วัน → วิเคราะห์ใหม่ให้เองตอนเปิดหน้า
  const tok = () => String(S.token || '');
  const r2 = v => Math.round((Number(v) || 0) * 100) / 100;
  const G = { salary: ['พนักงาน', 's-labor'], welfare: ['สวัสดิการ', 's-labor'], occupancy: ['ค่าเช่า น้ำ ไฟ', 's-rent'], cogs: ['วัตถุดิบ', 's-cogs'], cogs_extra: ['วัตถุดิบ (ซื้อ)', 's-cogs'],
    franchise: ['แฟรนไชส์', 's-fr'], selling: ['การขาย', 's-other'], operating: ['ดำเนินงาน', 's-other'], amort: ['ตัดจำหน่าย', 's-other'] };
  const gName = k => (G[k] || [k])[0], gCol = k => (G[k] || [, 's-other'])[1];
  const shortM = m => new Date(m + '-01T00:00:00').toLocaleDateString('th-TH', { month: 'short' });
  const sign = v => (v > 0 ? '+' : '') + fmt(v);
  if (!document.querySelector('link[href*="css/cost-insights.css"]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'css/cost-insights.css?v=1.2.0'; document.head.appendChild(l); }

  async function call(method, params) {
    const h = { 'x-cms-session': tok() };
    const res = method === 'GET' ? await fetch(API + '?' + new URLSearchParams(params), { headers: h, cache: 'no-store' })
      : await fetch(API, { method: 'POST', headers: { ...h, 'content-type': 'application/json' }, body: JSON.stringify(params), cache: 'no-store' });
    const j = await res.json().catch(() => ({}));
    if (!res.ok || !j.ok) throw new Error(j.error || 'เชื่อมต่อ Finance ไม่สำเร็จ');
    return j.data;
  }
  const rerender = () => { if (S.route && S.route.sub === 'insights') App.render(); };
  function load(force) {
    // ได้ข้อผิดพลาดแล้ว = ไม่ยิงซ้ำเองทุกครั้งที่วาดหน้า · กด "ลองใหม่" (force) เท่านั้น (20 ธ.ค. 2569)
    const n = C.n; if (C.loading[n] || ((C.data[n] || C.err[n]) && !force)) return;
    C.loading[n] = true; C.err[n] = '';
    call('GET', { action: 'cost-insights', months: n }).then(d => { C.data[n] = d; if (d.latest && (!C.ai || C.ai.months !== n || !card(C.ai))) C.ai = d.latest; autoRun(d, n); })
      .catch(e => { C.err[n] = e.message; }).finally(() => { C.loading[n] = false; rerender(); });
  }

  /** markdown แบบย่อ (หัวข้อ · รายการ · ตัวหนา) — escape ก่อนเสมอ */
  function md(t) {
    const inl = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
    let h = '', list = '';
    const flush = () => { if (list) { h += `<${list}>` + buf.join('') + `</${list}>`; list = ''; buf = []; } };
    let buf = [];
    let tbl = null;   // ตาราง markdown | a | b |
    const endTbl = () => { if (tbl) { h += `<div class="ci-tw"><table class="ci-t">${tbl.map((r, i) => `<tr>${r.map(c => i ? `<td>${inl(c)}</td>` : `<th>${inl(c)}</th>`).join('')}</tr>`).join('')}</table></div>`; tbl = null; } };
    String(t || '').split('\n').forEach(line => {
      const s = line.trim();
      let m;
      if (/^\|.*\|$/.test(s)) { flush(); if (/^\|[\s:|-]+\|$/.test(s)) return; (tbl = tbl || []).push(s.slice(1, -1).split('|').map(c => c.trim())); return; }
      endTbl();
      if (!s || /^(-{3,}|\*{3,})$/.test(s)) { flush(); return; }
      if ((m = s.match(/^#{1,4}\s+(.*)$/))) { flush(); h += `<h4>${inl(m[1])}</h4>`; return; }
      if ((m = s.match(/^[-*•]\s+(.*)$/))) { if (list !== 'ul') { flush(); list = 'ul'; } buf.push(`<li>${inl(m[1])}</li>`); return; }
      if ((m = s.match(/^\d+[.)]\s+(.*)$/))) { if (list !== 'ol') { flush(); list = 'ol'; } buf.push(`<li>${inl(m[1])}</li>`); return; }
      flush(); h += `<p>${inl(s)}</p>`;
    });
    flush(); endTbl();
    return h;
  }

  function view() {
    if (!tok()) return empty('ต้องเข้าสู่ระบบก่อน');
    const d = C.data[C.n];
    if (!d) { load(); return C.err[C.n] ? `<p class="note warn">${esc(C.err[C.n])}</p><div class="actions"><button class="btn" data-a="ciReload">ลองใหม่</button></div>` : '<div class="pnlc-skel"><i></i><i></i><i></i></div><p class="note">กำลังรวมค่าใช้จ่ายจริงจาก Finance…</p>'; }
    const lm = d.last_month, t = d.total, sales = t.sales[lm] || 0;
    let h = `<div class="ci-top"><div class="ci-seg" role="tablist" aria-label="ช่วงเวลา">${[6, 12, 24].map(n => `<button role="tab" aria-selected="${n === C.n}" class="${n === C.n ? 'on' : ''}" data-a="ciN:${n}">${n} เดือน</button>`).join('')}</div>
      <button class="btn sm" data-a="ciReload">โหลดใหม่</button></div>`;
    if (!d.data_points) return h + `<section class="ci-card"><p class="ci-k">ยังไม่มีค่าใช้จ่ายที่อนุมัติ/ลงบัญชีในช่วงนี้</p><p class="muted" style="margin:0">เมื่อมีค่าใช้จ่ายผ่าน Finance แล้ว หน้านี้จะเทียบกับประวัติของบริษัทเองให้อัตโนมัติ</p></section>`;
    // ภาพรวม
    h += `<section class="ci-hero"><p class="ci-k">ค่าใช้จ่ายจริง ${esc(thMonth(lm))} (เดือนล่าสุดที่จบแล้ว)</p>
      <p class="ci-big">${fmt(t.last)} <small>บาท</small></p>
      <p class="ci-sub">${t.base ? `ค่ากลางของบริษัทเอง ${fmt(t.base)} · <b class="${t.diff > 0 ? 'neg' : 'pos'}">${sign(t.diff)} (${sign(t.pct)}%)</b>` : 'ประวัติยังน้อย'}${sales ? ` · ${r2(t.last / sales * 100)}% ของยอดขาย` : ''}</p>
      <p class="ci-sub">คาดการณ์เดือนหน้า ${t.enough ? `<b>${fmt(t.forecast)}</b> บาท (แนวโน้ม ${sign(t.slope)} ต่อเดือน)` : 'ต้องมีข้อมูลอย่างน้อย 3 เดือน'} · เดือนนี้สะสม ${fmt(t.months[d.current_month] || 0)}</p></section>`;
    const X = window.COSTI_PLUS || {};   // การ์ดส่วนเติม (js/cost-insights-plus.js)
    if (X.top) h += X.top(d);
    // กราฟรายเดือน (ซ้อนตามหมวด)
    const mx = Math.max(1, ...d.months.map(m => t.months[m] || 0));
    h += `<section class="ci-card"><p class="ci-h">ค่าใช้จ่ายรายเดือนตามหมวด</p><div class="ci-bars" role="img" aria-label="ค่าใช้จ่ายรายเดือน">${d.months.map(m => {
      const segs = d.groups.map(g => [g.key, g.months[m] || 0]).filter(x => x[1] > 0);
      return `<div class="ci-col${m === d.current_month ? ' cur' : ''}" title="${esc(thMonth(m))} ${fmt(t.months[m] || 0)} บาท"><div class="ci-stack" style="height:${((t.months[m] || 0) / mx * 120).toFixed(1)}px">${segs.map(([k, v]) => `<i style="height:${(v / (t.months[m] || 1) * 100).toFixed(2)}%;background:var(--${gCol(k)})"></i>`).join('')}</div>
        <span>${esc(shortM(m))}</span><small>${t.ratio[m] != null ? t.ratio[m] + '%' : ''}</small></div>`;
    }).join('')}</div><div class="pnlc-legend">${d.groups.map(g => `<span><i style="background:var(--${gCol(g.key)})"></i>${esc(gName(g.key))}</span>`).join('')}<span class="muted">· ตัวเลขใต้แท่ง = % ของยอดขาย · แท่งจาง = เดือนนี้ (สะสม)</span></div></section>`;
    if (X.mid) h += X.mid(d);
    // จุดที่ต้องดู (ผิดจากประวัติของตัวเอง)
    const odd = d.accounts.filter(a => a.unusual).sort((a, c) => Math.abs(c.diff) - Math.abs(a.diff)).slice(0, 8);
    h += `<section class="ci-card"><p class="ci-h">จุดที่เปลี่ยนผิดปกติเมื่อเทียบกับประวัติของบริษัทเอง</p>${odd.length ? `<ul class="ci-list">${odd.map(a => `<li><span><b>${esc(a.label)}</b><em>${esc(thMonth(lm))} ${fmt(a.last)} · ปกติราว ${fmt(a.base)}</em></span><b class="${a.diff > 0 ? 'neg' : 'pos'}">${sign(a.diff)}<small>${sign(a.pct)}%</small></b></li>`).join('')}</ul>`
      : `<p class="muted" style="margin:0">${d.done.length < 4 ? 'ยังมีประวัติไม่ถึง 4 เดือน — ระบบจะเริ่มจับความผิดปกติได้เมื่อมีข้อมูลมากขึ้น' : 'ไม่มีรายการที่ผิดจากระดับปกติของบริษัท'}</p>`}</section>`;
    // ตามหมวด
    const row = (x, label) => `<tr><td>${label}</td><td>${fmt(x.last)}</td><td>${x.base ? fmt(x.base) : '–'}</td><td class="${x.diff > 0 ? 'neg' : x.diff < 0 ? 'pos' : ''}">${x.base ? sign(x.pct) + '%' : '–'}</td><td>${x.enough ? (x.slope > 0 ? '↗ ' : x.slope < 0 ? '↘ ' : '→ ') + fmt(x.forecast) : '–'}</td></tr>`;
    h += `<section class="ci-card"><p class="ci-h">ตามหมวด</p><div class="ci-tw"><table class="ci-t"><thead><tr><th>หมวด</th><th>${esc(shortM(lm))}</th><th>ค่ากลาง 6 เดือน</th><th>เปลี่ยน</th><th>คาดเดือนหน้า</th></tr></thead><tbody>${d.groups.map(g => row(g, `<i class="ci-dot" style="background:var(--${gCol(g.key)})"></i>${esc(gName(g.key))}`)).join('')}</tbody></table></div></section>`;
    // ตามสาขา / แผนก
    h += `<section class="ci-card"><p class="ci-h">ตามสาขา และ Back Office (แผนก)</p><div class="ci-tw"><table class="ci-t"><thead><tr><th>หน่วย</th><th>${esc(shortM(lm))}</th><th>ค่ากลาง 6 เดือน</th><th>เปลี่ยน</th><th>% ของยอดขาย</th></tr></thead><tbody>${d.units.map(u => {
      const s = u.sales ? u.sales[lm] : null;
      return `<tr><td>${esc(u.key.startsWith('BO:') ? u.label : branchName(u.key))}</td><td>${fmt(u.last)}</td><td>${u.base ? fmt(u.base) : '–'}</td><td class="${u.diff > 0 ? 'neg' : u.diff < 0 ? 'pos' : ''}">${u.base ? sign(u.pct) + '%' : '–'}</td><td>${s ? r2(u.last / s * 100) + '%' : u.sales ? '–' : 'ต้นทุนบริษัท'}</td></tr>`;
    }).join('')}</tbody></table></div></section>`;
    // AI
    h += aiBox(d);
    if (X.bottom) h += X.bottom(d);
    return h;
  }
  /** ผล AI แบบการ์ด 3 ใบ (เจ้าของร้าน 14 ธ.ค. 2569): 1 ภาพรวม · 2 ค่าใช้จ่าย · 3 รายสาขา/แผนก */
  function card(a) { try { const j = JSON.parse(a.answer); return j && j.v === 2 ? j : null; } catch (_) { return null; } }
  function aiCards(d, a, j) {
    const conf = { 'ต่ำ': 'warn', 'กลาง': '', 'สูง': 'ok' }[j.overview.confidence] || 'warn';
    const li = xs => xs.length ? `<ul>${xs.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '';
    const lm = d.last_month, unitOf = k => (d.units || []).find(u => u.key === k);
    const save = j.expenses.savings, tot = save.reduce((x, s) => [x[0] + s.save_min, x[1] + s.save_max], [0, 0]);
    let h = `<p class="muted ci-meta">${a.question ? 'คำตอบ: ' + esc(a.question) : 'วิเคราะห์' + (a.created_by === 'system' ? 'อัตโนมัติ' : '')} · ${esc(thDateTime(a.created_at))} · ${a.months} เดือน</p>`;
    // 1 ภาพรวม
    h += `<article class="ci-ac"><header><span class="ci-no">1</span><b>วิเคราะห์ภาพรวม</b><span class="chip ${conf}" title="${esc(j.overview.confidence_reason)}">ความเชื่อมั่น${esc(j.overview.confidence)}</span></header>
      <p class="ci-head">${esc(j.overview.headline)}</p>${li(j.overview.points)}${j.overview.confidence_reason ? `<p class="muted ci-small">${esc(j.overview.confidence_reason)}</p>` : ''}</article>`;
    // 2 ค่าใช้จ่าย
    const f = j.expenses.forecast;
    h += `<article class="ci-ac"><header><span class="ci-no">2</span><b>วิเคราะห์ค่าใช้จ่าย</b>${tot[1] ? `<span class="chip ok">ลดได้ราว ${fmt(tot[0])}–${fmt(tot[1])} บาท/เดือน</span>` : ''}</header>${li(j.expenses.points)}
      ${j.expenses.unusual.length ? `<p class="ci-sh">เปลี่ยนผิดจากปกติ</p><ul class="ci-list">${j.expenses.unusual.map(u => `<li><span><b>${esc(u.item)}</b><em>${esc(u.detail)}</em></span></li>`).join('')}</ul>` : ''}
      ${f.high ? `<div class="ci-fc"><span>คาดการณ์เดือนหน้า</span><b>${fmt(f.low)} – ${fmt(f.high)} บาท</b><em>${esc(f.note)}</em></div>` : ''}
      ${save.length ? `<p class="ci-sh">ทางลดค่าใช้จ่าย (เรียงตามเงินที่ประหยัดได้)</p><ol class="ci-save">${save.map(s => `<li><div><b>${esc(s.action)}</b><span class="ci-amt">${fmt(s.save_min)}–${fmt(s.save_max)} บาท/เดือน</span></div><p>${s.owner ? `<span class="chip">${esc(s.owner)}</span>` : ''}${s.where ? `<span class="chip">${esc(s.where)}</span>` : ''}${s.risk ? `<em>ความเสี่ยง: ${esc(s.risk)}</em>` : ''}</p></li>`).join('')}</ol>` : ''}</article>`;
    // 3 รายสาขา / แผนก (ตัวเลขจากระบบ + ความเห็น AI)
    const units = (d.units || []).map(u => ({ u, ai: j.units.find(x => x.key === u.key) || {} }));
    h += `<article class="ci-ac"><header><span class="ci-no">3</span><b>รายสาขา และ Back Office</b></header><div class="ci-units">${units.map(({ u, ai }) => {
      const s = u.sales ? u.sales[lm] : null;
      return `<div class="ci-unit"><div class="ci-uh"><b>${esc(u.key.startsWith('BO:') ? u.label : branchName(u.key))}</b><span>${fmt(u.last)} บาท${s ? ` · ${r2(u.last / s * 100)}% ของยอดขาย` : u.sales ? '' : ' · ต้นทุนบริษัท'}</span></div>
        ${ai.comment ? `<p>${esc(ai.comment)}</p>` : '<p class="muted">ไม่มีความเห็นจาก AI</p>'}${ai.action ? `<p class="ci-do">→ ${esc(ai.action)}</p>` : ''}</div>`;
    }).join('')}</div></article>`;
    if (window.COSTI_PLUS && COSTI_PLUS.follow) h += COSTI_PLUS.follow(d);
    if (j.data_needed.length) h += `<details class="ci-more"><summary>ข้อมูลที่ควรเก็บเพิ่ม (${j.data_needed.length})</summary>${li(j.data_needed)}</details>`;
    return h;
  }
  function aiBox(d) {
    const ai = d.ai || {}, when = x => esc(thDateTime(x.created_at));
    let h = `<section class="ci-card ci-ai"><div class="ci-aih"><p class="ci-h" style="margin:0">AI วิเคราะห์ค่าใช้จ่าย · คาดการณ์ · ทางลดค่าใช้จ่าย</p>${ai.configured ? `<span class="chip">${esc(ai.provider === 'cloudflare' ? 'Cloudflare' : 'OpenAI')} · ${esc(String(ai.model || '').replace(/^@cf\//, ''))}</span>` : '<span class="chip warn">ยังไม่ได้ตั้งค่า AI</span>'}</div>`;
    if (!ai.configured) return h + `<p class="note warn" style="margin:8px 0 0">ยังไม่ได้เชื่อม AI — ตัวเลขด้านบนยังวิเคราะห์ได้ปกติ · ให้ IT ใส่ <b>CF_ACCOUNT_ID</b> และ <b>CF_AI_TOKEN</b> (Cloudflare Workers AI) ใน Supabase › Edge Function Secrets แล้วระบบจะวิเคราะห์ให้เองทุกวัน</p></section>`;
    h += `<p class="muted" style="margin:6px 0 0;font-size:12px">ระบบวิเคราะห์ให้อัตโนมัติทุกเช้า 05:13 และเมื่อเปิดหน้านี้แล้วผลเก่ากว่า 1 วัน — ไม่ต้องกด · ส่งเฉพาะยอดรวมตามรหัส สาขา แผนก (ไม่มีชื่อพนักงาน คู่ค้า หรือเงินรายคน) · ผลจาก AI เป็นข้อเสนอ ควรตรวจกับตัวเลขก่อนตัดสินใจ</p>`;
    if (C.aiBusy === 'auto') h += '<div class="ci-ans ci-wait"><div class="pnlc-skel"><i></i><i></i><i></i></div><p class="muted" style="margin:6px 0 0">AI กำลังวิเคราะห์ให้อัตโนมัติ… ประมาณ 1 นาที</p></div>';
    if (C.aiErr) h += `<p class="note warn">${esc(C.aiErr)}</p>`;
    const j = C.ai && C.aiBusy !== 'auto' ? card(C.ai) : null;
    if (j) h += aiCards(d, C.ai, j);
    else if (C.ai && C.aiBusy !== 'auto') h += `<article class="ci-ans"><p class="muted" style="margin:0 0 6px">${C.ai.question ? 'คำตอบ: ' + esc(C.ai.question) : 'วิเคราะห์' + (C.ai.created_by === 'system' ? 'อัตโนมัติ' : '')} · ${when(C.ai)} · ${C.ai.months} เดือน</p>${/^\s*[{[]/.test(String(C.ai.answer || '')) ? '<p class="note warn" style="margin:0">ผล AI รอบนี้อ่านไม่ได้ (รูปแบบข้อมูลผิด) — ระบบจะวิเคราะห์ใหม่ให้อัตโนมัติ</p>' : md(C.ai.answer)}</article>`;   // ไม่แสดง JSON ดิบ (17 ธ.ค. 2569)
    else if (!C.ai && !C.aiBusy && !C.aiErr) h += '<p class="muted">ยังไม่มีผลวิเคราะห์</p>';
    h += `<details class="ci-more"${C.q ? ' open' : ''}><summary>ถามเพิ่มเอง (ไม่บังคับ)</summary><div class="ci-ask"><input id="ciQ" maxlength="600" value="${esc(C.q || '')}" placeholder="เช่น ค่าไฟสาขาไหนควรลดก่อน · ถ้าลดวัตถุดิบเสีย 20% จะประหยัดเท่าไร"><button class="btn" data-a="ciAI"${C.aiBusy ? ' disabled' : ''}>${C.aiBusy === 'ask' ? 'กำลังถาม…' : 'ถาม AI'}</button></div></details>`;
    const hist = (d.history || []).filter(x => !C.ai || x.id !== C.ai.id);
    if (hist.length) h += `<details class="ci-more"><summary>ผลวิเคราะห์ก่อนหน้า (${hist.length})</summary><ul class="ci-list">${hist.map(x => `<li><button class="ci-link" data-a="ciOpen:${esc(x.id)}">${when(x)} · ${x.months} เดือน${x.question ? ' · ' + esc(String(x.question).slice(0, 60)) : x.created_by === 'system' ? ' · อัตโนมัติ' : ''}</button></li>`).join('')}</ul></details>`;
    return h + '</section>';
  }
  /** ไม่ต้องกด (เจ้าของร้าน 14 ธ.ค. 2569): ยังไม่มีผล หรือผลอัตโนมัติเก่ากว่า 1 วัน → วิเคราะห์ให้เองเบื้องหลัง (ครั้งเดียวต่อการเปิด) */
  function autoRun(d, n) {
    if (!d.ai || !d.ai.configured || !d.data_points || C.auto[n] || C.aiBusy) return;
    if (S.me && S.me.role !== 'owner') return;   // Controller ดูอย่างเดียว (16 ธ.ค. 2569) · สั่งวิเคราะห์ = Owner
    // ผลแบบข้อความเดิม (ก่อนมีการ์ด) = ถือว่าเก่า วิเคราะห์ใหม่ให้เป็นการ์ดทันที
    const last = d.latest && d.latest.months === n && card(d.latest) ? new Date(d.latest.created_at).getTime() : 0;
    if (last && Date.now() - last < STALE_MS) return;
    C.auto[n] = true; runAI(true);
  }
  async function runAI(auto) {
    if (C.aiBusy) return;
    C.q = auto ? '' : ((document.getElementById('ciQ') || {}).value || '').trim();   // อ่านก่อนวาดใหม่ (วาดใหม่แล้วช่องถามว่าง)
    if (!auto && !C.q) return toast('พิมพ์คำถามก่อน');
    C.aiBusy = auto ? 'auto' : 'ask'; C.aiErr = ''; rerender();
    try { C.ai = await call('POST', { action: 'cost-insights.ai', months: C.n, question: C.q, auto: !!auto }); if (!auto) C.q = ''; load(true); }
    catch (e) { C.aiErr = e.message; }
    finally { C.aiBusy = false; rerender(); }
  }
  Object.assign(ACT, {
    ciReload: () => { load(true); App.render(); },
    ciN: n => { C.n = Number(n) || 12; App.render(); },
    ciAI: () => runAI(false),
    ciOpen: id => call('GET', { action: 'cost-insights.item', id }).then(r => { C.ai = r; rerender(); }).catch(e => toast(e.message)),
  });
  const thDateTime = typeof window.thDateTime === 'function' ? window.thDateTime : (v => new Date(v).toLocaleString('th-TH', { day: 'numeric', month: 'short', year: '2-digit', hour: '2-digit', minute: '2-digit' }));

  /* Excel / PDF รูปแบบกลาง (js/report-export.js) */
  function report() {
    const d = C.data[C.n]; if (!d) throw new Error('รอโหลดข้อมูลให้เสร็จก่อน');
    const lm = d.last_month, mcols = d.months.map(m => ({ h: shortM(m), w: 10, t: 'money' }));
    const rowsOf = (list, name) => list.map(x => [name(x), ...d.months.map(m => r2(x.months[m] || 0)), x.base || 0, x.pct || 0, x.enough ? x.forecast : '']);
    const cols = [{ h: 'รายการ', w: 30 }, ...mcols, { h: 'ค่ากลาง 6 เดือน', w: 12, t: 'money' }, { h: 'เปลี่ยน (%)', w: 9, t: 'num' }, { h: 'คาดเดือนหน้า', w: 12, t: 'money' }];
    return {
      key: 'COST', title: 'วิเคราะห์ค่าใช้จ่าย', landscape: true, branch: 'ทั้งบริษัท',
      kpis: [['ค่าใช้จ่าย ' + shortM(lm), fmt(d.total.last)], ['เทียบค่ากลาง', sign(d.total.pct) + '%'], ['% ของยอดขาย', d.total.ratio[lm] != null ? d.total.ratio[lm] + '%' : '–'], ['คาดเดือนหน้า', d.total.enough ? fmt(d.total.forecast) : '–']],
      sheets: [
        { name: 'ตามหมวด', heading: 'ค่าใช้จ่ายรายเดือนตามหมวด', cols, rows: rowsOf(d.groups, g => gName(g.key)) },
        { name: 'สาขาและแผนก', heading: 'ค่าใช้จ่ายรายเดือนตามสาขา และ Back Office (แผนก)', cols, rows: rowsOf(d.units, u => u.key.startsWith('BO:') ? u.label : branchName(u.key)) },
        { name: 'ตามรหัส', heading: 'ค่าใช้จ่ายรายเดือนตามรหัสค่าใช้จ่าย', cols, rows: rowsOf(d.accounts, a => a.label) },
      ],
      note: 'ค่าใช้จ่ายที่อนุมัติ/ลงบัญชีแล้วใน Finance · เปลี่ยน = เดือนล่าสุดที่จบแล้วเทียบค่ากลาง 6 เดือนก่อนหน้าของบริษัทเอง · คาดการณ์ = แนวโน้มเส้นตรงจากข้อมูลจริง' + (C.ai ? '\n\nAI (' + (C.ai.model || '') + '):\n' + aiText(C.ai) : ''),
    };
  }
  function aiText(a) {
    const j = card(a); if (!j) { const t = String(a.answer || ''); return /^\s*[{[]/.test(t) ? 'ผล AI รอบนี้อ่านไม่ได้ (รูปแบบข้อมูลผิด) — ระบบจะวิเคราะห์ใหม่ให้อัตโนมัติ หรือกดวิเคราะห์อีกครั้ง' : t.replace(/[#*|]/g, ''); }   // ไม่แสดง JSON ดิบ (17 ธ.ค. 2569)
    return ['ภาพรวม: ' + j.overview.headline, ...j.overview.points.map(x => '- ' + x), 'ค่าใช้จ่าย:', ...j.expenses.points.map(x => '- ' + x),
      ...j.expenses.savings.map((s, i) => `${i + 1}. ${s.action} (${s.save_min}–${s.save_max} บาท/เดือน · ${s.owner} · ${s.where})`)].join('\n');
  }
  function regExport() { if (window.ReportExport && window.ReportExport.R && !window.ReportExport.R['acct/insights']) window.ReportExport.R['acct/insights'] = report; }
  regExport(); window.addEventListener('load', regExport);

  // เมนูย่อยใต้ Accounting ต่อจาก Monthly P&L (สิทธิ์ pnl = Owner)
  const acct = (typeof MODS !== 'undefined' ? MODS : []).find(x => x.key === 'acct');
  if (acct && Array.isArray(acct.subs) && !acct.subs.some(x => x.key === 'insights'))
    acct.subs.push({ key: 'insights', label: 'Cost Insights', perm: ['pnl'], view });
  window.COSTI = { C, md, view, report, card, aiCards };   // ให้ชุดทดสอบเรียกได้
})();
