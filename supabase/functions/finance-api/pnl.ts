// กำไรขาดทุนรายเดือน (12 ธ.ค. 2569 · เจ้าของร้าน) — Owner เท่านั้น
// เดือนปัจจุบัน: สะสมตามจริง (รายจ่ายที่อนุมัติแล้ว + ลงบัญชีแล้ว หัก · รออนุมัติ แสดงอย่างเดียว)
// เดือนก่อน: หักเฉพาะที่ลงบัญชีแล้ว · ปิดเดือน = โอนยอดขายจากปิดยอดรายวัน + ล็อก snapshot · ตัวเลขเปลี่ยนหลังปิด = แจ้งส่วนต่าง
// เงินเดือน (HR) · วัตถุดิบ (สต็อก) · แฟรนไชส์ (สัญญาสาขา) · ตัดจำหน่าย คิดที่หน้าเว็บจากข้อมูลหลังร้าน แล้วส่งมาเก็บใน snapshot ตอนปิดเดือน
import { audit, db, fail, num, round2, text, todayBangkok, Tx } from "./util.ts";
import { User } from "./auth.ts";

const POSTED = ["posted", "reversed"];
// หมวดที่งบกำไรขาดทุนคิดจากระบบอื่น — รายการใน Finance ของหมวดนี้แสดงไว้เทียบ (จ่ายจริง) แต่ไม่หักซ้ำ
const SYSTEM_GROUPS = ["salary", "cogs", "franchise", "amort"];
// ค่าใช้จ่ายที่กรอกเองได้ (ถ้าเดือนนั้นไม่มีใบเบิกของรหัสนั้นใน Finance)
export const MANUAL_CODES = ["5201", "5202", "5301", "5302", "5303"];

function owner(u: User) { if (u.role !== "owner") fail(403, "หน้ากำไรขาดทุนดูได้เฉพาะ Owner"); }
function month(v: unknown) {
  const m = text(v, 7);
  if (!/^[0-9]{4}-(0[1-9]|1[0-2])$/.test(m)) fail(400, "เดือนไม่ถูกต้อง (YYYY-MM)");
  return m;
}
const curMonth = () => todayBangkok().slice(0, 7);
function addMonth(m: string, n: number) {
  const [y, mo] = m.split("-").map(Number); const d = new Date(Date.UTC(y, mo - 1 + n, 1));
  return d.toISOString().slice(0, 7);
}
const range = (m: string) => ({ from: m + "-01", to: addMonth(m, 1) + "-01" });

/** รายจ่ายจาก Finance ต่อ สาขา × แผนก × รหัส × สถานะ (posted = ลงบัญชีแล้วตามสมุดรายวัน · approved/pending = ยังไม่ลงบัญชี ตามเอกสาร) */
async function financeRows(sql: Tx, u: User, m: string) {
  const { from, to } = range(m);
  const posted = await sql`select coalesce(jsd.branch_code, '') as branch_code, coalesce(jsd.department, '') as department,
      a.account_code, a.account_name, coalesce(a.pnl_group, '') as pnl_group, 'posted' as state,
      round(sum(jl.debit - jl.credit), 2) as amount, count(distinct je.id)::int as n
    from finance.journal_lines jl
    join finance.journal_entries je on je.id = jl.journal_entry_id and je.status = any(${POSTED})
    join finance.chart_of_accounts a on a.id = jl.account_id and a.account_type = 'expense'
    left join finance.payments jsp on jsp.id = je.source_payment_id
    left join finance.documents jsd on jsd.id = coalesce(je.source_document_id, jsp.document_id)
    where je.company_id = ${u.companyId}::uuid and je.journal_date >= ${from}::date and je.journal_date < ${to}::date
    group by 1, 2, 3, 4, 5 having round(sum(jl.debit - jl.credit), 2) <> 0`;
  // ยังไม่ลงบัญชี: ยอดตามเอกสาร (ไม่ได้จด VAT = VAT เป็นต้นทุนด้วย)
  const open = await sql`select coalesce(d.branch_code, '') as branch_code, coalesce(d.department, '') as department,
      coalesce(a.account_code, '') as account_code, coalesce(a.account_name, 'ยังไม่ระบุหมวด') as account_name, coalesce(a.pnl_group, '') as pnl_group,
      case when d.status = 'approved' then 'approved' else 'pending' end as state,
      round(sum(l.line_total + case when ${u.vatRegistered} then 0 else coalesce(l.vat_amount, 0) end), 2) as amount, count(distinct d.id)::int as n
    from finance.documents d join finance.document_lines l on l.document_id = d.id
    left join finance.chart_of_accounts a on a.company_id = d.company_id and a.account_code = l.account_code
    where d.company_id = ${u.companyId}::uuid and d.document_type in ('expense', 'bill', 'payment_voucher')
      and d.status in ('approved', 'pending_review') and d.document_date >= ${from}::date and d.document_date < ${to}::date
      and coalesce(a.account_type, 'expense') = 'expense'
    group by 1, 2, 3, 4, 5, 6`;
  return [...posted, ...open].map((r: Record<string, unknown>) => ({ ...r, amount: num(r.amount) }));
}

/** รายการ "อื่น ๆ / ไม่ระบุหมวด" ที่ลงบัญชีแล้วในเดือนนี้ ให้ Finance จัดประเภทใหม่ (ทำใบปรับปรุง) */
async function unclassified(sql: Tx, u: User, m: string) {
  const { from, to } = range(m);
  return await sql`select d.document_number, coalesce(d.branch_code, '') as branch_code, coalesce(d.department, '') as department, l.description,
      round(l.line_total, 2) as amount, coalesce(l.account_code, '') as account_code
    from finance.documents d join finance.document_lines l on l.document_id = d.id
    join finance.journal_entries je on je.source_document_id = d.id and je.status = any(${POSTED})
    where d.company_id = ${u.companyId}::uuid and d.status = 'posted' and (l.account_code is null or l.account_code = '5900')
      and je.journal_date >= ${from}::date and je.journal_date < ${to}::date
    order by d.document_number limit 100`;
}

/** ปิดยอดรายวันของเดือน (ชีต "ยอดขายรายวัน" ของหลังร้าน) ต่อสาขา */
async function salesRows(sql: Tx, m: string) {
  const rows = await sql`with x as (
      select vals->>2 as branch_code, vals->>1 as d,
        array[vals->>3, vals->>4, vals->>5, vals->>6, vals->>7, vals->>8, vals->>11] as t
      from backoffice.rows where sheet = 'ยอดขายรายวัน' and r > 2 and left(vals->>1, 7) = ${m} and coalesce(vals->>2, '') <> ''),
    y as (select branch_code, d, array(select case when v ~ '^-?[0-9]+([.][0-9]+)?$' then v::numeric else 0 end from unnest(t) with ordinality u(v, i) order by i) as n from x)
    select branch_code, count(distinct d)::int as days, array_agg(distinct d order by d) as dates,
      sum(n[1]) as cups, sum(n[2]) as cash, sum(n[3]) as qr, sum(n[4]) as card, sum(n[5]) as delivery, sum(n[6]) as other, sum(n[7]) as over_short
    from y group by 1 order by 1`;
  return rows.map((r: Record<string, unknown>) => {
    const o: Record<string, unknown> = { ...r };
    ["cups", "cash", "qr", "card", "delivery", "other", "over_short"].forEach(k => { o[k] = round2(num(r[k])); });
    o.store = round2(num(o.cash) + num(o.qr) + num(o.card) + num(o.other));
    return o;
  });
}

/** สถานะงวดเงินเดือน (ชีต "เงินเดือน") ของเดือนนี้ */
async function payrollState(sql: Tx, m: string) {
  const [r] = await sql`select count(*) filter (where vals->>4 = 'ปิดงวดแล้ว')::int as closed, count(*)::int as total
    from backoffice.rows where sheet = 'เงินเดือน' and r > 2 and vals->>1 = ${m}`;
  return { closed: Number(r.closed), total: Number(r.total) };
}

function revenueOf(s: Record<string, unknown> | undefined, vat: boolean) {
  const store = num(s && s.store), delivery = num(s && s.delivery);
  const net = (v: number) => vat ? round2(v / 1.07) : round2(v);
  return { store_gross: round2(store), delivery_gross: round2(delivery), store: net(store), delivery: net(delivery) };
}
/** ยอดที่หักจาก Finance ต่อสาขา (ใช้ตรวจส่วนต่างหลังปิดเดือน) */
function financeDeduct(rows: Record<string, unknown>[], branch: string, closedRule: boolean) {
  return round2(rows.filter(r => r.branch_code === branch && !SYSTEM_GROUPS.includes(String(r.pnl_group))
    && (closedRule ? r.state === "posted" : r.state !== "pending")).reduce((a, r) => a + num(r.amount), 0));
}

export async function pnlMonth(url: URL, u: User) {
  owner(u);
  const m = month(url.searchParams.get("month") || curMonth());
  const sql = db();
  const [fin, unc, sales, pay, saved, prev, hist] = await Promise.all([
    financeRows(sql, u, m), unclassified(sql, u, m), salesRows(sql, m), payrollState(sql, m),
    sql`select branch_code, other_income, manual, status, snapshot, closed_by, closed_at, updated_at from finance.pnl_months
      where company_id = ${u.companyId}::uuid and month = ${m}`,
    sql`select branch_code, manual from finance.pnl_months where company_id = ${u.companyId}::uuid and month = ${addMonth(m, -1)}`,
    sql`select month, branch_code, status, snapshot->'totals' as totals from finance.pnl_months
      where company_id = ${u.companyId}::uuid and month >= ${addMonth(m, -11)} and month <= ${m} order by month`,
  ]);
  const cur = curMonth();
  // ปิดเดือนแล้ว: เทียบยอดตอนนี้กับ snapshot (มีคนแก้ปิดยอดรายวัน / ลงบัญชีย้อนหลัง → ต้องเห็น)
  const drift = saved.filter((s: Record<string, unknown>) => s.status === "closed" && s.snapshot).map((s: Record<string, unknown>) => {
    const snap = s.snapshot as Record<string, any>, b = String(s.branch_code);
    const rv = revenueOf(sales.find((x: Record<string, unknown>) => x.branch_code === b), u.vatRegistered);
    const nowSales = round2(rv.store_gross + rv.delivery_gross), snapSales = round2(num(snap.sales && snap.sales.store_gross) + num(snap.sales && snap.sales.delivery_gross));
    const nowFin = financeDeduct(fin, b, true), snapFin = round2(num(snap.finance_deduct));
    return { branch_code: b, sales: round2(nowSales - snapSales), finance: round2(nowFin - snapFin) };
  }).filter((d: { sales: number; finance: number }) => Math.abs(d.sales) >= 0.01 || Math.abs(d.finance) >= 0.01);
  return {
    month: m, current: m === cur, past: m < cur, vat_registered: u.vatRegistered,
    manual_codes: MANUAL_CODES, system_groups: SYSTEM_GROUPS,
    finance: fin, unclassified: unc, sales, payroll: pay, saved, prev_manual: prev, history: hist, drift,
  };
}

async function row(tx: Tx, u: User, m: string, b: string) {
  const [r] = await tx`select * from finance.pnl_months where company_id = ${u.companyId}::uuid and month = ${m} and branch_code = ${b} for update`;
  return r || null;
}
function branchOf(v: unknown) {
  const b = text(v, 20);
  if (!/^[A-Za-z0-9_-]{1,20}$/.test(b)) fail(400, "กรุณาเลือกสาขา");
  return b;
}

/** บันทึกค่าใช้จ่ายที่กรอกเอง + รายได้อื่น (เดือนที่ยังไม่ปิด) */
export async function pnlSave(body: Record<string, unknown>, u: User, rid: string) {
  owner(u);
  const m = month(body.month), b = branchOf(body.branch_code);
  if (m > curMonth()) fail(400, "ยังบันทึกเดือนล่วงหน้าไม่ได้");
  const raw = (body.manual && typeof body.manual === "object" ? body.manual : {}) as Record<string, unknown>;
  const manual: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (!MANUAL_CODES.includes(k)) fail(400, "รหัส " + k + " กรอกเองไม่ได้ (ให้เบิกผ่าน Finance)");
    if (v === "" || v === null || v === undefined) continue;
    const n = Number(v);
    if (!Number.isFinite(n) || n < 0 || n > 1e9) fail(400, "จำนวนเงินของรหัส " + k + " ไม่ถูกต้อง");
    manual[k] = round2(n);
  }
  const other = Number(body.other_income ?? 0);
  if (!Number.isFinite(other) || other < 0 || other > 1e9) fail(400, "รายได้อื่นไม่ถูกต้อง");
  return await db().begin(async (tx: Tx) => {
    const old = await row(tx, u, m, b);
    if (old && old.status === "closed") fail(409, "เดือนนี้ปิดแล้ว — เปิดเดือนก่อนจึงแก้ได้");
    const [r] = await tx`insert into finance.pnl_months (company_id, month, branch_code, other_income, manual, updated_by)
      values (${u.companyId}::uuid, ${m}, ${b}, ${round2(other)}, ${tx.json(manual)}, ${u.actorRef})
      on conflict (company_id, month, branch_code) do update set other_income = excluded.other_income, manual = excluded.manual,
        updated_by = excluded.updated_by, updated_at = now()
      returning branch_code, other_income, manual, status, updated_at`;
    await audit(tx, u, "update", "pnl_month", m + ":" + b, r, rid, old ? { other_income: old.other_income, manual: old.manual } : null);
    return r;
  });
}

/** ปิดเดือน: โอนยอดขายจากปิดยอดรายวัน + ล็อก snapshot
 * เซิร์ฟเวอร์คิดยอดขาย / รายจ่าย Finance / สถานะเงินเดือนเอง · ส่วนที่คิดจากหลังร้าน (เงินเดือน สต็อก แฟรนไชส์ ตัดจำหน่าย) รับจากหน้าเว็บ */
export async function pnlClose(body: Record<string, unknown>, u: User, rid: string) {
  owner(u);
  const m = month(body.month), b = branchOf(body.branch_code);
  if (m >= curMonth()) fail(409, "ปิดได้เมื่อจบเดือนแล้วเท่านั้น");
  const client = (body.snapshot && typeof body.snapshot === "object" ? body.snapshot : {}) as Record<string, any>;
  if (!Array.isArray(client.lines)) fail(400, "ไม่พบข้อมูลงบของเดือนนี้");
  const sql = db();
  const pay = await payrollState(sql, m);
  if (pay.total > 0 && pay.closed < pay.total) fail(409, `งวดเงินเดือนเดือนนี้ยังไม่ปิด (${pay.closed}/${pay.total} คน) — ให้ HR ปิดงวดก่อน`);
  const [fin, sales] = await Promise.all([financeRows(sql, u, m), salesRows(sql, m)]);
  const s = sales.find((x: Record<string, unknown>) => x.branch_code === b);
  const rv = revenueOf(s, u.vatRegistered);
  // ยอดที่หน้าเว็บส่งมาต้องตรงกับที่เซิร์ฟเวอร์คิด (กันหน้าเว็บค้างข้อมูลเก่า)
  const finDeduct = financeDeduct(fin, b, true);
  if (Math.abs(num(client.finance_deduct) - finDeduct) > 0.5) fail(409, "ยอดรายจ่ายจาก Finance เปลี่ยนระหว่างนี้ — โหลดหน้าใหม่แล้วปิดอีกครั้ง");
  if (Math.abs(num(client.sales && client.sales.store_gross) - rv.store_gross) > 0.5 || Math.abs(num(client.sales && client.sales.delivery_gross) - rv.delivery_gross) > 0.5)
    fail(409, "ยอดปิดยอดรายวันเปลี่ยนระหว่างนี้ — โหลดหน้าใหม่แล้วปิดอีกครั้ง");
  const lines = (client.lines as Record<string, unknown>[]).slice(0, 300).map(l => ({
    group: text(l.group, 20), code: text(l.code, 10), label: text(l.label, 120), source: text(l.source, 20), amount: round2(num(l.amount)),
  }));
  const rev = round2(lines.filter(l => l.group.startsWith("rev")).reduce((a, l) => a + l.amount, 0));
  const cost = round2(lines.filter(l => !l.group.startsWith("rev")).reduce((a, l) => a + l.amount, 0));
  const snapshot = {
    closed_at: new Date().toISOString(), sales: { ...rv, days: s ? s.days : 0, cups: s ? s.cups : 0, over_short: s ? s.over_short : 0 },
    finance_deduct: finDeduct, payroll: pay, lines, totals: { revenue: rev, cost, profit: round2(rev - cost) },
  };
  return await db().begin(async (tx: Tx) => {
    const old = await row(tx, u, m, b);
    if (old && old.status === "closed") fail(409, "เดือนนี้ปิดไปแล้ว");
    const [r] = await tx`insert into finance.pnl_months (company_id, month, branch_code, status, snapshot, closed_by, closed_at, updated_by)
      values (${u.companyId}::uuid, ${m}, ${b}, 'closed', ${tx.json(snapshot)}, ${u.actorRef}, now(), ${u.actorRef})
      on conflict (company_id, month, branch_code) do update set status = 'closed', snapshot = excluded.snapshot,
        closed_by = excluded.closed_by, closed_at = now(), updated_by = excluded.updated_by, updated_at = now()
      returning branch_code, status, snapshot, closed_at`;
    await audit(tx, u, "close", "pnl_month", m + ":" + b, snapshot.totals, rid);
    return r;
  });
}

/** เปิดเดือนที่ปิดแล้ว (ต้องระบุเหตุผล · เก็บ snapshot เดิมไว้ใน audit) */
export async function pnlReopen(body: Record<string, unknown>, u: User, rid: string) {
  owner(u);
  const m = month(body.month), b = branchOf(body.branch_code), reason = text(body.reason, 300);
  if (reason.length < 3) fail(400, "ระบุเหตุผลที่เปิดเดือน");
  return await db().begin(async (tx: Tx) => {
    const old = await row(tx, u, m, b);
    if (!old || old.status !== "closed") fail(409, "เดือนนี้ยังไม่ได้ปิด");
    await tx`update finance.pnl_months set status = 'open', updated_by = ${u.actorRef}, updated_at = now()
      where company_id = ${u.companyId}::uuid and month = ${m} and branch_code = ${b}`;
    await audit(tx, u, "reopen", "pnl_month", m + ":" + b, { reason }, rid, old.snapshot);
    return { ok: true };
  });
}
