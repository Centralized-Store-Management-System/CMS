/* ป้ายชื่อ Finance Controller / HR Controller ในหลังร้าน (16–17 ธ.ค. 2569 · เจ้าของร้าน)
 * Controller ใช้หน้าจอชุดเดียวกับ Owner ("จัดการร้าน") แต่ป้ายเดิมขึ้น "Staff Portal" → เปลี่ยนเป็นของ Controller เสมอ
 * ไม่ว่าจะเข้าทางไหน (แอป Controller ?app=fin|hr · แอป Owner › จัดการร้าน · เว็บตรง)
 *  - ชื่อแท็บ / ป้ายใต้ชื่อระบบ = "Finance Controller Portal" / "HR Controller Portal"
 *  - ฝ่ายมาจาก ?app= ของแอป → Executive Access (exec-access-api · ฝ่ายจากเซิร์ฟเวอร์) → ชื่อตำแหน่ง (สำรอง)
 *  - ปุ่ม "เข้าสู่ระบบ IT" ไม่แสดงให้ Controller (Controller เข้าระบบ IT ไม่ได้ · owner-back.js)
 *  - ปุ่ม "ติดตั้งแอป" ติดตั้งแอปของ Controller (manifest ของฝ่ายนั้น)
 *  - ลิงก์เดียวเข้าได้ทุกคน (17 ธ.ค. 2569 · เจ้าของร้าน): เข้าระบบแล้วพาไป Portal ของตำแหน่งเอง ไม่ต้องใช้ลิงก์แยก
 *    Finance Controller → ?app=fin · HR Controller → ?app=hr · Staff/Manager/อื่น ๆ → Staff Portal (ตัด ?app= ออก) · Owner อยู่ Owner Portal
 *    (เปิดแอปผิดตัวก็ย้ายไปตัวที่ถูก ไม่ออกจากระบบ) · เปลี่ยนแค่ URL/ป้าย ไม่โหลดหน้าใหม่
 * ต่อยอด portal-title.js (wrap renderNav) ไม่แก้ไฟล์เดิม · เป็นแค่ป้าย ไม่ใช่การกันสิทธิ์ (เซิร์ฟเวอร์ตรวจเอง) */
(function () {
  const NAMES = { fin: 'Finance Controller', hr: 'HR Controller' };
  const MANIFEST = { fin: 'finance-controller.webmanifest', hr: 'hr-controller.webmanifest' };
  let fromApp = (new URLSearchParams(location.search).get('app') || '').toLowerCase();
  try {
    if (NAMES[fromApp]) sessionStorage.setItem('amz.ctrlApp', fromApp);
    else fromApp = sessionStorage.getItem('amz.ctrlApp') || '';
  } catch (e) { /* */ }
  if (!NAMES[fromApp]) fromApp = '';

  const me = () => (typeof S !== 'undefined' && S.me) || null;
  const isCtrl = () => !!me() && me().role === 'verifier';
  const allowed = () => !!me() && (me().role === 'verifier' || me().role === 'owner');

  // ฝ่ายของ Controller ที่เข้าระบบอยู่
  function groupOf() {
    if (!isCtrl()) return fromApp && allowed() ? fromApp : '';   // Owner เปิดแอป Controller (ทดสอบ) = ป้ายแอปนั้น
    const xa = window.EXEC_ACCESS;
    if (xa && (xa.grp === 'fin' || xa.grp === 'hr')) return xa.grp;
    try {
      const e = (S.t && S.t.employees || []).find(x => x.id === me().empId);
      if (e && /(^|[^a-z])hr([^a-z]|$)|human|บุคคล/i.test(String(e.position || ''))) return 'hr';
    } catch (e) { /* */ }
    return 'fin';
  }
  window.ctrlAppOf = groupOf;

  const st = document.createElement('style');
  st.textContent = 'body.ctrl-portal .side [data-ob]{display:none}';   // Controller เข้าระบบ IT ไม่ได้
  document.head.appendChild(st);

  // พาไป Portal ของตำแหน่ง (URL ?app= ตรงกับคนที่เข้าระบบ) — ไม่โหลดหน้าใหม่
  function route() {
    if (!me()) return;
    const want = isCtrl() ? groupOf() : (me().role === 'owner' ? fromApp : '');
    if (want === fromApp) return;
    fromApp = want;
    try { if (want) sessionStorage.setItem('amz.ctrlApp', want); else sessionStorage.removeItem('amz.ctrlApp'); } catch (e) { /* */ }
    const u = new URL(location.href);
    if (want) u.searchParams.set('app', want); else u.searchParams.delete('app');
    if (want) u.searchParams.delete('from');
    try { history.replaceState(history.state, '', u.pathname + u.search + u.hash); } catch (e) { /* */ }
  }

  let manifestFor = '';
  function label() {
    route();
    const g = groupOf();
    document.body.classList.toggle('ctrl-portal', !!g && isCtrl());
    if (!g || (!isCtrl() && !(fromApp && allowed()))) return;
    const PORTAL = NAMES[g] + ' Portal';
    document.title = document.title.replace(/^(\(\d+\) )?.*$/, (m, n) => (n || '') + PORTAL);
    if (typeof ALERT !== 'undefined') ALERT.base = PORTAL;
    const sub = document.getElementById('sb-shop');
    if (sub && sub.dataset.ctrl !== g) { sub.dataset.ctrl = g; sub.textContent = PORTAL; }
    if (manifestFor !== g) {   // ติดตั้งจากหน้านี้ = แอปของ Controller ฝ่ายนั้น
      manifestFor = g;
      const l = document.querySelector('link[rel="manifest"]');
      if (l) l.setAttribute('href', MANIFEST[g]);
    }
  }

  // หน้า Sign in ของแอป Controller (วาดก่อนไฟล์นี้โหลดได้ → ตามแก้ทุกครั้งที่ #root เปลี่ยน)
  function patchLogin() {
    if (!fromApp) return;
    const small = document.querySelector('.login-card .brand small');
    if (small && small.textContent !== NAMES[fromApp] + ' App') small.textContent = NAMES[fromApp] + ' App';
    const inp = document.getElementById('lg-code');
    if (inp && !inp.dataset.ctrl) { inp.dataset.ctrl = fromApp; inp.placeholder = fromApp === 'fin' ? 'เช่น f_somchai' : 'เช่น h_somchai'; }
  }
  const watch = () => { const root = document.getElementById('root'); patchLogin(); if (root) new MutationObserver(patchLogin).observe(root, { childList: true, subtree: true }); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch); else watch();

  if (typeof renderNav === 'function') {
    const orig = renderNav;
    renderNav = function () {
      route();   // เปิดแอป Controller แต่เป็นตำแหน่งอื่น → ไป Portal ของตัวเอง (ไม่ออกจากระบบ)
      const sub = document.getElementById('sb-shop'); if (sub) delete sub.dataset.ctrl;
      const r = orig.apply(this, arguments);
      label();
      return r;
    };
  }
  setInterval(() => { if (me()) label(); else document.body.classList.remove('ctrl-portal'); }, 2000);   // ฝ่ายจาก Executive Access มาทีหลัง
})();
