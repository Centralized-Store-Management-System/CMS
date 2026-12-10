/* จัดกลุ่มรายชื่อตามแผนก (เจ้าของร้านขอ 9 ธ.ค. 2569) — ไฟล์แยก ไม่แก้ mod-hr.js / mod-users.js
 * - HR › Employees: สลับ "แผนก | สาขา" (เดิมแยกตามสาขาอย่างเดียว) · จัดตามแผนกแล้วแต่ละแถวมีป้ายสาขา
 * - System › Users: สลับ "แผนก | รายชื่อ" · บัญชีที่ไม่ผูกพนักงาน (Owner) อยู่กลุ่ม "บัญชีระบบ"
 * - แผนก = แผนกของตำแหน่งงาน (HR › Positions) · ไม่มีตำแหน่ง/ตำแหน่งไม่ระบุแผนก = "ไม่ระบุแผนก" (ท้ายสุด)
 * - ตำแหน่งยังโหลดไม่เสร็จ/โหลดไม่ได้ = แสดงแบบเดิม · จำค่าที่เลือกไว้ในเครื่อง (amz.groupBy.<หน้า>) */
'use strict';
(function () {
  if (typeof MODS === 'undefined' || typeof App !== 'object') return;
  const KEY = p => 'amz.groupBy.' + p;
  const mode = (p, def) => { try { return localStorage.getItem(KEY(p)) || def; } catch (_) { return def; } };
  const setMode = (p, v) => { try { localStorage.setItem(KEY(p), v); } catch (_) { /* โหมดส่วนตัว */ } };
  const ready = () => typeof HR_POSITIONS !== 'undefined' && Array.isArray(HR_POSITIONS) && HR_POSITIONS.length > 0;
  const NONE = 'ไม่ระบุแผนก';
  function deptOf(e) {
    if (!e) return NONE;
    const p = HR_POSITIONS.find(x => (e.positionId && x.id === e.positionId) || (e.positionCode && x.position_code === e.positionCode) || (!e.positionId && !e.positionCode && e.position && x.name_th === e.position));
    if (!p) return NONE;
    const d = (typeof HR_DEPARTMENTS !== 'undefined' ? HR_DEPARTMENTS : []).find(x => x.id === p.department_id);
    return String((d && d.name) || p.department || '').trim() || NONE;
  }
  window.deptOfEmp = deptOf;   // ใช้ร่วม: Payroll › OT Report (js/ot-report.js)
  // ลำดับกลุ่ม: ตามรายการแผนก (HR › Departments) แล้วชื่อ · "ไม่ระบุแผนก" ท้ายสุด
  const order = names => {
    const ds = (typeof HR_DEPARTMENTS !== 'undefined' ? HR_DEPARTMENTS : []).map(d => d.name);
    return [...new Set(names)].sort((a, b) => (a === NONE) - (b === NONE) || ((ds.indexOf(a) + 1 || 999) - (ds.indexOf(b) + 1 || 999)) || a.localeCompare(b, 'th'));
  };
  const toggle = (page, cur, opts) => `<span class="gbd-tg" role="group" aria-label="จัดกลุ่ม">${opts.map(([v, l]) => `<button type="button" class="chip${cur === v ? ' on' : ''}" data-a="gbd:${page}:${v}" aria-pressed="${cur === v}">${esc(l)}</button>`).join('')}</span>`;
  const count = rows => rows.filter(r => !r.dataset.gone).length;

  /* ทำงานกับ HTML ที่หน้าเดิมสร้าง: ย้ายแถวไปกลุ่มใหม่ ส่วนอื่น (หัว ปุ่ม วันเกิด หมายเหตุ) คงเดิม */
  function regroupEmp(html) {
    const cur = mode('emp', 'dept');
    const t = document.createElement('template'); t.innerHTML = html;
    const h2 = t.content.querySelector('.h2');
    const btn = h2 && h2.querySelector('[data-a="newEmp"]');
    if (h2) (btn || h2.lastChild).insertAdjacentHTML(btn ? 'beforebegin' : 'afterend', toggle('emp', cur, [['dept', 'แผนก'], ['branch', 'สาขา']]));
    if (cur !== 'dept' || !ready()) return t.innerHTML;
    const rows = [...t.content.querySelectorAll('.group > .row[data-a^="emp:"]')];
    if (!rows.length) return t.innerHTML;
    // กลุ่มเดิม (หัวสาขา + กล่อง) ที่มีแถวพนักงาน → เอาออก แล้ววางกลุ่มแผนกแทนที่จุดแรก
    const boxes = [...new Set(rows.map(r => r.parentElement))];
    const anchor = document.createElement('div'); anchor.className = 'gbd-anchor';
    boxes[0].before(anchor);
    boxes.forEach(b => { const h = b.previousElementSibling; if (h && h.matches('h3.h3') && h !== anchor) h.remove(); b.remove(); });
    const multi = typeof multiBranch === 'function' && multiBranch();
    const by = {};
    rows.forEach(r => {
      const e = typeof empById === 'function' ? empById(r.dataset.a.slice(4)) : null;
      const d = deptOf(e);
      if (multi && e) { const ch = r.querySelector('.chips'); if (ch) ch.insertAdjacentHTML('afterbegin', `<span class="chip br">${esc(typeof branchName === 'function' ? branchName(e.branch) : e.branch || 'Back Office')}</span>`); }
      if (e && e.status === 'ลาออก') r.dataset.gone = '1';
      (by[d] = by[d] || []).push(r);
    });
    anchor.outerHTML = order(Object.keys(by)).map(d => `<h3 class="h3">${esc(d)} <span class="muted">${count(by[d])} คน</span></h3><div class="group">${by[d].map(r => r.outerHTML).join('')}</div>`).join('');
    return t.innerHTML;
  }
  function regroupUsers(html) {
    const cur = mode('users', 'dept');
    const t = document.createElement('template'); t.innerHTML = html;
    const h2 = [...t.content.querySelectorAll('.h2')].find(x => x.querySelector('[data-a="newUser"]'));
    if (h2) h2.querySelector('[data-a="newUser"]').insertAdjacentHTML('beforebegin', toggle('users', cur, [['dept', 'แผนก'], ['list', 'รายชื่อ']]));
    if (cur !== 'dept' || !ready()) return t.innerHTML;
    const rows = [...t.content.querySelectorAll('.group > .row[data-a^="user:"]')];
    if (!rows.length) return t.innerHTML;
    const box = rows[0].parentElement, all = typeof userRows === 'function' ? userRows() : [];
    const by = {};
    rows.forEach(r => {
      const u = all.find(x => x.id === r.dataset.a.slice(5));
      const e = u && u.empId && typeof empById === 'function' ? empById(u.empId) : null;
      const d = e ? deptOf(e) : 'บัญชีระบบ (ไม่ผูกพนักงาน)';
      if (u && u.status === 'disabled') r.dataset.gone = '1';
      (by[d] = by[d] || []).push(r);
    });
    const sys = 'บัญชีระบบ (ไม่ผูกพนักงาน)';
    const names = [...(by[sys] ? [sys] : []), ...order(Object.keys(by).filter(k => k !== sys))];
    box.outerHTML = names.map(d => `<h3 class="h3">${esc(d)} <span class="muted">${count(by[d])} บัญชี</span></h3><div class="group">${by[d].map(r => r.outerHTML).join('')}</div>`).join('');
    return t.innerHTML;
  }

  // ห่อ view ของหน้าเดิม (defMod เก็บอ้างอิงฟังก์ชันไว้แล้ว จึงแก้ที่ตัว MODS)
  function wrap(modKey, subKey, fn) {
    const m = MODS.find(x => x.key === modKey); if (!m) return false;
    const s = subKey ? (m.subs || []).find(x => x.key === subKey) : m; if (!s || s.__gbd) return !!s;
    const v0 = s.view; s.view = function () { const h = v0.apply(this, arguments); try { return fn(h); } catch (e) { console.warn('group-by-dept', e); return h; } }; s.__gbd = 1;
    return true;
  }
  const install = () => wrap('hr', 'emp', regroupEmp) & wrap('users', null, regroupUsers);
  if (!install()) setTimeout(install, 0);

  // หน้า Users ไม่ได้โหลดตำแหน่งเอง → โหลดเบื้องหลังครั้งเดียวเมื่อเปิดหน้า (ใช้ฟังก์ชันเดิมของ HR)
  let asked = false;
  const ensure = () => {
    if (asked || ready() || typeof hrLoadPositions !== 'function' || typeof HR_POSITION_LOADING === 'undefined' || HR_POSITION_LOADING) return;
    asked = true; HR_POSITION_LOADING = true;
    hrLoadPositions().catch(() => {}).finally(() => { HR_POSITION_LOADED = true; HR_POSITION_LOADING = false; App.render(); });
  };
  const r0 = App.render;
  App.render = function () { if (/^#(users|pay\/ot)\b/.test(location.hash)) ensure(); return r0.apply(this, arguments); };

  if (typeof ACT === 'object') ACT.gbd = a => { const [p, v] = a.split(':'); setMode(p, v); App.render(); };
  const css = document.createElement('style');
  css.textContent = '.gbd-tg{display:inline-flex;gap:4px;margin-right:10px;vertical-align:middle}.gbd-tg .chip{cursor:pointer;border:1px solid var(--line);background:var(--surface,#fff);color:var(--ink);font:inherit;font-size:13px;padding:4px 12px}.gbd-tg .chip.on{background:var(--brand);border-color:var(--brand);color:#fff}';
  document.head.appendChild(css);
})();
