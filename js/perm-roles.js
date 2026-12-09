/* Settings › Permissions แบบใหม่: "Role" ต่อแผนก — ทุกแผนกมี 2 ระดับ Manager / Staff (เจ้าของร้านกำหนด 9 ธ.ค. 2569)
 *
 * หน้าเดิมตั้งสิทธิ์ได้ 3 ที่ซ้อนกัน (ตาราง Role · ตารางตำแหน่ง · ชุดตามระดับของแผนก) → ไม่รู้ว่าที่ไหนมีผล
 * หน้านี้เหลือที่เดียว: Role ของ "แผนก × ระดับ" → ทุกตำแหน่งในระดับนั้นใช้ตาม → พนักงาน/บัญชีผู้ใช้ซิงก์ต่อ (ภายใน 1 นาที)
 *   - เลือกสิทธิ์เป็น "หมวด + ระดับ" (ไม่มี / ดู / อนุมัติ …) แทนการติ๊กทีละสิทธิ์ · ข้างในยังเป็นรหัสสิทธิ์ชุดเดิม
 *     การซิงก์ไป IT / Users / Line-Order (เฉพาะคนที่เปิดหมวดออเดอร์) จึงไม่เปลี่ยน
 *   - Role = ระดับในแผนก: Manager (ชุด Management) · Assistant Manager (ชุด Supervisory · ไม่บังคับ) · Staff · ชื่อตำแหน่งแยกจาก Role (org-structure.js)
 *   - ตรวจโครงสร้าง: แผนกไหนยังไม่มีตำแหน่ง Manager หรือ Staff ขึ้นเตือนด้านบน
 *   - แท็บ "ตรวจสิทธิ์รายคน": เมนูที่เข้าได้จริง + ได้มาจาก Role / ค่าเริ่มต้น / สิทธิ์เพิ่ม (Staff Request)
 *   - แท็บ "ตั้งค่าขั้นสูง": หน้าจอเดิมทั้งหมด (ตาราง Role · ตำแหน่ง · App Lock ฯลฯ) ยังใช้ได้เหมือนเดิม
 * เก็บที่ settings.levelPresets ชุดเดียวกับ level-presets.js และบันทึกตำแหน่งผ่าน hr-position-api (save-template) เหมือนเดิม
 * โหลดหลัง level-presets.js / perms-positions.js / app-lock-roles.js — ไม่แก้ไฟล์เดิม */
'use strict';
(function () {
  if (typeof modBy !== 'function' || typeof S !== 'object') return;
  const ms = modBy('set'), sub = ms && ms.subs && ms.subs.find(s => s.key === 'perms');
  if (!sub || sub.__pr) return;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const LP = () => window.LevelPresets, PP = () => window.PosPerms;

  /* หมวดสิทธิ์ — ตัวเลือกแต่ละระดับ = รหัสสิทธิ์ที่ได้ (ระดับสูงรวมระดับต่ำ) · sens = ข้อมูลอ่อนไหว */
  const AREAS = [
    { k: 'hr', name: 'พนักงาน', hint: 'ข้อมูลพนักงาน ผู้สมัคร เอกสาร', opts: [['ไม่มี', []], ['ดูแล', ['hr']]] },
    { k: 'pay', name: 'เงินเดือน & OT', hint: 'คำนวณเงินเดือน รายงาน OT สลิป', sens: 1, opts: [['ไม่มี', []], ['ดูแล', ['payroll']]] },
    { k: 'time', name: 'เวลา & การลา', hint: 'ดูเวลาลงงานทุกคน / อนุมัติลา OT แก้เวลา', opts: [['ของตัวเอง', []], ['ดูทุกคน', ['time']], ['อนุมัติ', ['time', 'approve_time']]] },
    { k: 'sch', name: 'ตารางงาน', hint: 'ดูหรือจัดกะ รูปแบบกะ', opts: [['ของตัวเอง', []], ['ดูทั้งร้าน', ['schedule_view']], ['จัดตาราง', ['schedule_view', 'schedule_edit']]] },
    { k: 'stock', name: 'สต็อก', hint: 'นับ รับเข้า เบิก / อนุมัติปรับยอด', opts: [['ไม่มี', []], ['ใช้งาน', ['stock']], ['อนุมัติ', ['stock', 'approve_stock']]] },
    { k: 'sales', name: 'ยอดขาย & รายจ่าย', hint: 'ปิดยอดขาย บันทึกรายจ่าย', opts: [['ไม่มี', []], ['บันทึก', ['sales']]] },
    { k: 'ord', name: 'ออเดอร์ LINE', hint: 'เปิดเมื่อจำเป็นเท่านั้น · เปิดแล้วบัญชีจึงซิงก์ไป Line-Order', opts: [['ไม่มี', []], ['รับออเดอร์', ['orders']], ['+ เมนูสินค้า', ['orders', 'catalog']]] },
    { k: 'sys', name: 'บัญชีผู้ใช้ & ระบบ', hint: 'สร้าง/ปิดบัญชีผู้ใช้ ตรวจและแก้ไขระบบ', sens: 1, opts: [['ไม่มี', []], ['บัญชีผู้ใช้', ['users']], ['ดูแลระบบ', ['users', 'admin']]] }
  ];
  const GRP = {
    mgr: { label: 'Manager', th: 'ผู้จัดการ', keys: ['Management'], main: 'Management' },
    asst: { label: 'Assistant Manager', th: 'ผู้ช่วย (ไม่บังคับ)', keys: ['Supervisory'], main: 'Supervisory', optional: true },
    staff: { label: 'Staff', th: 'ผู้ปฏิบัติงาน', keys: ['Staff'], main: 'Staff' }
  };
  const ROLE_OPTS = [['', 'คง Role เดิม'], ['staff', 'Staff (สาขา)'], ['manager', 'Manager (สาขา)'], ['hr', 'HR (Back Office)'], ['admin', 'Admin (Back Office)'], ['verifier', 'Final Verifier']];
  const st = { tab: 'roles', who: '' };
  window.PermRoles = { AREAS, GRP, decode, encode, state: st, roleOf: (dept, lv) => { if (!ready()) return null; const d = LP().deptOf(dept), g = grpOf(lv); return d && g ? presetOf(LP().keyOf(d), g) : null; } };

  /** รหัสสิทธิ์ → ระดับของแต่ละหมวด + สิทธิ์ที่ไม่อยู่ในหมวด (เก็บไว้ ไม่ทิ้ง) */
  function decode(perms) {
    const have = new Set(perms || []), used = new Set(), lv = {};
    AREAS.forEach(a => {
      let i = 0;
      a.opts.forEach((o, j) => { if (o[1].length && o[1].every(c => have.has(c))) i = j; });
      lv[a.k] = i; a.opts[i][1].forEach(c => used.add(c));
    });
    return { lv, extra: [...have].filter(c => !used.has(c)) };
  }
  function encode(lv, extra) {
    const out = [];
    AREAS.forEach(a => (a.opts[lv[a.k] || 0] || a.opts[0])[1].forEach(c => { if (!out.includes(c)) out.push(c); }));
    (extra || []).forEach(c => { if (!out.includes(c)) out.push(c); });
    return out;
  }
  const chips = perms => { const d = decode(perms); return AREAS.filter(a => d.lv[a.k] > 0).map(a => ({ t: a.name + ' · ' + a.opts[d.lv[a.k]][0], sens: !!a.sens })); };
  const permLabel = k => { const p = (S.permList || []).find(x => x[0] === k); return p ? String(p[1]).split(' — ')[0] : k; };
  const same = (a, b) => a.slice().sort().join(',') === b.slice().sort().join(',');

  // ---------- ข้อมูล ----------
  const depts = () => (typeof HR_DEPARTMENTS !== 'undefined' ? HR_DEPARTMENTS : []).filter(d => d.status !== 'inactive');
  /* พร้อม = โหลดแม่แบบสิทธิ์ของตำแหน่งแล้ว (PosPerms.ready ต้องมีแม่แบบอย่างน้อย 1 แถว) หรือโหลดเองครบแล้วแม้ยังไม่มีแม่แบบเลย */
  let permLoad = 0;   // 0 ยังไม่โหลด · 1 กำลังโหลด · 2 โหลดเสร็จ · 3 โหลดไม่ได้
  const ready = () => !!(LP() && PP()) && (PP().ready() || permLoad === 2);
  const grpOf = lv => Object.keys(GRP).find(g => GRP[g].keys.includes(String(lv || ''))) || '';
  const headcount = p => (S.t.employees || []).filter(e => e.status !== 'ลาออก' && (PP().posOfEmp(e) || {}).id === p.id).length;
  function positions() {
    return (typeof HR_POSITIONS !== 'undefined' ? HR_POSITIONS : []).filter(p => p.status !== 'inactive').map(p => {
      const d = LP().deptOf(p.department_id || p.department);
      return { p, k: LP().keyOf(d), g: grpOf(p.level), t: PP().tmpl(p.id), n: headcount(p) };
    });
  }
  /* ค่าตั้งต้นของ Role = สิ่งที่ใช้อยู่จริง: ถ้าทุกตำแหน่งในระดับนั้นตั้งสิทธิ์เหมือนกัน ใช้ของตำแหน่ง (ชุดใน settings อาจเก่ากว่า)
   * ไม่งั้นแก้หมวดหนึ่งแล้วสิทธิ์อื่นที่ใช้อยู่ (เช่น เงินเดือนของ HR) หายเงียบๆ · ตำแหน่งตั้งไม่เหมือนกัน → ใช้ชุดใน settings */
  const presetOf = (k, g) => {
    const live = positions().filter(r => r.k === k && r.g === g && r.t.set);
    if (live.length && live.every(r => same(r.t.perms, live[0].t.perms) && r.t.role === live[0].t.role)) return { role: live[0].t.role || '', perms: live[0].t.perms.slice() };
    const c = ((LP().readAll()[k] || {})[GRP[g].main]) || {}; return { role: c.role || '', perms: (c.perms || []).slice() };
  };
  const fits = (r, c) => same(r.t.perms, c.perms) && (!c.role || r.t.role === c.role);

  /** โครงสร้างแผนก: ทุกแผนกต้องมีตำแหน่งระดับ Manager และ Staff */
  function structure() {
    const all = positions();
    return depts().map(d => {
      const k = LP().keyOf(d), mine = all.filter(r => r.k === k);
      return { d, k, mgr: mine.filter(r => r.g === 'mgr'), asst: mine.filter(r => r.g === 'asst'), staff: mine.filter(r => r.g === 'staff'), other: mine.filter(r => !r.g) };
    });
  }

  // ---------- หน้า Role ----------
  function rolesView() {
    const rows = structure(), miss = rows.filter(r => !r.mgr.length || !r.staff.length);
    const chk = miss.length
      ? `<div class="pr-check warn"><b>ตรวจโครงสร้าง: ${miss.length} แผนกยังไม่ครบ Manager + Staff</b><ul>${miss.map(r => `<li>${esc(r.d.name)} — ยังไม่มีตำแหน่งระดับ ${[!r.mgr.length && 'Manager', !r.staff.length && 'Staff'].filter(Boolean).join(' และ ')}</li>`).join('')}</ul><span class="muted">สร้างตำแหน่งที่ HR › Positions แล้วเลือกแผนก + ระดับ ตำแหน่งจะใช้สิทธิ์ตาม Role ของระดับนั้นเอง</span></div>`
      : '<div class="pr-check ok"><b>ตรวจโครงสร้าง: ทุกแผนกมีตำแหน่งทั้ง Manager และ Staff</b></div>';
    const line = (r, g) => {
      const c = presetOf(r.k, g), list = r[g], off = list.filter(x => !fits(x, c)), ch = chips(c.perms);
      const people = list.reduce((s, x) => s + x.n, 0);
      return `<div class="pr-lv">
        <span class="pr-badge ${g}">${GRP[g].label}</span>
        <div class="pr-main">
          <div class="pr-chips">${ch.length ? ch.map(x => `<span class="pr-chip${x.sens ? ' sens' : ''}">${esc(x.t)}</span>`).join('') : '<span class="muted">ยังไม่ได้ตั้งสิทธิ์ — เห็นเฉพาะของตัวเอง</span>'}</div>
          <div class="pr-pos">${list.length ? list.map(x => esc(x.p.name_th) + ` <span class="muted">(${x.n} คน)</span>`).join(' · ') : GRP[g].optional ? '<span class="muted">ไม่บังคับ — ยังไม่มีตำแหน่งระดับนี้</span>' : '<span class="pr-warn">ยังไม่มีตำแหน่งระดับนี้</span>'}${off.length ? ` <span class="chip warn">ไม่ตรง Role ${off.length} ตำแหน่ง</span>` : ''}</div>
        </div>
        <button class="btn" data-a="prEdit:${esc(r.k)}:${g}" aria-label="แก้ Role ${esc(r.d.name)} ${GRP[g].label}">แก้ไข</button>
        <span class="sr-only">${people} คน</span>
      </div>`;
    };
    const cards = rows.map(r => `<section class="pr-dept" aria-label="${esc(r.d.name)}">
      <div class="pr-dh"><b>${esc(r.d.name)}</b><span class="muted">${esc(r.k)}</span></div>
      ${line(r, 'mgr')}${line(r, 'asst')}${line(r, 'staff')}
      ${r.other.length ? `<div class="pr-other"><span class="muted">ตำแหน่งพิเศษ (ไม่อยู่ใน Role ของแผนก — ตั้งสิทธิ์ที่ตำแหน่ง):</span> ${r.other.map(x => `<button class="btn sm" data-a="posEdit:${esc(x.p.id)}">${esc(x.p.name_th)}</button>`).join(' ')}</div>` : ''}
    </section>`).join('');
    return chk + `<div class="pr-list">${cards || '<p class="note">ยังไม่มีแผนก — เพิ่มที่ HR › Positions</p>'}</div>
      <p class="pr-owner">Dashboard · P&amp;L · Settings เป็นของ Owner เท่านั้น จึงไม่มีให้เลือกใน Role · ทุกคนลงเวลา ดูตารางของตัวเอง ขอลา และยื่น Staff Request ได้เสมอ</p>`;
  }

  // ---------- แก้ Role ----------
  function openEdit(k, g) {
    const d = depts().find(x => LP().keyOf(x) === k); if (!d || !GRP[g]) return;
    const c = presetOf(k, g), dec = decode(c.perms), list = structure().find(r => r.k === k)[g];
    const sh = openSheet(`<h2 class="h2">Role: ${esc(d.name)} · ${GRP[g].label}</h2>
      <p class="note" style="margin-top:0">ใช้กับทุกตำแหน่งระดับ ${GRP[g].label} ของแผนกนี้: ${list.length ? list.map(x => esc(x.p.name_th) + ' (' + x.n + ' คน)').join(', ') : 'ยังไม่มีตำแหน่ง'}</p>
      <div class="pr-ed">
        ${AREAS.map(a => `<fieldset class="pr-area"><legend><b>${esc(a.name)}</b>${a.sens ? ' <span class="pr-chip sens">ข้อมูลอ่อนไหว</span>' : ''}<span class="muted">${esc(a.hint)}</span></legend>
          <div class="pr-seg">${a.opts.map((o, i) => `<label><input type="radio" name="pr-${a.k}" value="${i}"${dec.lv[a.k] === i ? ' checked' : ''}><span>${esc(o[0])}</span></label>`).join('')}</div></fieldset>`).join('')}
        <div class="field"><label for="pr-role">กลุ่มระบบ (ใครเห็นรายชื่อใคร)</label><select id="pr-role">${ROLE_OPTS.map(([v, t]) => `<option value="${v}"${c.role === v ? ' selected' : ''}>${t}</option>`).join('')}</select>
          <span class="help">สาขา = เห็นเฉพาะพนักงานสาขาตัวเอง · Back Office = เห็นทั้งบริษัท · ระดับ Manager/Staff ไม่ได้ให้สิทธิ์ระบบออเดอร์เอง</span></div>
        ${dec.extra.length ? `<p class="note">สิทธิ์อื่นที่คงไว้: ${dec.extra.map(x => esc(permLabel(x))).join(', ')}</p>` : ''}
      </div>
      <div class="pr-prev" aria-live="polite"></div>
      <p class="err" role="alert"></p>
      <div class="actions"><button class="btn" data-x="close">ยกเลิก</button><button class="btn primary" data-x="save">บันทึก Role</button></div>`);
    const lvNow = () => { const o = {}; AREAS.forEach(a => { const r = sh.querySelector(`input[name="pr-${a.k}"]:checked`); o[a.k] = r ? +r.value : 0; }); return o; };
    const sensUp = lv => AREAS.some(a => a.sens && lv[a.k] > dec.lv[a.k]);
    const prev = () => {
      const lv = lvNow(), perms = encode(lv, dec.extra), people = list.reduce((s, x) => s + x.n, 0);
      const menus = perms.map(permLabel);
      sh.querySelector('.pr-prev').innerHTML = `<b>คนใน Role นี้จะเห็นเมนู</b><div class="pr-chips">${menus.length ? menus.map(m => `<span class="pr-chip">${esc(m)}</span>`).join('') : '<span class="muted">เฉพาะของตัวเอง</span>'}</div>
        <span class="muted">${list.length} ตำแหน่ง · ${people} คน ปรับตามภายใน 1 นาที${sensUp(lv) ? ' · <b class="pr-warn">เพิ่มสิทธิ์ข้อมูลอ่อนไหว ต้องกดยืนยันอีกครั้ง</b>' : ''}</span>`;
    };
    prev();
    sh.addEventListener('change', prev);
    sh.querySelector('[data-x="close"]').onclick = closeSheet;
    sh.querySelector('[data-x="save"]').onclick = e => {
      const lv = lvNow(), btn = e.currentTarget;
      const go = () => saveRole(k, g, { role: sh.querySelector('#pr-role').value, perms: encode(lv, dec.extra) }, btn).catch(x => showErr(sh, x.message));
      if (sensUp(lv)) return armed(btn, go, 'แตะอีกครั้งเพื่อยืนยัน (ข้อมูลอ่อนไหว)');
      return go();
    };
  }

  async function saveRole(k, g, c, btn) {
    const all = LP().readAll(), next = JSON.parse(JSON.stringify(all));
    next[k] = next[k] || {};
    GRP[g].keys.forEach(l => { next[k][l] = { role: c.role, perms: c.perms.slice() }; });
    const targets = positions().filter(r => r.k === k && r.g === g && !fits(r, c));
    await busy(btn, async () => {
      S.settings.levelPresets = JSON.stringify(next);
      await DB.saveSettings();
      for (const r of targets) {
        await hrPositionRequest('POST', { action: 'save-template', position_id: r.p.id, cms_role: c.role || r.t.role || '', cms_perms: c.perms, finance_role: r.t.finance || '' });
      }
      if (targets.length) { HR_POSITION_LOADED = false; HR_POSITION_ERROR = ''; await hrLoadPositions().catch(() => { }); HR_POSITION_LOADED = true; }
    }, 'กำลังบันทึก…');
    closeSheet();
    toast(targets.length ? `บันทึก Role แล้ว · ปรับ ${targets.length} ตำแหน่ง กำลังซิงก์พนักงานในตำแหน่งนั้น` : 'บันทึก Role แล้ว');
    App.render();
  }

  // ---------- ตรวจสิทธิ์รายคน ----------
  const rawPerms = u => {
    if (Array.isArray(u.perms)) return u.perms.map(String);
    const raw = String(u.perms || '').trim(); if (!raw) return [];
    try { const p = JSON.parse(raw); if (Array.isArray(p)) return p.map(String); } catch (_) { }
    return raw.split(',').map(x => x.trim()).filter(Boolean);
  };
  const byRole = r => (typeof currentPerms === 'function' ? currentPerms()[r] : null) || [];
  const people = () => (S.t.users || []).filter(u => !u.master && u.status !== 'disabled' && u.role !== 'owner').sort((a, b) => String(a.name).localeCompare(String(b.name), 'th'));
  function effective(u) {
    const e = (S.t.employees || []).find(x => x.id === u.empId) || null;
    const p = e ? PP().posOfEmp(e) : null, t = p ? PP().tmpl(p.id) : null;
    const d = p ? depts().find(x => x.id === p.department_id) : null, g = p ? grpOf(p.level) : '';
    const own = rawPerms(u), perms = own.length ? own : byRole(u.role);
    const roleName = p ? (d ? d.name : 'ไม่ระบุแผนก') + ' · ' + (g ? GRP[g].label : 'ตำแหน่งพิเศษ ' + p.name_th) : '';
    const menus = (S.permList || []).filter(x => !x[2]);
    const rows = menus.filter(x => perms.includes(x[0])).map(x => ({
      k: x[0], label: permLabel(x[0]),
      src: t && t.set && t.perms.includes(x[0]) ? 'Role ' + roleName : !own.length ? 'ค่าเริ่มต้นของ Role ' + (u.role || '') : 'สิทธิ์เพิ่มเฉพาะคน (Staff Request)',
      kind: t && t.set && t.perms.includes(x[0]) ? 'role' : !own.length ? 'def' : 'extra'
    }));
    return { e, p, g, roleName, rows, not: menus.filter(x => !perms.includes(x[0])).map(x => permLabel(x[0])) };
  }
  function checkView() {
    const list = people(); if (!list.length) return '<p class="note">ยังไม่มีบัญชีผู้ใช้</p>';
    if (!list.some(u => u.id === st.who)) st.who = list[0].id;
    const u = list.find(x => x.id === st.who), r = effective(u);
    return `<div class="field pr-who"><label for="pr-who">เลือกคน</label><select id="pr-who" data-pr-who>${list.map(x => `<option value="${esc(x.id)}"${x.id === u.id ? ' selected' : ''}>${esc(x.name)} (${esc(x.username || '')})</option>`).join('')}</select></div>
      <div class="pr-person">
        <div class="pr-pcard"><b>${esc(u.name)}</b><span class="muted">${r.p ? esc(r.p.name_th) : 'ไม่ผูกตำแหน่ง'}</span>
          <div class="pr-kv"><span>Role</span><b>${r.roleName ? esc(r.roleName) : '<span class="muted">ใช้ค่าเริ่มต้นของ Role ' + esc(u.role || '') + '</span>'}</b></div>
          <div class="pr-kv"><span>ระดับ</span>${r.g ? `<span class="pr-badge ${r.g}">${GRP[r.g].label}</span>` : '<span class="muted">—</span>'}</div>
          <p class="note">เปลี่ยนสิทธิ์คนเดียว: ย้ายตำแหน่งที่ HR › Employees หรือให้ยื่น Staff Request ขอสิทธิ์เพิ่ม</p></div>
        <div class="pr-eff"><b>เมนูที่เข้าได้จริง (${r.rows.length})</b>
          <table class="perm"><thead><tr><th>เมนู</th><th>ได้มาจาก</th></tr></thead><tbody>${r.rows.map(x => `<tr><td><span class="pr-dot ${x.kind}" aria-hidden="true"></span>${esc(x.label)}</td><td>${esc(x.src)}</td></tr>`).join('') || '<tr><td colspan="2">เฉพาะเมนูของตัวเอง</td></tr>'}</tbody></table>
          ${r.not.length ? `<p class="muted">ไม่เห็น: ${r.not.map(esc).join(' · ')} · Dashboard · P&amp;L · Settings</p>` : ''}</div>
      </div>`;
  }

  // ---------- ประกอบหน้า ----------
  const v0 = sub.view; sub.__pr = 1;
  sub.view = function () {
    const TABS = [['roles', 'Role'], ['check', 'ตรวจสิทธิ์รายคน'], ['adv', 'ตั้งค่าขั้นสูง']];
    const nav = `<div class="pr-tabs" role="tablist">${TABS.map(([k, t]) => `<button class="btn${st.tab === k ? ' primary' : ''}" role="tab" aria-selected="${st.tab === k}" data-a="prTab:${k}">${t}</button>`).join('')}</div>`;
    if (st.tab === 'adv') return nav + '<p class="note">หน้าจอเดิม — ปกติไม่ต้องใช้ ตั้งสิทธิ์ที่แท็บ Role แทน</p>' + v0.apply(this, arguments);
    if (!ready()) {
      /* โหลดแม่แบบสิทธิ์เองครั้งเดียว — เดิมเรียก posEnsure() แล้ววาดใหม่ทุกครั้ง posEnsure ตอบทันทีแต่ไม่ได้โหลดแม่แบบ
       * → วาด → ยังไม่พร้อม → posEnsure → วาด … วนไม่หยุด (หน้าค้าง) เมื่อแม่แบบยังไม่ถูกโหลด */
      if (!permLoad && typeof hrLoadPositions === 'function') {
        permLoad = 1;
        try { HR_POSITION_LOADING = true; } catch (_) { }
        hrLoadPositions().then(() => { permLoad = 2; }).catch(() => { permLoad = 3; }).finally(() => {
          try { HR_POSITION_LOADED = true; HR_POSITION_LOADING = false; } catch (_) { }
          if (typeof App !== 'undefined') App.render();
        });
      }
      if (permLoad === 3 || (typeof HR_POSITION_ERROR !== 'undefined' && HR_POSITION_ERROR)) return nav + '<p class="status bad">โหลดแผนกและตำแหน่งไม่สำเร็จ — ใช้แท็บตั้งค่าขั้นสูงไปก่อน หรือรีเฟรชหน้า</p>';
      return nav + '<p class="loading">กำลังโหลดแผนกและตำแหน่ง…</p>';
    }
    let h = '';
    try { h = st.tab === 'check' ? checkView() : rolesView(); } catch (e) { console.warn('perm-roles', e); h = '<p class="status bad">แสดงหน้า Role ไม่ได้ — ใช้แท็บตั้งค่าขั้นสูงไปก่อน</p>'; }
    return nav + `<p class="note" style="margin-top:0">ตั้งที่เดียว: <b>Role ของแผนก</b> (Manager / Assistant Manager / Staff) → ทุกตำแหน่งใน Role นั้นใช้ตาม → พนักงานและบัญชีผู้ใช้ปรับตามภายใน 1 นาที</p>` + h;
  };
  ms.acts = ms.acts || {};
  ms.acts.prTab = k => { st.tab = k; App.render(); };
  ms.acts.prEdit = arg => { const [k, g] = String(arg).split(':'); openEdit(k, g); };
  Object.assign(ACT, { prTab: ms.acts.prTab, prEdit: ms.acts.prEdit });   // ACT ถูกคัดลอกตอน defMod แล้ว ต้องใส่เองด้วย
  document.addEventListener('change', e => { const s = e.target.closest && e.target.closest('[data-pr-who]'); if (s) { st.who = s.value; App.render(); } });

  if (!document.querySelector('link[href*="perm-roles.css"]')) {
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'css/perm-roles.css?v=1.0.1'; document.head.appendChild(l);
  }
})();
