/* Payroll › ส่งเงินเดือนให้ Finance (12 ธ.ค. 2569 · เจ้าของร้าน: "จบเดือนระบบคำนวณเหมือนเดิม แล้ว HR กดส่งเงินเดือนไป Finance")
 * แสดงบนหน้า Payroll เฉพาะ Owner / HR / ผู้มีสิทธิ์ payroll · ไม่รวมคนที่ได้ "Payroll ดูอย่างเดียว"
 * ลำดับ: ปิดงวดเงินเดือน → กด "ส่งเงินเดือนให้ Finance" → Finance ตรวจที่ เอกสารประกอบเงินเดือน แล้ว Owner อนุมัติที่ Finance › อนุมัติ → เข้างบกำไรขาดทุน
 * เซิร์ฟเวอร์ (finance-api payroll.send) อ่านตัวเลขงวดที่ปิดแล้วเอง แยกยอดตามสาขา (Finance เห็นยอดรวม ไม่เห็นรายคน)
 * ไฟล์ใหม่ ไม่แก้ mod-payroll.js — ต่อท้าย view ของเมนู Payroll */
(function () {
  'use strict';
  if (typeof MODS === 'undefined' || typeof S !== 'object') return;
  const API = String(window.AMZ_API || '').replace(/\/backoffice[^/]*$/, '') + '/finance-api';
  const ST = {}, busyM = {};
  // Owner · HR · สิทธิ์ payroll (คนที่ได้แค่ payroll_view ไม่เห็นปุ่มนี้)
  const allowed = () => !!S.me && (S.me.role === 'hr' || can('payroll'));
  async function call(method, action, body) {
    const h = { 'x-cms-session': String(S.token || '') };
    const res = method === 'GET'
      ? await fetch(API + '?action=' + action + '&month=' + encodeURIComponent(body.month), { headers: h, cache: 'no-store' })
      : await fetch(API + '?action=' + action, { method: 'POST', headers: { ...h, 'content-type': 'application/json' }, body: JSON.stringify(body), cache: 'no-store' });
    const j = await res.json().catch(() => ({}));
    if (!res.ok || !j.ok) throw new Error(j.error || 'เชื่อมต่อ Finance ไม่สำเร็จ');
    return j.data;
  }
  function load(m, force) {
    if (busyM[m] || (ST[m] && !force)) return;
    busyM[m] = true;
    call('GET', 'payroll-status', { month: m }).then(d => { ST[m] = d; }, e => { ST[m] = { err: e.message }; })
      .finally(() => { busyM[m] = false; if (S.route && S.route.mod === 'pay' && (!S.route.sub || S.route.sub === 'run')) App.render(); });
  }
  // HR ส่ง → Finance ตรวจ → Owner อนุมัติ → เข้างบกำไรขาดทุน (14 ธ.ค. 2569)
  const LABEL = { not_sent: ['ยังไม่ส่ง Finance', 'warn'], returned: ['Finance ตีกลับ · แก้แล้วส่งใหม่', 'bad'], rejected: ['ไม่อนุมัติ · ต้องส่งชุดใหม่', 'bad'], pending: ['ส่งแล้ว · รอ Finance ตรวจ', 'warn'], checked: ['Finance ตรวจแล้ว · รอ Owner อนุมัติ', 'warn'], posted: ['Owner อนุมัติแล้ว · เข้างบกำไรขาดทุนแล้ว', 'ok'] };
  function panel() {
    if (!allowed()) return '';
    const m = S.month, d = ST[m];
    if (!d) { load(m); return '<div class="group pad pf-box"><p class="muted" style="margin:0">กำลังตรวจสถานะการส่งเงินเดือนให้ Finance…</p></div>'; }
    if (d.err) return `<div class="group pad pf-box"><p class="note warn" style="margin:0">ส่งเงินเดือนให้ Finance: ${esc(d.err)}</p></div>`;
    const [lab, cls] = LABEL[d.status] || LABEL.not_sent, allClosed = d.total > 0 && d.closed >= d.total;
    const sum = (d.entries || []).reduce((a, e) => a + Number(e.total || 0), 0);
    let h = `<div class="group pad pf-box"><div class="pf-row"><div class="pf-main"><b>ส่งเงินเดือนให้ Finance · ${esc(thMonth(m))}</b>`
      + `<span class="chip ${cls}">${esc(lab)}</span></div>`;
    if (d.status === 'posted') h += `<span class="pf-v">${fmt(sum)} บาท</span>`;
    else if (!d.total) h += '<span class="muted">ยังไม่มีงวดเงินเดือน</span>';
    else if (!allClosed) h += `<span class="muted">ปิดงวดก่อน (${d.closed}/${d.total} คน)</span>`;
    else h += `<button class="btn primary" data-a="pfSend">${['pending', 'checked', 'returned', 'rejected'].includes(d.status) ? 'ส่งใหม่ (แทนของเดิม)' : 'ส่งเงินเดือนให้ Finance'}</button>`;
    h += '</div>';
    const back = (d.entries || []).find(e => e.status === 'draft' && e.note);
    if (back) h += `<p class="note warn" style="margin:8px 0 0"><b>Finance ตีกลับ:</b> ${esc(back.note)}</p>`;
    if (d.status === 'rejected' && d.reject_note) h += `<p class="note warn" style="margin:8px 0 0"><b>ไม่อนุมัติ:</b> ${esc(d.reject_note)}</p>`;
    if ((d.entries || []).length) h += `<div class="pf-list">${d.entries.map(e => `<span>${esc(e.branch_code ? branchName(e.branch_code) : 'Back Office' + (e.department_no ? ' · ' + e.department_no : '') + (e.department ? ' ' + e.department : ''))} · ${fmt(e.total)} · <small>${esc(e.journal_number)}</small></span>`).join('')}</div>`;
    // เอกสารประกอบ (ลงเวลา · OT · ลา · แก้เวลา + ผู้อนุมัติ) ให้ Finance ตรวจ — js/payroll-evidence.js
    if (d.total && window.PAYDOC) h += `<div class="pf-docs"><span class="muted">เอกสารประกอบ${d.status === 'not_sent' ? ' (ตัวอย่างก่อนส่ง)' : ''}:</span><button class="btn sm" data-a="pfDoc:pdf">${typeof icon === 'function' ? icon('download') : ''}PDF</button><button class="btn sm" data-a="pfDoc:xlsx">${typeof icon === 'function' ? icon('download') : ''}Excel</button></div>`;
    h += `<p class="note" style="margin:8px 0 0">ส่งเป็นยอดรวมต่อสาขา (Finance ไม่เห็นเงินรายคน · เห็นชั่วโมง OT และผู้อนุมัติในเอกสารประกอบ) · Finance ตรวจที่ เอกสารประกอบเงินเดือน → Owner อนุมัติที่ Finance › อนุมัติ แล้วจึงเข้างบกำไรขาดทุน${d.status === 'posted' ? ' · ถ้าต้องแก้ ให้ Owner กลับรายการที่ Finance ก่อนแล้วส่งใหม่' : ''}</p></div>`;
    return h;
  }
  async function send(btn) {
    const m = S.month;
    return armed(btn, async () => {
      try {
        const r = await busy(btn, () => call('POST', 'payroll.send', { month: m }), 'กำลังส่ง…');
        toast(`ส่งเงินเดือน${thMonth(m)}ให้ Finance แล้ว ${fmt(r.total)} บาท · รอ Finance ตรวจ แล้ว Owner อนุมัติ`);
      } catch (e) { toast(e.message); }
      load(m, true);
    }, 'ยืนยันส่งเงินเดือนให้ Finance');
  }
  if (typeof ACT === 'object') {
    ACT.pfSend = (a, btn) => send(btn);
    ACT.pfDoc = (kind, btn) => busy(btn, () => window.PAYDOC.open(S.month, kind), 'กำลังสร้าง…').catch(e => toast(e.message));
  }
  // หน้า Payroll ถูกแยกเป็นเมนูย่อยโดย ot-report.js (run = Payroll) → ต่อท้ายที่หน้าคำนวณเงินเดือน ไม่ว่าไฟล์ไหนโหลดก่อน
  function wrap() {
    const mod = MODS.find(x => x.key === 'pay'); if (!mod) return;
    const tgt = (mod.subs || []).find(x => x.key === 'run') || mod;
    if (typeof tgt.view !== 'function' || tgt.view.__pf) return;
    const v0 = tgt.view;
    tgt.view = function () { const h = v0.apply(this, arguments); try { return panel() + h; } catch (e) { return h; } };
    tgt.view.__pf = 1;
  }
  wrap(); window.addEventListener('load', wrap);
  if (!document.getElementById('pf-css')) {
    const st = document.createElement('style'); st.id = 'pf-css';
    st.textContent = '.pf-box{margin-bottom:12px}.pf-row{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.pf-main{flex:1;min-width:200px;display:flex;flex-direction:column;gap:4px;align-items:flex-start}'
      + '.pf-v{font-weight:600;font-variant-numeric:tabular-nums}.pf-docs{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:10px}.pf-list{display:flex;flex-wrap:wrap;gap:6px 14px;margin-top:8px;font-size:13px;color:var(--muted)}';
    document.head.appendChild(st);
  }
  window.PAYROLL_FINANCE = { panel, ST };
})();
