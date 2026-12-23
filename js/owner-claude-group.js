/* CMS Connect Claude — รวมรายการ "ฐานข้อมูล (จดอัตโนมัติ)" ที่เกิดพร้อมกันเป็นบรรทัดเดียว
   (23 ธ.ค. 2569 · Claude · รอบประจำวัน)
   เหตุ: การเปลี่ยนฐานข้อมูล 1 ครั้งจดได้ 5–10 บรรทัด (CREATE TABLE · REVOKE · CREATE INDEX …) เวลาเดียวกันทุกบรรทัด
         ทำให้บันทึกรายวันยาว งานของ Claude ที่เจ้าของต้องอ่านจมอยู่ข้างล่าง
   ทำอะไร: ห่อ claPage() ของ owner-claude.js — ก่อนวาด รวมรายการ source 'ddl' ที่ติดกันและเวลา (at) ตรงกันทุกตัวอักษร
           (= ชุดคำสั่งเดียวกันในฐานข้อมูล) เป็นรายการเดียว · ข้อมูลจริงในหน้าไม่เปลี่ยน (คืนค่าหลังวาด)
           ไม่แตะรายการของ Claude / Owner / ปุ่มอนุมัติ · ทำขณะปิด (while_off) ของตัวใดตัวหนึ่ง = ทั้งกลุ่มขึ้นเตือน */
(function () {
  if (typeof claPage !== 'function') return;
  const base = claPage;
  const PREFIX = 'เปลี่ยนโครงสร้างฐานข้อมูล: ';
  const BARE = /^[A-Z ]+$/;           // detail ที่เป็นแค่ชนิด (TABLE · FUNCTION) ไม่ใช่ชื่อจริง

  function merge(run) {
    if (run.length < 2) return run[0];
    const cmds = [], names = [];
    run.forEach(x => {
      String(x.title || '').replace(PREFIX, '').split(',').map(s => s.trim()).filter(Boolean).forEach(c => { if (!cmds.includes(c)) cmds.push(c); });
      String(x.detail || '').split('·').map(s => s.trim()).filter(s => s && !BARE.test(s)).forEach(n => { if (!names.includes(n)) names.push(n); });
    });
    const first = run[0];
    return Object.assign({}, first, {
      title: 'เปลี่ยนโครงสร้างฐานข้อมูล ' + run.length + ' คำสั่ง (ชุดเดียวกัน)',
      detail: (names.length ? 'ที่เปลี่ยน: ' + names.join(' · ') + '\n' : '') + 'คำสั่ง: ' + cmds.join(' · '),
      while_off: run.some(x => x.while_off),
      status: run.every(x => x.status === 'done') ? 'done' : (run.find(x => x.status !== 'done') || first).status,
      grouped: run.length
    });
  }

  function group(items) {
    const out = []; let run = [];
    const flush = () => { if (run.length) out.push(merge(run)); run = []; };
    (items || []).forEach(x => {
      if (x && x.source === 'ddl') {
        if (run.length && run[0].at !== x.at) flush();
        run.push(x);
      } else { flush(); out.push(x); }
    });
    flush();
    return out;
  }

  claPage = function () {
    const d = (typeof CLA === 'object' && CLA) ? CLA.data : null;
    if (!d || !Array.isArray(d.items)) return base();
    const raw = d.items;
    d.items = group(raw);
    try { return base(); } finally { d.items = raw; }
  };
  window.OC_CLAUDE_GROUP = { group: group, version: '1.0.0' };
})();
