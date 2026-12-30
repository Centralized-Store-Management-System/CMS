/* CMS Connect Claude — กล่อง "รอคุณอยู่หน้าจอ" (30 ธ.ค. 2569 · Claude · รอบประจำวัน)
   เหตุ: งานบางชิ้น (เช่น เปลี่ยนฐานข้อมูล #330) ระบบความปลอดภัยให้คนกดยืนยันเอง รอบอัตโนมัติตอนเช้าไม่มีคนอยู่
         → ค้างเป็น "ติดขัด" หลายวัน และจมอยู่ในบันทึกรายวัน เจ้าของไม่เห็นว่าต้องทำอะไร
   ทำอะไร: ห่อ claPage() (ชั้นนอกสุด ต่อจาก owner-claude-group.js) — หางานของ Claude สถานะ blocked ในวันที่เปิดดู
           ที่ยังไม่มีรายการ "เสร็จ" ของงานเดียวกัน (ref เดียวกัน) ตามมา → กล่องสีส้มก่อน "บันทึกรายวัน"
           พร้อมข้อความที่ให้พิมพ์บอก Claude + ปุ่มคัดลอก · งานเดียวกันหลายบรรทัด = แสดงบรรทัดล่าสุดบรรทัดเดียว
           ไม่แตะปุ่มอนุมัติ / ข้อมูลในหน้า / การเรียกเซิร์ฟเวอร์ */
(function () {
  if (typeof claPage !== 'function') return;
  const base = claPage;
  const MARK = '<h3>บันทึกรายวัน</h3>';
  const key = x => (x.ref ? 'r:' + String(x.ref).replace(/^#/, '') : 't:' + x.title);
  const t = x => Date.parse(x.at) || 0;
  const e = s => (typeof esc === 'function' ? esc(s) : String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]));

  function blocked(items) {
    const list = (items || []).filter(x => x && x.source === 'claude');
    const done = {};
    list.forEach(x => { if (x.status === 'done' && x.ref) { const k = key(x); done[k] = Math.max(done[k] || 0, t(x)); } });
    const out = {};
    list.forEach(x => {
      if (x.status !== 'blocked') return;
      const k = key(x);
      if (done[k] && done[k] > t(x)) return;                 // ทำเสร็จทีหลังแล้ว
      if (!out[k] || t(x) > t(out[k])) out[k] = x;
    });
    return Object.values(out).sort((a, b) => t(b) - t(a));
  }
  function say(x) {
    const ref = x.ref ? String(x.ref).replace(/^#/, '') : '';
    return (/^\d+$/.test(ref) ? 'ขึ้นระบบงาน ' + ref : 'ทำงานที่ติดขัด') + ' — ' + String(x.title || '').replace(/^\[[^\]]*\]\s*/, '');
  }
  function card(list) {
    if (!list.length) return '';
    return `<div class="card cla-wait" style="border:1px solid #f0b429;background:#fffbeb"><h3>รอคุณอยู่หน้าจอ (${list.length})</h3>`
      + `<p class="muted" style="font-size:13px">งานเหล่านี้ระบบความปลอดภัยให้คนกดยืนยันเอง Claude ทำในรอบอัตโนมัติตอนเช้า (ไม่มีคนอยู่) ไม่ได้ · วิธีทำ: เปิดคุยกับ Claude ตอนที่คุณอยู่หน้าจอ คัดลอกข้อความด้านล่างไปพิมพ์ แล้วกด "ยืนยัน" เมื่อระบบถาม (ไม่ถึง 1 นาที)</p>`
      + `<ul class="cla-list">${list.map(x => `<li><time>${e(typeof claTime === 'function' ? claTime(x.at) : '')}</time><div><div class="t">${e(x.title)}</div>`
        + (x.detail ? `<div class="d">${e(x.detail)}</div>` : '')
        + `<div class="cla-act"><code class="cla-say">${e(say(x))}</code> <button class="btn sm" data-cla-copy="${e(say(x))}">คัดลอกข้อความ</button></div></div></li>`).join('')}</ul></div>`;
  }

  claPage = function () {
    const d = (typeof CLA === 'object' && CLA) ? CLA.data : null;
    const html = base();
    if (!d || !Array.isArray(d.items)) return html;
    const c = card(blocked(d.items));
    if (!c) return html;
    const i = html.indexOf(MARK);
    return i < 0 ? html : html.slice(0, i) + c + html.slice(i);
  };

  // ปุ่มคัดลอก (ผูกครั้งเดียวที่ document · ไม่แก้ claWire)
  document.addEventListener('click', ev => {
    const b = ev.target && ev.target.closest && ev.target.closest('[data-cla-copy]');
    if (!b) return;
    const txt = b.getAttribute('data-cla-copy');
    const done = () => { b.textContent = 'คัดลอกแล้ว ✓'; };
    try { navigator.clipboard.writeText(txt).then(done, () => prompt('คัดลอกข้อความนี้', txt)); }
    catch (_) { prompt('คัดลอกข้อความนี้', txt); }
  });
  window.OC_CLAUDE_BLOCKED = { blocked: blocked, say: say, version: '1.0.0' };
})();
