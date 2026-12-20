/* Finance & Accounting ในหน้าหลังร้าน (index.html) — ไฟล์แยก ไม่แก้ app.js (แทน finance-link.js เดิม)
 * - เมนูหลัก "Finance & Accounting" ในแถบซ้าย (กลุ่ม Finance) กดแล้วมีเมนูย่อยลงมา · มือถือ: เมนูย่อยอยู่บนสุดของหน้า
 * - แสดงผลในพื้นที่เดียวกับเมนูอื่น (#view) เส้นทาง #fin/<หน้า>  เช่น #fin/income, #fin/document/<id>
 * - หน้าต่างๆ มาจาก modules/finance/js/fin-*.js (โหลดเมื่อเปิดครั้งแรก) · CSS ครอบด้วย .fin-embed (css/fin-embed.css)
 * - แสดงเฉพาะผู้มีสิทธิ์ Finance: Owner ของ CMS มีสิทธิ์เสมอ · คนอื่นถาม finance-api?action=session ครั้งเดียวต่อการเข้าสู่ระบบ */
'use strict';
(function () {
  if (typeof defMod !== 'function' || typeof GROUPS === 'undefined' || typeof App !== 'object') return;
  const V = '1.9.41', BASE = 'modules/finance/';
  const API = 'https://ytxbnqosenolojifeikf.supabase.co/functions/v1/finance-api';
  const KEY = 'amz.fin.access', PERM = '__fin';
  if (typeof IC === 'object') IC.fin = '<path d="M4 19.5h16M6 16.5v-6M10 16.5v-9M14 16.5v-4M18 16.5v-7"/><path d="M5 7.5l4-3 4 2.5 6-3"/>';

  // ---------- เมนูย่อย ----------
  /* จัดหมวดใหม่ (12 ธ.ค. 2569 · เจ้าของร้าน: "จัดเป็นหมวดหมู่มากขึ้น") — งานประจำวันอยู่บนสุดเสมอ แล้วแยกตามงานบัญชี
   * ไอคอน/หน้าตาอยู่ใน modules/finance/css/fin-look.css (เฉพาะเมนู Finance + หน้า Finance ไม่แตะ UI หลัก) */
  const MENU = [
    ['', [['dashboard', 'ภาพรวม'], ['expflow', 'ค่าใช้จ่าย (เบิก–เคลียร์ · บิล)'], ['approvals', 'รออนุมัติ', 'approve']]],
    // รายรับ / ลูกหนี้ + รายจ่าย / เจ้าหนี้ ถอดจากเมนู (14 ธ.ค. 2569 · เจ้าของร้าน: ซ้ำกับค่าใช้จ่าย) — หน้ายังเปิดได้จากปุ่ม/ลิงก์
    ['รับ–จ่ายเงิน', [['payments', 'รับ–จ่ายเงิน'], ['statement', 'Statement ค่าใช้จ่าย'], ['partners', 'ฐานข้อมูล Vendor'], ['vendor-dash', 'Dashboard Vendor']]],
    ['ภาษี', [['vat', 'ภาษีซื้อ–ภาษีขาย (VAT)'], ['wht', 'ภาษีหัก ณ ที่จ่าย'], ['filings', 'แบบภาษี (ภ.พ.30 / ภ.ง.ด.)']]],
    ['บัญชี', [['journals', 'สมุดรายวัน'], ['paydocs', 'เอกสารประกอบเงินเดือน'], ['assets', 'สินทรัพย์ถาวร'], ['accounts', 'ผังบัญชี'], ['periods', 'รอบบัญชี']]],
    ['รายงาน', [['expcat', 'ค่าใช้จ่ายตามหมวด', 'write'], ['profit-loss', 'งบกำไรขาดทุน'], ['balance-sheet', 'งบแสดงฐานะการเงิน'], ['trial-balance', 'งบทดลอง'], ['ledger', 'บัญชีแยกประเภท'], ['aging', 'อายุลูกหนี้ / เจ้าหนี้'], ['export', 'Export ทุกสาขา']]],
    ['ตั้งค่า', [['company', 'ข้อมูลบริษัท'], ['users', 'ผู้ใช้งาน Finance', 'admin'], ['audit', 'ประวัติการทำรายการ', 'approve'], ['settings', 'ตั้งค่าระบบ', 'admin']]],
  ];
  // ไอคอนเส้น (24×24) ของแต่ละหน้า/หมวด
  const IP = {
    dashboard: 'M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z', expflow: 'M3 7h18v10H3zM12 9.5v5M9.5 12h5', approvals: 'M5 12.5l4 4L19 7',
    income: 'M12 19V6M6.5 11.5L12 6l5.5 5.5', expense: 'M12 5v13M6.5 12.5L12 18l5.5-5.5', payments: 'M3 6h18v12H3zM3 10h18M7 15h3',
    statement: 'M6 3h9l3 3v15H6zM9 10h6M9 14h6M9 18h4', expcat: 'M4 20V10M10 20V4M16 20v-7M22 20H2', assets: 'M4 20h16M6 20V10l6-5 6 5v10M10 20v-5h4v5', paydocs: 'M5 3h10l4 4v14H5zM8 11h8M8 15h5M15.5 17.5l1.5 1.5 3-3', 'vendor-dash': 'M4 20V10M10 20V4M16 20v-7M22 20H2M3 6l5-3 5 3 6-3', partners: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.5a3.5 3.5 0 0 1 0 6.5M18.5 14.5c1.8.9 3 2.9 3 5.5',
    vat: 'M5 19L19 5M7.5 9.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4M16.5 18.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4', wht: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6', filings: 'M6 3h12v18H6zM9 8h6M9 12h6M9 16h3',
    journals: 'M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11', accounts: 'M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01', periods: 'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5',
    'profit-loss': 'M4 19V11M10 19V5M16 19v-6M2 21h20', 'balance-sheet': 'M12 4v16M5 8h14M7 8l-3 6h6zM17 8l-3 6h6z', 'trial-balance': 'M4 5h16v14H4zM4 10h16M10 10v9',
    ledger: 'M6 3h12v18H6zM9 7h6M9 11h6M9 15h6', aging: 'M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18', export: 'M12 4v11M7 10l5 5 5-5M5 20h14',
    company: 'M4 21V5l8-2v18M12 9h8v12M8 8h.01M8 12h.01M8 16h.01M16 13h.01M16 17h.01', users: 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 21c0-4 3.6-7 8-7s8 3 8 7',
    audit: 'M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 8v4l3 2', settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1L7 17M17 7l2.1-2.1',
  };
  const GI = { 'รับ–จ่ายเงิน': 'payments', 'ภาษี': 'vat', 'บัญชี': 'journals', 'รายงาน': 'profit-loss', 'ตั้งค่า': 'settings' };
  const ico = k => IP[k] ? `<svg class="fin-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${IP[k]}"/></svg>` : '';
  // groups = ชื่อกลุ่มเมนูที่ผู้ใช้กางไว้ · ต้องเก็บใน ST ไม่ใช่อ่านจาก DOM
  // เพราะ renderNav() สร้างแถบ #nav ใหม่ทั้งแถบก่อน decorate() จะได้อ่าน กลุ่มจึงหุบเองทุกครั้งที่กด
  const ST = { page: 'dashboard', title: 'ภาพรวม', pending: 0, flow: 0, open: null, groups: [] };   // open: null = ตามหน้าปัจจุบัน
  const FINX = () => window.FIN;
  const canSee = need => !need || (FINX() && FINX().session ? FINX().can(need) : false);
  const canSeePage = key => {
    const role = FINX() && FINX().session && FINX().session.actor && FINX().session.actor.role;
    const pages = {
      manager: ['dashboard', 'expflow', 'statement', 'document', 'payments', 'verification', 'assets', 'asset'],   // Manager/Staff ใช้ ค่าใช้จ่าย (เบิก–เคลียร์) อย่างเดียว
      staff: ['expflow', 'statement', 'document', 'payments', 'verification'],
      viewer: ['expflow'],   // บทบาท Finance viewer ทั่วไป: ใช้เฉพาะเมนูเบิก–เคลียร์
      // verifier = Finance Controller (15 ธ.ค. 2569): เห็นทุกหน้าเหมือน Owner — ไม่จำกัดหน้า
    };
    // HR Controller (viewer + กลุ่มระบบ verifier) ดูภาพรวม + งบกำไรขาดทุนได้ (20 ธ.ค. 2569 · คู่กับ fin-core.js go() + finance-api/pnl-view.ts)
    if (role === 'viewer' && FINX().session.actor.cmsRole === 'verifier') pages.viewer = ['expflow', 'dashboard', 'profit-loss'];
    // Executive Access (17 ธ.ค. 2569): เมนูที่ Owner ปิดให้ Controller ไม่แสดง (js/exec-access.js · เซิร์ฟเวอร์ตรวจซ้ำ)
    if (window.EXEC_ACCESS && !window.EXEC_ACCESS.route('#fin/' + key)) return false;
    return !pages[role] || pages[role].includes(key);
  };
  const localHash = () => { const h = location.hash; return h.startsWith('#fin/') ? '#' + h.slice(5) : '#'; };
  const pageOf = () => (localHash().slice(1).split('/')[0] || 'dashboard');
  /* ตัวเลขบนเมนู ต้องขึ้นตั้งแต่ยังไม่เปิด Finance (เดิมนับเฉพาะหลังเปิดหน้า Finance ครั้งแรก → ผู้อนุมัติไม่เห็นว่ามีงานรอ)
   * ใช้งานเบิก–เคลียร์ที่กระดิ่ง (js/work-inbox.js) ถามไว้แล้ว · "รออนุมัติ" รวมการเคลียร์ค่าใช้จ่ายที่รอ Owner อนุมัติด้วย */
  const inbox = () => { try { return window.WorkInbox && WorkInbox.finItems ? WorkInbox.finItems() : []; } catch (_) { return []; } };
  function cnt(k) {
    const it = inbox();
    if (k === 'approvals') return (ST.got ? ST.pending : it.filter(x => x.stage === 'request_review').length) + it.filter(x => x.stage === 'clear_review').length;
    if (k === 'expflow') return Math.max(ST.flow, it.length);
    return 0;
  }
  function subLinks(cls) {
    const cur = ST.page;
    return MENU.map(([g, items]) => {
      const vis = items.filter(i => canSee(i[2]) && canSeePage(i[0]));
      if (!vis.length) return '';
      const links = vis.map(([k, label]) => {
        const c = cnt(k);
        const n = c ? `<b class="${cls}-n">${c > 99 ? '99+' : c}</b>` : '';
        return `<a href="#fin/${k}" data-fin-page="${k}"${k === cur ? ' aria-current="page"' : ''}>${ico(k)}<span class="fin-lbl">${esc(label)}</span>${n}</a>`;
      }).join('');
      if (!g) return `<div class="${cls}-top">${links}</div>`;
      // มือถือ: กางทุกหมวดเป็นแผงไอคอน (เลือกครั้งเดียวถึง) · PC: กางเฉพาะหมวดของหน้าปัจจุบัน/ที่ผู้ใช้กางไว้
      const active = cls === 'fin-mnav' || vis.some(i => i[0] === cur) || ST.groups.indexOf(g) >= 0;
      return `<details class="${cls}-group"${active ? ' open' : ''}><summary>${GI[g] ? ico(GI[g]) : ''}<span class="fin-lbl">${esc(g)}</span></summary><div class="${cls}-items">${links}</div></details>`;
    }).join('');
  }

  // ---------- สิทธิ์ ----------
  const tag = () => String(S.token || '').slice(-12);
  /* คำตอบ "ไม่มีสิทธิ์" จำไว้แค่ 2 นาที (เดิมจำทั้ง session) — Owner เพิ่งให้สิทธิ์ Finance (เช่น Final Verifier)
   * จะได้เห็นเมนูโดยไม่ต้องออกจากระบบ (กดลิงก์เข้า Finance อยู่ = ถามใหม่ทุก 15 วิ) · คำตอบ "มีสิทธิ์" จำทั้ง session เหมือนเดิม */
  const read = () => { try { const v = JSON.parse(sessionStorage.getItem(KEY) || 'null'); if (!v || v.t !== tag()) return null; if (!v.ok && !(Date.now() - (v.at || 0) < ((location.hash || '').startsWith('#fin') ? 15e3 : 120e3))) return null; return v.ok; } catch (_) { return null; } };
  const grant = () => { if (S.me && read() === true && !(S.me.perms || []).includes(PERM)) S.me.perms = (S.me.perms || []).concat(PERM); };
  let busy = false;
  async function check() {
    if (busy || !S.token || S.demo || !S.me || read() !== null) return;
    busy = true;
    try {
      const r = await fetch(API + '?action=session', { headers: { 'x-cms-session': S.token }, cache: 'no-store' });
      const j = await r.json().catch(() => ({}));
      if (r.status === 200 || r.status === 403) {   // 401/5xx = ยังไม่แน่ใจ ไว้ถามใหม่รอบหน้า
        sessionStorage.setItem(KEY, JSON.stringify({ t: tag(), ok: r.ok && !!j.ok, at: Date.now() }));
        if (r.ok && j.ok && S.me && S.me.role !== 'owner') { grant(); App.render(); }
        if (!(r.ok && j.ok) && window.FIN_HOLD_END) window.FIN_HOLD_END();   // ไม่มีสิทธิ์ Finance = แสดงหน้าปกติ ไม่ค้างวงหมุน
      }
    } catch (_) { /* ออฟไลน์: ลองใหม่ครั้งหน้า */ } finally { busy = false; }
  }

  // ---------- โหลดหน้า Finance (ครั้งแรกที่เปิด) ----------
  let ready = null;
  function load() {
    if (ready) return ready;
    if (!document.getElementById('fin-embed-css')) { const l = document.createElement('link'); l.id = 'fin-embed-css'; l.rel = 'stylesheet'; l.href = BASE + 'css/fin-embed.css?v=' + V; document.head.appendChild(l); }
    window.FIN_EMBED = {
      base: BASE, prefix: '#fin/',
      onNav(key, title) {
        ST.page = key || ST.page; ST.title = title || ''; decorate();
        const s = document.querySelector('.mhead[data-header="fin"] h1 small'); if (s) s.textContent = desc();
        const m = document.querySelector('.fin-mnav>summary span'); if (m) m.textContent = ST.title;
        document.querySelectorAll('.fin-mnav a[data-fin-page]').forEach(x => { if (x.dataset.finPage === ST.page) x.setAttribute('aria-current', 'page'); else x.removeAttribute('aria-current'); });
      },
      onBadge(n) { ST.pending = n || 0; ST.got = true; decorate(); },
      onFlowBadge(n) { ST.flow = n || 0; decorate(); },
    };
    // สาขา (Location) ของเอกสาร — ตัวช่วยที่ใช้ร่วมกันหลายหน้า ต้องมีก่อนหน้าย่อยถูกโหลด
    if (!window.finBranchOpts) { const b = document.createElement('script'); b.src = BASE + 'js/fin-branch.js?v=' + V; document.head.appendChild(b); }
    ready = new Promise((ok, no) => { const s = document.createElement('script'); s.src = BASE + 'js/fin-core.js?v=' + V; s.onload = ok; s.onerror = () => { ready = null; no(new Error('โหลด Finance ไม่สำเร็จ ตรวจสอบอินเทอร์เน็ตแล้วลองใหม่')); }; document.head.appendChild(s); });
    return ready;
  }
  // พื้นที่แสดงผลเก็บไว้ข้ามการวาดหน้าใหม่ (หน้าหลังร้านวาดใหม่เมื่อข้อมูลเปลี่ยน — ฟอร์มที่กรอกอยู่ต้องไม่หาย)
  const root = document.createElement('section');
  root.id = 'fmContent'; root.className = 'fin-content'; root.setAttribute('aria-live', 'polite');
  let shown = '';
  window.addEventListener('hashchange', () => { if (!location.hash.startsWith('#fin')) shown = ''; });
  function attach() {
    const slot = document.getElementById('finSlot');
    if (!slot) return;
    slot.replaceWith(root);
    const h = localHash();
    if (h === shown) return;   // หน้าเดิม (วาดใหม่เพราะข้อมูลหลังร้านเปลี่ยน) → คงของเดิมไว้
    shown = h;
    if (!root.childElementCount) root.innerHTML = '<div class="fm-panel fm-loading"><span class="fm-spin"></span>กำลังเปิด Finance…</div>';
    load().then(() => FINX().mount(h)).then(() => { if (!root.isConnected && shown === h) shown = ''; })
      .catch(e => { shown = ''; root.innerHTML = `<div class="fm-notice bad"><span>!</span><div><b>${esc(e.message)}</b></div></div>`; });
  }
  const desc = () => { const f = FINX(), co = f && f.session && f.session.company; return (ST.title ? ST.title + ' · ' : '') + (co ? (co.environment === 'production' ? 'ใช้งานจริง' : 'โหมดทดสอบ (UAT)') : 'การเงิน บัญชี และภาษี'); };
  function view() {
    ST.page = pageOf();
    queueMicrotask(attach);
    // มือถือ: หน้าหลังร้านวาดใหม่เมื่อข้อมูลเปลี่ยน → คงเมนูที่กาง/กลุ่มที่เปิดไว้ (ไม่หุบเองระหว่างใช้งาน)
    const old = document.querySelector('.fin-mnav');
    const keep = old ? [...old.querySelectorAll('.fin-mnav-group[open] > summary')].map(x => x.textContent) : [];
    let menu = subLinks('fin-mnav');
    keep.forEach(t => { menu = menu.replace(`<details class="fin-mnav-group"><summary>${esc(t)}</summary>`, `<details class="fin-mnav-group" open><summary>${esc(t)}</summary>`); });
    return `<div class="fin-embed fin-host"><details class="fin-mnav"${old && old.open ? ' open' : ''}><summary>เมนู Finance<span>${esc(ST.title || '')}</span></summary><nav aria-label="เมนู Finance">${menu}</nav></details><div id="finSlot"></div></div>`;
  }

  defMod({
    key: 'fin', mod: 'acct', label: 'Finance & Accounting', icon: 'fin', perm: [PERM], noBranch: true,
    get desc() { return desc(); },
    view, badge: () => Math.max(canSee('approve') ? cnt('approvals') : 0, cnt('expflow')),
    summary: () => 'รายรับ รายจ่าย ภาษี บัญชี รายงาน',
  });
  const at = Math.max(GROUPS.findIndex(g => g[0] === 'Order System'), GROUPS.findIndex(g => g[0] === 'Operations'));
  GROUPS.splice(at + 1, 0, ['Finance', ['fin']]);
  NAV_ORDER.splice(0, NAV_ORDER.length, ...GROUPS.flatMap(g => g[1]));

  // ---------- แถบซ้าย: เมนูย่อยใต้ Finance ----------
  // มือถือ: เมนูบนสุดวาดครั้งแรกก่อนรู้บทบาท (session ยังไม่มา) → รายการไม่ตรงกับ PC/iPad · วาดใหม่ทุกครั้งที่รู้สิทธิ์/ย้ายหน้า/ตัวเลขเปลี่ยน
  function mnav() {
    const nav = document.querySelector('.fin-mnav > nav');
    if (!nav) return;
    const kept = [...nav.querySelectorAll('.fin-mnav-group[open] > summary')].map(s => s.textContent);
    const html = subLinks('fin-mnav');
    if (nav.dataset.h === html && !kept.length) return;
    nav.innerHTML = html; nav.dataset.h = html;
    nav.querySelectorAll('.fin-mnav-group > summary').forEach(s => { if (kept.includes(s.textContent)) s.parentElement.open = true; });
  }
  function decorate() {
    mnav();
    const a = document.querySelector('#nav a[href="#fin"]');
    if (!a) return;
    let box = document.getElementById('finSubnav');
    const onFin = (S.route && S.route.mod) === 'fin';
    const open = ST.open === null ? onFin : ST.open;
    a.classList.add('fin-main'); a.setAttribute('aria-expanded', String(open));
    if (!open) { if (box) box.remove(); return; }
    if (!box) { box = document.createElement('div'); box.id = 'finSubnav'; box.className = 'fin-subnav'; a.after(box); }
    if (!onFin) ST.page = '';
    // คงกลุ่มเมนูที่ผู้ใช้กางไว้ (วาดเมนูย่อยใหม่แล้วกลุ่มไม่หุบเอง)
    const kept = [...box.querySelectorAll('details[open] > summary')].map(s => s.textContent);
    box.innerHTML = subLinks('fin-subnav');
    box.querySelectorAll('details > summary').forEach(s => { if (kept.includes(s.textContent)) s.parentElement.open = true; });
  }
  const r0 = renderNav;
  let fixing = false;
  window.renderNav = renderNav = function () {
    // คงตำแหน่งเลื่อนของแถบเมนูซ้าย — แถบถูกสร้างใหม่ทั้งแถบทุกครั้งที่เปลี่ยนหน้า + เมนูย่อย Finance กางแทรกเข้ามา
    // เจ้าของร้านแจ้ง (8 ธ.ค. 2569): กดจากเมนูอื่นเข้า Finance แล้วแถบเมนูเลื่อนกลับขึ้นบน ต้องเลื่อนหาใหม่
    const sc = ['.side', '#nav'].map(q => { const el = document.querySelector(q); return [el, el ? el.scrollTop : 0]; });
    const r = r0.apply(this, arguments);
    try { decorate(); check(); } catch (e) { console.warn('finance nav', e); }   // เมนูย่อย Finance พัง ต้องไม่หยุดแถบเมนูทั้งแถบ (11 ธ.ค. 2569)
    sc.forEach(([el, top]) => { if (el && el.isConnected && top && el.scrollTop !== top) el.scrollTop = top; });
    // เปิด/รีเฟรชที่ #fin: เลิกซ่อนเนื้อหาเมื่อวาด Finance แล้ว หรือรู้แล้วว่าไม่มีสิทธิ์ (js/fin-boot-hold.js · 20 ธ.ค. 2569)
    if (window.FIN_HOLD_END && ((S.route && S.route.mod === 'fin') || read() === false || location.hash.split('/')[0] !== '#fin')) window.FIN_HOLD_END();
    // เปิดลิงก์ #fin/… ตรงๆ แต่หน้าหลังร้านวาดหน้าอื่นไปก่อน (สิทธิ์/โมดูลยังไม่พร้อม) → วาดใหม่ครั้งเดียวเมื่อพร้อม
    if (!fixing && location.hash.split('/')[0] === '#fin' && S.route && S.route.mod !== 'fin' && typeof allowed === 'function' && allowed(modBy('fin'))) {
      fixing = true; setTimeout(() => { try { App.render(); } finally { fixing = false; } }, 0);
    }
    return r;
  };
  // ย้ายหน้าภายใน Finance (#fin/a → #fin/b): ไม่วาดหน้าหลังร้านใหม่ทั้งหน้า (แถบเมนู/หัวหน้า/พื้นที่แสดงผล)
  // เปลี่ยนเฉพาะเนื้อหา Finance — เหมือนเมนูอื่นที่กดแล้วหน้าไม่กระพริบ · การวาดใหม่เพราะข้อมูลเปลี่ยน (hash เดิม) ยังทำตามปกติ
  const isFin = h => h.split('/')[0] === '#fin';
  let lastHash = location.hash;
  const ar = App.render;
  App.render = function () {
    grant();
    const h = location.hash, prev = lastHash; lastHash = h;
    if (!isFin(h)) ST.open = null;
    const F = FINX();
    if (h !== prev && isFin(h) && isFin(prev) && S.route && S.route.mod === 'fin' && root.isConnected && F && F.session && typeof F.go === 'function') {
      ST.page = pageOf(); shown = localHash();
      decorate();
      const m = document.querySelector('.fin-mnav'); if (m) m.open = false;   // มือถือ: เลือกแล้วหุบเมนู
      F.go(shown);
      return;
    }
    return ar.apply(this, arguments);
  };
  /* จำกลุ่มเมนูที่กาง/หุบ — ใช้ capture เพื่ออ่านสถานะ "ก่อน" เบราว์เซอร์สลับ <details>
     ไม่งั้นกดแล้วกลุ่มย่อเองกลับไปทุกครั้งที่แถบเมนูถูกวาดใหม่ */
  document.addEventListener('click', e => {
    const s = e.target.closest('.fin-subnav-group > summary, .fin-mnav-group > summary');
    if (!s) return;
    if (s.parentElement.classList.contains('fin-mnav-group')) { e.preventDefault(); return; }   // มือถือ: หมวดเป็นหัวข้อของแผงไอคอน กางไว้เสมอ
    const g = s.textContent, willOpen = !s.parentElement.open;
    ST.groups = ST.groups.filter(x => x !== g);
    if (willOpen) ST.groups.push(g);
  }, true);

  document.addEventListener('click', e => {
    const a = e.target.closest('#nav a.fin-main');
    if (!a) return;
    if ((S.route && S.route.mod) === 'fin') {   // อยู่ใน Finance แล้ว: กดเมนูหลัก = ย่อ/ขยายเมนูย่อย
      e.preventDefault();
      ST.open = a.getAttribute('aria-expanded') !== 'true';
      decorate();
    }
  });

  // ข้อมูลหลังร้าน (JSONP) อาจมาถึงก่อนไฟล์นี้โหลดเสร็จ → หน้าแรกถูกวาดโดยยังไม่มี Finance (เปิดลิงก์ #fin/… แล้วไปค้างที่ Today) → วาดใหม่
  if (typeof S === 'object' && S.me && location.hash.split('/')[0] === '#fin' && (!S.route || S.route.mod !== 'fin')) setTimeout(() => App.render(), 0);

  // หน้าตาเมนู + หน้า Finance (ไฟล์แยก ครอบด้วย .fin-subnav / .fin-mnav / .fin-embed เท่านั้น ไม่แตะ UI หลัก)
  if (!document.getElementById('fin-look-css')) { const l = document.createElement('link'); l.id = 'fin-look-css'; l.rel = 'stylesheet'; l.href = BASE + 'css/fin-look.css?v=' + V; document.head.appendChild(l); }
  const css = document.createElement('style');
  css.textContent = [
    '.nav a.fin-main::after{content:"";margin-left:auto;width:7px;height:7px;border-right:2px solid var(--muted);border-bottom:2px solid var(--muted);transform:rotate(45deg);transition:transform .15s;flex:none}',
    '.nav a.fin-main[aria-expanded="true"]::after{transform:rotate(-135deg)}',
    '.nav a.fin-main .dot{margin-left:auto}.nav a.fin-main .dot+*{margin-left:8px}',
    '.fin-subnav{margin:2px 0 10px 26px;padding-left:10px;border-left:2px solid color-mix(in srgb,currentColor 22%,transparent);display:flex;flex-direction:column}',
    '.fin-subnav-group{margin:2px 0}.fin-subnav-group>summary{list-style:none;cursor:pointer;padding:7px 10px;border-radius:8px;font-size:13px;font-weight:600;display:flex;align-items:center;justify-content:space-between}.fin-subnav-group>summary::-webkit-details-marker{display:none}.fin-subnav-group>summary::after{content:"";width:6px;height:6px;border-right:1.5px solid currentColor;border-bottom:1.5px solid currentColor;transform:rotate(45deg);opacity:.65}.fin-subnav-group[open]>summary::after{transform:rotate(225deg)}.fin-subnav-group>summary:hover{background:color-mix(in srgb,currentColor 10%,transparent)}.fin-subnav-items{display:flex;flex-direction:column;padding-left:8px}',
    '.fin-mnav-group{margin:2px 0}.fin-mnav-group>summary{list-style:none;cursor:pointer;padding:10px;border-radius:9px;font-size:14px;font-weight:600;display:flex;justify-content:space-between;align-items:center}.fin-mnav-group>summary::-webkit-details-marker{display:none}.fin-mnav-group>summary::after{content:"";width:6px;height:6px;border-right:1.5px solid currentColor;border-bottom:1.5px solid currentColor;transform:rotate(45deg)}.fin-mnav-group[open]>summary::after{transform:rotate(225deg)}.fin-mnav-items{display:flex;flex-direction:column;padding-left:8px}',
    '.fin-subnav-h{display:block;margin:10px 0 3px 10px;font-size:11px;opacity:.6;letter-spacing:.3px}',
    '.side .nav .fin-subnav a{display:flex;align-items:center;gap:8px;min-height:0;margin:1px 0;padding:6px 10px;border-radius:8px;text-decoration:none;font-size:13px;font-weight:500}',
    '.side .nav .fin-subnav a:not([aria-current]):hover{background:color-mix(in srgb,currentColor 10%,transparent)}',
    '.side .nav .fin-subnav a[aria-current="page"]{background:color-mix(in srgb,currentColor 16%,transparent);font-weight:700}',
    '.fin-subnav-n,.fin-mnav-n{margin-left:auto;background:var(--bad);color:#fff;border-radius:999px;font-size:11px;padding:1px 7px;font-weight:700}',
    '.fin-mnav{margin:0 0 14px;border:1px solid var(--line);border-radius:14px;background:var(--surface)}',
    '.fin-mnav>summary{list-style:none;display:flex;align-items:center;gap:10px;padding:12px 14px;font-weight:600;cursor:pointer}',
    '.fin-mnav>summary::-webkit-details-marker{display:none}',
    '.fin-mnav>summary span{margin-left:auto;color:var(--muted);font-weight:500;font-size:13px}',
    '.fin-mnav>summary::after{content:"";width:7px;height:7px;border-right:2px solid var(--muted);border-bottom:2px solid var(--muted);transform:rotate(45deg);margin:0 2px 3px 0}',
    '.fin-mnav[open]>summary::after{transform:rotate(-135deg);margin:3px 2px 0 0}',
    '.fin-mnav>nav{display:flex;flex-direction:column;padding:0 8px 10px;border-top:1px solid var(--line)}',
    '.fin-mnav-h{margin:10px 8px 2px;font-size:11.5px;color:var(--muted)}',
    '.fin-mnav a{display:flex;align-items:center;padding:10px 10px;border-radius:10px;color:var(--ink);text-decoration:none;font-size:14.5px}',
    '.fin-mnav a[aria-current="page"]{background:color-mix(in srgb,var(--m-acct) 12%,var(--surface));color:var(--m-acct);font-weight:600}',
    '#fmContent.fm-busy>.fm-host:not([hidden]){opacity:.55;pointer-events:none;transition:opacity .12s}',
    /* แถบโหลดบาง ๆ ด้านบนระหว่างรอหน้าใหม่ (แทนการล้างจอเป็น "กำลังโหลด…") */
    '#fmContent{position:relative}#fmContent.fm-busy::before{content:"";position:sticky;top:0;display:block;height:3px;margin-bottom:-3px;z-index:5;background:linear-gradient(90deg,transparent,var(--green,#1F4E3D),transparent);background-size:40% 100%;background-repeat:no-repeat;animation:finbar 1s linear infinite}',
    '@keyframes finbar{from{background-position:-40% 0}to{background-position:140% 0}}',
    '@media (min-width:960px){.fin-mnav{display:none}}',
  ].join('\n');
  document.head.appendChild(css);
})();
