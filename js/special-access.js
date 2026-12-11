/* Special Access — เมนูที่ได้จากการขอสิทธิ์ (Staff Request › Access Request) แสดงเป็นกลุ่มแยกในแถบเมนูซ้าย (เจ้าของร้านขอ 11 ธ.ค. 2569)
 * - อ่านสิทธิ์เพิ่มรายคนที่ใช้งานอยู่ของตัวเองจาก staff-request-api?action=my-grants (iam_user_grants สถานะ active)
 * - แต่ละสิทธิ์ → เมนูของระบบที่ใช้สิทธิ์นั้น (m.perm) + วันหมดอายุ · หมดอายุ / Owner ยกเลิกสิทธิ์ → หายไปเอง
 * - สิทธิ์ในบัญชีเปลี่ยนที่เซิร์ฟเวอร์ (iam-auto-sync ทุกนาที) แต่ข้อมูลบัญชีในหน้าเว็บโหลดตอนเข้าระบบ
 *   → ถ้ารายการสิทธิ์ไม่ตรงกับบัญชีในหน้าเว็บ โหลดข้อมูลบัญชีใหม่ให้เอง (ไม่ต้องออกแล้วเข้าใหม่)
 * - เช็กตอนเปิดหน้า · ทุก 2 นาที · ตอนกลับมาที่แท็บ · เฉพาะหลังร้าน (index.html) ไม่โหลดใน LINE/แอปพนักงาน
 * ต่อยอด renderNav (wrap) ไม่แก้ app.js */
(function () {
  if (typeof renderNav !== 'function' || typeof NAV_ORDER === 'undefined') return;
  const URL_ = String(window.AMZ_API || '').replace(/\/backoffice[^/]*$/, '') + '/staff-request-api';
  const SA = { list: null, sig: '', busy: false, at: 0 };
  window.SPECIAL_ACCESS = SA;
  const esc_ = s => (typeof esc === 'function' ? esc(s) : String(s ?? ''));
  const dTH = s => { try { return new Date(s + 'T00:00:00').toLocaleDateString('th-TH', { day: 'numeric', month: 'short' }); } catch (_) { return s; } };

  /** เมนูที่ใช้สิทธิ์นี้ (เมนูที่ต้องใช้สิทธิ์นี้โดยตรง) */
  const modsOf = perm => NAV_ORDER.map(modBy).filter(m => m && (m.perm || []).includes(perm) && allowed(m));

  async function load() {
    if (SA.busy || !S.token || !S.me || S.me.role === 'owner') return;
    SA.busy = true;
    try {
      const r = await fetch(URL_ + '?action=my-grants', { method: 'POST', cache: 'no-store', headers: { 'content-type': 'application/json', 'x-cms-session': S.token, 'x-cms-kind': 'user' }, body: '{}' });
      const j = await r.json();
      if (!j.ok) return;
      const list = j.grants || [], sig = list.map(g => g.perm + '@' + (g.expires_at || '')).sort().join(',');
      const prev = SA.sig; SA.list = list; SA.sig = sig; SA.at = Date.now();
      const have = S.me.perms || [];
      // สิทธิ์ที่ได้แล้วแต่บัญชีในหน้าเว็บยังไม่มี (เพิ่งอนุมัติ) หรือรายการเปลี่ยน (ถูกถอน/หมดอายุ) → โหลดข้อมูลบัญชีใหม่
      const local = window.LOCAL_PERMS || new Set();   // สิทธิ์ที่เซิร์ฟเวอร์หลักไม่รู้จัก (payroll_view · reqadmin) ไม่มาในข้อมูลบัญชี → ไม่ต้องโหลดใหม่
      const stale = list.some(g => g.applied && !have.includes(g.perm) && !local.has(g.perm)) || (prev && prev !== sig);
      if (stale && SA.reloaded !== sig && typeof bootstrap === 'function') {   // โหลดใหม่ครั้งเดียวต่อชุดสิทธิ์ กันวน
        SA.reloaded = sig; await bootstrap(); if (typeof App === 'object') App.render(); }
      else renderNav(S.route && S.route.mod);
    } catch (_) { /* เชื่อมต่อไม่ได้ = ไม่แสดงกลุ่มนี้ เมนูปกติยังทำงาน */ }
    finally { SA.busy = false; }
  }

  function decorate() {
    const nav = document.getElementById('nav');
    if (!nav) return;
    const old = nav.querySelector('[data-special-access]'); if (old) old.remove();
    const rows = (SA.list || []).flatMap(g => modsOf(g.perm).map(m => ({ m, g })));
    if (!rows.length) return;
    const cur = S.route && S.route.mod;
    const seen = new Set();
    const html = rows.filter(({ m }) => !seen.has(m.key) && seen.add(m.key)).map(({ m, g }) =>
      `<a href="#${m.key}" data-mod="${m.mod}"${cur === m.mod ? ' aria-current="page"' : ''} title="ได้จากคำขอ ${esc_(g.no || '')}"><span class="ic">${icon(m.icon)}</span><span>${esc_(m.label)}<small style="display:block;opacity:.75;font-size:11px;font-weight:400">${g.expires_at ? 'ใช้ได้ถึง ' + esc_(dTH(g.expires_at)) : 'ใช้ได้ถาวร'}</small></span></a>`).join('');
    const box = document.createElement('div');
    box.dataset.specialAccess = '1';
    box.innerHTML = `<h4>Special Access</h4>${html}`;
    nav.insertBefore(box, nav.querySelector(':scope > h4'));   // ต่อจากเมนูบนสุด (Today …) ก่อนกลุ่ม People
  }

  const rn = renderNav;
  window.renderNav = renderNav = function () { const r = rn.apply(this, arguments); try { decorate(); } catch (_) { } return r; };
  const kick = () => { if (Date.now() - SA.at > 30000) load(); };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(); });
  setInterval(() => { if (!document.hidden) load(); }, 120000);
  // รอเข้าระบบเสร็จ (S.token / S.me) แล้วค่อยโหลดครั้งแรก
  const t0 = setInterval(() => { if (S.token && S.me) { clearInterval(t0); load(); } }, 1500);
})();
