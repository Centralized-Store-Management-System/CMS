// ประเภทหัก ณ ที่จ่าย → ข้อในใบ 50 ทวิ + อัตรา + แบบที่ยื่น (14 ธ.ค. 2569 · เจ้าของร้าน)
// ผู้รับเงินเป็นนิติบุคคล = ภ.ง.ด.53 เสมอ · บุคคลธรรมดา = ภ.ง.ด.3 (ดอกเบี้ย/เงินปันผล = ภ.ง.ด.2)
// ข้อในใบ 50 ทวิ: 1–3 = มาตรา 40(1)–(3) · 4a = ดอกเบี้ย · 4b1.x / 4b2.x = เงินปันผล · 5 = คำสั่งฯ มาตรา 3 เตรส · 6 = อื่น ๆ (ระบุ)
// อัตราเป็นค่าเริ่มต้นตามที่ใช้ทั่วไป — แก้ได้ในฟอร์ม · ควรให้ผู้ทำบัญชียืนยันกรณีพิเศษ
export type WhtType = { key: string; label: string; rate: number; rate_person: number | null; code: string; print: string; where: string; group: number };
export const WHT_TYPES: WhtType[] = [
  { key: "transport", label: "ค่าขนส่งสินค้า", rate: 1, rate_person: 1, code: "5", print: "ค่าขนส่ง", where: "ข้อ 5 · ระบุ \"ค่าขนส่ง\"", group: 1 },
  { key: "insurance", label: "ค่าเบี้ยประกันวินาศภัย", rate: 1, rate_person: null, code: "5", print: "ค่าเบี้ยประกันวินาศภัย", where: "ข้อ 5 · ระบุ \"ค่าเบี้ยประกันวินาศภัย\"", group: 1 },
  { key: "interest", label: "ดอกเบี้ยเงินฝาก / ตั๋วเงิน", rate: 1, rate_person: 15, code: "4a", print: "", where: "ข้อ 4 (ก) ดอกเบี้ย", group: 1 },
  { key: "advertising", label: "ค่าโฆษณา", rate: 2, rate_person: 2, code: "5", print: "ค่าโฆษณา", where: "ข้อ 5 · ระบุ \"ค่าโฆษณา\"", group: 2 },
  { key: "service", label: "ค่าบริการทั่วไป", rate: 3, rate_person: 3, code: "5", print: "ค่าบริการ", where: "ข้อ 5 · ระบุ \"ค่าบริการ\"", group: 3 },
  { key: "hire", label: "ค่าจ้างทำของ / รับเหมา", rate: 3, rate_person: 3, code: "5", print: "ค่าจ้างทำของ", where: "ข้อ 5 · ระบุ \"ค่าจ้างทำของ\"", group: 3 },
  { key: "professional", label: "ค่าวิชาชีพอิสระ (บัญชี กฎหมาย ที่ปรึกษา)", rate: 3, rate_person: 3, code: "6", print: "ค่าวิชาชีพอิสระ", where: "ข้อ 6 อื่น ๆ · ระบุ \"ค่าวิชาชีพอิสระ\"", group: 3 },
  { key: "commission", label: "ค่านายหน้า / ค่าธรรมเนียม", rate: 3, rate_person: 3, code: "2", print: "ค่านายหน้า", where: "ข้อ 2 · มาตรา 40 (2)", group: 3 },
  { key: "royalty", label: "ค่าลิขสิทธิ์ / Royalty", rate: 3, rate_person: 3, code: "3", print: "ค่าลิขสิทธิ์", where: "ข้อ 3 · มาตรา 40 (3)", group: 3 },
  { key: "promotion", label: "รางวัล / ส่วนลด เพื่อส่งเสริมการขาย", rate: 3, rate_person: 3, code: "5", print: "รางวัลส่งเสริมการขาย", where: "ข้อ 5 · ระบุ \"รางวัลส่งเสริมการขาย\"", group: 3 },
  { key: "rent", label: "ค่าเช่าทรัพย์สิน (อาคาร พื้นที่ เครื่อง)", rate: 5, rate_person: 5, code: "5", print: "ค่าเช่า", where: "ข้อ 5 · ระบุ \"ค่าเช่า\"", group: 5 },
  { key: "prize", label: "รางวัลประกวด แข่งขัน ชิงโชค", rate: 5, rate_person: 5, code: "5", print: "รางวัลการประกวด/ชิงโชค", where: "ข้อ 5 · ระบุ \"รางวัลการประกวด/ชิงโชค\"", group: 5 },
  { key: "dividend", label: "เงินปันผล / ส่วนแบ่งกำไร", rate: 10, rate_person: 10, code: "4b1.3", print: "", where: "ข้อ 4 (ข) · ติ๊กอัตราภาษีเงินได้นิติบุคคลของบริษัทผู้จ่ายให้ตรงจริง", group: 10 },
];
export const WHT_KEYS = ["none", ...WHT_TYPES.map(t => t.key)];
export const typeOf = (k: unknown) => WHT_TYPES.find(t => t.key === k) || null;
/** เลข 13 หลักขึ้นต้น 0 = นิติบุคคล (เลขทะเบียนนิติบุคคล) */
export const isJuristic = (taxId: unknown, partnerType?: unknown) => /^0\d{12}$/.test(String(taxId || "")) || /company|juristic|corp/i.test(String(partnerType || ""));
export function formFor(juristic: boolean, typeKey?: string) {
  if (juristic) return "pnd53";
  return typeKey === "interest" || typeKey === "dividend" ? "pnd2" : "pnd3";
}
/** อัตราตามผู้รับเงิน (บุคคลธรรมดาบางประเภทต่างจากนิติบุคคล · null = ไม่ใช้กับบุคคลธรรมดา) */
export function rateFor(t: WhtType, juristic: boolean) { return juristic ? t.rate : (t.rate_person ?? t.rate); }

const r2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
/** รายการในใบ 50 ทวิ จากบรรทัดของเอกสาร: รวมตามประเภทของรหัสค่าใช้จ่าย · ratio = สัดส่วนที่ใช้จริงตอนเคลียร์ */
export function planItems(lines: { description?: unknown; line_total?: unknown; wht_rate?: unknown; wht_amount?: unknown; wht_type?: unknown }[], juristic: boolean, ratio: number, payDate: string, fallbackRate: number) {
  const groups = new Map<string, { type: WhtType | null; amount: number; tax: number; rate: number; desc: string[] }>();
  for (const l of lines) {
    const t = typeOf(l.wht_type);
    if (l.wht_type === "none") continue;
    const k = t ? t.key : "_";
    const g = groups.get(k) || { type: t, amount: 0, tax: 0, rate: 0, desc: [] };
    const amount = Number(l.line_total) || 0, lineRate = Number(l.wht_rate) || 0;
    g.amount += amount;
    g.tax += Number(l.wht_amount) || 0;
    g.rate = lineRate || (t ? rateFor(t, juristic) : fallbackRate) || g.rate;
    if (l.description) g.desc.push(String(l.description));
    groups.set(k, g);
  }
  const out = [...groups.values()].filter(g => g.amount > 0).map(g => {
    const amount = r2(g.amount * ratio), rate = g.rate || 3;
    const tax = g.tax ? r2(g.tax * ratio) : r2(amount * rate / 100);
    return { type: g.type ? g.type.key : "", code: g.type ? g.type.code : "5", label: g.type ? (g.type.print || "") : g.desc.join(", ").slice(0, 200), pay_date: payDate, amount, rate, tax };
  });
  return out;
}

/** แก้ไขใบเดิมได้แค่ไหน: ยื่น ภ.ง.ด. งวดนั้นแล้ว → ยอดเงิน อัตรา ข้อ แบบที่ยื่น เปลี่ยนไม่ได้ (ยกเลิก + ออกใหม่ + ยื่นเพิ่มเติม)
 *  ชื่อ/เลขผู้เสียภาษีผู้รับเงินแก้ได้ แต่ต้องยื่นคำร้องแก้ไข (ป.ป.01) กับสรรพากรด้วย → คืนเป็นคำเตือน */
export function editCheck(old: Record<string, any>, next: Record<string, any>, filed: boolean): { block: string; warn: string } {
  if (!filed) return { block: "", warn: "" };
  const money = (c: Record<string, any>) => JSON.stringify({ f: c.form_type, i: (c.items || []).map((x: any) => [x.code, Number(x.amount), Number(x.rate), Number(x.tax)]) });
  if (money(old) !== money(next)) return { block: "ยื่น ภ.ง.ด. ของรายการนี้แล้ว — ยอดเงิน อัตรา ประเภทเงินได้ หรือแบบที่ยื่นแก้ในใบเดิมไม่ได้ ให้ยกเลิกฉบับนี้แล้วออกฉบับใหม่ และยื่นแบบเพิ่มเติมกับสรรพากร", warn: "" };
  const who = (c: Record<string, any>) => JSON.stringify([String((c.payee || {}).name || ""), String((c.payee || {}).tax_id || "")]);
  return { block: "", warn: who(old) !== who(next) ? "ยื่น ภ.ง.ด. แล้ว — แก้ชื่อ/เลขผู้เสียภาษีผู้รับเงิน ต้องยื่นคำร้องขอแก้ไข (ป.ป.01) กับสรรพากรด้วย" : "" };
}
