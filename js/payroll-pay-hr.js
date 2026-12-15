/* Payroll › ยืนยันผลการจ่ายเงินเดือน (15 ธ.ค. 2569 · เจ้าของร้าน)
 * HR Controller ส่ง → Finance Controller ตรวจ → Owner อนุมัติ (เข้า P&L) → Finance Controller จ่าย + หลักฐาน → **HR Controller ยืนยัน** → เสร็จ
 * แสดงใต้กล่อง "ส่งเงินเดือนให้ Finance" (payroll-finance.js) เมื่อ Owner อนุมัติแล้ว · เซิร์ฟเวอร์ finance-api payroll.confirm ตรวจสิทธิ์ HR/payroll/Owner
 * ไฟล์ใหม่ ไม่แก้ mod-payroll.js / payroll-finance.js — ต่อท้าย view ของเมนู Payroll */
(function () {
  'use strict';
  if (typeof MODS === 'undefined' || typeof S !== 'object') return;
  const API = String(window.AMZ_API || '').replace(/\/backoffice[^/]*$/, '') + '/finance-api';
  const ST = {}, busyM = {};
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
    call('GET', 'payroll-status', { month: m }).then(d => { ST[m] = d; }, () => { ST[m] = {}; })
      .finally(() => { busyM[m] = false; if (S.route && S.route.mod === 'pay' && (!S.route.sub || S.route.sub === 'run')) App.render(); });
  }
  function panel() {
    if (!allowed()) return '';
    const m = S.month, d = ST[m];
    if (!d) { load(m); return ''; }
    if (d.status !== 'posted' || !d.pay_status) return '';
    const p = d.payment;
    let h = `<div class="group pad pf-box"><div class="pf-row"><div class="pf-main"><b>จ่ายเงินเดือน · ${esc(thMonth(m))}</b>`;
    if (d.pay_status === 'completed') h += '<span class="chip ok">เสร็จ · ยืนยันผลการจ่ายแล้ว</span></div>';
    else if (d.pay_status === 'paid') h += '<span class="chip warn">Finance จ่ายแล้ว · รอ HR Controller ยืนยัน</span></div><button class="btn primary" data-a="ppConfirm">ยืนยันผลการจ่าย</button>';
    else h += `<span class="chip warn">Owner อนุมัติแล้ว · รอ Finance Controller จ่ายเงิน${d.net_payable ? ' ' + fmt(d.net_payable) + ' บาท' : ''}</span></div>`;
    h += '</div>';
    if (p) h += `<p class="note" style="margin:8px 0 0">โอน ${fmt(p.amount)} บาท · วันที่ ${esc(String(p.payment_date || '').slice(0, 10))} · อ้างอิง ${esc(p.reference || '')}${p.journal_number ? ' · ' + esc(p.journal_number) : ''}</p>`;
    if (d.pay_status === 'paid') h += '<p class="note" style="margin:6px 0 0">ตรวจกับพนักงาน / รายการโอนว่าได้รับเงินครบ แล้วกดยืนยัน</p>';
    return h + '</div>';
  }
  async function confirmPay(btn) {
    const m = S.month;
    return armed(btn, async () => {
      try { await busy(btn, () => call('POST', 'payroll.confirm', { month: m }), 'กำลังยืนยัน…'); toast('ยืนยันผลการจ่ายเงินเดือน' + thMonth(m) + 'แล้ว — เสร็จ'); }
      catch (e) { toast(e.message); }
      load(m, true);
    }, 'ยืนยันว่าพนักงานได้รับเงินเดือนครบ');
  }
  if (typeof ACT === 'object') ACT.ppConfirm = (a, btn) => confirmPay(btn);
  function wrap() {
    const mod = MODS.find(x => x.key === 'pay'); if (!mod) return;
    const tgt = (mod.subs || []).find(x => x.key === 'run') || mod;
    if (typeof tgt.view !== 'function' || tgt.view.__ppHr) return;
    const v0 = tgt.view;
    tgt.view = function () { const h = v0.apply(this, arguments); try { return panel() + h; } catch (e) { return h; } };
    Object.keys(v0).forEach(k => { tgt.view[k] = v0[k]; });   // คงธงของตัวห่อเดิม (__pf) ไม่ให้ payroll-finance.js ห่อซ้ำตอน load
    tgt.view.__ppHr = 1;
  }
  wrap(); window.addEventListener('load', wrap);
})();
