/* กลุ่มของพนักงาน — จุดเดียวที่ตัดสินว่าใครอยู่กลุ่มไหน ใครเห็นใคร (ทุกหน้าใช้ชุดนี้)
 *
 * เจ้าของร้านกำหนด (7 ธ.ค. 2569):
 *   exec   ผู้บริหารสูงสุด : Owner · Final Verifier — ไม่อยู่ในลงเวลา/ตารางงาน/เงินเดือน/วันลา ไม่ขึ้นในรายชื่อทำงาน
 *                            (ยังอยู่ในข้อมูล HR และอนุมัติได้ตามปกติ)
 *   bo     Back Office     : HR · Admin (ที่ผูกกับพนักงาน) — อยู่ครบทุกระบบ ใช้ตาราง Back Office
 *   branch สาขา            : Manager · Staff — ใช้ Roster ของสาขา
 *
 * ใครเห็นใคร (รายชื่อพนักงานทุกหน้า: Today ตารางงาน เวลา วันลา เงินเดือน HR เอกสาร แจ้งเตือน):
 *   - คนดูกลุ่ม exec/bo (Owner · Final Verifier · HR · Admin) เห็น Back Office
 *   - คนดูกลุ่มสาขา (Manager · Staff) เห็นเฉพาะพนักงานสาขาในขอบเขตตัวเอง — ไม่เห็น Back Office/ผู้บริหาร
 *     แม้บัญชีจะตั้งให้เห็นทุกสาขา หรือมีสิทธิ์ HR/เงินเดือน
 *   - ผู้บริหารไม่ขึ้นในรายชื่อทำงาน · ขึ้นในข้อมูล HR/เอกสาร เฉพาะคนดูกลุ่ม exec/bo
 *
 * รองรับของใหม่ในอนาคต:
 *   - ตำแหน่งใหม่: ตั้ง Role ในตำแหน่ง → กลุ่มตาม Role · ตำแหน่งที่ตั้งขอบเขต "ทุกสาขา" = Back Office
 *   - Role ใหม่: เพิ่มใน ROLE_GROUP ด้านล่างบรรทัดเดียว · ถ้าลืมเพิ่ม: มีสาขา = สาขา ไม่มีสาขา = Back Office
 *   - ตั้งค่า settings.noClockRoles (คั่น ,) = Role ที่เป็นผู้บริหาร (ไม่ลงเวลา) เพิ่มจาก Owner
 *   - ตั้งค่า settings.roleGroups เช่น "auditor:bo,supervisor:branch" (ถ้าเซิร์ฟเวอร์ส่งมา) ทับค่าในโค้ด
 *
 * ฝั่งเซิร์ฟเวอร์คู่กัน: CMS-server-src gas/70_RoleGroups.gs (กติกาเดียวกัน) · Line-Order/Finance ไม่ได้ใช้ไฟล์นี้
 */
'use strict';
(function () {
  const ROLE_GROUP = { owner: 'exec', verifier: 'exec', admin: 'bo', hr: 'bo', manager: 'branch', staff: 'branch' };
  const GROUPS = ['exec', 'bo', 'branch'];
  window.ROLE_GROUP = ROLE_GROUP;
  window.GROUP_TH = { exec: 'ผู้บริหารสูงสุด', bo: 'Back Office', branch: 'สาขา' };

  const st = () => (typeof S !== 'undefined' && S && S.settings) || {};
  function map() {
    const m = Object.assign({}, ROLE_GROUP);
    const nc = st().noClockRoles;
    String(nc != null && nc !== '' ? nc : 'verifier').split(',').map(x => x.trim()).filter(Boolean).forEach(r => { m[r] = 'exec'; });
    String(st().roleGroups || '').split(',').forEach(p => {
      const [r, g] = p.split(':').map(x => String(x || '').trim());
      if (r && GROUPS.indexOf(g) >= 0 && r !== 'owner') m[r] = g;
    });
    m.owner = 'exec';
    return m;
  }
  /** กลุ่มของ Role ('' = Role ที่ไม่รู้จัก) */
  window.roleGroupOf = r => map()[String(r || '').trim()] || '';

  const posAll = e => { try { return typeof posLevelOf === 'function' && posLevelOf(e) === 'all'; } catch (_) { return false; } };
  /** กลุ่มของพนักงาน 1 คน: exec | bo | branch */
  window.empGroup = function (e, role) {
    if (!e && !role) return '';
    const g = roleGroupOf(role === undefined ? e && e.role : role);
    if (g === 'exec') return 'exec';
    if (e && posAll(e)) return 'bo';
    if (g) return g;
    return e && String(e.branch || '').trim() ? 'branch' : 'bo';
  };
  window.isExecEmp = e => empGroup(e) === 'exec';

  const emps = () => (typeof S !== 'undefined' && S.t && S.t.employees) || [];
  /** กลุ่มของคนที่กำลังใช้งาน (บัญชีที่ผูกพนักงาน ใช้กลุ่มของพนักงาน) */
  window.viewerGroup = function () {
    const me = typeof S !== 'undefined' && S.me; if (!me) return '';
    if (me.role === 'owner' || me.uid === 'owner') return 'exec';
    const e = me.empId && emps().find(x => x.id === me.empId);
    return e ? empGroup(e, me.role || e.role) : (roleGroupOf(me.role) || 'branch');
  };
  /** เห็นพนักงาน Back Office ไหม */
  window.canSeeBO = () => { const g = viewerGroup(); return g === 'exec' || g === 'bo'; };

  /** พนักงานคนนี้อยู่ในรายชื่อของคนดูไหม
   *  all  = ไม่สนสาขาที่เลือกอยู่ (ยังจำกัดด้วยขอบเขตบัญชี)
   *  opt.exec = รวมผู้บริหาร (ข้อมูล HR/เอกสาร) · ค่าเริ่มต้นไม่รวม (รายชื่อทำงาน) */
  window.empInScope = function (e, all, opt) {
    if (!e) return false;
    const g = empGroup(e);
    if (g === 'exec') return !!(opt && opt.exec) && canSeeBO();
    if (g === 'bo') return canSeeBO();
    return (typeof myEmp !== 'function' || myEmp(e)) && (all || typeof inBr !== 'function' || inBr(e.branch));
  };

  /* แถวข้อมูลที่ผูกกับพนักงาน (ใบลา คำขอ OT แก้เวลา แลกกะ ลงเวลา ประวัติอนุมัติ) — ใช้กติกาเดียวกับรายชื่อ
   * empRowIn(r)  : ตามพนักงานเจ้าของแถว (ใบลา/คำขอ)
   * rowInScope(a): ลงเวลา — พนักงานสาขาจากสาขาอื่นที่มาช่วยสาขานี้ยังเห็น (a.branch) · Back Office/ผู้บริหาร ตามกลุ่มคนดู */
  const empOf = id => emps().find(e => e.id === id);
  window.empRowIn = r => { const e = r && empOf(r.empId); return e ? empInScope(e, false, { exec: true }) : (typeof inBr !== 'function' || inBr('')); };
  window.rowInScope = a => {
    const e = a && empOf(a.empId);
    if (!e) return typeof inBr !== 'function' || inBr(a && a.branch);
    if (empGroup(e) !== 'branch') return canSeeBO();
    return typeof inBr !== 'function' || inBr(a.branch) || inBr(e.branch);
  };

  /* Role อยู่ใต้สาขาไหม (ใช้ในฟอร์ม HR/Users) — ให้ตรงกับกลุ่มข้างบน */
  window.roleIsCompany = r => { const s = String(r || '').trim(); if (!s) return false; const g = roleGroupOf(s); return g ? g !== 'branch' : false; };
  window.BRANCH_ROLES = Object.keys(map()).filter(r => map()[r] === 'branch');
})();
