/* แอป Owner (Owner & IT) > สาขา: ดูทุกสาขา เปลี่ยนชื่อสาขา + สถานะซิงก์กับระบบออเดอร์ (56_BranchSync.gs) — ไฟล์แยก ไม่แตะ owner.js
 * แก้แล้วซิงก์ไประบบออเดอร์ (Line-Order) อัตโนมัติภายใน 1 นาที */
(function () {
  const esc4 = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  let data = null, edit = '', loading = false;
  function html() {
    if (!data) return '<p class="loading">กำลังโหลด…</p>';
    const rows = data.rows || [];
    return `<h2 style="margin:0 0 4px">สาขา</h2><p class="muted" style="margin:0 0 12px">ชื่อสาขายึดจากที่นี่ แก้แล้วซิงก์ไประบบออเดอร์ (Live Orders / Web Admin Portal / LINE สั่งอาหาร) เองภายใน 1 นาที</p>
      <div class="group">${rows.map(b => edit === b.id
        ? `<div class="row static" data-br="${esc4(b.id)}"><span class="main" style="flex:1"><span class="t">${esc4(b.code)}</span><input id="br-name" class="field" style="width:100%;margin-top:6px" maxlength="80" value="${esc4(b.name)}" aria-label="ชื่อสาขาใหม่"></span><span class="mini"><button class="btn sm" data-brx="cancel">ยกเลิก</button><button class="btn sm primary" data-brx="save">บันทึก</button></span></div>`
        : `<div class="row static" data-br="${esc4(b.id)}"><span class="main"><span class="t">${esc4(b.name)} <span class="muted">${esc4(b.code)}</span>${b.status === 'ปิด' ? ' <span class="chip">ปิด</span>' : ''}</span><span class="s">${b.synced ? '<span class="chip ok">ซิงก์แล้ว</span> ระบบออเดอร์: ' + esc4(b.orderName) : b.orderCode ? '<span class="chip warn">รอซิงก์</span> ระบบออเดอร์ยังเป็น: ' + esc4(b.orderName) : '<span class="chip warn">รอสร้างในระบบออเดอร์</span>'}</span></span><span class="mini"><button class="btn sm" data-brx="edit">เปลี่ยนชื่อ</button></span></div>`).join('') || '<p class="empty">ยังไม่มีสาขา</p>'}</div>
      <p class="muted" style="margin-top:10px">ตรวจระบบออเดอร์ล่าสุด ${data.at ? new Date(data.at).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }) : '-'} · <button class="linkbtn" data-brx="reload">รีเฟรช</button></p>`;
  }
  const paint = () => { const m = document.getElementById('oc-main'); if (m && OC.view === 'branches') m.innerHTML = html(); };
  async function load() {
    if (loading) return; loading = true;
    try { data = await ocCall('branchList'); paint(); }
    catch (e) { if (e.code === 'SESSION' || e.code === 'PERM') { OC.after = 'branches'; return ocLogin(e.message); } const m = document.getElementById('oc-main'); if (m) m.innerHTML = `<p class="status bad">${esc4(e.message)}</p>`; }
    finally { loading = false; }
  }
  new MutationObserver(() => {
    if (typeof OC === 'undefined' || !OC.me) return;
    const side = document.querySelector('.oc-side');
    // เดิมยึดกับ a[data-oc="home"] ซึ่งไม่มีอยู่จริงใน nav ของ owner.js → ลิงก์สาขาไม่เคยถูกแทรกเลย
    // เปลี่ยนมาวางต่อจาก IT Control Center (กลุ่มตั้งค่าระบบ) ถ้าไม่เจอก็ต่อท้ายแถบเมนู ไม่ผูกกับเมนูใดเมนูเดียว
    if (side && !side.querySelector('a[data-oc="branches"]')) {
      const link = `<a href="#branches" data-oc="branches"${OC.view === 'branches' ? ' aria-current="page"' : ''}>${icon('branch')}<span class="l">สาขา</span><span class="sh">สาขา</span></a>`;
      const after = side.querySelector('a[data-oc="control"]');
      if (after) after.insertAdjacentHTML('afterend', link); else side.insertAdjacentHTML('beforeend', link);
      fitNav();
    }
    if (OC.view !== 'branches') return;
    const t = document.querySelector('.oc-top .t b'); if (t && t.textContent !== 'สาขา') t.textContent = 'สาขา';
    const m = document.getElementById('oc-main');
    if (m && m.querySelector('.loading') && !loading) { if (data) paint(); load(); }
  }).observe(document.body, { childList: true, subtree: true });
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-brx]'); if (!b || OC.view !== 'branches') return;
    const a = b.dataset.brx, id = (b.closest('[data-br]') || {}).dataset?.br;
    if (a === 'reload') return load();
    if (a === 'edit') { edit = id; paint(); const i = document.getElementById('br-name'); if (i) { i.focus(); i.select(); } return; }
    if (a === 'cancel') { edit = ''; return paint(); }
    if (a === 'save') {
      const name = document.getElementById('br-name').value.trim();
      try { data = await busy(b, () => ocCall('branchRename', { id, name }), 'กำลังบันทึก…'); edit = ''; paint(); toast('เปลี่ยนชื่อแล้ว · ซิงก์ระบบออเดอร์ภายใน 1 นาที'); setTimeout(load, 75000); }
      catch (x) { toast(x.message); }
    }
  });
  // มือถือ: แถบเมนูล่างแบ่งช่องตามจำนวนปุ่มจริง (เดิมตรึงไว้ 7 ช่อง พอเมนูเกิน 7 แล้วบีบจนกดไม่ได้)
  // ถ้าปุ่มมากกว่าที่จอรับได้ ให้เลื่อนข้างในแถบ ไม่บีบปุ่มให้เล็กลงเรื่อยๆ
  const st = document.createElement('style');
  st.textContent = '@media (max-width:860px){.oc-side{grid-template-columns:repeat(var(--oc-nav-n,7),minmax(64px,1fr))!important;overflow-x:auto;scrollbar-width:none}.oc-side::-webkit-scrollbar{display:none}}';
  document.head.appendChild(st);
  function fitNav() {
    const side = document.querySelector('.oc-side'); if (!side) return;
    const n = side.querySelectorAll('a[data-oc]').length;
    if (n) side.style.setProperty('--oc-nav-n', String(n));
  }
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'br-name') { const s = document.querySelector('[data-brx="save"]'); if (s) s.click(); } });
})();
