// finance-api (TypeScript) — โหลดทุกไฟล์ด้วย Node (ตัด type) แทนฐานข้อมูลด้วยตัวจำลอง เพื่อจับไฟล์ที่พัง/อ้างผิด ก่อน deploy
// + ตรวจเงินเดือนเข้า Finance: แยกสาขาตามสัดส่วน · Back Office · เดบิต = เครดิต ทุกสาขา (12 ธ.ค. 2569)
import { cpSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

let ok = 0, bad = 0;
const t = (name, cond, x) => { if (cond) ok++; else { bad++; console.log('✗', name, x ?? ''); } };
const root = new URL('../../supabase/functions/finance-api/', import.meta.url).pathname;
// คัดลอกคู่กับ _shared (โค้ดใช้ร่วมระหว่างฟังก์ชัน · finance-api import ../_shared/exec-gate.ts · 17 ธ.ค. 2569)
const base = mkdtempSync(join(tmpdir(), 'finapi-')), dir = join(base, 'finance-api');
cpSync(root, dir, { recursive: true });
cpSync(new URL('../../supabase/functions/_shared/', import.meta.url).pathname, join(base, '_shared'), { recursive: true });
for (const f of readdirSync(dir).filter(f => f.endsWith('.ts'))) {
  let s = readFileSync(join(dir, f), 'utf8');
  s = s.replace(/^import postgres from "npm:postgres@[^"]+";/m, 'const postgres = (() => null) as any;');
  // Node ตัด type แต่ไม่ลบชื่อ type ใน import (Deno ลบให้) → เอาชื่อ type ออกจากรายการ import
  const TYPES = new Set(['Tx', 'User', 'Line', 'CmsMe', 'Role', 'SysEntry', 'SysLine', 'DocScope', 'Calc', 'Reader', 'Writer']);
  s = s.replace(/import \{([^}]*)\} from "(\.\/[a-z-]+\.ts)";/g, (m, names, from) => {
    const keep = names.split(',').map(x => x.trim()).filter(x => x && !TYPES.has(x.replace(/^type\s+/, '')) && !x.startsWith('type '));
    return keep.length ? `import { ${keep.join(', ')} } from "${from}";` : '';
  });
  s = s.replace(/^import type .*$/mg, '');
  s = s.replace(/Deno\.serve\(/g, '((..._a: unknown[]) => {})(');   // ไม่เปิดพอร์ตตอนทดสอบ (Deno จริงต้องขอสิทธิ์เครือข่าย)
  writeFileSync(join(dir, f), s);
}
writeFileSync(join(dir, 'run.ts'), `
if (!(globalThis as any).Deno) (globalThis as any).Deno = { env: { get: () => "" }, serve: () => {} };
const files = ${JSON.stringify(readdirSync(root).filter(f => f.endsWith('.ts')))};
const out: Record<string, unknown> = {};
for (const f of files) { try { await import("./" + f); out[f] = "ok"; } catch (e) { out[f] = String((e as Error).message).slice(0, 200); } }
const P = await import("./payroll.ts");
const rows = [
  { period: "2026-11", status: "ปิดงวดแล้ว", branch: "B0001", branchSplit: "B0001:0.6,B0002:0.4", base: "15000", absentDed: "500", lateDed: "0", otPay: "300", holPay: "0", allowance: "200", bonus: "0", employerSso: "750", sso: "750", tax: "0", otherDed: "100" },
  { period: "2026-11", status: "ปิดงวดแล้ว", branch: "B0001", branchSplit: ":1", base: "20000", absentDed: "0", lateDed: "0", otPay: "0", holPay: "0", allowance: "0", bonus: "0", employerSso: "875", sso: "875", tax: "312.5", otherDed: "0" },
  { period: "2026-11", status: "ปิดงวดแล้ว", branch: "B0002", branchSplit: "", base: "12000.33", absentDed: "0", lateDed: "33.33", otPay: "125.5", holPay: "0", allowance: "0", bonus: "0", employerSso: "600", sso: "600", tax: "0", otherDed: "0" },
];
const CAT = { names: { D00: "ผู้บริหาร", D04: "HR ใหม่" }, byName: { HR: "D04" }, byId: {} };
const E = P.payrollEntries("2026-11", rows as any, Object.fromEntries((rows as any[]).map(r => [r.empId, "D04"])), CAT as any);
const D = await import("./dept.ts");
const DEPT = { legacy: D.deptNoOf(CAT as any, "", "HR"), kept: D.deptNoOf(CAT as any, "D09", "HR"), none: D.deptNoOf(CAT as any, "", "ไม่มี"), name: D.deptName(CAT as any, "D04") };
const STAGE = { none: P.payStage([]), pend: P.payStage([{ status: "pending_review" }]), chk: P.payStage([{ status: "pending_review", checked_by: "u:1" }, { status: "posted" }]),
  ret: P.payStage([{ status: "draft" }, { status: "pending_review" }]), post: P.payStage([{ status: "posted" }]) };
let CHK = "";
try { await P.payrollCheck({ month: "2026-11", decision: "ok" }, { companyId: "c", actorRef: "owner", role: "owner" }, "r"); } catch (e) { CHK = String((e as any).status || (e as Error).message); }
// เอกสารประกอบ: ฐานข้อมูลจำลอง (ชีตหลังร้าน) — ต้องไม่หลุดเลขบัตร / บัญชี / อัตราค่าจ้าง
const SH: Record<string, string[][]> = {
  "พนักงาน": [["id", "code", "firstName", "lastName", "nickname", "position", "branch", "idCard", "bank", "bankAcct", "rate"], ["E1", "E001", "สมชาย", "ใจดี", "ชาย", "บาริสต้า", "B0001", "1234567890123", "KBANK", "999", "15000"]],
  "ลงเวลา": [["date", "empId", "branch", "inTime", "outTime", "workMin", "lateMin", "otMin", "otOk", "otStatus", "inPhoto", "inDist", "decidedBy"], ["2026-11-03", "E1", "B0001", "07:58", "17:30", "540", "0", "30", "30", "อนุมัติ", "photo.jpg", "12", "Owner"], ["2026-12-01", "E1", "B0001", "08:00", "17:00", "480", "0", "0", "", "", "", "", ""]],
  "คำขอ OT": [["date", "empId", "branch", "startTime", "endTime", "minutes", "otOk", "status", "reason", "by", "decidedBy", "decidedAt"], ["2026-11-03", "E1", "B0001", "17:00", "17:30", "30", "30", "อนุมัติ", "ปิดร้านช้า", "ชาย", "Mgr แนน", "2026-11-04T09:00:00Z"]],
  "การลา": [["empId", "type", "dateFrom", "dateTo", "days", "status", "reason", "decidedBy", "decidedAt"], ["E1", "ลาป่วย", "2026-10-30", "2026-11-01", "3", "อนุมัติ", "ไข้", "HR", "2026-10-29"]],
  "คำขอแก้เวลา": [["date", "empId", "inTime", "outTime", "reason", "status", "decidedBy", "decidedAt"]],
  "เงินเดือน": [["period", "empId", "branch", "status", "workDays", "workMin", "lateMin", "otMin", "absent", "unpaid", "paidLeave", "base", "gross", "net", "rate"], ["2026-11", "E1", "B0001", "ปิดงวดแล้ว", "22", "10560", "5", "30", "0", "0", "1", "15000", "15300", "14500", "15000"]],
};
const fakeSql = (_s: TemplateStringsArray, ...v: unknown[]) => { const t = SH[String(v[0])] || []; return Promise.resolve(t.map((vals, i) => ({ r: i + 2, vals }))); };
const EV = await P.buildEvidence(fakeSql, "2026-11");
const I = await import("./insights.ts");
const MS = ["2026-07", "2026-08", "2026-09", "2026-10", "2026-11", "2026-12"];
const CR: any[] = [];
MS.forEach((m, i) => {
  CR.push({ month: m, unit: "B0001", unit_label: "B0001", code: "5301", name: "ค่าไฟฟ้า", group: "occupancy", amount: m === "2026-11" ? 9000 : 5000 + i * 10 });   // พ.ย. พุ่ง
  CR.push({ month: m, unit: "BO:D04", unit_label: "Back Office · D04 HR", code: "5101", name: "เงินเดือน", group: "salary", amount: 20000 + i * 500 });           // ขึ้นช้า ๆ
});
const AN = I.analyze(MS, CR, { "2026-11": { B0001: 100000 } }, "2026-12");
let AIERR = ""; try { await I.costInsightsAI({ months: 6 }, { role: "owner", companyId: "c", actorRef: "owner", vatRegistered: false } as any, "r"); } catch (e) { AIERR = String((e as any).status || (e as Error).message); }
let AIOWN = ""; try { await I.costInsightsAI({ months: 6 }, { role: "approver", companyId: "c" } as any, "r"); } catch (e) { AIOWN = String((e as any).status || ""); }
const TR = I.trend([100, 200, 300, 400]);
const PJ = I.parseInsight('ok {"overview":{"headline":"h","points":["a"],"confidence":"มาก"},"expenses":{"savings":[{"action":"x","save_min":"100","save_max":200},{"action":"y","save_min":1,"save_max":900}],"forecast":{"low":-5,"high":10}},"units":[{"key":"B0001","comment":"c"}]} ท้าย');
const PFIX = I.parseInsight('{"overview":{"headline":"h","points":["a [x] {y}"]},"expenses":{"savings":[{"action":"s","code":"5102","save_max":800},]},"units":[{"key":"B0001","comment":"c"}},"data_needed":["d"]}');
const PEXTRA = I.parseInsight('{"overview":{"headline":"h","points":["a"]},"expenses":{"points":["p"],"savings":[{"action":"s","save_max":1}]}}},"units":[{"key":"B0001","comment":"c"}],"data_needed":["d"]}');   // วงเล็บปิดเกิน (ผล AI 17 ธ.ค. 2569)
const PCUT = I.parseInsight('{"overview":{"headline":"ตัดกลาง","points":["a"');
const PBAD = I.parseInsight("## สรุป\\n- ไม่ใช่ JSON");
const LATE = I.analyze(["2026-08", "2026-09", "2026-10", "2026-11", "2026-12"], [{ month: "2026-10", unit: "B0001", unit_label: "B0001", code: "5301", name: "ไฟ", group: "occupancy", amount: 1000 }, { month: "2026-11", unit: "B0001", unit_label: "B0001", code: "5301", name: "ไฟ", group: "occupancy", amount: 1200 }], {}, "2026-12");
const FA = await import("./assets.ts");
const A1 = { cost: 36001, salvage_value: 1, useful_life_months: 36, in_service_date: "2026-01-01", source: "purchase" };
const A2 = { ...A1, in_service_date: "2026-01-16" };
const FAR = { a1: [FA.depFor(A1, "2025-12"), FA.depFor(A1, "2026-01"), FA.depFor(A1, "2028-12"), FA.depFor(A1, "2029-01"), FA.depThrough(A1, "2026-12"), FA.depThrough(A1, "2030-01")],
  a2: [FA.depFor(A2, "2026-01"), FA.depFor(A2, "2026-02"), FA.depFor(A2, "2029-01"), FA.depFor(A2, "2029-02"), FA.depThrough(A2, "2029-12")],
  legacy: FA.depFor({ ...A1, source: "legacy" }, "2026-05"), disp: [FA.depFor({ ...A1, disposed_at: "2026-06-10" }, "2026-05"), FA.depFor({ ...A1, disposed_at: "2026-06-10" }, "2026-06")],
  loss: FA.disposalLines({ cost: 36001 }, 12000, 0), sold: FA.disposalLines({ cost: 36001 }, 12000, 30000), leg: FA.disposalLines({ cost: 5000, source: "legacy" }, 0, 0),
  code: [FA.nextCode("EQ", ["FA-EQ-0001", "FA-EQ-0009", "FA-IT-0050"]), FA.nextCode("IT", [])] };
const WT = await import("./wht-types.ts");
const WPL = WT.planItems([{ description: "ค่าเช่าพื้นที่", line_total: 10000, wht_type: "rent" }, { description: "ค่าแอร์", line_total: 2000, wht_type: "service" }, { description: "แก้วกาแฟ", line_total: 500, wht_type: "none" }, { description: "ค่าบริการ", line_total: 1000, wht_type: "service" }], true, 1, "2026-12-14", 3);
const WIN = WT.planItems([{ line_total: 1000, wht_type: "interest" }], false, 0.5, "2026-12-14", 3);
const WOLD = { form_type: "pnd53", payee: { name: "บริษัท ก", tax_id: "0105555000001" }, items: [{ code: "5", amount: 10000, rate: 5, tax: 500 }] };
const WEC = [WT.editCheck(WOLD, { ...WOLD, items: [{ code: "5", amount: 10000, rate: 3, tax: 300 }] }, true), WT.editCheck(WOLD, { ...WOLD, payee: { name: "บริษัท ข", tax_id: "0105555000001" } }, true),
  WT.editCheck(WOLD, { ...WOLD, items: [{ code: "5", amount: 9000, rate: 5, tax: 450 }] }, false)];
const PP = await import("./insights-plus.ts");
const UR: any[] = [];
for (const m of ["2026-10", "2026-11"]) { UR.push({ month: m, unit: "B0001", code: "5401", name: "วัตถุดิบ", group: "cogs", amount: 30000 }, { month: m, unit: "B0001", code: "5101", name: "เงินเดือน", group: "salary", amount: 20000 }, { month: m, unit: "B0001", code: "5301", name: "ค่าไฟฟ้า", group: "occupancy", amount: m === "2026-11" ? 8500 : 10000 }); }
UR.push({ month: "2026-11", unit: "BO:D04", code: "5101", name: "เงินเดือน", group: "salary", amount: 10000 });
const USD = { "2026-10": { B0001: { sales: 100000, cups: 2000, days: 31, no_cups: 0 } }, "2026-11": { B0001: { sales: 100000, cups: 2000, days: 30, no_cups: 0 } } };
const SMV = [PP.salesMap({ "2026-11": { B0001: { sales: 36346, cups: 0, days: 2, no_cups: 0 } } }, true), PP.salesMap({ "2026-11": { B0001: { sales: 36346, cups: 0, days: 2, no_cups: 0 } } }, false)];
const UE = PP.unitEconomics(UR, USD, ["2026-10", "2026-11"], false);
const PROJ = PP.projection("2026-12", 1000, { docs: 500, docs_n: 2, journals: 0, journals_n: 0 }, { amount: 3000, n: 1 }, { sent: false, estimate: 20000 }, { done: true, estimate: 9 }, 50000);
const FU = PP.followUp({ created_at: "2026-10-20", answer: JSON.stringify({ v: 2, expenses: { savings: [{ action: "ตั้งเวลาแอร์", code: "5301", base_month: "2026-10", base: 10000, save_min: 1000, save_max: 2000 }, { action: "ใหม่", code: "5301", base_month: "2026-11", base: 1 }] } }) }, UR, "2026-11", 3);
const ST = PP.stampSavings({ expenses: { savings: [{ action: "ลด 5301 ค่าไฟ" }, { action: "ไม่มีรหัส" }] } }, UR, "2026-11");
const QU = PP.quality([...UR, { month: "2026-11", unit: "B0001", code: "5900", name: "ค่าใช้จ่ายอื่น", group: "operating", amount: 80000 }], USD, ["2026-10", "2026-11"], "2026-12", "2026-12-14");
const EX1 = I.extractText({ output: [{ type: "reasoning", content: [{ type: "reasoning_text", text: "We need to produce markdown" }] }, { type: "message", content: [{ type: "output_text", text: "## สรุปผู้บริหาร\\n- ค่าไฟสูง" }] }] });
const EX2 = I.extractText({ output: [{ type: "message", content: [{ type: "output_text", text: "We need to analyze data.\\n\\n## สรุปผู้บริหาร\\n- ok" }] }] });
console.log(JSON.stringify({ load: out, entries: E, ev: EV, dept: DEPT, stage: STAGE, chk: CHK, an: { last: AN.last_month, done: AN.done.length, total: AN.total.last, ratio: AN.total.ratio["2026-11"],
  elec: AN.accounts.find((a: any) => a.label === "5301 ค่าไฟฟ้า"), sal: AN.accounts.find((a: any) => a.label === "5101 เงินเดือน"), units: AN.units.map((u: any) => u.key) }, aierr: AIERR, aiown: AIOWN, tr: TR, pj: PJ, pbad: PBAD, pfix: PFIX, pextra: PEXTRA, pcut: PCUT, late: { start: LATE.data_start, done: LATE.done, unusual: LATE.accounts[0].unusual }, ex1: EX1, ex2: EX2, far: FAR, wpl: WPL, win: WIN, wec: WEC, wform: [WT.formFor(true, "rent"), WT.formFor(false, "rent"), WT.formFor(false, "interest"), WT.isJuristic("0105555000001"), WT.isJuristic("1100100000001")], wtypes: WT.WHT_TYPES.map(t => [t.key, t.rate, t.code]), smv: SMV, ue: UE, proj: PROJ, fu: FU, st: ST, qu: QU }));
`);
// CI มี Deno (Node 20 ตัด type ไม่ได้) · เครื่องที่ไม่มี Deno ใช้ Node ≥ 22 ตัด type แทน
const hasDeno = spawnSync('deno', ['--version'], { encoding: 'utf8' }).status === 0;
const nodeTs = Number(process.versions.node.split('.')[0]) >= 22;
const r = hasDeno ? spawnSync('deno', ['run', '--quiet', '--no-check', '--allow-read', '--allow-env', join(dir, 'run.ts')], { encoding: 'utf8' })
  : nodeTs ? spawnSync(process.execPath, ['--experimental-strip-types', '--no-warnings', join(dir, 'run.ts')], { encoding: 'utf8' }) : null;
if (!r) { console.log('ข้าม: ไม่มี Deno และ Node < 22'); }
else if (r.status !== 0) { console.log((r.stderr || r.stdout).slice(0, 800)); bad++; }
else {
  const res = JSON.parse(r.stdout.trim().split('\n').pop());
  for (const [f, v] of Object.entries(res.load)) t('โหลดไฟล์ได้: ' + f, v === 'ok', v);
  const E = res.entries, by = Object.fromEntries(E.map(e => [e.branch_code || '', e]));
  t('แยก 3 หน่วย: B0001 · B0002 · Back Office (อ้างรหัสแผนก D04 · ชื่อปัจจุบัน)', E.length === 3 && by.B0001 && by.B0002 && by[''] && by[''].department_no === 'D04' && by[''].department === 'HR ใหม่' && by[''].key.endsWith(':@D04'), E.map(e => e.key));
  t('รหัสแผนก: ของเก่าที่ไม่มีรหัส เทียบจากชื่อ · มีรหัสแล้วใช้ตามเดิม · ไม่พบ = ว่าง', res.dept.legacy === 'D04' && res.dept.kept === 'D09' && res.dept.none === '' && res.dept.name === 'HR ใหม่', res.dept);
  t('ขั้นเงินเดือน: ไม่ส่ง · รอ Finance ตรวจ · รอ Owner · ตีกลับ · ลงบัญชี', JSON.stringify(res.stage) === JSON.stringify({ none: 'not_sent', pend: 'pending', chk: 'checked', ret: 'returned', post: 'posted' }), res.stage);
  t('Owner ตรวจแทน Finance ไม่ได้ (ขั้นตรวจต้องเป็นฝ่าย Finance)', res.chk === '403', res.chk);
  const an = res.an;
  t('วิเคราะห์: เดือนล่าสุดที่จบแล้ว = พ.ย. (ธ.ค. = สะสม)', an.last === '2026-11' && an.done === 5, an);
  t('วิเคราะห์: ค่าไฟ พ.ย. พุ่งเทียบประวัติตัวเอง → ผิดปกติ', an.elec.unusual === true && an.elec.diff > 3900 && an.elec.last === 9000, an.elec);
  t('วิเคราะห์: เงินเดือนขึ้นทีละน้อยตามปกติ → ไม่ผิดปกติ + แนวโน้มขึ้น', an.sal.unusual === false && an.sal.slope > 0, an.sal);
  t('วิเคราะห์: % ของยอดขาย = ค่าใช้จ่าย / ยอดขาย', Math.abs(an.ratio - (9000 + 22000) / 100000 * 100) < 0.01, an.ratio);
  t('วิเคราะห์: แยกสาขา และ Back Office ตามแผนก', an.units.includes('B0001') && an.units.includes('BO:D04'), an.units);
  t('แนวโน้มเส้นตรง: 100,200,300,400 → เดือนหน้า 500', res.tr.next === 500 && res.tr.slope === 100, res.tr);
  t('AI: ยังไม่ตั้งคีย์ → 503 (ตัวเลขยังดูได้)', res.aierr === '503', res.aierr);
  t('AI: เฉพาะ Owner', res.aiown === '403', res.aiown);
  t('วิเคราะห์: เริ่มนับจากเดือนแรกที่มีข้อมูล (เดือนก่อนใช้ระบบไม่ใช่ 0) → ไม่จับผิดปกติเพราะประวัติน้อย', res.late.start === '2026-10' && res.late.done.join() === '2026-10,2026-11' && res.late.unusual === false, res.late);
  t('การ์ด AI: แปลง JSON · ความเชื่อมั่นนอกค่า → ต่ำ · ตัวเลขติดลบ → 0 · ทางลดเรียงมากไปน้อย', res.pj && res.pj.v === 2 && res.pj.overview.confidence === 'ต่ำ' && res.pj.expenses.forecast.low === 0 && res.pj.expenses.savings[0].action === 'y' && res.pj.expenses.savings[1].save_min === 100 && res.pj.units[0].key === 'B0001', res.pj);
  { const b = res.ue.branches[0];
    t('จุดคุ้มทุน: คงที่ (ค่ากลาง 29,250) ÷ (1 − วัตถุดิบ 30%) = 41,786/เดือน · 1,392.86/วัน · 28 แก้ว/วัน · เผื่อ 58%', b.ready && b.fixed === 29250 && b.be_month === 41785.71 && b.be_day === 1392.86 && b.be_cups_day === 28 && b.margin_pct === 58.21 && b.variable_pct === 30, b);
    t('ต้นทุนต่อแก้ว: 58,500 ÷ 2,000 = 29.25 · วัตถุดิบ 15 · ราคาเฉลี่ย 50 · ค่ากลางเดือนก่อน 30', b.cost_per_cup === 29.25 && b.per_cup.material === 15 && b.ticket === 50 && b.cost_per_cup_median === 30, b);
    t('จุดคุ้มทุนทั้งบริษัท รวม Back Office (ไม่ปันเข้าสาขา)', res.ue.company && res.ue.company.bo_fixed === 10000 && res.ue.company.be_month > b.be_month, res.ue.company); }
  t('เดือนนี้จะจบที่: จ่ายแล้ว + รออนุมัติ + บิลประจำ + เงินเดือนประมาณ (สต็อกปิดแล้วไม่ประมาณ · 0 ไม่แสดง)', res.proj.total === 24500 && res.proj.sure === 4500 && res.proj.diff === -25500 && res.proj.lines.length === 4 && !res.proj.lines.some(l => /วัตถุดิบ/.test(l.label)), res.proj);
  t('ติดตามผล: ค่าไฟจาก 10,000 → 8,500 = ลดได้ 1,500 ตามคาด · คำแนะนำเดือนเดียวกับที่วัดไม่นับ', res.fu.items.length === 1 && res.fu.items[0].saved === 1500 && res.fu.items[0].status === 'done' && res.fu.waiting === 3, res.fu);
  t('ใส่ยอดฐานตอนบันทึก: ดึงรหัสจากข้อความ · ไม่มีรหัสข้าม', res.st.expenses.savings[0].code === '5301' && res.st.expenses.savings[0].base === 8500 && res.st.expenses.savings[0].base_month === '2026-11' && !res.st.expenses.savings[1].code, res.st);
  { const q = Object.fromEntries(res.qu.checks.map(c => [c.key, c.ok]));
    t('ความครบของข้อมูล: รหัสกว้าง > 20% เตือน · ปิดยอดครบ ok · เดือนนี้ยังไม่ปิดยอด เตือน · ประวัติ < 3 เดือน เตือน', q.generic === false && q.sales_days === true && q.sales_mtd === false && q.history === false && q.cups === true && res.qu.of === 6, res.qu); }
  t('การ์ด AI: วงเล็บปิดเกินจนปิด object ก่อนจบ (...]}}},"units") ยังอ่านได้ครบ', res.pextra && res.pextra.units[0].key === 'B0001' && res.pextra.data_needed[0] === 'd' && res.pextra.expenses.savings[0].action === 's', res.pextra);
  t('การ์ด AI: ซ่อม JSON ที่โมเดลเขียนพลาด (ปิด units ด้วย } · ลูกน้ำเกิน) · วงเล็บในข้อความไม่แตะ', res.pfix && res.pfix.units[0].key === 'B0001' && res.pfix.data_needed[0] === 'd' && res.pfix.overview.points[0] === 'a [x] {y}' && res.pfix.expenses.savings[0].code === '5102', res.pfix);
  t('การ์ด AI: คำตอบถูกตัดกลาง → ปิดวงเล็บให้', res.pcut && res.pcut.overview.headline === 'ตัดกลาง', res.pcut);
  { const m = Object.fromEntries(res.wtypes.map(x => [x[0], x]));
    t('50 ทวิ อัตราตามหัวข้อ: ขนส่ง/ประกัน/ดอกเบี้ย 1% · โฆษณา 2% · บริการ/จ้างทำของ/วิชาชีพ 3% · ค่าเช่า/รางวัล 5% · ปันผล 10%', m.transport[1] === 1 && m.insurance[1] === 1 && m.interest[1] === 1 && m.advertising[1] === 2 && m.service[1] === 3 && m.hire[1] === 3 && m.professional[1] === 3 && m.rent[1] === 5 && m.prize[1] === 5 && m.dividend[1] === 10, m);
    t('50 ทวิ ข้อในแบบ: ค่าเช่า/บริการ/ขนส่ง/โฆษณา = ข้อ 5 · ดอกเบี้ย = 4(ก) · วิชาชีพอิสระ = 6 · นายหน้า = 2 · ลิขสิทธิ์ = 3 · ปันผล = 4(ข)', m.rent[2] === '5' && m.service[2] === '5' && m.transport[2] === '5' && m.advertising[2] === '5' && m.interest[2] === '4a' && m.professional[2] === '6' && m.commission[2] === '2' && m.royalty[2] === '3' && m.dividend[2].startsWith('4b'), m); }
  t('50 ทวิ จากเอกสาร: รวมตามประเภทของรหัสค่าใช้จ่าย · ไม่หักข้าม · ป้าย "ค่าเช่า"/"ค่าบริการ"', res.wpl.length === 2 && res.wpl[0].type === 'rent' && res.wpl[0].rate === 5 && res.wpl[0].tax === 500 && res.wpl[0].label === 'ค่าเช่า' && res.wpl[1].amount === 3000 && res.wpl[1].tax === 90, res.wpl);
  t('50 ทวิ บุคคลธรรมดา: ดอกเบี้ย 15% · เคลียร์บางส่วนตามสัดส่วน', res.win[0].rate === 15 && res.win[0].amount === 500 && res.win[0].tax === 75, res.win);
  t('แบบที่ยื่น: นิติบุคคล = ภ.ง.ด.53 เสมอ · บุคคลธรรมดา = ภ.ง.ด.3 · ดอกเบี้ยบุคคล = ภ.ง.ด.2 · เลข 0 นำหน้า = นิติบุคคล', JSON.stringify(res.wform) === JSON.stringify(['pnd53', 'pnd3', 'pnd2', true, false]), res.wform);
  t('แก้ใบเดิม: ยื่นแบบแล้วห้ามเปลี่ยนยอด/อัตรา · แก้ชื่อได้แต่เตือน ป.ป.01 · ยังไม่ยื่นแก้ได้ทุกช่อง', !!res.wec[0].block && !res.wec[1].block && /ป\.ป\.01/.test(res.wec[1].warn) && !res.wec[2].block && !res.wec[2].warn, res.wec);
  t('Cost Insights ยอดขายก่อน VAT = P&L (36,346 ÷ 1.07 = 33,968.22 · ตรงกับสมุดรายวันยอดขาย พ.ย.)', res.smv[0]['2026-11'].B0001 === 33968.22 && res.smv[1]['2026-11'].B0001 === 36346, res.smv);
  { const f = res.far, bal = L => Math.round(L.reduce((a, l) => a + (l.debit || 0) - (l.credit || 0), 0) * 100) / 100, by = (L, c) => L.find(l => l.code === c) || {};
    t('ค่าเสื่อม: เส้นตรง (36,001 − ซาก 1) ÷ 36 = 1,000/เดือน · ก่อนเริ่มใช้ 0 · ครบ 36 เดือนแล้วหยุด · สะสมไม่เกินฐาน', JSON.stringify(f.a1) === JSON.stringify([0, 1000, 1000, 0, 12000, 36000]), f.a1);
    t('ค่าเสื่อม: เริ่มกลางเดือน (16 ม.ค.) คิดตามวัน 16/31 = 516.13 · เดือนสุดท้ายเก็บเศษ 483.87 ให้ครบ 36,000 พอดี', JSON.stringify(f.a2) === JSON.stringify([516.13, 1000, 483.87, 0, 36000]), f.a2);
    t('ค่าเสื่อม: ของเดิม (เงินลงทุนเปิดร้าน) ไม่คิดซ้ำ · ตัดจำหน่ายแล้วหยุดตั้งแต่เดือนนั้น', f.legacy === 0 && f.disp[0] === 1000 && f.disp[1] === 0, [f.legacy, f.disp]);
    t('ตัดจำหน่าย (ชำรุด): Dr ค่าเสื่อมสะสม 12,000 · Dr ขาดทุน 24,001 / Cr ราคาทุน 36,001 · สมดุล', by(f.loss, '1590').debit === 12000 && by(f.loss, '5803').debit === 24001 && by(f.loss, '1500').credit === 36001 && bal(f.loss) === 0, f.loss);
    t('ขาย 30,000 (มูลค่าคงเหลือ 24,001): Dr เงินสด 30,000 · Cr กำไร 5,999 · สมดุล', by(f.sold, '1000').debit === 30000 && by(f.sold, '4101').credit === 5999 && !by(f.sold, '5803').debit && bal(f.sold) === 0, f.sold);
    t('ตัดจำหน่ายของเดิม: ไม่ลงบัญชี (มูลค่าอยู่ในเงินลงทุนเปิดร้าน)', f.leg.length === 0);
    t('รหัสสินทรัพย์รันต่อในหมวด: FA-EQ-0010 · หมวดใหม่ FA-IT-0001', f.code[0] === 'FA-EQ-0010' && f.code[1] === 'FA-IT-0001', f.code); }
  t('การ์ด AI: ไม่ใช่ JSON → เก็บข้อความเดิม (null)', res.pbad === null, res.pbad);
  t('AI: ไม่เอาข้อความ "คิด" ของโมเดล (reasoning) มาแสดง', res.ex1 === '## สรุปผู้บริหาร\n- ค่าไฟสูง', res.ex1);
  t('AI: ตัดข้อความก่อนหัวข้อแรก (ร่างภาษาอังกฤษ)', res.ex2 === '## สรุปผู้บริหาร\n- ok', res.ex2);
  for (const e of E) {
    const dr = e.lines.reduce((a, l) => a + (l.debit || 0), 0), cr = e.lines.reduce((a, l) => a + (l.credit || 0), 0);
    t('เดบิต = เครดิต: ' + e.key, Math.abs(dr - cr) < 0.006, [dr, cr]);
    t('วันที่ = สิ้นเดือน: ' + e.key, e.date === '2026-11-30');
  }
  const l = (e, c) => (e.lines.find(x => x.code === c) || {});
  t('B0001 เงินเดือน 60% ของ (15000 − 500)', Math.abs(l(by.B0001, '5101').debit - 14500 * 0.6) < 0.01);
  t('B0002 = 40% คนแรก + คนที่สามเต็ม', Math.abs(l(by.B0002, '5101').debit - (14500 * 0.4 + 12000.33 - 33.33)) < 0.02);
  t('Back Office (":1") ไม่ไปตกสาขาของพนักงาน', Math.abs(l(by[''], '5101').debit - 20000) < 0.01 && Math.abs(l(by[''], '2203').credit - 312.5) < 0.01);
  t('ประกันสังคมค้างจ่าย = ลูกจ้าง + นายจ้าง', Math.abs(l(by.B0001, '2202').credit - (750 + 750) * 0.6) < 0.01);
  const ev = res.ev, txt = JSON.stringify(ev);
  t('เอกสารประกอบ: มีชื่อ รหัส ตำแหน่ง ชั่วโมงทำงาน', ev.people.length === 1 && ev.people[0].name === 'สมชาย ใจดี' && ev.people[0].code === 'E001' && ev.people[0].workMin === 10560, ev.people);
  t('เอกสารประกอบ: ไม่มีเลขบัตร / บัญชี / อัตราค่าจ้าง / เงินเดือน / รูป / ระยะ', !/1234567890123|KBANK|"bankAcct"|"rate"|"gross"|"net"|"base"|photo\.jpg|"inDist"/.test(txt), txt.slice(0, 300));
  t('เอกสารประกอบ: ลงเวลาเฉพาะเดือนนี้', ev.attendance.length === 1 && ev.attendance[0].date === '2026-11-03');
  t('เอกสารประกอบ: OT มีผู้อนุมัติ + เวลาอนุมัติ', ev.ot.length === 1 && ev.ot[0].decidedBy === 'Mgr แนน' && !!ev.ot[0].decidedAt);
  t('เอกสารประกอบ: ลาที่คร่อมเดือนนับด้วย', ev.leaves.length === 1);
}
console.log(`fin_ts: ผ่าน ${ok} ไม่ผ่าน ${bad}`);
process.exit(bad ? 1 : 0);
