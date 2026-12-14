// ทะเบียนสินทรัพย์ถาวร (Fixed Asset Management · 14 ธ.ค. 2569 · เจ้าของร้าน)
// เกณฑ์: ราคาต่อชิ้นก่อน VAT ≥ asset_settings.cap_threshold (ค่าเริ่ม 3,000) และใช้งานเกิน 1 ปี
// ค่าเสื่อม: เส้นตรงรายเดือน ฐาน = ราคาทุน − ซาก · เดือนแรกคิดตามจำนวนวันที่ใช้งานจริง · เดือนสุดท้ายปัดให้ครบฐานพอดี
//   สร้างพร้อม "รายการสิ้นเดือน" (month-end.create) ต่อหน่วย: Dr 5802 ค่าเสื่อมราคาอุปกรณ์ / Cr 1590 ค่าเสื่อมราคาสะสม (รออนุมัติ)
//   นับเป็นค่าเสื่อมสะสมเมื่อสมุดรายวันของเดือนนั้นลงบัญชีแล้วเท่านั้น
// ตัดจำหน่าย (ชำรุด/สูญหาย/ขาย/ทิ้ง): ผู้จัดการสาขาแจ้ง → Finance ตรวจ (ห้ามคนแจ้งตรวจเอง · Owner ตรวจแทนไม่ได้) → Owner อนุมัติ
//   → ลงบัญชีทันที: Dr 1590 ค่าเสื่อมสะสม · Dr 1000 เงินที่ได้ (ถ้าขาย) · Dr 5803 ขาดทุน / Cr 4101 กำไร · Cr 1500 ราคาทุน
// ของเดิม (source = legacy): อยู่ในเงินลงทุนเปิดร้านที่ตัดจำหน่ายก้อนเดียวต่อสาขา (5801) → ไม่คิดค่าเสื่อมแยก ไม่ลงบัญชีตอนตัดจำหน่าย (บันทึกประวัติ + ผูกของทดแทน)
// ซื้อทดแทน: ขึ้นทะเบียนใบใหม่แล้วเลือก "ทดแทน" → ผูกสองทาง (มาจากไหน เมื่อไหร่ ใครอนุมัติ) แสดงในหน้าสินทรัพย์ทั้งสองใบ
import { approvalEvent, audit, db, fail, money, num, oneOf, opt, round2, text, todayBangkok, Tx, uuid } from "./util.ts";
import { CAN, need, User } from "./auth.ts";
import { docScope } from "./scope.ts";
import { deptCatalog } from "./dept.ts";
import { requireOpenPeriod } from "./posting.ts";
import { entriesOf, lastDay, replaceEntries, SysEntry } from "./sys-journal.ts";

const KINDS = ["damaged", "lost", "sold", "scrapped"] as const;
export const KIND_TH: Record<string, string> = { damaged: "ชำรุด", lost: "สูญหาย", sold: "ขาย", scrapped: "จำหน่ายทิ้ง" };
const CHECKERS = ["approver", "accountant", "verifier"];   // Finance ตรวจ (Owner ตรวจแทนไม่ได้ · แบบเดียวกับเงินเดือน)
const can = (u: User, cap: keyof typeof CAN) => (CAN[cap] as readonly string[]).includes(u.role);
const d10 = (v: unknown) => v instanceof Date ? v.toISOString().slice(0, 10) : String(v || "").slice(0, 10);
const addMonth = (m: string, n: number) => { const [y, mo] = m.split("-").map(Number); const d = new Date(Date.UTC(y, mo - 1 + n, 1)); return d.toISOString().slice(0, 7); };
const daysIn = (m: string) => { const [y, mo] = m.split("-").map(Number); return new Date(Date.UTC(y, mo, 0)).getUTCDate(); };

/* ---------- สูตร (ทดสอบได้โดยไม่ต้องมีฐานข้อมูล) ---------- */
export type AssetCalc = { cost: number; salvage_value: number; useful_life_months: number; in_service_date: string; source?: string; status?: string; disposed_at?: string | null };
/** ค่าเสื่อมเดือน m ของสินทรัพย์ (0 = ไม่คิด: ของเดิม · ก่อนเริ่มใช้ · ตัดจำหน่ายแล้ว · ครบฐานแล้ว) */
export function depFor(a: AssetCalc, m: string): number {
  if (a.source === "legacy") return 0;
  const start = d10(a.in_service_date).slice(0, 7);
  if (!start || m < start) return 0;
  if (a.disposed_at && d10(a.disposed_at).slice(0, 7) <= m) return 0;
  const base = round2(num(a.cost) - num(a.salvage_value)); if (base <= 0) return 0;
  const monthly = base / num(a.useful_life_months), day = Number(d10(a.in_service_date).slice(8, 10)) || 1;
  let cum = 0;
  for (let x = start, i = 0; x <= m && i < 700; x = addMonth(x, 1), i++) {
    const want = i === 0 ? monthly * (daysIn(x) - day + 1) / daysIn(x) : monthly;
    const amt = round2(Math.min(want, base - cum));
    if (x === m) return Math.max(0, amt);
    cum = round2(cum + amt);
    if (cum >= base) return 0;
  }
  return 0;
}
/** ค่าเสื่อมสะสมตามตาราง ถึงสิ้นเดือน m (ใช้แสดง "ควรเป็น" · ของจริงนับจากที่ลงบัญชีแล้ว) */
export function depThrough(a: AssetCalc, m: string) {
  const start = d10(a.in_service_date).slice(0, 7); let s = 0;
  for (let x = start; x && x <= m; x = addMonth(x, 1)) s = round2(s + depFor(a, x));
  return s;
}
/** บรรทัดสมุดรายวันตอนตัดจำหน่าย (ของเดิม = ไม่มี) */
export function disposalLines(a: { cost: number; source?: string }, accum: number, proceeds: number) {
  if (a.source === "legacy") return [];
  const cost = round2(num(a.cost)), acc = round2(Math.min(accum, cost)), got = round2(proceeds), diff = round2(cost - acc - got);
  const L: { code: string; debit?: number; credit?: number; description: string }[] = [];
  if (acc) L.push({ code: "1590", debit: acc, description: "ล้างค่าเสื่อมราคาสะสม" });
  if (got) L.push({ code: "1000", debit: got, description: "เงินที่ได้จากการขาย" });
  if (diff > 0) L.push({ code: "5803", debit: diff, description: "ขาดทุนจากการตัดจำหน่าย (มูลค่าคงเหลือ)" });
  if (diff < 0) L.push({ code: "4101", credit: -diff, description: "กำไรจากการขายสินทรัพย์" });
  L.push({ code: "1500", credit: cost, description: "ตัดราคาทุนสินทรัพย์" });
  return L;
}
export function nextCode(cat: string, existing: string[]) {
  const n = existing.map(c => Number((c.match(new RegExp("^FA-" + cat + "-(\\d+)$")) || [])[1] || 0)).reduce((a, b) => Math.max(a, b), 0);
  return "FA-" + cat + "-" + String(n + 1).padStart(4, "0");
}

/* ---------- อ่าน ---------- */
async function settingsOf(sql: Tx, u: User) {
  const [s] = await sql`select cap_threshold, salvage_value from finance.asset_settings where company_id = ${u.companyId}::uuid`;
  return { cap_threshold: num(s?.cap_threshold ?? 3000), salvage_value: num(s?.salvage_value ?? 1) };
}
/** ขอบเขต: Owner/ผู้อนุมัติ/ฝ่ายบัญชี/ผู้ตรวจ = ทั้งบริษัท · ผู้จัดการ = สาขาของตัวเอง */
async function scopeOf(sql: Tx, u: User) {
  if (["owner", "approver", "accountant", "verifier", "viewer"].includes(u.role)) return { all: true, branch: "" };
  if (u.role !== "manager") fail(403, "ดูทะเบียนสินทรัพย์ได้เฉพาะผู้จัดการ ฝ่ายบัญชี และ Owner");
  const s = await docScope(sql, u);
  if (s.kind === "branch") return { all: false, branch: s.code };
  return fail(403, "ผู้จัดการต้องสังกัดสาขาจึงดูสินทรัพย์ของสาขาได้");
}
const ASSET_COLS = (sql: Tx) => sql`a.id, a.asset_code, a.name, a.category_id, c.code as category_code, c.name as category_name, a.branch_code, a.department_no, a.serial_no, a.location, a.note,
  a.acquired_date, a.in_service_date, a.cost, a.salvage_value, a.useful_life_months, a.source, a.source_document_id, a.capitalize_entry_key, a.replaces_asset_id, a.status, a.disposed_at,
  a.created_by, a.created_at, a.updated_by, a.updated_at,
  coalesce((select sum(dp.amount) from finance.asset_depreciation dp where dp.asset_id = a.id
    and exists (select 1 from finance.journal_entries je where je.company_id = a.company_id and je.source_key = dp.source_key and je.status = 'posted')), 0) as accum`;
function shape(r: Record<string, unknown>) {
  const a = { ...r, cost: num(r.cost), salvage_value: num(r.salvage_value), accum: round2(num(r.accum)), acquired_date: d10(r.acquired_date), in_service_date: d10(r.in_service_date), disposed_at: r.disposed_at ? d10(r.disposed_at) : null } as Record<string, any>;
  const m = todayBangkok().slice(0, 7);
  a.book_value = a.source === "legacy" ? null : round2(a.cost - a.accum);
  a.dep_month = depFor(a as AssetCalc, m);
  a.monthly = a.source === "legacy" ? 0 : round2((a.cost - a.salvage_value) / a.useful_life_months);
  a.dep_due = a.source === "legacy" ? 0 : depThrough(a as AssetCalc, addMonth(m, -1));   // ควรสะสมถึงสิ้นเดือนก่อน
  return a;
}

/** GET assets — ทะเบียน + สรุป + รายการรอตรวจ/รออนุมัติ */
export async function listAssets(url: URL, u: User) {
  const sql = db(), sc = await scopeOf(sql, u);
  const st = text(url.searchParams.get("status"), 20);
  const [settings, cats, rows, pend, cat] = await Promise.all([
    settingsOf(sql, u),
    sql`select id, code, name, useful_life_months, is_active from finance.asset_categories where company_id = ${u.companyId}::uuid order by code`,
    sql`select ${ASSET_COLS(sql)}, (select x.asset_code from finance.fixed_assets x where x.replaces_asset_id = a.id limit 1) as replaced_by_code,
        (select x.asset_code from finance.fixed_assets x where x.id = a.replaces_asset_id) as replaces_code
      from finance.fixed_assets a join finance.asset_categories c on c.id = a.category_id
      where a.company_id = ${u.companyId}::uuid and (${sc.all} or a.branch_code = ${sc.branch}) and (${!st} or a.status = ${st || "active"})
      order by a.asset_code limit 2000`,
    sql`select d.id, d.asset_id, d.kind, d.reason, d.event_date, d.proceeds, d.replace_needed, d.replace_note, d.status, d.reported_by, d.reported_at, d.checked_by, d.checked_at, d.check_note,
        d.approved_by, d.approved_at, d.replacement_asset_id, a.asset_code, a.name, a.branch_code, a.department_no, a.source,
        (select x.asset_code from finance.fixed_assets x where x.id = d.replacement_asset_id) as replacement_code
      from finance.asset_disposals d join finance.fixed_assets a on a.id = d.asset_id
      where d.company_id = ${u.companyId}::uuid and (${sc.all} or a.branch_code = ${sc.branch})
        and (d.status in ('reported', 'checked') or (d.status = 'approved' and d.replace_needed and d.replacement_asset_id is null))
      order by d.reported_at`,
    deptCatalog(sql),
  ]);
  const items = rows.map(shape);
  const act = items.filter(a => a.status !== "disposed");
  const sum = (f: (a: Record<string, any>) => number) => round2(act.reduce((s, a) => s + f(a), 0));
  return {
    settings, categories: cats, items, departments: Object.entries(cat.names || {}).map(([no, name]) => ({ no, name })).sort((a, b) => a.no.localeCompare(b.no)), disposals: pend.map((d: Record<string, unknown>) => ({ ...d, event_date: d10(d.event_date), proceeds: num(d.proceeds) })),
    summary: { count: act.length, cost: sum(a => a.source === "legacy" ? 0 : a.cost), accum: sum(a => a.accum), book: sum(a => a.book_value || 0), monthly: sum(a => a.dep_month), legacy: act.filter(a => a.source === "legacy").length },
    can: { write: can(u, "write"), report: ["owner", "approver", "accountant", "manager"].includes(u.role), check: CHECKERS.includes(u.role), approve: u.role === "owner" },
  };
}

/** GET asset?id= — รายละเอียด + ค่าเสื่อมรายเดือน + ประวัติตัดจำหน่าย + สายของทดแทน */
export async function getAsset(url: URL, u: User) {
  const sql = db(), sc = await scopeOf(sql, u), id = uuid(url.searchParams.get("id"), "สินทรัพย์")!;
  const [r] = await sql`select ${ASSET_COLS(sql)} from finance.fixed_assets a join finance.asset_categories c on c.id = a.category_id where a.id = ${id}::uuid and a.company_id = ${u.companyId}::uuid`;
  if (!r || (!sc.all && r.branch_code !== sc.branch)) fail(404, "ไม่พบสินทรัพย์");
  const [dep, disp, doc, prev, next] = await Promise.all([
    sql`select dp.month, dp.amount, dp.source_key, je.journal_number, je.status from finance.asset_depreciation dp
      left join finance.journal_entries je on je.company_id = ${u.companyId}::uuid and je.source_key = dp.source_key and je.status in ('draft', 'pending_review', 'posted')
      where dp.asset_id = ${id}::uuid order by dp.month`,
    sql`select d.*, je.journal_number from finance.asset_disposals d left join finance.journal_entries je on je.id = d.journal_entry_id where d.asset_id = ${id}::uuid order by d.reported_at`,
    r.source_document_id ? sql`select id, document_number, document_date, document_type from finance.documents where id = ${r.source_document_id}::uuid` : [],
    // ของเดิมที่ใบนี้มาทดแทน + เหตุ/วันที่/ผู้อนุมัติ
    r.replaces_asset_id ? sql`select a.id, a.asset_code, a.name, d.kind, d.event_date, d.reason, d.approved_by, d.approved_at from finance.fixed_assets a
      left join finance.asset_disposals d on d.asset_id = a.id and d.status = 'approved' where a.id = ${r.replaces_asset_id}::uuid limit 1` : [],
    sql`select a.id, a.asset_code, a.name, a.acquired_date, a.cost, a.created_by from finance.fixed_assets a where a.replaces_asset_id = ${id}::uuid`,
  ]);
  return {
    asset: shape(r), document: doc[0] || null,
    depreciation: dep.map((x: Record<string, unknown>) => ({ ...x, amount: num(x.amount) })),
    disposals: disp.map((d: Record<string, unknown>) => ({ ...d, event_date: d10(d.event_date), proceeds: num(d.proceeds), book_value: d.book_value == null ? null : num(d.book_value) })),
    replaces: prev[0] ? { ...prev[0], event_date: prev[0].event_date ? d10(prev[0].event_date) : null } : null,
    replaced_by: next.map((x: Record<string, unknown>) => ({ ...x, acquired_date: d10(x.acquired_date), cost: num(x.cost) })),
    kinds: KIND_TH,
  };
}

/* ---------- เขียน ---------- */
/** POST asset.save — ขึ้นทะเบียน / แก้ไข (Owner · ผู้อนุมัติ · ฝ่ายบัญชี) */
export async function saveAsset(body: Record<string, unknown>, u: User, rid: string) {
  need(u, "write");
  const id = uuid(body.id, "สินทรัพย์", false);
  const name = text(body.name, 200); if (!name) fail(400, "กรุณาระบุชื่อสินทรัพย์");
  const branch = text(body.branch_code, 20), dept = branch ? null : opt(body.department_no, 10);
  if (branch && !/^[A-Za-z0-9_-]{1,20}$/.test(branch)) fail(400, "รหัสสาขาไม่ถูกต้อง");
  if (!branch && !dept) fail(400, "เลือกสาขา หรือแผนกของ Back Office");
  const info = { serial: opt(body.serial_no, 100), loc: opt(body.location, 200), note: opt(body.note, 1000) };
  return await db().begin(async (tx: Tx) => {
    const set = await settingsOf(tx, u);
    if (id) {
      const [old] = await tx`select * from finance.fixed_assets where id = ${id}::uuid and company_id = ${u.companyId}::uuid for update`;
      if (!old) fail(404, "ไม่พบสินทรัพย์");
      if (old.status === "disposed") fail(409, "สินทรัพย์ตัดจำหน่ายแล้ว แก้ไขไม่ได้");
      const [{ n }] = await tx`select count(*)::int as n from finance.asset_depreciation where asset_id = ${id}::uuid`;
      // ราคาทุน/อายุ/วันเริ่มใช้ แก้ได้เฉพาะก่อนเริ่มคิดค่าเสื่อม (ไม่ให้ตัวเลขย้อนหลังเปลี่ยน)
      const fin = n ? { cost: num(old.cost), life: old.useful_life_months, start: d10(old.in_service_date), acq: d10(old.acquired_date) }
        : { cost: money(body.cost ?? old.cost, "ราคาทุน"), life: Number(body.useful_life_months ?? old.useful_life_months), start: text(body.in_service_date, 10) || d10(old.in_service_date), acq: text(body.acquired_date, 10) || d10(old.acquired_date) };
      if (n && (body.cost != null && money(body.cost, "ราคาทุน") !== num(old.cost))) fail(409, "เริ่มคิดค่าเสื่อมแล้ว — แก้ราคาทุนไม่ได้ (ตัดจำหน่ายแล้วขึ้นทะเบียนใหม่ หรือทำใบปรับปรุง)");
      const [a] = await tx`update finance.fixed_assets set name = ${name}, branch_code = ${branch || null}, department_no = ${dept}, serial_no = ${info.serial}, location = ${info.loc}, note = ${info.note},
          cost = ${fin.cost}, useful_life_months = ${fin.life}, in_service_date = ${fin.start}::date, acquired_date = ${fin.acq}::date, updated_by = ${u.actorRef}, updated_at = now()
        where id = ${id}::uuid returning id, asset_code`;
      await audit(tx, u, "update", "fixed_asset", id, { ...a, branch_code: branch, department_no: dept }, rid, { branch_code: old.branch_code, department_no: old.department_no, name: old.name });
      return a;
    }
    const catId = uuid(body.category_id, "หมวดสินทรัพย์")!;
    const [cat] = await tx`select id, code, useful_life_months from finance.asset_categories where id = ${catId}::uuid and company_id = ${u.companyId}::uuid and is_active`;
    if (!cat) fail(400, "ไม่พบหมวดสินทรัพย์");
    const source = oneOf(body.source || "purchase", ["purchase", "legacy"] as const, "ที่มา");
    const cost = money(body.cost, "ราคาทุน (ก่อน VAT)");
    if (source === "purchase" && cost < set.cap_threshold) fail(400, `ราคาต่ำกว่าเกณฑ์ ${set.cap_threshold.toLocaleString("th-TH")} บาท — ลงเป็นค่าใช้จ่าย (5603 อุปกรณ์ชิ้นเล็ก) ไม่ต้องขึ้นทะเบียน`);
    const acq = text(body.acquired_date, 10) || todayBangkok(), start = text(body.in_service_date, 10) || acq;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(acq) || !/^\d{4}-\d{2}-\d{2}$/.test(start) || start < acq) fail(400, "วันที่ซื้อ / วันเริ่มใช้งานไม่ถูกต้อง (เริ่มใช้ต้องไม่ก่อนวันที่ซื้อ)");
    const life = Number(body.useful_life_months) || cat.useful_life_months;
    if (!(life >= 12 && life <= 600)) fail(400, "อายุการใช้งานต้อง 12–600 เดือน (ใช้งานเกิน 1 ปีจึงเป็นสินทรัพย์ถาวร)");
    const docId = uuid(body.source_document_id, "เอกสารซื้อ", false);
    let doc: Record<string, any> | null = null;
    if (docId) {
      [doc] = await tx`select id, document_number, status, document_date from finance.documents where id = ${docId}::uuid and company_id = ${u.companyId}::uuid`;
      if (!doc) fail(400, "ไม่พบเอกสารซื้อ");
      if (!["approved", "posted"].includes(doc.status)) fail(409, "เอกสารซื้อต้องอนุมัติแล้วก่อนขึ้นทะเบียน");
    }
    const repId = uuid(body.replaces_asset_id, "สินทรัพย์ที่ทดแทน", false);
    if (repId) {
      const [rp] = await tx`select id, status from finance.fixed_assets where id = ${repId}::uuid and company_id = ${u.companyId}::uuid`;
      if (!rp) fail(400, "ไม่พบสินทรัพย์เดิมที่ทดแทน");
      if (rp.status === "active") fail(409, "ของเดิมยังใช้งานอยู่ — แจ้งตัดจำหน่ายของเดิมก่อน แล้วจึงขึ้นทะเบียนของทดแทน");
    }
    await tx`select pg_advisory_xact_lock(hashtextextended(${u.companyId + ":fa-code:" + cat.code}, 0))`;
    const ex = await tx`select asset_code from finance.fixed_assets where company_id = ${u.companyId}::uuid and asset_code like ${"FA-" + cat.code + "-%"}`;
    const code = nextCode(cat.code, ex.map((x: Record<string, unknown>) => String(x.asset_code)));
    // ซื้อแล้วลงเป็นค่าใช้จ่าย → ใบปรับปรุงย้ายเป็นสินทรัพย์ (Dr 1500 / Cr รหัสค่าใช้จ่ายเดิม) รอ Owner อนุมัติที่ Finance
    let capKey: string | null = null;
    if (doc && source === "purchase") {
      const lines = await tx`select l.account_code, a.account_type, l.line_total from finance.document_lines l
        left join finance.chart_of_accounts a on a.company_id = ${u.companyId}::uuid and a.account_code = l.account_code where l.document_id = ${doc.id}::uuid`;
      const onAsset = lines.some((l: Record<string, unknown>) => l.account_code === "1500");
      if (!onAsset) {
        const from = text(body.from_code, 10) || String((lines.filter((l: Record<string, unknown>) => l.account_type === "expense").sort((a: any, b: any) => num(b.line_total) - num(a.line_total))[0] || {}).account_code || "");
        if (!/^5\d{3}$/.test(from)) fail(400, "ระบุรหัสค่าใช้จ่ายเดิมของรายการซื้อนี้ (เพื่อย้ายเป็นสินทรัพย์)");
        capKey = "fa-cap:" + code;
        const e: SysEntry = { key: capKey, date: d10(doc.document_date), source_type: "asset", branch_code: branch || null, department: null, department_no: dept,
          description: `ขึ้นทะเบียนสินทรัพย์ ${code} ${name} (จาก ${doc.document_number})`,
          lines: [{ code: "1500", debit: cost, description: "อุปกรณ์และเครื่องใช้ร้าน · " + code }, { code: from, credit: cost, description: "ย้ายจากค่าใช้จ่ายเป็นสินทรัพย์" }] };
        await replaceEntries(tx, u.companyId, u.actorRef, capKey, [e]);
      }
    }
    const [a] = await tx`insert into finance.fixed_assets (company_id, asset_code, name, category_id, branch_code, department_no, serial_no, location, note, acquired_date, in_service_date,
        cost, salvage_value, useful_life_months, source, source_document_id, capitalize_entry_key, replaces_asset_id, created_by)
      values (${u.companyId}::uuid, ${code}, ${name}, ${cat.id}, ${branch || null}, ${dept}, ${info.serial}, ${info.loc}, ${info.note}, ${acq}::date, ${start}::date,
        ${cost}, ${source === "legacy" ? 0 : set.salvage_value}, ${life}, ${source}, ${docId}, ${capKey}, ${repId}, ${u.actorRef})
      returning id, asset_code`;
    if (repId) await tx`update finance.asset_disposals set replacement_asset_id = ${a.id}::uuid where asset_id = ${repId}::uuid and status = 'approved' and replacement_asset_id is null`;
    await audit(tx, u, "create", "fixed_asset", a.id, { ...a, cost, source, replaces: repId, document: doc?.document_number || null }, rid);
    return { ...a, capitalize_entry: capKey };
  });
}

/** POST asset.dispose — แจ้งตัดจำหน่าย (ผู้จัดการสาขาของสินทรัพย์ · Owner · ฝ่ายบัญชี) */
export async function reportDisposal(body: Record<string, unknown>, u: User, rid: string) {
  if (!["owner", "approver", "accountant", "manager"].includes(u.role)) fail(403, "แจ้งตัดจำหน่ายได้เฉพาะผู้จัดการ ฝ่ายบัญชี และ Owner");
  const id = uuid(body.asset_id, "สินทรัพย์")!;
  const kind = oneOf(body.kind, KINDS, "เหตุ");
  const reason = text(body.reason, 1000); if (!reason) fail(400, "กรุณาระบุรายละเอียด (ชำรุดอย่างไร / ซ่อมได้หรือไม่)");
  const ev = text(body.event_date, 10) || todayBangkok(); if (!/^\d{4}-\d{2}-\d{2}$/.test(ev) || ev > todayBangkok()) fail(400, "วันที่เกิดเหตุไม่ถูกต้อง");
  const proceeds = kind === "sold" ? money(body.proceeds, "ราคาขาย (ก่อน VAT)") : 0;
  const sql = db(), sc = await scopeOf(sql, u);
  return await sql.begin(async (tx: Tx) => {
    const [a] = await tx`select id, asset_code, status, branch_code from finance.fixed_assets where id = ${id}::uuid and company_id = ${u.companyId}::uuid for update`;
    if (!a || (!sc.all && a.branch_code !== sc.branch)) fail(404, "ไม่พบสินทรัพย์");
    if (a.status !== "active") fail(409, "สินทรัพย์นี้มีรายการตัดจำหน่ายอยู่แล้ว");
    const [d] = await tx`insert into finance.asset_disposals (company_id, asset_id, kind, reason, event_date, proceeds, replace_needed, replace_note, reported_by)
      values (${u.companyId}::uuid, ${id}::uuid, ${kind}, ${reason}, ${ev}::date, ${proceeds}, ${body.replace_needed === true}, ${opt(body.replace_note, 500)}, ${u.actorRef}) returning id, status`;
    await tx`update finance.fixed_assets set status = 'disposal_pending', updated_by = ${u.actorRef}, updated_at = now() where id = ${id}::uuid`;
    await approvalEvent(tx, u, "asset_disposal", d.id, "submitted", KIND_TH[kind] + " · " + reason.slice(0, 200), rid);
    await audit(tx, u, "create", "asset_disposal", d.id, { asset: a.asset_code, kind, proceeds }, rid);
    return { ...d, asset_code: a.asset_code };
  });
}

async function disposalFor(tx: Tx, u: User, id: string) {
  const [d] = await tx`select d.*, a.asset_code, a.name, a.cost, a.source, a.branch_code, a.department_no from finance.asset_disposals d join finance.fixed_assets a on a.id = d.asset_id
    where d.id = ${id}::uuid and d.company_id = ${u.companyId}::uuid for update of d`;
  if (!d) fail(404, "ไม่พบรายการตัดจำหน่าย");
  return d;
}
// ไม่อนุมัติ (reject · 14 ธ.ค. 2569) = ปิดเรื่องถาวร · ส่งกลับ (returned) = ให้ผู้แจ้งแก้แล้วแจ้งใหม่ · ทั้งสองแบบสินทรัพย์กลับเป็นใช้งาน
async function backToActive(tx: Tx, u: User, d: Record<string, any>, field: "returned" | "rejected", note: string) {
  await tx`update finance.asset_disposals set status = ${field}, returned_by = ${u.actorRef}, returned_at = now(), return_note = ${note} where id = ${d.id}::uuid`;
  await tx`update finance.fixed_assets set status = 'active', updated_by = ${u.actorRef}, updated_at = now() where id = ${d.asset_id}::uuid`;
}

/** POST asset.dispose.check — Finance ตรวจ {id, decision: ok|return, note} */
export async function checkDisposal(body: Record<string, unknown>, u: User, rid: string) {
  if (!CHECKERS.includes(u.role)) fail(403, "ตรวจได้เฉพาะ Finance (ผู้อนุมัติ · ฝ่ายบัญชี · ผู้ตรวจสุดท้าย) — Owner อนุมัติในขั้นถัดไป");
  const id = uuid(body.id, "รายการ")!, ok = body.decision === "ok", rej = body.decision === "reject", note = text(body.note, 500);
  if (!ok && !note) fail(400, rej ? "กรุณาระบุเหตุผลที่ไม่อนุมัติ" : "กรุณาระบุเหตุผลที่ตีกลับ");
  return await db().begin(async (tx: Tx) => {
    const d = await disposalFor(tx, u, id);
    if (d.status !== "reported") fail(409, "รายการนี้ไม่ได้รอ Finance ตรวจ");
    if (d.reported_by === u.actorRef) fail(409, "ผู้แจ้งตรวจรายการของตัวเองไม่ได้");
    if (ok) await tx`update finance.asset_disposals set status = 'checked', checked_by = ${u.actorRef}, checked_at = now(), check_note = ${note || null} where id = ${id}::uuid`;
    else await backToActive(tx, u, d, rej ? "rejected" : "returned", note);
    await approvalEvent(tx, u, "asset_disposal", id, ok ? "verified" : rej ? "rejected" : "returned", note || null, rid);
    await audit(tx, u, ok ? "check" : rej ? "reject" : "return", "asset_disposal", id, { asset: d.asset_code }, rid);
    return { id, status: ok ? "checked" : rej ? "rejected" : "returned" };
  });
}

/** POST asset.dispose.approve — Owner อนุมัติ {id, decision: approve|return, note} → ลงบัญชีทันที */
export async function approveDisposal(body: Record<string, unknown>, u: User, rid: string) {
  if (u.role !== "owner") fail(403, "อนุมัติตัดจำหน่ายสินทรัพย์ได้เฉพาะ Owner");
  const id = uuid(body.id, "รายการ")!, ok = body.decision === "approve", rej = body.decision === "reject", note = text(body.note, 500);
  if (!ok && !note) fail(400, rej ? "กรุณาระบุเหตุผลที่ไม่อนุมัติ" : "กรุณาระบุเหตุผลที่ตีกลับ");
  return await db().begin(async (tx: Tx) => {
    const d = await disposalFor(tx, u, id);
    if (d.status !== "checked") fail(409, "ต้องให้ Finance ตรวจก่อน Owner จึงอนุมัติได้");
    if (!ok) {
      await backToActive(tx, u, d, rej ? "rejected" : "returned", note);
      await approvalEvent(tx, u, "asset_disposal", id, rej ? "rejected" : "returned", note, rid);
      await audit(tx, u, rej ? "reject" : "return", "asset_disposal", id, { asset: d.asset_code, note }, rid);
      return { id, status: rej ? "rejected" : "returned" };
    }
    const [{ accum }] = await tx`select coalesce(sum(dp.amount), 0) as accum from finance.asset_depreciation dp where dp.asset_id = ${d.asset_id}::uuid
      and exists (select 1 from finance.journal_entries je where je.company_id = ${u.companyId}::uuid and je.source_key = dp.source_key and je.status = 'posted')`;
    // ค่าเสื่อมที่สร้างไว้แต่ยังไม่ลงบัญชี (เดือนหลังวันเกิดเหตุ) ต้องจัดการก่อน ไม่งั้นค่าเสื่อมสะสมจะไม่ตรง
    const [{ open }] = await tx`select count(*)::int as open from finance.asset_depreciation dp where dp.asset_id = ${d.asset_id}::uuid
      and exists (select 1 from finance.journal_entries je where je.company_id = ${u.companyId}::uuid and je.source_key = dp.source_key and je.status in ('draft', 'pending_review'))`;
    if (open) fail(409, "มีค่าเสื่อมของสินทรัพย์นี้รออนุมัติอยู่ที่ Finance — อนุมัติหรือตีกลับรายการสิ้นเดือนนั้นก่อน");
    const book = d.source === "legacy" ? null : round2(num(d.cost) - num(accum));
    const lines = disposalLines({ cost: num(d.cost), source: d.source }, num(accum), num(d.proceeds));
    let jeId: string | null = null;
    if (lines.length) {
      const date = d10(d.event_date);
      await requireOpenPeriod(tx, u, date);
      const key = "fa-dispose:" + d.asset_code;
      const [je] = await replaceEntries(tx, u.companyId, String(d.reported_by), key, [{ key, date, source_type: "asset", branch_code: d.branch_code || null, department: null, department_no: d.department_no || null,
        description: `ตัดจำหน่ายสินทรัพย์ ${d.asset_code} ${d.name} (${KIND_TH[d.kind]})`, lines }]);
      // Owner อนุมัติแล้ว = ลงบัญชีเลย (ไม่ต้องอนุมัติซ้ำที่ Finance)
      await tx`update finance.journal_entries set status = 'posted', approved_by = ${u.actorRef}, posted_by = ${u.actorRef}, posted_at = now() where id = ${je.id}::uuid`;
      await approvalEvent(tx, u, "journal", je.id, "posted", "อนุมัติตัดจำหน่ายสินทรัพย์ " + d.asset_code, rid);
      jeId = je.id;
    }
    await tx`update finance.asset_disposals set status = 'approved', approved_by = ${u.actorRef}, approved_at = now(), approve_note = ${note || null}, book_value = ${book}, journal_entry_id = ${jeId}
      where id = ${id}::uuid`;
    await tx`update finance.fixed_assets set status = 'disposed', disposed_at = ${d.event_date}, updated_by = ${u.actorRef}, updated_at = now() where id = ${d.asset_id}::uuid`;
    await approvalEvent(tx, u, "asset_disposal", id, "approved", note || null, rid);
    await audit(tx, u, "approve", "asset_disposal", id, { asset: d.asset_code, book_value: book, proceeds: num(d.proceeds), journal: jeId }, rid);
    return { id, status: "approved", book_value: book, journal_entry_id: jeId };
  });
}

/** POST asset.settings — Owner: เกณฑ์ราคา · มูลค่าซาก · อายุการใช้งานของหมวด / เพิ่มหมวด */
export async function saveAssetSettings(body: Record<string, unknown>, u: User, rid: string) {
  if (u.role !== "owner") fail(403, "ตั้งค่าสินทรัพย์ได้เฉพาะ Owner");
  return await db().begin(async (tx: Tx) => {
    if (body.cap_threshold != null) {
      const t = money(body.cap_threshold, "เกณฑ์ราคา"), s = money(body.salvage_value ?? 1, "มูลค่าซาก");
      await tx`insert into finance.asset_settings (company_id, cap_threshold, salvage_value, updated_by) values (${u.companyId}::uuid, ${t}, ${s}, ${u.actorRef})
        on conflict (company_id) do update set cap_threshold = excluded.cap_threshold, salvage_value = excluded.salvage_value, updated_by = excluded.updated_by, updated_at = now()`;
    }
    for (const c of (Array.isArray(body.categories) ? body.categories : []) as Record<string, unknown>[]) {
      const life = Number(c.useful_life_months); if (!(life >= 12 && life <= 600)) fail(400, "อายุการใช้งาน 12–600 เดือน");
      if (c.id) await tx`update finance.asset_categories set name = ${text(c.name, 100)}, useful_life_months = ${life}, is_active = ${c.is_active !== false} where id = ${String(c.id)}::uuid and company_id = ${u.companyId}::uuid`;
      else {
        const code = text(c.code, 5).toUpperCase(); if (!/^[A-Z]{2,5}$/.test(code)) fail(400, "รหัสหมวด 2–5 ตัวอักษรภาษาอังกฤษ");
        await tx`insert into finance.asset_categories (company_id, code, name, useful_life_months) values (${u.companyId}::uuid, ${code}, ${text(c.name, 100)}, ${life})`;
      }
    }
    await audit(tx, u, "update", "asset_settings", u.companyId, body, rid);
    return { ok: true };
  });
}

/* ---------- รายการสิ้นเดือน: ค่าเสื่อม ---------- */
/** สร้างสมุดรายวันค่าเสื่อมเดือน m ต่อหน่วย (สาขา / แผนก Back Office) + บันทึกค่าเสื่อมรายชิ้น · ลงบัญชีแล้ว = ข้าม */
export async function monthEndDepreciation(tx: Tx, u: User, m: string) {
  const rows = await tx`select a.id, a.asset_code, a.branch_code, a.department_no, a.cost, a.salvage_value, a.useful_life_months, a.in_service_date, a.source, a.status, a.disposed_at
    from finance.fixed_assets a where a.company_id = ${u.companyId}::uuid and a.source = 'purchase' and a.in_service_date <= ${lastDay(m)}::date`;
  const by = new Map<string, { branch: string | null; dept: string | null; items: { id: string; amount: number }[] }>();
  for (const r of rows) {
    const amt = depFor({ ...r, in_service_date: d10(r.in_service_date), disposed_at: r.disposed_at ? d10(r.disposed_at) : null } as AssetCalc, m);
    if (!amt) continue;
    const unit = r.branch_code ? String(r.branch_code) : "@" + (r.department_no || "-");
    const g = by.get(unit) || { branch: r.branch_code || null, dept: r.branch_code ? null : r.department_no || null, items: [] };
    g.items.push({ id: String(r.id), amount: amt }); by.set(unit, g);
  }
  // สร้างใหม่ทั้งเดือน: ล้างค่าเสื่อมรายชิ้นของเดือนนี้ที่ยังไม่ลงบัญชี (กันแถวค้างจากรอบก่อน)
  await tx`delete from finance.asset_depreciation dp using finance.fixed_assets a where a.id = dp.asset_id and a.company_id = ${u.companyId}::uuid and dp.month = ${m}
    and not exists (select 1 from finance.journal_entries je where je.company_id = a.company_id and je.source_key = dp.source_key and je.status = 'posted')`;
  let created = 0; const skipped: string[] = [];
  for (const [unit, g] of by) {
    const key = `dep:${m}:${unit}`;
    const ex = await entriesOf(tx, u.companyId, key);
    if (ex.some((x: Record<string, unknown>) => x.status === "posted" && x.source_key === key)) { skipped.push(key); continue; }
    const total = round2(g.items.reduce((s, x) => s + x.amount, 0));
    await replaceEntries(tx, u.companyId, "system", key, [{ key, date: lastDay(m), source_type: "depreciation", branch_code: g.branch, department: null, department_no: g.dept,
      description: `ค่าเสื่อมราคาสินทรัพย์ ${m} · ${g.branch || "Back Office " + (g.dept || "")} (${g.items.length} รายการ)`,
      lines: [{ code: "5802", debit: total, description: "ค่าเสื่อมราคาอุปกรณ์" }, { code: "1590", credit: total, description: "ค่าเสื่อมราคาสะสม" }] }]);
    for (const it of g.items) {
      await tx`insert into finance.asset_depreciation (asset_id, month, amount, source_key) values (${it.id}::uuid, ${m}, ${it.amount}, ${key})
        on conflict (asset_id, month) do update set amount = excluded.amount, source_key = excluded.source_key, created_at = now()`;
    }
    created++;
  }
  return { created, skipped };
}
