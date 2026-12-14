// สมุดรายวันที่ระบบสร้างให้ (เงินเดือน · วัตถุดิบ · ตัดจำหน่าย · ยอดขาย) — สถานะ "รออนุมัติ" ให้ Owner ลงบัญชีที่ Finance › อนุมัติ
// กุญแจ source_key กันสร้างซ้ำ · ยังไม่ลงบัญชี = ส่งใหม่แทนที่ได้ · ลงบัญชีแล้ว = ต้องกลับรายการก่อน (12 ธ.ค. 2569)
import { fail, round2, Tx } from "./util.ts";

export type SysLine = { code: string; debit?: number; credit?: number; description?: string };
export type SysEntry = { key: string; date: string; description: string; source_type: string; branch_code: string | null; department: string | null; department_no?: string | null; lines: SysLine[] };

export async function accountIds(tx: Tx, companyId: string, codes: string[]) {
  const rows = await tx`select account_code, id from finance.chart_of_accounts where company_id = ${companyId}::uuid and account_code = any(${codes}) and is_active`;
  const m: Record<string, string> = {}; rows.forEach((r: Record<string, unknown>) => { m[String(r.account_code)] = String(r.id); });
  for (const c of codes) if (!m[c]) fail(409, "ไม่พบรหัสบัญชี " + c + " ในผังบัญชี");
  return m;
}

/** สถานะสมุดรายวันของกุญแจที่ขึ้นต้นด้วย prefix (เช่น payroll:2026-11:) */
export async function entriesOf(tx: Tx, companyId: string, prefix: string) {
  return await tx`select id, journal_number, status, branch_code, department, department_no, total_debit, source_key, created_by, checked_by, checked_at, review_note
    from finance.journal_entries where company_id = ${companyId}::uuid and source_key like ${prefix + "%"} and status in ('draft', 'pending_review', 'posted')
    order by source_key`;
}

/** แทนที่ชุดสมุดรายวันของ prefix ทั้งชุด (ลบที่ยังไม่ลงบัญชี → สร้างใหม่) · ลงบัญชีแล้วบางรายการ = ห้าม */
export async function replaceEntries(tx: Tx, companyId: string, actor: string, prefix: string, entries: SysEntry[]) {
  await tx`select pg_advisory_xact_lock(hashtextextended(${companyId + ":sysj:" + prefix}, 0))`;
  const old = await entriesOf(tx, companyId, prefix);
  if (old.some((r: Record<string, unknown>) => r.status === "posted")) fail(409, "ชุดนี้ Owner อนุมัติลงบัญชีแล้ว — ถ้าต้องส่งใหม่ ให้กลับรายการเดิมที่ Finance ก่อน");
  const ids = old.map((r: Record<string, unknown>) => String(r.id));
  if (ids.length) {
    await tx`delete from finance.journal_lines where journal_entry_id = any(${ids}::uuid[])`;
    await tx`delete from finance.journal_entries where id = any(${ids}::uuid[])`;
  }
  const codes = [...new Set(entries.flatMap(e => e.lines.map(l => l.code)))];
  const acc = codes.length ? await accountIds(tx, companyId, codes) : {};
  const out = [];
  for (const e of entries) {
    const lines = e.lines.map(l => ({ ...l, debit: round2(l.debit || 0), credit: round2(l.credit || 0) })).filter(l => l.debit || l.credit);
    const dr = round2(lines.reduce((a, l) => a + l.debit, 0)), cr = round2(lines.reduce((a, l) => a + l.credit, 0));
    if (!lines.length || dr <= 0) continue;
    if (Math.abs(dr - cr) > 0.004) fail(500, "รายการ " + e.description + " ไม่สมดุล (Dr " + dr + " / Cr " + cr + ")");
    const key = e.date.slice(0, 7);
    const [s] = await tx`insert into finance.journal_sequences (company_id, prefix, period_key, next_number, padding) values (${companyId}::uuid, 'JV', ${key}, 2, 5)
      on conflict (company_id, period_key) do update set next_number = finance.journal_sequences.next_number + 1 returning next_number - 1 as n`;
    const no = "JV-" + key.replace("-", "") + "-" + String(s.n).padStart(5, "0");
    const [je] = await tx`insert into finance.journal_entries (company_id, journal_number, journal_date, description, source_type, status, total_debit, total_credit, created_by, branch_code, department, department_no, source_key)
      values (${companyId}::uuid, ${no}, ${e.date}::date, ${e.description.slice(0, 500)}, ${e.source_type}, 'pending_review', ${dr}, ${cr}, ${actor}, ${e.branch_code}, ${e.department}, ${e.department_no || null}, ${e.key})
      returning id, journal_number, status, branch_code, total_debit`;
    for (let i = 0; i < lines.length; i++) {
      const l = lines[i];
      await tx`insert into finance.journal_lines (journal_entry_id, account_id, line_no, description, debit, credit)
        values (${je.id}, ${acc[l.code]}::uuid, ${i + 1}, ${(l.description || e.description).slice(0, 300)}, ${l.debit}, ${l.credit})`;
    }
    await tx`insert into finance.approval_events (company_id, entity_type, entity_id, action, actor_ref, note, request_id)
      values (${companyId}::uuid, 'journal', ${je.id}::uuid, 'submitted', ${actor}, ${e.description.slice(0, 200)}, ${e.key})`;
    out.push(je);
  }
  return out;
}

export function lastDay(m: string) {
  const [y, mo] = m.split("-").map(Number);
  return new Date(Date.UTC(y, mo, 0)).toISOString().slice(0, 10);
}
