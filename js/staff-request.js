/* Staff Request — คำขอของพนักงานที่ต้องผ่านลำดับผู้อนุมัติ (ไฟล์แยก ไม่แก้ไฟล์เดิม)
 * ใช้ได้ 2 หน้า:
 *  - หลังร้าน (index.html): เมนู "Staff Request" ในกลุ่ม People กดแล้วมีเมนูย่อย (แบบ Finance) · มือถือ: เมนูย่อยอยู่บนสุดของหน้า
 *      Pending My Approval · By Type (เฉพาะเรื่องที่ตัวเองอยู่ในลำดับอนุมัติ) · New Request · My Requests · Settings (Approval Flow, All Requests)
 *      Settings เห็นเฉพาะ Owner · Admin (IT) · ผู้มีสิทธิ์ 'reqadmin' (Staff Request Settings)
 *  - แอปพนักงาน/ลงเวลา (clock.html): ปุ่ม "Staff Request" แยกจากแท็บที่ใช้ทุกวัน → หน้าต่างยื่นคำขอ + คำขอของฉัน
 * ข้อมูล: Edge Function staff-request-api (ตาราง public.staff_requests) · อนุมัติครบแล้วฐานข้อมูลทำผลให้เองทุกนาที */
'use strict';
(function () {
  // ที่อยู่ฟังก์ชันมาจาก AMZ_API (js/config.js) ตามกติกา — แทนท้าย /backoffice ด้วย /staff-request-api
  const URL_ = String(window.AMZ_API || '').replace(/\/backoffice[^/]*$/, '') + '/staff-request-api';
  const ONCLOCK = typeof C === 'object' && !!document.querySelector('script[src*="clock.js"]');
  const ONBO = !ONCLOCK && typeof defMod === 'function' && typeof GROUPS !== 'undefined';
  if (!ONBO && !ONCLOCK) return;
  const SR = { meta: null, rows: {}, err: '', loading: false, page: 'inbox', arg: '', open: null };
  window.SR_STATE = SR;
  const e_ = s => (typeof esc === 'function' ? esc(s) : String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
  const tok = () => (typeof S === 'object' && S.token) || '';

  async function api(action, body) {
    const r = await fetch(URL_ + '?action=' + action, { method: 'POST', cache: 'no-store', headers: { 'content-type': 'application/json', 'x-cms-session': tok(), 'x-cms-kind': ONCLOCK ? 'staff' : 'user' }, body: JSON.stringify(body || {}) });
    const j = await r.json().catch(() => ({ ok: false, error: 'เชื่อมต่อไม่ได้ (' + r.status + ')' }));
    if (!j.ok) throw new Error(j.error || 'ทำรายการไม่สำเร็จ');
    return j;
  }
  let inflight = null;   // โหลดอยู่ = รอผลเดิม (ไม่งั้นหน้าวาดใหม่วนไม่จบระหว่างรอ)
  function loadMeta(force) {
    if (!tok()) return Promise.resolve(SR.meta);
    if (inflight) return inflight;
    if (SR.meta && !force) return Promise.resolve(SR.meta);
    SR.loading = true;
    inflight = api('meta').then(j => { SR.meta = j; SR.err = ''; }, e => { SR.err = e.message; })
      .then(() => { SR.loading = false; inflight = null; return SR.meta; });
    return inflight;
  }
  const flow = t => (SR.meta && SR.meta.flows.find(f => f.type === t)) || { type: t, label_en: t, label_th: t, steps: [], attach: 'none' };
  const permLabel = k => ((SR.meta && SR.meta.perms.find(p => p[0] === k)) || [k, k])[1];
  const branchLabel = c => ((SR.meta && SR.meta.branches.find(b => b.code === c)) || { name: c }).name;
  const ST_TXT = { pending: 'รออนุมัติ', returned: 'ส่งกลับให้แก้', approved: 'อนุมัติแล้ว · รอวันมีผล', rejected: 'ไม่อนุมัติ', cancelled: 'ยกเลิก', done: 'เสร็จแล้ว' };
  const ST_CLS = { pending: 'warn', returned: 'warn', approved: 'ok', rejected: 'bad', cancelled: '', done: 'ok' };
  const ACT_TXT = { submitted: 'ยื่นคำขอ', approved_step: 'อนุมัติ', rejected: 'ไม่อนุมัติ', returned: 'ส่งกลับให้แก้', resubmitted: 'ส่งใหม่', cancelled: 'ยกเลิก', skipped: 'ข้ามขั้น', approved: 'อนุมัติครบ', applied: 'ระบบทำผลแล้ว', apply_failed: 'ทำผลไม่สำเร็จ', reapply: 'สั่งทำผลใหม่', grant_revoked: 'ถอนสิทธิ์' };
  const PF = { phone: 'เบอร์โทร', address: 'ที่อยู่', bank: 'ธนาคาร', bankAcct: 'เลขบัญชี', emergency: 'ผู้ติดต่อฉุกเฉิน', email: 'อีเมล', nickname: 'ชื่อเล่น', firstName: 'ชื่อ', lastName: 'นามสกุล', nameEn: 'ชื่อ-นามสกุล (อังกฤษ)' };
  const dt = s => { if (!s) return ''; const d = new Date(s); return isNaN(d) ? String(s) : d.toLocaleString('th-TH', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); };
  const day = s => { if (!s) return '-'; const d = new Date(String(s).slice(0, 10) + 'T00:00:00'); return isNaN(d) ? s : d.toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' }); };

  function summary(r) {
    const p = r.payload || {};
    if (r.type === 'access') return (p.perms || []).map(permLabel).join(', ') + (p.until ? ' · ถึง ' + day(p.until) : ' · ถาวร');
    if (r.type === 'cert' || r.type === 'cert_salary') return (p.purpose || '') + ' · ' + (p.lang === 'en' ? 'ภาษาอังกฤษ' : 'ภาษาไทย') + (p.copies > 1 ? ' · ' + p.copies + ' ฉบับ' : '');
    if (r.type === 'profile') return Object.keys(p.fields || {}).map(k => PF[k] || k).join(', ');
    if (r.type === 'transfer') return branchLabel(p.fromBranch || r.branch) + ' → ' + branchLabel(p.toBranch) + ' · มีผล ' + day(p.effectiveDate);
    if (r.type === 'resign') return 'วันสุดท้าย ' + day(p.lastDay);
    if (r.type === 'salary_adjust') return (p.targetName || '') + ' · มีผล ' + day(p.effectiveDate);
    if (r.type === 'salary_view' || r.type === 'salary_export') return p.targetNames || '';
    return '';
  }
  function detail(r) {
    const p = r.payload || {}, rows = [];
    if (r.type === 'profile') Object.entries(p.fields || {}).forEach(([k, v]) => rows.push([PF[k] || k, v]));
    if (r.type === 'access') { rows.push(['หน้าจอที่ขอ', (p.perms || []).map(permLabel).join(', ')]); rows.push(['ใช้ได้ถึง', p.until ? day(p.until) : 'ถาวร']); }
    if (r.type === 'transfer') { rows.push(['จากสาขา', branchLabel(p.fromBranch || r.branch)]); rows.push(['ไปสาขา', branchLabel(p.toBranch)]); rows.push(['วันที่มีผล', day(p.effectiveDate)]); }
    if (r.type === 'resign') rows.push(['วันทำงานวันสุดท้าย', day(p.lastDay)]);
    if (r.type === 'cert' || r.type === 'cert_salary') { rows.push(['วัตถุประสงค์', p.purpose]); rows.push(['ภาษา', p.lang === 'en' ? 'อังกฤษ' : 'ไทย']); rows.push(['จำนวน', (p.copies || 1) + ' ฉบับ']); }
    if (r.type === 'salary_adjust') { rows.push(['พนักงาน', (p.targetName || '') + (p.targetCode ? ' (' + p.targetCode + ')' : '')]); rows.push(['อัตราใหม่', Number(p.newRate || 0).toLocaleString('th-TH') + ' บาท' + (p.payType ? ' · ' + ({ monthly: 'รายเดือน', daily: 'รายวัน', hourly: 'รายชั่วโมง' }[p.payType] || p.payType) : '')]); rows.push(['วันที่มีผล', day(p.effectiveDate)]); }
    if (r.type === 'salary_view' || r.type === 'salary_export') { rows.push(['พนักงาน', p.targetNames || '']); if (r.apply_result && r.apply_result.until) rows.push(['ใช้ได้ถึง', new Date(r.apply_result.until).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' }) + (r.type === 'salary_export' && r.apply_result.used ? ' · export ไปแล้ว' : '')]); }
    if (p.reason) rows.push(['เหตุผล', p.reason]);
    if (p.onBehalfNote) rows.push(['หมายเหตุการยื่นแทน', p.onBehalfNote]);
    return rows;
  }
  function chain(r) {
    const done = r.status === 'done' || r.status === 'approved';
    return `<ol class="sr-chain">${(r.chainLabels || []).map((l, i) => {
      const c = done || i < r.step ? 'ok' : (i === r.step && r.status === 'pending') ? 'now' : (i === r.step && r.status === 'returned') ? 'back' : (i === r.step && r.status === 'rejected') ? 'bad' : '';
      return `<li class="${c}">${e_(l)}</li>`;
    }).join('')}<li class="${r.status === 'done' ? 'ok' : ''}">เสร็จ</li></ol>`;
  }
  function card(r) {
    const f = flow(r.type);
    const acts = [];
    if (r.canAct) acts.push(`<button class="btn primary sm" data-a="srDecide:${r.id}:approve">อนุมัติ</button><button class="btn sm" data-a="srDecide:${r.id}:return">ส่งกลับให้แก้</button><button class="btn sm danger" data-a="srDecide:${r.id}:reject">ไม่อนุมัติ</button>`);
    if (r.canResubmit) acts.push(`<button class="btn primary sm" data-a="srResubmit:${r.id}">แก้แล้วส่งใหม่</button>`);
    if (r.canCancel) acts.push(`<button class="btn sm" data-a="srCancel:${r.id}">ยกเลิกคำขอ</button>`);
    if (r.salaryReady) acts.push(`<button class="btn primary sm" data-a="srSalary:${r.id}">${r.type === 'salary_export' ? 'ดาวน์โหลด CSV (ครั้งเดียว)' : 'ดูเงินเดือน'}</button>`);
    if (r.canReapply) acts.push(`<button class="btn sm" data-a="srReapply:${r.id}">Apply again</button>`);
    if (r.canRevoke) acts.push(`<button class="btn sm danger" data-a="srRevoke:${r.id}">ยกเลิกสิทธิ์</button>`);
    if ((r.type === 'cert' || r.type === 'cert_salary') && r.status === 'done') acts.push(`<button class="btn primary sm" data-a="srCert:${r.id}">พิมพ์ / บันทึก PDF หนังสือรับรอง</button>`);
    const files = (r.attachments || []).map(a => `<button class="btn sm" data-a="srFile:${r.id}|${e_(a.path)}">${e_(a.name || 'ไฟล์แนบ')}</button>`).join('');
    const last = (r.history || []).filter(h => ['returned', 'rejected'].includes(h.act)).pop();
    // สิทธิ์ที่ได้จาก Access Request: ใช้งานอยู่ (ถึงวันไหน) / หมดอายุ / ถอนแล้ว
    const gr = (r.grants || []).map(g => `<span class="chip ${g.status === 'active' ? 'ok' : ''}">${e_(permLabel(g.perm))} · ${g.status === 'active' ? (g.expires_at ? 'ใช้ได้ถึง ' + e_(g.expires_at) : 'ใช้ได้ถาวร') : g.status === 'revoked' ? 'ถอนสิทธิ์แล้ว' : 'หมดอายุแล้ว'}</span>`).join(' ');
    const res = (gr ? `<p class="chips sr-grants">${gr}</p>` : '') + (r.apply_result && r.apply_result.msg ? `<p class="sr-res ${r.apply_result.ok ? 'ok' : 'bad'}">${e_(r.apply_result.msg)}</p>` : '');
    return `<article class="sr-card" data-id="${r.id}">
      <div class="sr-top"><b>${e_(f.label_en)}</b><span class="chip ${ST_CLS[r.status] || ''}">${e_(ST_TXT[r.status] || r.status)}</span></div>
      <div class="sr-who">${e_(r.emp_name)}${r.branch ? ' · ' + e_(branchLabel(r.branch)) : ''} · <span class="muted">${e_(r.no)} · ${dt(r.created_at)}</span></div>
      ${r.on_behalf_name ? `<p class="sr-ob">ยื่นโดย ${e_(r.on_behalf_name)} แทน ${e_(r.emp_name)} · ${e_(((SR.meta || {}).obReasons || {})[r.payload.onBehalfReason] || '')}</p>` : ''}
      <p class="sr-sum">${e_(summary(r))}</p>
      ${chain(r)}
      ${last && r.status !== 'pending' ? `<p class="sr-note"><b>${e_(last.by)}:</b> ${e_(last.note)}</p>` : ''}${res}
      <details class="sr-more"><summary>รายละเอียด</summary>
        <dl class="sr-dl">${detail(r).map(([k, v]) => `<dt>${e_(k)}</dt><dd>${e_(v)}</dd>`).join('')}</dl>
        ${files ? `<div class="sr-files">${files}</div>` : ''}
        <ul class="sr-hist">${(r.history || []).map(h => `<li><b>${e_(ACT_TXT[h.act] || h.act)}</b> · ${e_(h.by)} <span class="muted">${dt(h.at)}</span>${h.note ? `<br><span class="muted">${e_(h.note)}</span>` : ''}</li>`).join('')}</ul>
      </details>
      ${acts.length ? `<div class="sr-acts">${acts.join('')}</div>` : ''}
    </article>`;
  }
  const emptyBox = t => `<div class="sr-empty"><b>${e_(t)}</b></div>`;

  async function loadRows(key, body) {
    try { const j = await api('list', body); SR.rows[key] = j.rows; }
    catch (e) { SR.rows[key] = { err: e.message }; }
    rerender();
  }
  function listHTML(key, body, emptyText) {
    const v = SR.rows[key];
    if (v === undefined) { SR.rows[key] = null; loadRows(key, body); }
    if (!v) return '<p class="muted sr-load">กำลังโหลด…</p>';
    if (v.err) return `<p class="note bad">${e_(v.err)}</p>`;
    return v.length ? `<div class="sr-list">${v.map(card).join('')}</div>` : emptyBox(emptyText);
  }
  const rerender = () => { if (ONBO) { if (S.route && S.route.mod === 'req') App.render(); else if (typeof renderNav === 'function') renderNav(S.route && S.route.mod); } else clockSheet(true); };
  const refresh = () => { SR.rows = {}; loadMeta(true).then(rerender); };

  // ---------- ฟอร์มยื่นคำขอ ----------
  function fieldsOf(type, data) {
    const m = SR.meta || {}, me = m.me || {};
    const reason = { k: 'reason', label: 'เหตุผล / รายละเอียดเพิ่มเติม', type: 'textarea', rows: 2 };
    if (type === 'access') return [{ k: 'perms', label: 'หน้าจอที่ต้องการ', type: 'multi', options: (m.perms || []).filter(p => !(typeof S === 'object' && S.me && (S.me.perms || []).includes(p[0]))) }, { k: 'until', label: 'ใช้ถึงวันที่ (ว่าง = ถาวร)', type: 'date', help: 'เช่น ช่วยงานแทนผู้จัดการที่ลา · ครบกำหนดระบบถอนสิทธิ์ให้เอง' }, { ...reason, req: 1 }];
    if (type === 'cert' || type === 'cert_salary') return [{ k: 'purpose', label: 'ใช้เพื่อ', req: 1, ph: 'เช่น ยื่นกู้ธนาคาร / ขอวีซ่า' }, { k: 'lang', label: 'ภาษา', type: 'select', options: [['th', 'ภาษาไทย'], ['en', 'ภาษาอังกฤษ']], half: 1 }, { k: 'copies', label: 'จำนวนฉบับ', type: 'number', half: 1 }, reason];
    if (type === 'profile') return [...Object.entries(PF).map(([k, l]) => ({ k: 'f_' + k, label: l + ' (ใหม่)', type: k === 'address' ? 'textarea' : k === 'email' ? 'url' : 'text', rows: 2, half: !['address', 'emergency'].includes(k) })), reason];
    if (type === 'transfer') return [{ k: 'toBranch', label: 'ย้ายไปสาขา', type: 'select', req: 1, options: (m.branches || []).filter(b => b.code !== me.branch || (m.team || []).length).map(b => [b.code, b.name]) }, { k: 'effectiveDate', label: 'วันที่มีผล', type: 'date', req: 1 }, { ...reason, req: 1 }];
    // คำขอเรื่องเงินเดือน: เฉพาะ HR · อนุมัติ HR Manager → Owner
    const emps = (m.salaryTargets || []).map(t => [t.id, t.name + (t.code ? ' (' + t.code + ')' : '') + (t.branch ? ' · ' + branchLabel(t.branch) : '')]);
    if (type === 'salary_adjust') return [{ k: 'targetEmp', label: 'พนักงาน', type: 'select', req: 1, options: emps }, { k: 'newRate', label: 'อัตราค่าจ้างใหม่ (บาท)', type: 'number', req: 1, half: 1 }, { k: 'payType', label: 'รูปแบบค่าจ้าง', type: 'select', half: 1, options: [['', 'เท่าเดิม'], ['monthly', 'รายเดือน'], ['daily', 'รายวัน'], ['hourly', 'รายชั่วโมง']] }, { k: 'effectiveDate', label: 'วันที่มีผล', type: 'date', req: 1 }, { ...reason, req: 1 }];
    if (type === 'salary_view' || type === 'salary_export') return [{ k: 'all', label: 'พนักงานทุกคน', type: 'check' }, { k: 'targets', label: 'หรือเลือกพนักงาน', type: 'multi', options: emps }, { ...reason, req: 1, help: type === 'salary_export' ? 'อนุมัติแล้วดาวน์โหลดได้ 1 ครั้ง ภายใน 24 ชั่วโมง' : 'อนุมัติแล้วดูได้ 24 ชั่วโมง' }];
    if (type === 'resign') return [{ k: 'lastDay', label: 'วันทำงานวันสุดท้าย', type: 'date', req: 1 }, { ...reason, label: 'เหตุผลการลาออก', req: 1 }];
    return [reason];
  }
  function payloadOf(type, v) {
    if (type === 'access') return { perms: String(v.perms || '').split(',').filter(Boolean), until: v.until, reason: v.reason };
    if (type === 'profile') return { fields: Object.fromEntries(Object.keys(PF).map(k => [k, v['f_' + k]]).filter(([, x]) => String(x || '').trim())), reason: v.reason };
    if (type === 'cert' || type === 'cert_salary') return { purpose: v.purpose, lang: v.lang || 'th', copies: v.copies || 1, reason: v.reason };
    if (type === 'salary_view' || type === 'salary_export') return { targets: bool(v.all) ? 'all' : String(v.targets || '').split(',').filter(Boolean), reason: v.reason };
    return v;
  }
  function readFile(file) {
    return new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = () => rej(new Error('อ่านไฟล์ไม่ได้')); fr.readAsDataURL(file); });
  }
  async function uploadAll() {
    const inp = document.getElementById('sr-files'); const out = [];
    for (const f of (inp && inp.files ? [...inp.files] : []).slice(0, 5)) {
      if (f.size > 8 * 1024 * 1024) throw new Error(f.name + ': ใหญ่เกิน 8 MB');
      const j = await api('upload', { name: f.name, mime: f.type, data: await readFile(f) });
      out.push(j.file);
    }
    return out;
  }
  function openNew(type, old) {
    const f = flow(type), m = SR.meta || {};
    const data = old ? { ...old.payload, ...(old.payload.fields ? Object.fromEntries(Object.entries(old.payload.fields).map(([k, x]) => ['f_' + k, x])) : {}), perms: (old.payload.perms || []).join(',') } : { lang: 'th', copies: 1, effectiveDate: m.today, lastDay: '' };
    // ยื่นแทน: Manager (ลูกน้องสาขาตัวเอง) / HR / Admin / Owner · เฉพาะเรื่องลาออก ย้ายสาขา แก้ข้อมูล
    const ob = !old && (m.team || []).length && (m.onBehalfTypes || []).includes(type);
    const obFields = ob ? [
      { k: 'forEmp', label: 'ยื่นในนามของ', type: 'select', req: m.me.empId ? 0 : 1, options: [...(m.me.empId ? [['', 'ตัวฉันเอง']] : []), ...m.team.map(t => [t.id, t.name + (t.code ? ' (' + t.code + ')' : '') + ' · ' + (t.branch ? (/^สาขา/.test(branchLabel(t.branch)) ? '' : 'สาขา') + branchLabel(t.branch) : 'Back Office')])] },
      { k: 'obReason', label: 'เหตุผลที่ยื่นแทน', type: 'select', options: [['', 'เลือก'], ...Object.entries(m.obReasons || {})] },
      { k: 'obNote', label: 'หมายเหตุการยื่นแทน', type: 'textarea', rows: 2, help: 'เช่น แจ้งเมื่อไร · ขาดงานตั้งแต่วันที่ · ติดต่อครั้งสุดท้ายเมื่อไร' }] : [];
    const att = f.attach !== 'none' ? `<div class="field"><label for="sr-files">เอกสารแนบ<span id="sr-att-req">${f.attach === 'required' ? ' *' : ' (ถ้ามี)'}</span></label><input type="file" id="sr-files" multiple accept="image/*,application/pdf"><span class="help">${e_(f.attach_hint || 'รูปถ่ายหรือ PDF ไม่เกิน 8 MB ต่อไฟล์')}</span></div>` : '';
    const steps = (f.steps || []).map(s => ({ manager: 'Manager', hr: 'HR', hr_mgr: 'HR Manager', verifier: 'Controller', dir_hr: 'HR Controller', dir_fin: 'Finance Controller', owner: 'Owner', admin: 'Admin (IT)' }[s.role] + (s.scope === 'to_branch' ? ' สาขาปลายทาง' : s.scope === 'done' ? ' (ดำเนินการ)' : ''))).join(' → ');
    const live = sh => {   // ซ่อนช่องเหตุผล/หมายเหตุเมื่อยื่นให้ตัวเอง · ขาดงาน = ไม่บังคับแนบใบลาออก
      const who = sh.querySelector('[data-k="forEmp"]'), why = sh.querySelector('[data-k="obReason"]');
      const on = !!(who && who.value);
      ['obReason', 'obNote'].forEach(k => { const el = sh.querySelector(`[data-k="${k}"]`); if (el) el.closest('.field').hidden = !on; });
      const req = sh.querySelector('#sr-att-req');
      if (req && f.attach === 'required') req.textContent = on && why && why.value === 'absent' ? ' (ไม่บังคับเมื่อขาดงาน/ติดต่อไม่ได้)' : ' *';
    };
    openForm({
      title: (old ? 'แก้แล้วส่งใหม่: ' : '') + f.label_en, sub: `${e_(f.label_th)} · ลำดับอนุมัติ: ${e_(steps)}`,
      fields: [...obFields, ...fieldsOf(type, data)], data, extraHTML: att, saveLabel: old ? 'ส่งใหม่' : 'ส่งคำขอ', savedMsg: 'ส่งคำขอแล้ว', live: ob ? live : undefined,
      onSave: async v => {
        const forEmp = v.forEmp || '';
        if (forEmp && !v.obReason) throw new Error('เลือกเหตุผลที่ยื่นแทน');
        if (forEmp && !String(v.obNote || '').trim()) throw new Error('เขียนหมายเหตุการยื่นแทน');
        const files = await uploadAll();
        if (f.attach === 'required' && !files.length && !(old && old.attachments.length) && !(forEmp && v.obReason === 'absent')) throw new Error('ต้องแนบเอกสาร: ' + (f.attach_hint || ''));
        const { forEmp: _a, obReason: _b, obNote: _c, ...rest } = v;
        const payload = payloadOf(type, rest);
        if (old) await api('resubmit', { id: old.id, payload, attachments: files.length ? files : undefined });
        else await api('submit', { type, payload, attachments: files, forEmp, onBehalfReason: v.obReason || '', onBehalfNote: v.obNote || '' });
        SR.rows = {}; loadMeta(true).then(rerender);
        if (ONBO && !old) location.hash = '#req/mine';
      }
    });
  }
  function decide(id, d) {
    const label = { approve: 'อนุมัติ', return: 'ส่งกลับให้แก้', reject: 'ไม่อนุมัติ' }[d];
    openForm({ title: label, sub: d === 'approve' ? 'ส่งต่อให้ขั้นถัดไป หรือครบแล้วระบบทำผลให้เอง' : 'พนักงานจะเห็นเหตุผลนี้', fields: [{ k: 'note', label: d === 'approve' ? 'หมายเหตุ (ถ้ามี)' : 'เหตุผลถึงพนักงาน', type: 'textarea', rows: 3, req: d !== 'approve' ? 1 : 0 }], data: { note: '' }, saveLabel: label, savedMsg: label + 'แล้ว',
      onSave: async v => { await api('decide', { id, decision: d, note: v.note }); refresh(); } });
  }
  const allRows = () => Object.values(SR.rows).filter(Array.isArray).flat();
  async function printCert(id, w) {
    const { cert: c } = await api('cert', { id });
    const en = c.lang === 'en', money = n => Number(n || 0).toLocaleString(en ? 'en-US' : 'th-TH', { minimumFractionDigits: 2 });
    const d = s => s ? new Date(s + 'T00:00:00').toLocaleDateString(en ? 'en-GB' : 'th-TH', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
    const pay = c.rate ? (en ? ` with a ${c.payType === 'daily' || c.payType === 'รายวัน' ? 'daily wage' : 'monthly salary'} of ${money(c.rate)} THB` : ` ได้รับค่าจ้าง${c.payType === 'daily' || c.payType === 'รายวัน' ? 'รายวัน วันละ' : 'เดือนละ'} ${money(c.rate)} บาท`) : '';
    const body = en
      ? `This is to certify that <b>${e_(c.nameEn || c.name)}</b> ${c.endDate ? 'was' : 'is'} employed by ${e_(c.company)} as <b>${e_(c.positionEn || c.position)}</b> since ${d(c.startDate)}${c.endDate ? ' until ' + d(c.endDate) : ''}${pay}.<br><br>This certificate is issued upon request for the purpose of ${e_(c.purpose)}.`
      : `หนังสือฉบับนี้ให้ไว้เพื่อรับรองว่า <b>${e_(c.name)}</b> ${c.endDate ? 'เคยเป็น' : 'เป็น'}พนักงานของ ${e_(c.company)} ตำแหน่ง <b>${e_(c.position)}</b> ตั้งแต่วันที่ ${d(c.startDate)}${c.endDate ? ' ถึงวันที่ ' + d(c.endDate) : ' จนถึงปัจจุบัน'}${pay}<br><br>ออกให้ตามคำขอเพื่อใช้ประกอบการ ${e_(c.purpose)}`;
    if (!w) throw new Error('เบราว์เซอร์บล็อกหน้าต่างใหม่ — อนุญาตป๊อปอัปแล้วลองอีกครั้ง');
    w.document.write(`<!doctype html><html lang="${en ? 'en' : 'th'}"><head><meta charset="utf-8"><title>${e_(c.no)}</title><style>body{font-family:'IBM Plex Sans Thai','Sarabun',sans-serif;max-width:720px;margin:48px auto;padding:0 32px;color:#12201A;line-height:1.9;font-size:16px}h1{text-align:center;font-size:22px;margin:32px 0}.co{text-align:center}.co b{font-size:18px}.meta{display:flex;justify-content:space-between;font-size:14px;color:#555}.sign{margin-top:72px;text-align:right}.sign div{display:inline-block;text-align:center;min-width:240px;border-top:1px solid #999;padding-top:6px}@media print{button{display:none}}</style></head><body>
      <div class="co"><b>${e_(c.company)}</b>${c.companyAddress ? '<br>' + e_(c.companyAddress) : ''}${c.companyTaxId ? '<br>' + (en ? 'Tax ID ' : 'เลขประจำตัวผู้เสียภาษี ') + e_(c.companyTaxId) : ''}</div>
      <div class="meta"><span>${en ? 'Ref.' : 'เลขที่'} ${e_(c.no)}</span><span>${d(c.issuedAt)}</span></div>
      <h1>${en ? (c.rate ? 'Salary Certificate' : 'Employment Certificate') : (c.rate ? 'หนังสือรับรองเงินเดือน' : 'หนังสือรับรองการทำงาน')}</h1>
      <p>${body}</p>
      <div class="sign"><div>${e_(c.signedBy || '')}<br>${en ? 'Authorized Signature' : 'ผู้มีอำนาจลงนาม'}</div></div>
      <p style="text-align:center;margin-top:40px"><button onclick="print()">${en ? 'Print / Save as PDF' : 'พิมพ์ / บันทึกเป็น PDF'}</button></p></body></html>`);
    w.document.close();
  }
  // ดู / export เงินเดือนที่อนุมัติแล้ว (เซิร์ฟเวอร์ตรวจสิทธิ์ + เวลา + ครั้งเดียว + บันทึก audit)
  async function salaryData(id) {
    const j = await api('salary-data', { id }), PT = { monthly: 'รายเดือน', daily: 'รายวัน', hourly: 'รายชั่วโมง' };
    if (j.export) {
      const head = ['รหัส', 'ชื่อ-นามสกุล', 'ชื่อเล่น', 'สาขา', 'ตำแหน่ง', 'รูปแบบค่าจ้าง', 'อัตรา'];
      const csv = '\ufeff' + [head, ...j.rows.map(r => [r.code, r.name, r.nickname, r.branch, r.position, PT[r.payType] || r.payType, r.rate])].map(l => l.map(x => '"' + String(x ?? '').replace(/"/g, '""') + '"').join(',')).join('\n');
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = 'salary-' + new Date().toISOString().slice(0, 10) + '.csv'; document.body.appendChild(a); a.click(); a.remove();
      toast('ดาวน์โหลดแล้ว · ใช้สิทธิ์ export ครบแล้ว'); SR.rows = {}; refresh(); return;
    }
    openSheet(`<h3>เงินเดือน (ดูได้ถึง ${e_(new Date(j.until).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' }))})</h3><div class="group">${j.rows.map(r => `<div class="row"><span class="main"><span class="t">${e_(r.nickname || r.name)} <span class="muted">${e_(r.code || '')}</span></span><span class="s">${e_(r.position || '')} · ${e_(r.branch ? branchLabel(r.branch) : 'Back Office')}</span></span><b>${Number(r.rate || 0).toLocaleString('th-TH')} บาท <span class="muted">${e_(PT[r.payType] || '')}</span></b></div>`).join('')}</div><div class="actions"><span class="grow"></span><button class="btn primary" data-act="cancel">ปิด</button></div>`);
    const btn = document.querySelector('.sheet [data-act="cancel"]'); if (btn) btn.onclick = () => closeSheet();
  }
  async function openFile(arg, w) {
    const i = arg.indexOf('|'); const j = await api('file', { id: arg.slice(0, i), path: arg.slice(i + 1) });
    if (w) w.location.href = j.url; else location.href = j.url;
  }
  // เปิดหน้าต่างทันทีตอนกด (ก่อนรอข้อมูล) ไม่งั้นเบราว์เซอร์บล็อกป๊อปอัป
  const blank = () => { try { return window.open('', '_blank'); } catch (_) { return null; } };
  function editFlow(type) {
    const f = flow(type), st = f.steps || [];
    const roleOpts = [['', '— ไม่มี —'], ['manager', 'Manager'], ['hr', 'HR'], ['hr_mgr', 'HR Manager'], ['verifier', 'Controller'], ['dir_hr', 'HR Controller'], ['dir_fin', 'Finance Controller'], ['admin', 'Admin (IT)'], ['owner', 'Owner']];
    const scopeOpts = [['branch', 'สาขาของผู้ขอ'], ['all', 'ทุกสาขา'], ['done', 'ดำเนินการ + ตรวจเอกสาร (หลัง Owner)'], ...(type === 'transfer' ? [['to_branch', 'สาขาปลายทาง']] : [])];
    const fields = [], data = { attach: f.attach, attach_hint: f.attach_hint, enabled: f.enabled !== false };
    for (let i = 0; i < 4; i++) { fields.push({ k: 'r' + i, label: 'ขั้นที่ ' + (i + 1), type: 'select', options: roleOpts, half: 1 }, { k: 's' + i, label: 'ขอบเขต', type: 'select', options: scopeOpts, half: 1 }); data['r' + i] = st[i] ? st[i].role : ''; data['s' + i] = st[i] ? st[i].scope : 'all'; }
    // Access Request: เลือกหน้าจอที่เปิดให้ขอ (สิทธิ์ระดับระบบ เช่น User Management / System Admin ควรให้ผ่านตำแหน่งแทน)
    if (type === 'access' && (SR.meta.allPerms || []).length) { fields.unshift({ k: 'allow', label: 'หน้าจอที่เปิดให้พนักงานขอ', type: 'multi', options: SR.meta.allPerms, help: 'ที่ไม่ได้เลือก = ไม่ขึ้นในฟอร์มขอ · Dashboard / P&L / Settings เป็นของ Owner เท่านั้น ไม่มีในรายการ' }); data.allow = (f.allow || SR.meta.allPerms.map(p => p[0])).join(','); }
    fields.push({ k: 'attach', label: 'เอกสารแนบ', type: 'select', options: [['none', 'ไม่ต้องแนบ'], ['optional', 'แนบได้ (ไม่บังคับ)'], ['required', 'ต้องแนบ']] }, { k: 'attach_hint', label: 'คำแนะนำเอกสาร' }, { k: 'enabled', label: 'เปิดให้ยื่นคำขอนี้', type: 'check' });
    openForm({ title: 'Approval Flow: ' + f.label_en, sub: 'Owner อนุมัติแทนได้ทุกขั้น · ขั้นที่ผู้ขอเป็นผู้อนุมัติเองจะข้ามอัตโนมัติ · เรื่องที่ยื่นไปแล้วใช้ลำดับเดิม', fields, data, saveLabel: 'บันทึก',
      onSave: async v => {
        const steps = [0, 1, 2, 3].map(i => ({ role: v['r' + i], scope: v['s' + i] || 'all' })).filter(s => s.role);
        const j = await api('flows-save', { type, steps, attach: v.attach, attach_hint: v.attach_hint, enabled: !!v.enabled && v.enabled !== 'false', ...(type === 'access' && v.allow !== undefined ? { allow: String(v.allow || '').split(',').filter(Boolean) } : {}) });
        loadMeta(true).then(rerender);
        SR.meta.flows = j.flows;
      } });
  }
  const ACTS = {
    srNew: t => openNew(t),
    srDecide: a => { const [id, d] = a.split(':'); decide(id, d); },
    srCancel: async (id, b) => { await busy(b, () => api('cancel', { id }), '…'); toast('ยกเลิกคำขอแล้ว'); refresh(); },
    srResubmit: id => { const r = allRows().find(x => x.id === id); if (r) openNew(r.type, r); },
    srRevoke: id => openForm({ title: 'ยกเลิกสิทธิ์', sub: 'ถอนสิทธิ์ที่ได้จากคำขอนี้ก่อนหมดอายุ · เมนูหายจากบัญชีผู้ขอภายใน 1 นาที', fields: [{ k: 'note', label: 'เหตุผล (ผู้ขอเห็น)', type: 'textarea', rows: 2 }], data: { note: '' }, saveLabel: 'ยกเลิกสิทธิ์', savedMsg: 'ยกเลิกสิทธิ์แล้ว',
      onSave: async v => { await api('revoke-grant', { id, note: v.note }); refresh(); } }),
    srReapply: async (id, b) => { await busy(b, () => api('reapply', { id }), '…'); toast('สั่งทำผลใหม่แล้ว (ภายใน 1 นาที)'); refresh(); },
    srCert: async (id, b) => { const w = blank(); try { await busy(b, () => printCert(id, w), '…'); } catch (e) { if (w) w.close(); toast(e.message); } },
    srFile: async (a, b) => { const w = blank(); try { await busy(b, () => openFile(a, w), '…'); } catch (e) { if (w) w.close(); toast(e.message); } },
    srSalary: async (id, b) => { try { await busy(b, () => salaryData(id), '…'); } catch (e) { toast(e.message); } },
    srFlow: t => editFlow(t),
    srRefresh: () => refresh(),
  };

  function newGrid() {
    const m = SR.meta; if (!m) return '';
    const self = !!m.me.empId;
    const fl = m.flows.filter(f => f.enabled && (f.grp !== 'salary' || m.me.salaryOK) && (self || ((m.team || []).length && (m.onBehalfTypes || []).includes(f.type))));
    const grp = { docs: 'Documents & Personal Info', access: 'Access & Position', salary: 'Salary (HR)' };
    return Object.entries(grp).map(([g, t]) => {
      const items = fl.filter(f => f.grp === g);
      return items.length ? `<h3 class="h3">${e_(t)}</h3><div class="sr-grid">${items.map(f => `<button class="sr-tile" data-a="srNew:${f.type}"><b>${e_(f.label_en)}</b><span>${e_(f.label_th)}</span></button>`).join('')}</div>` : '';
    }).join('') + ((m.team || []).length ? `<p class="sr-hint">ยื่นแทนพนักงานได้ในเรื่อง ${e_(m.flows.filter(f => (m.onBehalfTypes || []).includes(f.type)).map(f => f.label_en).join(' · '))} — เลือกชื่อในช่อง "ยื่นในนามของ" ${m.me.role === 'manager' ? '(เฉพาะพนักงานในสาขาที่คุณดูแล)' : ''}</p>` : '') || emptyBox('ยังไม่มีประเภทคำขอที่เปิดใช้');
  }

  // ================= หลังร้าน =================
  if (ONBO) {
    if (typeof IC === 'object') IC.req = '<path d="M4 13h4l2 3h4l2-3h4"/><path d="M5.5 6.5 4 13v5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5l-1.5-6.5A2 2 0 0 0 16.6 5H7.4a2 2 0 0 0-1.9 1.5Z"/>';
    const PAGES = () => {
      const m = SR.meta, me = m && m.me, appr = m ? m.approverOf : [];
      const out = [];
      if (appr.length) out.push(['', [['inbox', 'Pending My Approval', m.inbox]]], ['By Type', m.flows.filter(f => appr.includes(f.type)).map(f => ['type/' + f.type, f.label_en, m.byType[f.type] || 0])]);
      // บัญชีที่ไม่ผูกพนักงาน (Owner / บัญชีระบบ) ไม่มีเรื่องของตัวเองให้ขอ → เหลือเฉพาะ "ยื่นแทน" (ถ้ายื่นแทนได้) · เรื่องที่ยื่นแทนดูได้ใน All Requests
      if (me && !me.empId) { if ((m.team || []).length) out.push(['On Behalf', [['new', 'Submit on Behalf']]]); }
      else out.push(['My Requests', [['new', 'New Request'], ['mine', 'My Requests']]]);
      if (me && me.admin) out.push(['Settings', [['flow', 'Approval Flow'], ['all', 'All Requests']]]);
      return out;
    };
    const cur = () => { const p = location.hash.split('/'); return p[0] === '#req' ? p.slice(1).join('/') : ''; };
    const defPage = () => (SR.meta && (SR.meta.approverOf || []).length ? 'inbox' : 'mine');
    function sub(cls) {
      const c = cur() || defPage();
      return PAGES().map(([g, items]) => {
        // Executive Access (17 ธ.ค. 2569): เมนูที่ Owner ปิดให้ Controller ไม่แสดง
        items = items.filter(([k]) => !window.EXEC_ACCESS || window.EXEC_ACCESS.route('#req/' + String(k).split('/')[0]));
        if (!items.length) return '';
        const links = items.map(([k, l, n]) => `<a href="#req/${k}" data-sr-page="${k}"${k === c ? ' aria-current="page"' : ''}>${e_(l)}${n ? `<b class="sr-n">${n > 99 ? '99+' : n}</b>` : ''}</a>`).join('');
        return (g ? `<span class="${cls}-h">${e_(g)}</span>` : '') + links;
      }).join('');
    }
    function view() {
      if (!SR.meta) { if (!SR.err) loadMeta().then(() => { if (SR.meta || SR.err) App.render(); }); return SR.err ? `<p class="note bad">${e_(SR.err)}</p>` : '<p class="muted">กำลังโหลด…</p>'; }
      const page = cur() || defPage(), m = SR.meta;
      const [p0, p1] = page.split('/');
      if (window.EXEC_ACCESS && !window.EXEC_ACCESS.route('#req/' + p0)) return window.EXEC_ACCESS.denied('Staff Request › ' + p0);
      let h = `<details class="sr-mnav"><summary>Staff Request menu</summary><nav>${sub('sr-mnav')}</nav></details>`;
      const head = (t, d) => `<div class="sr-head"><div><h2 class="h2">${e_(t)}</h2>${d ? `<p class="muted">${e_(d)}</p>` : ''}</div><button class="btn sm" data-a="srRefresh">Refresh</button></div>`;
      if (p0 === 'inbox') h += head('Pending My Approval', 'คำขอที่ถึงขั้นของคุณ') + listHTML('inbox', { scope: 'inbox' }, 'ไม่มีคำขอรอคุณอนุมัติ');
      else if (p0 === 'type') { const f = flow(p1); h += head(f.label_en, f.label_th + ' · เรื่องที่คุณอยู่ในลำดับอนุมัติ') + listHTML('type:' + p1, { scope: 'type', type: p1 }, 'ยังไม่มีคำขอเรื่องนี้'); }
      else if (p0 === 'new') h += (m.me.empId ? head('New Request', 'เลือกเรื่องที่ต้องการขอ') : head('Submit on Behalf', 'ยื่นเรื่องแทนพนักงาน · เรื่องที่ยื่นแทนดูได้ใน All Requests')) + newGrid();
      else if (p0 === 'mine') h += head('My Requests', 'คำขอที่คุณยื่น และสถานะล่าสุด') + listHTML('mine', { scope: 'mine' }, 'คุณยังไม่มีคำขอ — กด New Request');
      else if (p0 === 'flow' && m.me.admin) h += head('Approval Flow', 'ลำดับผู้อนุมัติของแต่ละเรื่อง · กดเพื่อแก้') + `<div class="group">${m.flows.map(f => `<button class="row" data-a="srFlow:${f.type}"><span class="main"><span class="t">${e_(f.label_en)} <span class="muted">${e_(f.label_th)}</span>${f.enabled ? '' : ' <span class="chip">ปิดอยู่</span>'}</span><span class="s">${e_((f.steps || []).map(s => ({ manager: 'Manager', hr: 'HR', hr_mgr: 'HR Manager', verifier: 'Controller', dir_hr: 'HR Controller', dir_fin: 'Finance Controller', owner: 'Owner', admin: 'Admin (IT)' }[s.role] + (s.scope === 'to_branch' ? ' (ปลายทาง)' : s.scope === 'done' ? ' (ดำเนินการ)' : ''))).join(' → '))} · แนบเอกสาร: ${{ none: 'ไม่ต้อง', optional: 'ไม่บังคับ', required: 'บังคับ' }[f.attach]}${f.type === 'access' && f.allow ? ' · เปิดให้ขอ ' + f.allow.length + ' หน้าจอ' : ''}</span></span></button>`).join('')}</div>`;
      else if (p0 === 'all' && m.me.admin) h += head('All Requests', 'ทุกเรื่องทุกสถานะ (Owner / IT)') + listHTML('all', { scope: 'all' }, 'ยังไม่มีคำขอ');
      else h += emptyBox('ไม่มีสิทธิ์ดูหน้านี้');
      return `<div class="sr-wrap">${h}</div>`;
    }
    defMod({ key: 'req', mod: 'hr', label: 'Staff Request', icon: 'req', perm: ['*'], noBranch: true, desc: 'คำขอของพนักงาน · ลำดับอนุมัติแยกตามเรื่อง', view, badge: () => (SR.meta ? SR.meta.inbox : 0), summary: () => 'ขอสิทธิ์ หนังสือรับรอง แก้ข้อมูล ย้ายสาขา ลาออก' });
    // ต่อเมนูเข้ากลุ่ม People (ลำดับจริงจัดที่ js/menu-arrange.js: ต่อจาก Time Attendance)
    const ppl = GROUPS.find(g => g[0] === 'People');
    if (ppl) ppl[1].push('req'); else GROUPS.push(['People', ['req']]);
    NAV_ORDER.splice(0, NAV_ORDER.length, ...GROUPS.flatMap(g => g[1]));
    Object.assign(ACT, ACTS);

    // แถบซ้าย: เมนูย่อยใต้ Staff Request (กดเมนูหลักขณะอยู่ในหน้า = ย่อ/ขยาย)
    function decorate() {
      const a = document.querySelector('#nav a[href="#req"]'); if (!a) return;
      const on = (S.route && S.route.mod) === 'req', open = SR.open === null ? on : SR.open;
      a.classList.add('sr-main'); a.setAttribute('aria-expanded', String(open));
      let box = document.getElementById('srSubnav');
      if (!open || !SR.meta) { if (box) box.remove(); return; }
      if (!box) { box = document.createElement('div'); box.id = 'srSubnav'; box.className = 'sr-subnav'; a.after(box); }
      box.innerHTML = sub('sr-subnav');
      if (!on) box.querySelectorAll('[aria-current]').forEach(x => x.removeAttribute('aria-current'));
    }
    const rn = renderNav;
    // เมนูย่อยพัง (เช่น เซิร์ฟเวอร์ตอบไม่ครบ) ต้องไม่ทำให้แถบเมนูทั้งแถบหยุดวาด (11 ธ.ค. 2569)
    window.renderNav = renderNav = function () { const r = rn.apply(this, arguments); try { decorate(); } catch (e) { console.warn('staff-request nav', e); } return r; };
    const ar = App.render;
    App.render = function () { if (location.hash.split('/')[0] !== '#req') SR.open = null; return ar.apply(this, arguments); };
    document.addEventListener('click', e => {
      const a = e.target.closest('#nav a.sr-main');
      if (a && (S.route && S.route.mod) === 'req') { e.preventDefault(); SR.open = a.getAttribute('aria-expanded') !== 'true'; decorate(); }
      if (e.target.closest('.sr-mnav a')) { const d = e.target.closest('.sr-mnav'); if (d) d.open = false; }
    });
    // ตัวเลขรออนุมัติบนเมนู: โหลดเมื่อเข้าสู่ระบบแล้ว และทุก 2 นาที
    let lastTok = '';
    setInterval(() => {
      if (tok() && tok() !== lastTok) { lastTok = tok(); refresh(); }
      // สิทธิ์ใหม่ "Staff Request Settings" ให้เลือกได้ในตำแหน่ง (HR › Positions) — ซิงก์สิทธิ์ตามตำแหน่งเขียนลงบัญชีให้เอง
      if (Array.isArray(S.permList) && S.permList.length && !S.permList.some(p => p[0] === 'reqadmin')) S.permList.push(['reqadmin', 'Staff Request Settings']);
    }, 1500);
    setInterval(() => { if (tok() && document.visibilityState === 'visible') loadMeta(true).then(() => { if (!(S.route && S.route.mod === 'req')) renderNav(S.route && S.route.mod); }); }, 120000);
  }

  // ================= แอปพนักงาน / ลงเวลา =================
  function clockSheet(redraw) {
    const box = document.getElementById('sr-clock');
    if (redraw && !box) return;
    const m = SR.meta;
    const html = `<div class="sr-clock-head"><h3>Staff Request</h3><button class="btn sm" data-a="srClose">ปิด</button></div>
      ${!m ? (SR.err ? `<p class="note bad">${e_(SR.err)}</p>` : '<p class="muted">กำลังโหลด…</p>') : newGrid() + '<h3 class="h3">My Requests</h3>' + listHTML('mine', { scope: 'mine' }, 'ยังไม่มีคำขอ')}`;
    if (box) { box.querySelector('.sr-clock-body').innerHTML = html; return; }
    const d = document.createElement('div'); d.id = 'sr-clock'; d.className = 'sr-clock'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Staff Request');
    d.innerHTML = `<div class="sr-clock-body">${html}</div>`;
    document.body.appendChild(d);
  }
  if (ONCLOCK) {
    Object.assign(ACTS, { srOpen: () => { SR.rows = {}; clockSheet(); loadMeta(true).then(() => clockSheet(true)); }, srClose: () => { const b = document.getElementById('sr-clock'); if (b) b.remove(); } });
    // ปุ่มแยกใต้แถบแท็บของฉัน (ไม่รวมกับแท็บที่ใช้ทุกวัน)
    const place = () => {
      const nav = document.querySelector('.clock-tabs');
      if (!nav || document.getElementById('sr-open')) return;
      nav.insertAdjacentHTML('afterend', `<button id="sr-open" class="btn sr-open" data-a="srOpen"><span><b>Staff Request</b><small>หนังสือรับรอง · แก้ข้อมูล · ย้ายสาขา · ลาออก · ขอสิทธิ์</small></span></button>`);
    };
    new MutationObserver(place).observe(document.body, { childList: true, subtree: true });
    document.addEventListener('click', async e => {
      const b = e.target.closest('[data-a^="sr"]'); if (!b) return;
      const [k, ...rest] = b.dataset.a.split(':'); const fn = ACTS[k]; if (!fn) return;
      e.preventDefault(); e.stopPropagation();
      try { await fn(rest.join(':'), b); } catch (er) { toast(er.message); }
    }, true);
  }

  // ---------- CSS (ไฟล์แยกตามกติกา: ไม่แก้ CSS ที่ใช้ร่วม) ----------
  if (!document.querySelector('link[href*="staff-request.css"]')) {
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'css/staff-request.css?v=1.0.0'; document.head.appendChild(l);
  }
})();
