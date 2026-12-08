/* ระดับของตำแหน่ง (Staff / Supervisory / Management) — ต่อยอดฟอร์มตำแหน่งใน hr-position-perms.js โดยไม่แก้ไฟล์เดิม
 * - ช่อง "ระดับ" เดิมเป็นช่องพิมพ์อิสระ ไม่มีผลกับอะไร → เปลี่ยนเป็นตัวเลือก (ค่าที่พิมพ์ไว้เดิม เช่น Financial Control ยังเลือกได้ ไม่หาย)
 * - เลือกแผนก + ระดับ → ใส่ Role และติ๊กสิทธิ์เมนูตามชุดของแผนกนั้น (level-presets.js · ตั้งที่ Settings › Permissions) แก้ต่อได้ก่อนบันทึก
 * - บันทึกแล้วใช้ทางเดิมของ hr-position-perms.js: Role/สิทธิ์ของทุกคนในตำแหน่ง + บัญชีผู้ใช้ + ระบบออเดอร์ ซิงก์ตามภายใน 1 นาที
 * - ติ๊กให้เฉพาะสิทธิ์ที่ผู้แก้มีสิทธิ์ให้ (ตัวเลือกที่ฟอร์มแสดง) · เซิร์ฟเวอร์ตรวจซ้ำอีกชั้นเหมือนเดิม
 * - ระดับไม่ได้เปลี่ยน "กลุ่ม" ของพนักงาน (ใครเห็นใคร ยังตัดสินที่ Role ใน role-groups.js) */
(function () {
  if (typeof openPosition !== 'function') return;

  const LEVELS = [
    ['', 'ยังไม่ระบุ'],
    ['Staff', 'Staff — ผู้ปฏิบัติงาน'],
    ['Supervisory', 'Supervisory — หัวหน้างาน'],
    ['Management', 'Management — ผู้จัดการ']
  ];
  const HINT = 'ระดับในแผนก — เลือกแผนก + ระดับแล้ว ระบบใส่ Role และติ๊กสิทธิ์เมนูตามชุดที่ Settings › Permissions ให้ (แก้ต่อได้)';
  window.POS_LEVELS = LEVELS;
  // ชุดสิทธิ์ของ "แผนก × ระดับ" อยู่ที่ level-presets.js (ตั้งที่ Settings › Permissions) — ไม่ผูกกับ Role
  // เดิมผูกกับ Role ทำให้ตำแหน่ง Role Staff ของแผนก Finance ได้ชุดของบาริสต้า (Orders) ไปด้วย
  const presetFor = (dept, lv) => (window.LevelPresets ? window.LevelPresets.presetFor(dept, lv) : null);

  const open0 = openPosition;
  openPosition = function () {
    const r = open0.apply(this, arguments);
    try { enhance(); } catch (e) { console.warn('position-level', e); }
    return r;
  };

  function enhance() {
    const permsBox = [...document.querySelectorAll('[data-k="t_perms"]')].pop();
    const form = permsBox && permsBox.closest('.form');
    const inp = form && form.querySelector('input[data-k="level"]');
    if (!inp) return;
    // ช่องพิมพ์ → ตัวเลือก (ใช้ id/data-k เดิม collect() ของฟอร์มอ่านค่าได้เหมือนเดิม)
    const cur = inp.value.trim();
    const sel = document.createElement('select');
    sel.id = inp.id; sel.dataset.k = 'level';
    const list = LEVELS.some(x => x[0] === cur) ? LEVELS : [...LEVELS, [cur, cur + ' (ค่าเดิม)']];
    list.forEach(([v, l]) => sel.add(new Option(l, v, false, v === cur)));
    inp.replaceWith(sel);
    const field = sel.closest('.field');
    if (field && !field.querySelector('.help')) field.insertAdjacentHTML('beforeend', `<span class="help">${HINT}</span>`);

    const roleSel = form.querySelector('[data-k="t_role"]'), deptSel = form.querySelector('[data-k="department_id"]');
    const note = document.createElement('span');
    note.className = 'help'; note.setAttribute('aria-live', 'polite');
    permsBox.parentElement.appendChild(note);

    const apply = () => {
      const lv = sel.value, dept = deptSel ? deptSel.value : '';
      if (!lv) { note.textContent = ''; return; }
      if (!dept) { note.textContent = 'เลือกแผนกก่อน ระบบจึงใส่สิทธิ์ตามระดับให้ได้'; return; }
      const c = presetFor(dept, lv);
      if (!c) {
        const d = window.LevelPresets && window.LevelPresets.deptOf(dept);
        note.textContent = 'แผนก ' + ((d && d.name) || '') + ' ยังไม่ตั้งชุดสิทธิ์ของระดับ ' + lv + ' — ติ๊กเองได้ หรือ Owner ตั้งชุดที่ Settings › Permissions';
        return;
      }
      let roleMiss = false;
      if (c.role && roleSel) {
        if ([...roleSel.options].some(o => o.value === c.role)) roleSel.value = c.role; else roleMiss = true;
      }
      const boxes = [...permsBox.querySelectorAll('input[type="checkbox"]')];
      const have = boxes.map(b => b.value);
      boxes.forEach(b => { b.checked = c.perms.includes(b.value); });
      const missing = c.perms.filter(k => !have.includes(k));
      note.textContent = 'ใส่ Role และสิทธิ์ตามชุดของระดับ ' + lv + ' แล้ว · บันทึกแล้วทุกคนในตำแหน่งนี้ บัญชีผู้ใช้ และระบบออเดอร์ปรับตามภายใน 1 นาที'
        + (missing.length || roleMiss ? ' · บางอย่างให้ไม่ได้เพราะคุณไม่มีสิทธิ์นั้น (ให้ Owner ตั้ง)' : '');
    };
    sel.addEventListener('change', apply);
    if (deptSel) deptSel.addEventListener('change', () => { if (sel.value) apply(); });
  }
})();
