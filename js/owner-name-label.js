/* ชื่อคนแทนคำว่า "Owner" ในขั้นตอนอนุมัติ (16 ธ.ค. 2569 · เจ้าของร้าน)
 * - ขอบเขต: Finance (#fin/… ยกเว้นหน้าตั้งค่า/สิทธิ์) · Staff Request (หลังร้าน + หน้าต่างในแอปลงเวลา)
 * - ชื่อมาจาก "ชื่อที่แสดงใน log" ของบัญชีหลัก (staff-request-api?action=owner-name) — เปลี่ยนชื่อเมื่อไหร่ หน้าจอตามเอง
 * - ไม่แตะ: ชื่อแอป/เมนู (Owner Portal) · หน้าตั้งค่าสิทธิ์ · ช่องกรอก/ตัวเลือก · ข้อมูลที่ส่งเซิร์ฟเวอร์ (เปลี่ยนเฉพาะตัวหนังสือบนจอ) */
(function () {
  'use strict';
  const API_URL = String(window.AMZ_API || '').replace(/\/backoffice[^/]*$/, '') + '/staff-request-api';
  const ONCLOCK = (document.body && document.body.dataset.app) === 'staff';
  const SKIP_FIN = /^#fin\/(settings|users|roles|permissions|company|admin)/;   // หน้าตั้งค่า: Owner = ชื่อบทบาท
  const RE = /\bOwner\b/g, HAS = /\bOwner\b/;   // HAS ไม่มี g (กัน lastIndex ค้าง)
  let name = '', asked = 0;
  const tok = () => (typeof S !== 'undefined' && S ? String(S.token || '') : '');

  async function load() {
    if (!tok() || Date.now() - asked < 300000) return;   // ถามใหม่ทุก 5 นาที (เปลี่ยนชื่อแล้วตามได้)
    asked = Date.now();
    try {
      const r = await fetch(API_URL + '?action=owner-name', { method: 'POST', cache: 'no-store',
        headers: { 'content-type': 'application/json', 'x-cms-session': tok(), 'x-cms-kind': ONCLOCK ? 'staff' : 'user' }, body: '{}' });
      const d = await r.json();
      const n = d && d.ok ? String(d.name || '').trim() : '';
      if (n && !/\bOwner\b/.test(n)) { const changed = n !== name; name = n; if (changed) sweep(); }
    } catch (_) { /* ใช้คำว่า Owner ต่อ */ }
  }
  // ส่วนที่ใช้: หน้า Finance / Staff Request ใน #view หรือหน้าต่าง Staff Request ของแอปลงเวลา
  function roots() {
    const out = [];
    const h = location.hash || '';
    const mod = typeof S !== 'undefined' && S && S.route ? S.route.mod : '';
    const v = document.getElementById('view');
    if (v && ((h.startsWith('#fin') && !SKIP_FIN.test(h)) || ((mod === 'req' || h.startsWith('#req')) && !/^#req\/flow/.test(h)))) out.push(v);   // Approval Flow = หน้าตั้งค่า (คงชื่อบทบาท)
    const sc = document.getElementById('sr-clock'); if (sc) out.push(sc);
    document.querySelectorAll('.scrim .sheet').forEach(x => { if (x.querySelector('.sr-chain, .sr-steps, [data-sr]')) out.push(x); });
    return out;
  }
  const skipEl = el => !el || el.closest('input, textarea, select, option, script, style, [contenteditable], [data-keep-owner], .perm-table, nav, #nav');
  function fix(root) {
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => (HAS.test(n.nodeValue) && !skipEl(n.parentElement)) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT });
    const list = []; let n; while ((n = w.nextNode())) list.push(n);
    list.forEach(t => { t.nodeValue = t.nodeValue.replace(RE, name); });
    root.querySelectorAll('[title*="Owner"], [aria-label*="Owner"]').forEach(el => { if (skipEl(el)) return; ['title', 'aria-label'].forEach(a => { const v = el.getAttribute(a); if (v) el.setAttribute(a, v.replace(RE, name)); }); });
  }
  let queued = false;
  function sweep() {
    if (!name || queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; roots().forEach(fix); });
  }
  new MutationObserver(() => { if (name) sweep(); else load(); }).observe(document.body || document.documentElement, { childList: true, subtree: true, characterData: true });
  window.addEventListener('hashchange', () => { load(); sweep(); });
  window.addEventListener('focus', load);
  setTimeout(load, 1500);
  window.OwnerNameLabel = { get: () => name, refresh: () => { asked = 0; return load(); } };
})();
