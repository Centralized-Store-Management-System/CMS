/* จัดกลุ่มเมนูเว็บหลังร้าน + ซ่อนของที่ซ้ำกับแอป Owner — ต่อยอดด้วยไฟล์ใหม่ ไม่แก้ไฟล์เดิมทับ
 *
 * ต้องโหลด "หลัง" ทุกไฟล์ที่ประกาศโมดูลและทุกไฟล์ที่ต่อกลุ่มเข้า GROUPS
 * (mod-*.js · order-link.js ที่ใส่กลุ่ม Order System · finance-embed.js ที่ใส่กลุ่ม Finance)
 *
 * หลักที่ใช้ตัดสิน: "แก้ครั้งเดียวมีผลทุกสาขา / ดูแลระบบ" → แอป Owner
 *                   "ทำทุกวันต่อสาขา" → เว็บหลังร้าน
 *                   "เรื่องของฉันคนเดียว" → แอปพนักงาน
 *
 * ซ่อน ไม่ลบ: ทุกอย่างในไฟล์นี้คือการถอดออกจากเมนู โค้ดและ view เดิมยังอยู่ครบ
 *            ย้อนกลับทั้งหมดได้ด้วยการเอา <script> ของไฟล์นี้ออกจาก index.html
 *
 * ไม่ซ่อนของที่แอป Owner ยังทำแทนไม่ได้: System Admin › Tools และ Settings › Data & Connection
 * ยังอยู่ในเว็บ เพราะแอป Owner ไม่มีทางเรียกคำสั่งเหล่านั้น ถ้าซ่อนตอนนี้จะหายไปเลย
 */
(function () {
  if (typeof MODS !== 'object' || !Array.isArray(MODS) || typeof GROUPS === 'undefined') return;
  const mod = k => MODS.find(m => m.key === k);

  /* ---------- 1) ถอดแท็บที่ซ้ำกับแอป Owner ---------- */
  // Health Check / System Info = งานเดียวกับ "ตรวจ & ซ่อมอัตโนมัติ" ในแอป Owner
  // และผลตรวจถูกเก็บใน it_monitor_runs ฝั่งนั้นอยู่แล้ว (ทุก 5 นาที)
  // Audit Log ไม่ถอด เพราะเป็นที่เก็บถาวร ส่วน "เหตุการณ์" ในแอป Owner เป็นแค่หน้าต่าง 6 ชม.
  const dropSubs = (modKey, keys) => {
    const m = mod(modKey); if (!m || !Array.isArray(m.subs)) return 0;
    const before = m.subs.length;
    m.subs = m.subs.filter(s => !keys.includes(s.key));
    return before - m.subs.length;
  };
  dropSubs('admin', ['health', 'info']);

  /* Branches: เคยซ่อนแท็บนี้ (AGENTS.md "สาขาอยู่ในเมนูของระบบ IT") แต่ซ่อนไม่ได้
   * เพราะ "เพิ่มสาขา" มีที่นี่ที่เดียว — แอป Owner > สาขา แก้ชื่อ/พิกัดได้ แต่ **สร้างสาขาใหม่ไม่ได้**
   * ซ่อนแล้วเลยกลายเป็นสร้างสาขาไม่ได้เลยทั้งระบบ · เอากลับมาจนกว่าแอป Owner จะสร้างสาขาได้
   * ถ้าย้ายไปจริงเมื่อไหร่ ค่อยเปิดบรรทัดล่างนี้กลับ */
  // dropSubs('set', ['shop']);

  /* ---------- 2) Freeze ย้ายไปกลุ่ม Finance ---------- */
  // เจ้าของกำหนด: ปิดเดือนเป็นงานของ Finance ขึ้นไป ไม่ใช่งาน IT
  // ชื่อเมนู Data Lock (เจ้าของกำหนด 8 ธ.ค. 2569) — เดิม "ปิดเดือน" ชนกับ "ปิดงวดบัญชี" ของ Finance ซึ่งเป็นคนละเรื่อง
  // ทำเป็นโมดูลของตัวเองในกลุ่ม Finance แล้วถอดแท็บเดิมออกจาก System Admin
  // ปุ่มทุกปุ่มยังทำงานเหมือนเดิม เพราะ FREEZE_ACTS ถูกรวมเข้า ACT ตอน defMod ของ admin ไปแล้ว
  if (typeof pFreeze === 'function' && typeof defMod === 'function' && !mod('fz')) {
    dropSubs('admin', ['freeze']);
    defMod({
      key: 'fz', mod: 'acct', noBranch: true, label: 'Data Lock', icon: 'admin',
      desc: 'ล็อกข้อมูลหน้าร้านของเดือนที่จบแล้ว ย้ายไปคลังข้อมูลรายปี',
      // เจ้าของสั่งว่า "Finance ขึ้นไป" — ใช้คีย์ pnl ตัวเดียว เพราะ sales เป็นค่าเริ่มต้นของ
      // Role manager อยู่แล้ว ถ้าใส่ sales ด้วยผู้จัดการร้านจะปิดเดือนได้ ซึ่งไม่ตรงกับที่สั่ง
      perm: ['pnl'],
      view: pFreeze,
      summary: () => 'ล็อกเดือนที่จบแล้ว แก้ไม่ได้อีก',
    });
  }

  /* ---------- 3) ธีมอยู่ที่ IT Control Center ที่เดียว ---------- */
  // AGENTS.md: "Theme / CSS หน้าตา แยกตาม Scope ผ่าน IT Control Center"
  // มี 2 ที่ทำให้ตั้งแล้วไม่ตรงกัน จึงถอดโมดูล Design ออกจากเมนูเว็บ
  const hideMods = ['design'];

  /* ---------- 4) จัดกลุ่มใหม่ 6 กลุ่ม → 5 กลุ่ม ---------- */
  // เดิม: (ภาพรวม) · People · Operations · Order System · Finance · System
  // ใหม่: (ภาพรวม) · People · ร้าน (รวมสต็อกกับออเดอร์เข้าด้วยกัน) · Finance (รวมบัญชี) · System
  const WANT = [
    ['', ['today', 'dash', 'approve']],
    ['People', ['hr', 'sched', 'time', 'req', 'pay']],   // req = Staff Request (js/staff-request.js)
    ['ร้าน', ['stock', 'orders', 'catalog']],
    ['Finance', ['fin', 'acct']],
    ['System', ['users', 'notify', 'admin', 'set']],
  ];
  // เก็บคีย์ที่เคยอยู่ใน GROUPS แต่ไม่ได้ระบุไว้ข้างบน ต่อท้ายกลุ่ม System ไม่ให้เมนูหายโดยไม่ตั้งใจ
  const known = new Set(WANT.flatMap(g => g[1]).concat(hideMods));
  const leftover = GROUPS.flatMap(g => g[1]).filter(k => !known.has(k));
  if (leftover.length) WANT[WANT.length - 1][1].push(...leftover);

  const next = WANT.map(([label, keys]) => [label, keys.filter(k => mod(k))]).filter(g => g[1].length);
  GROUPS.splice(0, GROUPS.length, ...next);
  // ต่อ "ปิดเดือน" เข้ากลุ่ม Finance แยกบรรทัด เพื่อให้ tools/link-check.mjs เห็นว่าเมนูนี้มีที่อยู่จริง
  // (ตัวตรวจอ่านรูปแบบ .push('key') ถ้าซ่อนคีย์ไว้ในตารางข้างบนมันจะฟ้องว่าเมนูไม่มีทางโผล่)
  const gFin = mod('fz') && GROUPS.find(g => g[0] === 'Finance');
  if (gFin && !gFin[1].includes('fz')) gFin[1].push('fz');
  if (typeof NAV_ORDER !== 'undefined' && Array.isArray(NAV_ORDER)) {
    NAV_ORDER.splice(0, NAV_ORDER.length, ...GROUPS.flatMap(g => g[1]));
  }

  /* ---------- 5) ข้อความสอนทางที่ชี้เมนูเดิม ---------- */
  // หน้าใยแมงมุมคนและหน้าสิทธิ์บอกผู้ใช้ว่า "ไปแก้ที่ Settings › Permissions" อยู่หลายจุด
  // ย้าย/ซ่อนเมนูแล้วข้อความพวกนี้จะบอกทางผิด จึงแก้ข้อความตอนแสดงผลให้ตรงกับที่อยู่ใหม่
  const TEXT = [
    // Settings › Branches กลับมาแล้ว ไม่ต้องเปลี่ยนข้อความให้ชี้ไปแอป Owner อีก

    [/System Admin\s*>\s*Freeze/g, 'Finance > Data Lock'],
    [/System Admin\s*›\s*Freeze/g, 'Finance › Data Lock'],
    [/System Admin\s*>\s*Health Check/g, 'แอป Owner > ระบบ IT > ตรวจ & ซ่อม'],
    [/System\s*›\s*Design/g, 'แอป Owner › ระบบ IT › IT Control Center'],
  ];
  const fixText = root => {
    if (!root) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const hit = [];
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      // ใช้ search ไม่ใช่ test เพราะ regex มี /g แล้ว test จะเลื่อน lastIndex ทำให้ตรวจพลาดสลับรอบ
      if (TEXT.some(([re]) => n.nodeValue.search(re) !== -1)) hit.push(n);
    }
    hit.forEach(n => { let v = n.nodeValue; TEXT.forEach(([re, to]) => { v = v.replace(re, to); }); n.nodeValue = v; });
  };
  const view = document.getElementById('view') || document.body;
  new MutationObserver(() => fixText(view)).observe(view, { childList: true, subtree: true });
  fixText(view);

  /* ---------- 6) รายชื่อผู้รับแจ้งเตือน LINE โชว์ที่เดียว ---------- */
  // mod-notify.js แสดงรายชื่อผู้รับซ้ำกับที่ติ๊กจริงใน Users และ hardcode ป้ายชื่อเหตุการณ์ไว้
  // แค่ 4 ตัว (approvals/clock/clockEx/daily) เหตุการณ์ใหม่อย่าง 'pay' จึงขึ้นเป็นคำดิบ
  // ถอดรายการนี้ออก ให้ดูและแก้ที่ Users ที่เดียว แก้บั๊กป้ายชื่อไปพร้อมกัน
  const hideRecipients = () => {
    document.querySelectorAll('#view h3.h3').forEach(h => {
      if (h.textContent.trim() !== 'ผู้รับ' || h.dataset.arranged) return;
      const g = h.nextElementSibling;
      if (!g || !g.classList.contains('group')) return;
      h.dataset.arranged = '1';
      h.textContent = 'ผู้รับ';
      g.hidden = true;
      h.insertAdjacentHTML('afterend', '<p class="note">ติ๊กว่าใครรับแจ้งเตือนอะไร ทำที่เมนู <b>Users</b> › เลือกคน › “แจ้งเตือน LINE” — รวมไว้ที่เดียวเพื่อไม่ให้ตั้ง 2 ที่แล้วไม่ตรงกัน</p>');
    });
  };
  new MutationObserver(() => { if (S.route && S.route.mod === 'notify') hideRecipients(); })
    .observe(view, { childList: true, subtree: true });

  /* ---------- 7) ตารางสิทธิ์ตามตำแหน่งใน Settings › Permissions ---------- */
  // ข้อมูลชุดเดียวกับ HR › Positions ซึ่งเป็นที่ตั้งค่าจริง (เก็บลง it_position_permissions)
  // ถอดตารางซ้ำออก เหลือทางเข้าไปแก้ที่เดียว
  const hidePosTable = () => {
    document.querySelectorAll('#view h3.h3').forEach(h => {
      if (!/สิทธิ์ตามตำแหน่ง/.test(h.textContent) || h.dataset.arranged) return;
      h.dataset.arranged = '1';
      let el = h.nextElementSibling;
      while (el && !(el.tagName === 'H3')) { const nx = el.nextElementSibling; el.hidden = true; el = nx; }
      h.insertAdjacentHTML('afterend', '<p class="note">ตั้งสิทธิ์ของแต่ละตำแหน่งที่เมนู <b>HR</b> › <b>Positions</b> — แก้ที่ตำแหน่งครั้งเดียว ทุกคนในตำแหน่งนั้นเปลี่ยนตาม</p>');
    });
  };
  new MutationObserver(() => { if (S.route && S.route.mod === 'set' && S.route.sub === 'perms') hidePosTable(); })
    .observe(view, { childList: true, subtree: true });
})();
