// รายการสิ้นเดือน (12 ธ.ค. 2569) — Owner กดครั้งเดียว ระบบสร้างสมุดรายวัน "รออนุมัติ" ต่อสาขา:
//   วัตถุดิบใช้ไป (จากสต็อก "รับเบิก": เบิกใช้ / ของเสีย / ปรับยอด · มูลค่า = จำนวน × ต้นทุนต่อหน่วย) Dr 5001/5002/5006  Cr 1200
//   ตัดจำหน่ายเงินลงทุนเปิดร้าน (ข้อมูลสาขา: investment / amortMonths)                              Dr 5801  Cr 1590
//   ยอดขาย (ปิดยอดรายวัน: เงินสด อื่น ๆ → 1000 · QR บัตร → 1010 · เดลิเวอรี่ → 1100)               Cr 4010 / 4020 (+ 2100 ถ้าจด VAT)
// ตัวเลขคิดที่เซิร์ฟเวอร์จากข้อมูลหลังร้าน · ลงบัญชีแล้ว = ไม่สร้างซ้ำ · ยังไม่อนุมัติ = สร้างใหม่แทน
import { audit, db, fail, num, round2, text, todayBangkok, Tx } from "./util.ts";
import { User } from "./auth.ts";
import { sheetRows } from "./payroll.ts";
import { entriesOf, lastDay, replaceEntries, SysEntry } from "./sys-journal.ts";
import { monthEndDepreciation } from "./assets.ts";

const MONTH = /^[0-9]{4}-(0[1-9]|1[0-2])$/;
const counted = (s: string) => !s || s === "อนุมัติ";

export async function monthEndData(sql: Tx, m: string, vat: boolean) {
  const [moves, sales, branches] = await Promise.all([sheetRows(sql, "รับเบิก"), sheetRows(sql, "ยอดขายรายวัน"), sheetRows(sql, "สาขา")]);
  const stock: Record<string, { issue: number; waste: number; adj: number }> = {};
  moves.filter(x => counted(x.status) && String(x.date).startsWith(m) && x.branch).forEach(x => {
    const v = num(x.qty) * num(x.unitCost), s = stock[x.branch] = stock[x.branch] || { issue: 0, waste: 0, adj: 0 };
    if (x.type === "เบิกใช้") s.issue += v; else if (x.type === "ของเสีย") s.waste += v; else if (x.type === "ปรับยอด") s.adj -= v;
  });
  const sale: Record<string, { cash: number; bank: number; delivery: number }> = {};
  sales.filter(x => String(x.date).startsWith(m) && x.branch).forEach(x => {
    const s = sale[x.branch] = sale[x.branch] || { cash: 0, bank: 0, delivery: 0 };
    s.cash += num(x.cash) + num(x.other); s.bank += num(x.qr) + num(x.card); s.delivery += num(x.delivery);
  });
  const end = lastDay(m), entries: SysEntry[] = [];
  for (const [b, s] of Object.entries(stock)) {
    const tot = round2(s.issue + s.waste + s.adj); if (!round2(s.issue) && !round2(s.waste) && !round2(s.adj)) continue;
    entries.push({ key: `stock:${m}:${b}`, date: end, source_type: "stock", branch_code: b, department: null, description: `วัตถุดิบใช้ไป ${m} · ${b}`,
      lines: [{ code: "5001", debit: s.issue, description: "วัตถุดิบที่เบิกใช้" }, { code: "5002", debit: s.waste, description: "ของเสีย / หมดอายุ" },
        s.adj >= 0 ? { code: "5006", debit: s.adj, description: "ส่วนต่างจากการตรวจนับ (ขาด)" } : { code: "5006", credit: -s.adj, description: "ส่วนต่างจากการตรวจนับ (เกิน)" },
        tot >= 0 ? { code: "1200", credit: tot, description: "ตัดสต็อกวัตถุดิบ" } : { code: "1200", debit: -tot, description: "เพิ่มสต็อกวัตถุดิบ" }] });
  }
  for (const br of branches) {
    const inv = num(br.investment), months = num(br.amortMonths) || 72, open = String(br.openDate || "").slice(0, 10);
    if (!br.code || !inv || br.status === "ปิด" || (open && open > end)) continue;
    const v = round2(inv / months);
    entries.push({ key: `amort:${m}:${br.code}`, date: end, source_type: "amort", branch_code: br.code, department: null, description: `ตัดจำหน่ายเงินลงทุนเปิดร้าน ${m} · ${br.code}`,
      lines: [{ code: "5801", debit: v }, { code: "1590", credit: v }] });
  }
  for (const [b, s] of Object.entries(sale)) {
    const store = round2(s.cash + s.bank), del = round2(s.delivery), gross = round2(store + del); if (!gross) continue;
    const netS = vat ? round2(store / 1.07) : store, netD = vat ? round2(del / 1.07) : del, tax = round2(gross - netS - netD);
    entries.push({ key: `sales:${m}:${b}`, date: end, source_type: "sales", branch_code: b, department: null, description: `ยอดขาย ${m} · ${b} (จากปิดยอดรายวัน)`,
      lines: [{ code: "1000", debit: s.cash, description: "เงินสด + อื่น ๆ" }, { code: "1010", debit: s.bank, description: "โอน/QR + บัตร" }, { code: "1100", debit: del, description: "เดลิเวอรี่ (รอรับจากแพลตฟอร์ม)" },
        { code: "4010", credit: netS, description: "ยอดขายหน้าร้าน" }, { code: "4020", credit: netD, description: "ยอดขายเดลิเวอรี่" }, { code: "2100", credit: tax, description: "ภาษีขาย" }] });
  }
  return entries;
}

/** POST {action:"month-end.create", month} — Owner */
export async function monthEndCreate(body: Record<string, unknown>, u: User, rid: string) {
  if (u.role !== "owner" && u.role !== "verifier") fail(403, "สร้างรายการสิ้นเดือนได้เฉพาะ Owner / Finance Controller");   // จัดทำแล้วรอ Owner อนุมัติ (16 ธ.ค. 2569)
  const m = text(body.month, 7); if (!MONTH.test(m)) fail(400, "เดือนไม่ถูกต้อง");
  if (m >= todayBangkok().slice(0, 7)) fail(409, "สร้างได้เมื่อจบเดือนแล้ว");
  const entries = await monthEndData(db(), m, u.vatRegistered);
  return await db().begin(async (tx: Tx) => {
    const done: unknown[] = [], skipped: string[] = [];
    for (const kind of ["stock", "amort", "sales"]) {
      const mine = entries.filter(e => e.source_type === kind);
      for (const e of mine) {
        const ex = await entriesOf(tx, u.companyId, e.key);
        if (ex.some((x: Record<string, unknown>) => x.status === "posted" && x.source_key === e.key)) { skipped.push(e.key); continue; }
        done.push(...await replaceEntries(tx, u.companyId, "system", e.key, [e]));
      }
    }
    // ค่าเสื่อมราคาสินทรัพย์ถาวร (ทะเบียนสินทรัพย์ · 14 ธ.ค. 2569) Dr 5802 / Cr 1590 ต่อหน่วย
    const dep = await monthEndDepreciation(tx, u, m);
    skipped.push(...dep.skipped);
    await audit(tx, u, "create", "month_end", m, { created: done.length + dep.created, skipped }, rid);
    return { month: m, created: done.length + dep.created, skipped };
  });
}
