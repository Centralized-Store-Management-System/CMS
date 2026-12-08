/* ระดับของตำแหน่ง (Staff / Supervisory / Management) — ต่อยอดฟอร์มตำแหน่งใน hr-position-perms.js โดยไม่แก้ไฟล์เดิม
 * - ช่อง "ระดับ" เดิมเป็นช่องพิมพ์อิสระ ไม่มีผลกับอะไร → เปลี่ยนเป็นตัวเลือก (ค่าที่พิมพ์ไว้เดิม เช่น Financial Control ยังเลือกได้ ไม่หาย)
 * - เลือกระดับหรือเปลี่ยน Role → ติ๊กสิทธิ์เมนูที่แนะนำของ Role + ระดับนั้นให้ทันที (ยังแก้ต่อได้ก่อนบันทึก)
 *   ตัวอย่าง HR: Staff = ข้อมูลพนักงาน ดูเวลา/ตาราง · Supervisory = + อนุมัติลา/OT แก้ตาราง · Management = + เงินเดือน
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
  // สิทธิ์เมนูแนะนำต่อ Role + ระดับ · Management ของแต่ละ Role = ค่าเริ่มต้นของ Role นั้น (DEFAULT_PERMS ใน mod-settings.js)
  const PRESET = {
    hr: {
      Staff: ['hr', 'time', 'schedule_view'],
      Supervisory: ['hr', 'time', 'approve_time', 'schedule_view', 'schedule_edit'],
      Management: ['hr', 'payroll', 'approve_time', 'time', 'schedule_edit', 'schedule_view']
    },
    manager: {
      Supervisory: ['time', 'schedule_edit', 'schedule_view', 'stock', 'orders'],
      Management: ['time', 'schedule_edit', 'schedule_view', 'stock', 'sales', 'orders', 'catalog']
    },
    staff: {
      Staff: ['schedule_view', 'orders'],
      Supervisory: ['stock', 'schedule_view', 'orders']
    }
  };
  const HINT = 'ระดับในแผนก — เลือกแล้วระบบติ๊กสิทธิ์เมนูที่แนะนำให้ (แก้ต่อได้) · Role ยังเป็นตัวบอกว่าเห็นพนักงานกลุ่มไหน';
  window.POS_LEVELS = LEVELS;
  window.POS_LEVEL_PRESET = PRESET;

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

    const roleSel = form.querySelector('[data-k="t_role"]');
    const note = document.createElement('span');
    note.className = 'help'; note.setAttribute('aria-live', 'polite');
    permsBox.parentElement.appendChild(note);

    const apply = () => {
      const role = roleSel ? roleSel.value : '', lv = sel.value;
      const want = (PRESET[role] || {})[lv];
      if (!want) {
        note.textContent = lv && role ? 'ระดับนี้ยังไม่มีชุดสิทธิ์แนะนำสำหรับ Role นี้ — ติ๊กสิทธิ์เมนูเองได้' : '';
        return;
      }
      const boxes = [...permsBox.querySelectorAll('input[type="checkbox"]')];
      const have = boxes.map(b => b.value);
      boxes.forEach(b => { b.checked = want.includes(b.value); });
      const missing = want.filter(k => !have.includes(k));
      note.textContent = 'ติ๊กสิทธิ์ตามระดับ ' + lv + ' แล้ว · บันทึกแล้วทุกคนในตำแหน่งนี้ บัญชีผู้ใช้ และระบบออเดอร์ปรับตามภายใน 1 นาที'
        + (missing.length ? ' · ให้ไม่ได้ ' + missing.length + ' สิทธิ์เพราะคุณไม่มีสิทธิ์นั้น (ให้ Owner ตั้ง)' : '');
    };
    sel.addEventListener('change', apply);
    if (roleSel) roleSel.addEventListener('change', () => { if (sel.value) apply(); });
  }
})();
