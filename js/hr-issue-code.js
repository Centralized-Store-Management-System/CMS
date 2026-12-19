/* hr-issue-code.js — HR ออกรหัสเปิดใช้งานใหม่ เลือกพนักงานได้เอง (19 ธ.ค. 2569 · เจ้าของร้าน)
 * HR › Employees: ปุ่ม "ออกรหัสเปิดใช้งาน" ข้างปุ่มเพิ่มพนักงาน → ค้นหา/เลือกพนักงาน → ยืนยัน → ได้รหัส 6 หลัก (แสดงครั้งเดียว · ส่งเข้า LINE ถ้าผูกไว้)
 * ใช้ได้ทั้งคนที่ยังไม่เคยตั้ง PIN และคนลืม PIN (ตั้งแล้ว = PIN เดิมใช้ไม่ได้ทันที)
 * เซิร์ฟเวอร์ตัดสินสิทธิ์ (op hrEmpAccess + reissue · backoffice gas-overlay.ts GAS_OVERLAY_HR_CODE):
 *   HR = Staff / Manager ในสาขาที่ดูแล · HR Controller = Staff / Manager / HR ทุกสาขา · Owner / Controller / IT = Owner ที่หน้า Users เท่านั้น
 * ไม่แก้ mod-hr.js (ห่อ view) · ชุดทดสอบ tests/web/hr_issue_code_test.py */
(function () {
  'use strict';
  if (typeof modBy !== 'function' || typeof ACT !== 'object' || typeof API !== 'object') return;
  const e2 = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const canUse = () => typeof can === 'function' && (can('hr') || can('users'));
  const isCtrl = () => !!(S.me && (S.me.role === 'owner' || S.me.role === 'verifier'));
  const BTN = '<button class="btn" data-a="hrIssueCode">🔑 ออกรหัสเปิดใช้งาน</button>';
  /** พนักงานที่ออกรหัสให้ได้ (กรองตามที่เซิร์ฟเวอร์อนุญาต · เซิร์ฟเวอร์ตรวจซ้ำ) */
  function targets() {
    const owner = S.me && S.me.role === 'owner', ctrl = isCtrl();
    const okRole = owner ? ['staff', 'manager', 'hr'] : ctrl ? ['staff', 'manager', 'hr'] : ['staff', 'manager'];
    const meEmp = S.me && S.me.empId;
    const list = (typeof activeEmps === 'function' ? activeEmps(true) : (S.t.employees || []).filter(e => e.status !== 'ลาออก'));
    return list.filter(e => e.id !== meEmp && okRole.indexOf(String(e.role || '')) >= 0)
      .sort((a, b) => String(a.branch || '').localeCompare(String(b.branch || '')) || String(a.code || '').localeCompare(String(b.code || '')));
  }
  const nm = e => (typeof fullName === 'function' ? fullName(e) : (e.firstName || e.nickname || e.code));
  const br = e => (typeof branchName === 'function' ? branchName(e.branch) : (e.branch || ''));
  function row(e) {
    return `<button type="button" class="hic-row" data-hic="${e2(e.id)}" data-q="${e2((nm(e) + ' ' + (e.code || '') + ' ' + (e.position || '') + ' ' + br(e)).toLowerCase())}">
      <span class="hic-av">${e2(String(e.nickname || e.firstName || e.code || '?').slice(0, 3))}</span>
      <span class="hic-t"><b>${e2(nm(e))}</b><small>${e2([e.code, e.position, br(e)].filter(Boolean).join(' · '))}</small></span><span class="hic-go">เลือก ›</span></button>`;
  }
  const CSS = `<style>.hic-search{width:100%;box-sizing:border-box;height:44px;border:1.5px solid var(--line,#d6e2db);border-radius:12px;padding:0 14px;font:inherit;font-size:15px;margin:4px 0 10px}
    .hic-list{max-height:52vh;overflow:auto;display:flex;flex-direction:column;gap:6px}
    .hic-row{display:flex;align-items:center;gap:12px;width:100%;text-align:left;border:1px solid var(--line,#e1e9e3);background:#fff;border-radius:12px;padding:10px 12px;cursor:pointer;font:inherit}
    .hic-row:hover{border-color:#17694A;background:#F1F8F4}.hic-av{width:38px;height:38px;border-radius:50%;background:#E1F5EE;color:#0F6E56;display:flex;align-items:center;justify-content:center;font-size:12.5px;font-weight:600;flex:none}
    .hic-t{flex:1;min-width:0;display:flex;flex-direction:column}.hic-t small{color:#6b7a70;font-size:12.5px}.hic-go{color:#17694A;font-size:13px;white-space:nowrap}
    .hic-warn{background:#FFF7E8;border:1px solid #F2D7A6;color:#7A4B00;border-radius:12px;padding:10px 12px;font-size:13.5px;line-height:1.55;margin:10px 0}</style>`;
  function pickSheet() {
    const list = targets();
    const sh = openSheet(`${CSS}<h3>ออกรหัสเปิดใช้งาน</h3>
      <p class="muted" style="margin:0 0 8px">เลือกพนักงาน — ใช้ได้ทั้งพนักงานใหม่ที่ยังไม่ตั้ง PIN และคนที่ลืม PIN${isCtrl() ? '' : ' (เฉพาะ Staff / Manager ในสาขาที่คุณดูแล)'}</p>
      <input class="hic-search" type="search" placeholder="ค้นหา ชื่อ · รหัสพนักงาน · ตำแหน่ง · สาขา" data-hic-q autocomplete="off">
      <div class="hic-list">${list.map(row).join('') || '<p class="muted">ไม่มีพนักงานที่ออกรหัสให้ได้</p>'}</div>
      <div class="actions"><span class="grow"></span><button class="btn" data-a="close">ปิด</button></div>`);
    const q = sh.querySelector('[data-hic-q]');
    if (q) { q.addEventListener('input', () => { const t = q.value.trim().toLowerCase(); sh.querySelectorAll('.hic-row').forEach(r => { r.style.display = !t || r.dataset.q.includes(t) ? '' : 'none'; }); }); if (matchMedia('(pointer:fine)').matches) q.focus(); }
    sh.addEventListener('click', ev => { const b = ev.target.closest('[data-hic]'); if (b) confirmSheet(b.dataset.hic); });
  }
  function confirmSheet(empId) {
    const e = (typeof empById === 'function' ? empById(empId) : null) || { id: empId };
    closeSheet();
    const sh = openSheet(`${CSS}<h3>ออกรหัสเปิดใช้งานให้ ${e2(nm(e))}</h3>
      <p class="muted" style="margin:0">${e2([e.code, e.position, br(e)].filter(Boolean).join(' · '))}</p>
      <div class="hic-warn">ถ้าคนนี้เคยตั้ง PIN แล้ว <b>PIN เดิมจะใช้ไม่ได้ทันที</b> ต้องใช้รหัสใหม่ตั้ง PIN ใหม่ · รหัสแสดงครั้งเดียว หมดอายุใน 7 วัน · ผูก LINE ไว้ระบบส่งรหัสเข้า LINE ให้ด้วย</div>
      <div class="actions"><button class="btn" data-a="hrIssueCode">‹ เลือกคนอื่น</button><span class="grow"></span><button class="btn primary" data-hic-ok>ออกรหัส</button></div>`);
    sh.querySelector('[data-hic-ok]').addEventListener('click', async ev => {
      try {
        const r = await busy(ev.currentTarget, () => API.write({ op: 'hrEmpAccess', empId, reissue: 1 }), 'กำลังออกรหัส…');
        closeSheet();
        if (typeof showSetupCode === 'function') showSetupCode(r, { name: nm(e), username: r.username, empId });
        else openSheet(`<h3>รหัสเปิดใช้งานของ ${e2(nm(e))}</h3><p>ชื่อผู้ใช้ <b>${e2(r.username)}</b> · รหัส <b class="kcode big">${e2(r.setupCode)}</b></p><div class="actions"><span class="grow"></span><button class="btn primary" data-a="close">ปิด</button></div>`);
      } catch (x) { toast((x && x.message) || String(x)); }
    });
  }
  ACT.hrIssueCode = () => { if (!canUse()) return toast('ต้องมีสิทธิ์ HR'); closeSheet(); pickSheet(); };
  // ปุ่มข้าง "เพิ่มพนักงาน" (HR › Employees)
  const m = modBy('hr');
  const wrapView = o => {
    if (!o || typeof o.view !== 'function' || o.__hic) return; const v0 = o.view; o.__hic = 1;
    o.view = function () { const h = v0.apply(this, arguments); return canUse() && typeof h === 'string' && h.includes('data-a="newEmp"') && !h.includes('data-a="hrIssueCode"') ? h.replace('<button class="btn primary" data-a="newEmp">', BTN + '<button class="btn primary" data-a="newEmp">') : h; };
  };
  if (m) { wrapView(m); (m.subs || []).forEach(wrapView); }
  window.HR_ISSUE_CODE = { targets };
})();
