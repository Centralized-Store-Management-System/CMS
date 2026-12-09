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
 *   3. ฟอร์มพนักงาน: เลือกตำแหน่งจากรายการที่จัดกลุ่ม "แผนก · Role" · บอกแผนก/Role/กลุ่มระบบ · กลุ่มระบบล็อกตามตำแหน่ง
 *   4. ฟอร์มบัญชีผู้ใช้: ผูกพนักงานแล้ว กลุ่มระบบ + สิทธิ์ ล็อกตามตำแหน่งของพนักงาน (iam_propagate เขียนทับอยู่แล้ว ไม่ให้แก้แล้วเด้งกลับ)
 * ฝั่งฐานข้อมูลคู่กัน: private.org_findings() ใน iam_auto_cycle (migration 20261209_org_structure_findings.sql) → IT Monitor */
'use strict';
(function () {
  if (typeof S !== 'object') return;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const LV = { Management: 'Manager', Supervisory: 'Assistant Manager', Staff: 'Staff' };
  const ORDER = ['Management', 'Supervisory', 'Staff'];
  const GROUP_TH = { staff: 'Staff (สาขา)', manager: 'Manager (สาขา)', hr: 'HR (Back Office)', admin: 'Admin (Back Office)', verifier: 'Final Verifier (ผู้บริหาร)' };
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
  if (typeof openPosition === 'function') {
    const op0 = openPosition;
    openPosition = function () {
      const r = op0.apply(this, arguments);
      try {
        const sh = [...document.querySelectorAll('.sheet')].pop();
        relabel(sh, 'department_id', 'แผนก *');
        relabel(sh, 'level', 'Role (ระดับในแผนก) *', 'Manager / Assistant Manager / Staff — ทุกแผนกต้องมี Manager และ Staff · เลือกแล้วระบบใส่กลุ่มระบบและสิทธิ์ตาม Role ของแผนกให้');
        relabel(sh, 't_role', 'กลุ่มระบบ (ใครเห็นรายชื่อใคร)');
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
    const rows = ds.map(d => {
      const mine = act.filter(p => p.department_id === d.id);
      const lines = ORDER.map(lv => {
        const ps = mine.filter(p => p.level === lv);
        if (!ps.length && lv === 'Supervisory') return '';
        if (!ps.length) miss.push(d.name + ' ขาด ' + LV[lv]);
        return `<div class="org-lv"><span class="pr-badge ${lv === 'Management' ? 'mgr' : lv === 'Supervisory' ? 'asst' : 'staff'}">${LV[lv]}</span><span class="org-pos">${ps.length ? ps.map(p => `<button class="org-p" data-a="position:${esc(p.id)}">${esc(p.name_th)} <span class="muted">${n(p)} คน</span></button>`).join('') : '<span class="pr-warn">ยังไม่มีตำแหน่ง</span>'}</span></div>`;
      }).join('');
      const sp = mine.filter(p => special(p));
      return `<section class="org-dept"><b>${esc(d.name)}</b>${lines}${sp.length ? `<div class="org-lv"><span class="pr-badge sp">พิเศษ</span><span class="org-pos">${sp.map(p => `<button class="org-p" data-a="position:${esc(p.id)}">${esc(p.name_th)}</button>`).join('')}</span></div>` : ''}</section>`;
    }).join('');
    const warn = (miss.length || bad.length) ? `<div class="pr-check warn">${miss.length ? `<b>แผนกที่ยังไม่ครบ:</b> ${miss.map(esc).join(' · ')}<br>` : ''}${bad.length ? `<b>ตำแหน่งที่ยังไม่ระบุแผนก/Role:</b> ${bad.map(p => esc(p.name_th)).join(', ')} — กดแก้ไขแล้วเลือกให้ครบ<br>` : ''}<span class="muted">Role = Manager / Assistant Manager / Staff · ชื่อตำแหน่ง = งานที่ทำ (บาริสต้า, Accounting …) · สิทธิ์ตั้งที่ Settings › Permissions › Role</span></div>` : '';
    return `<h3 class="h3">โครงสร้างองค์กร (แผนก · Role · ตำแหน่ง)</h3>${warn}<div class="org-grid">${rows}</div>`;
  }
  const hm = typeof modBy === 'function' && modBy('hr'), psub = hm && (hm.subs || []).find(s => s.key === 'positions');
  if (psub && !psub.__org) {
    const v0 = psub.view; psub.__org = 1;
    psub.view = function () { const h = v0.apply(this, arguments); let o = ''; try { o = orgChart(); } catch (e) { console.warn('org-structure', e); } return o + h; };
  }

  // ---------- 3. ฟอร์มพนักงาน ----------
  function lockGroup(sh, roleSel, p, fallback) {
    const t = tmplOf(p);
    const want = t && t.role ? t.role : (fallback || '');
    if (want && [...roleSel.options].some(o => o.value === want)) {
      if (roleSel.value !== want) { roleSel.value = want; roleSel.dispatchEvent(new Event('change', { bubbles: true })); }
      roleSel.disabled = true; roleSel.title = 'ตั้งตาม Role ของตำแหน่ง';
    } else { roleSel.disabled = false; roleSel.title = ''; }
  }
  function enhanceEmp() {
    const sh = [...document.querySelectorAll('.sheet')].pop();
    const sel = sh && sh.querySelector('select[data-k="position"]'), roleSel = sh && sh.querySelector('select[data-k="role"]');
    if (!sel || !roleSel || !posList().length) return;
    const cur = sel.value, keep = [...sel.options].filter(o => o.value === '');
    const act = posList().filter(p => p.status === 'active' || p.name_th === cur);
    const used = new Set();
    sel.innerHTML = '';
    // ไม่มีตำแหน่ง = Final Verifier เท่านั้น (role-no-position.js) — มีให้เลือกเสมอ ไม่งั้นพนักงานใหม่ที่เป็นผู้บริหารเลือกไม่ได้ (กลุ่มระบบถูกล็อกตามตำแหน่ง)
    const vOk = [...roleSel.options].some(o => o.value === 'verifier');
    if (keep.length || vOk) sel.add(new Option('ไม่มีตำแหน่ง — Final Verifier (ผู้บริหาร)', ''));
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
    relabel(sh, 'role', 'กลุ่มระบบ (ตามตำแหน่ง)');
    const f = sel.closest('.field');
    let info = f && f.querySelector('.org-info');
    if (f && !info) { info = document.createElement('span'); info.className = 'help org-info'; info.setAttribute('aria-live', 'polite'); f.appendChild(info); }
    const sync = () => {
      const p = posList().find(x => x.name_th === sel.value);
      if (info) info.textContent = p ? orgText(p) : (sel.value ? 'ตำแหน่งนี้ไม่มีในทะเบียน — เลือกใหม่จากรายการ' : 'ไม่มีตำแหน่ง: ใช้ได้เฉพาะ Final Verifier (ผู้บริหาร)');
      if (p) lockGroup(sh, roleSel, p);
      else if (!sel.value && [...roleSel.options].some(o => o.value === 'verifier')) { if (roleSel.value !== 'verifier') { roleSel.value = 'verifier'; roleSel.dispatchEvent(new Event('change', { bubbles: true })); } roleSel.disabled = true; }
      else { roleSel.disabled = false; roleSel.title = ''; }
    };
    sel.addEventListener('change', sync);
    sync();
  }
  if (typeof openEmp === 'function') {
    const oe0 = openEmp;
    openEmp = function () { const r = oe0.apply(this, arguments); try { enhanceEmp(); } catch (e) { console.warn('org-structure', e); } return r; };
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
        roleSel.disabled = false; roleSel.title = '';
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
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'css/org-structure.css?v=1.0.0'; document.head.appendChild(l);
  }
})();
