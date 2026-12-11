/* fin-branch.js — สาขา (Location) ของเอกสารการเงิน ใช้ร่วมกันทุกหน้าใน Finance
 *
 * กติกาที่เจ้าของร้านเลือกไว้: "เติมอัตโนมัติ + แก้ได้"
 *   - เอกสารใหม่ → ตั้งค่าเริ่มต้นเป็นสาขาของผู้ใช้ที่กำลังทำรายการ
 *   - เปลี่ยนได้ ถ้าค่าใช้จ่ายนั้นเป็นของสาขาอื่น
 *   - ค่าว่าง = Back Office (ไม่สังกัดสาขา · เดิมเรียก "ส่วนกลาง") ตรงกับกติกาเดียวกับฝั่ง CMS
 *
 * อ่านทะเบียนสาขาจากฝั่ง CMS ตรง ๆ (หน้า Finance ฝังอยู่ในหลังร้าน) ไม่ต้องยิง API เพิ่ม
 * ถ้าเปิดแบบลำพังโดยไม่มี CMS จะไม่มีตัวเลือกสาขา เหลือแค่ "Back Office" ซึ่งไม่ทำให้ฟอร์มพัง
 */
(function () {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /** สาขาที่ผู้ใช้คนนี้เห็น — ใช้ตัวช่วยของ CMS ถ้ามี ไม่งั้นใช้ทั้งหมด */
  function list() {
    const S = window.S;
    if (!S || !S.t || !Array.isArray(S.t.branches)) return [];
    const mine = typeof window.myBranches === 'function' ? window.myBranches() : S.t.branches;
    return (mine || []).filter(b => b && b.code);
  }

  /** สาขาของผู้ใช้ปัจจุบัน — ว่าง = ไม่สังกัดสาขา (Owner · HR · Admin · Final Verifier) */
  function mine() {
    const S = window.S;
    const me = S && S.me;
    if (!me) return '';
    if (typeof window.roleIsCompany === 'function' && window.roleIsCompany(me.role)) return '';
    // สาขาหลักของบัญชี → สาขาที่กำลังดูอยู่ → ถ้าดูแลสาขาเดียว ใช้สาขานั้น (กันค่าเริ่มต้นตกไปเป็น Back Office · 11 ธ.ค. 2569)
    const one = list(); return String(me.branch || S.branch || (one.length === 1 ? one[0].code : '') || '').trim();
  }

  function nameOf(code) {
    if (!String(code || '').trim()) return 'Back Office';
    const b = list().find(x => x.code === code);
    return (b && b.name) || code;
  }

  /** ตัวเลือกสำหรับ <select name="branch_code"> · d = เอกสารเดิม (ถ้าแก้ไข) */
  function options(d) {
    const cur = d && d.branch_code !== undefined && d.branch_code !== null ? String(d.branch_code) : mine();
    const opts = [`<option value=""${cur ? '' : ' selected'}>Back Office (ไม่สังกัดสาขา)</option>`];
    list().forEach(b => opts.push(`<option value="${esc(b.code)}"${cur === b.code ? ' selected' : ''}>${esc(b.name)}</option>`));
    // สาขาที่บันทึกไว้แต่ไม่อยู่ในรายการที่เห็น (เช่น ปิดไปแล้ว) ต้องไม่หายไปเงียบ ๆ ตอนแก้เอกสาร
    if (cur && !list().some(b => b.code === cur)) opts.push(`<option value="${esc(cur)}" selected>${esc(cur)} (ไม่อยู่ในทะเบียนแล้ว)</option>`);
    return opts.join('');
  }

  window.finBranchOpts = options;
  window.finBranchName = nameOf;
  /** ป้ายสาขาใต้เลขที่เอกสาร: "สาขา Lotus Krabi (B0002)" / "Back Office · HR" */
  window.finBranchLabel = (code, dept) => { const c = String(code || '').trim(); if (!c) { const dp = String(dept || '').trim(); return 'Back Office' + (dp ? ' · ' + dp : ''); } const n = nameOf(c); return 'สาขา ' + (n && n !== c ? n + ' (' + c + ')' : c); };
  window.finBranchMine = mine;
})();
