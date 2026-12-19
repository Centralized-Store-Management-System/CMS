/* Owner App › Connections › CMS Connect Claude (18 ธ.ค. 2569 · เจ้าของร้าน)
 * สวิตช์เปิด/ปิดการทำงานของ Claude (AI ผู้ดูแลระบบ) + บันทึกงานรายวัน ให้ Owner ตรวจได้ว่าแต่ละวัน Claude ทำอะไร
 * - เปิด = Claude ทำงานได้เต็มรูปแบบ · ปิด = พักสิทธิ์ชั่วคราว (Claude หยุดแก้/deploy/merge · GitHub ไม่ให้ merge งานของ Claude)
 * - บันทึก 4 แหล่ง: งานที่ Claude จดเอง · การเปลี่ยนโครงสร้างฐานข้อมูล (จดอัตโนมัติ ไม่พึ่ง Claude) · deploy · การเปิด/ปิดสวิตช์
 * ข้อมูล: Edge Function ai-agent-api (Owner เท่านั้น · ตรวจฝั่งเซิร์ฟเวอร์) */
const CLA = { day: '', data: null, busy: false };
const CLA_URL = String(window.AMZ_API || '').replace(/\/backoffice[^/]*$/, '') + '/ai-agent-api';
const CLA_REPO = 'https://github.com/Centralized-Store-Management-System/CMS/pull/';
const CLA_SRC = { owner: ['Owner', 'cla-s-switch'], claude: ['Claude', 'cla-s-claude'], ddl: ['ฐานข้อมูล (จดอัตโนมัติ)', 'cla-s-ddl'], deploy: ['Deploy', 'cla-s-deploy'], switch: ['สวิตช์', 'cla-s-switch'] };
const CLA_KIND = { analyze: 'วิเคราะห์ / ตรวจสอบ', fix: 'แก้ปัญหา', feature: 'เพิ่มความสามารถ', test: 'ทดสอบ', deploy: 'ขึ้นระบบจริง', migration: 'เปลี่ยนฐานข้อมูล', data: 'แก้ข้อมูล', approval: 'ขออนุมัติ', note: 'บันทึก', switch: 'เปิด/ปิด' };
const CLA_STATUS = { done: ['เสร็จ', 'ok'], in_progress: ['กำลังทำ', 'warn'], pending_approval: ['รออนุมัติ', 'warn'], approved: ['อนุมัติแล้ว · รอ Claude ทำ', 'ok'], rejected: ['ไม่อนุมัติ', 'bad'], failed: ['ไม่สำเร็จ', 'bad'], blocked: ['ติดขัด', 'bad'] };

async function claCall(action, body, q) {
  const r = await fetch(CLA_URL + '?action=' + action + (q || ''), body
    ? { method: 'POST', cache: 'no-store', headers: { 'content-type': 'application/json', 'x-cms-session': S.token }, body: JSON.stringify({ action, ...body }) }
    : { cache: 'no-store', headers: { 'x-cms-session': S.token } });
  const j = await r.json().catch(() => ({ ok: false, error: 'ระบบตอบกลับไม่ถูกต้อง' }));
  if (!j.ok) throw new Error(j.error || 'ทำรายการไม่สำเร็จ');
  return j.data;
}
function claCss() {
  if (document.getElementById('cla-css')) return;
  const s = document.createElement('style'); s.id = 'cla-css';
  s.textContent = `.cla-hero{display:flex;gap:16px;align-items:center;justify-content:space-between;flex-wrap:wrap;padding:18px;border-radius:14px;border:1px solid var(--line,#ddd);background:var(--card,#fff)}
.cla-hero.on{border-color:#2e7d32}.cla-hero.off{border-color:#c62828}
.cla-hero h3{margin:0 0 4px;font-size:18px}.cla-hero p{margin:2px 0;color:var(--muted,#666);font-size:13px}
.cla-sw{position:relative;width:84px;height:40px;border-radius:40px;border:0;cursor:pointer;background:#c62828;transition:background .2s;flex:none}
.cla-sw.on{background:#2e7d32}.cla-sw i{position:absolute;top:4px;left:4px;width:32px;height:32px;border-radius:50%;background:#fff;transition:left .2s}
.cla-sw.on i{left:48px}.cla-sw b{position:absolute;top:11px;font-size:12px;color:#fff}.cla-sw.on b{left:12px}.cla-sw:not(.on) b{right:10px}
.cla-explain{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px;margin:12px 0}
.cla-explain div{padding:12px;border-radius:10px;background:var(--soft,#f6f6f4);font-size:13px;line-height:1.55}
.cla-stats{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0}.cla-stats span{padding:6px 10px;border-radius:20px;background:var(--soft,#f2f2ef);font-size:13px}
.cla-days{display:flex;gap:6px;overflow-x:auto;padding:4px 0 10px}.cla-days button{flex:none;border:1px solid var(--line,#ddd);background:var(--card,#fff);border-radius:10px;padding:6px 10px;cursor:pointer;font-size:12px;text-align:center}
.cla-days button.cur{border-color:var(--accent,#2e7d32);font-weight:700}.cla-days small{display:block;color:var(--muted,#777)}
.cla-list{list-style:none;margin:0;padding:0}.cla-list li{display:grid;grid-template-columns:56px 1fr;gap:10px;padding:10px 0;border-bottom:1px solid var(--line,#eee)}
.cla-list time{font-variant-numeric:tabular-nums;color:var(--muted,#666);font-size:13px}.cla-list .t{font-weight:600}.cla-list .d{white-space:pre-wrap;font-size:13px;color:var(--muted,#555);margin-top:2px}
.cla-tag{display:inline-block;font-size:11px;padding:1px 7px;border-radius:10px;margin-right:4px;background:#eee}
.cla-s-claude{background:#e8eefc;color:#1e3a8a}.cla-s-ddl{background:#f3e8ff;color:#5b21b6}.cla-s-deploy{background:#e0f2f1;color:#00695c}.cla-s-switch{background:#fff3e0;color:#8a4b00}
.cla-off{background:#ffebee;color:#b71c1c;font-weight:700}
.cla-act{margin-top:8px;display:flex;gap:8px}.cla-act .ok{background:#2e7d32;color:#fff;border:0}.cla-pend{border:1px solid #f0b429}`;
  document.head.appendChild(s);
}
async function ocClaudeLoad(day) {
  claCss();
  if (day) CLA.day = day;
  if (!CLA.data) ocMain('<p class="loading">กำลังโหลด CMS Connect Claude…</p>');
  try { CLA.data = await claCall('admin', null, CLA.day ? '&day=' + CLA.day : ''); CLA.day = CLA.data.day; ocMain(claPage()); claWire(); }
  catch (e) { ocMain('<div class="status bad">' + esc(e.message) + '</div>'); }
}
function claWhen(t) { try { return new Date(t).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' }); } catch (_) { return String(t || ''); } }
function claTime(t) { try { return new Date(t).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }); } catch (_) { return ''; } }
function claRef(r) {
  if (!r) return '';
  const m = String(r).match(/^#?(\d{1,6})$/);
  const href = m ? CLA_REPO + m[1] : /^https:\/\//.test(r) ? r : '';
  return href ? ` · <a href="${esc(href)}" target="_blank" rel="noopener">${esc(m ? 'งานที่ #' + m[1] : 'ลิงก์')}</a>` : ` · <span class="muted">${esc(r)}</span>`;
}
function claItem(x) {
  const src = CLA_SRC[x.source] || [x.source, ''], st = CLA_STATUS[x.status] || [x.status, ''];
  return `<li><time>${esc(claTime(x.at))}</time><div><div><span class="cla-tag ${src[1]}">${esc(src[0])}</span><span class="cla-tag">${esc(CLA_KIND[x.kind] || x.kind)}</span>`
    + (x.status !== 'done' ? `<span class="badge ${st[1]}">${esc(st[0])}</span> ` : '') + (x.while_off ? '<span class="cla-tag cla-off">ทำขณะปิด</span>' : '')
    + `</div><div class="t">${esc(x.title)}${claRef(x.ref)}</div>${x.detail ? `<div class="d">${esc(x.detail)}</div>` : ''}`
    + (x.decision_note ? `<div class="d"><b>หมายเหตุของคุณ:</b> ${esc(x.decision_note)}</div>` : '')
    + (x.status === 'pending_approval' && x.source !== 'ddl' ? `<div class="cla-act"><button class="btn sm ok" data-cla-ok="${x.id}">✓ อนุมัติ</button> <button class="btn sm ghost ff-rej" data-cla-no="${x.id}">✕ ไม่อนุมัติ</button></div>` : '')
    + `</div></li>`;
}
function claPage() {
  const d = CLA.data, s = d.state || {}, on = !!s.enabled;
  const today = (d.days || []).find(x => x.day === d.day) || { n: 0, claude: 0, ddl: 0, deploy: 0, pending: 0, while_off: 0 };
  const days = (d.days || []).map(x => `<button data-day="${x.day}" class="${x.day === d.day ? 'cur' : ''}">${esc(new Date(x.day + 'T00:00:00').toLocaleDateString('th-TH', { day: 'numeric', month: 'short' }))}<small>${x.n} รายการ${x.while_off ? ' · ⚠' : ''}</small></button>`).join('');
  const off = (d.items || []).filter(x => x.while_off).length;
  return `<section class="cla">
  <div class="cla-hero ${on ? 'on' : 'off'}">
    <div><h3>CMS Connect Claude: ${on ? '🟢 เปิดอยู่' : '🔴 ปิดอยู่ (พักสิทธิ์ชั่วคราว)'}</h3>
      <p>เปลี่ยนล่าสุด ${esc(claWhen(s.changed_at))}${s.changed_by ? ' โดย ' + esc(s.changed_by) : ''}${s.reason ? ' · เหตุผล: ' + esc(s.reason) : ''}</p></div>
    <button class="cla-sw ${on ? 'on' : ''}" id="cla-sw" role="switch" aria-checked="${on}" aria-label="เปิดหรือปิด CMS Connect Claude"><i></i><b>${on ? 'ON' : 'OFF'}</b></button>
  </div>
  <div class="cla-explain">
    <div><b>เปิด (ON)</b><br>Claude ทำงานได้เต็มรูปแบบทุกหน้าจอ: ตรวจระบบ · แก้ปัญหา · เพิ่มความสามารถ · ทดสอบ · ขึ้นระบบจริง และจดทุกงานไว้ที่หน้านี้</div>
    <div><b>ปิด (OFF)</b><br>พักสิทธิ์ชั่วคราว: Claude ดูได้อย่างเดียว ห้ามแก้ ห้ามขึ้นระบบ และ GitHub จะไม่ยอมให้รวมงานของ Claude จนกว่าจะเปิดใหม่ · ถ้ามีการเปลี่ยนฐานข้อมูลขณะปิด หน้านี้และ IT Monitor จะขึ้นเตือนสีแดง</div>
    <div><b>ตัดสิทธิ์ถาวร</b><br>ถอดการเชื่อมต่อ Supabase / GitHub ในหน้าตั้งค่าของ Claude (นอกระบบนี้) · สวิตช์นี้เหมาะกับการพักชั่วคราว</div>
  </div>
  ${d.pending && d.pending.length ? `<div class="card cla-pend"><h3>รอคุณอนุมัติ (${d.pending.length})</h3><p class="muted" style="font-size:13px">กด "อนุมัติ" แล้ว Claude จะทำให้ในรอบทำงานถัดไป (ทุกเช้า 07:13 น.) · ใส่หมายเหตุได้ เช่น เลือกรหัสบัญชี · "ไม่อนุมัติ" ต้องใส่เหตุผล และ Claude จะไม่ทำ</p><ul class="cla-list">${d.pending.map(claItem).join('')}</ul></div>` : ''}
  ${d.decided && d.decided.length ? `<details class="card"><summary><b>ตัดสินใจแล้ว 14 วันล่าสุด (${d.decided.length})</b></summary><ul class="cla-list">${d.decided.map(claItem).join('')}</ul></details>` : ''}
  <h3>บันทึกรายวัน</h3>
  <div class="cla-days">${days || '<span class="muted">ยังไม่มีบันทึก</span>'}</div>
  <div class="cla-stats"><span>ทั้งหมด ${today.n}</span><span>งานของ Claude ${today.claude}</span><span>เปลี่ยนฐานข้อมูล ${today.ddl}</span><span>Deploy ${today.deploy}</span><span>รออนุมัติ ${today.pending}</span>${off ? `<span class="cla-off">ทำขณะปิด ${off}</span>` : ''}</div>
  <ul class="cla-list">${(d.items || []).map(claItem).join('') || '<li><span></span><span class="muted">วันนี้ยังไม่มีรายการ</span></li>'}</ul>
  <p class="muted" style="font-size:12px">"ฐานข้อมูล (จดอัตโนมัติ)" มาจากตัวจดของฐานข้อมูลเอง ไม่ได้มาจาก Claude — ใช้เทียบได้ว่า Claude รายงานครบ</p>
</section>`;
}
function claWire() {
  const sw = document.getElementById('cla-sw');
  if (sw) sw.onclick = async () => {
    if (CLA.busy) return;
    const on = !CLA.data.state.enabled;
    let reason = '';
    if (!on) { reason = prompt('ปิด CMS Connect Claude ชั่วคราว — ระบุเหตุผล'); if (reason === null) return; reason = reason.trim(); if (!reason) { alert('กรุณาระบุเหตุผล'); return; } }
    else if (!confirm('เปิด CMS Connect Claude ให้ทำงานเต็มรูปแบบ?')) return;
    CLA.busy = true; sw.disabled = true;
    try { await claCall('toggle', { enabled: on, reason }); await ocClaudeLoad(); }
    catch (e) { alert(e.message); sw.disabled = false; }
    finally { CLA.busy = false; }
  };
  document.querySelectorAll('[data-cla-ok],[data-cla-no]').forEach(b => {
    b.onclick = async () => {
      if (CLA.busy) return;
      const ok = !!b.dataset.claOk, id = Number(b.dataset.claOk || b.dataset.claNo);
      const item = (CLA.data.pending || []).find(x => x.id === id) || {};
      const note = prompt((ok ? 'อนุมัติ: ' : 'ไม่อนุมัติ: ') + (item.title || '') + (ok ? '\n\nหมายเหตุถึง Claude (ไม่บังคับ เช่น ให้ใช้รหัสบัญชีไหน)' : '\n\nเหตุผลที่ไม่อนุมัติ'));
      if (note === null) return;
      if (!ok && !note.trim()) { alert('กรุณาระบุเหตุผลที่ไม่อนุมัติ'); return; }
      CLA.busy = true; b.disabled = true;
      try { await claCall('decide', { id, decision: ok ? 'approved' : 'rejected', note: note.trim() }); await ocClaudeLoad(); }
      catch (e) { alert(e.message); b.disabled = false; }
      finally { CLA.busy = false; }
    };
  });
  document.querySelectorAll('.cla-days [data-day]').forEach(b => { b.onclick = () => ocClaudeLoad(b.dataset.day); });
}
