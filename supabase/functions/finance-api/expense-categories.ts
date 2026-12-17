// ค่าใช้จ่ายตามหมวด (15 ธ.ค. 2569 · เจ้าของร้าน): สรุปยอดตามหมวด/รหัส ไม่มีรายละเอียด · กดหมวดเพื่อดูรายการในหน้าต่าง
// ฐานเดียวกับกำไรขาดทุน: ลงบัญชีแล้ว (สมุดรายวัน ตามวันที่ลงบัญชี) + เอกสารอนุมัติแล้วเฉพาะเดือนปัจจุบัน · ไม่ได้จด VAT = VAT เป็นต้นทุน
// แยกประเภท: ทั้งหมด / ค่าใช้จ่ายทั่วไป / การเดินทาง (documents.expense_kind) · สาขา / Back Office · Owner · ผู้อนุมัติ · ฝ่ายบัญชี
import { db, fail, num, round2, text, todayBangkok, Tx } from "./util.ts";
import { User } from "./auth.ts";

const POSTED = ["posted", "reversed"];
const VIEW = ["owner", "approver", "accountant"];
const range = (m: string) => { const [y, mo] = m.split("-").map(Number); const n = new Date(Date.UTC(y, mo, 1)).toISOString().slice(0, 10); return { from: m + "-01", to: n }; };

function filters(url: URL, u: User) {
  if (!VIEW.includes(u.role)) fail(403, "ค่าใช้จ่ายตามหมวด ดูได้เฉพาะ Owner ผู้อนุมัติ และฝ่ายบัญชี");
  const m = text(url.searchParams.get("month"), 7) || todayBangkok().slice(0, 7);
  if (!/^\d{4}-\d{2}$/.test(m)) fail(400, "เดือนไม่ถูกต้อง");
  const kind = text(url.searchParams.get("kind"), 10) || "all";
  if (!["all", "general", "travel"].includes(kind)) fail(400, "ประเภทไม่ถูกต้อง");
  const unit = text(url.searchParams.get("unit"), 20);   // '' = ทุกหน่วย · '@bo' = Back Office · อื่น = รหัสสาขา
  return { m, kind, unit, ...range(m), current: m === todayBangkok().slice(0, 7) };
}

/** รายการระดับบรรทัด (ใช้ทั้งสรุปและหน้าต่างรายละเอียด) */
async function lines(sql: Tx, u: User, f: ReturnType<typeof filters>, code: string | null) {
  const posted = await sql`select 'posted' as state, je.journal_date as date, je.journal_number as ref_no, coalesce(jsd.document_number, '') as document_number, jsd.id as document_id,
      coalesce(jsd.branch_code, je.branch_code, '') as branch_code, coalesce(jsd.department, je.department, '') as department,
      a.account_code, a.account_name, coalesce(a.pnl_group, '') as pnl_group, coalesce(nullif(jl.description, ''), je.description) as description,
      coalesce(jsd.expense_kind, 'general') as kind, jsd.travel->>'destination' as travel_dest, round(jl.debit - jl.credit, 2) as amount
    from finance.journal_lines jl join finance.journal_entries je on je.id = jl.journal_entry_id
    join finance.chart_of_accounts a on a.id = jl.account_id and a.account_type = 'expense'
    left join finance.payments jsp on jsp.id = je.source_payment_id
    left join finance.documents jsd on jsd.id = coalesce(je.source_document_id, jsp.document_id,
      -- กลับรายการ: ใช้เอกสารของรายการเดิม (สาขา/แผนกเดียวกัน) ไม่งั้นยอดติดลบไปตกที่ Back Office (บั๊ก 17 ธ.ค. 2569)
      (select coalesce(o.source_document_id, op.document_id) from finance.journal_entries o left join finance.payments op on op.id = o.source_payment_id where o.id = je.reversal_of))
    where je.company_id = ${u.companyId}::uuid and je.status = any(${POSTED}) and je.journal_date >= ${f.from}::date and je.journal_date < ${f.to}::date
      and (${code}::text is null or a.account_code = ${code}) and jl.debit - jl.credit <> 0`;
  const open = f.current ? await sql`select 'approved' as state, d.document_date as date, d.document_number as ref_no, d.document_number, d.id as document_id,
      coalesce(d.branch_code, '') as branch_code, coalesce(d.department, '') as department,
      coalesce(a.account_code, '') as account_code, coalesce(a.account_name, 'ยังไม่ระบุหมวด') as account_name, coalesce(a.pnl_group, '') as pnl_group, l.description,
      d.expense_kind as kind, d.travel->>'destination' as travel_dest,
      round(l.line_total + case when ${u.vatRegistered} then 0 else coalesce(l.vat_amount, 0) end, 2) as amount
    from finance.documents d join finance.document_lines l on l.document_id = d.id
    left join finance.chart_of_accounts a on a.company_id = d.company_id and a.account_code = l.account_code
    where d.company_id = ${u.companyId}::uuid and d.document_type in ('expense', 'bill', 'payment_voucher') and d.status = 'approved'
      and d.document_date >= ${f.from}::date and d.document_date < ${f.to}::date and coalesce(a.account_type, 'expense') = 'expense'
      and (${code}::text is null or l.account_code = ${code})` : [];
  return [...posted, ...open].map((r: Record<string, unknown>) => ({ ...r, amount: num(r.amount) }))
    .filter(r => (f.kind === "all" || r.kind === f.kind) && (f.unit === "" || (f.unit === "@bo" ? !r.branch_code : r.branch_code === f.unit)));
}

/** GET expense-categories?month=&kind=&unit= — สรุปตามหมวด (pnl_group) → รหัส + รายการเดินทางของเดือน */
export async function expenseCategories(url: URL, u: User) {
  const f = filters(url, u), sql = db();
  const rows = await lines(sql, u, f, null);
  const groups = new Map<string, { group: string; total: number; codes: Map<string, { code: string; name: string; total: number; count: number; approved: number }> }>();
  for (const r of rows) {
    const g = String(r.pnl_group || "other");
    if (!groups.has(g)) groups.set(g, { group: g, total: 0, codes: new Map() });
    const G = groups.get(g)!; G.total = round2(G.total + r.amount);
    const k = String(r.account_code);
    if (!G.codes.has(k)) G.codes.set(k, { code: k, name: String(r.account_name), total: 0, count: 0, approved: 0 });
    const C = G.codes.get(k)!; C.total = round2(C.total + r.amount); C.count++; if (r.state === "approved") C.approved = round2(C.approved + r.amount);
  }
  const out = [...groups.values()].map(g => ({ group: g.group, total: g.total, codes: [...g.codes.values()].sort((a, b) => b.total - a.total) })).sort((a, b) => b.total - a.total);
  // การเดินทางของเดือน (ตามวันเดินทางไป): วงเงินที่ขอ · ใช้จริง (ลงบัญชีแล้ว) · สถานะ
  const trips = f.kind === "general" ? [] : await sql`select d.id, d.document_number, d.status, d.grand_total, coalesce(d.branch_code, '') as branch_code, coalesce(d.department, '') as department,
      d.travel, c.actual_expense_amount, c.status as clr_status
    from finance.documents d left join finance.expense_clearances c on c.document_id = d.id
    where d.company_id = ${u.companyId}::uuid and d.expense_kind = 'travel' and d.status <> 'voided'
      and coalesce((d.travel->>'start_date')::date, d.document_date) >= ${f.from}::date and coalesce((d.travel->>'start_date')::date, d.document_date) < ${f.to}::date
    order by coalesce((d.travel->>'start_date')::date, d.document_date)`;
  return { month: f.m, kind: f.kind, unit: f.unit, current: f.current, total: round2(rows.reduce((a, r) => a + r.amount, 0)), groups: out,
    trips: trips.filter((t: Record<string, unknown>) => f.unit === "" || (f.unit === "@bo" ? !t.branch_code : t.branch_code === f.unit)) };
}

/** GET expense-category-items?month=&kind=&unit=&code= — รายการของรหัสนั้น (หน้าต่าง) */
export async function expenseCategoryItems(url: URL, u: User) {
  const f = filters(url, u);
  const code = text(url.searchParams.get("code"), 20);
  if (!code) fail(400, "ระบุรหัสค่าใช้จ่าย");
  const rows = await lines(db(), u, f, code);
  rows.sort((a, b) => String(b.date).localeCompare(String(a.date)));
  return { month: f.m, code, items: rows.slice(0, 500), total: round2(rows.reduce((a, r) => a + r.amount, 0)), more: rows.length > 500 };
}
