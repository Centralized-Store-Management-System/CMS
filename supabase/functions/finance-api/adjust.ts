// ขอลบ / ขอแก้ไข รายการค่าใช้จ่ายที่ลงบัญชีแล้ว (19 ธ.ค. 2569 · เจ้าของร้าน)
//   ใครขอได้: Finance Controller (verifier) → รอ Owner อนุมัติ · Owner ขอ = อนุมัติในตัว (ทำทันที)
//   ไม่ลบข้อมูลจริง — ทุกอย่างเป็นรายการบัญชีใหม่ที่ย้อนดูได้:
//     ลบ   = กลับรายการทุกสมุดรายวันของเอกสาร (ค่าใช้จ่าย + การจ่ายเงิน) ลงวันที่เดิม · เอกสารเป็น "กลับรายการ" · ภาษีที่ยังไม่ยื่น = ปรับปรุง · 50 ทวิ ยกเลิก
//     แก้ไข = สมุดรายวัน "ปรับปรุง" 2 ใบ: ① ยกเลิกยอดเดิม (−) ลงวันที่/สาขาเดิม ② ลงยอดใหม่ (+) ตามวันที่/สาขา/รหัส/ยอดใหม่
//            ส่วนต่างยอดเงินลงบัญชีคู่เดิมของเอกสาร (เงินสด / เจ้าหนี้ / เงินทดรอง) · ภาษีในเอกสารไม่เปลี่ยน
//   ลงในเดือนเดิมเสมอ · เดือนที่ปิดงบแล้ว = เพิ่มแถว "ปรับปรุง" + เหตุผลในงบเดือนนั้น (snapshot) และปรับยอดรวม (เจ้าของร้านเลือก 19 ธ.ค. 2569)
//   แบบภาษีของเอกสารยื่นแล้ว = ห้าม (ต้องยื่นเพิ่มเติมที่กรมสรรพากร)
import { approvalEvent, audit, date, db, fail, num, round2, text, Tx, uuid } from "./util.ts";
import { User } from "./auth.ts";
import { Line, compact, nextJournalNumber, requireOpenPeriod, reverseEntry } from "./posting.ts";
import { deptCatalog } from "./dept.ts";
import { sheetRows } from "./payroll.ts";

export const EXP_DOCS = ["expense", "bill", "payment_voucher"];
export const REQUESTERS = ["owner", "verifier"];
const READERS = ["owner", "verifier", "approver", "accountant"];
// หมวดในงบ (คู่กับ GROUP_OF ใน js/pnl-month.js)
const GROUP_OF: Record<string, string> = { salary: "salary", welfare: "salary", occupancy: "occupancy", cogs: "cogs", cogs_extra: "cogs", franchise: "franchise", selling: "selling", operating: "operating", amort: "amort" };
const NO_DEPT = "ไม่ระบุแผนก";

type ALine = { account_id: string; account_code: string; account_name: string; pnl_group: string; amount: number };
export type State = { date: string; branch_code: string; department: string; department_no: string; lines: ALine[]; offset_account_id: string; offset_code: string; document_number?: string };

const ymd = (v: unknown) => v instanceof Date ? v.toISOString().slice(0, 10) : String(v || "").slice(0, 10);
/** อาร์เรย์ Postgres แบบข้อความ (ค่าที่ระบบสร้างเอง: uuid · YYYY-MM:หน่วย) */
export const pgArr = (a: string[]) => "{" + a.map(x => '"' + String(x).replace(/["\\]/g, "") + '"').join(",") + "}";
const sum = (ls: { amount: number }[]) => round2(ls.reduce((a, l) => a + num(l.amount), 0));

/** รายการปัจจุบันของเอกสาร: แก้ไขที่อนุมัติล่าสุด ไม่งั้น = สมุดรายวันของเอกสาร (ค่าใช้จ่าย + บัญชีคู่ที่ใหญ่ที่สุดฝั่งเครดิต) */
export async function currentState(tx: Tx, u: User, doc: Record<string, any>): Promise<State> {
  const [last] = await tx`select after from finance.expense_adjustments where document_id = ${doc.id}::uuid and status = 'approved' and kind = 'edit' order by decided_at desc limit 1`;
  if (last && last.after) return last.after as State;
  const [je] = await tx`select id, journal_date from finance.journal_entries where source_document_id = ${doc.id}::uuid and status = 'posted'
    and source_type in ('document', 'expense_clearance') order by posted_at desc nulls last limit 1`;
  if (!je) fail(409, "เอกสารนี้ยังไม่มีรายการบัญชีที่ลงแล้ว");
  const ls = await tx`select a.id::text as account_id, a.account_code, a.account_name, coalesce(a.pnl_group, '') as pnl_group, a.account_type,
      round(sum(jl.debit), 2) as dr, round(sum(jl.credit), 2) as cr
    from finance.journal_lines jl join finance.chart_of_accounts a on a.id = jl.account_id
    where jl.journal_entry_id = ${je.id} group by 1, 2, 3, 4, 5 order by a.account_code`;
  const lines = (ls as Record<string, any>[]).filter(l => l.account_type === "expense" && round2(num(l.dr) - num(l.cr)) !== 0)
    .map(l => ({ account_id: l.account_id, account_code: l.account_code, account_name: l.account_name, pnl_group: l.pnl_group, amount: round2(num(l.dr) - num(l.cr)) }));
  if (!lines.length) fail(409, "เอกสารนี้ไม่มีรายการค่าใช้จ่ายในบัญชี");
  const off = (ls as Record<string, any>[]).filter(l => num(l.cr) > 0).sort((a, b) => num(b.cr) - num(a.cr))[0];
  if (!off) fail(409, "หาบัญชีคู่ของเอกสารไม่ได้");
  return { date: ymd(je.journal_date), branch_code: String(doc.branch_code || ""), department: String(doc.department || ""), department_no: String(doc.department_no || ""),
    lines, offset_account_id: off.account_id, offset_code: off.account_code, document_number: doc.document_number };
}

/** อ่านการเปลี่ยนแปลงที่ขอ (แก้ไข) · ทุกช่องไม่ส่งมา = ใช้ค่าเดิม */
export async function parseAfter(tx: Tx, u: User, body: Record<string, unknown>, before: State): Promise<State> {
  const c = (body.changes && typeof body.changes === "object" ? body.changes : {}) as Record<string, unknown>;
  const d = c.date ? date(c.date, "วันที่") : before.date;
  let branch = before.branch_code, dept = before.department, deptNo = before.department_no;
  if (c.back_office === true || c.branch_code !== undefined) {
    if (c.back_office === true || !text(c.branch_code, 20)) {
      branch = "";
      const cat = await deptCatalog(tx);
      deptNo = text(c.department_no, 10) || (c.back_office === true ? "" : deptNo);
      if (!deptNo || !cat.names[deptNo]) fail(400, "Back Office ต้องเลือกแผนก");
      dept = cat.names[deptNo];
    } else {
      branch = text(c.branch_code, 20);
      if (!/^[A-Za-z0-9_-]{1,20}$/.test(branch)) fail(400, "รหัสสาขาไม่ถูกต้อง");
      const ok = (await sheetRows(tx, "สาขา")).some(b => b.code === branch);
      if (!ok) fail(400, "ไม่พบสาขา " + branch);
      dept = ""; deptNo = "";
    }
  }
  let lines = before.lines;
  if (Array.isArray(c.lines)) {
    if (!c.lines.length || c.lines.length > 20) fail(400, "ต้องมีรายการ 1–20 บรรทัด");
    lines = [];
    for (const [i, raw] of (c.lines as Record<string, unknown>[]).entries()) {
      const code = text(raw && raw.account_code, 20), amt = round2(num(raw && raw.amount));
      if (!(amt > 0) || amt > 100_000_000) fail(400, "บรรทัดที่ " + (i + 1) + ": ยอดเงินต้องมากกว่า 0");
      const [a] = await tx`select id::text as account_id, account_code, account_name, coalesce(pnl_group, '') as pnl_group, account_type, allow_post, is_active
        from finance.chart_of_accounts where company_id = ${u.companyId}::uuid and account_code = ${code}`;
      if (!a || !a.is_active || a.account_type !== "expense") fail(400, "บรรทัดที่ " + (i + 1) + ": ไม่พบรหัสค่าใช้จ่าย " + code);
      if (a.allow_post === false) fail(400, "บรรทัดที่ " + (i + 1) + ": รหัส " + code + " เป็นหัวข้อหมวด ให้เลือกรหัสย่อย");
      lines.push({ account_id: a.account_id, account_code: a.account_code, account_name: a.account_name, pnl_group: a.pnl_group, amount: amt });
    }
  }
  const after: State = { ...before, date: d, branch_code: branch, department: dept, department_no: deptNo, lines };
  const sig = (s: State) => JSON.stringify([s.date, s.branch_code, s.department_no, s.lines.map(l => [l.account_code, round2(l.amount)]).sort()]);
  if (sig(after) === sig(before)) fail(400, "ไม่มีอะไรเปลี่ยน — แก้ยอด รหัส สาขา/แผนก หรือวันที่ อย่างน้อย 1 อย่าง");
  return after;
}

/** ลงสมุดรายวันปรับปรุง (ไม่ผูกเอกสาร → P&L ใช้สาขา/แผนกของสมุดรายวันนี้เอง) */
async function postAdjust(tx: Tx, u: User, e: { date: string; st: State; description: string; lines: Line[]; reversal_of?: string | null }) {
  await requireOpenPeriod(tx, u, e.date);
  const lines = compact(e.lines);
  const dr = round2(lines.reduce((a, l) => a + l.debit, 0)), cr = round2(lines.reduce((a, l) => a + l.credit, 0));
  if (lines.length < 2 || dr <= 0 || Math.abs(dr - cr) > 0.004) fail(500, "ระบบคำนวณรายการปรับปรุงไม่สมดุล (Dr " + dr + " / Cr " + cr + ")");
  const no = await nextJournalNumber(tx, u, e.date);
  const [je] = await tx`insert into finance.journal_entries
      (company_id, journal_number, journal_date, description, source_type, reversal_of, status, total_debit, total_credit, created_by, branch_code, department, department_no)
      values (${u.companyId}::uuid, ${no}, ${e.date}::date, ${e.description.slice(0, 500)}, 'adjust', ${e.reversal_of || null}::uuid, 'draft', ${dr}, ${cr}, ${u.actorRef},
              ${e.st.branch_code || null}, ${e.st.department || null}, ${e.st.department_no || null})
      returning id`;
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    await tx`insert into finance.journal_lines (journal_entry_id, account_id, line_no, description, debit, credit)
      values (${je.id}, ${l.account_id}::uuid, ${i + 1}, ${l.description || null}, ${l.debit}, ${l.credit})`;
  }
  const [p] = await tx`update finance.journal_entries set status = 'posted', posted_at = now(), posted_by = ${u.actorRef}, approved_by = ${u.actorRef}
      where id = ${je.id} returning id, journal_number, journal_date`;
  return p;
}

/** งบเดือนที่ปิดแล้ว: เพิ่มแถว "ปรับปรุง" + เหตุผล แล้วปรับยอดรวม · คืนรหัส month:unit (null = เดือนนั้นยังไม่ปิด) */
export function patchSnapshot(snap: Record<string, any>, items: { code: string; name: string; pnl_group: string; amount: number; dept?: string }[], label: string, unit: string, meta: Record<string, unknown>) {
  const s = { ...snap, lines: [...(snap.lines || [])], totals: { ...(snap.totals || {}) } };
  for (const it of items) {
    const line: Record<string, unknown> = { group: unit ? (GROUP_OF[it.pnl_group] || "operating") : "bo", code: it.code, label: it.name + " · " + label, source: "adj", amount: round2(it.amount) };
    if (!unit) line.dept = it.dept || NO_DEPT;
    s.lines.push(line);
  }
  const delta = sum(items);
  const rev = num(s.totals.revenue), cost = round2(num(s.totals.cost) + delta);
  s.totals = { ...s.totals, cost, profit: round2(rev - cost) };
  s.finance_deduct = round2(num(snap.finance_deduct) + delta);
  s.adjustments = [...(snap.adjustments || []), { ...meta, amount: delta, at: new Date().toISOString() }];
  return s;
}
async function patchClosed(tx: Tx, u: User, d: string, st: State, items: ALine[], sign: number, label: string, meta: Record<string, unknown>) {
  const m = d.slice(0, 7), unit = st.branch_code || "";
  const [row] = await tx`select snapshot from finance.pnl_months where company_id = ${u.companyId}::uuid and month = ${m} and branch_code = ${unit} and status = 'closed' for update`;
  if (!row || !row.snapshot) return null;
  const cat = unit ? null : await deptCatalog(tx);
  const dept = unit ? "" : (st.department_no ? st.department_no + " · " + (cat!.names[st.department_no] || st.department || st.department_no) : NO_DEPT);
  const snap = patchSnapshot(row.snapshot, items.map(l => ({ code: l.account_code, name: l.account_name, pnl_group: l.pnl_group, amount: sign * l.amount, dept })), label, unit, meta);
  await tx`update finance.pnl_months set snapshot = ${tx.json(snap)}, updated_by = ${u.actorRef}, updated_at = now()
    where company_id = ${u.companyId}::uuid and month = ${m} and branch_code = ${unit}`;
  await audit(tx, u, "adjust_snapshot", "pnl_month", m + ":" + unit, snap.totals, String(meta.rid || ""), row.snapshot.totals);
  return m + ":" + (unit || "@bo");
}

async function taxFiled(tx: Tx, docId: string) {
  const [f] = await tx`select count(*)::int n from finance.tax_transactions where document_id = ${docId}::uuid and status = 'filed'`;
  if (f.n) fail(409, "ภาษีของเอกสารนี้ยื่นแบบแล้ว — แก้/ลบในระบบไม่ได้ ต้องยื่นแบบเพิ่มเติมที่กรมสรรพากร แล้วออกใบลดหนี้/ปรับปรุงงวดถัดไป");
}

/** ทำตามคำขอที่อนุมัติแล้ว (ภายใน transaction เดียว) */
async function apply(tx: Tx, u: User, row: Record<string, any>, doc: Record<string, any>, rid: string) {
  await taxFiled(tx, doc.id);
  const reason = String(row.reason), tag = (row.kind === "delete" ? "ลบรายการ " : "แก้ไขรายการ ") + doc.document_number + " — " + reason;
  const ids: string[] = [], months: string[] = [];
  const meta = { adjustment_id: row.id, document_number: doc.document_number, kind: row.kind, reason, rid };
  const before = row.before as State;
  if (row.kind === "delete") {
    // ① สมุดรายวันของเอกสาร + การจ่ายเงิน → กลับรายการ ลงวันที่เดิม
    const js = await tx`select id, journal_date from finance.journal_entries where company_id = ${u.companyId}::uuid and status = 'posted' and source_type <> 'adjust'
      and (source_document_id = ${doc.id}::uuid or source_payment_id in (select id from finance.payments where document_id = ${doc.id}::uuid)) order by journal_date, journal_number`;
    for (const j of js) ids.push((await reverseEntry(tx, u, j.id, ymd(j.journal_date), tag)).id);
    // ② รายการปรับปรุงจากการแก้ไขครั้งก่อน → กลับด้าน (สาขา/แผนก/วันที่เดิม)
    const prev = await tx`select je.id, je.journal_date, je.branch_code, je.department, je.department_no from finance.journal_entries je
      where je.status = 'posted' and je.source_type = 'adjust' and je.id = any(select unnest(journal_ids) from finance.expense_adjustments where document_id = ${doc.id}::uuid and status = 'approved')`;
    for (const j of prev) {
      const ls = await tx`select account_id::text as account_id, debit, credit, description from finance.journal_lines where journal_entry_id = ${j.id}`;
      const st = { ...before, branch_code: String(j.branch_code || ""), department: String(j.department || ""), department_no: String(j.department_no || "") };
      const p = await postAdjust(tx, u, { date: ymd(j.journal_date), st, description: "กลับรายการปรับปรุง — " + tag, reversal_of: j.id,
        lines: (ls as Record<string, any>[]).map(l => ({ account_id: l.account_id, debit: num(l.credit), credit: num(l.debit), description: l.description })) });
      await tx`update finance.journal_entries set status = 'reversed' where id = ${j.id}`;
      ids.push(p.id);
    }
    await tx`update finance.documents set status = 'reversed', voided_by = ${u.actorRef}, void_reason = ${("ลบรายการ: " + reason).slice(0, 500)} where id = ${doc.id}::uuid`;
    await tx`update finance.tax_transactions set status = 'adjusted' where document_id = ${doc.id}::uuid and status <> 'filed'`;
    await tx`update finance.wht_certificates set status = 'voided', void_reason = ${"ยกเลิกอัตโนมัติ — ลบรายการค่าใช้จ่าย: " + reason}, voided_by = ${u.actorRef},
      voided_at = now(), updated_at = now() where company_id = ${u.companyId}::uuid and document_id = ${doc.id}::uuid and status = 'active'`;
    await approvalEvent(tx, u, "document", doc.id, "reversed", "ลบรายการ: " + reason, rid);
    const m = await patchClosed(tx, u, before.date, before, before.lines, -1, "ลบรายการ " + doc.document_number + ": " + reason, meta);
    if (m) months.push(m);
  } else {
    const after = row.after as State, off = before.offset_account_id;
    // ① ยกเลิกยอดเดิม (−) ลงวันที่/สาขาเดิม
    const j1 = await postAdjust(tx, u, { date: before.date, st: before, description: "ปรับปรุง (ยกเลิกยอดเดิม) — " + tag,
      lines: [...before.lines.map(l => l.amount >= 0 ? { account_id: l.account_id, debit: 0, credit: l.amount } : { account_id: l.account_id, debit: -l.amount, credit: 0 }),
        sum(before.lines) >= 0 ? { account_id: off, debit: sum(before.lines), credit: 0 } : { account_id: off, debit: 0, credit: -sum(before.lines) }] });
    // ② ลงยอดใหม่ (+) ตามวันที่/สาขา/รหัส/ยอดใหม่
    const j2 = await postAdjust(tx, u, { date: after.date, st: after, description: "ปรับปรุง (ยอดที่ถูกต้อง) — " + tag,
      lines: [...after.lines.map(l => ({ account_id: l.account_id, debit: l.amount, credit: 0 })), { account_id: off, debit: 0, credit: sum(after.lines) }] });
    ids.push(j1.id, j2.id);
    await approvalEvent(tx, u, "document", doc.id, "adjusted", "แก้ไขรายการ: " + reason, rid);
    const m1 = await patchClosed(tx, u, before.date, before, before.lines, -1, "แก้ไข " + doc.document_number + " (ยอดเดิม): " + reason, meta);
    const m2 = await patchClosed(tx, u, after.date, after, after.lines, 1, "แก้ไข " + doc.document_number + " (ยอดใหม่): " + reason, meta);
    for (const m of [m1, m2]) if (m && !months.includes(m)) months.push(m);
  }
  await tx`update finance.expense_adjustments set journal_ids = ${pgArr(ids)}::uuid[], snapshot_months = ${pgArr(months)}::text[] where id = ${row.id}`;
  return { journals: ids.length, snapshot_months: months };
}

async function loadDoc(tx: Tx, u: User, id: string, lock = true) {
  const [d] = lock
    ? await tx`select id, document_number, document_type, status, branch_code, department, department_no from finance.documents where id = ${id}::uuid and company_id = ${u.companyId}::uuid for update`
    : await tx`select id, document_number, document_type, status, branch_code, department, department_no from finance.documents where id = ${id}::uuid and company_id = ${u.companyId}::uuid`;
  if (!d) fail(404, "ไม่พบเอกสาร");
  return d;
}

async function notifyOwner(tx: Tx, row: Record<string, any>, doc: Record<string, any>) {
  try {
    await tx.savepoint(async (sp: Tx) => {
      await sp`select private.cms_notify('owner', ${"fin-adj:" + row.id}, 'approval_request', ${row.kind === "delete" ? "ขอลบรายการค่าใช้จ่าย รออนุมัติ" : "ขอแก้ไขรายการค่าใช้จ่าย รออนุมัติ"},
        ${"เลขที่ " + doc.document_number}, ${"./index.html#fin/document/" + doc.id})`;
    });
  } catch (_) { /* แจ้งเตือนพลาดต้องไม่ทำให้คำขอล้ม */ }
}

/** POST adjust.request {document_id, kind: delete|edit, reason, changes?:{date, branch_code | back_office+department_no, lines:[{account_code, amount}]}} */
export async function requestAdjust(body: Record<string, unknown>, u: User, rid: string) {
  if (!REQUESTERS.includes(u.role)) fail(403, "ขอลบ/แก้ไขรายการค่าใช้จ่ายได้เฉพาะ Finance Controller และ Owner");
  const id = uuid(body.document_id, "รหัสเอกสาร")!;
  const kind = text(body.kind, 10);
  if (!["delete", "edit"].includes(kind)) fail(400, "เลือก ลบ หรือ แก้ไข");
  const reason = text(body.reason, 500);
  if (reason.length < 3) fail(400, "กรุณาระบุเหตุผล");
  return await db().begin(async (tx: Tx) => {
    const doc = await loadDoc(tx, u, id);
    if (!EXP_DOCS.includes(String(doc.document_type))) fail(400, "ใช้ได้เฉพาะเอกสารค่าใช้จ่าย");
    if (doc.status !== "posted") fail(409, "ลบ/แก้ไขได้เฉพาะเอกสารที่ลงบัญชีแล้ว");
    const [pend] = await tx`select id from finance.expense_adjustments where document_id = ${id}::uuid and status = 'pending'`;
    if (pend) fail(409, "เอกสารนี้มีคำขอรออนุมัติอยู่แล้ว");
    await taxFiled(tx, id);
    const before = await currentState(tx, u, doc);
    const after = kind === "edit" ? await parseAfter(tx, u, body, before) : null;
    const owner = u.role === "owner";
    const [row] = await tx`insert into finance.expense_adjustments (company_id, document_id, kind, status, reason, before, after, requested_by, requested_name, decided_by, decided_at, decision_note)
      values (${u.companyId}::uuid, ${id}::uuid, ${kind}, ${owner ? "approved" : "pending"}, ${reason}, ${tx.json(before)}, ${after ? tx.json(after) : null},
              ${u.actorRef}, ${u.displayName}, ${owner ? u.actorRef : null}, case when ${owner} then now() end, ${owner ? "Owner ทำเอง" : null})
      returning *`;
    await audit(tx, u, "adjust_request", "document", id, { kind, reason, before, after }, rid);
    if (!owner) { await notifyOwner(tx, row, doc); return { id: row.id, status: "pending" }; }
    const res = await apply(tx, u, row, doc, rid);
    return { id: row.id, status: "approved", ...res };
  });
}

/** POST adjust.decide {id, decision: approve|reject, note} — Owner เท่านั้น · ไม่อนุมัติต้องมีเหตุผล */
export async function decideAdjust(body: Record<string, unknown>, u: User, rid: string) {
  if (u.role !== "owner") fail(403, "อนุมัติการลบ/แก้ไขรายการได้เฉพาะ Owner");
  const id = uuid(body.id, "รหัสคำขอ")!;
  const decision = text(body.decision, 10), note = text(body.note, 500);
  if (!["approve", "reject"].includes(decision)) fail(400, "เลือก อนุมัติ หรือ ไม่อนุมัติ");
  if (decision === "reject" && note.length < 3) fail(400, "กรุณาระบุเหตุผลที่ไม่อนุมัติ");
  return await db().begin(async (tx: Tx) => {
    const [row] = await tx`select * from finance.expense_adjustments where id = ${id}::uuid and company_id = ${u.companyId}::uuid for update`;
    if (!row) fail(404, "ไม่พบคำขอ");
    if (row.status !== "pending") fail(409, "คำขอนี้ตัดสินแล้ว");
    const doc = await loadDoc(tx, u, row.document_id);
    if (decision === "reject") {
      await tx`update finance.expense_adjustments set status = 'rejected', decided_by = ${u.actorRef}, decided_at = now(), decision_note = ${note} where id = ${id}::uuid`;
      await audit(tx, u, "adjust_reject", "document", row.document_id, { note }, rid);
      return { id, status: "rejected" };
    }
    if (doc.status !== "posted") fail(409, "เอกสารเปลี่ยนสถานะไปแล้ว — ไม่อนุมัติคำขอนี้แล้วให้ขอใหม่");
    // รายการเปลี่ยนหลังยื่นคำขอ (มีการแก้ไขอื่นอนุมัติไปก่อน) = ให้ขอใหม่
    const now = await currentState(tx, u, doc);
    if (JSON.stringify(now.lines.map(l => [l.account_code, l.amount])) !== JSON.stringify((row.before as State).lines.map(l => [l.account_code, l.amount])) || now.date !== (row.before as State).date)
      fail(409, "รายการนี้เปลี่ยนไปหลังยื่นคำขอ — ไม่อนุมัติคำขอนี้แล้วให้ขอใหม่");
    await tx`update finance.expense_adjustments set status = 'approved', decided_by = ${u.actorRef}, decided_at = now(), decision_note = ${note || null} where id = ${id}::uuid`;
    await audit(tx, u, "adjust_approve", "document", row.document_id, { note }, rid);
    const res = await apply(tx, u, { ...row, status: "approved" }, doc, rid);
    return { id, status: "approved", ...res };
  });
}

/** POST adjust.cancel {id} — ผู้ขอยกเลิกคำขอที่ยังรออยู่ */
export async function cancelAdjust(body: Record<string, unknown>, u: User, rid: string) {
  const id = uuid(body.id, "รหัสคำขอ")!;
  return await db().begin(async (tx: Tx) => {
    const [row] = await tx`select * from finance.expense_adjustments where id = ${id}::uuid and company_id = ${u.companyId}::uuid for update`;
    if (!row) fail(404, "ไม่พบคำขอ");
    if (row.status !== "pending") fail(409, "คำขอนี้ตัดสินแล้ว");
    if (row.requested_by !== u.actorRef && u.role !== "owner") fail(403, "ยกเลิกได้เฉพาะผู้ขอ");
    await tx`update finance.expense_adjustments set status = 'cancelled', decided_by = ${u.actorRef}, decided_at = now() where id = ${id}::uuid`;
    await audit(tx, u, "adjust_cancel", "document", row.document_id, {}, rid);
    return { id, status: "cancelled" };
  });
}

/** GET adjust.list?document_id= (ประวัติของเอกสาร + สถานะปัจจุบัน + ตัวเลือก) · ไม่ส่ง = คำขอที่รออนุมัติทั้งหมด */
export async function listAdjust(url: URL, u: User) {
  if (!READERS.includes(u.role)) fail(403, "ไม่มีสิทธิ์ดูคำขอลบ/แก้ไขรายการ");
  const sql = db();
  const id = text(url.searchParams.get("document_id"), 40);
  const can = { request: REQUESTERS.includes(u.role), decide: u.role === "owner" };
  if (!id) {
    const rows = await sql`select a.id, a.document_id, d.document_number, a.kind, a.status, a.reason, a.before, a.after, a.requested_name, a.requested_by, a.requested_at
      from finance.expense_adjustments a join finance.documents d on d.id = a.document_id
      where a.company_id = ${u.companyId}::uuid and a.status = 'pending' order by a.requested_at`;
    return { items: rows, can };
  }
  if (!/^[0-9a-f-]{36}$/i.test(id)) fail(400, "รหัสเอกสารไม่ถูกต้อง");
  const items = await sql`select id, kind, status, reason, before, after, requested_name, requested_by, requested_at, decided_by, decided_at, decision_note, snapshot_months
    from finance.expense_adjustments where company_id = ${u.companyId}::uuid and document_id = ${id}::uuid order by requested_at desc`;
  const doc = await loadDoc(sql, u, id, false);
  let current: State | null = null;
  if (doc.status === "posted" && EXP_DOCS.includes(String(doc.document_type))) { try { current = await currentState(sql, u, doc); } catch (_) { current = null; } }
  const [cat, branches, codes] = can.request && current ? await Promise.all([deptCatalog(sql), sheetRows(sql, "สาขา"),
    sql`select account_code, account_name from finance.chart_of_accounts where company_id = ${u.companyId}::uuid and is_active and allow_post and account_type = 'expense' order by account_code`]) : [null, [], []];
  return { items, current, can, options: cat ? {
    branches: (branches as Record<string, string>[]).filter(b => b.code && b.status !== "ปิด").map(b => ({ code: b.code, name: b.name || b.code })),
    departments: Object.entries(cat.names).filter(([no]) => no !== "D00").map(([no, name]) => ({ no, name })),
    codes,
  } : null };
}
