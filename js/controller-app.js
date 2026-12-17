/* Finance Controller App / HR Controller App (16–17 ธ.ค. 2569 · เจ้าของร้าน)
 * หน้าเปิดแอป (finance-controller.html · hr-controller.html) — ติดตั้งแยกได้ มีชื่อ/ไอคอน/manifest ของตัวเอง
 * - เปิดจากไอคอนแอปที่ติดตั้งแล้ว (standalone · ?src=app) → ไปหลังร้าน index.html?app=fin|hr ทันที
 *   = หน้าจอชุดเดียวกับที่ Owner ใช้ใน "จัดการร้าน" → แก้ที่เดียวไปถึงทุกแอป
 * - เปิดจากลิงก์ / QR ในเบราว์เซอร์ → หน้าติดตั้ง: ปุ่มติดตั้งแอป (manifest ของหน้านี้) · วิธีติดตั้งบน iPhone · เปิดใช้บนเว็บ · QR + ลิงก์
 *   (ต้องติดตั้งจากหน้านี้ ไม่ใช่หลังร้าน ไม่งั้นได้ไอคอน/ชื่อของแอปหลังร้านแทน)
 * ป้ายชื่อ + กันคนอื่นเข้า อยู่ที่ js/controller-portal.js (โหลดใน index.html) · สิทธิ์จริงตัดสินที่เซิร์ฟเวอร์ */
(function () {
  const app = document.body && document.body.dataset.ctrlApp;
  if (app !== 'fin' && app !== 'hr' && app !== 'staff') return;
  const NAME = app === 'fin' ? 'Finance Controller' : app === 'hr' ? 'HR Controller' : 'Staff Portal';   // staff = แอปพนักงานทุกตำแหน่ง (17 ธ.ค. 2569) → ลิงก์หลัก
  const go = () => {
    if (app === 'staff') return location.replace('index.html' + (location.hash || ''));   // ระบบพาไป Portal ของตำแหน่งเอง (controller-portal.js)
    try { sessionStorage.setItem('amz.ctrlApp', app); } catch (e) { /* โหมดส่วนตัว: ใช้พารามิเตอร์ใน URL แทน */ }
    location.replace('index.html?app=' + app + (location.hash || ''));
  };
  const q = new URLSearchParams(location.search);
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  if (standalone || q.get('src') === 'app' || q.get('open') === '1') return go();

  const here = location.origin + location.pathname;
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
  const inLine = /\bLine\//i.test(navigator.userAgent);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const st = document.createElement('style');
  st.textContent = `body{display:block!important;place-items:initial!important}
  .ca{max-width:440px;margin:0 auto;padding:28px 20px 40px;text-align:center}
  .ca img.ic{width:96px;height:96px;border-radius:22px;box-shadow:0 6px 20px rgba(0,0,0,.12)}
  .ca h1{font-size:22px;margin:14px 0 4px;color:#1d2b24}.ca .sub{color:#5b6b63;margin:0 0 20px;font-size:14px}
  .ca .b{display:block;width:100%;box-sizing:border-box;padding:13px;border-radius:12px;font-size:16px;font-weight:600;border:0;margin:0 0 10px;cursor:pointer;text-decoration:none}
  .ca .p{background:var(--c);color:#fff}.ca .s{background:#fff;color:var(--c);border:1.5px solid var(--c)}
  .ca .card{background:#fff;border-radius:14px;padding:16px;margin-top:16px;text-align:left;font-size:14px;color:#33413a;box-shadow:0 1px 3px rgba(0,0,0,.06)}
  .ca .card h3{margin:0 0 8px;font-size:15px}.ca ol{margin:0;padding-left:20px;line-height:1.7}
  .ca .qr{text-align:center}.ca .qr svg,.ca .qr img{width:180px;height:180px}
  .ca .url{word-break:break-all;font-size:12px;color:#5b6b63;margin:8px 0}
  .ca .hint{font-size:12px;color:#8a978f}`;
  document.head.appendChild(st);
  const color = getComputedStyle(document.body).color || '#1F4E8C';
  const iosSteps = '<ol><li>เปิดลิงก์นี้ใน <b>Safari</b></li><li>กดปุ่ม <b>แชร์</b> (สี่เหลี่ยมมีลูกศรขึ้น)</li><li>เลือก <b>“เพิ่มไปยังหน้าจอโฮม”</b> → <b>เพิ่ม</b></li><li>เปิดแอปจากไอคอน <b>' + esc(NAME) + '</b> บนหน้าจอโฮม</li></ol>';
  const andSteps = '<ol><li>เปิดลิงก์นี้ใน <b>Chrome</b></li><li>กดปุ่ม <b>ติดตั้งแอป</b> ด้านบน (หรือเมนู ⋮ → <b>ติดตั้งแอป / เพิ่มลงในหน้าจอหลัก</b>)</li><li>เปิดแอปจากไอคอน <b>' + esc(NAME) + '</b></li></ol>';
  const icon = (document.querySelector('link[rel="apple-touch-icon"]') || {}).href || '';
  document.body.innerHTML = `<div class="ca" style="--c:${esc(color)}">
    <img class="ic" src="${esc(icon)}" alt="">
    <h1>${esc(NAME)} App</h1>
    <p class="sub">${app === 'staff' ? 'แอปของพนักงานทุกตำแหน่ง · เข้าระบบแล้วไปหน้าของตำแหน่งตัวเอง' : 'แอปของ ' + esc(NAME) + ' · หน้าจอชุดเดียวกับ Owner (ไม่มีระบบ IT)'}</p>
    ${inLine ? '<div class="card"><b>เปิดใน LINE ติดตั้งไม่ได้</b><br>กด ⋯ มุมขวาบน → <b>เปิดในเบราว์เซอร์</b> แล้วติดตั้งจากที่นั่น</div>' : ''}
    <button class="b p" id="ca-install" hidden>📲 ติดตั้งแอปบนเครื่องนี้</button>
    <a class="b s" href="?open=1">เปิดใช้งานบนเว็บ</a>
    <div class="card"><h3>${ios ? 'ติดตั้งบน iPhone / iPad' : 'ติดตั้งบน Android / คอมพิวเตอร์'}</h3>${ios ? iosSteps : andSteps}</div>
    <div class="card"><h3>${ios ? 'Android / คอมพิวเตอร์' : 'iPhone / iPad'}</h3>${ios ? andSteps : iosSteps}</div>
    <div class="card qr"><h3 style="text-align:left">สแกนเพื่อติดตั้งบนมือถือ</h3><div id="ca-qr"></div>
      <div class="url">${esc(here)}</div><button class="b s" id="ca-copy" style="margin:0">คัดลอกลิงก์</button>
</div>
  </div>`;
  const ib = document.getElementById('ca-install');
  const showInstall = () => { ib.hidden = !(typeof PWA !== 'undefined' && PWA.prompt); };
  window.addEventListener('beforeinstallprompt', () => setTimeout(showInstall, 0));
  window.addEventListener('appinstalled', () => { ib.hidden = true; ib.insertAdjacentHTML('afterend', '<p class="hint">ติดตั้งแล้ว — เปิดจากไอคอนบนหน้าจอ</p>'); });
  setTimeout(showInstall, 300);
  ib.addEventListener('click', () => { if (typeof pwaInstall === 'function') pwaInstall(); });
  document.getElementById('ca-copy').addEventListener('click', e => {
    const b = e.currentTarget;
    (navigator.clipboard ? navigator.clipboard.writeText(here) : Promise.reject()).then(() => { b.textContent = 'คัดลอกแล้ว ✓'; }, () => { prompt('คัดลอกลิงก์', here); });
  });
  const s = document.createElement('script');
  s.src = 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js';
  s.onload = () => { try { const g = window.qrcode(0, 'M'); g.addData(here); g.make(); document.getElementById('ca-qr').innerHTML = g.createSvgTag({ cellSize: 5, margin: 2, scalable: true }); } catch (e) { /* */ } };
  document.head.appendChild(s);
})();
