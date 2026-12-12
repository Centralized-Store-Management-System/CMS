/* ฐานข้อมูลเต็มชั่วคราว → ลองใหม่อัตโนมัติ (12 ธ.ค. 2569)
 * อาการ: หน้า Staff Request ขึ้น "remaining connection slots are reserved for roles with the SUPERUSER attribute"
 *   = ช่องเชื่อมต่อฐานข้อมูลเต็มช่วงสั้นๆ (คนใช้พร้อมกันหลายหน้า) หายเองในไม่กี่วินาที
 * ทำ: ห่อ window.fetch เฉพาะที่อยู่ Edge Function (/functions/v1/) — ถ้าตอบ error แบบ "ฐานข้อมูลเต็ม"
 *   รอแล้วส่งซ้ำ (สูงสุด 3 ครั้ง 0.8/1.6/2.4 วิ) · ยังไม่ได้ → แปลข้อความเป็นภาษาไทย
 * ไม่ยุ่งกับคำขออื่น / body ที่ส่งซ้ำไม่ได้ (stream) */
(function () {
  'use strict';
  if (window.__dbBusyRetry || typeof window.fetch !== 'function') return;
  window.__dbBusyRetry = 1;
  const BUSY = /remaining connection slots|too many clients|too_many_connections|53300|sorry, too many/i;
  const MSG = 'ระบบมีผู้ใช้พร้อมกันจำนวนมาก กรุณาลองใหม่อีกครั้งในไม่กี่วินาที';
  const TRIES = 3;
  const of = window.fetch.bind(window);
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const urlOf = i => (typeof i === 'string' ? i : (i && i.url) || String(i || ''));
  // ส่งซ้ำได้เฉพาะคำขอที่เป็นที่อยู่ + body แบบข้อความ/ฟอร์ม/ไฟล์ (stream อ่านได้ครั้งเดียว)
  const replayable = (i, o) => (typeof i === 'string' || i instanceof URL)
    && !(o && o.body && typeof ReadableStream !== 'undefined' && o.body instanceof ReadableStream);
  async function busy(res) {
    if (!res || res.status < 500) return false;   // error ฐานข้อมูลตอบเป็น 5xx เสมอ — คำตอบปกติไม่ต้องอ่านซ้ำ
    try {
      const t = await res.clone().text();
      return t.length < 4000 && BUSY.test(t);
    } catch (_) { return false; }
  }
  function friendly() {
    // ตอบกลับแบบเดิม (JSON ok:false) แต่ข้อความเป็นภาษาไทย
    return new Response(JSON.stringify({ ok: false, error: MSG, busy: true }), { status: 503, headers: { 'content-type': 'application/json' } });
  }
  window.fetch = async function (input, init) {
    const u = urlOf(input);
    if (!/\/functions\/v1\//.test(u) || !replayable(input, init)) return of(input, init);
    let res = await of(input, init);
    for (let k = 1; k <= TRIES && await busy(res); k++) {
      await wait(800 * k);
      res = await of(input, init);
    }
    return (await busy(res)) ? friendly() : res;
  };
  window.DbBusyRetry = { BUSY, MSG, TRIES };
})();
