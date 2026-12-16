/* ป้ายชื่อ Finance Controller App / HR Controller App ในหลังร้าน (16 ธ.ค. 2569 · เจ้าของร้าน)
 * เปิดจากแอป Controller (index.html?app=fin|hr หรือจำไว้ใน sessionStorage ของแท็บนี้):
 *  - หน้า Sign in / ชื่อแท็บ / ป้ายใต้ชื่อระบบ = ชื่อแอปนั้น
 *  - เข้าได้เฉพาะ Controller (กลุ่มระบบ verifier) และ Owner (ไว้ทดสอบ) — คนอื่นออกจากระบบพร้อมข้อความ
 * ต่อยอด portal-title.js (wrap renderNav / renderLogin) ไม่แก้ไฟล์เดิม · ไม่ใช่การกันสิทธิ์ (เซิร์ฟเวอร์ตรวจเอง) */
(function () {
  const NAMES = { fin: 'Finance Controller', hr: 'HR Controller' };
  let app = (new URLSearchParams(location.search).get('app') || '').toLowerCase();
  try {
    if (NAMES[app]) sessionStorage.setItem('amz.ctrlApp', app);
    else app = sessionStorage.getItem('amz.ctrlApp') || '';
  } catch (e) { /* */ }
  if (!NAMES[app]) return;
  const NAME = NAMES[app], APP = NAME + ' App', PORTAL = NAME + ' Portal';
  window.CTRL_APP = app;
  const allowed = () => typeof S !== 'undefined' && S.me && (S.me.role === 'verifier' || S.me.role === 'owner');

  function label() {
    document.title = document.title.replace(/^(\(\d+\) )?.*$/, (m, n) => (n || '') + PORTAL);
    if (typeof ALERT !== 'undefined') ALERT.base = PORTAL;
    const sub = document.getElementById('sb-shop');
    if (sub && sub.dataset.ctrl !== app) { sub.dataset.ctrl = app; sub.textContent = PORTAL; }
  }
  // หน้า Sign in อาจวาดก่อนไฟล์นี้โหลด → ตามแก้ทุกครั้งที่ #root เปลี่ยน
  function patchLogin() {
    const small = document.querySelector('.login-card .brand small');
    if (small && small.textContent !== APP) small.textContent = APP;
    const inp = document.getElementById('lg-code');
    if (inp && !inp.dataset.ctrl) { inp.dataset.ctrl = app; inp.placeholder = app === 'fin' ? 'เช่น f_somchai' : 'เช่น h_somchai'; }
  }
  const watch = () => { const root = document.getElementById('root'); patchLogin(); if (root) new MutationObserver(patchLogin).observe(root, { childList: true, subtree: true }); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch); else watch();
  if (typeof renderNav === 'function') {
    const orig = renderNav;
    renderNav = function () {
      if (typeof S !== 'undefined' && S.me && !allowed()) {
        const msg = 'แอปนี้ใช้ได้เฉพาะ ' + NAME + ' — กรุณาใช้แอปของตำแหน่งคุณ';
        setTimeout(() => { if (typeof logout === 'function') logout().then(() => { const e = document.getElementById('lg-err'); if (e) e.textContent = msg; }); }, 0);
        return;
      }
      const r = orig.apply(this, arguments);
      label();
      return r;
    };
  }
  setInterval(() => { if (typeof S !== 'undefined' && S.me && allowed()) label(); }, 3000);
})();
