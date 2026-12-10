/* แอป Owner > ระบบ IT > อุปกรณ์ — รวมเรื่องอุปกรณ์ไว้ที่เดียว (เดิมกระจาย 3 ที่)
 *
 * รอบแรกตามที่เจ้าของเลือก: "ดูได้ + ยกเลิกเครื่องได้" ยังไม่เปิดบังคับใช้ auth_profile
 * เพราะการเปิดมีความเสี่ยงล็อกคนออกจากระบบ (ตอนนี้ Auth Enforcement = OFF ทุก Scope)
 *
 * 3 ส่วนในหน้านี้
 * 1) เครื่องนี้ — ระบบ / อุปกรณ์ / ช่องทาง / Scope ที่ตรงกับเครื่องที่กำลังถืออยู่ (จาก window.AMZ_SCOPE)
 *    มีไว้เพื่อให้ไล่ปัญหาเฉพาะอุปกรณ์ได้ทันที ไม่ต้องเดาว่าเครื่องนี้ถูกจัดอยู่ Scope ไหน
 * 2) ช่องทาง × อุปกรณ์ ที่ลงทะเบียนไว้ — 18 Scope จาก it-control-center?public=1 (อ่านอย่างเดียว)
 *    ตั้งค่าธีม/Policy ยังทำที่เมนู IT Control Center ที่เดียวตามเดิม ไม่ทำให้มี 2 ที่
 * 3) เครื่องที่ผูกรหัสปลดล็อกไว้ — ดู/ยกเลิก (ocCall devices / devRevoke · เซิร์ฟเวอร์ 48_AppLock.gs)
 *    ย้ายมาจาก "วิธีเข้าระบบ" ซึ่ง js/owner-devices.js เคยแปะไว้ท้ายหน้า
 *
 * ที่อยู่ API ไม่ฝังโครงการไว้ในไฟล์นี้ — ประกอบจาก AMZ_API ใน js/config.js (กติกาใน AGENTS.md)
 * ไฟล์แยก ไม่แตะ owner.js (ยกเว้นรายการเดียวใน nav) — เอา <script> ออกคือย้อนกลับทั้งหมด
 */
(function () {
  const esc5 = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const APPS = { owner: 'แอป Owner', backoffice: 'เว็บหลังร้าน', backoffice_owner: 'จัดการร้าน (เปิดจากแอป Owner)', staff: 'แอปพนักงาน', line: 'LINE', register: 'หน้าลงทะเบียน' };
  const SURF = { web: 'เว็บ', installed_app: 'แอปที่ติดตั้ง', line_liff: 'ใน LINE' };
  const DEV = { pc: 'PC', mobile: 'มือถือ', ipad: 'iPad' };
  const ST = { active: ['ใช้งาน', 'ok'], locked: ['ถูกล็อก (ใส่ผิด)', 'bad'], revoked: ['ยกเลิกแล้ว', ''] };
  const D = { scopes: null, devs: null, err: '', loading: false };

  const devList = cls => String(cls || '').split('_').map(x => DEV[x] || x).join(' · ');

  function hereHtml() {
    const a = window.AMZ_SCOPE;
    if (!a) return '<div class="note">ยังอ่านข้อมูลเครื่องนี้ไม่ได้ (js/app-scope.js ไม่ได้โหลด)</div>';
    const bits = [['ระบบ', APPS[a.app] || a.app], ['อุปกรณ์', DEV[a.device] || a.device], ['ช่องทาง', SURF[a.surface] || a.surface], ['Scope', a.scope || 'ไม่พบ'], ['ธีมที่ใช้', a.pkg || '-']];
    return `<div class="group">${bits.map(([k, v]) => `<div class="row static"><span class="main"><span class="t">${esc5(k)}</span><span class="s">${esc5(v)}</span></span></div>`).join('')}</div>`;
  }

  function scopeHtml() {
    if (D.err) return `<p class="muted">อ่านรายการ Scope ไม่ได้: ${esc5(D.err)}</p>`;
    if (!D.scopes) return '<p class="loading">กำลังโหลดช่องทางและอุปกรณ์…</p>';
    const rows = D.scopes.slice().sort((x, y) => String(x.app_key).localeCompare(String(y.app_key)) || String(x.surface).localeCompare(String(y.surface)));
    const byApp = {};
    rows.forEach(r => { (byApp[r.app_key] = byApp[r.app_key] || []).push(r); });
    const mine = (window.AMZ_SCOPE || {}).scope;
    return Object.keys(byApp).map(app => `<h3 class="h3" style="margin-top:14px">${esc5(APPS[app] || app)}</h3><div class="group">${byApp[app].map(r => {
      const login = (r.auth_profile && r.auth_profile.login) || '';
      return `<div class="row static"><span class="main"><span class="t">${esc5(SURF[r.surface] || r.surface)} · ${esc5(devList(r.device_class))}${r.scope_key === mine ? ' <span class="chip ok">เครื่องนี้</span>' : ''}</span><span class="s">${esc5(r.scope_key)} · ธีม ${r.theme_enabled ? esc5(r.theme_package || 'เปิด') : 'ปิด (ใช้ของเดิม)'}${r.rollout_locked ? ' · 🔒 ล็อก' : ''}${login ? ' · เข้าระบบ: ' + esc5(login) : ''}</span></span></div>`;
    }).join('')}</div>`).join('');
  }

  function devHtml() {
    if (!D.devs) return '<p class="loading">กำลังโหลดเครื่องที่ผูกไว้…</p>';
    const act = D.devs.filter(r => r.status === 'active').length;
    return `<p class="muted" style="margin:0 0 10px">Staff / Manager ที่ติดตั้งแอปบนมือถือ เข้าด้วยรหัส 6 หลัก ใช้งาน ${act} เครื่อง · ยกเลิกแล้วเจ้าตัวต้องเข้าด้วยชื่อผู้ใช้ + PIN ใหม่</p>
      <div class="group">${D.devs.length ? D.devs.map(r => { const s = ST[r.status] || [r.status, '']; return `<div class="row static" data-dev="${esc5(r.id)}"><span class="main"><span class="t">${esc5(r.name)} <span class="muted">(${esc5(r.username)})</span> <span class="chip ${s[1]}">${esc5(s[0])}</span></span><span class="s">${esc5(r.device || 'อุปกรณ์')} · ผูกเมื่อ ${esc5(r.createdAt)} · ใช้ล่าสุด ${esc5(r.lastAt || '-')}${r.note ? ' · ' + esc5(r.note) : ''}</span></span>${r.status === 'active' || r.status === 'locked' ? '<button class="btn sm" data-devx style="color:#B03535;border-color:#E3B5B5">ยกเลิกเครื่อง</button>' : ''}</div>`; }).join('') : '<div class="row static"><span class="main"><span class="s">ยังไม่มีใครผูกแอป</span></span></div>'}</div>`;
  }

  function paint() {
    if (typeof OC === 'undefined' || OC.view !== 'devices') return;
    ocMain(`<h1>อุปกรณ์</h1><p class="muted">ช่องทางและอุปกรณ์ทั้งหมดที่ระบบรองรับ และเครื่องที่ผูกรหัสปลดล็อกไว้ · ตั้งค่าธีมและ Policy ทำที่เมนู IT Control Center</p>
      <h2 style="margin:18px 0 4px">เครื่องนี้</h2>${hereHtml()}
      <h2 style="margin:26px 0 4px">ช่องทาง × อุปกรณ์ ที่ลงทะเบียนไว้${D.scopes ? ' (' + D.scopes.length + ')' : ''}</h2>${scopeHtml()}
      <h2 style="margin:26px 0 4px">เครื่องที่ผูกรหัสปลดล็อกไว้</h2>${devHtml()}`);
  }

  async function load() {
    if (D.loading) return; D.loading = true;
    try {
      const base = String(typeof AMZ_API === 'string' ? AMZ_API : '').replace(/\/[^/]*$/, '');
      const jobs = [];
      if (!D.scopes && base) {
        jobs.push(fetch(base + '/it-control-center?public=1', { cache: 'no-store' })
          .then(r => r.json()).then(j => { D.scopes = (j.rows || []).filter(r => r && r.scope_key); })
          .catch(e => { D.err = e.message || 'โหลดไม่สำเร็จ'; }));
      }
      if (!D.devs) jobs.push(ocCall('devices').then(r => { D.devs = r.rows || []; }).catch(() => { D.devs = []; }));
      await Promise.all(jobs);
      paint();
    } finally { D.loading = false; }
  }

  // แทรกเมนูเองเหมือน owner-branches.js: วางต่อจาก "สาขา" ถ้ายังไม่มีก็ต่อจาก IT Control Center
  new MutationObserver(() => {
    if (typeof OC === 'undefined' || !OC.me) return;
    if (OC.me.role !== 'owner') return;   // อุปกรณ์เป็นของ Owner คนเดียว — IT Manager ไม่เห็นเมนูนี้ (owner.js OC_OWNER_ONLY · เซิร์ฟเวอร์ 72_ITManager)
    const side = document.querySelector('.oc-side');
    if (side && !side.querySelector('a[data-oc="devices"]')) {
      const link = `<a href="#devices" data-oc="devices"${OC.view === 'devices' ? ' aria-current="page"' : ''}>${icon('admin')}<span class="l">อุปกรณ์</span><span class="sh">อุปกรณ์</span></a>`;
      const after = side.querySelector('a[data-oc="branches"]') || side.querySelector('a[data-oc="control"]');
      if (after) after.insertAdjacentHTML('afterend', link); else side.insertAdjacentHTML('beforeend', link);
    }
    if (OC.view !== 'devices') return;
    const t = document.querySelector('.oc-top .t b'); if (t && t.textContent !== 'อุปกรณ์') t.textContent = 'อุปกรณ์';
    const m = document.getElementById('oc-main');
    if (m && m.querySelector('.loading') && !D.loading) { paint(); load(); }
  }).observe(document.body, { childList: true, subtree: true });

  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-devx]'); if (!b || OC.view !== 'devices') return;
    if (!b.dataset.armed) { b.dataset.armed = '1'; b.textContent = 'แตะอีกครั้งเพื่อยกเลิก'; return; }
    try {
      const r = await busy(b, () => ocCall('devRevoke', { id: b.closest('[data-dev]').dataset.dev }), '…');
      D.devs = r.rows || []; paint(); toast('ยกเลิกเครื่องแล้ว');
    } catch (x) { toast(x.message); }
  });
})();
