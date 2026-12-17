/* หน้า apps.html — ลิงก์ + QR ติดตั้งแอปทุกตัว (17 ธ.ค. 2569 · เจ้าของร้าน)
 * แต่ละแอปมีหน้าเปิดของตัวเอง (manifest/ไอคอนแยก) → ติดตั้งจากหน้านั้นจึงได้แอปที่ถูกตัว
 * QR = ลิงก์เต็มของหน้าเปิดแอป (สร้างที่เครื่อง ไม่ส่งข้อมูลออก)
 * ไม่มี Owner App ในหน้านี้ (เจ้าของร้าน 17 ธ.ค. 2569: ซ่อน ไม่แจก) — owner.html ยังใช้ได้ · Owner ใช้ลิงก์หลักแล้วเลือกจัดการร้าน/ระบบ IT */
(function () {
  const APPS = [
    { page: 'finance-controller.html', name: 'Finance Controller App', desc: 'งานการเงินและบัญชี · หน้าจอชุดเดียวกับ Owner', icon: 'icons/ctrl-fin-192.png', c: '#1F4E8C' },
    { page: 'hr-controller.html', name: 'HR Controller App', desc: 'งานบุคคล · หน้าจอชุดเดียวกับ Owner', icon: 'icons/ctrl-hr-192.png', c: '#7A2E5C' },
    { page: 'clock.html', name: 'แอปพนักงาน', desc: 'ลงเวลา · ลา · OT · Staff Request', icon: 'icons/clock-192.png', c: '#1E4D38' },
  ];
  const base = location.href.replace(/[^/]*([?#].*)?$/, '');
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const box = document.getElementById('apps');
  box.innerHTML = APPS.map((a, i) => {
    const url = base + a.page;
    return `<div class="app" style="--c:${a.c}"><img class="ic" src="${esc(a.icon)}" alt=""><h2>${esc(a.name)}</h2><p>${esc(a.desc)}</p>
      <div class="qr" id="qr${i}"></div><div class="url">${esc(url)}</div>
      <a class="b p" href="${esc(a.page)}">เปิด / ติดตั้ง</a><button class="b s" data-copy="${esc(url)}">คัดลอกลิงก์</button></div>`;
  }).join('');
  box.addEventListener('click', e => {
    const b = e.target.closest('[data-copy]'); if (!b) return;
    const u = b.dataset.copy;
    (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(() => { b.textContent = 'คัดลอกแล้ว ✓'; }, () => { prompt('คัดลอกลิงก์', u); });
  });
  const s = document.createElement('script');
  s.src = 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js';
  s.onload = () => APPS.forEach((a, i) => {
    try { const g = window.qrcode(0, 'M'); g.addData(base + a.page); g.make(); document.getElementById('qr' + i).innerHTML = g.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); } catch (e) { /* */ }
  });
  document.head.appendChild(s);
})();
