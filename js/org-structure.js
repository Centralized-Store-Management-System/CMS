/* โครงสร้างองค์กร: แผนก → Role → ชื่อตำแหน่ง → พนักงาน → บัญชีผู้ใช้ = ข้อมูลชุดเดียวกัน (เจ้าของร้านกำหนด 9 ธ.ค. 2569)
 *
 * คำจำกัดความ (ห้ามปนกัน):
 *   Role        = ระดับในแผนก: Manager · Assistant Manager · Staff (เก็บที่ hr_positions.level = Management / Supervisory / Staff)
 *                 ทุกแผนกต้องมี Manager และ Staff · Assistant Manager มีหรือไม่มีก็ได้ · สิทธิ์ตั้งที่ Settings › Permissions › Role
 *   ชื่อตำแหน่ง = งานที่ทำ เช่น บาริสต้า แคชเชียร์ (Staff ของ MGR Shop) · Accounting (Staff ของ Finance) · Programmer, IT Security (Staff ของ IT)
 *   กลุ่มระบบ   = รหัส staff / manager / hr / admin / verifier เดิม (ใครเห็นรายชื่อใคร · role-groups.js) ตั้งตาม Role ของแผนก ไม่ให้เลือกเองรายคน
 *
 * ไฟล์นี้ (ต่อยอด ไม่แก้ไฟล์เดิม):
 *   1. ฟอร์มตำแหน่ง: ช่อง "ระดับ" → "Role" (Manager / Assistant Manager / Staff) · บังคับเลือกแผนก + Role ก่อนบันทึก (ตำแหน่งพิเศษ Final Verifier ยกเว้น)
 *      สิทธิ์ที่ใส่ให้ตอนเลือก Role = Role ของแผนกที่ใช้อยู่จริง (perm-roles.js) ชุดเดียวกับหน้า Settings
 *   2. HR › Positions: ผังองค์กร แผนก × Role ด้านบน + เตือนแผนกที่ขาด Manager/Staff และตำแหน่งที่ยังไม่ระบุแผนก/Role
 *   3. ฟอร์มพนักงาน: เลือกเป็นขั้น สังกัด → Role → ชื่อตำแหน่ง → สาขา (เฉพาะพนักงานร้าน) · บอกแผนก/Role/กลุ่มระบบ · กลุ่มระบบล็อกตามตำแหน่ง
 *   4. ฟอร์มบัญชีผู้ใช้: ผูกพนักงานแล้ว กลุ่มระบบ + สิทธิ์ ล็อกตามตำแหน่งของพนักงาน (iam_propagate เขียนทับอยู่แล้ว ไม่ให้แก้แล้วเด้งกลับ)
 * ฝั่งฐานข้อมูลคู่กัน: private.org_findings() ใน iam_auto_cycle (migration 20261209_org_structure_findings.sql) → IT Monitor */
'use strict';
(function () {
  if (typeof S !== 'object') return;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const LV = { Management: 'Manager', Supervisory: 'Assistant Manager', Staff: 'Staff' };
  const ORDER = ['Management', 'Supervisory', 'Staff'];
  const GROUP_TH = { staff: 'Staff (สาขา)', manager: 'Manager (สาขา)', hr: 'HR (Back Office)', admin: 'Admin (Back Office)', verifier: 'Controller (ผู้บริหาร)' };
  window.ORG_ROLE_TH = LV;
  const PP = () => window.PosPerms;
  const posList = () => (typeof HR_POSITIONS !== 'undefined' ? HR_POSITIONS : []);
  const deptList = () => (typeof HR_DEPARTMENTS !== 'undefined' ? HR_DEPARTMENTS : []).filter(d => d.status !== 'inactive');
  const deptOf = p => p ? (deptList().find(d => d.id === p.department_id) || null) : null;
  const tmplOf = p => (p && PP() ? PP().tmpl(p.id) : null);
  const special = p => { const t = tmplOf(p); return !!(t && t.role === 'verifier'); };
  /** แผนก / Role / กลุ่มระบบ ของตำแหน่ง */
  window.orgOfPos = p => {
    if (!p) return null;
    const d = deptOf(p), t = tmplOf(p);
    return { dept: d ? d.name : '', role: LV[p.level] || '', group: t && t.role ? t.role : '', special: special(p) };
  };
  const orgText = p => {
    const o = window.orgOfPos(p); if (!o) return '';
    if (o.special) return 'ตำแหน่งพิเศษ (ไม่อยู่ในระดับ) · กลุ่มระบบ ' + (GROUP_TH[o.group] || o.group);
    return [o.dept ? 'แผนก ' + o.dept : 'ยังไม่ระบุแผนก', o.role ? 'Role ' + o.role : 'ยังไม่ระบุ Role', o.group ? 'กลุ่มระบบ ' + (GROUP_TH[o.group] || o.group) : ''].filter(Boolean).join(' · ');
  };

  // ---------- 1. ฟอร์มตำแหน่ง ----------
  if (Array.isArray(window.POS_LEVELS)) {   // ใช้ array เดิมของ position-level.js (แก้ป้ายในที่เดิม ค่าเก็บเหมือนเดิม)
    const L = window.POS_LEVELS;
    L.splice(0, L.length, ['', 'เลือก Role'], ['Management', 'Manager — ผู้จัดการ'], ['Supervisory', 'Assistant Manager — ผู้ช่วย (ไม่บังคับ)'], ['Staff', 'Staff — ผู้ปฏิบัติงาน']);
  }
  // ตอนเลือกแผนก + Role ในฟอร์มตำแหน่ง ใส่สิทธิ์ตาม Role ของแผนกที่ใช้อยู่จริง (ชุดเดียวกับ Settings › Permissions › Role)
  if (window.LevelPresets && window.PermRoles && typeof window.PermRoles.roleOf === 'function') {
    const pf0 = window.LevelPresets.presetFor;
    window.LevelPresets.presetFor = function (dept, lv) {
      try { const c = window.PermRoles.roleOf(dept, lv); if (c && (c.role || c.perms.length)) return c; } catch (_) { }
      return pf0.apply(this, arguments);
    };
  }
  const relabel = (sh, k, text, help) => {
    const el = sh && sh.querySelector(`[data-k="${k}"]`); if (!el) return;
    const lb = el.id && sh.querySelector(`label[for="${el.id}"]`); if (lb) lb.textContent = text;
    if (help) { const f = el.closest('.field'); const h = f && f.querySelector('.help'); if (h) h.textContent = help; else if (f) f.insertAdjacentHTML('beforeend', `<span class="help">${esc(help)}</span>`); }
  };
  /* ฟอร์มเพิ่ม/แก้ตำแหน่ง = แบบเดียวกับฟอร์มพนักงาน (เจ้าของร้าน 9 ธ.ค. 2569 "ใช้หลักแบบฟอร์มเพิ่มพนักงาน")
   *   ตำแหน่ง = รายการชื่องานใต้ แผนก · Role (สร้างครั้งเดียว) · พนักงานเลือกจากรายการนี้
   *   1 แผนก → 2 Role → 3 ชื่อตำแหน่ง → 4 ทำงานที่ไหน (ประจำสาขา / ส่วนกลาง) · หน้าที่ · สถานะ
   *   ของเทคนิค (รหัสตำแหน่ง · กลุ่มระบบ · บทบาท Finance · สิทธิ์เมนู) ตั้งให้เองตาม Role ของแผนก → พับไว้ใน "ตั้งค่าขั้นสูง"
   *   รหัสตำแหน่งสร้างจากชื่ออังกฤษ (หรือ แผนก_Role_ลำดับ) — แก้เองได้ในขั้นสูง */
  const fieldOf = (sh, k) => { const el = sh.querySelector(`[data-k="${k}"]`); return el && el.closest('.field'); };
  function codeFrom(sh) {
    const en = (sh.querySelector('[data-k="name_en"]') || {}).value || '';
    let c = en.toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 24);
    if (c.length < 2) {
      const d = deptList().find(x => x.id === (sh.querySelector('[data-k="department_id"]') || {}).value);
      const lv = (sh.querySelector('[data-k="level"]') || {}).value;
      const base = ((d && d.department_code) || 'POS').slice(0, 12) + '_' + ({ Management: 'MGR', Supervisory: 'ASST', Staff: 'STAFF' }[lv] || 'POS');
      let n = 1; while (posList().some(p => p.position_code === base + '_' + n)) n++;
      c = base + '_' + n;
    }
    return c;
  }
  function reshapePos(sh, isNew) {
    const form = sh && sh.querySelector('.form'); if (!form || form.dataset.orgShaped) return;
    form.dataset.orgShaped = '1';
    const F = k => fieldOf(sh, k);
    // ลำดับ: แผนก · Role · ชื่อตำแหน่ง · ชื่ออังกฤษ · ทำงานที่ไหน · สถานะ · หน้าที่
    ['department_id', 'level', 'name_th', 'name_en', 't_scope', 'status', 'description'].map(F).filter(Boolean).forEach(f => form.appendChild(f));
    relabel(sh, 'name_en', 'ชื่อตำแหน่ง (อังกฤษ)', 'ใช้สร้างรหัสตำแหน่งให้อัตโนมัติ');
    relabel(sh, 't_scope', '4 · ทำงานที่ไหน', 'ประจำสาขา = พนักงานร้าน (ต้องเลือกสาขาตอนเพิ่มพนักงาน) · Back Office = HR / Finance / IT ไม่มีสาขาประจำ');
    const sc = sh.querySelector('select[data-k="t_scope"]');
    if (sc) [...sc.options].forEach(o => { if (o.value === 'assigned') o.text = 'ประจำสาขา (พนักงานร้าน)'; if (o.value === 'all') o.text = 'Back Office (ไม่มีสาขาประจำ)'; });
    // ของเทคนิค → พับไว้
    const adv = document.createElement('details'); adv.className = 'org-adv';
    adv.innerHTML = '<summary>ตั้งค่าขั้นสูง — รหัสตำแหน่ง · กลุ่มระบบ · บทบาท Finance · สิทธิ์เมนู <span class="muted">(ตั้งให้เองตาม Role ของแผนก)</span></summary><div class="form org-adv-in"></div>';
    const inner = adv.querySelector('.org-adv-in');
    ['position_code', 't_role', 't_fin', 't_perms'].map(F).filter(Boolean).forEach(f => inner.appendChild(f));
    form.after(adv);
    const sum = document.createElement('div'); sum.className = 'org-pos-sum'; sum.setAttribute('aria-live', 'polite'); adv.before(sum);
    const code = sh.querySelector('input[data-k="position_code"]');
    let autoCode = isNew || !code || !code.value;
    if (code) code.addEventListener('input', () => { autoCode = false; });
    const dS = sh.querySelector('select[data-k="department_id"]'), lS = sh.querySelector('select[data-k="level"]');
    // ทำงานที่ไหน: ตำแหน่งใหม่ตั้งตามตำแหน่งอื่นในแผนกเดียวกัน (MGR Shop = ประจำสาขา · HR/Finance = ส่วนกลาง)
    const guessScope = () => {
      if (!isNew || !sc || !dS) return;
      const ts = posList().filter(p => p.department_id === dS.value && p.status !== 'inactive').map(tmplOf).filter(t => t && t.set);
      if (!ts.length) return;
      const all = ts.filter(t => t.scope === 'all').length;
      const want = all * 2 >= ts.length ? 'all' : 'assigned';
      if ([...sc.options].some(o => o.value === want)) sc.value = want;
    };
    const upd = () => {
      if (autoCode && code) code.value = codeFrom(sh);
      const d = dS && deptList().find(x => x.id === dS.value), lv = lS && lS.value;
      const nm = (sh.querySelector('[data-k="name_th"]') || {}).value || '';
      const c = window.PermRoles && d && lv ? window.PermRoles.roleOf(d.id, lv) : null;
      const menus = c ? c.perms.map(k => { const p = (S.permList || []).find(x => x[0] === k); return p ? String(p[1]).split(' — ')[0] : k; }) : [];
      sum.innerHTML = d && lv && LV[lv]
        ? `<b>${esc(d.name)} › ${LV[lv]} › ${esc(nm || 'ชื่อตำแหน่ง')}</b><span>สิทธิ์ตาม Role ของแผนก: ${menus.length ? esc(menus.join(' · ')) : 'ยังไม่ได้ตั้ง (เห็นเฉพาะของตัวเอง) — ตั้งที่ Settings › Permissions › Role'}</span>`
        : '<span class="muted">เลือกแผนก และ Role — ระบบใส่กลุ่มระบบ สิทธิ์ และรหัสตำแหน่งให้เอง</span>';
    };
    if (dS) dS.addEventListener('change', () => { guessScope(); upd(); });
    sh.addEventListener('input', upd); sh.addEventListener('change', upd);
    if (isNew) guessScope();
    upd();
  }
  if (typeof openPosition === 'function') {
    const op0 = openPosition;
    openPosition = function (id) {
      const r = op0.apply(this, arguments);
      try {
        const sh = [...document.querySelectorAll('.sheet')].pop();
        relabel(sh, 'department_id', '1 · แผนก *');
        relabel(sh, 'level', '2 · Role *', 'Manager / Assistant Manager / Staff');
        relabel(sh, 'name_th', '3 · ชื่อตำแหน่ง *');
        relabel(sh, 't_role', 'กลุ่มระบบ (ใครเห็นรายชื่อใคร)');
        reshapePos(sh, !id);
      } catch (e) { console.warn('org-structure', e); }
      return r;
    };
  }
  // บังคับแผนก + Role ที่ต้นทาง (ทุกฟอร์มที่บันทึกตำแหน่งผ่าน hr-position-api)
  if (typeof hrPositionRequest === 'function') {
    const rq0 = hrPositionRequest;
    hrPositionRequest = async function (method, body) {
      if (body && body.action === 'save-position' && body.status !== 'inactive') {
        const cur = body.id ? posList().find(p => p.id === body.id) : null;
        const isSpecial = (cur && special(cur)) || body.t_role === 'verifier' || body.cms_role === 'verifier';
        if (!isSpecial) {
          if (!body.department_id) throw new Error('เลือกแผนกก่อนบันทึก — ทุกตำแหน่งต้องอยู่ในแผนก');
          if (!LV[body.level]) throw new Error('เลือก Role (Manager / Assistant Manager / Staff) ก่อนบันทึก — สิทธิ์ของตำแหน่งตั้งตาม Role ของแผนก');
        }
      }
      return rq0.apply(this, arguments);
    };
  }

  // ---------- 2. HR › Positions: ผังองค์กร ----------
  function orgChart() {
    if (typeof HR_POSITION_LOADED !== 'undefined' && !HR_POSITION_LOADED) return '';
    const act = posList().filter(p => p.status !== 'inactive'), ds = deptList();
    if (!ds.length) return '';
    const n = p => (S.t.employees || []).filter(e => e.status !== 'ลาออก' && PP() && (PP().posOfEmp(e) || {}).id === p.id).length;
    const miss = [], bad = act.filter(p => !special(p) && (!deptOf(p) || !LV[p.level]));
    const add = (d, lv) => `<button class="org-add" data-a="orgNewPos:${esc(d.id)}:${lv}" aria-label="เพิ่มตำแหน่ง ${esc(d.name)} ${LV[lv]}">+ เพิ่ม</button>`;
    const rows = ds.map(d => {
      const mine = act.filter(p => p.department_id === d.id);
      const lines = ORDER.map(lv => {
        const ps = mine.filter(p => p.level === lv && !special(p));
        if (!ps.length && lv !== 'Supervisory') miss.push(d.name + ' ขาด ' + LV[lv]);
        const empty = lv === 'Supervisory' ? '<span class="muted">ไม่บังคับ</span>' : '<span class="pr-warn">ยังไม่มีตำแหน่ง</span>';
        return `<div class="org-lv${!ps.length && lv === 'Supervisory' ? ' opt' : ''}"><span class="pr-badge ${lv === 'Management' ? 'mgr' : lv === 'Supervisory' ? 'asst' : 'staff'}">${LV[lv]}</span><span class="org-pos">${ps.length ? ps.map(p => `<button class="org-p" data-a="position:${esc(p.id)}">${esc(p.name_th)} <span class="muted">${n(p)} คน</span></button>`).join('') : empty}${add(d, lv)}</span></div>`;
      }).join('');
      const sp = mine.filter(p => special(p));
      const people = mine.reduce((t, p) => t + n(p), 0);
      return `<section class="org-dept"><div class="org-dh">${d.dept_no ? `<span class="chip" title="รหัสแผนก (ถาวร · ใช้อ้างในค่าใช้จ่ายและงบ)">${esc(d.dept_no)}</span> ` : ''}<b>${esc(d.name)}</b><span class="muted">${mine.length} ตำแหน่ง · ${people} คน</span>${['owner', 'admin'].includes(S.me && S.me.role) ? ` <button class="org-add" data-a="orgRenameDept:${esc(d.id)}">เปลี่ยนชื่อ</button>` : ''}</div>${lines}${sp.length ? `<div class="org-lv"><span class="pr-badge sp">พิเศษ</span><span class="org-pos">${sp.map(p => `<button class="org-p" data-a="position:${esc(p.id)}">${esc(p.name_th)} <span class="muted">${n(p)} คน</span></button>`).join('')}</span></div>` : ''}</section>`;
    }).join('');
    const warn = (miss.length || bad.length) ? `<div class="pr-check warn">${miss.length ? `<b>แผนกที่ยังไม่ครบ:</b> ${miss.map(esc).join(' · ')} — กด "+ เพิ่ม" ในแถวนั้นได้เลย<br>` : ''}${bad.length ? `<b>ตำแหน่งที่ยังไม่ระบุแผนก/Role:</b> ${bad.map(p => esc(p.name_th)).join(', ')} — กดแก้ไขแล้วเลือกให้ครบ` : ''}</div>` : '<div class="pr-check ok"><b>ทุกแผนกมีตำแหน่งครบทั้ง Manager และ Staff</b></div>';
    return `${warn}<div class="org-grid">${rows}</div>`;
  }
  /* HR › Positions: ผังองค์กรเป็นรายการหลัก (เจ้าของร้าน 9 ธ.ค. 2569 "แก้หน้านี้ด้วย")
   * เดิม: ผังด้านบน + รายการตำแหน่งยาวซ้ำด้านล่าง + คำอธิบายเก่า "ตำแหน่ง = แม่แบบสิทธิ์ ตั้ง Role สิทธิ์เมนูที่ตำแหน่ง"
   * ใหม่: หัวข้อ + ปุ่มเดิม → คำอธิบายลำดับ แผนก → Role → ตำแหน่ง → สถานะซิงก์เดิม → ผัง (เพิ่มตำแหน่งได้ในแถว Role) → รายการทั้งหมดพับไว้ */
  const hm = typeof modBy === 'function' && modBy('hr'), psub = hm && (hm.subs || []).find(s => s.key === 'positions');
  if (psub && !psub.__org) {
    const v0 = psub.view; psub.__org = 1;
    psub.view = function () {
      const h = v0.apply(this, arguments);
      try {
        const t = document.createElement('template'); t.innerHTML = h;
        const h2 = t.content.querySelector('.h2');
        if (!h2) return h;                                           // กำลังโหลด / โหลดไม่ได้ → แสดงของเดิม
        const btns = [...h2.querySelectorAll('button')].map(b => b.outerHTML).join('');
        h2.remove();
        [...t.content.querySelectorAll('p.note')].filter(p => /แม่แบบสิทธิ์/.test(p.textContent)).forEach(p => p.remove());
        const list = [...t.content.querySelectorAll('.group')].find(g => g.querySelector('[data-a^="position:"]'));
        const all = posList(), off = all.filter(p => p.status === 'inactive').length;
        let more = '';
        if (list) { more = `<details class="org-all"><summary>รายการตำแหน่งทั้งหมด ${all.length} ตำแหน่ง${off ? ' (ปิดใช้งาน ' + off + ')' : ''}</summary>${list.outerHTML}</details>`; list.remove(); }
        return `<div class="h2">โครงสร้างองค์กร<span class="spacer"></span>${btns}</div>
          <p class="note">1 แผนก → 2 Role (Manager / Assistant Manager / Staff) → 3 ชื่อตำแหน่ง (งานที่ทำ) · สิทธิ์ใช้งานตั้งตาม Role ของแผนกที่ Settings › Permissions › Role · เลือกตำแหน่งให้พนักงานที่ Employees แล้วบัญชีผู้ใช้ปรับตามเองภายใน 1 นาที</p>
          ${t.innerHTML.replace('Role และสิทธิ์ของทุกคนตรงตามตำแหน่งแล้ว', 'กลุ่มระบบและสิทธิ์ของทุกคนตรงตาม Role ของตำแหน่งแล้ว')}${orgChart()}${more}`;
      } catch (e) { console.warn('org-structure', e); return h; }
    };
  }
  /* "+ เพิ่ม" ในแถว Role → ฟอร์มสร้างตำแหน่งที่เลือกแผนก + Role ไว้ให้ (สิทธิ์ใส่ตาม Role ของแผนกเอง) */
  function newPosIn(arg) {
    const [dep, lv] = String(arg).split(':');
    if (typeof openPosition !== 'function') return;
    openPosition();
    const sh = [...document.querySelectorAll('.sheet')].pop(); if (!sh) return;
    const set = (k, v) => { const el = sh.querySelector(`select[data-k="${k}"]`); if (el && [...el.options].some(o => o.value === v)) { el.value = v; el.dispatchEvent(new Event('change', { bubbles: true })); } };
    set('department_id', dep); set('level', lv);
    const nm = sh.querySelector('input[data-k="name_th"]'); if (nm) nm.focus();
  }
  if (hm) {
    hm.acts = hm.acts || {};
    hm.acts.orgNewPos = arg => { try { newPosIn(arg); } catch (e) { toast(e.message); } };
    if (typeof ACT === 'object') ACT.orgNewPos = hm.acts.orgNewPos;   // ACT ถูกคัดลอกตอน defMod แล้ว ต้องใส่เองด้วย
    // เปลี่ยนชื่อแผนก: รหัสแผนกคงเดิม · ตำแหน่งงานเปลี่ยนชื่อตาม · งบ/ค่าใช้จ่ายอ้างรหัสจึงไม่แตก (14 ธ.ค. 2569)
    hm.acts.orgRenameDept = id => {
      const d = deptList().find(x => x.id === id); if (!d || typeof openForm !== 'function') return;
      openForm({ title: 'เปลี่ยนชื่อแผนก ' + (d.dept_no || ''), fields: [{ k: 'name', label: 'ชื่อแผนก', req: 1, help: 'รหัสแผนก ' + (d.dept_no || '') + ' คงเดิม · ค่าใช้จ่ายและงบเดิมยังอยู่ในแผนกนี้' }], data: { name: d.name },
        onSave: async v => { const r = await hrPositionRequest('POST', { action: 'save-department', id, name: v.name }); Object.assign(d, r.department || { name: v.name }); (HR_POSITIONS || []).forEach(p => { if (p.department_id === id) p.department = d.name; }); toast('เปลี่ยนชื่อแผนกแล้ว · รหัส ' + (d.dept_no || '') + ' คงเดิม'); } });
    };
    if (typeof ACT === 'object') ACT.orgRenameDept = hm.acts.orgRenameDept;
  }

  // ---------- 2b. Users: บอกแผนก · Role · ตำแหน่ง แทนป้าย "สิทธิ์เฉพาะคน" ----------
  /* สิทธิ์ของบัญชีที่ผูกพนักงาน = Role ของแผนก (+ สิทธิ์เพิ่มรายคนจาก Staff Request) — ป้ายเดิม "สิทธิ์เฉพาะคน" ทำให้เข้าใจว่าตั้งรายคน
   * ป้าย Role หลัก (HR / Staff …) คือกลุ่มระบบ — ใส่คำอธิบายไว้ใน title */
  if (typeof userRow === 'function') {
    const ur0 = userRow;
    userRow = function (u) {
      let h = ur0.apply(this, arguments);
      try {
        const e = u.empId && typeof empById === 'function' ? empById(u.empId) : null;
        const p = e && PP() ? PP().posOfEmp(e) : null, t = tmplOf(p);
        if (!p || !t || !t.set) return h;
        const own = String(u.perms || '').split(',').map(x => x.trim()).filter(Boolean);
        const extra = own.filter(k => !t.perms.includes(k) && !(window.LOCAL_PERMS && window.LOCAL_PERMS.has(k)));
        const permChip = `<span class="chip" title="สิทธิ์ตาม Role ของแผนก (Settings › Permissions › Role)">สิทธิ์ตาม Role${extra.length ? ' + เพิ่มรายคน ' + extra.length : ''}</span>`;
        h = h.replace('<span class="chip warn">สิทธิ์เฉพาะคน</span>', permChip);
        const lv = LV[p.level], cls = p.level === 'Management' ? 'mgr' : p.level === 'Supervisory' ? 'asst' : 'staff';
        const roleChip = special(p) ? '<span class="chip org-rc sp">ตำแหน่งพิเศษ</span>' : lv ? `<span class="chip org-rc ${cls}" title="Role ในแผนก">${esc((deptOf(p) || {}).name || '')} · ${lv}</span>` : '<span class="chip warn">ตำแหน่งยังไม่ระบุ Role</span>';
        const mc = `<span class="chip mc">${esc(p.name_th)}</span>`;
        h = h.includes(mc) ? h.replace(mc, roleChip + mc) : h;
        h = h.replace(/<span class="chip">([^<]*)<\/span>/, (m, x) => `<span class="chip" title="กลุ่มระบบ (ใครเห็นรายชื่อใคร) — ตั้งตามตำแหน่ง">กลุ่ม ${x}</span>`);
      } catch (_) { }
      return h;
    };
    const mu = typeof modBy === 'function' && modBy('users');
    if (mu) mu.desc = 'บัญชีผู้ใช้ของพนักงาน · สิทธิ์ตาม Role ของแผนก (ตามตำแหน่ง) · สาขา และ LINE ของแต่ละคน';
  }

  // ---------- 3. ฟอร์มพนักงาน ----------
  /* กลุ่มระบบในฟอร์มพนักงาน/ผู้ใช้: ตั้งตามตำแหน่ง → ซ่อนช่อง เหลือข้อความบอก (เดิมเป็นดรอปลิสต์ที่กดได้แต่แก้ไม่ได้ และมี Owner ให้เลือก = งง)
   * กลุ่มที่ตำแหน่งกำหนดแต่ไม่มีในรายการ (เช่น admin ของ IT) → เพิ่มตัวเลือกให้ตรงกับตำแหน่ง ไม่ปล่อยค่าเดิม (เคยค้างเป็น Owner)
   * ไม่มีตำแหน่ง/แม่แบบ → แสดงช่องให้เลือกเอง แต่ไม่มี Owner (ยกเว้นแก้คนที่เป็น Owner อยู่แล้ว) */
  const GROUP_SHORT = { staff: 'Staff (สาขา)', manager: 'Manager (สาขา)', hr: 'HR (Back Office)', admin: 'Admin (Back Office)', verifier: 'Controller (ผู้บริหาร)', owner: 'Owner' };
  function groupField(sh, roleSel, locked, note) {
    const f = roleSel.closest('.field'); if (!f) return;
    f.style.display = locked ? 'none' : '';
    roleSel.disabled = !!locked; roleSel.title = locked ? 'ตั้งตาม Role ของตำแหน่ง' : '';
    const init = roleSel.dataset.orgInit || (roleSel.dataset.orgInit = roleSel.value || '-');
    if (init !== 'owner') [...roleSel.options].filter(o => o.value === 'owner').forEach(o => o.remove());
    /* ข้อความต้องอยู่นอกช่องที่ถูกซ่อน — ครั้งแรกที่เรียก กล่อง 3 ขั้น (.org-steps) ยังไม่ถูกสร้าง ข้อความเคยไปอยู่ในช่องกลุ่มระบบแล้วถูกซ่อนไปด้วย (บั๊ก 10 ธ.ค.) */
    const ef = sh.querySelector('[data-k="empId"]'), box = sh.querySelector('.org-steps') || (ef && ef.closest('.field')) || f.parentElement;
    let t = sh.querySelector('.org-group-note');
    if (!t) { t = document.createElement('span'); t.className = 'help org-group-note'; t.setAttribute('aria-live', 'polite'); }
    if (t.parentElement !== box) box.appendChild(t);
    t.textContent = locked ? 'กลุ่มระบบ: ' + (GROUP_SHORT[roleSel.value] || roleSel.value) + ' — ตั้งตามตำแหน่ง' + (note ? ' · ' + note : '') : (note || '');
  }
  function lockGroup(sh, roleSel, p, fallback) {
    const t = tmplOf(p);
    const want = t && t.role ? t.role : (fallback || '');
    if (want && want !== 'owner') {
      if (![...roleSel.options].some(o => o.value === want)) roleSel.add(new Option(GROUP_SHORT[want] || want, want));
      if (roleSel.value !== want) { roleSel.value = want; roleSel.dispatchEvent(new Event('change', { bubbles: true })); }
      const FIN = { manager: 'ผู้จัดการ', accountant: 'บัญชี', verifier: 'Finance Controller (ผู้ตรวจสุดท้าย)', approver: 'ผู้อนุมัติ', staff: 'พนักงาน', viewer: 'ดูอย่างเดียว' };
      groupField(sh, roleSel, true, t && t.finance ? 'บทบาท Finance: ' + (FIN[t.finance] || t.finance) : '');   // ช่องเดิมที่ถูกซ่อนเคยบอกบทบาท Finance ไว้
    } else groupField(sh, roleSel, false, p ? 'ตำแหน่ง ' + p.name_th + ' ยังไม่ได้ตั้งกลุ่มระบบ — เลือกเอง หรือแก้ที่ HR › Positions' : '');
  }
  function enhanceEmp(fresh) {
    const sh = [...document.querySelectorAll('.sheet')].pop();
    const sel = sh && sh.querySelector('select[data-k="position"]'), roleSel = sh && sh.querySelector('select[data-k="role"]');
    if (!sel || !roleSel || !posList().length) return;
    const cur = sel.value, keep = [...sel.options].filter(o => o.value === '');
    const act = posList().filter(p => p.status === 'active' || p.name_th === cur);
    const used = new Set();
    sel.innerHTML = '';
    // ไม่มีตำแหน่ง = Final Verifier เท่านั้น (role-no-position.js) — มีให้เลือกเสมอ ไม่งั้นพนักงานใหม่ที่เป็นผู้บริหารเลือกไม่ได้ (กลุ่มระบบถูกล็อกตามตำแหน่ง)
    const vOk = [...roleSel.options].some(o => o.value === 'verifier');
    if (keep.length || vOk) sel.add(new Option('ไม่มีตำแหน่ง — Controller (ผู้บริหาร)', ''));
    deptList().forEach(d => [...ORDER, ''].forEach(lv => {
      const ps = act.filter(p => p.department_id === d.id && (lv ? p.level === lv : !LV[p.level]));
      if (!ps.length) return;
      const g = document.createElement('optgroup'); g.label = d.name + ' · ' + (lv ? LV[lv] : 'ตำแหน่งพิเศษ / ยังไม่ระบุ Role');
      ps.forEach(p => { g.appendChild(new Option(p.name_th, p.name_th)); used.add(p.name_th); });
      sel.appendChild(g);
    }));
    const rest = act.filter(p => !used.has(p.name_th));
    if (rest.length) { const g = document.createElement('optgroup'); g.label = 'ยังไม่ระบุแผนก'; rest.forEach(p => g.appendChild(new Option(p.name_th, p.name_th))); sel.appendChild(g); }
    if (cur && ![...sel.options].some(o => o.value === cur)) sel.add(new Option(cur + ' (ค่าเดิม)', cur));
    sel.value = cur;
    relabel(sh, 'role', 'กลุ่มระบบ (ตามตำแหน่ง)', 'ตั้งให้เองตามตำแหน่งที่เลือก — ใครเห็นรายชื่อใคร · สิทธิ์เมนูตาม Role ของแผนก');
    const sub = sh.querySelector('p.muted'); if (sub && /Role และสิทธิ์/.test(sub.textContent)) sub.textContent = 'เลือก สังกัด → Role → ชื่อตำแหน่ง → สาขา (พนักงานร้าน) · กลุ่มระบบและสิทธิ์ใช้งานตั้งตาม Role ของแผนก บัญชีผู้ใช้ที่ผูกปรับตามเอง';
    const f = sel.closest('.field');
    let info = f && f.querySelector('.org-info');
    if (f && !info) { info = document.createElement('span'); info.className = 'help org-info'; info.setAttribute('aria-live', 'polite'); f.appendChild(info); }
    const sync = () => {
      const p = posList().find(x => x.name_th === sel.value);
      if (info) info.textContent = p ? orgText(p) : (sel.value ? 'ตำแหน่งนี้ไม่มีในทะเบียน — เลือกใหม่จากรายการ' : 'ไม่มีตำแหน่ง: ใช้ได้เฉพาะ Controller (ผู้บริหาร)');
      if (p) lockGroup(sh, roleSel, p);
      else if (!sel.value && [...roleSel.options].some(o => o.value === 'verifier')) { if (roleSel.value !== 'verifier') { roleSel.value = 'verifier'; roleSel.dispatchEvent(new Event('change', { bubbles: true })); } groupField(sh, roleSel, true); }
      else groupField(sh, roleSel, false);
    };
    sel.addEventListener('change', sync);
    sync();
    steps(sh, sel, roleSel, act, vOk, fresh);
  }

  /* ฟอร์มพนักงานเป็นขั้นตอนตามผังองค์กร (เจ้าของร้านกำหนด 9 ธ.ค. 2569):
   *   1 สังกัด (แผนก) → 2 Role (Manager / Assistant Manager / Staff) → 3 ชื่อตำแหน่ง → 4 สาขา (เฉพาะตำแหน่งประจำสาขา)
   * ช่องตำแหน่งเดิม (data-k="position") ยังเป็นค่าที่บันทึกจริง — ซ่อนไว้ แล้วให้ 3 ช่องนี้เป็นตัวเลือก
   * สาขาโผล่เฉพาะตำแหน่งที่ขอบเขต "ตามสังกัด" (พนักงานร้าน) · Back Office / ผู้บริหาร ไม่มีสาขาประจำ
   * ผู้บริหาร (Final Verifier) = สังกัด "ผู้บริหาร" ไม่มีตำแหน่ง */
  const EXEC = '__exec', SP = '__sp';
  function steps(sh, sel, roleSel, act, vOk, fresh) {
    const posField = sel.closest('.field'), roleField = roleSel.closest('.field');
    if (!posField || !roleField || sh.querySelector('.org-steps')) return;
    const box = document.createElement('div');
    box.className = 'field org-steps';
    box.innerHTML = `<span class="org-steps-h">ตำแหน่งงาน — เลือกตามลำดับ *</span><div class="org-steps-row">
      <label class="org-step"><span>1 · สังกัด (แผนก)</span><select data-org="dept" aria-label="สังกัด (แผนก)"></select></label>
      <label class="org-step"><span>2 · Role</span><select data-org="lv" aria-label="Role"></select></label>
      <label class="org-step"><span>3 · ชื่อตำแหน่ง</span><select data-org="pos" aria-label="ชื่อตำแหน่ง"></select></label></div>`;
    roleField.parentElement.insertBefore(box, roleField);
    const info = posField.querySelector('.org-info'); if (info) box.appendChild(info);
    const gnote = sh.querySelector('.org-group-note'); if (gnote) box.appendChild(gnote);   // ข้อความกลุ่มระบบที่สร้างก่อนกล่องนี้ ย้ายมาไว้ใต้ 3 ขั้น
    posField.style.display = 'none';
    const dS = box.querySelector('[data-org="dept"]'), lS = box.querySelector('[data-org="lv"]'), pS = box.querySelector('[data-org="pos"]');
    const brSel = sh.querySelector('select[data-k="branch"]'), brField = brSel && brSel.closest('.field');
    const accBox = sh.querySelector('[data-k="branchAccess"]'), accField = accBox && accBox.closest('.field');
    const lvOf = p => LV[p.level] && !special(p) ? p.level : SP;
    // ดึงจากทะเบียนทุกครั้ง (ไม่ใช้รายการตอนเปิดฟอร์ม) — โหลดตำแหน่งใหม่ระหว่างฟอร์มเปิดอยู่แล้วเติมตัวเลือกได้ทันที
    const cur0 = sel.value;
    const inDept = d => posList().filter(p => (p.status === 'active' || p.name_th === cur0) && p.department_id === d);
    const opt = (s, list, cur) => { s.innerHTML = ''; list.forEach(([v, t]) => s.add(new Option(t, v))); if (list.some(x => x[0] === cur)) s.value = cur; s.disabled = list.length <= 1 && !list[0]?.[0]; };
    function fillDept(cur) {
      const ds = deptList().filter(d => inDept(d.id).length);
      opt(dS, [['', 'เลือกสังกัด'], ...ds.map(d => [d.id, d.name]), ...(vOk ? [[EXEC, 'ผู้บริหาร — Controller (ไม่มีตำแหน่ง)']] : [])], cur);
      dS.disabled = false;
    }
    function fillLv(cur) {
      if (!dS.value || dS.value === EXEC) { opt(lS, [['', dS.value === EXEC ? '—' : 'เลือกสังกัดก่อน']], ''); lS.disabled = true; return; }
      const ps = inDept(dS.value), have = [...ORDER, SP].filter(l => ps.some(p => lvOf(p) === l));
      opt(lS, [['', 'เลือก Role'], ...have.map(l => [l, l === SP ? 'ตำแหน่งพิเศษ' : LV[l]])], cur);
      if (!lS.value && have.length === 1 && have[0] !== SP) lS.value = have[0];   // ตำแหน่งพิเศษ (ผู้บริหาร) ต้องเลือกเอง ไม่เลือกให้
      lS.disabled = false;
    }
    function fillPos(cur) {
      if (!dS.value || dS.value === EXEC || !lS.value) { opt(pS, [['', dS.value === EXEC ? '—' : 'เลือก Role ก่อน']], ''); pS.disabled = true; return; }
      const ps = inDept(dS.value).filter(p => lvOf(p) === lS.value);
      opt(pS, [['', 'เลือกตำแหน่ง'], ...ps.map(p => [p.name_th, p.name_th])], cur);
      if (!pS.value && ps.length === 1 && lS.value !== SP) pS.value = ps[0].name_th;
      pS.disabled = false;
    }
    /* 4 · สาขา: เฉพาะตำแหน่งประจำสาขา (ขอบเขต "ตามสังกัด") · ดูแลสาขาเพิ่ม: เฉพาะ Manager / Back Office */
    function branchRule(p, user) {
      const t = tmplOf(p), perBranch = !!(p && t && t.scope !== 'all' && !special(p));
      if (brField) {
        brField.style.display = perBranch ? '' : 'none';
        const lb = brSel.id && sh.querySelector(`label[for="${brSel.id}"]`); if (lb) lb.textContent = perBranch ? '4 · สาขา (พนักงานร้าน) *' : 'สาขาประจำ';
        if (!perBranch && user && brSel.value) brSel.value = '';
      }
      if (accField) {
        const showAcc = !!p && (p.level === 'Management' || (t && t.scope === 'all'));
        accField.style.display = showAcc ? '' : 'none';
        if (!showAcc && user) accBox.querySelectorAll('input:checked').forEach(i => { i.checked = false; });
      }
    }
    function apply(user) {
      const v = dS.value === EXEC ? '' : pS.value;
      if (sel.value !== v) { if (![...sel.options].some(o => o.value === v)) sel.add(new Option(v, v)); sel.value = v; sel.dispatchEvent(new Event('change', { bubbles: true })); }
      branchRule(posList().find(x => x.name_th === sel.value), user);
    }
    // ค่าเริ่มต้นจากตำแหน่งเดิมของพนักงาน · พนักงานใหม่ (ไม่ได้มาจากผู้สมัคร) เริ่มว่าง ให้ HR เลือกเองทีละขั้น ไม่เดา "บาริสต้า" ให้
    if (fresh) { if (![...sel.options].some(o => o.value === '')) sel.add(new Option('', '')); sel.value = ''; }
    const p0 = posList().find(x => x.name_th === sel.value);
    fillDept(p0 ? p0.department_id : (!fresh && !sel.value && roleSel.value === 'verifier' ? EXEC : ''));
    fillLv(p0 ? lvOf(p0) : ''); fillPos(p0 ? p0.name_th : '');
    branchRule(p0, false);
    if (p0 || dS.value === EXEC) apply(false);
    /* ตำแหน่งที่เพิ่งสร้าง (เครื่องอื่น / อีกแท็บ) → เติมตัวเลือกใหม่โดยไม่ล้างค่าที่เลือกไว้ */
    box.__refresh = () => { const d = dS.value, l = lS.value, q = pS.value; fillDept(d); fillLv(l); fillPos(q); };
    dS.addEventListener('change', () => { fillLv(''); fillPos(''); apply(true); });
    lS.addEventListener('change', () => { fillPos(''); apply(true); });
    pS.addEventListener('change', () => apply(true));
    // บันทึก: ต้องเลือกครบ · ตำแหน่งประจำสาขาต้องมีสาขา
    sh.addEventListener('click', ev => {
      const b = ev.target.closest('[data-act="save"]'); if (!b) return;
      const p = posList().find(x => x.name_th === sel.value), t = tmplOf(p);
      let err = '';
      if (dS.value !== EXEC && !p) err = !dS.value ? 'เลือกสังกัด (แผนก) ก่อน' : !lS.value ? 'เลือก Role ก่อน' : 'เลือกชื่อตำแหน่งก่อน';
      else if (p && t && t.scope !== 'all' && !special(p) && brSel && !brSel.value) err = 'ตำแหน่ง ' + p.name_th + ' เป็นพนักงานร้าน — เลือกสาขาก่อน';
      if (err) { ev.stopPropagation(); ev.preventDefault(); showErr(sh, err); }
    }, true);
  }
  /* ทะเบียนตำแหน่งโหลดครั้งเดียวตอนเข้าระบบ → ตำแหน่งที่สร้างทีหลัง (เช่น Finance › Staff › Accounting) ไม่ขึ้นในฟอร์มจนกว่าจะรีเฟรชหน้า
   * (เจ้าของร้าน 9 ธ.ค. 2569: "ไม่มี drop down เลือกไม่ได้") → เปิดฟอร์มพนักงานแล้วโหลดทะเบียนใหม่เบื้องหลัง (ไม่เกินทุก 20 วิ) แล้วเติมตัวเลือก */
  let posAt = Date.now(), posJob = null;
  function refreshPositions(force) {
    if (typeof hrLoadPositions !== 'function' || posJob || (!force && Date.now() - posAt < 20000)) return posJob;
    posJob = hrLoadPositions().then(() => {
      posAt = Date.now();
      const box = [...document.querySelectorAll('.sheet .org-steps')].pop();
      if (box && typeof box.__refresh === 'function') box.__refresh();
    }).catch(() => { }).finally(() => { posJob = null; });
    return posJob;
  }
  window.orgRefreshPositions = refreshPositions;
  if (typeof openEmp === 'function') {
    const oe0 = openEmp;
    openEmp = function (id, draft) {
      const r = oe0.apply(this, arguments);
      try { enhanceEmp(!id && !draft); } catch (e) { console.warn('org-structure', e); }
      refreshPositions();
      return r;
    };
  }

  // ---------- 4. ฟอร์มบัญชีผู้ใช้ ----------
  function enhanceUser() {
    const sh = [...document.querySelectorAll('.sheet')].pop();
    const empSel = sh && sh.querySelector('select[data-k="empId"]'), roleSel = sh && sh.querySelector('select[data-k="role"]');
    if (!empSel || !roleSel) return;
    const permsBox = sh.querySelector('[data-k="perms"]');
    const f = empSel.closest('.field');
    let info = f && f.querySelector('.org-info');
    if (f && !info) { info = document.createElement('span'); info.className = 'help org-info'; info.setAttribute('aria-live', 'polite'); f.appendChild(info); }
    const sync = () => {
      const e = empSel.value && typeof empById === 'function' ? empById(empSel.value) : null;
      const p = e && PP() ? PP().posOfEmp(e) : null, t = tmplOf(p);
      if (e) {
        if (info) info.textContent = p ? 'ตามพนักงาน: ' + p.name_th + ' · ' + orgText(p) : 'ตามพนักงาน: ไม่มีตำแหน่ง · กลุ่มระบบ ' + (GROUP_TH[e.role] || e.role || '');
        lockGroup(sh, roleSel, p, e.role);
        relabel(sh, 'role', 'กลุ่มระบบ (ตามพนักงาน)');
      } else {
        if (info) info.textContent = 'ไม่ผูกพนักงาน = บัญชีระบบ ตั้งกลุ่มระบบเองได้';
        groupField(sh, roleSel, false);
        relabel(sh, 'role', 'กลุ่มระบบ');
      }
      if (permsBox) {
        const lock = !!(t && t.set);
        permsBox.querySelectorAll('input').forEach(i => { i.disabled = lock; });
        let n = permsBox.parentElement.querySelector('.org-perm-note');
        if (lock && !n) { n = document.createElement('span'); n.className = 'help org-perm-note'; permsBox.parentElement.appendChild(n); }
        if (n) n.textContent = lock ? 'สิทธิ์ตาม Role ของตำแหน่ง (Settings › Permissions › Role) · ขอเพิ่มรายคนผ่าน Staff Request' : '';
      }
    };
    empSel.addEventListener('change', sync);
    sync();
  }
  if (typeof openUser === 'function') {
    const ou0 = openUser;
    openUser = function () { const r = ou0.apply(this, arguments); try { enhanceUser(); } catch (e) { console.warn('org-structure', e); } return r; };
  }

  if (!document.querySelector('link[href*="org-structure.css"]')) {
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'css/org-structure.css?v=1.3.0'; document.head.appendChild(l);
  }
})();
