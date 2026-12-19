/* username-prefix.js — คำนำหน้าชื่อผู้ใช้จุดเดียว (19 ธ.ค. 2569 · เจ้าของร้าน: ช่อง Username ของ HR Controller แสดง h_ ซ้ำกับป้าย h_)
 * กติกา
 *  - คำนำหน้าตาม Role: owner_ admin_ hr_ mgr_ staff_ · Controller (verifier) ตามตำแหน่ง: f_ Finance · h_ HR (fv_ = ชื่อเดิม ยังใช้ได้)
 *  - ป้ายคำนำหน้าแก้ไม่ได้ · ช่องกรอกเก็บเฉพาะส่วนต่อท้าย (พิมพ์/วางคำนำหน้ามา = ตัดออกให้) · เติมคำนำหน้าครั้งเดียวตอนบันทึก
 *  - แก้บัญชีเดิมโดยไม่ได้เปลี่ยนส่วนต่อท้าย/Role = เก็บชื่อเดิมทุกตัวอักษร (เช่น fv_jannarong ไม่ถูกเปลี่ยนเป็น f_)
 *  - ตรวจชื่อซ้ำด้วยชื่อที่ normalize แล้ว (ตัวเล็ก · ไม่มีช่องว่าง · คำนำหน้าเดียว) เทียบบัญชีอื่น + รหัสพนักงาน (เซิร์ฟเวอร์ตรวจซ้ำอีกชั้น)
 * ใช้ใน js/mod-users.js (ฟอร์มบัญชีผู้ใช้) · js/hr-position-perms.js (บัญชีใหม่ตามตำแหน่ง) · เซิร์ฟเวอร์คู่กัน GAS_OVERLAY_UNAME ใน backoffice/gas-overlay.ts */
(function () {
  'use strict';
  const ROLE = { owner: 'owner_', admin: 'admin_', hr: 'hr_', manager: 'mgr_', staff: 'staff_' };
  const CTRL = ['f_', 'h_', 'fv_'];
  const ALL = () => [...new Set([...Object.values(ROLE), ...CTRL])].sort((a, b) => b.length - a.length);   // ยาวก่อน (hr_ ก่อน h_)
  const RE = /^[a-z0-9._-]+$/;
  const norm = s => String(s == null ? '' : s).trim().toLowerCase().replace(/\s+/g, '');
  const empOf = id => (id && typeof empById === 'function') ? empById(id) : null;
  // Controller ฝ่ายไหน: ดูแผนกของตำแหน่งก่อน (รหัสแผนก HR… = h_ · FIN… = f_ ตรงกับ private.director_of) · ไม่พบแผนก = ดูชื่อตำแหน่งแบบเดียวกับเซิร์ฟเวอร์ (74_ControllerAccess ctrlPrefixFor_)
  const deptOf = e => {
    try {
      if (!e || typeof HR_POSITIONS === 'undefined' || typeof HR_DEPARTMENTS === 'undefined') return '';
      const p = HR_POSITIONS.find(x => (e.positionId && x.id === e.positionId) || (e.positionCode && x.position_code === e.positionCode) || (!e.positionId && !e.positionCode && e.position && x.name_th === e.position));
      const d = p && HR_DEPARTMENTS.find(x => x.id === p.department_id);
      return String((d && d.department_code) || '').toUpperCase();
    } catch (err) { return ''; }
  };
  const ctrlFor = empId => {
    const e = empOf(empId), dc = deptOf(e);
    if (/^HR/.test(dc)) return 'h_'; if (/^FIN/.test(dc)) return 'f_';
    return /(^|[^a-z])hr([^a-z]|$)|human|บุคคล/i.test(String((e && e.position) || '')) ? 'h_' : 'f_';
  };
  const newServer = () => !!(typeof S === 'object' && S && S.settings && S.settings.ctrlPrefix);   // เซิร์ฟเวอร์รุ่นเก่า (ไม่มี ctrlPrefix) = fv_
  /** คำนำหน้าที่ใช้กับชื่อใหม่ของ Role นี้ */
  function prefixFor(role, empId) { return role === 'verifier' ? (newServer() ? ctrlFor(empId) : 'fv_') : (ROLE[role] || ''); }
  /** คำนำหน้าที่ Role นี้ยอมรับ (ชื่อเดิมที่ขึ้นต้นด้วยแบบนี้ไม่ต้องเปลี่ยน) */
  function accepts(role) { return role === 'verifier' ? CTRL : (ROLE[role] ? [ROLE[role]] : []); }
  /** แยกชื่อ → คำนำหน้า (ทุกชั้นที่ซ้อน) + ส่วนต่อท้าย · 'h_h_pae' → { pre: 'h_', all: ['h_','h_'], base: 'pae' } */
  function split(username) {
    let n = norm(username); const all = [];
    for (let again = true; again;) { again = false; for (const p of ALL()) if (n.startsWith(p)) { all.push(p); n = n.slice(p.length); again = n.length > 0; break; } }   // พิมพ์แค่ h_ = ส่วนต่อท้ายว่าง
    return { pre: all[0] || '', all, base: n };
  }
  /** ป้ายที่แสดง = คำนำหน้าที่จะบันทึกจริง */
  // ไม่ได้แก้ส่วนต่อท้าย + Role เดิม = ชื่อเดิม (แม้คำนำหน้าเดิมเป็นแบบเก่า fv_ หรือผิดรูป — ห้ามเปลี่ยนชื่อในฐานข้อมูลเอง)
  const keeps = (role, input, orig) => { const o = orig && orig.username ? split(orig.username) : null; return o && orig.role === role && split(input).base === o.base ? o : null; };
  function shownPrefix(role, empId, input, orig) { const o = keeps(role, input, orig); return o ? o.all.join('') : prefixFor(role, empId); }
  /** ชื่อที่จะบันทึก · orig = บัญชีเดิม {username, role} (สร้างใหม่ = null) · ผิดกติกา = throw Error ข้อความไทย */
  function compose(role, empId, input, orig) {
    const base = split(input).base;
    const pre = shownPrefix(role, empId, input, orig);
    if (!base) throw new Error(pre ? 'ใส่ชื่อต่อท้าย ' + pre : 'ใส่ชื่อผู้ใช้');
    if (!RE.test(base)) throw new Error('ชื่อผู้ใช้ใช้ได้เฉพาะ a-z 0-9 . _ -');
    if (keeps(role, input, orig)) return String(orig.username);   // ไม่ได้แก้ = ชื่อเดิมทุกตัวอักษร
    const name = pre + base;
    if (name.length < 3 || name.length > 20) throw new Error('ชื่อผู้ใช้รวมคำนำหน้า ' + pre + ' ต้องยาว 3–20 ตัว (ตอนนี้ ' + name.length + ' ตัว)');
    return name;
  }
  /** ชื่อซ้ำ (normalize แล้ว) กับบัญชีอื่น / รหัสพนักงาน · คืนข้อความ หรือ '' */
  function duplicate(name, selfId) {
    const n = norm(name); if (!n) return '';
    if (n === 'owner') return 'ชื่อ owner สงวนไว้สำหรับบัญชีหลัก';
    const t = (typeof S === 'object' && S && S.t) || {};
    if ((t.users || []).some(u => u.id !== selfId && !u.master && norm(u.username) === n)) return 'ชื่อเข้าระบบ ' + n + ' มีคนใช้แล้ว';
    if ((t.employees || []).some(e => norm(e.code) === n)) return 'ชื่อ ' + n + ' ซ้ำกับรหัสพนักงาน';
    return '';
  }
  /** ชื่อใหม่เมื่อ Role ของพนักงานเปลี่ยน (เลียนแบบเซิร์ฟเวอร์ hrRenameUser_ + 74_ControllerAccess) · '' = ไม่เปลี่ยน */
  function renameFor(username, role, empId) {
    const pre = prefixFor(role, empId), cur = norm(username);
    if (!pre || cur.startsWith(pre)) return '';
    if (role === 'verifier' && CTRL.some(p => cur.startsWith(p))) return '';   // ชื่อ Controller อยู่แล้ว (รวม fv_ เดิม) ไม่เปลี่ยน
    return pre + split(cur).base;
  }
  window.UNAME = { ROLE, CTRL, norm, split, prefixFor, accepts, shownPrefix, compose, duplicate, renameFor };
})();
