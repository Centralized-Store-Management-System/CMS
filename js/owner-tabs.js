/* owner-tabs.js — แท็บของหน้าที่ยุบรวมในเมนู IT
 *
 * เจ้าของร้านสั่ง: "เมนูเยอะมาก กรุปหน่อย" + ชื่อเมนูเป็นภาษาอังกฤษ ไม่เอาคำเปรียบเปรย
 * หน้าเหล่านี้ยังเป็น view ของตัวเองเหมือนเดิมทุกอย่าง (ไม่ได้รวมโค้ด ไม่ได้แก้หน้าเดิม)
 * แค่ไม่โผล่เป็นเมนูหลัก แล้วเข้าถึงผ่านแถบแท็บด้านบนของหน้าพี่ของมันแทน
 *
 *   System Health      → Status (it) · AI Analysis (ai)
 *   Permissions & Links → People (people) · Code Dependencies (links) · AI Network (network)
 *
 * ทำไมใช้แท็บแทนการรวมโค้ด: หน้าพวกนี้อยู่คนละไฟล์ (it-ai.js · it-linkmap.js · it-network.js)
 * และมีตัวโหลดข้อมูลของตัวเอง รวมโค้ดจริงเสี่ยงพังหลายจุดโดยไม่ได้อะไรเพิ่ม
 */
'use strict';
(function () {
  /** กลุ่มแท็บ: [key ของหน้าพี่, [[key, ชื่อบนแท็บ], …]] */
  const GROUPS = [
    ['it', [['it', 'Status'], ['ai', 'AI Analysis']]],
    ['people', [['people', 'People'], ['links', 'Code Dependencies'], ['network', 'AI Network']]],
  ];

  /** หน้านี้อยู่ในกลุ่มไหน — ใช้ให้แถบซ้ายไฮไลต์เมนูพี่ของมันได้ถูก */
  function groupOf(view) {
    for (const [parent, tabs] of GROUPS) if (tabs.some(t => t[0] === view)) return [parent, tabs];
    return null;
  }

  /* แถบซ้ายไม่มีเมนูของหน้าลูก → ให้ owner.js หาหัวข้อจากเมนูพี่แทน จะได้ไม่ตกไปหน้าแรก */
  window.OC_TABS_PARENT = view => {
    const g = groupOf(view);
    if (!g) return null;
    const nm = { it: ['it', 'System Health', 'admin', 'Health'], people: ['people', 'Permissions & Links', 'users', 'Permissions'] };
    return nm[g[0]] || null;
  };

  function barHtml(view) {
    const g = groupOf(view);
    if (!g) return '';
    return `<nav class="oc-tabs" aria-label="หน้าย่อย">${g[1].map(([k, l]) =>
      `<a href="#${k}" data-oc="${k}" class="oc-tab${k === view ? ' on' : ''}"${k === view ? ' aria-current="page"' : ''}>${l}</a>`).join('')}</nav>`;
  }

  if (!document.getElementById('oc-tabs-css')) {
    const st = document.createElement('style'); st.id = 'oc-tabs-css';
    st.textContent = '.oc-tabs{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 14px;border-bottom:1px solid var(--line,#DDE5DF);padding-bottom:0}'
      + '.oc-tabs .oc-tab{padding:8px 14px;border-radius:8px 8px 0 0;text-decoration:none;color:var(--muted,#5C6B61);font-weight:600;font-size:14px;border:1px solid transparent;border-bottom:none}'
      + '.oc-tabs .oc-tab:hover{background:var(--soft,#F1F6F2)}'
      + '.oc-tabs .oc-tab.on{background:var(--card,#fff);color:var(--ink,#16261C);border-color:var(--line,#DDE5DF);margin-bottom:-1px}'
      + '.oc-navgroup{margin:14px 10px 4px;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--muted,#5C6B61);font-weight:700}'
      + '@media (max-width:860px){.oc-navgroup{display:none}}';
    document.head.appendChild(st);
  }

  /* owner.js เรียก hook นี้ทุกครั้งที่วาดเนื้อหา (ไม่แก้ฟังก์ชันวาดหน้าเดิมสักตัว) */
  window.OC_TABS_BAR = barHtml;
})();
