/* แจ้งเตือน (ประวัติในระบบ + Push บนหน้าจอล็อก) — 16 ธ.ค. 2569 (เจ้าของร้าน: ย้ายจากปุ่มกระดิ่งลอยที่บังเมนู มาไว้ที่การตั้งค่า)
 * - หลังร้าน / แอป Owner (จัดการร้าน): My Account › "แจ้งเตือนบนอุปกรณ์นี้" + จุดแดงที่ปุ่มบัญชีเมื่อมีรายการใหม่
 * - แอปลงเวลา (clock.html): ปุ่ม "การแจ้งเตือน" ใต้ปุ่ม Staff Request (อยู่ในหน้า ไม่ลอยทับ)
 * - เปิดจาก Push (#notifications) = เปิดรายการให้เลย
 * ข้อมูลผ่าน staff-request-api (session ของ CMS) · Push เปิดได้หลังผู้ใช้กดเองเท่านั้น */
(function () {
  'use strict';
  const API_URL = String(window.AMZ_API || '').replace(/\/backoffice[^/]*$/, '') + '/staff-request-api';
  const app = (document.body && document.body.dataset.app) || 'backoffice';
  if (app === 'owner') return;   // แอป Owner (ระบบ IT) ไม่มีงานอนุมัติ — Owner รับที่ "จัดการร้าน"
  const kind = app === 'staff' ? 'staff' : 'user';
  const ONCLOCK = app === 'staff';
  const st = { rows: [], unread: 0, busy: false };
  const tok = () => (typeof S !== 'undefined' && S ? String(S.token || '') : '');
  const say = m => { if (typeof toast === 'function') toast(m); };
  const h = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  async function call(action, body) {
    const r = await fetch(API_URL + '?action=' + encodeURIComponent(action), {
      method: 'POST', cache: 'no-store',
      headers: { 'content-type': 'application/json', 'x-cms-session': tok(), 'x-cms-kind': kind },
      body: JSON.stringify(body || {})
    });
    const d = await r.json().catch(() => ({ ok: false, error: 'อ่านคำตอบจากเซิร์ฟเวอร์ไม่ได้' }));
    if (!r.ok || !d.ok) throw new Error(d.error || ('HTTP ' + r.status));
    return d;
  }

  // ---------- สถานะ Push ของเครื่องนี้ ----------
  const supported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const ios = () => /iPhone|iPad|iPod/i.test(navigator.userAgent);
  const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  async function currentSub() {
    if (!supported()) return null;
    const reg = await navigator.serviceWorker.getRegistration();
    return reg ? reg.pushManager.getSubscription() : null;
  }
  function decodeKey(v) {
    const b = String(v || '').replace(/-/g, '+').replace(/_/g, '/');
    const raw = atob(b + '='.repeat((4 - b.length % 4) % 4));
    const out = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }
  async function pushState() {
    if (!supported()) return { code: 'unsupported', text: 'เครื่อง/เบราว์เซอร์นี้ไม่รองรับการแจ้งเตือนบนหน้าจอล็อก' };
    if (ios() && !standalone()) return { code: 'ios', text: 'iPhone/iPad: เพิ่มแอปลงหน้าจอโฮม (แชร์ › เพิ่มไปยังหน้าจอโฮม) แล้วเปิดจากไอคอนก่อน' };
    if (Notification.permission === 'denied') return { code: 'denied', text: 'เครื่องนี้ปิดการแจ้งเตือนของแอปไว้ — เปิดได้ที่การตั้งค่าของเครื่อง' };
    return (await currentSub()) && Notification.permission === 'granted' ? { code: 'on', text: 'เปิดอยู่ — ได้รับแจ้งเตือนแม้ล็อกจอ' } : { code: 'off', text: 'ยังไม่เปิดบนเครื่องนี้' };
  }
  async function enablePush() {
    if (Notification.permission === 'default') await Notification.requestPermission();
    if (Notification.permission !== 'granted') throw new Error('ยังไม่ได้อนุญาตการแจ้งเตือนบนเครื่องนี้');
    const cfg = await call('push-config', {});
    if (!cfg.enabled || !cfg.publicKey) throw new Error('เซิร์ฟเวอร์ยังไม่พร้อมส่งแจ้งเตือน');
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    // กุญแจเซิร์ฟเวอร์เปลี่ยน → สมัครใหม่
    if (sub && sub.options && sub.options.applicationServerKey) {
      const a = new Uint8Array(sub.options.applicationServerKey), b = decodeKey(cfg.publicKey);
      if (a.length !== b.length || a.some((x, i) => x !== b[i])) { await sub.unsubscribe(); sub = null; }
    }
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: decodeKey(cfg.publicKey) });
    await call('push-subscribe', { subscription: sub.toJSON(), appScope: app });
  }
  async function disablePush() {
    const sub = await currentSub();
    if (!sub) return;
    try { await call('push-unsubscribe', { endpoint: sub.endpoint }); } catch (_) { /* ปิดที่เครื่องต่อได้ */ }
    await sub.unsubscribe();
  }

  // ---------- ประวัติ ----------
  async function refresh() {
    if (!tok() || st.busy) return;
    st.busy = true;
    try {
      const d = await call('notifications-list', { limit: 30 });
      st.rows = Array.isArray(d.notifications) ? d.notifications : [];
      st.unread = Number(d.unread || 0);
      mark();
    } catch (_) { /* เงียบ: ไม่รบกวนหน้าหลัก */ } finally { st.busy = false; }
  }
  // จุดแดง: ปุ่มบัญชี (หลังร้าน) · ตัวเลขบนปุ่ม (แอปลงเวลา) — ไม่ลอยทับเมนู
  function mark() {
    const n = st.unread, t = n > 99 ? '99+' : String(n);
    const ub = document.querySelector('#userbox .userbtn');
    if (ub) { ub.classList.toggle('cn-has', n > 0); ub.setAttribute('data-cn', t); }
    const cb = document.querySelector('#cn-open .cn-count');
    if (cb) { cb.textContent = t; cb.hidden = !n; }
  }
  const when = v => { try { return new Date(v).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' }); } catch (_) { return ''; } };
  function listHtml() {
    if (!st.rows.length) return '<p class="cn-empty">ยังไม่มีการแจ้งเตือน</p>';
    return st.rows.map(r => `<button type="button" class="cn-row${r.read_at ? '' : ' unread'}" data-cn-id="${h(r.id)}" data-cn-href="${h(r.href || '')}">
      <b>${h(r.title || 'แจ้งเตือน')}</b><span>${h(r.body || '')}</span><small>${h(when(r.created_at))}</small></button>`).join('');
  }
  async function panelHtml() {
    const p = await pushState();
    const btn = p.code === 'on' ? '<button type="button" class="btn sm" data-cn="off">ปิดบนเครื่องนี้</button><button type="button" class="btn sm" data-cn="test">ทดสอบ</button>'
      : (p.code === 'off' ? '<button type="button" class="btn sm primary" data-cn="on">เปิดแจ้งเตือนบนเครื่องนี้</button>' : '');
    return `<div class="cn-panel">
      <div class="cn-push"><span class="cn-dot ${p.code === 'on' ? 'ok' : ''}"></span><span class="cn-ptext">${h(p.text)}</span><span class="cn-pbtn">${btn}</span></div>
      <p class="cn-help">${ONCLOCK ? 'แจ้งเมื่อคำขอของคุณได้รับอนุมัติ / ไม่อนุมัติ / ถูกส่งกลับ' : 'ผู้บริหาร: คำขอที่รอคุณอนุมัติ · พนักงาน: ผลการอนุมัติ และค่าใช้จ่ายที่เกินกำหนดเคลียร์ (7 วัน)'} · หน้าจอล็อกไม่แสดงชื่อ ยอดเงิน หรือเหตุผล</p>
      <div class="cn-head"><b>ล่าสุด</b>${st.unread ? '<button type="button" class="cn-link" data-cn="readall">อ่านทั้งหมด</button>' : ''}</div>
      <div class="cn-list">${listHtml()}</div></div>`;
  }
  async function paint(box) { await refresh(); box.innerHTML = await panelHtml(); }
  async function onClick(e, box) {
    const b = e.target.closest('[data-cn],[data-cn-id]'); if (!b || !box.contains(b)) return;
    e.preventDefault(); e.stopPropagation();
    try {
      if (b.dataset.cnId) {
        call('notifications-read', { id: b.dataset.cnId }).catch(() => {});
        const href = b.dataset.cnHref || '';
        const dest = href ? new URL(href, location.href) : null;
        if (dest && dest.origin === location.origin && !/#notifications$/.test(dest.hash)) {
          if (typeof closeSheet === 'function') closeSheet();
          location.href = dest.href;
        } else await paint(box);
        return;
      }
      b.disabled = true;
      const k = b.dataset.cn;
      if (k === 'on') { await enablePush(); say('เปิดแจ้งเตือนบนเครื่องนี้แล้ว'); }
      if (k === 'off') { await disablePush(); say('ปิดแจ้งเตือนบนเครื่องนี้แล้ว'); }
      if (k === 'test') { const r = await call('notifications-test', { appScope: app }); say(r.push && r.push.sent ? 'ส่งแล้ว ล็อกจอเพื่อดูได้' : 'ส่งไม่สำเร็จ ลองปิดแล้วเปิดใหม่'); }
      if (k === 'readall') await call('notifications-read', {});
      await paint(box);
    } catch (er) { say(er.message); b.disabled = false; }
  }
  function mount(box) { box.addEventListener('click', e => onClick(e, box)); return paint(box); }

  // ---------- หลังร้าน: My Account ----------
  if (!ONCLOCK && typeof window.openMyAccount === 'function') {
    const o0 = window.openMyAccount;
    window.openMyAccount = async function () {
      const r = await o0.apply(this, arguments);
      const sh = document.querySelector('.scrim .sheet');
      if (sh && !sh.querySelector('.cn-wrap')) {
        const at = [...sh.querySelectorAll('h3.h3')].find(x => /การแสดงผล/.test(x.textContent));
        const w = document.createElement('div'); w.className = 'cn-wrap';
        w.innerHTML = '<h3 class="h3" id="cn-h">แจ้งเตือนบนอุปกรณ์นี้</h3><div class="group pad cn-box"><p class="cn-empty">กำลังโหลด…</p></div>';
        if (at) at.before(w); else sh.appendChild(w);
        mount(w.querySelector('.cn-box'));
      }
      return r;
    };
    try { openMyAccount = window.openMyAccount; } catch (_) { /* ฟังก์ชันประกาศแบบ global */ }
  }
  function openList() {
    if (ONCLOCK) return openClock();
    if (typeof window.openMyAccount === 'function') window.openMyAccount().then(() => { const x = document.getElementById('cn-h'); if (x) x.scrollIntoView({ block: 'start' }); });
  }

  // ---------- แอปลงเวลา: ปุ่มในหน้า (ใต้ Staff Request) ----------
  function openClock() {
    if (typeof openSheet !== 'function') return;
    openSheet('<h3>การแจ้งเตือน</h3><div class="cn-box"><p class="cn-empty">กำลังโหลด…</p></div><div class="actions"><span class="grow"></span><button class="btn" data-cn-close>ปิด</button></div>');
    const sh = document.querySelector('.scrim .sheet');
    sh.querySelector('[data-cn-close]').addEventListener('click', () => closeSheet());
    mount(sh.querySelector('.cn-box'));
  }
  if (ONCLOCK) {
    const place = () => {
      if (!tok() || document.getElementById('cn-open')) return;
      const after = document.getElementById('sr-open') || document.querySelector('.clock-tabs');
      if (!after) return;
      after.insertAdjacentHTML('afterend', '<button type="button" id="cn-open" class="btn cn-open"><span><b>การแจ้งเตือน</b><small>ผลการอนุมัติ · เปิดแจ้งเตือนบนมือถือ</small></span><span class="cn-count" hidden>0</span></button>');
      document.getElementById('cn-open').addEventListener('click', openClock);
      refresh();
    };
    new MutationObserver(place).observe(document.body || document.documentElement, { childList: true, subtree: true });
  }

  // เปิดจาก Push
  function fromPush() {
    if (location.hash !== '#notifications') return;
    history.replaceState(null, '', location.pathname + location.search);
    const go = () => { if (tok()) openList(); else setTimeout(go, 800); };
    setTimeout(go, 600);
  }
  window.addEventListener('focus', refresh);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
  setInterval(() => { if (!document.hidden && tok()) refresh(); }, 60000);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { refresh(); fromPush(); }); else { refresh(); fromPush(); }
  window.CMSNotify = { refresh, open: openList };

  const css = document.createElement('style');
  css.textContent = [
    '.cn-panel{display:grid;gap:10px}',
    '.cn-push{display:flex;align-items:center;gap:8px;flex-wrap:wrap}',
    '.cn-dot{width:10px;height:10px;border-radius:50%;background:#c4ccc7;flex:none}.cn-dot.ok{background:#1f8a4c}',
    '.cn-ptext{flex:1;min-width:160px;font-size:14px}.cn-pbtn{display:flex;gap:6px}',
    '.cn-help{margin:0;font-size:12px;line-height:1.5;opacity:.75}',
    '.cn-head{display:flex;justify-content:space-between;align-items:center;font-size:14px}',
    '.cn-link{border:0;background:none;color:inherit;text-decoration:underline;cursor:pointer;font-size:13px}',
    '.cn-list{display:grid;gap:6px;max-height:340px;overflow:auto}',
    '.cn-row{display:grid;gap:2px;text-align:left;width:100%;padding:10px 12px;border:1px solid rgba(0,0,0,.08);border-radius:10px;background:transparent;color:inherit;cursor:pointer;font:inherit}',
    '.cn-row.unread{border-color:#1f8a4c;background:rgba(31,138,76,.07)}',
    '.cn-row b{font-size:14px}.cn-row span{font-size:13px;opacity:.85}.cn-row small{font-size:11px;opacity:.6}',
    '.cn-empty{margin:0;font-size:13px;opacity:.7}',
    '#userbox .userbtn{position:relative}',
    '#userbox .userbtn.cn-has::after{content:attr(data-cn);position:absolute;top:-4px;right:-4px;min-width:18px;height:18px;padding:0 4px;border-radius:9px;background:#C8402F;color:#fff;font:600 11px/18px sans-serif;text-align:center}',
    '.cn-open{display:flex;align-items:center;justify-content:space-between;width:100%;margin-top:8px;text-align:left}',
    '.cn-open span:first-child{display:grid}.cn-open small{opacity:.7;font-weight:400}',
    '.cn-count{min-width:22px;height:22px;padding:0 6px;border-radius:11px;background:#C8402F;color:#fff;font:600 12px/22px sans-serif;text-align:center}',
    '.cn-count[hidden]{display:none}'
  ].join('');
  document.head.appendChild(css);
})();
