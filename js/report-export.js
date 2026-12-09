/* ดาวน์โหลดรายงานรายเดือน: Excel (แยกแผ่นงาน) + PDF แบบเอกสารทางการ
 * หน้า: เวลาทำงาน › Attendance · สต็อก › Movements · บัญชี › Daily Sales · บัญชี › Expenses
 * - ใช้ข้อมูลชุดเดียวกับที่หน้านั้นแสดง (ตัวกรองสาขา / กลุ่มพนักงาน / ตัวกรองบนหน้า เหมือนกันทุกตัว)
 *   ห้ามดึงข้อมูลกว้างกว่าที่หน้าแสดง — คนที่เห็นแค่สาขาตัวเองต้องได้ไฟล์แค่สาขาตัวเอง
 * - เดือนที่ล็อกแล้ว (Data Lock) ก็ดาวน์โหลดได้ตามปกติ ในเอกสารระบุสถานะล็อกไว้ให้
 * - อ่านอย่างเดียว ไม่บันทึกอะไร · ไฟล์ใหม่ ไม่แก้ mod-*.js (ต่อปุ่มหลัง App.render แบบเดียวกับ schedprint.js) */
'use strict';
(function () {
  if (typeof App !== 'object' || typeof S !== 'object') return;
  const EXCEL_URL = 'https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.4.0/exceljs.min.js';
  const GREEN = '1F4E3D', SOFT = 'E8F0EA', LINE = 'B7C4BC';

  /* ---------- ตัวช่วย ---------- */
  const n2 = v => Math.round(num(v) * 100) / 100;
  const money = v => num(v).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const intf = v => Math.round(num(v)).toLocaleString('th-TH');
  const hrs = min => Math.round(num(min) / 60 * 100) / 100;
  const dayTh = d => thDate(d, { weekday: 'short', day: 'numeric', month: 'short' });
  // ไม่ได้เลือกสาขา: Owner / คนที่ดูแลหลายสาขา = ทุกสาขา · คนที่มีสาขาเดียว = สาขานั้น
  const allView = () => !S.branch && ((typeof allBranch === 'function' && allBranch()) || multiBranch() || !oneBranch());
  const brLabel = () => allView() ? (S.me && S.me.role === 'owner' ? 'ทุกสาขา' : 'ทุกสาขาที่ดูแล') : `${branchName(S.branch || oneBranch())} (${S.branch || oneBranch()})`;
  const brCode = () => allView() ? 'ALL' : (S.branch || oneBranch());
  const locked = m => typeof frozenMonth === 'function' && frozenMonth(m);
  const empOf = id => empById(id) || {};
  const nameOf = e => e && (e.firstName || e.lastName) ? fullName(e) : shortName(e);
  const brOf = code => code ? branchName(code) : 'ส่วนกลาง';
  const fname = s => String(s).replace(/[^\p{L}\p{N} ._-]/gu, ' ').replace(/\s+/g, ' ').trim();

  /* ---------- รายงานแต่ละหน้า ----------
   * build() คืน { key, title, landscape, filter, kpis:[[ชื่อ, ค่า]], sheets:[{ name, heading, cols, rows, total }] }
   * cols: { h: หัวคอลัมน์, w: ความกว้าง Excel, t: 'text' | 'num' | 'money' | 'hrs' | 'int' }
   * sheets[0] ใน PDF = ตารางสรุป · แผ่นสุดท้าย = รายละเอียด */
  const R = {};

  R['time/att'] = m => {
    const f = S.f.attEmp || '';
    const rows = S.t.attendance.filter(a => (a.date || '').startsWith(m) && attInBr(a) && (!f || a.empId === f))
      .sort((a, b) => (a.date + (a.inTime || '')).localeCompare(b.date + (b.inTime || '')));
    const okOT = a => a.otStatus === 'อนุมัติ' ? num(a.otMin) : 0;
    const forgot = a => a.inTime && !a.outTime && a.date < today();
    const per = {};
    rows.forEach(a => {
      const p = per[a.empId] = per[a.empId] || { days: 0, late: 0, lateMin: 0, work: 0, ot: 0, otWait: 0, off: 0, forgot: 0 };
      p.days++; if (num(a.lateMin)) { p.late++; p.lateMin += num(a.lateMin); }
      p.work += num(a.workMin); p.ot += okOT(a); if (num(a.otMin) && a.otStatus !== 'อนุมัติ' && a.otStatus !== 'ไม่อนุมัติ') p.otWait += num(a.otMin);
      if (a.offWork === 'true') p.off++; if (forgot(a)) p.forgot++;
    });
    const emps = Object.keys(per).map(id => [id, empOf(id)]).sort((x, y) => String(x[1].code || '').localeCompare(String(y[1].code || '')));
    const src = a => a.source === 'manual' ? 'แก้ไขโดยหลังร้าน' : a.source === 'gps' ? 'GPS' : a.source === 'kiosk' ? 'PIN หน้าร้าน' : (a.source || '');
    const plan = a => a.planCode === '' && !a.planStart ? 'วันหยุด' : [a.planCode, a.planStart && a.planEnd ? `${a.planStart}–${a.planEnd}` : a.planStart].filter(Boolean).join(' ');
    return {
      key: 'ATT', title: 'รายงานการลงเวลาทำงาน', landscape: true,
      filter: f ? 'เฉพาะ ' + nameOf(empOf(f)) : '',
      kpis: [['พนักงาน', intf(emps.length) + ' คน'], ['ลงเวลา', intf(rows.length) + ' ครั้ง'], ['ชั่วโมงทำงาน', money(hrs(sum(rows, 'workMin'))) + ' ชม.'], ['สายรวม', intf(sum(rows, 'lateMin')) + ' นาที'], ['OT อนุมัติ', money(hrs(sum(rows, okOT))) + ' ชม.']],
      sheets: [
        {
          name: 'สรุปรายคน', heading: 'สรุปรายพนักงาน',
          cols: [{ h: 'ลำดับ', w: 6, t: 'int' }, { h: 'รหัส', w: 9 }, { h: 'ชื่อ - นามสกุล', w: 28 }, { h: 'ตำแหน่ง', w: 16 }, { h: 'สาขา', w: 16 }, { h: 'วันทำงาน', w: 9, t: 'int' }, { h: 'ชั่วโมงทำงาน', w: 11, t: 'hrs' }, { h: 'สาย (ครั้ง)', w: 9, t: 'int' }, { h: 'สาย (นาที)', w: 9, t: 'int' }, { h: 'OT อนุมัติ (ชม.)', w: 12, t: 'hrs' }, { h: 'OT รออนุมัติ (ชม.)', w: 13, t: 'hrs' }, { h: 'ทำงานวันหยุด', w: 11, t: 'int' }, { h: 'ลืมลงเวลาออก', w: 11, t: 'int' }],
          rows: emps.map(([id, e], i) => { const p = per[id]; return [i + 1, e.code || '', nameOf(e), e.position || '', (typeof empGroup === 'function' && e.id && empGroup(e) !== 'branch') ? 'Back Office' : brOf(e.branch), p.days, hrs(p.work), p.late, p.lateMin, hrs(p.ot), hrs(p.otWait), p.off, p.forgot]; }),
          total: ['', '', 'รวม', '', '', sum(emps, ([id]) => per[id].days), hrs(sum(emps, ([id]) => per[id].work)), sum(emps, ([id]) => per[id].late), sum(emps, ([id]) => per[id].lateMin), hrs(sum(emps, ([id]) => per[id].ot)), hrs(sum(emps, ([id]) => per[id].otWait)), sum(emps, ([id]) => per[id].off), sum(emps, ([id]) => per[id].forgot)]
        },
        {
          name: 'รายการลงเวลา', heading: 'รายการลงเวลาทั้งหมด',
          cols: [{ h: 'วันที่', w: 16 }, { h: 'รหัส', w: 9 }, { h: 'ชื่อ', w: 22 }, { h: 'สาขา', w: 15 }, { h: 'กะตามตาราง', w: 15 }, { h: 'เข้า', w: 7 }, { h: 'ออก', w: 7 }, { h: 'ชม.ทำงาน', w: 9, t: 'hrs' }, { h: 'สาย (นาที)', w: 9, t: 'int' }, { h: 'OT (นาที)', w: 9, t: 'int' }, { h: 'สถานะ OT', w: 11 }, { h: 'ช่องทาง', w: 14 }, { h: 'หมายเหตุ', w: 26 }],
          rows: rows.map(a => { const e = empOf(a.empId); return [dayTh(a.date), e.code || '', shortName(e), (typeof empGroup === 'function' && e.id && empGroup(e) !== 'branch') ? 'Back Office' : brOf(a.branch || e.branch), plan(a), a.inTime || '', a.outTime || (forgot(a) ? 'ลืมออก' : ''), hrs(a.workMin), num(a.lateMin), num(a.otMin), num(a.otMin) ? (a.otStatus || 'รออนุมัติ') : '', src(a), [a.offWork === 'true' ? 'ทำงานวันหยุด' : bool(a.holiday) ? 'วันหยุดประเพณี' : '', a.note || ''].filter(Boolean).join(' · ')]; }),
          total: ['รวม ' + intf(rows.length) + ' รายการ', '', '', '', '', '', '', hrs(sum(rows, 'workMin')), sum(rows, 'lateMin'), sum(rows, 'otMin'), '', '', '']
        }
      ],
      note: 'ชั่วโมงทำงาน สาย และ OT คิดจากตารางงานของแต่ละวัน · OT นับเฉพาะที่อนุมัติแล้ว (ระบบไม่ขอ OT อัตโนมัติ พนักงานยื่นขอ OT เอง)'
    };
  };

  R['stock/moves'] = m => {
    const f = S.f.moveType || '';
    const list = S.t.moves.filter(x => (x.date || '').startsWith(m) && inBr(x.branch) && (!f || x.type === f))
      .sort((a, b) => String(a.date).localeCompare(String(b.date)) || String(a.createdAt || '').localeCompare(String(b.createdAt || '')));
    const val = x => num(x.qty) * num(x.unitCost);
    const ok = list.filter(counted);
    const byType = MOVE_TYPES.map(t => { const l = ok.filter(x => x.type === t); return [t, l.length, n2(sum(l, val))]; }).filter(r => r[1]);
    const items = {};
    ok.forEach(x => {
      const r = items[x.itemId] = items[x.itemId] || { in: 0, out: 0, waste: 0, adj: 0, tin: 0, tout: 0, value: 0 };
      const q = num(x.qty);
      if (x.type === 'รับเข้า') r.in += q; else if (x.type === 'เบิกใช้') r.out += q; else if (x.type === 'ของเสีย') r.waste += q;
      else if (x.type === 'ปรับยอด') r.adj += q; else if (x.type === 'โอนเข้า') r.tin += q; else if (x.type === 'โอนออก') r.tout += q;
      if (x.type === 'เบิกใช้' || x.type === 'ของเสีย') r.value += val(x);
    });
    const itemRows = Object.keys(items).map(id => [itemById(id) || { name: id }, items[id]])
      .sort((a, b) => String(a[0].category || '').localeCompare(String(b[0].category || '')) || String(a[0].name).localeCompare(String(b[0].name)));
    const u = usage(m, S.branch);
    return {
      key: 'STK', title: 'รายงานการเคลื่อนไหวสต็อก', landscape: true,
      filter: f ? 'เฉพาะประเภท ' + f : '',
      kpis: [['รับเข้า', money(u.purch) + ' บาท'], ['เบิกใช้', money(u.issue) + ' บาท'], ['ของเสีย', money(u.waste) + ' บาท'], ['ส่วนต่างตรวจนับ', money(u.adj) + ' บาท'], ['รายการ', intf(list.length)]],
      sheets: [
        {
          name: 'สรุปตามประเภท', heading: 'สรุปตามประเภทการเคลื่อนไหว',
          cols: [{ h: 'ประเภท', w: 18 }, { h: 'จำนวนรายการ', w: 13, t: 'int' }, { h: 'มูลค่า (บาท)', w: 16, t: 'money' }],
          rows: byType, total: ['รวม', sum(byType, r => r[1]), '']
        },
        {
          name: 'สรุปตามสินค้า', heading: 'สรุปตามสินค้า (จำนวนตามหน่วยนับ)',
          cols: [{ h: 'หมวด', w: 16 }, { h: 'สินค้า', w: 26 }, { h: 'หน่วย', w: 8 }, { h: 'รับเข้า', w: 10, t: 'num' }, { h: 'เบิกใช้', w: 10, t: 'num' }, { h: 'ของเสีย', w: 10, t: 'num' }, { h: 'ปรับยอด', w: 10, t: 'num' }, { h: 'โอนเข้า', w: 10, t: 'num' }, { h: 'โอนออก', w: 10, t: 'num' }, { h: 'มูลค่าที่ใช้ไป (บาท)', w: 16, t: 'money' }],
          rows: itemRows.map(([it, r]) => [it.category || '', it.name || '', it.unit || '', n2(r.in), n2(r.out), n2(r.waste), n2(r.adj), n2(r.tin), n2(r.tout), n2(r.value)]),
          total: ['', 'รวม', '', '', '', '', '', '', '', n2(sum(itemRows, ([, r]) => r.value))]
        },
        {
          name: 'รายการเคลื่อนไหว', heading: 'รายการเคลื่อนไหวทั้งหมด',
          cols: [{ h: 'วันที่', w: 16 }, { h: 'สาขา', w: 15 }, { h: 'ประเภท', w: 10 }, { h: 'สินค้า', w: 24 }, { h: 'จำนวน', w: 9, t: 'num' }, { h: 'หน่วย', w: 7 }, { h: 'ต้นทุน/หน่วย', w: 11, t: 'money' }, { h: 'มูลค่า (บาท)', w: 13, t: 'money' }, { h: 'สถานะ', w: 11 }, { h: 'อ้างอิง', w: 12 }, { h: 'หมายเหตุ', w: 24 }],
          rows: list.map(x => { const it = itemById(x.itemId) || {}; return [dayTh(x.date), brOf(x.branch), x.type, it.name || x.itemId, n2(x.qty), it.unit || '', n2(x.unitCost), n2(val(x)), x.status || 'นับแล้ว', x.ref || '', x.note || '']; }),
          total: ['รวม ' + intf(list.length) + ' รายการ', '', '', '', '', '', '', '', '', '', '']
        }
      ],
      note: 'มูลค่าคิดจากต้นทุนต่อหน่วยตอนบันทึก · รายการ "รออนุมัติ" / "ไม่อนุมัติ" แสดงในรายละเอียดแต่ไม่นับในสรุป · โอนระหว่างสาขาไม่ใช่ต้นทุน'
    };
  };

  R['acct/sales'] = m => {
    const list = S.t.sales.filter(s => (s.date || '').startsWith(m) && inBr(s.branch))
      .sort((a, b) => String(a.date).localeCompare(String(b.date)) || String(a.branch).localeCompare(String(b.branch)));
    const tot = sum(list, saleTotal);
    const chan = [['เงินสด', 'cash'], ['โอน/QR', 'qr'], ['บัตร', 'card'], ['เดลิเวอรี่', 'delivery'], ['อื่นๆ', 'other']];
    const brs = [...new Set(list.map(s => s.branch))];
    const sheets = [
      {
        name: 'สรุปช่องทาง', heading: 'สรุปตามช่องทางชำระเงิน',
        cols: [{ h: 'ช่องทาง', w: 18 }, { h: 'ยอดขาย (บาท)', w: 16, t: 'money' }, { h: 'สัดส่วน (%)', w: 12, t: 'num' }],
        rows: chan.map(([l, k]) => [l, n2(sum(list, k)), tot ? n2(sum(list, k) / tot * 100) : 0]),
        total: ['รวม', n2(tot), tot ? 100 : 0]
      }
    ];
    if (brs.length > 1) sheets.push({
      name: 'สรุปรายสาขา', heading: 'สรุปรายสาขา',
      cols: [{ h: 'สาขา', w: 22 }, { h: 'วันที่ปิดยอด', w: 12, t: 'int' }, { h: 'แก้ว', w: 10, t: 'int' }, { h: 'ยอดขาย (บาท)', w: 16, t: 'money' }, { h: 'เฉลี่ย/วัน (บาท)', w: 16, t: 'money' }],
      rows: brs.map(b => { const l = list.filter(s => s.branch === b), t = sum(l, saleTotal); return [brOf(b), l.length, sum(l, 'cups'), n2(t), l.length ? n2(t / l.length) : 0]; }),
      total: ['รวม', list.length, sum(list, 'cups'), n2(tot), '']
    });
    sheets.push({
      name: 'ยอดขายรายวัน', heading: 'ยอดขายรายวัน',
      cols: [{ h: 'วันที่', w: 16 }, ...(brs.length > 1 ? [{ h: 'สาขา', w: 15 }] : []), { h: 'แก้ว', w: 8, t: 'int' }, { h: 'เงินสด', w: 12, t: 'money' }, { h: 'โอน/QR', w: 12, t: 'money' }, { h: 'บัตร', w: 11, t: 'money' }, { h: 'เดลิเวอรี่', w: 12, t: 'money' }, { h: 'อื่นๆ', w: 10, t: 'money' }, { h: 'รวม', w: 13, t: 'money' }, { h: 'เงินสดเกิน/ขาด', w: 13, t: 'money' }, { h: 'หมายเหตุ', w: 22 }],
      rows: list.map(s => [dayTh(s.date), ...(brs.length > 1 ? [brOf(s.branch)] : []), num(s.cups), n2(s.cash), n2(s.qr), n2(s.card), n2(s.delivery), n2(s.other), n2(saleTotal(s)), s.cashCounted === '' || s.cashCounted == null ? '' : n2(num(s.cashCounted) - num(s.cash)), s.note || '']),
      total: ['รวม', ...(brs.length > 1 ? [''] : []), sum(list, 'cups'), n2(sum(list, 'cash')), n2(sum(list, 'qr')), n2(sum(list, 'card')), n2(sum(list, 'delivery')), n2(sum(list, 'other')), n2(tot), n2(sum(list.filter(s => s.cashCounted !== '' && s.cashCounted != null), s => num(s.cashCounted) - num(s.cash))), '']
    });
    return {
      key: 'SAL', title: 'รายงานยอดขายประจำเดือน', landscape: true,
      kpis: [['ยอดขายรวม', money(tot) + ' บาท'], ['วันที่ปิดยอด', intf(list.length) + (brs.length > 1 ? ' รายการ' : ' วัน')], ['จำนวนแก้ว', intf(sum(list, 'cups'))], ['เฉลี่ยต่อแก้ว', sum(list, 'cups') ? money(tot / sum(list, 'cups')) + ' บาท' : '–']],
      sheets, note: 'ตัวเลขจากการปิดยอดขายประจำวัน (รายงานปิดกะของเครื่อง POS) · เงินสดเกิน/ขาด = เงินสดที่นับได้จริง ลบ ยอดเงินสดในระบบ'
    };
  };

  R['acct/exp'] = m => {
    const list = S.t.expenses.filter(x => (x.date || '').startsWith(m) && (x.branch ? inBr(x.branch) : !S.branch))
      .sort((a, b) => String(a.date).localeCompare(String(b.date)));
    const tot = sum(list, 'amount'), by = {};
    list.forEach(x => { const k = x.category || 'ไม่ระบุหมวด'; by[k] = by[k] || [0, 0]; by[k][0]++; by[k][1] += num(x.amount); });
    const cats = Object.entries(by).sort((a, b) => b[1][1] - a[1][1]);
    return {
      key: 'EXP', title: 'รายงานรายจ่ายประจำเดือน', landscape: false,
      kpis: [['รายจ่ายรวม', money(tot) + ' บาท'], ['จำนวนรายการ', intf(list.length)], ['หมวดที่จ่ายมากสุด', cats[0] ? cats[0][0] : '–']],
      sheets: [
        {
          name: 'สรุปตามหมวด', heading: 'สรุปตามหมวดรายจ่าย',
          cols: [{ h: 'หมวด', w: 26 }, { h: 'จำนวนรายการ', w: 13, t: 'int' }, { h: 'จำนวนเงิน (บาท)', w: 16, t: 'money' }, { h: 'สัดส่วน (%)', w: 12, t: 'num' }],
          rows: cats.map(([k, [c, v]]) => [k, c, n2(v), tot ? n2(v / tot * 100) : 0]), total: ['รวม', list.length, n2(tot), tot ? 100 : 0]
        },
        {
          name: 'รายการรายจ่าย', heading: 'รายการรายจ่ายทั้งหมด',
          cols: [{ h: 'วันที่', w: 16 }, { h: 'สาขา', w: 15 }, { h: 'หมวด', w: 20 }, { h: 'จ่ายให้', w: 20 }, { h: 'เลขที่ใบเสร็จ', w: 14 }, { h: 'จ่ายโดย', w: 9 }, { h: 'จำนวนเงิน (บาท)', w: 15, t: 'money' }, { h: 'หมายเหตุ', w: 24 }],
          rows: list.map(x => [dayTh(x.date), brOf(x.branch), x.category || '', x.vendor || '', x.ref || '', x.payMethod || '', n2(x.amount), x.note || '']),
          total: ['รวม ' + intf(list.length) + ' รายการ', '', '', '', '', '', n2(tot), '']
        }
      ],
      note: 'เฉพาะรายจ่ายที่บันทึกในเมนูนี้ · เงินเดือน วัตถุดิบ ค่า Royalty และค่าการตลาด อยู่ในงบกำไรขาดทุน (P&L) · "ส่วนกลาง" = รายจ่ายที่ปันส่วนให้ทุกสาขา'
    };
  };

  const routeKey = () => S.route ? S.route.mod + '/' + (S.route.sub || '') : '';
  // rep.docNo / period / branch / lock แทนค่าตั้งต้นได้ (Finance statement · สลิปเงินเดือน ใช้ช่วงวันที่ของตัวเอง)
  const meta = (rep, m) => ({
    shop: (S.settings && S.settings.shopName) || 'Café Amazon',
    docNo: rep.docNo || `RPT-${rep.key}-${m.replace('-', '')}-${brCode()}`,
    period: rep.period || 'ประจำเดือน' + thMonth(m),
    branch: rep.branch || brLabel(),
    printed: new Date().toLocaleString('th-TH', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }),
    by: (S.me && S.me.name) || '',
    lock: rep.lock !== undefined ? rep.lock : (locked(m) ? 'ข้อมูลเดือนนี้ล็อกแล้ว (Data Lock) แก้ไขไม่ได้' : 'ข้อมูลเดือนนี้ยังแก้ไขได้ (ยังไม่ล็อก)')
  });

  /* ---------- Excel ---------- */
  async function toExcel(rep, m) {
    if (!window.ExcelJS) await loadScript(EXCEL_URL);
    const M = meta(rep, m), wb = new ExcelJS.Workbook();
    wb.creator = M.shop; wb.created = new Date();
    const fill = hex => ({ type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + hex } });
    const thin = { style: 'thin', color: { argb: 'FF' + LINE } }, border = { top: thin, left: thin, bottom: thin, right: thin };
    const fmtOf = t => t === 'money' ? '#,##0.00' : t === 'hrs' || t === 'num' ? '#,##0.00' : t === 'int' ? '#,##0' : '@';
    const font = 'Tahoma';
    const setup = landscape => ({ paperSize: 9, orientation: landscape ? 'landscape' : 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 0, margins: { left: 0.4, right: 0.4, top: 0.5, bottom: 0.5, header: 0.2, footer: 0.2 } });

    // แผ่นปก: ข้อมูลรายงาน + ตัวเลขสรุป
    const cov = wb.addWorksheet('ข้อมูลรายงาน', { pageSetup: setup(false), views: [{ showGridLines: false }] });
    cov.columns = [{ width: 24 }, { width: 46 }];
    const t1 = cov.addRow([M.shop]); cov.mergeCells(t1.number, 1, t1.number, 2); t1.getCell(1).font = { name: font, size: 12, color: { argb: 'FF555555' } };
    const t2 = cov.addRow([rep.title]); cov.mergeCells(t2.number, 1, t2.number, 2); t2.getCell(1).font = { name: font, size: 18, bold: true, color: { argb: 'FF' + GREEN } }; t2.height = 28;
    const t3 = cov.addRow([M.period]); cov.mergeCells(t3.number, 1, t3.number, 2); t3.getCell(1).font = { name: font, size: 12 };
    cov.addRow([]);
    const info = [['เลขที่รายงาน', M.docNo], ['สาขา', M.branch], ...(rep.filter ? [['ตัวกรอง', rep.filter]] : []), ['สถานะข้อมูล', M.lock], ['พิมพ์เมื่อ', M.printed], ['ผู้พิมพ์', M.by]];
    const block = (title, pairs) => {
      const h = cov.addRow([title]); cov.mergeCells(h.number, 1, h.number, 2);
      h.getCell(1).font = { name: font, bold: true, color: { argb: 'FFFFFFFF' } }; h.getCell(1).fill = fill(GREEN);
      pairs.forEach(([k, v]) => { const r = cov.addRow([k, v]); r.getCell(1).font = { name: font, bold: true }; r.getCell(1).fill = fill(SOFT); r.getCell(2).font = { name: font }; r.eachCell(c => { c.border = border; c.alignment = { vertical: 'middle', wrapText: true }; }); });
      cov.addRow([]);
    };
    block('ข้อมูลรายงาน', info);
    block('ตัวเลขสรุป', rep.kpis);
    block('แผ่นงานในไฟล์นี้', rep.sheets.map((s, i) => [String(i + 1) + '. ' + s.name, s.heading + ' (' + s.rows.length + ' แถว)']));
    if (rep.note) { const nr = cov.addRow(['หมายเหตุ: ' + rep.note]); cov.mergeCells(nr.number, 1, nr.number, 2); nr.getCell(1).font = { name: font, size: 9, color: { argb: 'FF666666' } }; nr.getCell(1).alignment = { wrapText: true }; nr.height = 42; }

    // แผ่นข้อมูล: หัวรายงาน 3 บรรทัด + ตาราง (หัวคอลัมน์ค้าง, กรองได้, พิมพ์หัวซ้ำทุกหน้า)
    rep.sheets.forEach(sh => {
      const nc = sh.cols.length;
      const ws = wb.addWorksheet(sh.name.slice(0, 31), { pageSetup: setup(rep.landscape), views: [{ state: 'frozen', ySplit: 4 }],
        headerFooter: { oddFooter: `&L&8${M.docNo}&R&8หน้า &P / &N` } });
      ws.columns = sh.cols.map(c => ({ width: c.w || 12 }));
      const a = ws.addRow([`${rep.title} — ${sh.heading}`]); ws.mergeCells(1, 1, 1, nc);
      a.getCell(1).font = { name: font, size: 13, bold: true, color: { argb: 'FF' + GREEN } };
      const b = ws.addRow([`${M.shop} · ${M.branch} · ${M.period}${rep.filter ? ' · ' + rep.filter : ''}`]); ws.mergeCells(2, 1, 2, nc);
      b.getCell(1).font = { name: font, size: 10, color: { argb: 'FF555555' } };
      ws.addRow([]);
      const hd = ws.addRow(sh.cols.map(c => c.h)); hd.height = 30;
      hd.eachCell(c => { c.font = { name: font, bold: true, color: { argb: 'FFFFFFFF' }, size: 10 }; c.fill = fill(GREEN); c.border = border; c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }; });
      sh.rows.forEach((r, i) => {
        const row = ws.addRow(r);
        row.eachCell({ includeEmpty: true }, (c, ci) => {
          const col = sh.cols[ci - 1] || {}; c.border = border; c.font = { name: font, size: 10 };
          if (col.t && typeof c.value === 'number') { c.numFmt = fmtOf(col.t); c.alignment = { horizontal: 'right', vertical: 'middle' }; }
          else c.alignment = { vertical: 'middle', wrapText: ci === nc };
          if (i % 2) c.fill = fill('F6F9F7');
        });
      });
      if (sh.total) {
        const tr = ws.addRow(sh.total);
        // sumCols: คอลัมน์ที่ยอดรวมเป็นสูตร SUM (แก้ตัวเลขใน Excel แล้วรวมใหม่เอง) · ไม่ระบุ = ค่าคงที่เหมือนเดิม
        if (sh.sumCols && sh.rows.length) sh.sumCols.forEach(i => { const c = tr.getCell(i + 1), L = ws.getColumn(i + 1).letter; c.value = { formula: `SUM(${L}5:${L}${4 + sh.rows.length})`, result: typeof c.value === 'number' ? c.value : undefined }; });
        tr.eachCell({ includeEmpty: true }, (c, ci) => { const col = sh.cols[ci - 1] || {}; c.font = { name: font, bold: true, size: 10 }; c.fill = fill(SOFT); c.border = { ...border, top: { style: 'medium', color: { argb: 'FF' + GREEN } } }; if (col.t && (typeof c.value === 'number' || (c.value && c.value.formula))) { c.numFmt = fmtOf(col.t); c.alignment = { horizontal: 'right' }; } });
      }
      if (sh.rows.length) ws.autoFilter = { from: { row: 4, column: 1 }, to: { row: 4 + sh.rows.length, column: nc } };
      ws.pageSetup.printTitlesRow = '4:4';
    });
    const buf = await wb.xlsx.writeBuffer();
    const url = URL.createObjectURL(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
    const a = document.createElement('a'); a.href = url; a.download = fname(rep.fileName || `${rep.title} ${m} ${brCode()}`) + '.xlsx';
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000);
  }

  /* ---------- PDF (หน้าพิมพ์ A4 → พิมพ์ / บันทึกเป็น PDF) ---------- */
  function cell(v, t) {
    if (v === '' || v == null) return '<td></td>';
    if (t && typeof v === 'number') return `<td class="r">${t === 'int' ? intf(v) : money(v)}</td>`;
    return `<td>${esc(v)}</td>`;
  }
  function table(sh) {
    const cls = sh.cols.length > 9 ? ' dense' : sh.cols.length <= 4 ? ' narrow' : '';
    return `<table class="t${cls}"><thead><tr>${sh.cols.map(c => `<th>${esc(c.h)}</th>`).join('')}</tr></thead>
      <tbody>${sh.rows.map(r => `<tr>${r.map((v, i) => cell(v, sh.cols[i].t)).join('')}</tr>`).join('') || `<tr><td colspan="${sh.cols.length}" class="empty">ไม่มีข้อมูลในเดือนนี้</td></tr>`}</tbody>
      ${sh.total && sh.rows.length ? `<tfoot><tr>${sh.total.map((v, i) => cell(v, sh.cols[i].t)).join('')}</tr></tfoot>` : ''}</table>`;
  }
  /* หน้าต่างเอกสาร A4 ใช้ร่วมกัน: แถบบน (ชื่อ · พิมพ์ / บันทึก PDF · ปิด) + CSS เอกสารทางการ
   * ปุ่ม "ปิด" จำเป็นบน iPad / แอปที่ติดตั้งบนหน้าจอโฮม — หน้าต่างใหม่ไม่มีแถบเบราว์เซอร์ให้กดปิด (เจ้าของร้านแจ้ง 8 ธ.ค. 2569)
   * o = { title, sub, landscape, docNo, body, css } · ไฟล์อื่นเรียกผ่าน ReportExport.openDoc() */
  function openDoc(o) {
    const w = window.open('', '_blank');
    if (!w) { toast('เบราว์เซอร์บล็อกหน้าต่างใหม่ อนุญาต Pop-up แล้วกดอีกครั้ง'); return null; }
    const css = `@page{size:A4 ${o.landscape ? 'landscape' : 'portrait'};margin:14mm 12mm 16mm;@bottom-left{content:"${o.docNo || ''}";font:8pt "IBM Plex Sans Thai",Tahoma,sans-serif;color:#777}@bottom-right{content:"หน้า " counter(page) " / " counter(pages);font:8pt "IBM Plex Sans Thai",Tahoma,sans-serif;color:#777}}
      *{box-sizing:border-box}html{-webkit-print-color-adjust:exact;print-color-adjust:exact}
      body{margin:0;font-family:"IBM Plex Sans Thai","Leelawadee UI",Tahoma,sans-serif;color:#1d2622;font-size:10pt;line-height:1.45;background:#eef1ef}
      .bar{position:sticky;top:0;z-index:2;display:flex;gap:10px;align-items:center;padding:10px 16px;background:#fff;border-bottom:1px solid #d5ddd8;font-size:14px}
      .bar button{font:inherit;font-weight:600;padding:9px 18px;border-radius:9px;border:0;background:#${GREEN};color:#fff;cursor:pointer;min-height:44px}.bar button.x{background:#fff;color:#1d2622;border:1px solid #c9d3cd}.bar .sp{flex:1}.bar .t{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      @media(max-width:640px){.bar{flex-wrap:wrap}.bar .sub{display:none}.doc{margin:8px;padding:8mm 5mm}.head{flex-direction:column}.kpis{grid-template-columns:repeat(2,1fr)!important}.t-wrap{overflow-x:auto}}
      .doc{max-width:${o.landscape ? '281mm' : '190mm'};margin:16px auto;background:#fff;padding:14mm 12mm;box-shadow:0 4px 24px rgba(0,0,0,.08)}
      .head{display:flex;justify-content:space-between;gap:20px;align-items:flex-start;padding-bottom:10px;border-bottom:2.5pt solid #${GREEN}}
      .org b{display:block;font-size:15pt;color:#${GREEN}}.org span{color:#5b6761;font-size:9.5pt}
      .meta{border-collapse:collapse;font-size:8.8pt}.meta th{text-align:left;color:#5b6761;font-weight:500;padding:1px 10px 1px 0;white-space:nowrap}.meta td{font-weight:600;padding:1px 0}
      h1{margin:16px 0 0;text-align:center;font-size:17pt;letter-spacing:.3px}.period{text-align:center;color:#3d4a44;margin-top:2px}
      .lock{display:block;width:max-content;margin:8px auto 0;padding:2px 12px;border-radius:999px;font-size:8.5pt;border:1px solid #c8d6cd;color:#2f5a45;background:#f1f6f3}
      .kpis{display:grid;grid-template-columns:repeat(var(--kc,4),1fr);gap:8px;margin:16px 0 4px}
      .kpi{border:1px solid #d5ddd8;border-radius:6px;padding:7px 10px}.kpi span{display:block;color:#5b6761;font-size:8.5pt}.kpi b{font-size:12pt}
      h2{font-size:11.5pt;margin:18px 0 6px;color:#${GREEN};break-after:avoid}
      .t{width:100%;border-collapse:collapse;font-size:8.8pt;page-break-inside:auto}.t.dense{font-size:7.8pt}.t.narrow{width:auto;min-width:60%}
      .t thead{display:table-header-group}.t tfoot{display:table-row-group}.t tr{break-inside:avoid}
      .t th{background:#${GREEN};color:#fff;font-weight:600;padding:5px 4px;border:.5pt solid #${GREEN};text-align:center;vertical-align:middle}
      .t td{padding:3.5px 4px;border:.5pt solid #c9d3cd;vertical-align:top}.t tbody tr:nth-child(even) td{background:#f6f9f7}
      .t tfoot td{background:#${SOFT};font-weight:700;border-top:1.2pt solid #${GREEN}}.r{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}.empty{text-align:center;color:#888;padding:12px}
      .note{margin-top:12px;font-size:8.5pt;color:#5b6761}
      .sign{display:grid;grid-template-columns:repeat(3,1fr);gap:24px;margin-top:34px;break-inside:avoid}
      .sign div{text-align:center;font-size:9.5pt}.sign .ln{border-bottom:.8pt dotted #555;height:34px;margin-bottom:6px}.sign small{display:block;color:#5b6761;margin-top:4px}
      .sign .nm{display:flex;align-items:flex-end;gap:2px;margin-bottom:4px}.sign .nm i{flex:1;border-bottom:.8pt dotted #555;height:1.1em}.sign b{display:block}
      .foot{margin-top:18px;padding-top:6px;border-top:.5pt solid #d5ddd8;font-size:7.8pt;color:#7a857f;display:flex;justify-content:space-between}
      @media print{body{background:#fff}.bar{display:none}.doc{max-width:none;margin:0;padding:0;box-shadow:none}}` + (o.css || '');
    const close = "try{window.close()}catch(e){}setTimeout(function(){if(!window.closed){if(history.length>1)history.back();else document.body.innerHTML='<p style=\\'padding:48px 20px;text-align:center;font:16px sans-serif\\'>ปิดหน้านี้ได้เลย</p>'}},300)";
    w.document.open();
    w.document.write(`<!doctype html><html lang="th"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(o.title)}</title>
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Thai:wght@400;500;600;700&display=swap"><style>${css}</style></head>
      <body><div class="bar"><b class="t">${esc(o.title)}</b><span class="sub">${esc(o.sub || '')}</span><span class="sp"></span><button type="button" onclick="print()">พิมพ์ / บันทึกเป็น PDF</button><button type="button" class="x" onclick="${close}" aria-label="ปิดหน้านี้">✕ ปิด</button></div>${o.body}</body></html>`);
    w.document.close();
    // รอฟอนต์ไทยโหลดก่อนเปิดหน้าพิมพ์ ไม่งั้นตัวอักษรเพี้ยนในไฟล์ PDF
    const go = () => { try { w.focus(); w.print(); } catch (e) { /* ผู้ใช้กดปุ่มพิมพ์เองได้ */ } };
    if (o.autoPrint !== false) { try { (w.document.fonts && w.document.fonts.ready ? w.document.fonts.ready : Promise.resolve()).then(() => setTimeout(go, 300)); } catch (e) { setTimeout(go, 1200); } }
    return w;
  }
  const signBlock = (roles = ['ผู้จัดทำ', 'ผู้ตรวจสอบ', 'ผู้อนุมัติ']) => `<div class="sign" style="grid-template-columns:repeat(${roles.length},1fr)">${roles.map(r => `<div><div class="ln"></div><span class="nm">(<i></i>)</span><b>${r}</b><small>วันที่ ......../......../..........</small></div>`).join('')}</div>`;
  function docHead(M, extra) {
    const rows = [['เลขที่', M.docNo], ['สาขา', M.branch], ...(extra || []), ['พิมพ์เมื่อ', M.printed], ['ผู้พิมพ์', M.by]];
    return `<div class="head"><div class="org"><b>${esc(M.shop)}</b><span>ระบบบริหารร้าน · ${esc(M.branch)}</span></div>
      <table class="meta">${rows.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</table></div>`;
  }
  function toPdf(rep, m) {
    const M = meta(rep, m);
    const body = `<div class="doc" style="--kc:${Math.min(rep.kpis.length, 5)}">
      ${docHead(M, rep.filter ? [['ตัวกรอง', rep.filter]] : [])}
      <h1>${esc(rep.title)}</h1><div class="period">${esc(M.period)}</div>${M.lock ? `<span class="lock">${esc(M.lock)}</span>` : ''}
      <div class="kpis">${rep.kpis.map(([k, v]) => `<div class="kpi"><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join('')}</div>
      ${rep.sheets.map((s, i) => `<h2>${i + 1}. ${esc(s.heading)}</h2><div class="t-wrap">${table(s)}</div>`).join('')}
      ${rep.note ? `<p class="note">หมายเหตุ: ${esc(rep.note)}</p>` : ''}
      ${signBlock(rep.signers)}
      <div class="foot"><span>เอกสารนี้ออกจากระบบหลังร้าน ข้อมูล ณ ${esc(M.printed)}</span><span>${esc(M.docNo)}</span></div></div>`;
    return openDoc({ title: rep.fileName || (rep.title + ' ' + thMonth(m) + ' ' + brCode()), sub: M.period + ' · A4 ' + (rep.landscape ? 'แนวนอน' : 'แนวตั้ง'), landscape: rep.landscape, docNo: M.docNo, body });
  }

  /* ---------- ปุ่มบนหน้า ---------- */
  function inject() {
    const key = routeKey();
    if (!S.me || !R[key] || document.getElementById('rx-bar')) return;
    const view = document.getElementById('view'); if (!view) return;
    const bar = document.createElement('div');
    bar.id = 'rx-bar'; bar.className = 'actions'; bar.style.marginTop = '0';
    bar.innerHTML = `<span class="muted" style="align-self:center">รายงาน${esc(thMonth(S.month))}${locked(S.month) ? ' · ล็อกแล้ว' : ''}</span><span class="grow"></span>`
      + `<button class="btn" data-rx="xlsx">${icon('download')}Excel</button><button class="btn" data-rx="pdf">${icon('download')}PDF รายงาน</button>`;
    const anchor = view.querySelector('.frozen-note') || view.querySelector('nav.tabs');
    if (anchor && anchor.parentNode === view) anchor.after(bar); else view.prepend(bar);
  }
  document.addEventListener('click', async e => {
    const btn = e.target.closest && e.target.closest('[data-rx]');
    if (!btn) return;
    const build = R[routeKey()]; if (!build) return;
    const m = S.month, rep = build(m);
    if (btn.dataset.rx === 'pdf') return toPdf(rep, m);
    try { await busy(btn, () => toExcel(rep, m), 'กำลังสร้างไฟล์…'); } catch (err) { toast('สร้างไฟล์ไม่สำเร็จ: ' + err.message); }
  });
  const r0 = App.render.bind(App);
  App.render = function () { const out = r0.apply(this, arguments); try { inject(); } catch (e) { /* ไม่ให้กระทบหน้าอื่น */ } return out; };
  window.ReportExport = { R, toExcel, toPdf, openDoc, docHead, signBlock, meta, money, intf };   // ให้เทสต์ / หน้าอื่นเรียกใช้ได้
})();
