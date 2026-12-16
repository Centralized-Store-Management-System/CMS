/* แอปติดตั้งจากเว็บ (PWA): เปิดเร็วจากไฟล์ที่จำไว้ในเครื่อง และได้เวอร์ชันใหม่ทันทีหลัง deploy
 * - ข้อมูลจากเซิร์ฟเวอร์ (Supabase), LINE, ฟอนต์: ไม่แตะ ไม่เก็บ (ข้อมูลสดเสมอ) */
const CACHE = 'amz-app-v6';   // v5: html ใช้ที่จำไว้ก่อน (เดิมรอเน็ตทุกครั้ง ทำให้แอปติดตั้งช้ากว่าเว็บ)
/* v4 (21 พ.ย. 2569 · Claude): แอปได้เวอร์ชันใหม่ทันทีหลัง deploy
 * - GitHub Pages ให้เบราว์เซอร์จำไฟล์ 10 นาที (max-age=600) → เดิมแอปเห็นหน้าเก่าได้นานสุด ~10 นาที
 * - หน้า html: ถามเซิร์ฟเวอร์ทุกครั้ง (cache:'no-cache' = เช็ค ETag ถ้าไม่เปลี่ยนได้ 304 เบามาก)
 * - js/css ที่มี ?v= (ชื่อเปลี่ยนทุกครั้งที่แก้): ใช้ที่จำไว้ทันที ไม่ต้องรอเน็ต → เปิดเร็วขึ้น · เก็บรุ่นล่าสุดรุ่นเดียว
 * - ไฟล์ ?v= ยังโหลดใหม่เบื้องหลังทุกครั้ง (กันลืมเปลี่ยนเลข) · ไฟล์อื่นของเว็บ: ถามเซิร์ฟเวอร์ก่อน (no-cache) เน็ตช้าเกิน 3 วิ/หลุด ใช้ที่จำไว้ */
self.addEventListener('install', e => { self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('amz-app-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
function putLatest(ca, req, res) {   // เก็บไฟล์ ?v= ใหม่ แล้วลบรุ่นเก่าของไฟล์เดียวกัน
  const u = new URL(req.url);
  return ca.keys().then(ks => Promise.all(ks.filter(k => { const x = new URL(k.url); return x.pathname === u.pathname && x.search !== u.search; }).map(k => ca.delete(k))))
    .then(() => ca.put(req, res));
}

// Web Push: handlers are deliberately separate from the existing offline/cache fetch strategy.
self.addEventListener('push', event => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; }
  catch (_) { data = { body: event.data ? event.data.text() : '' }; }
  const title = data.title || 'มีการแจ้งเตือนใหม่';
  const options = {
    body: data.body || 'เปิดระบบเพื่อดูรายละเอียด',
    icon: data.icon || './icons/app-192.png',
    badge: data.badge || './icons/app-192.png',
    tag: data.tag || ('cms-notify-' + (data.id || Date.now())),
    renotify: false,
    data: { url: data.url || './index.html#notifications' }
  };
  event.waitUntil(self.registration.showNotification(title, options));
});
self.addEventListener('notificationclick', event => {
  event.notification.close();
  const target = new URL((event.notification.data && event.notification.data.url) || './index.html#notifications', self.registration.scope);
  const scope = new URL(self.registration.scope);
  if (target.origin !== scope.origin || !target.pathname.startsWith(scope.pathname)) return;
  event.waitUntil((async () => {
    const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of clients) {
      if (client.url.startsWith(self.registration.scope) && 'focus' in client) {
        if ('navigate' in client) await client.navigate(target.href);
        await client.focus();
        return;
      }
    }
    await self.clients.openWindow(target.href);
  })());
});

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    // เดิม: ขอ html จากเน็ตก่อนทุกครั้ง (no-cache) แล้วใช้ที่จำไว้เฉพาะตอนเน็ตล่ม
    // → เปิดแอปที่ติดตั้งต้องรอเน็ตตอบ html ให้จบก่อนทุกครั้ง จึงช้ากว่าเปิดเป็นเว็บ
    //   ที่เบราว์เซอร์ใช้แคชของตัวเองได้ และยังช้าซ้ำเพราะ service worker ต้องบูตก่อนตอบ
    // ใหม่: ใช้ html ที่จำไว้ทันที แล้วโหลดรุ่นใหม่เบื้องหลัง (แบบเดียวกับไฟล์ที่มี ?v= ด้านล่าง)
    // ปลอดภัยเพราะไฟล์ js/css ผูกเลข ?v= อยู่แล้ว และ js/app-update.js คอยเทียบ ?v= กับ html ล่าสุด
    // แล้วขึ้นแถบ "มีเวอร์ชันใหม่ · แตะเพื่ออัปเดต" ให้เอง (ตรวจตอนกลับมาที่แอป และทุก 10 นาที)
    const key = url.pathname;
    e.respondWith(caches.open(CACHE).then(ca => ca.match(key).then(hit => {
      const net = fetch(new Request(req.url, { cache: 'no-cache', credentials: 'same-origin' }))
        .then(res => { if (res.ok) ca.put(key, res.clone()); return res; });
      if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
      return net.catch(() => ca.match(key.replace(/[^/]*$/, 'index.html')));
    })));
    return;
  }
  if (!/\.(js|css|png|svg|webmanifest|woff2?)$/.test(url.pathname) || url.pathname.endsWith('/sw.js')) return;
  if (/[?&]v=/.test(url.search)) {   // มีเลขเวอร์ชัน: ไฟล์นี้ไม่เปลี่ยนอีก ใช้ที่จำไว้ได้เลย
    // ใช้ที่จำไว้ทันที + โหลดใหม่เบื้องหลังเผื่อมีคนแก้ไฟล์แต่ลืมเปลี่ยน ?v= (ครั้งถัดไปได้ไฟล์ล่าสุด)
    e.respondWith(caches.open(CACHE).then(ca => ca.match(req).then(hit => {
      const net = fetch(req, { cache: 'no-cache' }).then(res => { if (res.ok) putLatest(ca, req, res.clone()); return res; });
      if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
      return net;
    })));
    return;
  }
  e.respondWith(caches.open(CACHE).then(ca => {
    const net = fetch(req, { cache: 'no-cache' }).then(res => { if (res.ok) ca.put(req, res.clone()); return res; });
    const slow = new Promise(r => setTimeout(r, 3000)).then(() => ca.match(req)).then(hit => hit || net);
    return Promise.race([net.catch(() => ca.match(req)), slow]).then(r => r || net);
  }));
});
