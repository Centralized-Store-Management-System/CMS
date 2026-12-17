/* Owner App › Setup › App Downloads (17 ธ.ค. 2569 · เจ้าของร้าน): ลิงก์ + QR ติดตั้งแอป อยู่ในระบบ IT (เดิมหน้าสาธารณะ apps.html)
 * Owner เท่านั้น (OC_OWNER_ONLY ใน owner.js) · ทุกแอปมีลิงก์ให้คัดลอก/ส่งต่อ + QR ให้สแกน
 * หน้าติดตั้งของแต่ละแอปยังเปิดได้ (คนที่ได้ลิงก์ต้องเปิดเพื่อติดตั้ง) · ใช้งานจริงได้ตามบัญชีของตำแหน่งนั้น */
'use strict';
const OAPP = {
  list: [
    { page: 'index.html', name: 'ลิงก์หลัก (เว็บ)', desc: 'ทุกตำแหน่งใช้ลิงก์เดียว เข้าระบบแล้วไปหน้าของตำแหน่งตัวเอง', icon: 'icons/app-192.png', c: '#1E4D38' },
    { page: 'staff-portal.html', name: 'Staff Portal App', desc: 'แอปติดตั้งของพนักงาน (Staff · Manager) · ใช้ลิงก์หลักเดียวกัน', icon: 'icons/app-192.png', c: '#1E4D38' },
    { page: 'finance-controller.html', name: 'Finance Controller App', desc: 'แอปของ Finance Controller · หน้าจอชุดเดียวกับ Owner', icon: 'icons/ctrl-fin-192.png', c: '#1F4E8C' },
    { page: 'hr-controller.html', name: 'HR Controller App', desc: 'แอปของ HR Controller · หน้าจอชุดเดียวกับ Owner', icon: 'icons/ctrl-hr-192.png', c: '#7A2E5C' },
  ],
};
function oappBase() { return location.href.replace(/[^/]*([?#].*)?$/, ''); }
function oappPage() {
  const base = oappBase();
  return `<div class="oc-card"><h2>App Downloads</h2>
    <p class="muted">ลิงก์ + QR ติดตั้งแอป — กดคัดลอกแล้วส่งทาง LINE / อีเมล หรือให้สแกน QR · iPhone เปิดใน Safari → แชร์ → เพิ่มไปยังหน้าจอโฮม · Android เปิดใน Chrome → ติดตั้งแอป</p>
    <style>.oapp-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:14px;margin-top:12px}
      .oapp{border:1px solid #e3ece7;border-top:4px solid var(--c);border-radius:16px;padding:16px;background:#fff;text-align:center}
      .oapp img.ic{width:56px;height:56px;border-radius:14px}.oapp h3{margin:8px 0 2px;font-size:16px}.oapp p{margin:0 0 8px;font-size:12.5px;color:#5b6b63;min-height:34px}
      .oapp .qr svg{width:150px;height:150px}.oapp input{width:100%;box-sizing:border-box;font-size:12px;padding:8px;border:1px solid #d9e6df;border-radius:8px;margin:8px 0;text-align:center}
      .oapp .row{display:flex;gap:6px}.oapp .row .btn{flex:1}</style>
    <div class="oapp-g">${OAPP.list.map((a, i) => {
      const url = base + a.page;
      return `<div class="oapp" style="--c:${a.c}"><img class="ic" src="${esc(a.icon)}" alt=""><h3>${esc(a.name)}</h3><p>${esc(a.desc)}</p>
        <div class="qr" id="oapp-qr${i}"></div><input readonly value="${esc(url)}" data-oapp-url aria-label="ลิงก์ ${esc(a.name)}">
        <div class="row"><button class="btn" type="button" data-oapp-copy="${esc(url)}">คัดลอกลิงก์</button>${navigator.share ? `<button class="btn" type="button" data-oapp-share="${i}">ส่งต่อ</button>` : ''}<a class="btn" href="${esc(a.page)}" target="_blank" rel="noopener">เปิด</a></div></div>`;
    }).join('')}</div></div>`;
}
function oappQr() {
  const draw = () => OAPP.list.forEach((a, i) => {
    const el = document.getElementById('oapp-qr' + i); if (!el || !window.qrcode) return;
    try { const g = window.qrcode(0, 'M'); g.addData(oappBase() + a.page); g.make(); el.innerHTML = g.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); } catch (e) { /* */ }
  });
  if (window.qrcode) return draw();
  const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js'; s.onload = draw; document.head.appendChild(s);
}
async function ocAppsLoad() { ocMain(oappPage()); oappQr(); }
document.addEventListener('click', e => {
  const c = e.target.closest && e.target.closest('[data-oapp-copy]');
  if (c) {
    const u = c.dataset.oappCopy;
    (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(() => { c.textContent = 'คัดลอกแล้ว ✓'; setTimeout(() => { c.textContent = 'คัดลอกลิงก์'; }, 2000); },
      () => { const inp = c.closest('.oapp').querySelector('[data-oapp-url]'); if (inp) { inp.select(); document.execCommand && document.execCommand('copy'); } });
    return;
  }
  const s = e.target.closest && e.target.closest('[data-oapp-share]');
  if (s) { const a = OAPP.list[+s.dataset.oappShare]; navigator.share({ title: a.name, text: a.name + ' — ติดตั้ง/เข้าใช้งาน', url: oappBase() + a.page }).catch(() => {}); }
  const inp = e.target.closest && e.target.closest('[data-oapp-url]'); if (inp) inp.select();
});
