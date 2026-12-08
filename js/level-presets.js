/* ชุดสิทธิ์ตาม "แผนก × ระดับ" — ตั้งครั้งเดียวที่ Settings › Permissions ใช้ได้ทุกแผนก รวมแผนกที่เพิ่มใหม่ในอนาคต
 * - แต่ละแผนกมี 3 ระดับ (Staff / Supervisory / Management) · แต่ละระดับกำหนด Role + สิทธิ์เมนู
 * - ฟอร์มตำแหน่ง (position-level.js) เลือกแผนก + ระดับ → ใส่ Role และติ๊กสิทธิ์ตามชุดนี้ให้
 * - แก้ชุดแล้วกดบันทึก → ตำแหน่งที่ใช้ชุดเดิมอยู่ (ไม่ได้ปรับเอง) เปลี่ยนตามทันที → พนักงาน บัญชีผู้ใช้ ระบบออเดอร์ ซิงก์ต่อ (hr-position-perms.js)
 *   ตำแหน่งที่ปรับสิทธิ์เองไว้ ไม่ถูกเขียนทับ — ขึ้นรายการ "ไม่ตรงชุด" ให้กดใช้ชุดทีละตำแหน่ง
 * - แผนกใหม่ขึ้นในตารางเอง (อ่านจากรายชื่อแผนก) · ยังไม่ตั้งชุด = ฟอร์มตำแหน่งไม่ติ๊กอะไรให้ และบอกให้มาตั้งที่นี่
 * - เก็บที่ settings.levelPresets (JSON, key = รหัสแผนก) · ไม่มีค่า = ใช้ค่าเริ่มต้นด้านล่าง (HR, MGR Shop)
 * ต่อยอดจาก hr-position-perms.js / perms-positions.js (โหลดหลังไฟล์เหล่านั้น) — ไม่แก้ไฟล์เดิม */
(function () {
  if (typeof modBy !== 'function' || typeof S !== 'object') return;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const LV = ['Staff', 'Supervisory', 'Management'];
  const LV_TH = { Staff: 'Staff — ผู้ปฏิบัติงาน', Supervisory: 'Supervisory — หัวหน้างาน', Management: 'Management — ผู้จัดการ' };
  const ROLE_OPTS = [['', 'คง Role เดิม'], ['staff', 'Staff'], ['manager', 'Manager'], ['hr', 'HR'], ['verifier', 'Final Verifier'], ['admin', 'Admin']];
  // ค่าเริ่มต้น = ตรงกับตำแหน่งที่ใช้อยู่จริง (บาริสต้า / ผู้ช่วยผู้จัดการ / ผู้จัดการร้าน) และค่าเริ่มต้นของ Role HR
  // Finance / IT Advance ยังไม่มีตำแหน่งที่ใช้ระดับเหล่านี้ จึงให้เจ้าของร้านตั้งเอง ไม่เดาให้
  const DEFAULTS = {
    OPERATIONS: {
      Staff: { role: 'staff', perms: ['schedule_view', 'orders'] },
      Supervisory: { role: 'manager', perms: ['time', 'schedule_edit', 'schedule_view', 'stock', 'orders'] },
      Management: { role: 'manager', perms: ['time', 'schedule_edit', 'schedule_view', 'stock', 'sales', 'orders', 'catalog'] }
    },
    HR: {
      Staff: { role: 'hr', perms: ['hr', 'time', 'schedule_view'] },
      Supervisory: { role: 'hr', perms: ['hr', 'time', 'approve_time', 'schedule_view', 'schedule_edit'] },
      Management: { role: 'hr', perms: ['hr', 'payroll', 'approve_time', 'time', 'schedule_edit', 'schedule_view'] }
    }
  };

  const depts = () => (typeof HR_DEPARTMENTS !== 'undefined' ? HR_DEPARTMENTS : []).filter(d => d.status !== 'inactive');
  const deptOf = idOrName => depts().find(d => d.id === idOrName) || depts().find(d => d.name === idOrName) || null;
  const keyOf = d => d ? String(d.department_code || d.name || '') : '';
  function readAll() {
    let saved = {};
    try { saved = JSON.parse((S.settings && S.settings.levelPresets) || '{}') || {}; } catch (_) { saved = {}; }
    const out = {};
    Object.keys(DEFAULTS).forEach(k => { out[k] = DEFAULTS[k]; });
    Object.keys(saved).forEach(k => { out[k] = saved[k]; });      // ตั้งเองแล้ว (แม้ว่าง) ชนะค่าเริ่มต้น
    return out;
  }
  const clean = c => c && (c.role || (c.perms && c.perms.length)) ? { role: c.role || '', perms: (c.perms || []).slice() } : null;
  /** ชุดของแผนก (id หรือชื่อ) + ระดับ · ไม่มี = null */
  function presetFor(dept, level) {
    const d = deptOf(dept); if (!d || !LV.includes(level)) return null;
    return clean((readAll()[keyOf(d)] || {})[level]);
  }
  window.LevelPresets = { LV, LV_TH, presetFor, deptOf, keyOf, readAll };

  const P = () => window.PosPerms;
  const same = (a, b) => a.slice().sort().join(',') === b.slice().sort().join(',');
  const matches = (t, c) => !!c && same(t.perms, c.perms) && (!c.role || t.role === c.role);
  /** ตำแหน่งที่ใช้งานอยู่ + ชุดของแผนก/ระดับ */
  function posRows() {
    if (!P() || !P().ready()) return [];
    return (typeof HR_POSITIONS !== 'undefined' ? HR_POSITIONS : []).filter(p => p.status !== 'inactive').map(p => {
      const lv = String(p.level || ''), c = presetFor(p.department_id || p.department, lv), t = P().tmpl(p.id);
      return { p, lv, c, t, std: LV.includes(lv), ok: matches(t, c) };
    });
  }
  async function saveTemplate(p, t, c) {
    await hrPositionRequest('POST', { action: 'save-template', position_id: p.id, cms_role: c.role || t.role || '', cms_perms: c.perms, finance_role: t.finance || '' });
  }
  async function reload() {
    HR_POSITION_LOADED = false; HR_POSITION_ERROR = '';
    await hrLoadPositions().catch(() => { });
    HR_POSITION_LOADED = true;
  }

  function section() {
    const H = '<h3 class="h3">ชุดสิทธิ์ตามแผนกและระดับ</h3>';
    if (typeof HR_POSITION_LOADING !== 'undefined' && HR_POSITION_LOADING) return H + '<p class="loading">กำลังโหลดข้อมูลแผนก…</p>';
    if (!depts().length) return H + '<p class="note">ยังไม่มีข้อมูลแผนก — เปิด HR › Positions หนึ่งครั้งแล้วกลับมา</p>';
    const all = readAll(), menus = (S.permList || []).filter(x => !x[2]);
    const rows = posRows(), off = rows.filter(r => r.std && !r.ok), noLv = rows.filter(r => !r.std);
    const card = d => {
      const k = keyOf(d), set = all[k] || {}, nPos = rows.filter(r => keyOf(deptOf(r.p.department_id || r.p.department)) === k);
      const empty = !LV.some(l => clean(set[l]));
      return `<div class="group" style="padding:12px 14px;margin-bottom:12px">
        <div style="display:flex;gap:8px;align-items:baseline;flex-wrap:wrap"><b>${esc(d.name)}</b><span class="muted">${esc(k)} · ${nPos.length} ตำแหน่ง</span>${empty ? '<span class="chip warn">ยังไม่ตั้งชุด</span>' : ''}</div>
        ${LV.map(l => {
          const c = set[l] || {}, perms = c.perms || [], used = nPos.filter(r => r.lv === l);
          return `<div style="margin-top:10px"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span style="min-width:150px">${esc(LV_TH[l])}</span>
            <select data-lvrole="${esc(k)}:${l}" aria-label="Role ${esc(d.name)} ${l}">${ROLE_OPTS.map(([v, t]) => `<option value="${v}"${(c.role || '') === v ? ' selected' : ''}>${t}</option>`).join('')}</select>
            ${used.length ? `<span class="muted">ใช้อยู่: ${used.map(r => esc(r.p.name_th)).join(', ')}</span>` : ''}</div>
            <div class="days" style="margin-top:6px">${menus.map(([m, label]) => `<label><input type="checkbox" data-lvperm="${esc(k)}:${l}:${esc(m)}"${perms.includes(m) ? ' checked' : ''}><span>${esc(label)}</span></label>`).join('')}</div></div>`;
        }).join('')}</div>`;
    };
    const offList = off.length ? `<p class="status warn" style="margin-top:4px">ตำแหน่งที่สิทธิ์ไม่ตรงชุดของระดับ (${off.length}) — ปรับเองไว้ หรือยังไม่เคยใช้ชุด</p>
      <div class="group">${off.map(r => `<div class="row static"><span class="main"><span class="t">${esc(r.p.name_th)}</span><span class="s">${esc(r.p.department || '')} · ${esc(r.lv)} · ${r.c ? 'ตำแหน่ง ' + r.t.perms.length + ' เมนู / ชุด ' + r.c.perms.length + ' เมนู' : 'แผนกนี้ยังไม่ตั้งชุดของระดับนี้'}</span></span>${r.c ? `<button class="btn sm" data-a="lvApply:${esc(r.p.id)}">ใช้ชุดนี้</button>` : ''}</div>`).join('')}</div>` : (rows.length ? '<p class="chips"><span class="chip ok">ทุกตำแหน่งที่ระบุระดับ ใช้สิทธิ์ตรงตามชุด</span></p>' : '');
    const noLvTxt = noLv.length ? `<p class="note">ยังไม่ระบุระดับ / ระดับแบบอื่น: ${noLv.map(r => esc(r.p.name_th) + (r.lv ? ' (' + esc(r.lv) + ')' : '')).join(', ')} — ไม่ผูกกับชุด ตั้งสิทธิ์ที่ตำแหน่งโดยตรง</p>` : '';
    return H + `<p class="note" style="margin-top:0">ตั้ง Role + สิทธิ์เมนูของแต่ละระดับในแต่ละแผนกไว้ที่นี่ครั้งเดียว · สร้างตำแหน่งใหม่แล้วเลือกแผนก + ระดับ ระบบใส่ให้เอง · แผนกที่เพิ่มใหม่ขึ้นที่นี่อัตโนมัติ<br>บันทึกแล้ว ตำแหน่งที่ใช้ชุดเดิมอยู่เปลี่ยนตาม → พนักงาน บัญชีผู้ใช้ และระบบออเดอร์ปรับตามภายใน 1 นาที (ตำแหน่งที่ปรับเองไว้ไม่ถูกเขียนทับ) · บทบาท Finance ยังตั้งที่ตำแหน่ง</p>
      ${depts().map(card).join('')}
      <div class="actions"><button class="btn primary" data-a="lvSave">บันทึกชุดสิทธิ์</button></div>
      ${offList}${noLvTxt}`;
  }

  const ms = modBy('set'), sub = ms && ms.subs && ms.subs.find(s => s.key === 'perms');
  if (!sub || sub.__lv) return;
  const v0 = sub.view; sub.__lv = 1;
  sub.view = function () { let h = ''; try { h = section(); } catch (e) { console.warn('level-presets', e); } return v0.apply(this, arguments) + h; };
  ms.acts = ms.acts || {};
  ms.acts.lvSave = async (a, b) => {
    try {
      const before = posRows();                               // ใครใช้ชุดเดิมอยู่ ต้องดูก่อนเปลี่ยนชุด
      const next = {};
      depts().forEach(d => { const k = keyOf(d); next[k] = {}; LV.forEach(l => { next[k][l] = { role: '', perms: [] }; }); });
      document.querySelectorAll('[data-lvrole]').forEach(s => { const [k, l] = s.dataset.lvrole.split(':'); if (next[k]) next[k][l].role = s.value; });
      document.querySelectorAll('[data-lvperm]:checked').forEach(c => { const [k, l, m] = c.dataset.lvperm.split(':'); if (next[k]) next[k][l].perms.push(m); });
      let n = 0;
      await busy(b, async () => {
        S.settings.levelPresets = JSON.stringify(next);
        await DB.saveSettings();
        for (const r of before) {
          if (!r.std || !r.ok) continue;                      // ปรับเองไว้ / ไม่มีระดับ → ไม่แตะ
          const c = presetFor(r.p.department_id || r.p.department, r.lv);
          if (!c || matches(r.t, c)) continue;
          await saveTemplate(r.p, r.t, c); n++;
        }
        if (n) await reload();
      }, 'กำลังบันทึก…');
      toast(n ? `บันทึกชุดสิทธิ์แล้ว · ปรับ ${n} ตำแหน่งตามชุดใหม่ กำลังซิงก์พนักงานในตำแหน่งนั้น` : 'บันทึกชุดสิทธิ์แล้ว');
      App.render();
    } catch (x) { toast(x.message); }
  };
  ms.acts.lvApply = async (id, b) => {
    try {
      const r = posRows().find(x => x.p.id === id); if (!r || !r.c) return;
      await busy(b, async () => { await saveTemplate(r.p, r.t, r.c); await reload(); }, 'กำลังบันทึก…');
      toast('ตำแหน่ง ' + r.p.name_th + ' ใช้ชุดของระดับ ' + r.lv + ' แล้ว · กำลังซิงก์พนักงานในตำแหน่งนี้');
      App.render();
    } catch (x) { toast(x.message); }
  };
  Object.assign(ACT, { lvSave: ms.acts.lvSave, lvApply: ms.acts.lvApply });   // ACT ถูกคัดลอกตอน defMod แล้ว ต้องใส่เองด้วย
})();
