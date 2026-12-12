/* แอปพนักงาน: ปุ่ม "ปิดยอดรายวัน" สำหรับ Manager สาขา (12 ธ.ค. 2569 · เจ้าของร้าน)
 * เปิดหน้า Accounting › Daily Sales ของหลังร้าน (บันทึกลงชีต "ยอดขายรายวัน" ที่เดียวกัน) — ยอดสะสมรายวัน
 * ไม่ส่งเข้ากำไรขาดทุนจนกว่า Owner จะปิดเดือน (Accounting › Monthly P&L)
 * เบา: ถามบทบาทครั้งเดียวต่อการเปิดแอป (staff-request-api meta) · ไม่โหลดข้อมูลหลังร้านในแอปนี้ */
(function () {
  'use strict';
  if (typeof C !== 'object' || !document.querySelector('script[src*="clock.js"]') || window.top !== window) return;   // ในหลังร้าน (iframe) มีเมนูอยู่แล้ว
  const API = String(window.AMZ_API || '').replace(/\/backoffice[^/]*$/, '') + '/staff-request-api';
  const KEY = 'amz.clock.role';
  let role = null, asking = false;
  const tok = () => (typeof S === 'object' && S.token) || '';
  function ask() {
    if (role !== null || asking || !tok()) return;
    const sr = window.SR_STATE && window.SR_STATE.meta;
    if (sr && sr.me) { role = sr.me.role || ''; return place(); }
    try { const c = JSON.parse(sessionStorage.getItem(KEY) || 'null'); if (c && c.t === tok().slice(-12)) { role = c.r; return place(); } } catch (e) { /* ไม่มีแคช */ }
    asking = true;
    fetch(API + '?action=meta', { method: 'POST', cache: 'no-store', headers: { 'content-type': 'application/json', 'x-cms-session': tok(), 'x-cms-kind': 'staff' }, body: '{}' })
      .then(r => r.json()).then(j => { role = (j && j.ok && j.me && j.me.role) || ''; try { sessionStorage.setItem(KEY, JSON.stringify({ t: tok().slice(-12), r: role })); } catch (e) { /* ไม่เป็นไร */ } place(); })
      .catch(() => { role = ''; }).finally(() => { asking = false; });
  }
  function place() {
    if (role !== 'manager' || document.getElementById('ds-open')) return;
    const anchor = document.getElementById('sr-open') || document.querySelector('.clock-tabs');
    if (!anchor) return;
    anchor.insertAdjacentHTML('afterend', `<a id="ds-open" class="btn sr-open" href="index.html#acct/sales" rel="noopener"><span><b>ปิดยอดรายวัน</b><small>บันทึกยอดขายหลังปิดร้าน · ดูยอดสะสมทั้งเดือน · โอนเข้ากำไรขาดทุนตอน Owner ปิดเดือน</small></span></a>`);
  }
  new MutationObserver(() => { if (role === null) ask(); else place(); }).observe(document.body, { childList: true, subtree: true });
})();
