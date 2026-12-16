/* CMS Notification Center + Web Push registration.
 * In-app history uses the custom CMS session; Push is enabled only after an explicit user gesture. */
(function () {
  'use strict';
  const API_URL = String(window.AMZ_API || '').replace(/\/backoffice[^/]*$/, '') + '/staff-request-api';
  const app = (document.body && document.body.dataset.app) || 'backoffice';
  const kind = app === 'staff' ? 'staff' : 'user';
  const state = { rows: [], unread: 0, busy: false, open: false, timer: null };
  const token = function () { return typeof S !== 'undefined' && S ? String(S.token || '') : ''; };
  function node(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  function say(message) {
    if (typeof toast === 'function') toast(message);
    else {
      const t = document.getElementById('toast');
      if (t) { t.textContent = message; t.classList.add('show'); setTimeout(function () { t.classList.remove('show'); }, 2600); }
    }
  }
  async function call(action, body) {
    const response = await fetch(API_URL + '?action=' + encodeURIComponent(action), {
      method: 'POST', cache: 'no-store',
      headers: { 'content-type': 'application/json', 'x-cms-session': token(), 'x-cms-kind': kind },
      body: JSON.stringify(body || {})
    });
    const data = await response.json().catch(function () { return { ok: false, error: 'อ่านคำตอบจากเซิร์ฟเวอร์ไม่ได้' }; });
    if (!response.ok || !data.ok) throw new Error(data.error || ('HTTP ' + response.status));
    return data;
  }
  const root = node('div', 'cms-notify');
  root.hidden = !token();
  const toggle = node('button', 'cms-notify-toggle', '🔔');
  toggle.type = 'button';
  toggle.setAttribute('aria-label', 'เปิดศูนย์แจ้งเตือน');
  toggle.setAttribute('aria-expanded', 'false');
  const badge = node('span', 'cms-notify-badge', '0');
  toggle.appendChild(badge);
  const panel = node('section', 'cms-notify-panel');
  panel.hidden = true;
  panel.setAttribute('aria-label', 'ศูนย์แจ้งเตือน');
  const header = node('div', 'cms-notify-header');
  header.appendChild(node('strong', '', 'การแจ้งเตือน'));
  const headerActions = node('div', 'cms-notify-actions');
  const readAll = node('button', 'cms-notify-textbtn', 'อ่านทั้งหมด');
  const close = node('button', 'cms-notify-close', '×');
  readAll.type = close.type = 'button';
  headerActions.append(readAll, close);
  header.appendChild(headerActions);
  const list = node('div', 'cms-notify-list');
  const help = node('p', 'cms-notify-help', 'แจ้งเตือนในแอปและประวัติจะอัปเดตเมื่อมีรายการใหม่ ส่วนการแจ้งเตือนหน้าจอล็อกต้องเปิด Push บนอุปกรณ์นี้');
  const actions = node('div', 'cms-notify-footer');
  const enable = node('button', 'cms-notify-action primary', 'เปิด Push บนอุปกรณ์นี้');
  const test = node('button', 'cms-notify-action', 'ทดสอบแจ้งเตือน');
  enable.type = test.type = 'button';
  actions.append(enable, test);
  panel.append(header, list, help, actions);
  root.append(toggle, panel);
  document.addEventListener('DOMContentLoaded', function () { document.body.appendChild(root); });
  if (document.body) document.body.appendChild(root);

  function render() {
    badge.textContent = state.unread > 99 ? '99+' : String(state.unread);
    badge.hidden = !state.unread;
    toggle.classList.toggle('has-unread', state.unread > 0);
    list.replaceChildren();
    if (!state.rows.length) {
      list.appendChild(node('p', 'cms-notify-empty', 'ยังไม่มีการแจ้งเตือน'));
      return;
    }
    state.rows.forEach(function (item) {
      const row = node('button', 'cms-notify-row' + (item.read_at ? '' : ' unread'));
      row.type = 'button';
      const copy = node('span', 'cms-notify-copy');
      copy.appendChild(node('strong', '', item.title || 'แจ้งเตือน'));
      copy.appendChild(node('span', '', item.body || ''));
      copy.appendChild(node('small', '', item.created_at ? new Date(item.created_at).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' }) : ''));
      row.appendChild(copy);
      row.addEventListener('click', function () { openItem(item); });
      list.appendChild(row);
    });
  }
  async function refresh() {
    if (!token()) { root.hidden = true; return; }
    root.hidden = false;
    if (state.busy) return;
    state.busy = true;
    try {
      const data = await call('notifications-list', { limit: 30 });
      state.rows = Array.isArray(data.notifications) ? data.notifications : [];
      state.unread = Number(data.unread || 0);
      render();
    } catch (err) {
      if (state.open) say(err.message);
    } finally {
      state.busy = false;
    }
  }
  async function markRead(id) {
    await call('notifications-read', id ? { id: id } : {});
    await refresh();
  }
  async function openItem(item) {
    try { await markRead(item.id); } catch (_) {}
    const destination = new URL(item.href || './index.html#notifications', location.href);
    if (destination.origin === location.origin) location.href = destination.href;
  }
  function setOpen(open) {
    state.open = !!open;
    panel.hidden = !state.open;
    toggle.setAttribute('aria-expanded', String(state.open));
    if (state.open) refresh();
  }
  toggle.addEventListener('click', function () { setOpen(!state.open); });
  close.addEventListener('click', function () { setOpen(false); });
  readAll.addEventListener('click', async function () {
    try { await markRead(''); } catch (err) { say(err.message); }
  });
  function decodeKey(value) {
    const base64 = String(value || '').replace(/-/g, '+').replace(/_/g, '/');
    const raw = atob(base64 + '='.repeat((4 - base64.length % 4) % 4));
    const out = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }
  async function enablePush() {
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
      say('เบราว์เซอร์นี้ยังไม่รองรับ Web Push');
      return;
    }
    const ios = /iPhone|iPad|iPod/i.test(navigator.userAgent);
    const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
    if (ios && !standalone) {
      say('บน iPhone ต้องเพิ่มแอปลงหน้าจอโฮมและเปิดจากไอคอนก่อน');
      return;
    }
    if (Notification.permission === 'default') await Notification.requestPermission();
    if (Notification.permission !== 'granted') {
      say('ยังไม่ได้อนุญาตการแจ้งเตือนในอุปกรณ์');
      return;
    }
    const cfg = await call('push-config', {});
    if (!cfg.enabled || !cfg.publicKey) {
      say('ยังไม่ได้ตั้งค่า VAPID ฝั่งเซิร์ฟเวอร์ จึงยังเปิด Push ไม่ได้');
      return;
    }
    const registration = await navigator.serviceWorker.ready;
    let subscription = await registration.pushManager.getSubscription();
    if (!subscription) {
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: decodeKey(cfg.publicKey)
      });
    }
    await call('push-subscribe', { subscription: subscription.toJSON(), appScope: app });
    say('เปิด Push สำหรับอุปกรณ์นี้แล้ว');
  }
  enable.addEventListener('click', async function () {
    enable.disabled = true;
    try { await enablePush(); } catch (err) { say(err.message); }
    finally { enable.disabled = false; }
  });
  test.addEventListener('click', async function () {
    test.disabled = true;
    try {
      const result = await call('notifications-test', { appScope: app });
      await refresh();
      if (!result.push || !result.push.configured) say('บันทึกในศูนย์แจ้งเตือนแล้ว แต่ยังไม่ได้ตั้งค่า VAPID สำหรับ Push');
      else if (!result.push.subscriptions) say('บันทึกแล้ว แต่ยังไม่มีอุปกรณ์ที่เปิด Push');
      else say('ส่ง Push สำเร็จ ' + result.push.sent + ' อุปกรณ์ · ไม่สำเร็จ ' + result.push.failed);
    } catch (err) { say(err.message); }
    finally { test.disabled = false; }
  });
  window.addEventListener('focus', refresh);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) refresh(); });
  state.timer = setInterval(function () { if (!document.hidden && token()) refresh(); }, 15000);
  if (location.hash === '#notifications') setOpen(true);
  refresh();
  window.CMSNotify = { refresh: refresh, open: function () { setOpen(true); }, close: function () { setOpen(false); } };

  const style = node('style');
  style.textContent = [
    '.cms-notify{position:fixed;right:18px;bottom:calc(18px + env(safe-area-inset-bottom));z-index:9998;font-family:inherit}',
    '.cms-notify-toggle{position:relative;width:48px;height:48px;border:0;border-radius:50%;background:#1E4D38;color:#fff;box-shadow:0 4px 18px #0003;font-size:20px;cursor:pointer}',
    '.cms-notify-toggle.has-unread{box-shadow:0 0 0 4px #1e4d3822,0 4px 18px #0003}',
    '.cms-notify-badge{position:absolute;right:-4px;top:-4px;min-width:19px;height:19px;padding:0 4px;border-radius:12px;background:#d83c35;color:#fff;font:600 11px/19px sans-serif;text-align:center}',
    '.cms-notify-badge[hidden]{display:none}',
    '.cms-notify-panel{position:absolute;right:0;bottom:58px;width:min(380px,calc(100vw - 28px));max-height:min(620px,calc(100vh - 115px));display:flex;flex-direction:column;background:#fff;color:#25312b;border:1px solid #dce4de;border-radius:16px;box-shadow:0 12px 38px #0002;overflow:hidden}',
    '.cms-notify-panel[hidden]{display:none}',
    '.cms-notify-header{display:flex;align-items:center;justify-content:space-between;padding:14px 16px;border-bottom:1px solid #e7ece8}',
    '.cms-notify-actions{display:flex;align-items:center;gap:10px}',
    '.cms-notify-textbtn,.cms-notify-close{border:0;background:transparent;color:#38624c;cursor:pointer}',
    '.cms-notify-close{font-size:23px;line-height:1}',
    '.cms-notify-list{overflow:auto;min-height:80px}',
    '.cms-notify-row{display:block;width:100%;padding:12px 16px;border:0;border-bottom:1px solid #edf1ee;background:#fff;text-align:left;cursor:pointer}',
    '.cms-notify-row.unread{background:#f1f7f2}',
    '.cms-notify-copy{display:grid;gap:4px}',
    '.cms-notify-copy strong{font-size:14px}',
    '.cms-notify-copy span{font-size:13px;line-height:1.45;color:#536159}',
    '.cms-notify-copy small{font-size:11px;color:#829087}',
    '.cms-notify-help,.cms-notify-empty{margin:0;padding:12px 16px;font-size:12px;line-height:1.5;color:#68756d}',
    '.cms-notify-footer{display:flex;gap:8px;padding:12px 14px;border-top:1px solid #e7ece8}',
    '.cms-notify-action{flex:1;min-height:38px;border:1px solid #d7e0da;border-radius:9px;background:#fff;color:#28513d;font-size:12px;cursor:pointer}',
    '.cms-notify-action.primary{background:#1E4D38;color:#fff;border-color:#1E4D38}',
    '.cms-notify-action:disabled{opacity:.5;cursor:wait}',
    '@media(max-width:600px){.cms-notify{right:14px;bottom:calc(14px + env(safe-area-inset-bottom))}.cms-notify-panel{width:calc(100vw - 28px)}}'
  ].join('');
  document.head.appendChild(style);
})();