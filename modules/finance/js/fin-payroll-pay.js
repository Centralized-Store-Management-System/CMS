/* fin-payroll-pay.js — เงินเดือน ช่วงจ่ายเงิน ในหน้า Finance › บัญชี › เอกสารประกอบเงินเดือน (15 ธ.ค. 2569 · เจ้าของร้าน)
 *   Owner อนุมัติแล้ว → Finance Controller บันทึกจ่ายเงิน + เลขอ้างอิงการโอน (payroll.pay · ล้างเงินเดือนค้างจ่าย 2201)
 *   → HR Controller ยืนยันผลการจ่ายที่หน้า Payroll ของหลังร้าน (payroll.confirm) → เสร็จ
 * ค่าใช้จ่ายเงินเดือนเข้า P&L ตอน Owner อนุมัติแล้ว · ขั้นนี้แค่ล้างหนี้สิน
 * ไฟล์ใหม่ · fin-pages-paydocs.js เรียก FinPayrollPay.mount() ท้ายหน้า */
(function () {
  'use strict';
  const F = window.FIN; if (!F) return;
  const { esc } = F;
  const PAYERS = ['verifier', 'accountant', 'approver', 'owner'];   // ตรงกับ PAYERS ใน finance-api/payroll-pay.ts
  const fmt = v => (Number(v) || 0).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const thD = d => d ? new Date(String(d).slice(0, 10) + 'T00:00:00').toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: '2-digit' }) : '';
  const today = () => { const d = new Date(Date.now() + 7 * 3600e3); return d.toISOString().slice(0, 10); };
  const myRole = () => ((F.session || {}).actor || {}).role || '';

  async function mount(box, month) {
    if (!box) return;
    let st;
    try { st = await F.api.get('payroll-status', { month }); } catch (e) { box.innerHTML = ''; return; }
    if (!st || st.status !== 'posted') { box.innerHTML = ''; return; }
    const p = st.payment;
    let h = '<section class="fm-panel"><div class="fm-panel-head"><h2>จ่ายเงินเดือน</h2>';
    if (st.pay_status === 'completed') h += '<span class="fm-badge ok">เสร็จ · HR ยืนยันแล้ว</span></div>';
    else if (st.pay_status === 'paid') h += '<span class="fm-badge warn">จ่ายแล้ว · รอ HR Controller ยืนยัน</span></div>';
    else h += '<span class="fm-badge warn">Owner อนุมัติแล้ว · รอ Finance Controller จ่ายเงิน</span></div>';
    if (p) {
      h += `<dl class="fm-dl"><dt>ยอดโอน</dt><dd>${fmt(p.amount)} บาท</dd><dt>วันที่จ่าย</dt><dd>${esc(thD(p.payment_date))}</dd>
        <dt>อ้างอิง</dt><dd>${esc(p.reference || '')}</dd><dt>สมุดรายวัน</dt><dd>${esc(p.journal_number || '')}</dd></dl>`;
    } else if (PAYERS.includes(myRole())) {
      let acc = [];
      try { acc = ((await F.accounts()) || []).filter(a => a.account_type === 'asset' && (['cash', 'bank'].includes(a.system_key) || /^10/.test(String(a.account_code || '')))); } catch (_) { /* */ }
      h += `<p class="sub" style="margin:0 0 10px">ยอดเงินเดือนสุทธิที่ต้องโอนให้พนักงาน <b>${fmt(st.net_payable)} บาท</b> (เงินเดือนค้างจ่าย 2201) · ประกันสังคม / ภาษีหัก ณ ที่จ่าย นำส่งแยกตามกำหนด</p>
        <div class="fm-grid2"><label class="fm-field"><span>วันที่จ่าย</span><input type="date" id="ppDate" value="${today()}"></label>
        <label class="fm-field"><span>จ่ายจากบัญชี</span><select id="ppAcc">${acc.map(a => `<option value="${esc(a.id)}">${esc(a.account_code + ' ' + (a.account_name || ''))}</option>`).join('')}</select></label>
        <label class="fm-field"><span>เลขอ้างอิงการโอน / หลักฐาน</span><input id="ppRef" maxlength="120" placeholder="เช่น เลขที่รายการโอนจากธนาคาร"></label>
        <label class="fm-field"><span>หมายเหตุ</span><input id="ppNote" maxlength="500"></label></div>
        <div class="fm-toolbar" style="margin:10px 0 0"><button class="fm-btn fm-btn-primary" data-pp="pay">บันทึกจ่ายเงินเดือน</button></div>`;
    } else h += '<p class="sub" style="margin:0">รอ Finance Controller บันทึกจ่ายเงินเดือน</p>';
    h += '<p class="sub" style="margin:10px 0 0">ลำดับ: HR Controller ส่ง → Finance Controller ตรวจ → Owner อนุมัติ (เข้า P&L) → Finance Controller จ่าย + หลักฐาน → HR Controller ยืนยัน → เสร็จ</p></section>';
    box.innerHTML = h;
    const btn = box.querySelector('[data-pp="pay"]');
    if (btn) btn.onclick = async () => {
      const body = { month, payment_date: box.querySelector('#ppDate').value, account_id: box.querySelector('#ppAcc').value, reference: box.querySelector('#ppRef').value.trim(), note: box.querySelector('#ppNote').value.trim() };
      if (body.reference.length < 3) { F.toast('ใส่เลขอ้างอิงการโอน / หลักฐานการจ่าย', 'bad'); return; }
      if (!body.account_id) { F.toast('เลือกบัญชีที่จ่ายเงิน', 'bad'); return; }
      if (!(await F.ask('ยืนยันบันทึกจ่ายเงินเดือน', fmt(st.net_payable) + ' บาท · ลงบัญชีล้างเงินเดือนค้างจ่าย แล้วส่งให้ HR Controller ยืนยัน', { ok: 'บันทึกจ่าย' }))) return;
      if (await F.run(btn, () => F.api.post('payroll.pay', body), 'บันทึกจ่ายเงินเดือนแล้ว — รอ HR Controller ยืนยัน')) mount(box, month);
    };
  }
  window.FinPayrollPay = { mount };
})();
