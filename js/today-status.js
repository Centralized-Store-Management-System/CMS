/* สถานะ "วันนี้ของสาขา" ให้ตรงความจริง (เจ้าของร้านเจอ 10 ธ.ค. 2569) — wrap todayRoster() ไม่แก้ mod-dash.js
 * ปัญหาเดิม:
 *  1) เลยเวลาเลิกกะแล้วยังไม่ลงเวลา → ยังขึ้น "ยังไม่ลงเวลา" เหมือนคนที่แค่มาสาย  → ใหม่: "ไม่ลงเวลาทั้งกะ (ขาดงาน?)"
 *  2) ลงเวลาเข้าหลังเลิกกะ (เช่น กะ 08:30–17:30 ลงเข้า 18:26) → ขึ้น "สาย 596 นาที" และนับเป็น "มาแล้ว"
 *     → ใหม่: "ลงเวลาเข้าหลังเลิกกะ — ตรวจ/แก้เวลา" (ผิดปกติ) ไม่นับเป็นมาแล้ว (มักกดผิด: ตั้งใจลงเวลาออก หรือลืมลงตอนเช้า)
 *  3) เลยเวลาเลิกกะแล้วยังไม่ลงเวลาออก → ไม่เตือน → ใหม่: ต่อท้าย "ยังไม่ลงเวลาออก"
 *  4) ยังไม่มาระหว่างกะ → บอกว่าเลยเวลาเข้ามากี่นาที
 * r.k = in | late | wait | notyet | absent | odd | off  (mod-today ใช้ r.k นับหัวข้อ · ไม่มี r.k = ใช้ cls แบบเดิม)
 * กะข้ามคืน (เลิก < เข้า) นับเวลาเลิกเป็นวันถัดไป */
(function () {
  'use strict';
  if (typeof todayRoster !== 'function' || todayRoster.__status) return;
  const OUT_GRACE = 30;   // เลิกกะแล้วเกินกี่นาทีจึงเตือน "ยังไม่ลงเวลาออก"
  const tm = t => { const v = (typeof toMin === 'function' ? toMin : Calc.toMin)(t); return Number.isFinite(v) ? v : NaN; };
  const span = p => { const s = tm(p.start), e0 = tm(p.end); if (!Number.isFinite(s) || !Number.isFinite(e0)) return null; return { s, e: e0 <= s ? e0 + 1440 : e0 }; };
  const hm = m => m >= 60 ? `${Math.floor(m / 60)} ชม. ${m % 60 ? (m % 60) + ' นาที' : ''}`.trim() : `${m} นาที`;
  /** ตัดสินสถานะหนึ่งคน (export ไว้ให้ชุดทดสอบ) */
  function judge(r, nowMin, grace) {
    const p = r.p || {}, sp = span(p);
    if (!sp || p.off || !r.cls && !/ยังไม่/.test(r.st || '')) return r.cls === '' && p.off ? { ...r, k: 'off' } : r;   // หยุด / ลา / ไปช่วยสาขาอื่น — คงเดิม
    const a = r.a;
    if (a && a.inTime) {
      let inM = tm(a.inTime); if (sp.e > 1440 && inM < sp.s - 240) inM += 1440;
      if (inM >= sp.e) return { ...r, k: 'odd', cls: 'bad', st: `ลงเวลาเข้า ${a.inTime} หลังเลิกกะ — ตรวจ/แก้เวลา` };
      let st = r.st, k = Number(a.lateMin) > 0 ? 'late' : 'in';
      if (!a.outTime && nowMin > sp.e + OUT_GRACE) { st += ' · ยังไม่ลงเวลาออก'; return { ...r, k, cls: 'warn', st }; }
      return { ...r, k };
    }
    if (nowMin >= sp.e) return { ...r, k: 'absent', cls: 'bad', st: 'ไม่ลงเวลาทั้งกะ (ขาดงาน?)' };
    if (nowMin > sp.s + grace) return { ...r, k: 'notyet', cls: 'bad', st: `ยังไม่ลงเวลา · เลยเวลาเข้า ${hm(nowMin - sp.s)}` };
    return { ...r, k: 'wait' };
  }
  const tr0 = todayRoster;
  todayRoster = function () {
    const R = tr0.apply(this, arguments);
    try {
      const T = today(), now = new Date(), nowMin = now.getHours() * 60 + now.getMinutes(), grace = Number(S.settings.lateGrace) || 0;
      return R.map(r => judge({ ...r, a: S.t.attendance.find(x => x.empId === r.e.id && x.date === T && x.inTime) }, nowMin, grace));
    } catch (_) { return R; }
  };
  todayRoster.__status = 1; todayRoster.__exec = tr0.__exec;
  window.TodayStatus = { judge };
})();
