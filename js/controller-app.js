/* Finance Controller App / HR Controller App (16 ธ.ค. 2569 · เจ้าของร้าน)
 * หน้าเปิดแอป (finance-controller.html · hr-controller.html) — ติดตั้งแยกได้ มีชื่อ/ไอคอนของตัวเอง
 * เปิดแล้วไปหลังร้าน (index.html) = หน้าจอชุดเดียวกับที่ Owner ใช้ใน "จัดการร้าน" → แก้ที่เดียวไปถึงทุกแอป
 * ป้ายชื่อแอป + กันคนอื่นเข้า อยู่ที่ js/controller-portal.js (โหลดใน index.html) · สิทธิ์จริงตัดสินที่เซิร์ฟเวอร์ */
(function () {
  const app = document.body && document.body.dataset.ctrlApp;
  if (app !== 'fin' && app !== 'hr') return;
  try { sessionStorage.setItem('amz.ctrlApp', app); } catch (e) { /* โหมดส่วนตัว: ใช้พารามิเตอร์ใน URL แทน */ }
  location.replace('index.html?app=' + app + (location.hash || ''));
})();
