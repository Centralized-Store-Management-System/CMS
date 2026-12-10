/* เอกสารรับเข้าทำงาน (10 ธ.ค. 2569) — พิมพ์ → เซ็นบนกระดาษ → สแกนแนบกลับเข้าโปรไฟล์พนักงาน
 * 1) ใบสมัครงานฉบับลงนาม  2) สัญญาจ้างงาน  3) ข้อบังคับเกี่ยวกับการทำงาน + ใบรับทราบ (พ.ร.บ.คุ้มครองแรงงาน มาตรา 108)
 * ข้อมูลนายจ้าง + ข้อบังคับ (มีเลขฉบับ) อยู่ที่ Edge Function hr-forms · ไฟล์ที่เซ็นแล้วเก็บผ่าน hr-documents (Private Storage)
 * แสดงในหน้าโปรไฟล์พนักงาน (wrap openEmp) เฉพาะ Owner / ผู้มีสิทธิ์ HR · แก้ข้อมูลนายจ้าง/ข้อบังคับ = Owner / HR Manager
 * ค่าจ้างในสัญญา: ถ้าผู้พิมพ์ไม่มีสิทธิ์เห็นเงินเดือน (XXXX) เว้นช่องว่างให้เขียนมือ */
(function () {
  'use strict';
  // ที่อยู่ฟังก์ชันมาจาก AMZ_API (js/config.js) ตามกติกา
  const BASE = String(window.AMZ_API || '').replace(/\/backoffice[^/]*$/, '') + '/';
  const FORMS = BASE + 'hr-forms', DOCS = BASE + 'hr-documents';
  const KIND = {
    app: { label: 'ใบสมัครงาน (ลงนาม)', cat: 'other', title: 'ใบสมัครงานฉบับลงนาม' },
    contract: { label: 'สัญญาจ้าง (ลงนาม)', cat: 'contract', title: 'สัญญาจ้างงาน' },
    rules: { label: 'รับทราบข้อบังคับ (ลงนาม)', cat: 'other', title: 'ข้อบังคับเกี่ยวกับการทำงาน + ใบรับทราบ' }
  };
  const OD = { forms: null, loading: null };
  const H = v => (typeof esc === 'function' ? esc(String(v ?? '')) : String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
  const can = () => S.me && (S.me.role === 'owner' || (S.me.perms || []).includes('hr'));
  const blank = (v, w = 180) => v ? H(v) : `<span class="ln" style="min-width:${w}px"></span>`;
  const thDate = d => { if (!d) return ''; try { return new Date(d + 'T00:00:00').toLocaleDateString('th-TH', { dateStyle: 'long' }); } catch (_) { return d; } };
  const addDays = (d, n) => { const x = new Date(d + 'T00:00:00'); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
  const money = v => { const n = Number(String(v ?? '').replace(/,/g, '')); return n > 0 ? n.toLocaleString('th-TH', { maximumFractionDigits: 2 }) : ''; };
  const PAY = { monthly: 'ต่อเดือน', daily: 'ต่อวัน', hourly: 'ต่อชั่วโมง' };

  async function api(url, opt = {}) {
    const r = await fetch(url, { ...opt, headers: { ...(opt.headers || {}), 'x-cms-session': S.token || '' }, cache: 'no-store' });
    let j; try { j = await r.json(); } catch (_) { throw new Error('เซิร์ฟเวอร์ตอบกลับผิดรูปแบบ'); }
    if (!r.ok || !j.ok) throw new Error(j.error || 'ดำเนินการไม่สำเร็จ');
    return j;
  }
  function forms(force) {
    if (OD.forms && !force) return Promise.resolve(OD.forms);
    return OD.loading = OD.loading || api(FORMS + '?action=get').then(j => (OD.forms = j)).finally(() => { OD.loading = null; });
  }
  const empOf = id => (S.t.employees || []).find(e => String(e.id) === String(id)) || {};
  const nameOf = e => [e.prefix, e.firstName, e.lastName].filter(Boolean).join(' ').trim();
  const posOf = e => e.position || '';
  const brOf = e => (typeof branchBy === 'function' && branchBy(e.branch)) || {};

  /* ---------- ร่างข้อบังคับจากค่าที่ตั้งในระบบ ---------- */
  function draftRules(emp) {
    const st = S.settings || {}, v = (k, d) => (st[k] !== undefined && st[k] !== '' ? st[k] : d);
    const yr = new Date().getFullYear();
    const hol = String(st.holidays || '').split('\n').filter(l => l.trim().startsWith(String(yr))).length;
    const name = (emp && emp.legalName) || '……………………';
    return `ข้อบังคับเกี่ยวกับการทำงาน
ของ ${name}

ข้อบังคับนี้จัดทำตามพระราชบัญญัติคุ้มครองแรงงาน พ.ศ. 2541 มาตรา 108 ใช้กับลูกจ้างทุกคนทุกสาขา เรื่องใดที่ข้อบังคับนี้ไม่ได้กำหนด ให้เป็นไปตามกฎหมายแรงงาน และถ้าข้อใดให้สิทธิ์ลูกจ้างน้อยกว่ากฎหมาย ให้ใช้ตามกฎหมาย

หมวด 1 วันทำงาน เวลาทำงานปกติ และเวลาพัก
1.1 วันทำงานเป็นไปตามตารางงาน (กะ) ที่ร้านประกาศล่วงหน้าในระบบ ทำงานสัปดาห์ละไม่เกิน 6 วัน
1.2 เวลาทำงานปกติ ${v('shiftStart', '……')} – ${v('shiftEnd', '……')} น. หรือตามกะที่กำหนด รวมไม่เกินวันละ ${v('hoursPerDay', 8)} ชั่วโมง และสัปดาห์ละไม่เกิน 48 ชั่วโมง
1.3 เวลาพักระหว่างการทำงาน ${v('breakMin', 60)} นาที หลังทำงานติดต่อกันไม่เกิน 5 ชั่วโมง โดยผลัดกันพักตามที่หัวหน้าสาขาจัด
1.4 ลูกจ้างต้องลงเวลาเข้าและออกงานทุกครั้งด้วยระบบลงเวลาของร้าน ห้ามลงเวลาแทนผู้อื่น มาสายเกิน ${v('lateGrace', 0)} นาทีถือว่ามาสาย

หมวด 2 วันหยุดและหลักเกณฑ์การหยุด
2.1 วันหยุดประจำสัปดาห์ สัปดาห์ละไม่น้อยกว่า 1 วัน ตามตารางงาน
2.2 วันหยุดตามประเพณี ปีละไม่น้อยกว่า 13 วัน รวมวันแรงงานแห่งชาติ ร้านประกาศรายการวันหยุดล่วงหน้าทุกปี${hol ? ` (ปี ${yr + 543} ประกาศไว้ ${hol} วัน)` : ''} ถ้าวันหยุดตามประเพณีตรงกับวันหยุดประจำสัปดาห์ ให้หยุดชดเชยในวันทำงานถัดไป
2.3 วันหยุดพักผ่อนประจำปี สำหรับลูกจ้างที่ทำงานครบ 1 ปี ปีละ ${Math.max(6, Number(v('annualDays', 6)) || 6)} วันทำงาน โดยร้านเป็นผู้กำหนดล่วงหน้าหรือตกลงกัน

หมวด 3 หลักเกณฑ์การทำงานล่วงเวลาและการทำงานในวันหยุด
3.1 การทำงานล่วงเวลาและการทำงานในวันหยุดต้องได้รับความยินยอมจากลูกจ้าง และได้รับอนุมัติจากหัวหน้าก่อน โดยลูกจ้างยื่น "ขอ OT" ในระบบ เวลาที่อยู่เกินกะโดยไม่ได้ขอ ไม่ถือเป็นการทำงานล่วงเวลา
3.2 ค่าล่วงเวลาในวันทำงาน ไม่น้อยกว่า 1.5 เท่าของค่าจ้างต่อชั่วโมง · ค่าทำงานในวันหยุด ตามมาตรา 62 · ค่าล่วงเวลาในวันหยุด ไม่น้อยกว่า 3 เท่าของค่าจ้างต่อชั่วโมง
3.3 ทำงานล่วงเวลารวมกับทำงานในวันหยุด ไม่เกินสัปดาห์ละ 36 ชั่วโมง

หมวด 4 วันและสถานที่จ่ายค่าจ้าง ค่าล่วงเวลา ค่าทำงานในวันหยุด และค่าล่วงเวลาในวันหยุด
4.1 ร้านจ่ายค่าจ้าง ${(emp && emp.payday) || '……………………'}
4.2 จ่ายโดย ${(emp && emp.payMethod) || 'โอนเข้าบัญชีธนาคารของลูกจ้าง'} พร้อมสลิปเงินเดือนในระบบ
4.3 หักภาษีเงินได้ เงินสมทบประกันสังคม และรายการอื่นที่กฎหมายอนุญาตหรือลูกจ้างยินยอมเป็นหนังสือเท่านั้น

หมวด 5 วันลาและหลักเกณฑ์การลา
5.1 ยื่นใบลาในระบบล่วงหน้า (ยกเว้นลาป่วยกะทันหัน ให้แจ้งหัวหน้าโดยเร็วที่สุดและยื่นในระบบเมื่อกลับมาทำงาน)
5.2 ลาป่วยได้เท่าที่ป่วยจริง ได้รับค่าจ้างไม่เกินปีละ 30 วันทำงาน ลาป่วยตั้งแต่ 3 วันทำงานขึ้นไป ร้านอาจขอใบรับรองแพทย์
5.3 ลากิจธุระอันจำเป็น ได้รับค่าจ้างปีละ ${Math.max(3, Number(v('personalPaidDays', 3)) || 3)} วันทำงาน
5.4 ลาเพื่อคลอดบุตร ลาเพื่อทำหมัน ลาเพื่อรับราชการทหาร ลาเพื่อฝึกอบรม ตามสิทธิ์และค่าจ้างที่กฎหมายกำหนด

หมวด 6 วินัยและโทษทางวินัย
6.1 ลูกจ้างต้องปฏิบัติตามคำสั่งที่ชอบด้วยกฎหมาย ซื่อสัตย์ต่อหน้าที่ รักษาความสะอาดและความปลอดภัยของอาหาร แต่งกายตามที่ร้านกำหนด สุภาพต่อลูกค้าและเพื่อนร่วมงาน ดูแลเงินสดและทรัพย์สินของร้าน รักษาความลับและข้อมูลส่วนบุคคลของลูกค้าและพนักงาน
6.2 ห้ามทุจริตต่อหน้าที่ ห้ามนำทรัพย์สิน สินค้า หรือเงินของร้านไปใช้ส่วนตัว ห้ามเสพหรือมีสิ่งเสพติด หรือเมาสุราขณะทำงาน ห้ามทะเลาะวิวาท ห้ามล่วงละเมิดหรือคุกคามทางเพศ
6.3 โทษทางวินัย ตามลำดับความร้ายแรง: ตักเตือนด้วยวาจา · ตักเตือนเป็นหนังสือ · พักงานโดยไม่ได้รับค่าจ้างครั้งละไม่เกิน 7 วัน (ต้องแจ้งเป็นหนังสือ) · เลิกจ้าง กรณีร้ายแรงตามมาตรา 119 ร้านเลิกจ้างได้โดยไม่ต้องจ่ายค่าชดเชย

หมวด 7 การร้องทุกข์
7.1 ลูกจ้างร้องทุกข์ได้ทุกเรื่องที่เกี่ยวกับการทำงาน เช่น การมอบหมายงาน ค่าจ้าง ความปลอดภัย หรือการถูกปฏิบัติไม่เป็นธรรม
7.2 ยื่นต่อหัวหน้าสาขา หรือ HR หรือเจ้าของร้านโดยตรง ด้วยวาจา เป็นหนังสือ หรือผ่านระบบ Staff Request
7.3 ผู้รับเรื่องต้องสอบข้อเท็จจริงและแจ้งผลภายใน 15 วัน ถ้ายังไม่พอใจ ยื่นต่อเจ้าของร้านได้ ซึ่งจะพิจารณาภายใน 15 วัน
7.4 ร้านคุ้มครองผู้ร้องทุกข์และพยาน ห้ามกลั่นแกล้ง ลงโทษ หรือเลิกจ้างเพราะเหตุที่ร้องทุกข์

หมวด 8 การพ้นสภาพ การเลิกจ้าง ค่าชดเชย และค่าชดเชยพิเศษ
8.1 ลาออก แจ้งเป็นหนังสือหรือผ่านระบบล่วงหน้าไม่น้อยกว่าหนึ่งงวดการจ่ายค่าจ้าง
8.2 ร้านบอกเลิกจ้าง ต้องบอกกล่าวล่วงหน้าไม่น้อยกว่าหนึ่งงวดการจ่ายค่าจ้าง หรือจ่ายค่าจ้างแทนการบอกกล่าวล่วงหน้า (มาตรา 17 และ 17/1)
8.3 ค่าชดเชยตามมาตรา 118 เมื่อเลิกจ้างโดยลูกจ้างไม่มีความผิดตามมาตรา 119:
   ทำงานครบ 120 วัน แต่ไม่ครบ 1 ปี = ค่าจ้าง 30 วัน
   ครบ 1 ปี แต่ไม่ครบ 3 ปี = 90 วัน · ครบ 3 ปี แต่ไม่ครบ 6 ปี = 180 วัน
   ครบ 6 ปี แต่ไม่ครบ 10 ปี = 240 วัน · ครบ 10 ปี แต่ไม่ครบ 20 ปี = 300 วัน · ครบ 20 ปีขึ้นไป = 400 วัน
8.4 ค่าชดเชยพิเศษ กรณีย้ายสถานประกอบกิจการ หรือปรับปรุงหน่วยงานจนต้องลดลูกจ้าง ตามมาตรา 120 และ 121
8.5 เมื่อพ้นสภาพ ลูกจ้างคืนทรัพย์สินของร้านทั้งหมด ร้านออกหนังสือรับรองการทำงานให้ตามมาตรา 585 ประมวลกฎหมายแพ่งและพาณิชย์

ประกาศ ณ วันที่ ……………………
ลงชื่อ ……………………………… นายจ้าง / ผู้มีอำนาจ`;
  }

  /* ---------- เอกสารพิมพ์ (หน้าต่างใหม่ A4) ---------- */
  const CSS = `@page{size:A4;margin:16mm 16mm 18mm}*{box-sizing:border-box}body{font:14px/1.75 system-ui,-apple-system,"Noto Sans Thai","Sarabun",sans-serif;color:#111;margin:0;padding:18px}
    h1{font-size:20px;text-align:center;margin:4px 0 2px}h2{font-size:15px;margin:16px 0 4px}.c{text-align:center}.muted{color:#555;font-size:12px}.r{text-align:right}
    .ln{display:inline-block;border-bottom:1px dotted #333;min-width:180px;height:1.2em;vertical-align:bottom}
    table.f{width:100%;border-collapse:collapse;margin:6px 0}table.f td{border:1px solid #bbb;padding:5px 8px;vertical-align:top}table.f td.k{width:30%;background:#f5f5f5}
    .pre{white-space:pre-wrap}.box{border:1px solid #999;padding:10px 12px;border-radius:4px;margin:10px 0}
    .sign{display:grid;grid-template-columns:1fr 1fr;gap:26px 30px;margin-top:34px;break-inside:avoid}.sign div{text-align:center}.sign .ln{min-width:220px}
    .page{break-before:page}.foot{margin-top:18px;font-size:11px;color:#666;border-top:1px solid #ddd;padding-top:4px}
    .btnbar{margin:0 0 16px}.btnbar button{font:inherit;padding:10px 18px;border-radius:8px;border:0;background:#1f4d3a;color:#fff}.btnbar .close{background:#fff;color:#1f4d3a;border:1px solid #1f4d3a;margin-left:8px}
    @media print{.btnbar{display:none}body{padding:0}}`;
  function openDoc(w, title, body) {
    w.document.open();
    w.document.write(`<!DOCTYPE html><html lang="th"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${H(title)}</title><style>${CSS}</style></head><body>
      <div class="btnbar"><button onclick="window.print()">พิมพ์ / บันทึก PDF</button> <button class="close" onclick="closeDoc()">ปิด</button></div>${body}
      <script>function closeDoc(){window.close();setTimeout(function(){if(!window.closed){if(history.length>1)history.back();else document.body.innerHTML='<p style="padding:24px">ปิดหน้านี้ได้เลย (ปัดขึ้น / กดปุ่มย้อนกลับ)</p>'}},300)}<\/script></body></html>`);
    w.document.close();
  }
  const empLine = (f, e) => `<b>${blank(f.legalName, 260)}</b>${f.address ? ` สำนักงานตั้งอยู่เลขที่ ${H(f.address)}` : ''}${f.taxId ? ` เลขประจำตัวผู้เสียภาษี ${H(f.taxId)}` : ''}`;
  const foot = (e, kind) => `<div class="foot">${H(KIND[kind].title)} · ${H(nameOf(e))} (${H(e.code || '')}) · พิมพ์ ${H(new Date().toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' }))} · เซ็นแล้วสแกนแนบในโปรไฟล์พนักงาน</div>`;

  function docApp(e, f) {
    const row = (k, v, w) => `<tr><td class="k">${k}</td><td>${blank(v, w)}</td></tr>`;
    const br = brOf(e);
    return `<h1>ใบสมัครงาน</h1><div class="c muted">${blank(f.legalName, 220)}</div>
      <h2>ตำแหน่งที่สมัคร</h2><table class="f">${row('ตำแหน่ง', posOf(e))}${row('สาขา', br.name || e.branch)}${row('วันที่เริ่มงานได้', thDate(e.startDate))}${row('ค่าจ้างที่คาดหวัง', '')}</table>
      <h2>ข้อมูลส่วนตัว</h2><table class="f">${row('ชื่อ-นามสกุล', nameOf(e))}${row('ชื่อเล่น', e.nickname)}${row('วันเกิด', thDate(e.birthDate))}${row('เลขบัตรประชาชน', e.idCard)}
      ${row('ที่อยู่ปัจจุบัน', e.address, 360)}${row('โทรศัพท์', e.phone)}${row('ผู้ติดต่อฉุกเฉิน (ชื่อ ความสัมพันธ์ โทร)', e.emergency, 300)}</table>
      <h2>การศึกษาสูงสุด</h2><table class="f">${row('ระดับ / สถานศึกษา', '', 360)}</table>
      <h2>ประวัติการทำงาน (ล่าสุด)</h2><table class="f"><tr><td class="k">สถานที่ / ตำแหน่ง / ช่วงเวลา / เหตุที่ออก</td><td><span class="ln" style="min-width:100%"></span><br><span class="ln" style="min-width:100%"></span></td></tr></table>
      <div class="box"><b>คำรับรอง</b><br>ข้าพเจ้าขอรับรองว่าข้อความในใบสมัครนี้เป็นความจริงทุกประการ หากปรากฏภายหลังว่าข้อความใดไม่เป็นความจริงในสาระสำคัญ ข้าพเจ้ายินยอมให้นายจ้างพิจารณาดำเนินการตามข้อบังคับเกี่ยวกับการทำงานและกฎหมาย</div>
      <div class="box"><b>การเก็บและใช้ข้อมูลส่วนบุคคล</b><br>นายจ้างเก็บและใช้ข้อมูลในใบสมัครนี้เพื่อพิจารณารับเข้าทำงาน และหากได้รับเข้าทำงาน เพื่อการจ้างงาน การจ่ายค่าจ้าง ภาษี และประกันสังคม ตามพระราชบัญญัติคุ้มครองข้อมูลส่วนบุคคล พ.ศ. 2562 ไม่เปิดเผยแก่บุคคลภายนอกเว้นแต่กฎหมายกำหนด ผู้สมัครขอดู แก้ไข หรือขอให้ลบข้อมูลได้</div>
      <div class="sign"><div>ลงชื่อ <span class="ln"></span> ผู้สมัคร<br>(${blank(nameOf(e), 200)})<br>วันที่ <span class="ln" style="min-width:140px"></span></div>
      <div>ลงชื่อ <span class="ln"></span> ผู้รับใบสมัคร<br>(<span class="ln" style="min-width:200px"></span>)<br>วันที่ <span class="ln" style="min-width:140px"></span></div></div>${foot(e, 'app')}`;
  }
  function docContract(e, f, x, rules) {
    const br = brOf(e), st = S.settings || {};
    const signer = f.signerName ? `${H(f.signerName)}${f.signerTitle ? ' ตำแหน่ง ' + H(f.signerTitle) : ''}` : blank('', 220);
    return `<h1>สัญญาจ้างงาน</h1><p class="r">ทำที่ ${blank(br.name || '', 160)}<br>วันที่ ${blank(thDate(x.signDate), 160)}</p>
      <p>สัญญานี้ทำขึ้นระหว่าง ${empLine(f)} โดย ${signer} ผู้มีอำนาจกระทำการแทน ซึ่งต่อไปเรียกว่า "นายจ้าง" ฝ่ายหนึ่ง
      กับ <b>${blank(nameOf(e), 220)}</b> เลขบัตรประชาชน ${blank(e.idCard, 160)} ที่อยู่ ${blank(e.address, 300)} ซึ่งต่อไปเรียกว่า "ลูกจ้าง" อีกฝ่ายหนึ่ง ทั้งสองฝ่ายตกลงกันดังนี้</p>
      <p><b>ข้อ 1 ตำแหน่งและสถานที่ทำงาน</b> นายจ้างตกลงจ้างลูกจ้างในตำแหน่ง ${blank(posOf(e), 160)} ทำงานที่ ${blank(br.name || e.branch, 160)}${br.address ? ' (' + H(br.address) + ')' : ''} การย้ายสถานที่ทำงานให้ทำได้เมื่อลูกจ้างยินยอม</p>
      <p><b>ข้อ 2 ระยะเวลาและการทดลองงาน</b> เริ่มงานวันที่ ${blank(thDate(x.startDate), 160)} เป็นสัญญาจ้างไม่มีกำหนดระยะเวลา ${x.probationDays > 0 ? `มีระยะทดลองงาน ${H(x.probationDays)} วัน (ถึงวันที่ ${H(thDate(x.probationEnd))}) ระหว่างทดลองงานนายจ้างประเมินผลงาน และบอกเลิกสัญญาได้โดยบอกกล่าวล่วงหน้าตามกฎหมาย` : 'ไม่มีระยะทดลองงาน'}</p>
      <p><b>ข้อ 3 ค่าจ้าง</b> ค่าจ้างอัตรา ${blank(x.wage, 120)} บาท ${H(PAY[x.payType] || '')} จ่าย ${blank(f.payday, 200)} โดย ${H(f.payMethod || 'โอนเข้าบัญชีธนาคารของลูกจ้าง')} นายจ้างหักภาษีเงินได้ เงินสมทบประกันสังคม และรายการที่กฎหมายอนุญาตเท่านั้น</p>
      <p><b>ข้อ 4 เวลาทำงาน</b> ทำงานตามตารางงาน (กะ) ที่นายจ้างประกาศ เวลาทำงานปกติ ${H(st.shiftStart || '……')} – ${H(st.shiftEnd || '……')} น. หรือตามกะ ไม่เกินวันละ 8 ชั่วโมง สัปดาห์ละไม่เกิน 48 ชั่วโมง มีเวลาพักไม่น้อยกว่า 1 ชั่วโมง การทำงานล่วงเวลาต้องได้รับความยินยอมจากลูกจ้าง และได้รับค่าตอบแทนตามกฎหมาย</p>
      <p><b>ข้อ 5 วันหยุดและวันลา</b> ลูกจ้างมีสิทธิ์วันหยุดประจำสัปดาห์ วันหยุดตามประเพณี วันหยุดพักผ่อนประจำปี และวันลาประเภทต่าง ๆ ตามข้อบังคับเกี่ยวกับการทำงานและกฎหมาย</p>
      <p><b>ข้อ 6 ข้อบังคับเกี่ยวกับการทำงาน</b> ลูกจ้างได้รับทราบและตกลงปฏิบัติตามข้อบังคับเกี่ยวกับการทำงานของนายจ้าง${rules ? ` ฉบับที่ ${H(rules.version)}${rules.effective ? ' (มีผล ' + H(thDate(rules.effective)) + ')' : ''}` : ''} รวมทั้งฉบับที่แก้ไขและประกาศภายหลัง</p>
      <p><b>ข้อ 7 ความลับและข้อมูลส่วนบุคคล</b> ลูกจ้างจะรักษาความลับทางการค้า สูตร ราคา และข้อมูลส่วนบุคคลของลูกค้าและพนักงาน ทั้งระหว่างและหลังการจ้าง นายจ้างเก็บและใช้ข้อมูลส่วนบุคคลของลูกจ้างเพื่อการจ้างงาน การจ่ายค่าจ้าง ภาษี และประกันสังคม ตามพระราชบัญญัติคุ้มครองข้อมูลส่วนบุคคล พ.ศ. 2562</p>
      <p><b>ข้อ 8 การสิ้นสุดสัญญา</b> ฝ่ายใดประสงค์จะเลิกสัญญา ต้องบอกกล่าวเป็นหนังสือล่วงหน้าไม่น้อยกว่าหนึ่งงวดการจ่ายค่าจ้าง กรณีนายจ้างเลิกจ้าง ลูกจ้างได้รับค่าชดเชยตามพระราชบัญญัติคุ้มครองแรงงาน เว้นแต่เป็นกรณีตามมาตรา 119</p>
      <p><b>ข้อ 9</b> เรื่องใดที่สัญญานี้ไม่ได้กำหนด ให้เป็นไปตามข้อบังคับเกี่ยวกับการทำงานและกฎหมายแรงงาน สัญญานี้ทำขึ้นสองฉบับมีข้อความตรงกัน คู่สัญญาได้อ่านและเข้าใจแล้ว จึงลงลายมือชื่อไว้เป็นสำคัญ และต่างเก็บไว้ฝ่ายละหนึ่งฉบับ</p>
      <div class="sign"><div>ลงชื่อ <span class="ln"></span> นายจ้าง<br>(${f.signerName ? H(f.signerName) : '<span class="ln" style="min-width:200px"></span>'})</div>
      <div>ลงชื่อ <span class="ln"></span> ลูกจ้าง<br>(${blank(nameOf(e), 200)})</div>
      <div>ลงชื่อ <span class="ln"></span> พยาน<br>(<span class="ln" style="min-width:200px"></span>)</div>
      <div>ลงชื่อ <span class="ln"></span> พยาน<br>(<span class="ln" style="min-width:200px"></span>)</div></div>${foot(e, 'contract')}`;
  }
  function docRules(e, f, rules) {
    const head = `<div class="muted c">ฉบับที่ ${H(rules.version)}${rules.effective ? ' · มีผลตั้งแต่ ' + H(thDate(rules.effective)) : ''}</div>`;
    return `<div class="pre">${H(rules.text)}</div>${head}
      <div class="page"><h1>ใบรับทราบข้อบังคับเกี่ยวกับการทำงาน</h1>${head}
      <p>ข้าพเจ้า <b>${blank(nameOf(e), 220)}</b> รหัสพนักงาน ${blank(e.code, 100)} ตำแหน่ง ${blank(posOf(e), 140)} สาขา ${blank(brOf(e).name || e.branch, 140)}</p>
      <p>ได้รับทราบ อ่าน และเข้าใจ ${H(rules.title || 'ข้อบังคับเกี่ยวกับการทำงาน')} ของ ${blank(f.legalName, 220)} ฉบับที่ ${H(rules.version)} ครบทุกหมวดแล้ว และตกลงจะปฏิบัติตามโดยเคร่งครัด ทั้งได้รับทราบว่าข้อบังคับนี้ปิดประกาศไว้ ณ สถานที่ทำงาน และขอดูได้ตลอดเวลา</p>
      <div class="sign"><div>ลงชื่อ <span class="ln"></span> ลูกจ้าง<br>(${blank(nameOf(e), 200)})<br>วันที่ <span class="ln" style="min-width:140px"></span></div>
      <div>ลงชื่อ <span class="ln"></span> ผู้ชี้แจง / HR<br>(<span class="ln" style="min-width:200px"></span>)<br>วันที่ <span class="ln" style="min-width:140px"></span></div></div>${foot(e, 'rules')}</div>`;
  }

  /* ---------- แผงในโปรไฟล์พนักงาน ---------- */
  function statusOf(kind, docs, rules) {
    const hit = docs.filter(d => String(d.label || '').startsWith(KIND[kind].label));
    if (!hit.length) return { ok: false, t: 'ยังไม่แนบ' };
    const last = hit[0];
    const when = (() => { try { return new Date(last.created_at).toLocaleDateString('th-TH', { dateStyle: 'medium' }); } catch (_) { return ''; } })();
    if (kind === 'rules' && rules) {
      const cur = hit.find(d => new RegExp('ฉบับที่ ' + rules.version + '(\\s|$)').test(String(d.label)));
      if (!cur) return { ok: false, t: 'เซ็นฉบับเก่า — ให้เซ็นฉบับที่ ' + rules.version };
    }
    return { ok: true, t: 'แนบแล้ว ' + when };
  }
  function css() {
    if (document.getElementById('od-css')) return;
    const s = document.createElement('style'); s.id = 'od-css';
    s.textContent = `.od-panel{margin:14px 0;padding:14px;border:1px solid var(--line);border-radius:14px;background:var(--surface)}.od-panel h4{margin:0 0 4px;font-size:16px}
      .od-note{font-size:12px;color:var(--muted);margin:0 0 10px}.od-row{display:flex;align-items:center;gap:8px;padding:8px 0;border-top:1px solid var(--line);flex-wrap:wrap}.od-row:first-of-type{border-top:0}
      .od-row .t{flex:1;min-width:160px;font-weight:600}.od-row .s{font-size:12px;color:var(--muted);display:block;font-weight:400}.od-row .s.ok{color:var(--ok,#1a7f4b)}.od-row .s.no{color:var(--warn,#b35c00)}
      .od-ov{position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:9999;display:flex;align-items:center;justify-content:center;padding:12px}
      .od-box{background:var(--surface,#fff);color:var(--text,#111);border-radius:14px;max-width:760px;width:100%;max-height:92vh;overflow:auto;padding:16px}
      .od-box textarea{width:100%;min-height:340px;font:13px/1.6 inherit}.od-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}.od-grid .wide{grid-column:1/-1}
      @media(max-width:520px){.od-grid{grid-template-columns:1fr}.od-grid .wide{grid-column:auto}}`;
    document.head.appendChild(s);
  }
  function mount(empId) {
    if (!can()) return;
    const sh = document.querySelector('.scrim .sheet');
    if (!sh || sh.querySelector('.od-panel')) return;
    const anchor = sh.querySelector('.hr-doc-panel') || sh.querySelector('.actions');
    if (!anchor) return;
    css();
    const p = document.createElement('section');
    p.className = 'od-panel'; p.dataset.emp = empId;
    p.innerHTML = `<h4>📝 เอกสารรับเข้าทำงาน</h4><p class="od-note">กดพิมพ์ → ให้พนักงานเซ็นบนกระดาษ → สแกน/ถ่ายรูปแล้วกด "แนบฉบับเซ็นแล้ว" · เก็บใน Private Storage</p>
      ${Object.keys(KIND).map(k => `<div class="od-row" data-k="${k}"><span class="t">${H(KIND[k].title)}<span class="s" data-st>กำลังตรวจ…</span></span>
        <button type="button" class="btn sm" data-od-print="${k}">พิมพ์</button><label class="btn sm">แนบฉบับเซ็นแล้ว<input type="file" hidden data-od-file="${k}" accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/*"></label></div>`).join('')}
      <div class="od-row" data-od-admin hidden><span class="t"><span class="s">ข้อมูลนายจ้างบนเอกสาร · ข้อบังคับเกี่ยวกับการทำงาน</span></span><button type="button" class="btn sm" data-od-setup>ตั้งค่าแบบฟอร์ม</button></div>`;
    anchor.parentNode.insertBefore(p, anchor);
    p.addEventListener('click', ev => {
      const pr = ev.target.closest('[data-od-print]'); if (pr) { ev.preventDefault(); print(pr.dataset.odPrint, empId); }
      if (ev.target.closest('[data-od-setup]')) { ev.preventDefault(); setup(); }
    });
    p.addEventListener('change', ev => { const f = ev.target.closest('[data-od-file]'); if (f && f.files[0]) upload(p, f.dataset.odFile, f.files[0], f); });
    refresh(p);
  }
  async function refresh(p) {
    const set = (k, st) => { const el = p.querySelector(`.od-row[data-k="${k}"] [data-st]`); if (el) { el.textContent = st.t; el.className = 's ' + (st.ok ? 'ok' : 'no'); } };
    try {
      const [f, d] = await Promise.all([forms().catch(() => null), api(DOCS + '?action=list&employeeId=' + encodeURIComponent(p.dataset.emp))]);
      const docs = (d.documents || d.docs || d.items || []).slice().sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
      Object.keys(KIND).forEach(k => set(k, statusOf(k, docs, f && f.rules)));
      if (f && f.canEdit) p.querySelector('[data-od-admin]').hidden = false;
      if (f && !f.rules) set('rules', { ok: false, t: 'ยังไม่ได้ตั้งข้อบังคับ' + (f.canEdit ? ' — กด "ตั้งค่าแบบฟอร์ม"' : ' — ให้ Owner / HR Manager ตั้งก่อน') });
    } catch (e) { Object.keys(KIND).forEach(k => set(k, { ok: false, t: e.message })); }
  }
  async function upload(p, kind, file, input) {
    const el = p.querySelector(`.od-row[data-k="${kind}"] [data-st]`);
    try {
      el.textContent = 'กำลังอัปโหลด…';
      const f = await forms().catch(() => null), rules = f && f.rules;
      const fd = new FormData();
      fd.append('employeeId', p.dataset.emp); fd.append('category', KIND[kind].cat);
      fd.append('label', KIND[kind].label + (kind === 'rules' && rules ? ` ฉบับที่ ${rules.version}` : '') + ' ' + today());
      fd.append('file', file, file.name);
      await api(DOCS, { method: 'POST', body: fd });
      toast('แนบ ' + KIND[kind].title + ' แล้ว');
    } catch (e) { toast(e.message); }
    input.value = '';
    refresh(p);
  }
  async function print(kind, empId) {
    const e = empOf(empId);
    if (kind === 'contract') return contractForm(e);
    const w = window.open('', '_blank');   // เปิดทันทีตอนกด ไม่งั้นเบราว์เซอร์บล็อก
    if (!w) { toast('เบราว์เซอร์บล็อกหน้าต่างใหม่ — อนุญาตป๊อปอัปแล้วลองอีกครั้ง'); return; }
    w.document.write('<p style="font:15px system-ui;padding:24px">กำลังเตรียมเอกสาร…</p>');
    let f; try { f = await forms(); } catch (err) { w.close(); toast(err.message); return; }
    const emp = f.employer || {};
    if (kind === 'app') return openDoc(w, 'ใบสมัครงาน ' + nameOf(e), docApp(e, emp));
    if (!f.rules) { w.close(); toast(f.canEdit ? 'ยังไม่ได้ตั้งข้อบังคับ — กด "ตั้งค่าแบบฟอร์ม"' : 'ยังไม่ได้ตั้งข้อบังคับ — ให้ Owner / HR Manager ตั้งก่อน'); return; }
    openDoc(w, 'ข้อบังคับเกี่ยวกับการทำงาน ' + nameOf(e), docRules(e, emp, f.rules));
  }
  function overlay(html) {
    css();
    const ov = document.createElement('div'); ov.className = 'od-ov';
    ov.innerHTML = `<div class="od-box" role="dialog" aria-modal="true">${html}</div>`;
    ov.addEventListener('click', ev => { if (ev.target === ov || ev.target.closest('[data-od-x]')) ov.remove(); });
    document.body.appendChild(ov);
    return ov;
  }
  async function contractForm(e) {
    let f; try { f = await forms(); } catch (err) { toast(err.message); return; }
    const emp = f.employer || {}, start = e.startDate || today();
    const pd = Number(emp.probationDays ?? 119);
    const wage = money(e.rate);   // ไม่มีสิทธิ์เห็นเงินเดือน = XXXX → ว่าง (เขียนมือ)
    const ov = overlay(`<h3 style="margin-top:0">พิมพ์สัญญาจ้าง · ${H(nameOf(e))}</h3><p class="od-note">ตรวจข้อมูลก่อนพิมพ์ · ช่องที่ว่างจะพิมพ์เป็นเส้นให้เขียนมือ</p>
      <div class="od-grid"><div class="field"><label>วันเริ่มงาน</label><input type="date" data-x="startDate" value="${H(start)}"></div>
      <div class="field"><label>ทดลองงาน (วัน · 0 = ไม่มี · ไม่เกิน 119)</label><input type="number" min="0" max="119" data-x="probationDays" value="${H(pd)}"></div>
      <div class="field"><label>ค่าจ้าง (บาท)</label><input inputmode="decimal" data-x="wage" value="${H(wage)}" placeholder="${String(e.rate) === 'XXXX' ? 'ไม่มีสิทธิ์เห็น — เว้นว่างให้เขียนมือ' : ''}"></div>
      <div class="field"><label>รูปแบบค่าจ้าง</label><select data-x="payType">${Object.entries(PAY).map(([k, v]) => `<option value="${k}"${(e.payType || 'monthly') === k ? ' selected' : ''}>${v}</option>`).join('')}</select></div>
      <div class="field"><label>วันที่ทำสัญญา</label><input type="date" data-x="signDate" value="${H(today())}"></div></div>
      ${emp.legalName ? '' : '<p class="od-note" style="color:var(--warn,#b35c00)">ยังไม่ได้ตั้งชื่อนายจ้าง — จะพิมพ์เป็นช่องว่าง (ตั้งได้ที่ "ตั้งค่าแบบฟอร์ม")</p>'}
      <div class="actions"><button class="btn" data-od-x>ยกเลิก</button><span class="grow"></span><button class="btn primary" data-od-go>พิมพ์สัญญา</button></div>`);
    ov.querySelector('[data-od-go]').onclick = () => {
      const x = {}; ov.querySelectorAll('[data-x]').forEach(i => { x[i.dataset.x] = i.value.trim(); });
      x.probationDays = Math.max(0, Math.min(119, Math.round(Number(x.probationDays) || 0)));
      x.probationEnd = x.startDate && x.probationDays ? addDays(x.startDate, x.probationDays - 1) : '';
      x.wage = money(x.wage);
      const w = window.open('', '_blank');
      if (!w) { toast('เบราว์เซอร์บล็อกหน้าต่างใหม่ — อนุญาตป๊อปอัปแล้วลองอีกครั้ง'); return; }
      openDoc(w, 'สัญญาจ้าง ' + nameOf(e), docContract(e, emp, x, f.rules));
      ov.remove();
    };
  }
  async function setup() {
    let f; try { f = await forms(true); } catch (err) { toast(err.message); return; }
    if (!f.canEdit) { toast('แก้ได้เฉพาะ Owner / HR Manager'); return; }
    const e = f.employer || {}, r = f.rules || {};
    const inp = (k, label, extra = '') => `<div class="field ${extra}"><label>${label}</label><input data-e="${k}" value="${H(e[k] ?? '')}"></div>`;
    const ov = overlay(`<h3 style="margin-top:0">ตั้งค่าแบบฟอร์มรับเข้าทำงาน</h3>
      <h4>ข้อมูลนายจ้าง (พิมพ์บนสัญญา / ใบสมัคร / ข้อบังคับ)</h4>
      <div class="od-grid">${inp('legalName', 'ชื่อนายจ้าง / นิติบุคคล (ชื่อตามทะเบียน)', 'wide')}${inp('address', 'ที่อยู่สำนักงาน', 'wide')}${inp('taxId', 'เลขประจำตัวผู้เสียภาษี (13 หลัก)')}${inp('phone', 'โทรศัพท์')}
      ${inp('signerName', 'ผู้ลงนามแทนนายจ้าง')}${inp('signerTitle', 'ตำแหน่งผู้ลงนาม')}${inp('payday', 'วันจ่ายค่าจ้าง เช่น ทุกวันสุดท้ายของเดือน')}${inp('payMethod', 'วิธีจ่าย เช่น โอนเข้าบัญชีธนาคาร')}
      <div class="field"><label>ทดลองงานปกติ (วัน · ไม่เกิน 119)</label><input type="number" min="0" max="119" data-e="probationDays" value="${H(e.probationDays ?? 119)}"></div></div>
      <div class="actions"><span class="grow"></span><button class="btn primary" data-od-save-e>บันทึกข้อมูลนายจ้าง</button></div>
      <h4>ข้อบังคับเกี่ยวกับการทำงาน ${r.version ? `<span class="muted">(ฉบับที่ ${H(r.version)}${r.updatedBy ? ' · แก้โดย ' + H(r.updatedBy) : ''})</span>` : ''}</h4>
      <p class="od-note">กฎหมายบังคับเมื่อมีลูกจ้างตั้งแต่ 10 คน (มาตรา 108) — ต้องเป็นภาษาไทย ประกาศภายใน 15 วัน และปิดประกาศที่สถานที่ทำงาน · บันทึกแต่ละครั้ง = ฉบับใหม่ พนักงานต้องเซ็นรับทราบฉบับใหม่ · ร่างจากระบบเป็นจุดเริ่มต้น ควรให้ผู้รู้กฎหมายแรงงานตรวจก่อนประกาศใช้</p>
      <div class="od-grid"><div class="field"><label>วันที่มีผล</label><input type="date" data-r="effective" value="${H(r.effective || today())}"></div>
      <div class="field" style="align-self:end"><button type="button" class="btn" data-od-draft>ร่างจากค่าที่ตั้งในระบบ</button></div></div>
      <textarea data-r="text" placeholder="กด &quot;ร่างจากค่าที่ตั้งในระบบ&quot; เพื่อเริ่ม">${H(r.text || '')}</textarea>
      <div class="actions"><button class="btn" data-od-x>ปิด</button><span class="grow"></span><button class="btn primary" data-od-save-r>บันทึกเป็นฉบับใหม่</button></div>`);
    const val = sel => { const o = {}; ov.querySelectorAll(sel).forEach(i => { o[i.dataset.e || i.dataset.r] = i.value; }); return o; };
    ov.querySelector('[data-od-draft]').onclick = () => {
      const ta = ov.querySelector('[data-r="text"]');
      if (ta.value.trim() && !confirmReplace(ta)) return;
      ta.value = draftRules({ ...e, ...val('[data-e]') });
    };
    const save = async (btn, k, v) => {
      btn.disabled = true;
      try { await api(FORMS + '?action=save', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ k, v }) }); await forms(true); toast('บันทึกแล้ว'); if (k === 'work_rules') { ov.remove(); document.querySelectorAll('.od-panel').forEach(refresh); } }
      catch (err) { toast(err.message); }
      finally { btn.disabled = false; }
    };
    ov.querySelector('[data-od-save-e]').onclick = ev => save(ev.target, 'employer', val('[data-e]'));
    ov.querySelector('[data-od-save-r]').onclick = ev => save(ev.target, 'work_rules', val('[data-r]'));
  }
  // ไม่ใช้ confirm() ของเบราว์เซอร์ (บล็อกหน้าจอบน iPad/LINE) — กดซ้ำภายใน 3 วิ = ยืนยัน
  function confirmReplace(ta) {
    if (ta.dataset.odArm && Date.now() - Number(ta.dataset.odArm) < 3000) { delete ta.dataset.odArm; return true; }
    ta.dataset.odArm = String(Date.now()); toast('มีข้อความอยู่แล้ว — กด "ร่างจากค่าที่ตั้งในระบบ" อีกครั้งเพื่อแทนที่');
    return false;
  }

  window.OnboardDocs = { draftRules, docContract, docApp, docRules, statusOf };
  if (typeof openEmp === 'function') {
    const orig = openEmp;
    openEmp = function (id) {
      const r = orig.apply(this, arguments);
      if (id) setTimeout(() => mount(String(id)), 30);
      return r;
    };
  }
})();
