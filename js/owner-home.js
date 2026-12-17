/* ลิงก์เดียว (17 ธ.ค. 2569 · เจ้าของร้าน): Owner เข้าระบบจากลิงก์หลัก (index.html) → หน้าเลือก 2 ปุ่มก่อน หน้าตาแบบหน้าแรกแอป Owner เดิม (เต็มจอ พื้นเขียว การ์ดขาว)
 *   จัดการร้าน = อยู่หน้านี้ต่อ (Owner Portal) · ระบบ IT = owner.html#it (ใช้ session เดิม ไม่ใส่รหัสซ้ำ — owner.js อ่าน amz.tok)
 * - แสดงครั้งเดียวต่อแท็บ (sessionStorage) · มาจากแอป Owner (?from=owner) = เลือกมาแล้ว ไม่แสดง
 * - คนอื่นไม่แสดง: Controller → Controller Portal · Staff → Staff Portal (controller-portal.js)
 * ไฟล์แยก ไม่แก้ app.js / owner.js · เป็นแค่ทางลัด สิทธิ์ระบบ IT ตรวจที่เซิร์ฟเวอร์เหมือนเดิม */
(function () {
  const KEY = 'amz.ownerHome';
  const seen = () => { try { return sessionStorage.getItem(KEY) === '1'; } catch (e) { return true; } };
  const mark = () => { try { sessionStorage.setItem(KEY, '1'); localStorage.setItem('amz.ownerSeen', '1'); } catch (e) { /* */ } };
  // amz.ownerSeen (เครื่องนี้เคยเข้าเป็น Owner) → owner-moved.js ให้หน้าแรกแอป Owner (2 ปุ่ม) แสดงได้หลังออกจากระบบ IT
  const st = document.createElement('style');
  st.textContent = `.oh-wrap{position:fixed;inset:0;z-index:9999;overflow:auto;display:grid;place-items:center;padding:24px 16px;
    background:radial-gradient(ellipse at 15% 10%,rgba(199,154,50,.22),transparent 35%),radial-gradient(ellipse at 90% 90%,rgba(58,153,111,.3),transparent 42%),linear-gradient(145deg,#073f30,#0b6045 60%,#124b39)}
  .oh-in{width:100%;max-width:640px;text-align:center}
  .oh-head{display:flex;gap:12px;align-items:center;justify-content:center;color:#fff;margin-bottom:22px;text-align:left}
  .oh-head .logo{width:48px;height:48px;border-radius:12px;background:#C29A3E;color:#10392A;display:grid;place-items:center}
  .oh-head .logo svg{width:26px;height:26px}.oh-head b{font-size:22px;font-weight:600;display:block}.oh-head small{color:#B8D2C3}
  .oh-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}
  .oh-b{display:flex;flex-direction:column;align-items:center;gap:6px;padding:26px 18px;border-radius:24px;border:1px solid rgba(255,255,255,.2);background:#fff;color:#10392A;text-decoration:none;font:inherit;cursor:pointer;box-shadow:0 16px 38px rgba(0,0,0,.2);transition:transform .15s}
  .oh-b:hover{transform:translateY(-2px)}.oh-b .ic{width:60px;height:60px;border-radius:16px;background:#e5f3ea;color:#07583f;border:1px solid #d9ecdf;display:grid;place-items:center}
  .oh-b .ic svg{width:28px;height:28px}.oh-b b{font-size:20px;font-weight:600}.oh-b small{color:#5B675F;font-size:13px;line-height:1.4}
  @media(max-width:520px){.oh-grid{grid-template-columns:1fr}}`;
  document.head.appendChild(st);

  function show() {
    if (document.getElementById('oh-wrap')) return;
    mark();
    const d = document.createElement('div');
    d.id = 'oh-wrap'; d.className = 'oh-wrap';
    const ic = n => { try { return typeof icon === 'function' ? icon(n) : ''; } catch (e) { return ''; } };
    const title = 'Store Operations & Workforce';   // ชื่อระบบ (ไม่ใช้ชื่อร้านบนหน้าเว็บ)
    d.innerHTML = `<div class="oh-in" role="dialog" aria-modal="true" aria-label="เลือกระบบ">
      <div class="oh-head"><span class="logo">${ic('cup')}</span><div><b>${String(title).replace(/[&<>"]/g, '')}</b><small>Owner Portal · Administrator for Owner</small></div></div>
      <div class="oh-grid">
        <button class="oh-b" type="button" data-oh="shop"><span class="ic">${ic('stock')}</span><b>จัดการร้าน</b><small>อนุมัติ ตารางงาน เวลาทำงาน เงินเดือน สต็อก บัญชี</small></button>
        <a class="oh-b" href="owner.html#it" data-oh="it"><span class="ic">${ic('admin')}</span><b>ระบบ IT</b><small>Super Advance IT · ตรวจ ซ่อม เร่งความเร็ว วิธีเข้าระบบ</small></a>
      </div></div>`;
    d.addEventListener('click', e => {
      const b = e.target.closest('[data-oh="shop"]');
      if (!b) return;
      d.remove();
      try { const u = new URL(location.href); u.searchParams.set('from', 'owner'); history.replaceState(history.state, '', u.pathname + u.search + u.hash); } catch (x) { /* */ }
    });
    document.body.appendChild(d);
  }
  function check() {
    if (typeof S === 'undefined' || !S.me || S.me.role !== 'owner') return;
    if (navigator.webdriver && !window.__OH_TEST) return;   // ชุดทดสอบอัตโนมัติเดิมไม่ให้หน้าเลือกบังจอ (ชุดทดสอบของไฟล์นี้เปิดเอง)
    if (seen() || new URLSearchParams(location.search).get('from') === 'owner') return mark();
    show();
  }
  window.OWNER_HOME = { show, check };
  // ออกจากระบบ → เข้าใหม่ถามเลือกระบบอีกครั้ง (17 ธ.ค. 2569 · เจ้าของร้าน: Owner ออกแล้วต้องกลับหน้าเมนู)
  if (typeof logout === 'function') {
    const lo = logout;
    logout = function () { try { if (typeof S !== 'undefined' && S.me && S.me.role === 'owner') sessionStorage.removeItem(KEY); } catch (e) { /* */ } return lo.apply(this, arguments); };
  }
  if (typeof renderNav === 'function') {
    const orig = renderNav;
    renderNav = function () { const r = orig.apply(this, arguments); try { check(); } catch (e) { /* */ } return r; };
  }
})();
