/* ระบบ IT › AI Analysis › Background IT Monitor: ปุ่ม "ไปหน้าที่ต้องแก้ ›" ต่อท้ายข้อค้นพบ (2 ม.ค. 2570 · Claude)
 * เดิมข้อค้นพบบอกแค่ "แนวทาง: ตรวจที่ Payroll › Manage OT" → เจ้าของต้องหาเมนูเอง
 * ไฟล์นี้ห่อ ocAiBackgroundHtml (js/it-ai.js) ชั้นนอก: วาดรายการข้อค้นพบเอง (หน้าตาเดิมทุกอย่าง) + ลิงก์ของรหัสที่รู้จัก
 * หน้าที่ใช้แก้อยู่ในหลังร้าน (index.html) คนละแอป → ลิงก์ข้ามแอปด้วย index.html?from=owner#… (แบบเดียวกับ link-web.js)
 * สิทธิ์จริงตัดสินที่หน้านั้น/เซิร์ฟเวอร์เหมือนเดิม · รหัสที่ไม่มีในตาราง = ไม่มีปุ่ม (เหมือนเดิม) · ไม่แก้ไฟล์เดิม
 * รหัสข้อตรวจใหม่ที่มีหน้าแก้ชัดเจน → เพิ่มใน FIX ด้านล่าง (ชุดทดสอบ tests/web/it_fix_links_test.py) */
'use strict';
(function () {
  if (typeof ocAiBackgroundHtml !== 'function') return;
  const HR_EMP = '#hr/emp', HR_POS = '#hr/positions', USERS = '#users';
  const FIX = {
    IAM_BO_WITH_BRANCH: HR_EMP, IAM_NO_POSITION: HR_EMP, IAM_BRANCH_ROLE_NO_BRANCH: HR_EMP, IAM_BAD_BRANCH: HR_EMP, IAM_DUP_CODE: HR_EMP,
    IAM_NO_ACCOUNT: USERS, IAM_ORPHAN_ACCOUNT: USERS, IAM_UNKNOWN_ROLE: USERS, IAM_ORDER_MISSING: USERS, IAM_ORDER_STILL_ACTIVE: USERS,
    IAM_POSITION_NO_TEMPLATE: HR_POS, ORG_DEPT_INCOMPLETE: HR_POS, ORG_POSITION_NO_ROLE: HR_POS,
    OT_WORKTIME_MISMATCH: '#pay/otm',
    SR_STUCK: '#req', SR_APPLY_FAILED: '#req',
    FIN_WHT_NO_CERT: '#fin/expflow', FIN_WHT_CERT_DIFF: '#fin/wht', FIN_OVERPAID: '#fin/expflow', FIN_DOC_TOTALS: '#fin/expflow',
    FIN_PAYROLL_UNCHECKED: '#fin/paydocs', FIN_TB_UNBALANCED: '#fin/trial-balance',
    FIN_JE_UNBALANCED: '#fin/journals', FIN_DOC_JOURNAL: '#fin/journals', FIN_HEADER_POSTED: '#fin/journals', FIN_VOID_POSTED: '#fin/journals',
    FA_GL_COST_DIFF: '#fin/assets', FA_EXPENSE_CANDIDATE: '#fin/assets', FA_DISPOSAL_STALE: '#fin/assets', FA_REPLACE_PENDING: '#fin/assets'
  };
  const href = code => FIX[code] ? 'index.html?from=owner' + FIX[code] : '';
  const e = s => (typeof esc === 'function' ? esc(s) : String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]));
  const lv = x => x.level === 'critical' ? 'bad' : x.level === 'warning' ? 'warn' : 'ok';
  const row = x => {
    const h = href(x.code);
    return `<div class="row static">${ocDot(lv(x))}<span class="main"><span class="t">${e(x.title || x.code)}</span><span class="s">${e(x.detail || '')} · แนวทาง: ${e(x.action || '')}</span>`
      + (h ? `<a class="btn sm" data-it-fix="${e(x.code)}" href="${e(h)}" style="display:inline-block;margin-top:6px">ไปหน้าที่ต้องแก้ ›</a>` : '')
      + `</span>${ocChip(lv(x))}</div>`;
  };
  const orig = ocAiBackgroundHtml;
  ocAiBackgroundHtml = function (r) {
    const f = r && Array.isArray(r.findings) ? r.findings : [];
    if (!f.length || !f.some(x => href(x && x.code))) return orig.apply(this, arguments);   // ไม่มีรหัสที่รู้จัก = หน้าเดิมทุกตัวอักษร
    const mark = typeof empty === 'function' ? empty('ไม่มีข้อค้นพบ') : '';
    const html = orig.call(this, Object.assign({}, r, { findings: [] }));
    const i = mark ? html.indexOf(mark) : -1;
    if (i < 0) return orig.apply(this, arguments);                                          // it-ai.js เปลี่ยนหน้าตา = ไม่แตะ
    return html.slice(0, i) + f.map(row).join('') + html.slice(i + mark.length);
  };
  window.IT_FIX_LINKS = { FIX, href };
})();
