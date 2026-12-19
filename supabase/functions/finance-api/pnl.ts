// กำไรขาดทุนรายเดือน — Owner เท่านั้น (12 ธ.ค. 2569 · เจ้าของร้าน: "รายจ่ายต้องมาจากขา Finance หลังอนุมัติ")
// รายรับ  = ปิดยอดรายวัน (สะสมทั้งเดือน โอนเข้างบตอนปิดเดือน) + รายได้อื่นที่ลงบัญชีใน Finance (pnl_group rev_other)
// รายจ่าย = Finance ทั้งหมด จัดหมวดตาม chart_of_accounts.pnl_group
//   เงินเดือน = HR กดส่ง → สมุดรายวันรออนุมัติ · วัตถุดิบ / ตัดจำหน่าย = รายการสิ้นเดือน · ค่าเช่า = บิลประจำเดือน · อื่น ๆ = ใบเบิก/บิล
// หักเฉพาะปิดงาน ลงบัญชีแล้ว ทุกเดือน (เจ้าของร้าน 17 ธ.ค. 2569) · อนุมัติแล้วยังไม่ปิดงาน / รออนุมัติ = แสดงอย่างเดียว (หน้าเว็บ pnl-month.js deducted)
// ปิดเดือน = เซิร์ฟเวอร์ตรวจยอดซ้ำแล้วล็อก snapshot · ตัวเลขเปลี่ยนหลังปิด = แจ้งส่วนต่าง
import { audit, db, fail, num, round2, text, todayBangkok, Tx } from "./util.ts";
import { User } from "./auth.ts";
import { entriesOf } from "./sys-journal.ts";
import { deptMap, payStage, sheetRows } from "./payroll.ts";
import { deptCatalog, deptNoOf } from "./dept.ts";

const POSTED = ["posted", "reversed"];
// ทุกหมวดมาจาก Finance แล้ว (ไม่มีหมวดที่คิดนอก Finance) — คงชื่อไว้ให้หน้าเว็บกับชุดทดสอบใช้ตรงกัน
const SYSTEM_GROUPS: string[] = [];
export const MANUAL_CODES: string[] = [];   // เลิกกรอกเองในหน้ากำไรขาดทุน (ค่าเช่า/น้ำ/ไฟ = บิลใน Finance)

function owner(u: User) { if (u.role !== "owner") fail(403, "หน้ากำไรขาดทุนดูได้เฉพาะ Owner"); }
/** ดูอย่างเดียว: Owner + Controller (Finance / HR · กลุ่มระบบ verifier) — เจ้าของร้าน 16 ธ.ค. 2569 · บันทึก/ปิดเดือน/สั่ง AI ยังเป็นของ Owner */
function ownerOrCtrl(u: User) { if (u.role !== "owner" && u.cmsRole !== "verifier") fail(403, "หน้ากำไรขาดทุนดูได้เฉพาะ Owner และ Controller"); }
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

/** รายการจาก Finance ต่อ สาขา × แผนก × รหัส × สถานะ
 *  posted = ลงบัญชีแล้ว · approved / pending = เอกสารที่ยังไม่ลงบัญชี · pending (journal) = สมุดรายวันรออนุมัติ (เงินเดือน / สิ้นเดือน)
 *  ค่าใช้จ่าย = เดบิต − เครดิต · รายได้อื่น (rev_other) = เครดิต − เดบิต */
async function financeRows(sql: Tx, u: User, m: string) {
  const { from, to } = range(m);
  // รายการปรับปรุง (ลบ/แก้ไขค่าใช้จ่าย · adjust.ts · 19 ธ.ค. 2569): แยกแถวพร้อมเลขที่เอกสาร + เหตุผล · สมุดรายวัน 'adjust' ใช้สาขา/แผนกของตัวเอง (ไม่ผูกเอกสาร)
  const jrows = await sql`select case when je.source_type = 'adjust' then coalesce(je.branch_code, '') else coalesce(jsd.branch_code, je.branch_code, '') end as branch_code,
      case when je.source_type = 'adjust' then coalesce(je.department, '') else coalesce(jsd.department, je.department, '') end as department,
      case when je.source_type = 'adjust' then coalesce(je.department_no, '') else coalesce(jsd.department_no, je.department_no, '') end as department_no,
      a.account_code, a.account_name, coalesce(a.pnl_group, '') as pnl_group, a.account_type,
      case when je.status = any(${POSTED}) then 'posted' else 'pending' end as state, je.source_type,
      adj.adj_id, adj.adj_kind, adj.adj_reason, adj.adj_doc,
      round(sum(case when a.account_type = 'expense' then jl.debit - jl.credit else jl.credit - jl.debit end), 2) as amount, count(distinct je.id)::int as n
    from finance.journal_lines jl
    join finance.journal_entries je on je.id = jl.journal_entry_id
    join finance.chart_of_accounts a on a.id = jl.account_id and (a.account_type = 'expense' or (a.account_type = 'revenue' and a.pnl_group = 'rev_other'))
    left join finance.payments jsp on jsp.id = je.source_payment_id
    left join finance.documents jsd on jsd.id = coalesce(je.source_document_id, jsp.document_id,
      -- กลับรายการ: ใช้เอกสารของรายการเดิม (สาขา/แผนกเดียวกัน) ไม่งั้นยอดติดลบไปตกที่ Back Office (บั๊ก 17 ธ.ค. 2569)
      (select coalesce(o.source_document_id, op.document_id) from finance.journal_entries o left join finance.payments op on op.id = o.source_payment_id where o.id = je.reversal_of))
    left join lateral (select ea.id::text as adj_id, ea.kind as adj_kind, ea.reason as adj_reason, ad.document_number as adj_doc
      from finance.expense_adjustments ea join finance.documents ad on ad.id = ea.document_id where je.id = any(ea.journal_ids) limit 1) adj on true
    where je.company_id = ${u.companyId}::uuid and je.journal_date >= ${from}::date and je.journal_date < ${to}::date
      and (je.status = any(${POSTED}) or (je.status in ('draft', 'pending_review') and je.source_document_id is null and je.source_payment_id is null))
    group by 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13 having round(sum(case when a.account_type = 'expense' then jl.debit - jl.credit else jl.credit - jl.debit end), 2) <> 0`;
  // เอกสารที่ยังไม่ลงบัญชี: ยอดตามเอกสาร (ไม่ได้จด VAT = VAT เป็นต้นทุนด้วย)
  const open = await sql`select coalesce(d.branch_code, '') as branch_code, coalesce(d.department, '') as department, coalesce(d.department_no, '') as department_no,
      coalesce(a.account_code, '') as account_code, coalesce(a.account_name, 'ยังไม่ระบุหมวด') as account_name, coalesce(a.pnl_group, '') as pnl_group, 'expense' as account_type,
      case when d.status = 'approved' then 'approved' else 'pending' end as state, 'document' as source_type,
      round(sum(l.line_total + case when ${u.vatRegistered} then 0 else coalesce(l.vat_amount, 0) end), 2) as amount, count(distinct d.id)::int as n
    from finance.documents d join finance.document_lines l on l.document_id = d.id
    left join finance.chart_of_accounts a on a.company_id = d.company_id and a.account_code = l.account_code
    where d.company_id = ${u.companyId}::uuid and d.document_type in ('expense', 'bill', 'payment_voucher')
      and d.status in ('approved', 'pending_review') and d.document_date >= ${from}::date and d.document_date < ${to}::date
      and coalesce(a.account_type, 'expense') = 'expense'
    group by 1, 2, 3, 4, 5, 6, 7, 8, 9`;
  // รหัสแผนก: ที่เก็บไว้ · รายการเก่าที่ลงบัญชีแล้ว (แก้ไม่ได้) เทียบจากชื่อ ณ ตอนบันทึก
  const cat = await deptCatalog(sql);
  return [...jrows, ...open].map((r: Record<string, unknown>) => ({ ...r, amount: num(r.amount), department_no: r.branch_code ? "" : deptNoOf(cat, r.department_no, r.department) }));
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
  const rows = (await sheetRows(sql, "ยอดขายรายวัน")).filter(x => String(x.date).startsWith(m) && x.branch);
  const by: Record<string, Record<string, unknown>> = {};
  for (const x of rows) {
    const o = by[x.branch] = by[x.branch] || { branch_code: x.branch, dates: new Set<string>(), cups: 0, cash: 0, qr: 0, card: 0, delivery: 0, other: 0, over_short: 0 };
    (o.dates as Set<string>).add(String(x.date).slice(0, 10));
    for (const k of ["cups", "cash", "qr", "card", "delivery", "other"]) o[k] = num(o[k]) + num(x[k]);
    o.over_short = num(o.over_short) + num(x.overShort);
  }
  return Object.values(by).sort((a, b) => String(a.branch_code).localeCompare(String(b.branch_code))).map(o => {
    const dates = [...(o.dates as Set<string>)].sort();
    const r: Record<string, unknown> = { ...o, dates, days: dates.length };
    ["cups", "cash", "qr", "card", "delivery", "other", "over_short"].forEach(k => { r[k] = round2(num(o[k])); });
    r.store = round2(num(r.cash) + num(r.qr) + num(r.card) + num(r.other));
    return r;
  });
}

/** สถานะงวดเงินเดือน + การส่งเข้า Finance */
async function payrollState(sql: Tx, u: User, m: string) {
  const rows = (await sheetRows(sql, "เงินเดือน")).filter(r => r.period === m);
  const e = await entriesOf(sql, u.companyId, `payroll:${m}:`);
  const sent = payStage(e);   // not_sent · returned · pending (รอ Finance ตรวจ) · checked (รอ Owner) · posted
  return { closed: rows.filter(r => r.status === "ปิดงวดแล้ว").length, total: rows.length, sent };
}
/** สถานะรายการสิ้นเดือน (วัตถุดิบ / ตัดจำหน่าย / ยอดขาย) ต่อสาขา */
async function monthEndState(sql: Tx, u: User, m: string) {
  const out: Record<string, Record<string, string>> = {};
  for (const k of ["stock", "amort", "sales"]) {
    (await entriesOf(sql, u.companyId, `${k}:${m}:`)).forEach((e: Record<string, unknown>) => {
      const b = String(e.source_key).split(":")[2] || ""; (out[b] = out[b] || {})[k] = String(e.status);
    });
  }
  return out;
}
async function recurring(sql: Tx, u: User, m: string) {
  return await sql`select rt.id, rt.active, d.id as document_id, d.document_number, d.document_type, coalesce(d.branch_code, '') as branch_code, d.department,
      d.grand_total, d.reference, (select string_agg(l.account_code, ',') from finance.document_lines l where l.document_id = d.id) as codes,
      (select rd.document_number || '|' || rd.status from finance.recurring_runs rr join finance.documents rd on rd.id = rr.document_id
        where rr.template_id = rt.id and rr.month = ${m}) as this_month
    from finance.recurring_templates rt join finance.documents d on d.id = rt.document_id
    where rt.company_id = ${u.companyId}::uuid order by rt.active desc, d.branch_code, d.document_number`;
}

function revenueOf(s: Record<string, unknown> | undefined, vat: boolean) {
  const store = num(s && s.store), delivery = num(s && s.delivery);
  const net = (v: number) => vat ? round2(v / 1.07) : round2(v);
  return { store_gross: round2(store), delivery_gross: round2(delivery), store: net(store), delivery: net(delivery) };
}
/** ยอดที่หักจาก Finance ต่อสาขา (ใช้ตรวจตอนปิดเดือน + ส่วนต่างหลังปิด) · รายได้อื่นนับเป็นลบ */
function financeDeduct(rows: Record<string, unknown>[], branch: string, closedRule: boolean) {
  return round2(rows.filter(r => r.branch_code === branch && !SYSTEM_GROUPS.includes(String(r.pnl_group))
    && (closedRule ? r.state === "posted" : (r.state === "posted" || r.state === "approved")))
    .reduce((a, r) => a + (r.account_type === "revenue" ? -num(r.amount) : num(r.amount)), 0));
}

export async function pnlMonth(url: URL, u: User) {
  ownerOrCtrl(u);
  const m = month(url.searchParams.get("month") || curMonth());
  const sql = db();
  const [fin, unc, sales, pay, me, rec, saved, hist, dept, cat] = await Promise.all([
    financeRows(sql, u, m), unclassified(sql, u, m), salesRows(sql, m), payrollState(sql, u, m), monthEndState(sql, u, m), recurring(sql, u, m),
    sql`select branch_code, other_income, manual, status, snapshot, closed_by, closed_at, updated_at from finance.pnl_months
      where company_id = ${u.companyId}::uuid and month = ${m}`,
    sql`select month, branch_code, status, snapshot->'totals' as totals from finance.pnl_months
      where company_id = ${u.companyId}::uuid and month >= ${addMonth(m, -11)} and month <= ${m} order by month`,
    deptMap(sql),   // พนักงาน → รหัสแผนก (แยกเงินเดือนประมาณการของ Back Office ตามแผนก · ไม่มีตัวเงิน)
    deptCatalog(sql),
  ]);
  const cur = curMonth();
  const drift = saved.filter((s: Record<string, unknown>) => s.status === "closed" && s.snapshot).map((s: Record<string, unknown>) => {
    const snap = s.snapshot as Record<string, any>, b = String(s.branch_code);
    const rv = revenueOf(sales.find((x: Record<string, unknown>) => x.branch_code === b), u.vatRegistered);
    const nowSales = round2(rv.store_gross + rv.delivery_gross), snapSales = round2(num(snap.sales && snap.sales.store_gross) + num(snap.sales && snap.sales.delivery_gross));
    return { branch_code: b, sales: round2(nowSales - snapSales), finance: round2(financeDeduct(fin, b, true) - num(snap.finance_deduct)) };
  }).filter((d: { sales: number; finance: number }) => Math.abs(d.sales) >= 0.01 || Math.abs(d.finance) >= 0.01);
  return {
    month: m, current: m === cur, past: m < cur, vat_registered: u.vatRegistered, manual_codes: MANUAL_CODES, system_groups: SYSTEM_GROUPS,
    depts: dept, dept_names: cat.names, finance: fin, unclassified: unc, sales, payroll: pay, month_end: me, recurring: rec, saved, prev_manual: [], history: hist, drift,
  };
}

async function row(tx: Tx, u: User, m: string, b: string) {
  const [r] = await tx`select * from finance.pnl_months where company_id = ${u.companyId}::uuid and month = ${m} and branch_code = ${b} for update`;
  return r || null;
}
/** หน่วยในงบ: รหัสสาขา หรือ Back Office (ส่ง back_office: true · เก็บเป็น branch_code '') */
function unitOf(body: Record<string, unknown>) { return body.back_office === true ? "" : branchOf(body.branch_code); }
function branchOf(v: unknown) {
  const b = text(v, 20);
  if (!/^[A-Za-z0-9_-]{1,20}$/.test(b)) fail(400, "กรุณาเลือกสาขา");
  return b;
}

/** (เดิม) บันทึกค่าที่กรอกเอง — เลิกใช้แล้ว: ค่าเช่า/น้ำ/ไฟ/รายได้อื่น บันทึกเป็นเอกสารใน Finance */
export async function pnlSave(_body: Record<string, unknown>, u: User, _rid: string) {
  owner(u);
  return fail(410, "เลิกกรอกเองแล้ว — บันทึกค่าเช่า ค่าไฟ รายได้อื่น เป็นเอกสารใน Finance แล้วอนุมัติ");
}

/** ปิดเดือน: ล็อก snapshot ต่อสาขา
 * ต้องครบก่อน: เงินเดือนส่ง Finance + Owner อนุมัติแล้ว · รายการสิ้นเดือนของสาขาอนุมัติแล้ว (ถ้ามี) · ยอดที่หน้าเว็บส่งมาตรงกับเซิร์ฟเวอร์ */
export async function pnlClose(body: Record<string, unknown>, u: User, rid: string) {
  owner(u);
  const m = month(body.month), b = unitOf(body);
  if (m >= curMonth()) fail(409, "ปิดได้เมื่อจบเดือนแล้วเท่านั้น");
  const client = (body.snapshot && typeof body.snapshot === "object" ? body.snapshot : {}) as Record<string, any>;
  if (!Array.isArray(client.lines)) fail(400, "ไม่พบข้อมูลงบของเดือนนี้");
  const sql = db();
  const [pay, me, fin, sales] = await Promise.all([payrollState(sql, u, m), monthEndState(sql, u, m), financeRows(sql, u, m), salesRows(sql, m)]);
  if (pay.total > 0 && pay.closed < pay.total) fail(409, `งวดเงินเดือนยังไม่ปิด (${pay.closed}/${pay.total} คน) — ให้ HR ปิดงวดก่อน`);
  if (pay.total > 0 && pay.sent !== "posted") fail(409, pay.sent === "not_sent" ? "HR ยังไม่ส่งเงินเดือนเข้า Finance" : "เงินเดือนรอ Owner อนุมัติใน Finance");
  const mine = me[b] || {};
  if (b && Object.values(mine).some(s => s !== "posted")) fail(409, "รายการสิ้นเดือนของสาขานี้ยังรออนุมัติใน Finance");
  const s = sales.find((x: Record<string, unknown>) => x.branch_code === b);
  const rv = revenueOf(s, u.vatRegistered), finDeduct = financeDeduct(fin, b, true);
  if (Math.abs(num(client.finance_deduct) - finDeduct) > 0.5) fail(409, "ยอดจาก Finance เปลี่ยนระหว่างนี้ — โหลดหน้าใหม่แล้วปิดอีกครั้ง");
  if (Math.abs(num(client.sales && client.sales.store_gross) - rv.store_gross) > 0.5 || Math.abs(num(client.sales && client.sales.delivery_gross) - rv.delivery_gross) > 0.5)
    fail(409, "ยอดปิดยอดรายวันเปลี่ยนระหว่างนี้ — โหลดหน้าใหม่แล้วปิดอีกครั้ง");
  const lines = (client.lines as Record<string, unknown>[]).filter(l => !l.est).slice(0, 400).map(l => ({
    group: text(l.group, 20), code: text(l.code, 10), label: text(l.label, 120), source: text(l.source, 20), amount: round2(num(l.amount)), ...(b ? {} : { dept: text(l.dept, 60) }),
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
  const m = month(body.month), b = unitOf(body), reason = text(body.reason, 300);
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

/** บิลประจำเดือน: เปิด/หยุด (Owner · ผู้อนุมัติ) — เอกสารต้นแบบต้องอนุมัติแล้ว · ระบบสร้างบิลใหม่ "รออนุมัติ" ทุกต้นเดือน */
export async function recurringSet(body: Record<string, unknown>, u: User, rid: string) {
  if (!["owner", "approver"].includes(u.role)) fail(403, "ตั้งบิลประจำเดือนได้เฉพาะ Owner หรือผู้อนุมัติ");
  const id = text(body.document_id, 40), on = body.active !== false;
  if (!/^[0-9a-f-]{36}$/i.test(id)) fail(400, "เอกสารไม่ถูกต้อง");
  return await db().begin(async (tx: Tx) => {
    const [d] = await tx`select id, document_type, status, document_number from finance.documents where id = ${id}::uuid and company_id = ${u.companyId}::uuid`;
    if (!d) fail(404, "ไม่พบเอกสาร");
    if (!["bill", "expense", "payment_voucher"].includes(String(d.document_type))) fail(400, "ตั้งเป็นบิลประจำเดือนได้เฉพาะเอกสารรายจ่าย");
    const [run] = await tx`select template_id from finance.recurring_runs where document_id = ${id}::uuid`;
    if (run) fail(400, "เอกสารนี้สร้างจากบิลประจำเดือนอยู่แล้ว — ตั้งที่บิลต้นแบบ");
    if (on && !["approved", "posted"].includes(String(d.status))) fail(409, "ต้องอนุมัติเอกสารนี้ก่อน จึงตั้งเป็นบิลประจำเดือนได้");
    const [r] = await tx`insert into finance.recurring_templates (company_id, document_id, active, created_by)
      values (${u.companyId}::uuid, ${id}::uuid, ${on}, ${u.actorRef})
      on conflict (document_id) do update set active = ${on},
        stopped_by = case when ${on} then null else ${u.actorRef} end, stopped_at = case when ${on} then null else now() end
      returning id, active`;
    await audit(tx, u, on ? "recurring_on" : "recurring_off", "document", id, { document_number: d.document_number }, rid);
    return r;
  });
}
/** GET ?action=recurring&document_id= — สถานะบิลประจำเดือนของเอกสาร */
export async function recurringOf(url: URL, u: User) {
  const id = text(url.searchParams.get("document_id"), 40);
  if (!/^[0-9a-f-]{36}$/i.test(id)) fail(400, "เอกสารไม่ถูกต้อง");
  const [r] = await db()`select rt.active, (select count(*)::int from finance.recurring_runs x where x.template_id = rt.id) as runs
    from finance.recurring_templates rt where rt.document_id = ${id}::uuid and rt.company_id = ${u.companyId}::uuid`;
  const [child] = await db()`select d.document_number from finance.recurring_runs x join finance.recurring_templates rt on rt.id = x.template_id
    join finance.documents d on d.id = rt.document_id where x.document_id = ${id}::uuid`;
  return { active: !!(r && r.active), runs: r ? r.runs : 0, from: child ? child.document_number : null };
}
