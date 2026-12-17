/* Executive Access — หน้าเว็บหลังร้าน (17 ธ.ค. 2569 · เจ้าของร้าน)
 * Finance Controller / HR Controller เห็นเฉพาะเมนูที่ Owner เปิด (Owner App › Executive Access)
 * - ดึงเมนูที่เปิดจาก exec-access-api?action=my หลังเข้าระบบ (เฉพาะกลุ่มระบบ verifier)
 * - ซ่อนเมนูหลัก/เมนูย่อยที่ปิด (ใส่ perm ที่ไม่มีใครมีแทน → allowed()/allowedSubs() ใน app.js ซ่อนเอง ไม่แก้ app.js)
 * - เปิดตรงด้วย URL ไปหน้าที่ปิด → ขึ้น "ยังไม่เปิดให้ตำแหน่งของคุณ" (ไม่เด้งไปหน้าอื่นเงียบ ๆ)
 * - Finance (fin-core.js) และ Staff Request (staff-request.js) ถามผ่าน window.EXEC_ACCESS.route('#fin/…')
 * หน้าเว็บเป็นแค่การซ่อน — เซิร์ฟเวอร์ทุกตัวตรวจซ้ำเอง (finance-api · staff-request-api · hr-* · 75_ExecAccess.gs)
 * ไม่ใช่ Controller / เรียกไม่สำเร็จ = ไม่จำกัด (ไม่ล็อกคนออกเพราะเครือข่าย · เซิร์ฟเวอร์ยังกันอยู่)
 * หน้าดูอย่างเดียวที่เซิร์ฟเวอร์ให้ Controller อยู่แล้ว (17 ธ.ค. 2569 · เจ้าของร้าน: "เมนูต้องขึ้นตามที่ตั้ง"):
 *   Accounting › Monthly P&L / YTD P&L / Cost Insights ดึงจาก finance-api (pnl.ts · insights.ts อนุญาต Controller + ตรวจเมนูซ้ำ)
 *   → Owner เปิดเมนูไหน หน้าเว็บเติมสิทธิ์ดู "pnl" ให้เฉพาะหน้าเว็บ เพื่อให้เมนูขึ้น (VIEW_GRANT) · ไม่เพิ่มสิทธิ์ฝั่งเซิร์ฟเวอร์ */
(function () {
  const URL_ = String(window.AMZ_API || '').replace(/\/backoffice[^/]*$/, '') + '/exec-access-api';
  const DENY = '__exec_off__';
  const XA = window.EXEC_ACCESS = { grp: null, keys: null, byRoute: {}, known: new Set(), ready: false, allow: () => true, route: () => true };
  let loadedFor = '', saved = [];

  const tok = () => (typeof S !== 'undefined' && S.token) || '';
  const isCtrl = () => typeof S !== 'undefined' && S.me && S.me.role === 'verifier';

  function restore() {   // คืน perm เดิม (ออกจากระบบ / เปลี่ยนบัญชี)
    saved.forEach(([o, p]) => { if (p === undefined) delete o.perm; else o.perm = p; });
    saved = [];
  }
  function hide(o) { saved.push([o, o.perm]); o.perm = [DENY]; }

  // [สิทธิ์ดูที่หน้าเว็บต้องมีเพื่อให้เมนูขึ้น, เมนูที่ใช้สิทธิ์นี้และเซิร์ฟเวอร์ให้ Controller ดูได้แล้ว]
  const VIEW_GRANT = [['pnl', ['cms.acct.pnlm', 'cms.acct.pnlytd', 'cms.acct.insights']]];
  let granted = [];
  function grant() {
    if (!XA.keys || !isCtrl()) return;
    const p = Array.isArray(S.me.perms) ? S.me.perms : (S.me.perms = []);
    VIEW_GRANT.forEach(([perm, keys]) => {
      if (!p.includes(perm) && keys.some(k => XA.keys.has(k))) { p.push(perm); granted.push(perm); }
    });
  }
  function ungrant() {
    if (typeof S !== 'undefined' && S.me && Array.isArray(S.me.perms)) S.me.perms = S.me.perms.filter(k => !granted.includes(k));
    granted = [];
  }

  function apply() {
    restore();
    if (!XA.keys || typeof MODS === 'undefined') return;
    grant();
    MODS.forEach(m => {
      const k = 'cms.' + m.key;
      if (XA.byRoute['#' + m.key] === k && !XA.keys.has(k)) hide(m);
      (m.subs || []).forEach(s => { const sk = k + '.' + s.key; if (XA.known.has(sk) && !XA.keys.has(sk)) hide(s); });
    });
  }

  async function load() {
    if (!isCtrl()) { if (XA.keys) { XA.keys = null; XA.grp = null; restore(); ungrant(); } return; }
    const who = String(S.me.uid || S.me.code || '');
    if (loadedFor === who) return;
    loadedFor = who;
    try {
      const r = await fetch(URL_ + '?action=my', { cache: 'no-store', headers: { 'x-cms-session': tok() } });
      const j = await r.json();
      if (!j || !j.ok || !j.data || !j.data.grp) return;
      const d = j.data;
      XA.grp = d.grp; XA.keys = new Set(d.keys || []);
      XA.byRoute = {}; XA.known = new Set();
      (d.routes || []).forEach(([k, route]) => { XA.known.add(k); if (route && !(route in XA.byRoute)) XA.byRoute[route] = k; });
      XA.allow = key => !XA.keys || !XA.known.has(key) || XA.keys.has(key);
      // เส้นทางที่ไม่อยู่ในทะเบียน (หน้ารายละเอียด เช่น #fin/document) = ไม่จำกัดที่หน้าเว็บ (เซิร์ฟเวอร์ตรวจ action เอง)
      XA.route = route => { const k = XA.byRoute[route]; return !k || XA.allow(k); };
      XA.ready = true;
      apply();
      if (typeof App !== 'undefined' && App.shellReady) App.render();
    } catch (e) { loadedFor = ''; }
  }

  const denied = label => `<div class="note bad" style="margin:16px 0"><b>ยังไม่เปิดให้ตำแหน่งของคุณ</b><br><span class="muted">${String(label || 'หน้านี้').replace(/[&<>"]/g, '')} — ให้ Owner เปิดที่ Owner App › Executive Access</span></div>`;
  XA.denied = denied;

  if (typeof App === 'object' && typeof App.render === 'function') {
    const orig = App.render.bind(App);
    App.render = function () {
      grant();   // S.me ถูกโหลดใหม่ (Refresh) → เติมสิทธิ์ดูกลับก่อนวาดเมนู
      const r = orig.apply(this, arguments);
      if (isCtrl() && !XA.ready) load();
      if (!isCtrl() && XA.keys) { XA.keys = null; XA.grp = null; loadedFor = ''; restore(); ungrant(); }
      if (XA.keys) {
        const [mk, sk] = location.hash.replace('#', '').split('/');
        const mod = 'cms.' + mk, sub = mod + '.' + (sk || '');
        // เมนูย่อยของ Finance / Staff Request ตรวจในโมดูลเอง (fin-core.js · staff-request.js)
        const off = (XA.known.has(mod) && !XA.keys.has(mod)) || (sk && mk !== 'fin' && mk !== 'req' && XA.known.has(sub) && !XA.keys.has(sub));
        if (off && mk && mk !== 'menu') {
          const v = document.getElementById('view');
          if (v) v.innerHTML = denied('#' + mk + (sk ? '/' + sk : ''));
        }
      }
      return r;
    };
  }
  window.addEventListener('hashchange', () => { if (isCtrl() && !XA.ready) load(); });
})();
