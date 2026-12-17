/* ลิงก์เดียว (17 ธ.ค. 2569 · เจ้าของร้าน): Owner เข้าระบบจากลิงก์หลัก (index.html) → หน้าเลือก 2 ปุ่มก่อน เหมือนหน้าแรกแอป Owner
 *   จัดการร้าน = อยู่หน้านี้ต่อ (Owner Portal) · ระบบ IT = owner.html#it (ใช้ session เดิม ไม่ใส่รหัสซ้ำ — owner.js อ่าน amz.tok)
 * - แสดงครั้งเดียวต่อแท็บ (sessionStorage) · มาจากแอป Owner (?from=owner) = เลือกมาแล้ว ไม่แสดง
 * - คนอื่นไม่แสดง: Controller → Controller Portal · Staff → Staff Portal (controller-portal.js)
 * ไฟล์แยก ไม่แก้ app.js / owner.js · เป็นแค่ทางลัด สิทธิ์ระบบ IT ตรวจที่เซิร์ฟเวอร์เหมือนเดิม */
(function () {
  const KEY = 'amz.ownerHome';
  const seen = () => { try { return sessionStorage.getItem(KEY) === '1'; } catch (e) { return true; } };
  const mark = () => { try { sessionStorage.setItem(KEY, '1'); } catch (e) { /* */ } };
  const st = document.createElement('style');
  st.textContent = `.oh-wrap{position:fixed;inset:0;z-index:9999;display:grid;place-items:center;background:rgba(14,40,30,.55);backdrop-filter:blur(3px);padding:20px}
  .oh-card{background:#fff;border-radius:20px;padding:26px 22px;max-width:520px;width:100%;box-shadow:0 20px 60px rgba(0,0,0,.25)}
  .oh-card h2{margin:0 0 4px;font-size:20px}.oh-card p{margin:0 0 18px;color:#5b6b63;font-size:14px}
  .oh-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}
  .oh-b{display:flex;flex-direction:column;gap:6px;align-items:flex-start;text-align:left;padding:18px;border-radius:16px;border:1.5px solid #d9e6df;background:#f6faf8;cursor:pointer;font:inherit;color:#1d2b24;text-decoration:none}
  .oh-b:hover{border-color:#1E4D38}.oh-b b{font-size:17px}.oh-b small{color:#5b6b63;font-size:12px;line-height:1.5}
  @media(max-width:460px){.oh-grid{grid-template-columns:1fr}}`;
  document.head.appendChild(st);

  function show() {
    if (document.getElementById('oh-wrap')) return;
    mark();
    const d = document.createElement('div');
    d.id = 'oh-wrap'; d.className = 'oh-wrap';
    d.innerHTML = `<div class="oh-card" role="dialog" aria-modal="true" aria-label="เลือกระบบ">
      <h2>เลือกระบบ</h2><p>Owner Portal · Administrator for Owner</p>
      <div class="oh-grid">
        <button class="oh-b" type="button" data-oh="shop"><b>จัดการร้าน</b><small>อนุมัติ ตารางงาน เวลาทำงาน เงินเดือน สต็อก บัญชี</small></button>
        <a class="oh-b" href="owner.html#it" data-oh="it"><b>ระบบ IT</b><small>ตรวจ ซ่อม Executive Access วิธีเข้าระบบ อุปกรณ์</small></a>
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
  if (typeof renderNav === 'function') {
    const orig = renderNav;
    renderNav = function () { const r = orig.apply(this, arguments); try { check(); } catch (e) { /* */ } return r; };
  }
})();
