/* Permissions & Links › People — กดพนักงาน บัญชี ตำแหน่ง เมนู หรือสาขา
 * แล้วเห็นว่า "สิ่งนี้เชื่อมกับอะไรบ้าง" และ "ตรงไหนยังไม่เชื่อม ต้องไปแก้ที่หน้าไหน"
 * อยู่ในแอป Owner › ระบบ IT (เมนู "ใยแมงมุมคน") — js/web-host-owner.js เป็นคนเตรียมข้อมูลให้
 * ต่างจาก "ใยแมงมุมโค้ด" (js/it-linkmap.js) ที่เป็นใยของไฟล์โปรแกรมสำหรับกันโค้ดพังก่อนขึ้นระบบ
 * ไฟล์นี้วาดอย่างเดียว ไม่รู้จักที่มาของข้อมูล · ไม่แก้ไฟล์เดิม ไม่แตะ CSS ที่ใช้ร่วม */
'use strict';
(function () {
  if (typeof defMod !== 'function' || typeof MODS === 'undefined') return;
  const WB = { kind: 'emp', id: '', q: '' };
  const KINDS = [['emp', 'พนักงาน'], ['user', 'บัญชีผู้ใช้'], ['pos', 'ตำแหน่ง'], ['menu', 'เมนู / ระบบ'], ['branch', 'สาขา']];
  const esc2 = s => esc(String(s == null ? '' : s));
  const roleName = r => (typeof ROLE_NAME === 'object' && ROLE_NAME[r]) || r;
  /* หน้าที่ใช้แก้ (HR, Users, Settings) อยู่ในเว็บหลังร้าน ซึ่งเป็นคนละแอปกับที่นี่
   * ลิงก์จึงต้องพาข้ามแอป ไม่ใช่เปลี่ยน #hash ของแอป Owner */
  const go = h => 'index.html?from=owner' + h;
  /* เซิร์ฟเวอร์ลบ pinHash ออกก่อนส่งมาเสมอ (stripUser_ / stripEmp_) แล้วส่ง hasPin มาแทน
   * เช็ค u.pinHash จึงเป็นเท็จกับทุกคน = รายงานผิดว่า "ยังไม่ได้ตั้ง PIN" ทั้งร้าน */
  const hasPin = x => !!x && (x.hasPin === true || !!x.pinHash);

  /* ---------- อ่านข้อมูลที่โหลดไว้แล้ว ---------- */
  const emps = () => (S.t.employees || []).filter(e => e.status !== 'ลาออก' || WB.id === e.id);
  const users = () => (S.t.users || []);
  const devs = () => (S.t.devices || []);
  const posList = () => (typeof HR_POSITIONS !== 'undefined' ? HR_POSITIONS : []);
  const menus = () => MODS.filter(m => m.key !== 'web' && m.label);
  const userOf = e => users().find(u => u.empId === e.id);
  const empOfUser = u => u.empId ? (S.t.employees || []).find(e => e.id === u.empId) : null;
  const posOf = e => e ? posList().find(p => (e.positionId && p.id === e.positionId) || (e.positionCode && p.position_code === e.positionCode) || (!e.positionId && !e.positionCode && e.position && p.name_th === e.position)) : null;
  const permsOfUser = u => {
    if (!u) return [];
    if (u.role === 'owner') return (S.permList || []).map(x => x[0]);
    // ช่องสิทธิ์เฉพาะคนเก็บเป็น "a,b,c" (ซิงก์ตามตำแหน่ง / สิทธิ์เพิ่มจาก Staff Request เขียนแบบนี้) — เดิมอ่านเฉพาะ JSON
    // ทำให้คนที่มีสิทธิ์เฉพาะคนถูกแสดงตามค่าเริ่มต้นของระดับแทน (หน้านี้บอกสิทธิ์ผิดจากที่ใช้ได้จริง)
    if (Array.isArray(u.perms) && u.perms.length) return u.perms.map(String);
    const raw = String(u.perms || '').trim();
    if (raw) { try { const p = JSON.parse(raw); if (Array.isArray(p) && p.length) return p.map(String); } catch (_) { const l = raw.split(',').map(x => x.trim()).filter(Boolean); if (l.length) return l; } }
    const byRole = typeof currentPerms === 'function' ? currentPerms() : {};
    return byRole[u.role] || [];
  };
  const canSee = (m, perms, role) => role === 'owner' || !m.perm || !m.perm.length || m.perm.some(k => k === '*' || perms.includes(k));
  /* "ระดับนี้ควรเข้าถึงอะไรได้" = ค่าเริ่มต้นของระดับนั้นที่ฝั่งเซิร์ฟเวอร์กำหนดไว้
   * ใช้แยก "ควรใช้ได้แต่ใช้ไม่ได้ (ต้องแก้)" ออกจาก "ไม่ได้ตั้งใจให้เข้าอยู่แล้ว"
   * ถ้าไม่แยก หน้าจะเสนอให้ "ให้สิทธิ์ admin กับระดับ Staff" ซึ่งเป็นการยกระบบทั้งร้านให้บาริสต้า */
  /* โครงสร้างองค์กร (เจ้าของร้านกำหนด 9 ธ.ค. 2569 · js/org-structure.js):
   *   Role        = ระดับในแผนก Manager / Assistant Manager / Staff (hr_positions.level = Management / Supervisory / Staff)
   *   ชื่อตำแหน่ง = งานที่ทำ (บาริสต้า, Accounting …) · กลุ่มระบบ = รหัส staff/manager/hr/verifier (u.role / e.role) ตั้งตามตำแหน่ง
   * เดิมหน้านี้เดาว่า "ระดับ manager ต้องคู่กับตำแหน่งรหัส MANAGER" — ใช้ไม่ได้แล้ว (HR Manager มีกลุ่มระบบ hr)
   * ตอนนี้เทียบกลุ่มระบบของคนกับที่ตำแหน่งกำหนดจริง (แม่แบบสิทธิ์ของตำแหน่ง) */
  const LV_TH = { Management: 'Manager', Supervisory: 'Assistant Manager', Staff: 'Staff' };
  const depName = p => { const d = p && (typeof HR_DEPARTMENTS !== 'undefined' ? HR_DEPARTMENTS : []).find(x => x.id === p.department_id); return d ? d.name : (p && p.department) || ''; };
  function tmplOf(p) {
    if (!p) return null;
    if (window.PosPerms && typeof window.PosPerms.tmpl === 'function' && window.PosPerms.ready && window.PosPerms.ready()) return window.PosPerms.tmpl(p.id);
    const rows = (window.HR_POSITION_PERMS || []).filter(r => r.position_id === p.id && r.status === 'active' && r.application_key === 'cms');
    if (!rows.length) return null;
    const c = rows[0].permission_codes || [], role = (c.find(x => String(x).startsWith('role:')) || '').slice(5), perms = c.filter(x => !String(x).startsWith('role:'));
    return { set: !!(role || perms.length), role, perms };
  }
  const roleLine = p => { const t = tmplOf(p); if (t && t.role === 'verifier') return 'ตำแหน่งพิเศษ'; return (depName(p) || 'ไม่ระบุแผนก') + ' · ' + (LV_TH[p.level] || 'ไม่ระบุ Role'); };
  const meantFor = role => role === 'owner' ? (S.permList || []).map(x => x[0])
    : ((typeof DEFAULT_PERMS === 'object' && DEFAULT_PERMS && DEFAULT_PERMS[role]) || []);
  const title = (kind, id) => {
    if (kind === 'emp') { const e = empById(id); return e ? shortName(e) + ' · ' + (e.code || '') : ''; }
    if (kind === 'user') { const u = users().find(x => x.id === id); return u ? (u.name || u.username) : ''; }
    if (kind === 'pos') { const p = posList().find(x => x.id === id); return p ? (p.name_th || p.name_en) : ''; }
    if (kind === 'menu') { const m = menus().find(x => x.key === id); return m ? m.label : ''; }
    if (kind === 'branch') return branchName(id);
    return '';
  };

  /* กลุ่มของพนักงาน + ข้อมูลที่ขัดกับกลุ่ม (ผู้บริหารมีตารางงาน/เงินเดือน/ใบลา · Role ที่ยังไม่กำหนดกลุ่ม) */
  function groupSpoke(e, grp) {
    const m = (typeof S !== 'undefined' && S.month) || new Date().toISOString().slice(0, 7);
    const t = (typeof S !== 'undefined' && S.t) || {};
    const known = typeof roleGroupOf === 'function' && roleGroupOf(e.role);
    const what = { exec: 'ไม่ลงเวลา · ไม่มีตารางงาน · ไม่คิดเงินเดือน/วันลา · ไม่ขึ้นในรายชื่อทำงาน', bo: 'ลงเวลา/ตาราง Back Office/เงินเดือน/วันลา · เห็นเฉพาะผู้บริหารและ Back Office', branch: 'Roster สาขา · Manager สาขาเห็น' }[grp];
    if (!known && e.role) return { status: 'warn', label: 'กลุ่ม', note: GROUP_TH[grp] + ' (เดาจากสาขา) — Role ' + roleName(e.role) + ' ยังไม่ได้กำหนดกลุ่ม', fix: 'เพิ่ม Role นี้ใน ROLE_GROUP (js/role-groups.js) และ 70_RoleGroups.gs' };
    if (grp === 'exec') {
      const sch = (t.schedule || []).filter(r => r.empId === e.id && (r.date || '').startsWith(m) && String(r.shift || '').trim()).length;
      const pay = (t.payroll || []).filter(r => r.empId === e.id && String(r.month || '') === m).length;
      const lv = (t.leaves || []).filter(r => r.empId === e.id && (r.dateFrom || '').startsWith(m.slice(0, 4))).length;
      const bad = [sch ? 'ตารางงาน ' + sch + ' วัน' : '', pay ? 'เงินเดือนเดือนนี้' : '', lv ? 'ใบลา ' + lv + ' ใบ' : ''].filter(Boolean);
      if (bad.length) return { status: 'warn', label: 'กลุ่ม', note: 'ผู้บริหารสูงสุด แต่ยังมีข้อมูล: ' + bad.join(' · '), fix: 'ผู้บริหารไม่อยู่ในการคำนวณ — ข้อมูลนี้ไม่ถูกนับ ลบออกได้ที่หน้าที่เกี่ยวข้อง' };
    }
    return { label: 'กลุ่ม', note: GROUP_TH[grp] + ' · ' + what };
  }

  /* ---------- หัวใจ: สิ่งนี้เชื่อมกับอะไร และอะไรยังไม่เชื่อม ---------- */
  function spokes(kind, id) {
    const out = [];
    const add = (o) => out.push({ status: 'ok', ...o });
    if (kind === 'emp') {
      const e = empById(id); if (!e) return out;
      const u = userOf(e), p = posOf(e), d = u ? devs().filter(x => x.uid === u.id && x.status === 'active') : [];
      const perms = permsOfUser(u), seen = menus().filter(m => u && canSee(m, perms, u.role));
      /* กลุ่มพนักงาน (js/role-groups.js): ผู้บริหาร/Back Office ไม่สังกัดสาขา = ถูกต้อง ไม่ใช่ข้อมูลขาด */
      const grp = typeof empGroup === 'function' ? empGroup(e) : '';
      if (grp) add(groupSpoke(e, grp));
      if (grp && grp !== 'branch' && !String(e.branch || '').trim()) add({ label: 'สาขา', note: grp === 'exec' ? 'ไม่สังกัดสาขา (ผู้บริหารสูงสุด)' : 'Back Office — ไม่สังกัดสาขา' });
      else if (grp && grp !== 'branch') add({ status: 'warn', label: 'สาขา', note: 'กลุ่ม ' + GROUP_TH[grp] + ' แต่ตั้งสาขาประจำไว้ ' + branchName(e.branch), fix: 'Back Office/ผู้บริหารไม่ควรมีสาขาประจำ — ล้างช่องสาขาที่ HR › พนักงาน (ไปช่วยสาขาให้ใช้ตารางงาน)', href: go('#hr') });
      else add(typeof branchBy === 'function' && branchBy(e.branch)
        ? { label: 'สาขา', note: branchName(e.branch), to: { kind: 'branch', id: e.branch } }
        : { status: 'miss', label: 'สาขา', note: e.branch ? 'รหัสสาขา ' + e.branch + ' ไม่มีในทะเบียนสาขา' : 'ยังไม่ได้ระบุสาขา', fix: 'แก้ที่ HR › พนักงาน หรือเพิ่มสาขาในแอป Owner', href: go('#hr') });
      /* ตำแหน่ง: จับคู่ด้วยชื่อได้ก็จริง แต่ถ้าไม่มี "รหัสตำแหน่ง" ระบบออเดอร์และสิทธิ์ตามตำแหน่งจะไม่เห็น
       * (นี่คือต้นเหตุเดียวกับที่ตำแหน่งไม่ซิงก์ไประบบออเดอร์) จึงต้องแยกจากกรณีที่ผูกครบจริง */
      if (p && e.positionId) add({ label: 'ตำแหน่ง', note: p.name_th + (p.department ? ' · ' + p.department : ''), to: { kind: 'pos', id: p.id } });
      else if (p) add({ status: 'warn', label: 'ตำแหน่ง', note: p.name_th + ' · ผูกด้วยชื่อเท่านั้น ยังไม่มีรหัสตำแหน่ง', fix: 'ระบบออเดอร์และสิทธิ์ตามตำแหน่งจะยังไม่เห็นตำแหน่งนี้', href: go('#hr'), to: { kind: 'pos', id: p.id }, do: 'posid', doLabel: 'เติมรหัสตำแหน่งให้', doNote: 'บันทึก positionId และ positionCode ของ "' + p.name_th + '" ลงในประวัติพนักงาน' });
      else if (e.position) add({ status: 'warn', label: 'ตำแหน่ง', note: '"' + e.position + '" ไม่มีในทะเบียนตำแหน่ง', fix: 'เปิด HR › พนักงาน แล้วเลือกตำแหน่งจากรายการ หรือเพิ่มตำแหน่งนี้ที่ HR › Positions', href: go('#hr') });
      else if (typeof needsPosition === 'function' && !needsPosition(e.role || (u && u.role)))
        add({ label: 'ตำแหน่ง', note: 'ไม่มีตำแหน่ง — กลุ่มระบบ ' + roleName(e.role || (u && u.role)) + ' เป็นสิทธิ์อนุมัติ ไม่ใช่ตำแหน่งงานในร้าน' });
      else add({ status: 'miss', label: 'ตำแหน่ง', note: 'ยังไม่กำหนดตำแหน่ง', fix: 'เปิด HR › พนักงาน แล้วเลือกตำแหน่ง', href: go('#hr') });
      /* ระดับกับตำแหน่งไม่ตรงกัน — เคยทำให้ตำแหน่งที่ถูกต้องถูกเขียนทับมาแล้ว (ดู HANDOFF)
       * ไม่มีปุ่มซ่อมโดยตั้งใจ: การเปลี่ยนตำแหน่งงานของคนเป็นเรื่องที่เจ้าของร้านต้องตัดสินใจเอง */
      const pt = tmplOf(p);
      if (p) add(pt && pt.role === 'verifier' ? { label: 'Role ในแผนก', note: 'ตำแหน่งพิเศษ (ไม่อยู่ใน Role ของแผนก)' }
        : depName(p) && LV_TH[p.level] ? { label: 'Role ในแผนก', note: roleLine(p) }
          : { status: 'warn', label: 'Role ในแผนก', note: 'ตำแหน่ง "' + p.name_th + '" ยังไม่ระบุ' + (depName(p) ? '' : 'แผนก') + (depName(p) || LV_TH[p.level] ? '' : ' และ ') + (LV_TH[p.level] ? '' : 'Role (Manager / Assistant Manager / Staff)'), fix: 'แก้ที่ HR › Positions — สิทธิ์ตาม Role ของแผนกจะยังไม่ถูกใช้กับตำแหน่งนี้', href: go('#hr/positions'), to: { kind: 'pos', id: p.id } });
      /* กลุ่มระบบของคนต้องตรงกับที่ตำแหน่งกำหนด — ไม่ตรง = ซิงก์ยังไม่ทำ (ปกติแก้เองภายใน 1 นาที) */
      const er = e.role || (u && u.role);
      if (pt && pt.role && er && er !== pt.role && er !== 'owner') add({ status: 'warn', label: 'กลุ่มระบบ', note: 'ตอนนี้ ' + roleName(er) + ' แต่ตำแหน่งกำหนด ' + roleName(pt.role), fix: 'ระบบซิงก์จะแก้ให้เองภายใน 1 นาที — ถ้ายังไม่หาย ตรวจที่ IT Monitor' });
      else if (er) add({ label: 'กลุ่มระบบ', note: roleName(er) + (pt && pt.role ? ' (ตามตำแหน่ง)' : '') });
      if (u) add({ label: 'บัญชีเข้าใช้งาน', note: u.username + ' · ' + (u.status === 'active' ? 'เปิดใช้งาน' : 'ปิดอยู่'), status: u.status === 'active' ? 'ok' : 'warn', to: { kind: 'user', id: u.id }, fix: u.status === 'active' ? '' : 'เปิดใช้งานบัญชีคืนเพื่อให้เข้าระบบได้', href: go('#users'), ...(u.status === 'active' ? {} : { do: 'enable', doLabel: 'เปิดใช้งานบัญชี' }) });
      else add({ status: 'miss', label: 'บัญชีเข้าใช้งาน', note: 'ยังไม่มีบัญชี — เข้าเว็บหลังร้านและแอปไม่ได้', fix: 'สร้างบัญชีแล้วผูกกับพนักงานคนนี้', href: go('#users'), do: 'mkuser', doLabel: 'สร้างบัญชีให้เลย' });
      /* ของที่ต่อจากบัญชี: ถ้ายังไม่มีบัญชี ก็ยังแสดงไว้ให้เห็นว่าติดเป็นลูกโซ่ ไม่ใช่ซ่อนหายไป */
      add(!u ? { status: 'miss', label: 'รหัส PIN', note: 'ยังไม่มีบัญชี จึงยังตั้ง PIN ไม่ได้', fix: 'สร้างบัญชีก่อนที่เมนู Users', href: go('#users') }
        : hasPin(u) ? { label: 'รหัส PIN', note: 'ตั้งแล้ว' + (u.pinSetAt ? ' · ' + String(u.pinSetAt).slice(0, 10) : '') }
          : { status: 'miss', label: 'รหัส PIN', note: 'ยังไม่ได้ตั้ง PIN เข้าใช้งาน', fix: 'ระบบตั้ง PIN แทนใครไม่ได้ — ออกรหัสเปิดใช้งานให้เจ้าตัวไปตั้งเอง', href: go('#users'), do: 'pin', doLabel: 'ออกรหัสเปิดใช้งาน' });
      add(e.lineUserId ? { label: 'LINE', note: 'ผูกแล้ว' + (e.lineName ? ' · ' + e.lineName : '') }
        : { status: 'warn', label: 'LINE', note: 'ยังไม่ผูก — ลงเวลา ขอลา ดูตารางงานผ่าน LINE ไม่ได้', fix: 'ให้พนักงานขอรหัสผูก LINE ในแอปพนักงาน', href: go('#me') });
      /* ตาราง "เครื่อง" มีเฉพาะแอป Owner — ที่นี่อยู่ในแอป Owner แล้ว จึงบอกได้จริงว่ามีกี่เครื่อง */
      add(!u ? { status: 'warn', label: 'เครื่องที่ผูกไว้', note: 'ยังไม่มีบัญชี จึงผูกเครื่องไม่ได้', fix: 'สร้างบัญชีก่อน', do: 'mkuser', doLabel: 'สร้างบัญชีให้เลย' }
        : d.length ? { label: 'เครื่องที่ผูกไว้', note: d.length + ' เครื่อง (เปิดแอปไม่ต้องพิมพ์ชื่อผู้ใช้)' }
          : { status: 'warn', label: 'เครื่องที่ผูกไว้', note: 'ยังไม่ผูกเครื่อง — เปิดแอปทุกครั้งต้องพิมพ์ชื่อผู้ใช้เอง', fix: 'ผูกเครื่องได้ที่แอป Owner › อุปกรณ์ (ทำที่เครื่องของพนักงาน)' });
      const ord = perms.includes('orders') || perms.includes('catalog');
      add(!u ? { status: 'warn', label: 'ระบบออเดอร์', note: 'ยังไม่มีบัญชี จึงเข้าระบบออเดอร์ไม่ได้', fix: 'สร้างบัญชีก่อนที่เมนู Users', href: go('#users') }
        : ord && u.status === 'active' && hasPin(u)
          ? { label: 'ระบบออเดอร์', note: 'ใช้งานได้ · ' + [perms.includes('orders') ? 'Live Orders' : '', perms.includes('catalog') ? 'Web Admin Portal' : ''].filter(Boolean).join(' · ') }
          : !ord && pt && pt.set
            /* Role ของแผนกไม่ได้เปิดหมวดออเดอร์ = ตั้งใจ (เช่น HR) ไม่ใช่ข้อบกพร่อง · เปิดเมื่อจำเป็นที่ Role ของแผนก */
            ? { label: 'ระบบออเดอร์', note: 'ไม่ได้ใช้ — Role ' + roleLine(p) + ' ไม่ได้เปิดหมวดออเดอร์ LINE', href: go('#set/perms') }
            : { status: 'warn', label: 'ระบบออเดอร์', note: !ord ? 'กลุ่มระบบ ' + roleName(u.role) + ' ยังไม่มีสิทธิ์ orders' : 'ต้องเปิดใช้งานบัญชีและตั้ง PIN ก่อน', fix: ord ? 'เปิดใช้งานบัญชีและให้เจ้าตัวตั้ง PIN' : 'ถ้าต้องใช้: เปิดหมวดออเดอร์ที่ Settings › Permissions › Role', href: go('#set/perms') });
      add(!u ? { status: 'miss', label: 'เมนูที่เข้าได้', note: 'ยังไม่มีบัญชี จึงเข้าเมนูใดไม่ได้เลย', fix: 'สร้างบัญชีที่เมนู Users', href: go('#users') }
        : { label: 'เมนูที่เข้าได้', note: seen.length + ' เมนู · ' + seen.slice(0, 4).map(m => m.label).join(', ') + (seen.length > 4 ? ' …' : ''), status: seen.length ? 'ok' : 'miss', fix: seen.length ? '' : 'Role นี้ยังไม่ได้รับสิทธิ์เมนูใดเลย — ตั้งที่ Settings › Permissions › Role', href: go('#set/perms') });
      if (e.status === 'ลาออก' && u && u.status === 'active') add({ status: 'miss', label: 'สถานะ', note: 'ลาออกแล้วแต่บัญชียังเปิดอยู่ — ยังเข้าระบบได้', fix: 'ปิดบัญชีเพื่อตัดการเข้าถึง แล้วไปยกเลิกเครื่องที่ผูกไว้ในแอป Owner', href: go('#users'), do: 'disable', doLabel: 'ปิดบัญชีให้' });
      else if (e.status === 'ลาออก') add({ status: 'warn', label: 'สถานะ', note: 'ลาออกแล้ว · บัญชีปิดแล้ว — เหลือยกเลิกเครื่องที่ผูกไว้ในแอป Owner' });
      return out;
    }
    if (kind === 'user') {
      const u = users().find(x => x.id === id); if (!u) return out;
      const e = empOfUser(u), perms = permsOfUser(u), seen = menus().filter(m => canSee(m, perms, u.role));
      const d = devs().filter(x => x.uid === u.id && x.status === 'active');
      add(e ? { label: 'พนักงาน', note: shortName(e) + ' · ' + (e.code || ''), to: { kind: 'emp', id: e.id } }
        : { status: u.role === 'owner' ? 'ok' : 'miss', label: 'พนักงาน', note: u.role === 'owner' ? 'บัญชีเจ้าของร้าน ไม่ต้องผูกพนักงาน' : 'ยังไม่ผูกกับพนักงานคนไหน — ตารางงาน เวลาทำงาน และ LINE จะไม่รู้ว่าเป็นใคร', fix: 'แก้บัญชีที่ Users แล้วเลือกพนักงาน', href: go('#users') });
      const up = e ? posOf(e) : null;
      if (up) add({ label: 'Role ในแผนก', note: up.name_th + ' · ' + roleLine(up), to: { kind: 'pos', id: up.id } });
      add({ label: 'กลุ่มระบบ', note: roleName(u.role) + (up && tmplOf(up) && tmplOf(up).role ? ' (ตามตำแหน่ง)' : e ? '' : ' (บัญชีระบบ ไม่ผูกพนักงาน)') });
      add({ label: 'สิทธิ์ที่ได้', note: perms.length + ' สิทธิ์' + (perms.length ? ' · ' + perms.slice(0, 5).join(', ') : ''), status: perms.length ? 'ok' : 'miss', fix: perms.length ? '' : 'ตั้งสิทธิ์ที่ Settings › Permissions', href: go('#set/perms') });
      add({ label: 'เมนูที่เข้าได้', note: seen.length + ' เมนู', status: seen.length ? 'ok' : 'miss', href: go('#set/perms') });
      add(hasPin(u) ? { label: 'รหัส PIN', note: 'ตั้งแล้ว' + (u.pinSetAt ? ' · ' + String(u.pinSetAt).slice(0, 10) : '') } : { status: 'miss', label: 'รหัส PIN', note: 'ยังไม่ได้ตั้ง', fix: 'ออกรหัสเปิดใช้งานให้เจ้าตัวไปตั้งเอง', href: go('#users'), do: 'pin', doLabel: 'ออกรหัสเปิดใช้งาน' });
      add(d.length ? { label: 'เครื่องที่ผูกไว้', note: d.length + ' เครื่อง' } : { status: 'warn', label: 'เครื่องที่ผูกไว้', note: 'ยังไม่ผูกเครื่อง', fix: 'ผูกเครื่องได้ที่แอป Owner › อุปกรณ์' });
      add(u.branch || u.branchAccess ? { label: 'ขอบเขตสาขา', note: (u.branchAccess === '*' ? 'ทุกสาขา' : branchName(u.branch)) + (u.branchAccess === '*' && typeof roleGroupOf === 'function' && roleGroupOf(u.role) === 'branch' ? ' · กลุ่มสาขา: ไม่เห็น Back Office/ผู้บริหาร' : '') } : { status: 'warn', label: 'ขอบเขตสาขา', note: 'ยังไม่ระบุ', href: go('#users') });
      return out;
    }
    if (kind === 'pos') {
      const p = posList().find(x => x.id === id); if (!p) return out;
      const hold = (S.t.employees || []).filter(e => posOf(e) && posOf(e).id === p.id);
      const ptp = tmplOf(p), sp = !!(ptp && ptp.role === 'verifier');
      add(depName(p) ? { label: 'แผนก', note: depName(p) } : { status: sp ? 'ok' : 'warn', label: 'แผนก', note: 'ยังไม่ผูกแผนก', fix: sp ? '' : 'กำหนดแผนกที่ HR › Positions', href: go('#hr/positions') });
      add(sp ? { label: 'Role ในแผนก', note: 'ตำแหน่งพิเศษ (กลุ่มระบบ Controller) — ไม่อยู่ใน Role ของแผนก' }
        : LV_TH[p.level] ? { label: 'Role ในแผนก', note: LV_TH[p.level] }
          : { status: 'warn', label: 'Role ในแผนก', note: p.level ? '"' + p.level + '" ไม่ใช่ Role ที่ใช้ได้' : 'ยังไม่ระบุ', fix: 'เลือก Role (Manager / Assistant Manager / Staff) ที่ HR › Positions — สิทธิ์ตั้งตาม Role ของแผนก', href: go('#hr/positions') });
      if (ptp && ptp.role) add({ label: 'กลุ่มระบบ', note: roleName(ptp.role) });
      add({ label: 'สถานะ', note: p.status === 'active' ? 'เปิดใช้งาน' : 'ปิดอยู่', status: p.status === 'active' ? 'ok' : 'warn' });
      add(hold.length ? { label: 'พนักงานที่ถือตำแหน่งนี้', note: hold.length + ' คน · ' + hold.slice(0, 4).map(shortName).join(', '), to: hold.length === 1 ? { kind: 'emp', id: hold[0].id } : null }
        : { status: 'warn', label: 'พนักงานที่ถือตำแหน่งนี้', note: 'ยังไม่มีใครถือตำแหน่งนี้', fix: 'กำหนดตำแหน่งให้พนักงานที่ HR › พนักงาน', href: go('#hr') });
      add(ptp && ptp.set ? { label: 'สิทธิ์ตาม Role', note: ptp.perms.length + ' สิทธิ์ · ตั้งที่ Settings › Permissions › Role', href: go('#set/perms') }
        : { status: 'warn', label: 'สิทธิ์ตาม Role', note: 'ตำแหน่งนี้ยังไม่มีแม่แบบสิทธิ์', fix: 'ตั้ง Role ของแผนกที่ Settings › Permissions › Role แล้วบันทึก', href: go('#set/perms') });
      return out;
    }
    if (kind === 'menu') {
      const m = menus().find(x => x.key === id); if (!m) return out;
      const need = m.perm || [];
      /* Role ที่เข้าได้ = แผนก · Role ของตำแหน่งที่แม่แบบสิทธิ์มีสิทธิ์นี้ (ที่ใช้จริง) · ไม่มีตำแหน่งตั้งเลย → ค่าเริ่มต้นตามกลุ่มระบบเดิม */
      const posRoles = [...new Set(posList().filter(p => p.status !== 'inactive').filter(p => { const t = tmplOf(p); return t && t.set && (!need.length || need.some(k => t.perms.includes(k))); }).map(roleLine))];
      const byRole = typeof currentPerms === 'function' ? currentPerms() : {};
      const roles = posRoles.length || posList().some(p => tmplOf(p)) ? posRoles : Object.keys(byRole).filter(r => !need.length || need.some(k => (byRole[r] || []).includes(k))).map(r => (typeof ROLE_NAME === 'object' && ROLE_NAME[r]) || r);
      const who = users().filter(u => canSee(m, permsOfUser(u), u.role));
      add({ label: 'สิทธิ์ที่ต้องมี', note: need.length ? need.join(' หรือ ') : 'ทุกคนเข้าได้' });
      add(!need.length ? { label: 'Role ที่เข้าได้', note: 'ทุกคน' } : roles.length ? { label: 'Role ที่เข้าได้', note: roles.join(', ') }
        : { status: 'miss', label: 'Role ที่เข้าได้', note: 'ยังไม่มี Role ไหนได้สิทธิ์นี้เลย — เมนูนี้ไม่มีใครเห็นนอกจากเจ้าของร้าน', fix: 'เปิดหมวดที่ต้องใช้ใน Role ของแผนก (Settings › Permissions › Role)', href: go('#set/perms') });
      add(who.length ? { label: 'ผู้ใช้ที่เข้าได้จริง', note: who.length + ' บัญชี · ' + who.slice(0, 4).map(u => u.name || u.username).join(', '), to: who.length === 1 ? { kind: 'user', id: who[0].id } : null }
        : { status: 'miss', label: 'ผู้ใช้ที่เข้าได้จริง', note: 'ไม่มีบัญชีไหนเข้าเมนูนี้ได้', fix: 'ตรวจสิทธิ์ที่ Settings › Permissions', href: go('#set/perms') });
      if (m.subs && m.subs.length) add({ label: 'หน้าย่อย', note: m.subs.length + ' หน้า · ' + m.subs.map(s => s.label).slice(0, 4).join(', ') });
      add({ label: 'เปิดเมนูนี้', note: m.desc || '', href: go('#') + m.key });
      return out;
    }
    if (kind === 'branch') {
      const es = (S.t.employees || []).filter(e => e.branch === id && e.status !== 'ลาออก');
      const us = users().filter(u => u.branch === id);
      const b = typeof branchBy === 'function' ? branchBy(id) : null;
      add(b ? { label: 'ทะเบียนสาขา', note: (b.name || id) + ' · ' + (b.status || '') } : { status: 'miss', label: 'ทะเบียนสาขา', note: 'ไม่พบรหัสสาขานี้ในทะเบียน', fix: 'เพิ่มสาขาในแอป Owner › ระบบ IT › สาขา' });
      add(es.length ? { label: 'พนักงาน', note: es.length + ' คน · ' + es.slice(0, 4).map(shortName).join(', ') } : { status: 'warn', label: 'พนักงาน', note: 'ยังไม่มีพนักงานในสาขานี้', href: go('#hr') });
      add(us.length ? { label: 'บัญชีผู้ใช้', note: us.length + ' บัญชี' } : { status: 'warn', label: 'บัญชีผู้ใช้', note: 'ยังไม่มีบัญชีผูกกับสาขานี้', href: go('#users') });
      if (b) add(b.lat && b.lng ? { label: 'พิกัดลงเวลา', note: 'ตั้งแล้ว · รัศมี ' + (b.radius || '-') + ' ม.' } : { status: 'warn', label: 'พิกัดลงเวลา', note: 'ยังไม่ตั้งพิกัด — ลงเวลาด้วย GPS ไม่ได้' });
      return out;
    }
    return out;
  }


  /* ---------- ซ่อมให้ ----------
   * ทำได้เฉพาะงานที่ระบบทำแทนได้จริงและย้อนกลับได้ · ทุกปุ่มต้องกดยืนยันสองครั้ง (armed)
   * ของที่ระบบทำแทนไม่ได้ (ตั้ง PIN แทนเจ้าตัว ผูก LINE แทน ผูกเครื่องแทน) ไม่มีปุ่มซ่อม
   * — ออกให้ได้แค่ "รหัสเปิดใช้งาน" กับข้อความสั่งงานให้เอาไปส่งต่อ */
  const canFix = () => !!S.me && (S.me.role === 'owner' || (S.me.perms || []).includes('users'));
  const ctxUser = () => WB.kind === 'user' ? users().find(x => x.id === WB.id) : userOf(empById(WB.id) || {});
  const OPS = {
    async posid(b) {
      const e = empById(WB.id), p = posOf(e); if (!e || !p) throw new Error('ไม่พบตำแหน่งที่จะผูก');
      await busy(b, () => DB.upsert('employees', { ...e, positionId: p.id, positionCode: p.position_code || '' }), 'กำลังเติมรหัสตำแหน่ง…');
      toast('เติมรหัสตำแหน่งของ ' + shortName(e) + ' แล้ว · ระบบออเดอร์จะเห็นตำแหน่งนี้ในรอบซิงก์ถัดไป');
    },
    async mkuser(b) {
      const e = empById(WB.id); if (!e) throw new Error('ไม่พบพนักงาน');
      if (userOf(e)) throw new Error('พนักงานคนนี้มีบัญชีอยู่แล้ว');
      const role = e.role || 'staff', pre = window.UNAME ? UNAME.prefixFor(role, e.id) : ((typeof UPREFIX === 'object' && UPREFIX[role]) || '');   // Controller = f_ / h_ ตามแผนก (username-prefix.js)
      const seed = String(e.code || e.nickname || 'user').toLowerCase().replace(/[^a-z0-9_]/g, '') || 'user';
      let un = pre + seed, i = 1;
      while (users().some(x => String(x.username).toLowerCase() === un)) un = pre + seed + (++i);
      const r = await busy(b, () => DB.upsert('users', { username: un, name: shortName(e), role, empId: e.id, branch: e.branch || '', branchAccess: '', perms: '', status: 'active' }), 'กำลังสร้างบัญชี…');
      toast('สร้างบัญชี ' + un + ' ให้ ' + shortName(e) + ' แล้ว');
      if (r && r.setupCode && typeof showSetupCode === 'function') {
        const code = r.setupCode, row = users().find(x => x.id === r.id); if (row) delete row.setupCode;
        setTimeout(() => showSetupCode({ username: r.username || un, setupCode: code, days: 7 }, { name: shortName(e), empId: e.id }), 0);
      }
    },
    async pin(b) {
      const u = ctxUser(); if (!u) throw new Error('ยังไม่มีบัญชี');
      const r = await busy(b, () => API.write({ op: 'resetUserPin', id: u.id }), 'กำลังออกรหัส…');
      DB.local('users', { id: u.id, pending: true, hasPin: false, pinSetAt: '' });
      if (typeof showSetupCode === 'function') showSetupCode(r, u);
    },
    async enable(b) { const u = ctxUser(); if (!u) throw new Error('ไม่พบบัญชี'); await busy(b, () => DB.upsert('users', { ...u, status: 'active' }), '…'); toast('เปิดใช้งานบัญชี ' + u.username + ' แล้ว'); },
    async disable(b) { const u = ctxUser(); if (!u) throw new Error('ไม่พบบัญชี'); await busy(b, () => DB.upsert('users', { ...u, status: 'disabled' }), '…'); toast('ปิดบัญชี ' + u.username + ' แล้ว'); },
    async perm(b, arg) {
      const [key, role] = String(arg).split(':'); if (!key || !role) throw new Error('ไม่รู้ว่าจะให้สิทธิ์อะไร');
      const P = typeof currentPerms === 'function' ? currentPerms() : {}, out = {};
      (typeof PERM_ROLES !== 'undefined' ? PERM_ROLES : Object.keys(P)).forEach(r => { out[r] = (P[r] || []).slice(); });
      if (!out[role]) out[role] = [];
      if (!out[role].includes(key)) out[role].push(key);
      S.settings.perms = JSON.stringify(out);
      await busy(b, () => DB.saveSettings(), 'กำลังบันทึกสิทธิ์…');
      toast('ให้สิทธิ์ ' + key + ' กับกลุ่มระบบ ' + roleName(role) + ' แล้ว · มีผลตอนเข้าสู่ระบบครั้งถัดไป');
    }
  };
  async function runFix(code, btn) {
    const [op, ...rest] = String(code).split(':');
    if (!OPS[op]) return;
    if (!canFix()) { toast('ต้องมีสิทธิ์ Users ถึงจะซ่อมให้ได้'); return; }
    try { await OPS[op](btn, rest.join(':')); App.render(); } catch (e) { toast(e.message); }
  }

  const broken = (kind, id) => spokes(kind, id).filter(s => s.status !== 'ok');
  function allBroken() {
    const rows = [];
    emps().forEach(e => broken('emp', e.id).filter(s => s.status === 'miss').forEach(s => rows.push({ kind: 'emp', id: e.id, who: shortName(e), s })));
    users().forEach(u => broken('user', u.id).filter(s => s.status === 'miss').forEach(s => rows.push({ kind: 'user', id: u.id, who: u.name || u.username, s })));
    menus().forEach(m => broken('menu', m.key).filter(s => s.status === 'miss').forEach(s => rows.push({ kind: 'menu', id: m.key, who: m.label, s })));
    return rows;
  }

  /* ---------- วาดใยแมงมุม (ศูนย์กลาง + วงรอบ) ---------- */
  function web(kind, id) {
    const sp = spokes(kind, id); if (!sp.length) return '';
    const n = sp.length, W = 980, R = Math.min(300, 170 + n * 8), H = 2 * R + 150, cx = W / 2, cy = H / 2;
    const col = s => s === 'miss' ? '#c32929' : s === 'warn' ? '#b5790f' : '#168250';
    let g = '';
    sp.forEach((s, i) => {
      const a = -Math.PI / 2 + (i * 2 * Math.PI / n);
      const x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R;
      const bw = 210, bh = 54, bx = Math.max(8, Math.min(W - bw - 8, x - bw / 2)), by = y - bh / 2;
      g += '<path class="wb-e ' + s.status + '" d="M ' + (cx + Math.cos(a) * 92) + ' ' + (cy + Math.sin(a) * 46) + ' L ' + (bx + bw / 2) + ' ' + (by + (y > cy ? 0 : bh)) + '"/>';
      g += '<g class="wb-n" data-wb-spoke="' + i + '" tabindex="0" role="button" aria-label="' + esc2(s.label + ' ' + s.note) + '">'
        + '<rect x="' + bx + '" y="' + by + '" width="' + bw + '" height="' + bh + '" rx="12" fill="#fff" stroke="' + col(s.status) + '" stroke-width="' + (s.status === 'ok' ? 1.5 : 2.4) + '"/>'
        + '<circle cx="' + (bx + 14) + '" cy="' + (by + 16) + '" r="5" fill="' + col(s.status) + '"/>'
        + '<text class="wb-l" x="' + (bx + 26) + '" y="' + (by + 20) + '">' + esc2(s.label) + '</text>'
        + '<text class="wb-s" x="' + (bx + 12) + '" y="' + (by + 40) + '">' + esc2(s.note.length > 34 ? s.note.slice(0, 33) + '…' : s.note) + '</text></g>';
    });
    const bad = sp.filter(s => s.status !== 'ok').length;
    return '<svg class="wb-svg" viewBox="0 0 ' + W + ' ' + H + '" style="width:' + W + 'px" role="img" aria-label="ความเชื่อมโยงของ ' + esc2(title(kind, id)) + '">' + g
      + '<g><ellipse cx="' + cx + '" cy="' + cy + '" rx="92" ry="46" fill="#07583f"/>'
      + '<text class="wb-ct" x="' + cx + '" y="' + (cy - 4) + '">' + esc2((title(kind, id) || '').slice(0, 18)) + '</text>'
      + '<text class="wb-cs" x="' + cx + '" y="' + (cy + 16) + '">' + esc2((KINDS.find(k => k[0] === kind) || [])[1] || '') + (bad ? ' · ค้าง ' + bad : '') + '</text></g></svg>';
  }

  /* ---------- คำตอบหลักที่เจ้าของร้านถาม: คนนี้ใช้ฟังก์ชันอะไรได้บ้าง และอะไรยังใช้ไม่ได้ ----------
   * แปลงเรื่องเทคนิค (บัญชี / PIN / สิทธิ์ / LINE) เป็นรายการงานที่ใช้ตัดสินใจได้ทันที */
  function features(kind, id) {
    const u = kind === 'user' ? users().find(x => x.id === id) : userOf(empById(id) || {});
    const e = kind === 'emp' ? empById(id) : empOfUser(u || {});
    /* ยังไม่มีบัญชี ก็ยังรู้ระดับได้จากประวัติพนักงาน — ใช้บอกว่าอะไร "ควรได้" อะไร "ไม่ได้ตั้งใจให้" */
    const perms = permsOfUser(u), role = (u && u.role) || (e && e.role) || '';
    const live = !!u && u.status === 'active', ready = live && hasPin(u);
    const out = [], mkuser = kind === 'emp' && !u ? { do: 'mkuser', doLabel: 'สร้างบัญชีให้เลย' } : null;
    const b = !u ? { why: 'ยังไม่มีบัญชีเข้าใช้งาน', fix: mkuser }
      : !live ? { why: 'บัญชีถูกปิดอยู่', fix: { do: 'enable', doLabel: 'เปิดใช้งานบัญชี' } }
        : { why: 'ยังไม่ได้ตั้ง PIN', fix: { do: 'pin', doLabel: 'ออกรหัสเปิดใช้งาน' } };
    const add = (ok, name, why, fix) => out.push({ ok, name, why: ok ? '' : why, ...(ok ? {} : (fix || {})) });
    add(ready, 'เข้าเว็บหลังร้าน / แอปพนักงาน', b.why, b.fix);
    add(ready, 'ลงเวลาเข้า–ออกด้วย PIN', b.why, b.fix);
    if (e) add(!!e.lineUserId, 'ลงเวลา · ขอลา · ดูกะ ผ่าน LINE', 'ยังไม่ผูก LINE — ต้องให้เจ้าตัวขอรหัสผูกเอง');
    /* "ตั้งใจให้เข้าอะไร" = Role ของแผนกตามตำแหน่ง (แม่แบบสิทธิ์) · ไม่มีตำแหน่ง/แม่แบบ → ค่าเริ่มต้นของกลุ่มระบบเดิม */
    const ep = e ? posOf(e) : null, et = tmplOf(ep), byPos = !!(et && et.set);
    const want = byPos ? et.perms : meantFor(role);
    const why0 = byPos ? 'ปิดไว้ตาม Role ' + roleLine(ep) : 'ปิดไว้ตามกลุ่มระบบ ' + roleName(role);
    /* ของที่ Role นี้ไม่ได้ตั้งใจให้เข้าอยู่แล้ว ไม่ใช่ "ปัญหา" และต้องไม่มีปุ่มกดให้สิทธิ์ */
    const byDesign = name => out.push({ ok: false, design: true, name, why: why0 });
    const ord = perms.includes('orders') || perms.includes('catalog');
    const ordMeant = want.includes('orders') || want.includes('catalog');
    if (ready && ord) add(true, 'ระบบออเดอร์ (Live Orders / Catalog)');
    else if (role && !ordMeant) byDesign('ระบบออเดอร์ (Live Orders / Catalog)');
    else add(false, 'ระบบออเดอร์ (Live Orders / Catalog)', !ready ? b.why : 'กลุ่มระบบ ' + roleName(role) + ' ยังไม่มีสิทธิ์ orders',
      !ready ? b.fix : { do: 'perm:orders:' + role, doLabel: 'ให้สิทธิ์ orders กับกลุ่มระบบ ' + roleName(role), doNote: 'ทุกบัญชีกลุ่มระบบ ' + roleName(role) + ' ที่ไม่มีตำแหน่ง จะเข้าระบบออเดอร์ได้' });
    menus().forEach(m => {
      const need = (m.perm || []).filter(k => k !== '*');
      if (live && canSee(m, perms, role)) { add(true, m.label); return; }
      if (role && !canSee(m, want, role)) { byDesign(m.label); return; }           // Role นี้ไม่ได้ตั้งใจให้เข้า
      // บัญชีที่มีสิทธิ์เฉพาะคน (ตามตำแหน่ง / อนุมัติจาก Staff Request) = ตั้งใจกำหนดรายคน → ไม่ใช่ "ระดับตั้งค่าผิด" และไม่เสนอปุ่มแก้ทั้งระดับ
      if (live && u && String(u.perms || '').trim() && role !== 'owner') { out.push({ ok: false, design: true, name: m.label, why: 'ไม่อยู่ในสิทธิ์ของบัญชีนี้ (Role ของแผนก / Staff Request) — เพิ่มที่ Settings › Permissions › Role หรือยื่น Access Request' }); return; }
      add(false, m.label, !u || !live ? b.why : 'กลุ่มระบบ ' + roleName(role) + ' ควรมีสิทธิ์ ' + need.join(' / ') + ' แต่ถูกตั้งค่าไว้ว่าไม่มี',
        !u || !live ? b.fix : (need.length && role && role !== 'owner'
          ? { do: 'perm:' + need[0] + ':' + role, doLabel: 'คืนสิทธิ์ ' + need[0] + ' ให้กลุ่มระบบ ' + roleName(role), doNote: 'ทุกบัญชีกลุ่มระบบ ' + roleName(role) + ' ที่ไม่มีตำแหน่ง จะเห็นเมนู ' + m.label + ' (มีผลตอนเข้าสู่ระบบครั้งถัดไป)' } : null));
    });
    return out;
  }

  /* รวมสิ่งที่ใช้ไม่ได้ตาม "ต้นเหตุ" — ไม่มีบัญชี 1 อย่าง ทำให้ใช้ไม่ได้ 20 อย่าง
   * ถ้าแยกเป็นใบละอย่างจะยาวจนอ่านไม่ไหว และมองไม่เห็นว่าแก้จุดเดียวจบ */
  function groupByCause(list) {
    const g = new Map();
    list.forEach(x => {
      const k = x.why + '|' + (x.do || '');
      if (!g.has(k)) g.set(k, { why: x.why, do: x.do, doLabel: x.doLabel, doNote: x.doNote, names: [] });
      g.get(k).names.push(x.name);
    });
    return [...g.values()].sort((a, b) => b.names.length - a.names.length).map(c => {
      const show = c.names.slice(0, 8).join(' · ') + (c.names.length > 8 ? ' และอีก ' + (c.names.length - 8) : '');
      return fixCard({ status: 'miss', fix: 'ทำให้ใช้ไม่ได้ ' + c.names.length + ' อย่าง: ' + show, do: c.do, doLabel: c.doLabel, doNote: c.doNote }, c.why);
    }).join('');
  }

  function fixCard(s, head) {
    return '<div class="wb-fix' + (s.status === 'warn' ? ' warn' : '') + '"><b>' + esc2(head) + '</b>'
      + (s.fix ? '<p>' + esc2(s.fix) + '</p>' : '')
      + (s.do && s.doNote ? '<p class="wb-pre">สิ่งที่จะเกิดขึ้น: ' + esc2(s.doNote) + '</p>' : '')
      + '<div class="wb-act">'
      + (s.do && canFix() ? '<button class="btn sm primary" data-a="wbDo:' + esc2(s.do) + '">' + esc2(s.doLabel || 'ซ่อมให้') + '</button>' : '')
      + (s.href ? '<a class="btn sm" href="' + esc2(s.href) + '">ไปหน้าที่แก้ได้</a>' : '')
      + (!s.do ? '<span class="wb-manual">ระบบทำแทนไม่ได้ ต้องให้คนทำ</span>' : '')
      + '</div></div>';
  }

  /* แผงด้านขวา: ตอบคำถามก่อน (ใช้อะไรได้ / อะไรยังใช้ไม่ได้) แผนผังเก็บไว้ท้ายสุด */
  function panel() {
    if (!WB.id) return '<p class="note">เลือกรายการทางซ้าย</p>';
    const name = title(WB.kind, WB.id), sp = spokes(WB.kind, WB.id), bad = sp.filter(x => x.status !== 'ok');
    const person = WB.kind === 'emp' || WB.kind === 'user';
    const F = person ? features(WB.kind, WB.id) : [], okF = F.filter(x => x.ok);
    const noF = F.filter(x => !x.ok && !x.design), dsF = F.filter(x => x.design);
    return '<div class="wb-head"><h3>' + esc2(name) + '</h3>'
      + (person ? '<p>ใช้งานได้ <b class="g">' + okF.length + '</b> อย่าง · ยังใช้ไม่ได้ <b class="r">' + noF.length + '</b> อย่าง'
        + (dsF.length ? ' · ปิดไว้ตาม Role อีก ' + dsF.length : '') + '</p>'
        : '<p>เชื่อมครบ <b class="g">' + (sp.length - bad.length) + '</b> · ยังไม่เชื่อม <b class="r">' + bad.length + '</b></p>') + '</div>'
      + (person ? '<h4 class="wb-h4">ตอนนี้ใช้งานได้</h4>'
        + (okF.length ? '<div class="wb-chips">' + okF.map(x => '<span class="wb-chip">' + esc2(x.name) + '</span>').join('') + '</div>' : '<div class="note">ยังใช้อะไรไม่ได้เลย</div>')
        + '<h4 class="wb-h4">ยังใช้ไม่ได้ · แก้ที่ต้นเหตุ</h4>'
        + (noF.length ? groupByCause(noF) : '<div class="note" style="background:#e8f7ef;color:#17673f">ใช้ได้ครบทุกอย่างที่ Role นี้ควรใช้ได้</div>')
        + (dsF.length ? '<details class="wb-more"><summary>ปิดไว้ตาม Role ' + dsF.length + ' อย่าง (ไม่ใช่ปัญหา)</summary>'
          + '<p class="note" style="margin-top:8px">Role นี้ไม่ได้ตั้งใจให้เข้าถึงตั้งแต่แรก ถ้าจะเปิดจริงต้องไปตั้งที่ <a href="' + go('#set/perms') + '">Settings › Permissions › Role</a> เอง หน้านี้ไม่ยกสิทธิ์ให้โดยกดปุ่มเดียว</p>'
          + '<div class="wb-chips off">' + dsF.map(x => '<span class="wb-chip">' + esc2(x.name) + '</span>').join('') + '</div></details>' : '')
        : '<h4 class="wb-h4">เชื่อมอยู่กับ</h4>'
        + (sp.length - bad.length ? '<div class="wb-chips">' + sp.filter(x => x.status === 'ok').map(x => '<span class="wb-chip">' + esc2(x.label) + ': ' + esc2(x.note) + '</span>').join('') + '</div>' : '<div class="note">ยังไม่เชื่อมกับอะไรเลย</div>')
        + (bad.length ? '<h4 class="wb-h4">ยังไม่เชื่อม</h4>' + bad.map(x => fixCard(x, x.label + ' — ' + x.note)).join('') : '<div class="note" style="background:#e8f7ef;color:#17673f">เชื่อมครบแล้ว</div>'))
      + (person ? '<details class="wb-more"><summary>รายละเอียดการเชื่อมต่อ (' + sp.length + ' เส้น · ยังไม่เชื่อม ' + bad.length + ')</summary>'
        + (bad.length ? bad.map(x => fixCard(x, x.label + ' — ' + x.note)).join('') : '<div class="note" style="background:#e8f7ef;color:#17673f">ทุกเส้นเชื่อมครบแล้ว</div>') + '</details>' : '')
      + '<details class="wb-more"><summary>ดูเป็นแผนผังการเชื่อมโยง</summary><div class="wb-canvas">' + web(WB.kind, WB.id) + '</div></details>';
  }

  /* ---------- หน้าเว็บ ---------- */
  const CSS = '<style>'
    + '.wb-top{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px}.wb-top input{flex:1;min-width:150px;margin:0}'
    + '.wb-tabs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px}.wb-tab{padding:7px 13px;border:1px solid var(--line);border-radius:999px;background:#fff;cursor:pointer;font-size:13px}'
    + '.wb-tab.on{background:#07583f;color:#fff;border-color:#07583f}'
    + '.wb-grid{display:grid;grid-template-columns:minmax(240px,.8fr) minmax(0,2fr);gap:12px}@media(max-width:900px){.wb-grid{grid-template-columns:1fr}}'
    + '.wb-list{max-height:560px;overflow:auto}'
    + '.wb-item{display:flex;align-items:center;gap:8px;width:100%;padding:9px 11px;margin:4px 0;border:1px solid var(--line);border-radius:10px;background:#fff;cursor:pointer;text-align:left;font-size:13px}'
    + '.wb-item i{width:9px;height:9px;border-radius:50%;flex:none;background:#168250}.wb-item i.miss{background:#c32929}.wb-item i.warn{background:#d28a20}'
    + '.wb-item.on{border-color:#07583f;box-shadow:inset 0 0 0 1px #07583f}.wb-item small{color:var(--muted);margin-left:auto;white-space:nowrap}'
    + '.wb-canvas{overflow:auto;border:1px solid var(--line);border-radius:14px;background:radial-gradient(#dde7e1 1px,transparent 1px),#fafcfb;background-size:22px 22px}'
    + '.wb-svg{display:block;height:auto;max-width:none}.wb-e{fill:none;stroke:#9cc3ad;stroke-width:2}.wb-e.miss{stroke:#c32929;stroke-dasharray:7 6}.wb-e.warn{stroke:#d9a441;stroke-dasharray:7 6}'
    + '.wb-n{cursor:pointer}.wb-n:hover rect,.wb-n:focus rect{stroke-width:3.2;outline:none}'
    + '.wb-l{font:700 12.5px var(--font);fill:#20382c}.wb-s{font:11px var(--font);fill:#5c7268}'
    + '.wb-ct{font:700 15px var(--font);fill:#fff;text-anchor:middle}.wb-cs{font:11px var(--font);fill:#bfe3cf;text-anchor:middle}'
    + '.wb-fix{border:1px solid var(--line);border-left:4px solid #c32929;border-radius:10px;padding:10px 12px;margin:8px 0;background:#fff7f6}'
    + '.wb-pre{background:#eef4f0;border-radius:8px;padding:7px 9px;font-size:11.5px;color:#2f4a3c}'
    + '.wb-act{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:6px}.wb-manual{font-size:11px;color:#5F6E66}'
    + '.wb-fix.warn{border-left-color:#d28a20;background:#fffaf1}.wb-fix b{font-size:13px}.wb-fix p{margin:4px 0;font-size:12px;color:#4a5b52;line-height:1.6}'
    + '.wb-head h3{margin:0;font:700 17px var(--display);color:#174c35}.wb-head p{margin:3px 0 10px;font-size:12.5px;color:var(--muted)}'
    + '.wb-head b.g{color:#17673f}.wb-head b.r{color:#b42318}'
    + '.wb-h4{margin:14px 0 6px;font:700 13px var(--display);color:#174c35}'
    + '.wb-chips{display:flex;gap:6px;flex-wrap:wrap}'
    + '.wb-chip{display:inline-flex;align-items:center;gap:5px;padding:6px 11px;border-radius:999px;background:#e8f5ed;border:1px solid #bcdcc8;font-size:12.5px;color:#17673f}'
    + '.wb-chip::before{content:"\\2713";font-weight:700}'
    + '.wb-chips.off .wb-chip{background:#f1f3f2;border-color:#dfe4e1;color:#6b7d74}.wb-chips.off .wb-chip::before{content:"\\2014"}'
    + '.wb-more{margin-top:14px;border:1px solid var(--line);border-radius:12px;background:#fff;padding:8px 12px}'
    + '.wb-more>summary{cursor:pointer;font:700 13px var(--display);color:#174c35;padding:4px 0}'
    + '</style>';

  function view() {
    const rows = allBroken();
    let list = [];
    const q = WB.q.trim().toLowerCase();
    if (WB.kind === 'emp') list = emps().map(e => ({ id: e.id, label: shortName(e) + ' · ' + (e.code || ''), sub: e.position || '' }));
    if (WB.kind === 'user') list = users().map(u => ({ id: u.id, label: u.name || u.username, sub: (typeof ROLE_NAME === 'object' && ROLE_NAME[u.role]) || u.role }));
    if (WB.kind === 'pos') list = posList().map(p => ({ id: p.id, label: p.name_th || p.name_en, sub: p.department || '' }));
    if (WB.kind === 'menu') list = menus().map(m => ({ id: m.key, label: m.label, sub: (m.perm || []).join(', ') }));
    if (WB.kind === 'branch') list = (S.t.branches || []).map(b => ({ id: b.code, label: b.name || b.code, sub: b.status || '' }));
    if (q) list = list.filter(x => (x.label + ' ' + x.sub).toLowerCase().includes(q));
    list.forEach(x => {
      const b = broken(WB.kind, x.id);
      x.st = b.some(s => s.status === 'miss') ? 'miss' : b.length ? 'warn' : 'ok';
      /* คนและบัญชี: นับเท่ากับที่แผงขวาบอก (ไม่รวมของที่ปิดไว้ตามระดับ) จะได้ไม่ขัดกันเอง */
      x.n = (WB.kind === 'emp' || WB.kind === 'user') ? features(WB.kind, x.id).filter(f => !f.ok && !f.design).length : b.length;
    });
    if (!WB.id || !list.some(x => x.id === WB.id)) WB.id = (list.find(x => x.st === 'miss') || list[0] || {}).id || '';
    const sp = WB.id ? spokes(WB.kind, WB.id) : [];
    const bad = sp.filter(s => s.status !== 'ok');
    const needPos = (WB.kind === 'pos' || WB.kind === 'emp') && !posList().length;
    return CSS
      + '<p class="note">กดชื่อพนักงาน บัญชี ตำแหน่ง เมนู หรือสาขา แล้วดูว่าสิ่งนั้นเชื่อมกับอะไรบ้าง · เส้นประแดง = ยังไม่เชื่อม กดที่กล่องเพื่อดูว่าต้องไปแก้ที่ไหน'
      + (S.me && S.me.role === 'owner' ? ' · การเชื่อมโยงของ<b>ไฟล์โปรแกรม</b> (ไว้กันโค้ดพังก่อนขึ้นระบบ) อยู่ที่แท็บ <a href="#links">Code Dependencies</a>' : '') + '</p>'
      + (rows.length ? '<div class="wb-fix"><b>ทั้งระบบมีจุดที่ยังไม่เชื่อม ' + rows.length + ' จุด · ระบบซ่อมให้ได้เอง ' + rows.filter(r => r.s.do).length + ' จุด</b><p>'
        + rows.slice(0, 6).map(r => esc2(r.who) + ': ' + esc2(r.s.label)).join(' · ') + (rows.length > 6 ? ' และอีก ' + (rows.length - 6) + ' จุด' : '') + '</p></div>'
        : '<div class="note" style="background:#e8f7ef;color:#17673f">ทุกจุดที่ตรวจได้เชื่อมกันครบแล้ว</div>')
      + '<div class="wb-tabs">' + KINDS.map(k => '<button class="wb-tab' + (WB.kind === k[0] ? ' on' : '') + '" data-a="wbKind:' + k[0] + '">' + k[1] + '</button>').join('') + '</div>'
      + (needPos ? '<p class="note">โหลดทะเบียนตำแหน่งไม่สำเร็จ — เส้นตำแหน่งจะยังไม่ครบ ลองกดโหลดใหม่อีกครั้ง</p>' : '')
      + '<div class="wb-grid"><div><div class="wb-top"><input class="field" id="wb-q" placeholder="ค้นหา" value="' + esc2(WB.q) + '"></div>'
      + '<div class="wb-list">' + (list.length ? list.map(x => '<button class="wb-item' + (x.id === WB.id ? ' on' : '') + '" data-a="wbPick:' + esc2(x.id) + '"><i class="' + x.st + '"></i><span>' + esc2(x.label) + (x.sub ? ' <span class="muted">· ' + esc2(x.sub) + '</span>' : '') + '</span>' + (x.n ? '<small>ค้าง ' + x.n + '</small>' : '') + '</button>').join('') : '<p class="note">ไม่พบรายการ</p>') + '</div></div>'
      + '<div>' + panel()
      + '</div></div>';
  }

  defMod({
    key: 'web', mod: 'web', label: 'People', icon: 'users', group: 'System',
    desc: 'กดพนักงาน บัญชี ตำแหน่ง เมนู หรือสาขา แล้วเห็นว่าเชื่อมกับอะไร และตรงไหนยังไม่เชื่อม',
    perm: ['admin', 'users'],
    view,
    summary: () => { const n = allBroken().length; return n ? 'ยังไม่เชื่อม ' + n + ' จุด' : 'เชื่อมครบ'; },
    acts: {
      wbKind: k => { WB.kind = k; WB.id = ''; App.render(); },
      wbPick: id => { WB.id = id; App.render(); },
      wbDo: (code, b) => armed(b, () => runFix(code, b), 'แตะอีกครั้งเพื่อยืนยัน'),
      wbSpoke: i => { const s = spokes(WB.kind, WB.id)[Number(i)]; if (s && s.to) { WB.kind = s.to.kind; WB.id = s.to.id; App.render(); } }
    }
  });

  /* กดกล่องในภาพ: ถ้าเป็นสิ่งที่เปิดดูต่อได้ ให้ย้ายศูนย์กลางไปที่นั่น */
  document.addEventListener('click', e => {
    const g = e.target.closest && e.target.closest('[data-wb-spoke]');
    if (!g || !WB.id) return;
    const s = spokes(WB.kind, WB.id)[Number(g.dataset.wbSpoke)];
    if (s && s.to) { WB.kind = s.to.kind; WB.id = s.to.id; App.render(); }
    else if (s && s.href) location.hash = s.href;
  });
  document.addEventListener('input', e => { if (e.target.id === 'wb-q') { WB.q = e.target.value; App.render(); const n = document.getElementById('wb-q'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } } });
})();
