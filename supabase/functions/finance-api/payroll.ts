// HR ส่งเงินเดือนให้ Finance (12 ธ.ค. 2569 · เจ้าของร้าน: "จบเดือนระบบคำนวณเหมือนเดิม แล้ว HR กดส่งเงินเดือนไป Finance")
// ใช้ตัวเลขงวดที่ HR ปิดแล้วในชีต "เงินเดือน" (เซิร์ฟเวอร์อ่านเอง ไม่รับตัวเลขจากหน้าเว็บ) → สมุดรายวันรออนุมัติ แยกสาขา (+ Back Office)
// Finance เห็นแค่ยอดรวมต่อสาขา ไม่เห็นรายคน · Owner อนุมัติที่ Finance › อนุมัติ แล้วจึงเข้างบกำไรขาดทุน
// สิทธิ์: Owner · HR · ผู้มีสิทธิ์ payroll (ไม่ต้องมีบทบาท Finance)
import { audit, db, fail, num, round2, text, Tx } from "./util.ts";
import { actorRefOf, authenticate, cmsMe } from "./auth.ts";
import { entriesOf, lastDay, replaceEntries, SysEntry } from "./sys-journal.ts";
import { deptCatalog, deptName, deptNoOf, NO_DEPT } from "./dept.ts";
import type { DeptCatalog } from "./dept.ts";

type Row = Record<string, string>;
const MONTH = /^[0-9]{4}-(0[1-9]|1[0-2])$/;

async function who(token: string) {
  const me = await cmsMe(token);
  const role = String(me.role || "").toLowerCase(), perms = (me.perms || []).map(String);
  if (!(role === "owner" || role === "hr" || perms.includes("payroll"))) fail(403, "ส่งเงินเดือนได้เฉพาะ HR หรือ Owner");
  const [c] = await db()`select id from finance.companies where status = 'active' order by environment = 'production' desc, created_at limit 1`;
  if (!c) fail(409, "ยังไม่มีบริษัทในระบบ Finance");
  return { actorRef: actorRefOf(me), companyId: String(c.id), name: String(me.name || "") };
}

/** แถวของชีตหลังร้านเป็น object ตามชื่อคอลัมน์ (แถวที่ 2 = ชื่อคีย์) */
export async function sheetRows(sql: Tx, sheet: string): Promise<Row[]> {
  const rows = await sql`select r, vals from backoffice.rows where sheet = ${sheet} and r >= 2 order by r`;
  const head = rows.find((x: Record<string, unknown>) => Number(x.r) === 2);
  if (!head) return [];
  const keys = (head.vals as unknown[]).map(String);
  return rows.filter((x: Record<string, unknown>) => Number(x.r) > 2).map((x: Record<string, unknown>) => {
    const o: Row = {}; (x.vals as unknown[]).forEach((v, i) => { if (keys[i]) o[keys[i]] = v == null ? "" : String(v); }); return o;
  });
}
/** รหัสแผนกของพนักงาน (ตำแหน่ง → org_departments.dept_no) · แยกเงินเดือน Back Office ตามแผนก (เจ้าของร้าน 14 ธ.ค. 2569) */
export { NO_DEPT };
export async function deptMap(sql: Tx): Promise<Record<string, string>> {
  const [emps, pos, cat] = await Promise.all([sheetRows(sql, "พนักงาน"), sql`select id::text as id, position_code, name_th, coalesce(department, '') as department, department_id::text as department_id from public.hr_positions`, deptCatalog(sql)]);
  const out: Record<string, string> = {};
  for (const e of emps) {
    const p = (pos as Record<string, string>[]).find(x => (e.positionId && x.id === e.positionId) || (e.positionCode && x.position_code === e.positionCode) || (!e.positionId && !e.positionCode && e.position && x.name_th === e.position));
    out[e.id] = p ? (cat.byId[p.department_id] || deptNoOf(cat, "", p.department)) : "";
  }
  return out;
}
/** สัดส่วนสาขาจากงวดที่ปิด ("B0001:0.6,B0002:0.4" · ":1" = Back Office) */
export function splitOf(s: string, home: string) {
  const o: Record<string, number> = {};
  String(s || "").split(",").forEach(x => { const i = x.lastIndexOf(":"); if (i < 0) return; const k = x.slice(0, i).trim(), v = Number(x.slice(i + 1)); if (Number.isFinite(v) && v > 0) o[k] = (o[k] || 0) + v; });
  const t = Object.values(o).reduce((a, v) => a + v, 0);
  if (!t) return { [home || ""]: 1 };
  Object.keys(o).forEach(k => { o[k] = o[k] / t; });
  return o;
}
/** รวมงวดเงินเดือนเป็นยอดต่อหน่วย: รหัสสาขา หรือ "@แผนก" (Back Office แยกแผนก) */
export function payrollUnits(rows: Row[], dept: Record<string, string> = {}) {
  const U: Record<string, { base: number; ot: number; hol: number; other: number; esso: number; sso: number; tax: number; ded: number; n: number }> = {};
  for (const r of rows) {
    const sp = splitOf(r.branchSplit, r.branch || "");
    for (const [b0, w] of Object.entries(sp)) {
      const b = b0 ? b0 : "@" + (dept[r.empId] || "-");
      const u = U[b] = U[b] || { base: 0, ot: 0, hol: 0, other: 0, esso: 0, sso: 0, tax: 0, ded: 0, n: 0 };
      u.base += (num(r.base) - num(r.absentDed) - num(r.lateDed)) * w; u.ot += num(r.otPay) * w; u.hol += num(r.holPay) * w;
      u.other += (num(r.allowance) + num(r.bonus)) * w; u.esso += num(r.employerSso) * w; u.sso += num(r.sso) * w;
      u.tax += num(r.tax) * w; u.ded += num(r.otherDed) * w; u.n += w;
    }
  }
  return U;
}
export function payrollEntries(m: string, rows: Row[], dept: Record<string, string> = {}, cat?: DeptCatalog): SysEntry[] {
  const U = payrollUnits(rows, dept), date = lastDay(m);
  return Object.entries(U).sort(([a], [b]) => a.localeCompare(b)).map(([k, u]) => {
    const bo = k.startsWith("@"), b = bo ? "" : k, no = bo && k !== "@-" ? k.slice(1) : null;
    const dp = bo ? (cat ? deptName(cat, no || "") : (no || NO_DEPT)) : null;
    const label = bo ? "Back Office · " + (no ? no + " " : "") + dp : b;
    const L = [
      { code: "5101", debit: u.base, description: "เงินเดือนพื้นฐาน (หักขาด ลา สายแล้ว)" }, { code: "5102", debit: u.ot, description: "ค่าล่วงเวลา (OT)" },
      { code: "5103", debit: u.hol, description: "ค่าทำงานวันหยุด" }, { code: "5104", debit: u.other, description: "เบี้ยขยัน / โบนัส / เงินได้อื่น" },
      { code: "5105", debit: u.esso, description: "ประกันสังคมส่วนนายจ้าง" },
    ].map(l => ({ ...l, debit: round2(Math.max(0, l.debit)) }));
    const dr = round2(L.reduce((a, l) => a + l.debit, 0));
    const sso = round2(u.sso + u.esso), tax = round2(u.tax), ded = round2(u.ded), net = round2(dr - sso - tax - ded);
    return {
      key: `payroll:${m}:${k}`, date, source_type: "payroll", branch_code: b || null, department: dp, department_no: no,
      description: `เงินเดือน ${m} · ${label} (${Math.round(u.n * 10) / 10} คน)`,
      lines: [...L, { code: "2201", credit: net, description: "เงินเดือนค้างจ่าย (โอนให้พนักงาน)" }, { code: "2202", credit: sso, description: "ประกันสังคมค้างจ่าย (ลูกจ้าง + นายจ้าง)" },
        { code: "2203", credit: tax, description: "ภาษีเงินได้พนักงานค้างจ่าย" }, { code: "2204", credit: ded, description: "รายการหักพนักงานค้างจ่าย" }],
    };
  });
}

/** ขั้นของเงินเดือนเดือนนั้น: HR ส่ง → Finance ตรวจ → Owner อนุมัติ (14 ธ.ค. 2569)
 *  not_sent · returned (Finance ตีกลับ ให้ HR แก้แล้วส่งใหม่) · pending (รอ Finance ตรวจ) · checked (รอ Owner) · posted */
export function payStage(entries: Record<string, unknown>[]) {
  if (!entries.length) return "not_sent";
  if (entries.every(e => e.status === "posted")) return "posted";
  if (entries.some(e => e.status === "draft")) return "returned";
  return entries.every(e => e.status === "posted" || e.checked_by) ? "checked" : "pending";
}
const entryOut = (e: Record<string, unknown>) => ({ journal_number: e.journal_number, status: e.status, branch_code: e.branch_code || "", department: e.department || "", department_no: e.department_no || "",
  total: num(e.total_debit), checked: !!e.checked_by, checked_at: e.checked_at || null, note: e.review_note || "" });
/** ฝ่าย Finance ที่ตรวจเงินเดือนได้ (ไม่ใช่ Owner — Owner เป็นขั้นอนุมัติถัดไป) */
export const PAY_CHECKERS = ["approver", "accountant", "verifier"];

async function state(companyId: string, m: string) {
  const sql = db();
  const rows = (await sheetRows(sql, "เงินเดือน")).filter(r => r.period === m);
  const closed = rows.filter(r => r.status === "ปิดงวดแล้ว").length;
  const entries = await entriesOf(sql, companyId, `payroll:${m}:`);
  return { month: m, closed, total: rows.length, status: payStage(entries), entries, rows };
}

/** GET ?action=payroll-status&month= */
export async function payrollStatus(url: URL, token: string) {
  const w = await who(token);
  const m = text(url.searchParams.get("month"), 7); if (!MONTH.test(m)) fail(400, "เดือนไม่ถูกต้อง");
  const s = await state(w.companyId, m);
  // Finance / Owner ไม่อนุมัติชุดล่าสุด (14 ธ.ค. 2569) → แจ้ง HR พร้อมเหตุผล (ส่งชุดใหม่ได้)
  if (s.status === "not_sent") {
    const [rj] = await db()`select review_note from finance.journal_entries where company_id = ${w.companyId}::uuid and source_key like ${`payroll:${m}:%`}
      and status = 'rejected' order by created_at desc limit 1`;
    if (rj) return { month: m, closed: s.closed, total: s.total, status: "rejected", reject_note: String(rj.review_note || "").replace(/^ไม่อนุมัติ: /, ""), entries: [] };
  }
  return { month: m, closed: s.closed, total: s.total, status: s.status, entries: s.entries.map(entryOut) };
}

/** POST {action:"payroll.send", month} */
export async function payrollSend(body: Record<string, unknown>, token: string, rid: string) {
  const w = await who(token);
  const m = text(body.month, 7); if (!MONTH.test(m)) fail(400, "เดือนไม่ถูกต้อง");
  const s = await state(w.companyId, m);
  if (!s.total) fail(409, "ยังไม่มีงวดเงินเดือนของเดือนนี้");
  if (s.closed < s.total) fail(409, `ปิดงวดเงินเดือนก่อน (ปิดแล้ว ${s.closed}/${s.total} คน)`);
  const entries = payrollEntries(m, s.rows, await deptMap(db()), await deptCatalog(db()));
  return await db().begin(async (tx: Tx) => {
    const [p] = await tx`select status from finance.accounting_periods where company_id = ${w.companyId}::uuid and starts_on <= ${lastDay(m)}::date and ends_on >= ${lastDay(m)}::date limit 1`;
    if (!p) fail(409, "Finance ยังไม่มีรอบบัญชีของเดือนนี้ — ให้ Owner สร้างรอบบัญชีก่อน");
    if (!["open", "reopened"].includes(String(p.status))) fail(409, "รอบบัญชีเดือนนี้ใน Finance ปิดแล้ว — ให้ Owner เปิดรอบบัญชีก่อน");
    const out = await replaceEntries(tx, w.companyId, w.actorRef, `payroll:${m}:`, entries);
    const ev = await buildEvidence(tx, m, s.rows);
    ev.units = entries.map(e => ({ branch_code: e.branch_code || "", department: e.department || "", total: round2(e.lines.reduce((a, l) => a + (l.debit || 0), 0)), people: e.description }));
    await tx`insert into finance.payroll_evidence (company_id, month, data, sent_by, sent_by_name)
      values (${w.companyId}::uuid, ${m}, ${tx.json(ev)}, ${w.actorRef}, ${w.name || null})
      on conflict (company_id, month) do update set data = excluded.data, sent_by = excluded.sent_by, sent_by_name = excluded.sent_by_name, sent_at = now()`;
    const total = round2(out.reduce((a: number, e: Record<string, unknown>) => a + num(e.total_debit), 0));
    await audit(tx, { companyId: w.companyId, actorRef: w.actorRef }, "send", "payroll", m, { entries: out.length, total, people: s.total }, rid);
    return { month: m, status: "pending", entries: out.map(entryOut), total };
  });
}

/* ---------- เอกสารประกอบเงินเดือน (ลงเวลา · OT · ลา · แก้เวลา + ผู้อนุมัติ) ----------
 * เก็บเฉพาะที่ต้องใช้ตรวจ: ชื่อ รหัส ตำแหน่ง สาขา เวลา ชั่วโมง สถานะ ผู้อนุมัติ — ไม่มีเงินรายคน เลขบัตร บัญชี รูป พิกัด */
const pick = (r: Row, ks: string[]) => Object.fromEntries(ks.map(k => [k, r[k] ?? ""]));
export async function buildEvidence(sql: Tx, m: string, payRows?: Row[]) {
  const [emps, att, ots, lvs, fixes, pays] = await Promise.all([sheetRows(sql, "พนักงาน"), sheetRows(sql, "ลงเวลา"), sheetRows(sql, "คำขอ OT"),
    sheetRows(sql, "การลา"), sheetRows(sql, "คำขอแก้เวลา"), payRows ? Promise.resolve(payRows) : sheetRows(sql, "เงินเดือน")]);
  const P = pays.filter(r => r.period === m), ids = new Set(P.map(r => r.empId));
  const first = m + "-01", last = lastDay(m), inM = (d: string) => String(d || "").startsWith(m);
  const emp = (id: string) => emps.find(e => e.id === id) || ({} as Row);
  const name = (e: Row) => [e.firstName, e.lastName].filter(Boolean).join(" ") || e.nickname || e.code || "";
  return {
    month: m, built_at: new Date().toISOString(),
    people: P.map(r => { const e = emp(r.empId); return { empId: r.empId, code: e.code || "", name: name(e), nickname: e.nickname || "", position: e.position || "", branch: r.branch || "", split: r.branchSplit || "", status: r.status,
      workDays: num(r.workDays), workMin: num(r.workMin), lateMin: num(r.lateMin), otMin: num(r.otMin), absent: num(r.absent), unpaid: num(r.unpaid), paidLeave: num(r.paidLeave) }; })
      .sort((a, b) => (a.branch + a.code).localeCompare(b.branch + b.code)),
    attendance: att.filter(a => inM(a.date) && ids.has(a.empId)).map(a => pick(a, ["date", "empId", "branch", "inTime", "outTime", "workMin", "lateMin", "otMin", "otOk", "otStatus", "holiday", "offWork", "offStatus", "source", "decidedBy", "note"]))
      .sort((a, b) => String(a.date + a.empId).localeCompare(String(b.date + b.empId))),
    ot: ots.filter(o => inM(o.date) && ids.has(o.empId)).map(o => pick(o, ["date", "empId", "branch", "startTime", "endTime", "minutes", "otOk", "status", "reason", "by", "decidedBy", "decidedAt", "decideNote"]))
      .sort((a, b) => String(a.date).localeCompare(String(b.date))),
    leaves: lvs.filter(l => ids.has(l.empId) && String(l.dateFrom) <= last && String(l.dateTo || l.dateFrom) >= first).map(l => pick(l, ["empId", "type", "dateFrom", "dateTo", "days", "status", "reason", "decidedBy", "decidedAt"])),
    fixes: fixes.filter(f => inM(f.date) && ids.has(f.empId)).map(f => pick(f, ["date", "empId", "inTime", "outTime", "reason", "status", "decidedBy", "decidedAt"])),
    units: [] as { branch_code: string; department?: string; total: number; people: string }[],
  };
}

/** GET ?action=payroll-evidence&month= — HR / Owner (สิทธิ์ payroll) หรือฝ่าย Finance (Owner · ผู้อนุมัติ · บัญชี · ผู้ตรวจสุดท้าย)
 *  ส่งแล้ว = สำเนา ณ ตอนส่ง · ยังไม่ส่ง = ข้อมูลล่าสุด (live) */
export async function payrollEvidence(url: URL, token: string) {
  const m = text(url.searchParams.get("month"), 7); if (!MONTH.test(m)) fail(400, "เดือนไม่ถูกต้อง");
  let companyId = "";
  try { companyId = (await who(token)).companyId; }
  catch (e) {
    if ((e as { status?: number }).status !== 403) throw e;
    const u = await authenticate(token);
    if (!["owner", "approver", "accountant", "verifier"].includes(u.role)) fail(403, "เอกสารประกอบเงินเดือนดูได้เฉพาะ HR · Owner · ฝ่ายบัญชี · ผู้ตรวจสุดท้าย");
    companyId = u.companyId;
  }
  const [saved] = await db()`select data, sent_by, sent_by_name, sent_at from finance.payroll_evidence where company_id = ${companyId}::uuid and month = ${m}`;
  const st = await state(companyId, m);
  const status = { closed: st.closed, total: st.total, status: st.status, entries: st.entries.map(entryOut) };
  if (saved) return { ...status, snapshot: true, sent_by: saved.sent_by_name || saved.sent_by, sent_at: saved.sent_at, data: saved.data };
  return { ...status, snapshot: false, data: await buildEvidence(db(), m, st.rows) };
}

/** POST {action:"payroll.check", month, decision:"ok"|"return", note} — ฝ่าย Finance ตรวจเงินเดือนที่ HR ส่ง
 *  ok = ตรวจแล้ว ส่งให้ Owner อนุมัติ · return = ตีกลับให้ HR (ต้องมีเหตุผล) · คนส่งตรวจของตัวเองไม่ได้ */
export async function payrollCheck(body: Record<string, unknown>, u: { companyId: string; actorRef: string; role: string }, rid: string) {
  if (!PAY_CHECKERS.includes(u.role)) fail(403, "ตรวจเงินเดือนได้เฉพาะฝ่าย Finance (Finance Manager · บัญชี · ผู้ตรวจสุดท้าย)");
  const m = text(body.month, 7); if (!MONTH.test(m)) fail(400, "เดือนไม่ถูกต้อง");
  // ok = ผ่าน · return = ตีกลับให้ HR แก้ (กลับเป็นร่าง) · reject = ไม่อนุมัติ (14 ธ.ค. 2569: ปิดชุดนี้ HR ต้องส่งชุดใหม่)
  const decision = body.decision === "return" ? "return" : body.decision === "reject" ? "reject" : "ok", note = text(body.note, 500);
  if (decision !== "ok" && note.length < 3) fail(400, decision === "reject" ? "ระบุเหตุผลที่ไม่อนุมัติ" : "ระบุเหตุผลที่ตีกลับให้ HR");
  return await db().begin(async (tx: Tx) => {
    await tx`select pg_advisory_xact_lock(hashtextextended(${u.companyId + ":sysj:payroll:" + m + ":"}, 0))`;
    const es = await entriesOf(tx, u.companyId, `payroll:${m}:`);
    const open = es.filter((e: Record<string, unknown>) => e.status === "pending_review");
    if (!open.length) fail(409, es.length ? "ไม่มีรายการรอตรวจ (ตรวจไปแล้ว หรือ Owner อนุมัติแล้ว)" : "HR ยังไม่ส่งเงินเดือนเดือนนี้");
    if (open.some((e: Record<string, unknown>) => e.created_by === u.actorRef)) fail(403, "ตรวจรายการที่ตัวเองส่งไม่ได้ (Maker–Checker)");
    const ids = open.map((e: Record<string, unknown>) => String(e.id));
    if (decision === "ok") await tx`update finance.journal_entries set checked_by = ${u.actorRef}, checked_at = now(), review_note = ${note || null} where id = any(${ids}::uuid[])`;
    else if (decision === "return") await tx`update finance.journal_entries set status = 'draft', checked_by = null, checked_at = null, review_note = ${note} where id = any(${ids}::uuid[])`;
    else await tx`update finance.journal_entries set status = 'rejected', checked_by = null, checked_at = null, review_note = ${"ไม่อนุมัติ: " + note} where id = any(${ids}::uuid[])`;
    for (const id of ids) await tx`insert into finance.approval_events (company_id, entity_type, entity_id, action, actor_ref, note, request_id)
      values (${u.companyId}::uuid, 'journal', ${id}::uuid, ${decision === "ok" ? "verified" : decision === "reject" ? "rejected" : "returned"}, ${u.actorRef}, ${note || null}, ${rid})`;
    await audit(tx, u, decision === "ok" ? "check" : decision, "payroll", m, { entries: ids.length, note }, rid);
    return { month: m, status: decision === "ok" ? "checked" : decision === "reject" ? "rejected" : "returned", entries: (await entriesOf(tx, u.companyId, `payroll:${m}:`)).map(entryOut) };
  });
}
