// Cost Insights ส่วนเติม (14 ธ.ค. 2569 · เจ้าของร้าน: "ไม่วิเคราะห์เพิ่มเติมเหรอว่าควรเพิ่มอะไรอีก ออกแบบมาได้เลย")
//   1. เดือนนี้จะจบที่เท่าไร   — จ่ายแล้ว/อนุมัติ + รออนุมัติ + บิลประจำที่ยังไม่ออก + เงินเดือน/วัตถุดิบที่ยังไม่ส่ง (ประมาณจากประวัติตัวเอง)
//   2. ต้นทุนต่อแก้ว + จุดคุ้มทุนรายสาขา — ยอดขาย/แก้วจากปิดยอดรายวัน · ต้นทุนคงที่ ÷ (1 − สัดส่วนต้นทุนผันแปร)
//   3. ติดตามผลคำแนะนำ AI      — คำแนะนำเดือนก่อน (ผูกรหัสค่าใช้จ่าย) เทียบค่าใช้จ่ายจริงหลังจากนั้น
//   4. ความครบของข้อมูล         — สิ่งที่ทำให้การวิเคราะห์คลาดเคลื่อน + ลิงก์ไปแก้
// ทุกตัวเลขมาจากข้อมูลจริงของบริษัทเอง ไม่มีเกณฑ์ตายตัว · ส่ง AI เฉพาะยอดรวม (ไม่มีชื่อคน/คู่ค้า/เงินรายคน)
import { num, round2, Tx } from "./util.ts";
import { sheetRows } from "./payroll.ts";

export type SaleCell = { sales: number; cups: number; days: number; no_cups: number };
export type SalesDetail = Record<string, Record<string, SaleCell>>;   // เดือน → สาขา → ยอด
type Row = { month: string; unit: string; code: string; name: string; group: string; amount: number };

/** กลุ่มต้นทุน: ผันแปรตามยอดขาย (วัตถุดิบ · แฟรนไชส์ · การขาย/GP เดลิเวอรี) · ที่เหลือ = คงที่ */
export const VARIABLE = ["cogs", "cogs_extra", "franchise", "selling"];
export const CLASS: Record<string, string> = { cogs: "material", cogs_extra: "material", salary: "labor", welfare: "labor", occupancy: "place", franchise: "franchise" };
const classOf = (g: string) => CLASS[g] || "other";
const median = (a: number[]) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y), h = s.length >> 1; return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2; };
export const daysIn = (m: string) => { const [y, mo] = m.split("-").map(Number); return new Date(Date.UTC(y, mo, 0)).getUTCDate(); };
const GENERIC = /อื่น|ไม่ระบุ|ยังไม่ระบุ|เบ็ดเตล็ด/;

/** ยอดขาย แก้ว วันที่ปิดยอด ต่อเดือน × สาขา (ปิดยอดรายวัน) */
export async function salesDetail(sql: Tx, months: string[]): Promise<SalesDetail> {
  const set = new Set(months), out: SalesDetail = {}, seen = new Set<string>();
  for (const x of await sheetRows(sql, "ยอดขายรายวัน")) {
    const m = String(x.date || "").slice(0, 7); if (!set.has(m) || !x.branch) continue;
    const v = num(x.cash) + num(x.qr) + num(x.card) + num(x.other) + num(x.delivery), cups = num(x.cups);
    const c = ((out[m] = out[m] || {})[x.branch] = out[m][x.branch] || { sales: 0, cups: 0, days: 0, no_cups: 0 });
    c.sales = round2(c.sales + v); c.cups += cups;
    const day = x.branch + "|" + String(x.date).slice(0, 10);
    if (!seen.has(day)) { seen.add(day); c.days++; }
    if (v > 0 && !cups) c.no_cups++;
  }
  return out;
}
/** ยอดขายต่อเดือน × สาขา — จด VAT = ก่อน VAT (÷ 1.07) ให้ตรงกับ Monthly P&L (ตรวจบัญชี 14 ธ.ค. 2569: เดิมเทียบยอดรวม VAT → % ต่อยอดขายต่ำกว่าจริง) */
export const salesMap = (d: SalesDetail, vat = false) => Object.fromEntries(Object.entries(d).map(([m, bs]) => [m, Object.fromEntries(Object.entries(bs).map(([b, c]) => [b, vat ? Math.round(c.sales / 1.07 * 100) / 100 : c.sales]))]));

/** ต้นทุนต่อแก้ว + จุดคุ้มทุน ต่อสาขา (เดือนที่จบแล้ว) · ใช้ยอดขายก่อน VAT ถ้าบริษัทจด VAT */
export function unitEconomics(rows: Row[], sales: SalesDetail, done: string[], vat: boolean) {
  const net = (v: number) => vat ? v / 1.07 : v;
  const branches = [...new Set(rows.filter(r => !r.unit.startsWith("BO:")).map(r => r.unit).concat(...done.map(m => Object.keys(sales[m] || {}))))].sort();
  const monthOf = (b: string, m: string) => {
    const cell = (sales[m] || {})[b] || { sales: 0, cups: 0, days: 0, no_cups: 0 };
    const cost: Record<string, number> = { material: 0, labor: 0, place: 0, franchise: 0, other: 0 };
    let fixed = 0, variable = 0;
    rows.filter(r => r.unit === b && r.month === m).forEach(r => {
      cost[classOf(r.group)] += r.amount;
      if (VARIABLE.includes(r.group)) variable += r.amount; else fixed += r.amount;
    });
    const s = net(cell.sales), vpct = s ? variable / s : 0;
    const be = s && vpct < 0.95 ? fixed / (1 - vpct) : null;
    return { month: m, sales: round2(s), cups: cell.cups, days: cell.days, days_in: daysIn(m), no_cups: cell.no_cups, fixed: round2(fixed), variable: round2(variable), vpct: round2(vpct * 100), be: be == null ? null : round2(be), cost };
  };
  const list = branches.map(b => {
    const ms = done.map(m => monthOf(b, m)).filter(x => x.sales > 0 || x.fixed > 0);
    const withSales = ms.filter(x => x.sales > 0 && x.days > 0);
    const last = withSales[withSales.length - 1] || null;
    if (!last) return { key: b, ready: false, reason: ms.length ? "ยังไม่มียอดขายในเดือนที่มีค่าใช้จ่าย" : "ยังไม่มีข้อมูล", months: ms.length };
    // จุดคุ้มทุนใช้ค่ากลางของบริษัทเอง (ต้นทุนคงที่ · สัดส่วนผันแปร) เมื่อมีหลายเดือน — ลดผลจากเดือนที่แกว่ง
    const fixedMed = withSales.length >= 2 ? median(withSales.slice(-6).map(x => x.fixed)) : last.fixed;
    const vMed = withSales.length >= 2 ? median(withSales.slice(-6).map(x => x.vpct)) / 100 : last.vpct / 100;
    const beMonth = vMed < 0.95 ? fixedMed / (1 - vMed) : null;
    const perDay = last.sales / last.days, ticket = last.cups ? last.sales / last.cups : 0, cupsDay = last.cups / last.days;
    const beDay = beMonth == null ? null : beMonth / last.days_in;
    const perCup = (v: number) => last.cups ? round2(v / last.cups) : null;
    const hist = withSales.slice(0, -1).filter(x => x.cups > 0);
    const costCupMed = hist.length ? round2(median(hist.map(x => (x.fixed + x.variable) / x.cups))) : null;
    return {
      key: b, ready: true, month: last.month, months: withSales.length, days: last.days, days_in: last.days_in, coverage: round2(last.days / last.days_in * 100),
      sales: last.sales, sales_day: round2(perDay), cups: last.cups, cups_day: round2(cupsDay), ticket: round2(ticket), no_cups: last.no_cups,
      cost_total: round2(last.fixed + last.variable), cost_per_cup: perCup(last.fixed + last.variable), cost_per_cup_median: costCupMed,
      per_cup: { material: perCup(last.cost.material), labor: perCup(last.cost.labor), place: perCup(last.cost.place), franchise: perCup(last.cost.franchise), other: perCup(last.cost.other) },
      pct: Object.fromEntries(Object.entries(last.cost).map(([k, v]) => [k, last.sales ? round2(v / last.sales * 100) : null])),
      fixed: round2(fixedMed), variable_pct: round2(vMed * 100),
      be_month: beMonth == null ? null : round2(beMonth), be_day: beDay == null ? null : round2(beDay),
      be_cups_day: beDay == null || !ticket ? null : Math.ceil(beDay / ticket),
      margin_pct: beDay == null || !perDay ? null : round2((perDay - beDay) / perDay * 100),   // ยอดขายลดได้อีกกี่ % ก่อนขาดทุน (ลบ = ยังต่ำกว่าจุดคุ้มทุน)
      basis: withSales.length >= 2 ? "median" : "last",
    };
  });
  // ทั้งบริษัท (รวม Back Office ที่เป็นต้นทุนคงที่ของบริษัท · ไม่ปันเข้าสาขา)
  const lm = done[done.length - 1];
  const boFixed = round2(rows.filter(r => r.unit.startsWith("BO:") && r.month === lm).reduce((a, r) => a + r.amount, 0));
  const ready = list.filter((x: any) => x.ready) as any[];
  const salesAll = ready.reduce((a, x) => a + x.sales, 0), fixedAll = ready.reduce((a, x) => a + x.fixed, 0) + boFixed;
  const vAll = salesAll ? ready.reduce((a, x) => a + x.sales * x.variable_pct / 100, 0) / salesAll : 0;
  const daysAll = ready.length ? ready.reduce((a, x) => a + x.days / x.days_in, 0) / ready.length : 0;
  const company = ready.length && vAll < 0.95 ? { be_month: round2(fixedAll / (1 - vAll)), fixed: round2(fixedAll), bo_fixed: boFixed, variable_pct: round2(vAll * 100),
    sales_run_rate: daysAll ? round2(salesAll / daysAll) : null } : null;
  return { branches: list, company };
}

/** เดือนนี้จะจบที่เท่าไร: บรรทัด { kind: actual | pending | recurring | estimate } */
export function projection(cur: string, actual: number, pending: { docs: number; docs_n: number; journals: number; journals_n: number },
  recurring: { amount: number; n: number }, payroll: { sent: boolean; estimate: number }, stock: { done: boolean; estimate: number }, base: number) {
  const lines = [
    { kind: "actual", label: "อนุมัติ / ลงบัญชีแล้ว", amount: round2(actual) },
    { kind: "pending", label: `รออนุมัติ (เอกสาร ${pending.docs_n} ใบ)`, amount: round2(pending.docs) },
    { kind: "pending", label: `รออนุมัติ (สมุดรายวัน ${pending.journals_n} รายการ · เงินเดือน / สิ้นเดือน)`, amount: round2(pending.journals) },
    { kind: "recurring", label: `บิลประจำเดือนที่ยังไม่ออก (${recurring.n} รายการ)`, amount: round2(recurring.amount) },
    ...(payroll.sent ? [] : [{ kind: "estimate", label: "เงินเดือน (HR ยังไม่ส่ง · ประมาณจากค่ากลางของบริษัท)", amount: round2(payroll.estimate) }]),
    ...(stock.done ? [] : [{ kind: "estimate", label: "วัตถุดิบ (ยังไม่ปิดสต็อก · ประมาณจากสัดส่วนปกติ × ยอดขายที่คาด)", amount: round2(stock.estimate) }]),
  ].filter(l => l.amount > 0 || l.kind === "actual");
  const total = round2(lines.reduce((a, l) => a + l.amount, 0));
  return { month: cur, lines, total, base: round2(base), diff: base ? round2(total - base) : null, pct: base ? round2((total - base) / base * 100) : null,
    sure: round2(lines.filter(l => l.kind !== "estimate").reduce((a, l) => a + l.amount, 0)) };
}

/** รหัสค่าใช้จ่าย 4 หลักจากข้อความ AI ("5301 ค่าไฟฟ้า" → 5301) */
export const codeOf = (s: unknown) => { const m = String(s || "").match(/\b(\d{4})\b/); return m ? m[1] : ""; };

/** ติดตามผล: คำแนะนำที่เก็บไว้ (savings + code + base) เทียบค่าใช้จ่ายจริงของรหัสนั้นในเดือนที่จบแล้วหลังวันที่แนะนำ */
export function followUp(rec: { created_at: string; answer: string } | null, rows: Row[], lastMonth: string, pendingN: number) {
  if (!rec) return { items: [], waiting: pendingN, measured_month: lastMonth, since: null };
  let j: any = null; try { j = JSON.parse(rec.answer); } catch (_) { /* ข้อความเดิม */ }
  const sv = j && j.expenses && Array.isArray(j.expenses.savings) ? j.expenses.savings : [];
  const amt = (code: string, m: string) => round2(rows.filter(r => r.code === code && r.month === m).reduce((a, r) => a + r.amount, 0));
  const items = sv.filter((s: any) => s.code && s.base_month && s.base_month < lastMonth).map((s: any) => {
    const now = amt(s.code, lastMonth), saved = round2(num(s.base) - now);
    const status = !num(s.base) ? "unknown" : saved >= Math.max(1, num(s.save_min)) ? "done" : saved > 0 ? "partial" : "none";
    return { action: String(s.action || ""), code: s.code, where: String(s.where || ""), save_min: num(s.save_min), save_max: num(s.save_max),
      base_month: s.base_month, base: round2(num(s.base)), now, saved, status };
  });
  return { items, waiting: pendingN, measured_month: lastMonth, since: rec.created_at };
}
/** ใส่ยอดฐาน (ค่าใช้จ่ายของรหัสนั้นในเดือนล่าสุดที่จบแล้ว) ลงคำแนะนำตอนบันทึก — ใช้วัดผลเดือนถัดไป */
export function stampSavings(card: Record<string, any>, rows: Row[], lastMonth: string) {
  for (const s of (card.expenses && card.expenses.savings) || []) {
    const c = codeOf(s.code) || codeOf(s.action);
    if (!c) continue;
    s.code = c; s.base_month = lastMonth;
    s.base = round2(rows.filter(r => r.code === c && r.month === lastMonth).reduce((a, r) => a + r.amount, 0));
  }
  return card;
}

/** ความครบของข้อมูล — สิ่งที่ทำให้ตัวเลข/คำแนะนำคลาดเคลื่อน (ไม่ใช่ความผิดของใคร) */
export function quality(rows: Row[], sales: SalesDetail, done: string[], cur: string, today: string) {
  const lm = done[done.length - 1] || cur, out: { key: string; ok: boolean; title: string; detail: string; fix: string; fix_label: string }[] = [];
  const total = rows.filter(r => r.month === lm).reduce((a, r) => a + r.amount, 0);
  const generic = rows.filter(r => r.month === lm && (!r.code || GENERIC.test(r.name)));
  const gAmt = generic.reduce((a, r) => a + r.amount, 0), gPct = total ? round2(gAmt / total * 100) : 0;
  const gTop = [...new Set(generic.map(r => (r.code ? r.code + " " : "") + r.name))].slice(0, 3).join(", ");
  out.push({ key: "generic", ok: gPct <= 20, title: "ค่าใช้จ่ายลงรหัสที่ชัดเจน",
    detail: gPct ? `${gPct}% ของค่าใช้จ่าย ${lm} อยู่ในรหัสกว้าง (${gTop}) — AI แยกไม่ได้ว่าเป็นค่าอะไร` : "ทุกรายการมีรหัสเฉพาะ", fix: "#fin/accounts", fix_label: "ผังบัญชี" });
  const brs = [...new Set([...Object.keys(sales[lm] || {}), ...rows.filter(r => !r.unit.startsWith("BO:")).map(r => r.unit)])];
  const gaps = brs.map(b => ({ b, d: ((sales[lm] || {})[b] || { days: 0 }).days })).filter(x => x.d < daysIn(lm) * 0.9);
  out.push({ key: "sales_days", ok: !gaps.length, title: "ปิดยอดรายวันครบทุกวัน",
    detail: gaps.length ? gaps.map(x => `${x.b} ปิดยอด ${x.d}/${daysIn(lm)} วันใน ${lm}`).join(" · ") + " — จุดคุ้มทุนและ % ต่อยอดขายจะเพี้ยน" : `ทุกสาขาปิดยอดครบใน ${lm}`, fix: "#acct/sales", fix_label: "Daily Sales" });
  const yd = new Date(Date.parse(today + "T00:00:00Z") - 864e5).toISOString().slice(0, 10), curDays = Number(yd.slice(8, 10));
  const lagging = yd.slice(0, 7) === cur ? brs.filter(b => (((sales[cur] || {})[b]) || { days: 0 }).days < curDays) : [];
  out.push({ key: "sales_mtd", ok: !lagging.length, title: "ปิดยอดเดือนนี้ถึงเมื่อวาน",
    detail: lagging.length ? lagging.map(b => `${b} ปิดยอดแล้ว ${(((sales[cur] || {})[b]) || { days: 0 }).days}/${curDays} วัน`).join(" · ") : "ทันปัจจุบัน", fix: "#acct/sales", fix_label: "Daily Sales" });
  const noCups = brs.map(b => ({ b, n: ((sales[lm] || {})[b] || { no_cups: 0 }).no_cups })).filter(x => x.n);
  out.push({ key: "cups", ok: !noCups.length, title: "บันทึกจำนวนแก้วตอนปิดยอด",
    detail: noCups.length ? noCups.map(x => `${x.b} ไม่มีจำนวนแก้ว ${x.n} วัน`).join(" · ") + " — ต้นทุนต่อแก้วคลาดเคลื่อน" : "มีจำนวนแก้วทุกวัน", fix: "#acct/sales", fix_label: "Daily Sales" });
  const noDept = round2(rows.filter(r => r.month === lm && r.unit === "BO:-").reduce((a, r) => a + r.amount, 0));
  out.push({ key: "bo_dept", ok: !noDept, title: "ค่าใช้จ่าย Back Office ระบุแผนก",
    detail: noDept ? `${noDept.toLocaleString("th-TH")} บาทใน ${lm} ไม่ระบุแผนก` : "ระบุแผนกครบ", fix: "#fin/expflow", fix_label: "ค่าใช้จ่าย" });
  out.push({ key: "history", ok: done.length >= 3, title: "ประวัติพอให้เทียบ (≥ 3 เดือน)",
    detail: done.length >= 3 ? `มี ${done.length} เดือน` : `มี ${done.length} เดือน — ค่ากลาง/แนวโน้ม/ผิดปกติ ยังเชื่อถือได้น้อย`, fix: "", fix_label: "" });
  return { checks: out, score: out.filter(x => x.ok).length, of: out.length };
}

/** ดึงตัวเลขสำหรับ "เดือนนี้จะจบที่เท่าไร" */
export async function upcomingData(sql: Tx, companyId: string, vat: boolean, cur: string) {
  const from = cur + "-01", [y, mo] = cur.split("-").map(Number), to = new Date(Date.UTC(y, mo, 1)).toISOString().slice(0, 10);
  const [docs] = await sql`select coalesce(round(sum(l.line_total + case when ${vat} then 0 else coalesce(l.vat_amount, 0) end), 2), 0) as amount, count(distinct d.id) as n
    from finance.documents d join finance.document_lines l on l.document_id = d.id
    left join finance.chart_of_accounts a on a.company_id = d.company_id and a.account_code = l.account_code
    where d.company_id = ${companyId}::uuid and d.document_type in ('expense', 'bill', 'payment_voucher') and d.status = 'pending_review'
      and coalesce(a.account_type, 'expense') = 'expense' and d.document_date >= ${from}::date and d.document_date < ${to}::date`;
  const [jr] = await sql`select coalesce(round(sum(jl.debit - jl.credit), 2), 0) as amount, count(distinct je.id) as n
    from finance.journal_entries je join finance.journal_lines jl on jl.journal_entry_id = je.id
    join finance.chart_of_accounts a on a.id = jl.account_id and a.account_type = 'expense'
    where je.company_id = ${companyId}::uuid and je.status in ('draft', 'pending_review') and je.source_document_id is null and je.source_payment_id is null
      and je.journal_date >= ${from}::date and je.journal_date < ${to}::date`;
  const [rc] = await sql`select coalesce(round(sum(d.grand_total), 2), 0) as amount, count(*) as n
    from finance.recurring_templates rt join finance.documents d on d.id = rt.document_id
    where rt.company_id = ${companyId}::uuid and rt.active and not exists (select 1 from finance.recurring_runs x where x.template_id = rt.id and x.month = ${cur})`;
  const keys = await sql`select distinct split_part(source_key, ':', 1) as k from finance.journal_entries
    where company_id = ${companyId}::uuid and source_key like any (array[${"payroll:" + cur + ":%"}, ${"stock:" + cur + ":%"}]) and status <> 'reversed'`;
  const [ap] = await sql`select count(*) as n, coalesce(round(sum(x.left_amt), 2), 0) as amount from (
      select d.grand_total - coalesce((select sum(p.amount) from finance.payments p where p.document_id = d.id and p.status in ('pending', 'approved', 'paid')), 0) as left_amt
      from finance.documents d where d.company_id = ${companyId}::uuid and d.document_type in ('bill', 'expense') and d.status = 'posted') x where x.left_amt > 0.009`;
  const has = new Set(keys.map((k: Record<string, unknown>) => String(k.k)));
  return {
    pending: { docs: num(docs.amount), docs_n: Number(docs.n) || 0, journals: num(jr.amount), journals_n: Number(jr.n) || 0 },
    recurring: { amount: num(rc.amount), n: Number(rc.n) || 0 },
    payroll_sent: has.has("payroll"), stock_done: has.has("stock"),
    ap: { amount: num(ap.amount), n: Number(ap.n) || 0 },
  };
}
