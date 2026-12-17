/* Owner App › Executive Access (17 ธ.ค. 2569 · เจ้าของร้าน)
 * Owner กำหนดว่า Finance Controller / HR Controller เข้าเมนูไหนได้ (แยกจากสิทธิ์พนักงาน · Employee Access เดิมไม่แตะ)
 * - แสดงโครงเมนูจริงของระบบ (ทะเบียนจากซอร์ส: เมนูหลัก → เมนูย่อย → เมนูซ้อน) · เปิด/ปิดแยกทุกระดับ
 * - เปิดเมนูแม่ไม่เปิดลูกให้ · เมนูแม่ปิด = ลูกเข้าไม่ได้ทั้งหมด
 * - เมนูใหม่ = ปิด + ป้าย NEW จน Owner ตรวจแล้วกดบันทึก · พื้นที่ระบบ (IT · ตั้งค่า · ผู้ใช้ · สิทธิ์ · Approval Flow) ล็อกปิด
 * - เมนูที่ Controller ต้องใช้ทำขั้นอนุมัติของตัวเอง ล็อกเปิด (กันงานอนุมัติค้าง · Owner อนุมัติแทนไม่ได้เมื่อมีผู้ถือตำแหน่ง)
 * ข้อมูล/การบังคับ: Edge Function exec-access-api + เซิร์ฟเวอร์แต่ละตัวตรวจซ้ำ (ไม่ใช่แค่ซ่อนเมนู) */
const XAO = { grp: 'fin', data: null, edits: {} };
const XAO_URL = String(window.AMZ_API || '').replace(/\/backoffice[^/]*$/, '') + '/exec-access-api';
const XAO_GRP = { fin: 'Finance Controller', hr: 'HR Controller' };

async function xaoCall(action, body) {
  const r = await fetch(XAO_URL + '?action=' + action, body
    ? { method: 'POST', cache: 'no-store', headers: { 'content-type': 'application/json', 'x-cms-session': S.token }, body: JSON.stringify({ action, ...body }) }
    : { cache: 'no-store', headers: { 'x-cms-session': S.token } });
  const j = await r.json().catch(() => ({ ok: false, error: 'ระบบตอบกลับไม่ถูกต้อง' }));
  if (!j.ok) throw new Error(j.error || 'ทำรายการไม่สำเร็จ');
  return j.data;
}

async function ocExecLoad() {
  ocMain('<p class="loading">กำลังโหลด Executive Access…</p>');
  try { XAO.data = await xaoCall('admin'); XAO.edits = {}; ocMain(xaoPage()); }
  catch (e) { ocMain('<div class="status bad">' + esc(e.message) + '</div>'); }
}

function xaoState(it) {   // ค่าปัจจุบันของเมนูนี้ (รวมที่แก้ยังไม่บันทึก)
  const g = (XAO.data.grants || []).find(x => x.grp === XAO.grp && x.key === it.key);
  const edited = Object.prototype.hasOwnProperty.call(XAO.edits, it.key);
  return { on: edited ? XAO.edits[it.key] : !!(g && g.enabled), isNew: !g && !it.protected, edited, row: g };
}
function xaoPage() {
  const d = XAO.data, reg = d.registry || [], grp = XAO.grp;
  const byKey = new Map(reg.map(x => [x.key, x]));
  const parentOff = it => { for (let p = it.parent; p; p = (byKey.get(p) || {}).parent) { const pi = byKey.get(p); if (!pi || pi.protected || !xaoState(pi).on) return true; } return false; };
  const pend = (d.pending || {})[grp] || {}, pn = (pend.staff_requests || 0) + (pend.clearances || 0);
  const nNew = reg.filter(it => xaoState(it).isNew).length, nEdit = Object.keys(XAO.edits).length;
  const rows = reg.map(it => {
    const st = xaoState(it), crit = (it.critical || []).includes(grp), lock = it.protected || crit;
    const tag = it.protected ? '<span class="badge bad">Protected</span>' : crit ? '<span class="badge warn">จำเป็นต่อการอนุมัติ</span>' : '';
    const nw = st.isNew ? '<span class="badge info">NEW</span>' : '';
    const po = !it.protected && parentOff(it) ? '<small class="muted"> · ปิดตามเมนูแม่</small>' : '';
    const on = it.protected ? false : crit ? true : st.on;
    return `<label class="xao-row${st.edited ? ' xao-ed' : ''}" style="padding-left:${12 + (it.level - 1) * 22}px">
      <input type="checkbox" data-xao="${esc(it.key)}"${on ? ' checked' : ''}${lock ? ' disabled' : ''}>
      <span class="xao-l"><b>${esc(it.label)}</b> ${nw}${tag}${po}<small class="muted xao-k">${esc(it.route || it.key)}</small></span></label>`;
  }).join('');
  return `<div class="oc-card"><h2>Executive Access</h2>
    <p class="muted">กำหนดว่า Controller แต่ละฝ่ายเข้าเมนูไหนได้ · ใช้ร่วมกับสิทธิ์เดิมของตำแหน่ง (ต้องผ่านทั้งสองชั้น) — เปิดเมนูไม่ได้เพิ่มสิทธิ์อนุมัติ/แก้ไข/จ่ายเงินให้ · สิทธิ์พนักงานทั่วไปตั้งที่เดิม (Settings › Permissions)</p>
    <p class="muted" style="margin-top:-4px">แอปของ Controller (ติดตั้งแยก · QR + ลิงก์): <a href="apps.html" target="_blank" rel="noopener">หน้าติดตั้งแอป</a> · <a href="finance-controller.html" target="_blank" rel="noopener">Finance Controller App</a> · <a href="hr-controller.html" target="_blank" rel="noopener">HR Controller App</a></p>
    <div class="tabs" role="tablist">${Object.entries(XAO_GRP).map(([g, l]) => `<a href="#exec" data-xao-grp="${g}"${g === grp ? ' aria-current="page"' : ''}>${esc(l)} <small class="muted">(${(d.holders || {})[g] || 0} คน)</small></a>`).join('')}</div>
    ${(d.holders || {})[grp] ? '' : `<p class="note">ยังไม่มีผู้ถือตำแหน่ง ${esc(XAO_GRP[grp])} — ตั้งค่าไว้ก่อนได้ มีผลเมื่อมีผู้ถือตำแหน่ง</p>`}
    ${pn ? `<p class="note warn">มีงานรอ ${esc(XAO_GRP[grp])} อยู่ ${pn} รายการ — เมนูที่จำเป็นต่อการอนุมัติล็อกเปิดไว้ งานจึงไม่ค้าง</p>` : ''}
    ${nNew ? `<p class="note info">มีเมนูใหม่ ${nNew} รายการ (NEW · ปิดอยู่) — ตรวจแล้วเปิดเฉพาะที่ต้องการ แล้วกดบันทึก</p>` : ''}
    <div class="xao-bar"><button class="btn primary" data-xao-save${nEdit || nNew ? '' : ' disabled'}>บันทึก${nEdit ? ` (${nEdit})` : ''}</button>
      <button class="btn" data-xao-reload>โหลดใหม่</button><small class="muted">ทะเบียนเมนู ${esc(d.version || '')}</small></div>
    <div class="xao-list">${rows}</div></div>
    <style>.xao-list{border:1px solid var(--line,#e3e8e4);border-radius:12px;overflow:hidden;margin-top:10px}.xao-row{display:flex;gap:10px;align-items:flex-start;padding:9px 12px;border-top:1px solid var(--line,#eef1ef);cursor:pointer}.xao-row:first-child{border-top:0}.xao-row input{margin-top:3px}.xao-row.xao-ed{background:#fff8e6}.xao-l{display:flex;flex-wrap:wrap;gap:6px;align-items:baseline}.xao-k{width:100%;font-size:11.5px}.xao-bar{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:10px 0}.badge{font-size:11px;padding:1px 7px;border-radius:9px;background:#eef1ef}.badge.bad{background:#fde8e8;color:#9b1c1c}.badge.warn{background:#fff3d6;color:#8a5a00}.badge.info{background:#e6f0ff;color:#1d4ed8}</style>`;
}

document.addEventListener('click', async e => {
  if (typeof OC === 'undefined' || OC.view !== 'exec' || !XAO.data) return;
  const g = e.target.closest('[data-xao-grp]');
  if (g) { e.preventDefault(); if (Object.keys(XAO.edits).length && !confirm('ยังไม่ได้บันทึก — เปลี่ยนฝ่ายแล้วค่าที่แก้จะหาย')) return; XAO.grp = g.dataset.xaoGrp; XAO.edits = {}; ocMain(xaoPage()); return; }
  if (e.target.closest('[data-xao-reload]')) { ocExecLoad(); return; }
  const sv = e.target.closest('[data-xao-save]');
  if (sv) {
    // บันทึกที่แก้ + เมนู NEW ที่ยังไม่แตะ (บันทึกเป็นปิด = ตรวจแล้ว · ป้าย NEW หาย)
    const changes = Object.entries(XAO.edits).map(([key, enabled]) => ({ key, enabled }));
    (XAO.data.registry || []).forEach(it => { const st = xaoState(it); if (st.isNew && !st.edited && !(it.critical || []).includes(XAO.grp)) changes.push({ key: it.key, enabled: false }); });
    if (!changes.length) return;
    sv.disabled = true;
    try { await xaoCall('save', { grp: XAO.grp, changes }); toast('บันทึกแล้ว · มีผลกับ ' + XAO_GRP[XAO.grp] + ' ทันที (หลังร้านภายใน 1 นาที)'); await ocExecLoad(); }
    catch (x) { sv.disabled = false; alert(x.message); }
  }
});
document.addEventListener('change', e => {
  const c = e.target.closest('[data-xao]');
  if (!c || typeof OC === 'undefined' || OC.view !== 'exec' || !XAO.data) return;
  const it = (XAO.data.registry || []).find(x => x.key === c.dataset.xao); if (!it) return;
  const g = (XAO.data.grants || []).find(x => x.grp === XAO.grp && x.key === it.key);
  if (c.checked === !!(g && g.enabled) && g) delete XAO.edits[it.key]; else XAO.edits[it.key] = c.checked;
  ocMain(xaoPage());
});
