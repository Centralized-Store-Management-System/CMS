// Dashboard Vendor (16 ธ.ค. 2569 · เจ้าของร้าน): ผู้ขายที่มีมูลค่าสูง · ผู้ขายที่มีรายการเยอะ · สินค้า/รายการที่ซื้อเยอะที่สุดของแต่ละผู้ขาย
// ฐานตัวเลข = ค่าใช้จ่ายที่ปิดงาน/ลงบัญชีแล้วเท่านั้น (เหมือน P&L ไม่นับคำขอที่ยังไม่อนุมัติ) · ผูกผู้ขายด้วย partner_id (ไม่ใช่ชื่อที่พิมพ์)
//   1) ใบเสร็จตอนเคลียร์ (finance.expense_receipts.partner_id) — 1 ใบ = 1 รายการ · รายการ = หมวดค่าใช้จ่ายของใบ
//   2) เอกสารที่ผูกผู้ขายตรง (บิลผู้ขาย / ใบกำกับใบเดียว · documents.partner_id) ที่ไม่มีตารางใบเสร็จ — 1 เอกสาร = 1 รายการ · รายการ = คำอธิบายบรรทัด
// ยอด = ก่อน VAT ที่ขอคืนได้ (base) · ไม่ใช้ grand_total (กติกา P&L) · อ่านอย่างเดียว: Owner · ผู้อนุมัติ · ฝ่ายบัญชี · Controller
import { db, fail, num, round2, text, Tx } from "./util.ts";
import { User } from "./auth.ts";

const VIEW = ["owner", "approver", "accountant", "verifier", "viewer"];
const DONE = ["posted"];

export async function vendorInsights(url: URL, u: User) {
  if (!VIEW.includes(u.role)) fail(403, "Dashboard Vendor ดูได้เฉพาะ Owner ผู้อนุมัติ ฝ่ายบัญชี และ Controller");
  const months = Math.min(24, Math.max(1, Number(text(url.searchParams.get("months"), 3)) || 12));
  const top = Math.min(20, Math.max(3, Number(text(url.searchParams.get("top"), 3)) || 8));
  const sql = db();
  const rows = await lines(sql, u, months);
  return summarize(rows, months, top);
}

type Line = { partner_id: string; name: string; tax_id: string; branch: string; phone: string; item: string; amount: number; tx: string; at: string };

async function lines(sql: Tx, u: User, months: number): Promise<Line[]> {
  const since = await sql`select (date_trunc('month', (now() at time zone 'Asia/Bangkok')::date) - make_interval(months => ${months - 1}))::date as d`;
  const from = since[0].d;
  const rs = await sql`
    select r.partner_id::text, p.display_name as name, coalesce(p.tax_id, '') as tax_id, coalesce(nullif(p.branch_number, ''), '00000') as branch, coalesce(p.phone, '') as phone,
      coalesce(a.account_name, r.account_code) as item, r.base_amount as amount, 'r:' || r.id::text as tx, coalesce(r.receipt_date, d.document_date)::text as at
    from finance.expense_receipts r
    join finance.documents d on d.id = r.document_id and d.company_id = ${u.companyId}::uuid
    join finance.partners p on p.id = r.partner_id and p.company_id = ${u.companyId}::uuid
    left join finance.chart_of_accounts a on a.company_id = r.company_id and a.account_code = r.account_code
    where r.company_id = ${u.companyId}::uuid and d.status = any(${DONE}::text[]) and coalesce(r.receipt_date, d.document_date) >= ${from}::date
    union all
    select d.partner_id::text, p.display_name, coalesce(p.tax_id, ''), coalesce(nullif(p.branch_number, ''), '00000'), coalesce(p.phone, ''),
      coalesce(nullif(trim(l.description), ''), a.account_name, l.account_code, 'ไม่ระบุรายการ') as item,
      round(coalesce(l.quantity, 1) * coalesce(l.unit_price, 0) - coalesce(l.discount_amount, 0), 2) as amount, 'd:' || d.id::text as tx, d.document_date::text as at
    from finance.documents d
    join finance.partners p on p.id = d.partner_id and p.company_id = ${u.companyId}::uuid
    join finance.document_lines l on l.document_id = d.id
    left join finance.chart_of_accounts a on a.company_id = d.company_id and a.account_code = l.account_code
    where d.company_id = ${u.companyId}::uuid and d.status = any(${DONE}::text[]) and d.document_type in ('expense', 'bill', 'payment_voucher')
      and d.document_date >= ${from}::date
      and not exists (select 1 from finance.expense_receipts x where x.document_id = d.id)`;
  return rs.map((r: Record<string, unknown>) => ({ partner_id: String(r.partner_id), name: String(r.name || ""), tax_id: String(r.tax_id || ""), branch: String(r.branch || "00000"),
    phone: String(r.phone || ""), item: String(r.item || ""), amount: num(r.amount), tx: String(r.tx), at: String(r.at || "") }));
}

/** รวมตามผู้ขาย (แยกไว้ให้ทดสอบได้โดยไม่ต้องมีฐานข้อมูล) */
export function summarize(rows: Line[], months: number, top: number) {
  const V = new Map<string, { id: string; name: string; tax_id: string; branch: string; phone: string; total: number; txs: Set<string>; last: string; items: Map<string, { amount: number; txs: Set<string> }> }>();
  for (const r of rows) {
    let v = V.get(r.partner_id);
    if (!v) { v = { id: r.partner_id, name: r.name, tax_id: r.tax_id, branch: r.branch, phone: r.phone, total: 0, txs: new Set(), last: "", items: new Map() }; V.set(r.partner_id, v); }
    v.total += r.amount; v.txs.add(r.tx); if (r.at > v.last) v.last = r.at;
    const it = v.items.get(r.item) || { amount: 0, txs: new Set<string>() };
    it.amount += r.amount; it.txs.add(r.tx); v.items.set(r.item, it);
  }
  const all = [...V.values()].map(v => ({
    id: v.id, name: v.name, tax_id: v.tax_id, branch: v.branch, phone: v.phone, total: round2(v.total), count: v.txs.size, last: v.last.slice(0, 10),
    avg: v.txs.size ? round2(v.total / v.txs.size) : 0,
    items: [...v.items.entries()].map(([name, x]) => ({ name, amount: round2(x.amount), count: x.txs.size }))
      .sort((a, b) => b.amount - a.amount || b.count - a.count).slice(0, 5),
  }));
  const grand = round2(all.reduce((a, v) => a + v.total, 0));
  const byValue = all.slice().sort((a, b) => b.total - a.total || b.count - a.count);
  const byCount = all.slice().sort((a, b) => b.count - a.count || b.total - a.total);
  return {
    months, vendors: all.length, total: grand, transactions: all.reduce((a, v) => a + v.count, 0),
    top_value: byValue.slice(0, top).map(v => ({ ...v, share: grand ? round2(v.total * 100 / grand) : 0 })),
    top_count: byCount.slice(0, top),
    cards: byValue.slice(0, top),
  };
}
