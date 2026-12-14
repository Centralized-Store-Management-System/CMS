/* fin-tax-export.js — ส่งออก PDF / Excel ของ "รายงานภาษีซื้อ–ภาษีขาย" และ "ภาษีหัก ณ ที่จ่าย" (14 ธ.ค. 2569 · เจ้าของร้าน)
 * ใช้ตัวสร้างเอกสารของหลังร้าน (js/report-export.js → window.ReportExport) หน้าตาชุดเดียวกับ Statement ค่าใช้จ่าย
 * ข้อมูล = ชุดเดียวกับที่หน้าจอแสดง (action tax-report ของเดือนที่เลือก) ไม่ดึงเพิ่ม · อ่านอย่างเดียว
 * รายงานภาษีซื้อเรียงคอลัมน์ตามแบบรายงานภาษีซื้อของกรมสรรพากร: วันที่ใบกำกับ · เลขที่ · ผู้ขาย · เลขผู้เสียภาษี · สนญ./สาขา · มูลค่า · ภาษี */
(function () {
  'use strict';
  const F = window.FIN; if (!F) return;
  const n = v => Math.round(Number(v || 0) * 100) / 100;
  const sum = (l, k) => n(l.reduce((a, x) => a + Number(x[k] || 0), 0));
  const d10 = v => (v ? F.d10(v) : '');
  const thD = v => (v ? F.thDate(d10(v)) : '');
  const baht = v => Number(v || 0).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' บาท';
  const brOf = x => F.branch(x.branch_code, x.department);
  const partnerBranch = x => x.partner_branch ? (/^0+$/.test(x.partner_branch) ? 'สำนักงานใหญ่' : 'สาขา ' + x.partner_branch) : '';
  function due(p, day) { const [y, m] = p.split('-').map(Number); const ny = m === 12 ? y + 1 : y, nm = m === 12 ? 1 : m + 1; return ny + '-' + String(nm).padStart(2, '0') + '-' + String(day).padStart(2, '0'); }
  const company = () => (F.session && F.session.company && F.session.company.name) || '';
  const base = (data, key, title) => ({
    key, title, landscape: true, shop: company(),
    docNo: `${key}-${data.period.replace('-', '')}`,
    period: 'เดือนภาษี ' + F.monthName(data.period),
    branch: 'ทุกสาขา (รวมทั้งบริษัท)',
    lock: 'รายการที่ตรวจแล้ว / ยื่นแล้ว ของเดือนนี้',
    fileName: `${title} ${data.period}`,
    signers: ['ผู้จัดทำ', 'ผู้ตรวจสอบ (บัญชี)', 'ผู้อนุมัติ'],
  });

  function vatRep(data) {
    const t = data.totals, out = data.items.filter(x => x.tax_type === 'vat_output'), inp = data.items.filter(x => x.tax_type === 'vat_input');
    const money = (k, w = 13) => ({ h: k, w, t: 'money' });
    return {
      ...base(data, 'VAT', 'รายงานภาษีซื้อ–ภาษีขาย'),
      kpis: [['ภาษีขาย', baht(t.vat_output)], ['ภาษีซื้อ', baht(t.vat_input)], [t.vat_net >= 0 ? 'ต้องชำระ' : 'ชำระเกิน (ขอคืน / ยกไป)', baht(Math.abs(t.vat_net))], ['กำหนดยื่น ภ.พ.30', thD(due(data.period, 23))]],
      sheets: [
        { name: 'ภาษีขาย', heading: 'รายงานภาษีขาย',
          cols: [{ h: 'ลำดับ', w: 7, t: 'int' }, { h: 'วันที่', w: 12 }, { h: 'เลขที่เอกสาร', w: 18 }, { h: 'ชื่อผู้ซื้อ', w: 26 }, { h: 'เลขประจำตัวผู้เสียภาษี', w: 17 }, { h: 'สาขาของร้าน', w: 18 }, money('มูลค่าสินค้า/บริการ', 15), money('ภาษีขาย')],
          rows: out.map((x, i) => [i + 1, thD(x.document_date), x.document_number || '', x.partner_name || 'ขายหน้าร้าน', x.partner_tax_id || '', brOf(x), n(x.tax_base), n(x.tax_amount)]),
          total: ['รวม ' + out.length + ' รายการ', '', '', '', '', '', n(t.sales_base), n(t.vat_output)], sumCols: [6, 7] },
        { name: 'ภาษีซื้อ', heading: 'รายงานภาษีซื้อ',
          cols: [{ h: 'ลำดับ', w: 7, t: 'int' }, { h: 'วันที่ใบกำกับ', w: 12 }, { h: 'เลขที่ใบกำกับภาษี', w: 17 }, { h: 'ชื่อผู้ขาย', w: 26 }, { h: 'เลขประจำตัวผู้เสียภาษี', w: 17 }, { h: 'สนญ. / สาขา', w: 12 }, { h: 'เอกสารในระบบ', w: 18 }, money('มูลค่าสินค้า/บริการ', 15), money('ภาษีซื้อ')],
          rows: inp.map((x, i) => [i + 1, thD(x.tax_invoice_date || x.document_date), x.tax_invoice_no || '', x.partner_name || x.reference || '', x.partner_tax_id || '', partnerBranch(x), (x.document_number || '') + ' · ' + brOf(x), n(x.tax_base), n(x.tax_amount)]),
          total: ['รวม ' + inp.length + ' รายการ', '', '', '', '', '', '', n(t.purchase_base), n(t.vat_input)], sumCols: [7, 8] },
      ],
      note: 'ภาษีซื้อแสดงเฉพาะใบกำกับภาษีเต็มรูปที่ขอคืนได้ · ใบกำกับอย่างย่อ / ไม่มีใบกำกับ บันทึกเป็นค่าใช้จ่ายเต็มจำนวน ไม่อยู่ในรายงานนี้ · ' +
        'รายการที่ยังไม่มีเลขที่ใบกำกับเป็นเอกสารที่ลงบัญชีก่อนเริ่มเก็บเลขที่ใบกำกับ (14 ธ.ค. 2569)',
    };
  }

  const FORMS = [['PND3', 'ภ.ง.ด.3 — หักบุคคลธรรมดา', 'pnd3'], ['PND53', 'ภ.ง.ด.53 — หักนิติบุคคล', 'pnd53'], ['WHT_RECEIVED', 'ลูกค้าหักเรา (เครดิตภาษี)', 'wht_received']];
  function whtRep(data) {
    const t = data.totals, w = data.items.filter(x => x.tax_type === 'wht');
    const cols = (who) => [{ h: 'ลำดับ', w: 7, t: 'int' }, { h: 'วันที่', w: 12 }, { h: 'เลขที่เอกสาร', w: 18 }, { h: who, w: 28 }, { h: 'เลขประจำตัวผู้เสียภาษี', w: 17 }, { h: 'สาขาของร้าน', w: 18 }, { h: 'อัตรา (%)', w: 9, t: 'num' }, { h: 'เงินได้ที่จ่าย', w: 15, t: 'money' }, { h: 'ภาษีที่หัก', w: 13, t: 'money' }];
    return {
      ...base(data, 'WHT', 'รายงานภาษีหัก ณ ที่จ่าย'),
      kpis: [['ภ.ง.ด.3', baht(t.pnd3)], ['ภ.ง.ด.53', baht(t.pnd53)], ['ลูกค้าหักเรา', baht(t.wht_received)], ['กำหนดนำส่ง', thD(due(data.period, 15))]],
      sheets: FORMS.map(([code, heading, key]) => {
        const l = w.filter(x => x.tax_form_code === code);
        return { name: heading.split(' — ')[0].slice(0, 31), heading, cols: cols(code === 'WHT_RECEIVED' ? 'ชื่อผู้หัก (ลูกค้า)' : 'ชื่อผู้รับเงิน'),
          rows: l.map((x, i) => [i + 1, thD(x.document_date), x.document_number || '', x.partner_name || x.reference || '', x.partner_tax_id || '', brOf(x), n(x.tax_rate), n(x.tax_base), n(x.tax_amount)]),
          total: ['รวม ' + l.length + ' รายการ', '', '', '', '', '', '', sum(l, 'tax_base'), n(t[key])], sumCols: [7, 8] };
      }),
      note: 'เงินได้ที่จ่าย = ฐานก่อน VAT ตามเอกสาร · ภาษีที่หักไม่ลดค่าใช้จ่ายในงบกำไรขาดทุน (เป็นเงินที่บริษัทนำส่งแทนผู้รับเงิน) · ใช้ตัวเลขนี้กรอกแบบที่ระบบ e-Filing ของกรมสรรพากร',
    };
  }

  /** kind = 'vat' | 'wht' · fmt = 'pdf' | 'xlsx' */
  F.taxExport = async function (kind, fmt, data) {
    const rx = window.ReportExport;
    if (!rx) { F.toast('สร้างไฟล์ได้เมื่อเปิดจากเมนู Finance ในหลังร้าน', 'bad'); return; }
    const rep = kind === 'vat' ? vatRep(data) : whtRep(data);
    if (fmt === 'pdf') return rx.toPdf(rep, data.period);
    return rx.toExcel(rep, data.period);
  };
  F.taxExportRep = { vatRep, whtRep };   // ให้ชุดทดสอบตรวจได้
})();
