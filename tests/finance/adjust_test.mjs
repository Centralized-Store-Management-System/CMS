// ขอลบ / ขอแก้ไข รายการค่าใช้จ่ายที่ลงบัญชีแล้ว (19 ธ.ค. 2569 · เจ้าของร้าน)
// Finance Controller ขอ → Owner อนุมัติ · Owner ทำเอง · ลงเดือนเดิม · งบเดือนที่ปิดแล้วอัปเดต + แถว "ปรับปรุง" พร้อมเหตุผล
// ส่วนตรรกะ (patchSnapshot · parseAfter · สิทธิ์) รันจริงด้วย deno หรือ Node ≥ 22 (ตัด type) · ส่วนที่เหลือตรวจซอร์ส
import { cpSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

let ok = 0, bad = 0;
const t = (name, cond, x) => { if (cond) { ok++; console.log('✓', name); } else { bad++; console.log('✗', name, x ?? ''); } };
const rd = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');

// ---------- ตรรกะ (รันจริง) ----------
const root = new URL('../../supabase/functions/finance-api/', import.meta.url).pathname;
const base = mkdtempSync(join(tmpdir(), 'adj-')), dir = join(base, 'finance-api');
cpSync(root, dir, { recursive: true });
cpSync(new URL('../../supabase/functions/_shared/', import.meta.url).pathname, join(base, '_shared'), { recursive: true });
const TYPES = new Set(['Tx', 'User', 'Line', 'CmsMe', 'Role', 'SysEntry', 'SysLine', 'DocScope', 'Calc', 'Reader', 'Writer', 'State', 'DeptCatalog', 'Row']);
for (const f of readdirSync(dir).filter(f => f.endsWith('.ts'))) {
  let s = readFileSync(join(dir, f), 'utf8');
  s = s.replace(/^import postgres from "npm:postgres@[^"]+";/m, 'const postgres = (() => null) as any;');
  s = s.replace(/import \{([^}]*)\} from "(\.\/[a-z-]+\.ts)";/g, (m, names, from) => {
    const keep = names.split(',').map(x => x.trim()).filter(x => x && !TYPES.has(x.replace(/^type\s+/, '')) && !x.startsWith('type '));
    return keep.length ? `import { ${keep.join(', ')} } from "${from}";` : '';
  });
  s = s.replace(/^import type .*$/mg, '').replace(/Deno\.serve\(/g, '((..._a: unknown[]) => {})(');
  writeFileSync(join(dir, f), s);
}
writeFileSync(join(dir, 'run.ts'), `
if (!(globalThis as any).Deno) (globalThis as any).Deno = { env: { get: () => "" }, serve: () => {} };
const A = await import("./adjust.ts");
const out: Record<string, unknown> = {};
const snap = { lines: [{ group: "occupancy", code: "5301", label: "ค่าไฟฟ้า", source: "fin", amount: 1000 }], totals: { revenue: 50000, cost: 30000, profit: 20000 }, finance_deduct: 30000 };
out.br = A.patchSnapshot(snap, [{ code: "5301", name: "ค่าไฟฟ้า", pnl_group: "occupancy", amount: -1000 }], "ลบรายการ EXP-1: ทดลอง", "B0001", { document_number: "EXP-1", kind: "delete", reason: "ทดลอง" });
out.orig = snap;
out.bo = A.patchSnapshot({ lines: [], totals: { revenue: 0, cost: 500, profit: -500 }, finance_deduct: 500 }, [{ code: "5303", name: "โทร", pnl_group: "occupancy", amount: 800, dept: "D04 · HR" }], "แก้ไข (ยอดใหม่)", "", {});
out.arr = [A.pgArr(["a-1", "b-2"]), A.pgArr([])];
const COA: Record<string, any> = { "5303": { account_id: "a3", account_code: "5303", account_name: "ค่าโทรศัพท์", pnl_group: "occupancy", account_type: "expense", allow_post: true, is_active: true },
  "5300": { account_id: "a0", account_code: "5300", account_name: "หัวหมวด", pnl_group: "occupancy", account_type: "expense", allow_post: false, is_active: true },
  "4010": { account_id: "r1", account_code: "4010", account_name: "ยอดขาย", pnl_group: "rev_store", account_type: "revenue", allow_post: true, is_active: true } };
const tx = (s: TemplateStringsArray, ...v: unknown[]) => {
  const q = s.join("?");
  if (q.includes("org_departments")) return Promise.resolve([{ id: "1", dept_no: "D04", name: "HR", department_code: "HR", status: "active" }]);
  if (q.includes("backoffice.rows")) return Promise.resolve([{ r: 2, vals: ["code", "name", "status"] }, { r: 3, vals: ["B0001", "สาขา 1", "เปิด"] }, { r: 4, vals: ["B0002", "สาขา 2", "เปิด"] }]);
  if (q.includes("chart_of_accounts")) return Promise.resolve(COA[String(v[1])] ? [COA[String(v[1])]] : []);
  return Promise.resolve([]);
};
const U = { companyId: "c", actorRef: "u:9", role: "verifier", displayName: "FC" } as any;
const before = { date: "2026-11-21", branch_code: "B0001", department: "", department_no: "", offset_account_id: "cash", offset_code: "1000",
  lines: [{ account_id: "a1", account_code: "5301", account_name: "ค่าไฟฟ้า", pnl_group: "occupancy", amount: 1000 }] };
const err = async (f: () => Promise<unknown>) => { try { await f(); return "no-error"; } catch (e) { return String((e as any).status || "") + " " + (e as Error).message; } };
out.same = await err(() => A.parseAfter(tx, U, { changes: {} }, before as any));
out.header = await err(() => A.parseAfter(tx, U, { changes: { lines: [{ account_code: "5300", amount: 10 }] } }, before as any));
out.revenue = await err(() => A.parseAfter(tx, U, { changes: { lines: [{ account_code: "4010", amount: 10 }] } }, before as any));
out.zero = await err(() => A.parseAfter(tx, U, { changes: { lines: [{ account_code: "5303", amount: 0 }] } }, before as any));
out.boNoDept = await err(() => A.parseAfter(tx, U, { changes: { back_office: true } }, before as any));
out.badBranch = await err(() => A.parseAfter(tx, U, { changes: { branch_code: "B9999" } }, before as any));
out.edit = await A.parseAfter(tx, U, { changes: { date: "2026-11-25", lines: [{ account_code: "5303", amount: 800 }] } }, before as any);
out.toBo = await A.parseAfter(tx, U, { changes: { back_office: true, department_no: "D04" } }, before as any);
out.toBr = await A.parseAfter(tx, U, { changes: { branch_code: "B0002" } }, before as any);
out.staff = await err(() => A.requestAdjust({ document_id: "00000000-0000-0000-0000-000000000001", kind: "delete", reason: "ทดสอบ" }, { ...U, role: "staff" }, "r"));
out.hrCtrl = await err(() => A.requestAdjust({ document_id: "00000000-0000-0000-0000-000000000001", kind: "delete", reason: "ทดสอบ" }, { ...U, role: "viewer" }, "r"));
out.noReason = await err(() => A.requestAdjust({ document_id: "00000000-0000-0000-0000-000000000001", kind: "delete", reason: "" }, U, "r"));
out.badKind = await err(() => A.requestAdjust({ document_id: "00000000-0000-0000-0000-000000000001", kind: "purge", reason: "ทดสอบ" }, U, "r"));
out.ctrlDecide = await err(() => A.decideAdjust({ id: "00000000-0000-0000-0000-000000000001", decision: "approve" }, U, "r"));
out.rejNoNote = await err(() => A.decideAdjust({ id: "00000000-0000-0000-0000-000000000001", decision: "reject", note: "" }, { ...U, role: "owner" }, "r"));
console.log("@@" + JSON.stringify(out));
`);
const hasDeno = spawnSync('deno', ['--version'], { encoding: 'utf8' }).status === 0;
const nodeTs = Number(process.versions.node.split('.')[0]) >= 22;
const r = hasDeno ? spawnSync('deno', ['run', '--quiet', '--no-check', '--allow-read', '--allow-env', join(dir, 'run.ts')], { encoding: 'utf8' })
  : nodeTs ? spawnSync(process.execPath, ['--experimental-strip-types', '--no-warnings', join(dir, 'run.ts')], { encoding: 'utf8' }) : null;
if (!r) console.log('(ข้ามส่วนรันจริง: ไม่มี deno / Node < 22)');
else {
  const line = String(r.stdout || '').split('\n').find(l => l.startsWith('@@'));
  t('โหลด adjust.ts ได้', !!line, (r.stderr || '').slice(0, 400));
  if (line) {
    const o = JSON.parse(line.slice(2));
    const adj = o.br.lines.find(l => l.source === 'adj');
    t('งบเดือนที่ปิดแล้ว: เพิ่มแถว "ปรับปรุง" + เหตุผล (ยอดติดลบ) · รายการเดิมยังอยู่', adj && adj.amount === -1000 && /ลบรายการ EXP-1: ทดลอง/.test(adj.label) && o.br.lines.length === 2 && adj.group === 'occupancy', o.br.lines);
    t('งบเดือนที่ปิดแล้ว: ยอดรวมค่าใช้จ่าย/กำไร/ยอดจาก Finance ปรับตาม', o.br.totals.cost === 29000 && o.br.totals.profit === 21000 && o.br.finance_deduct === 29000, o.br.totals);
    t('งบเดือนที่ปิดแล้ว: เก็บประวัติการปรับ', o.br.adjustments.length === 1 && o.br.adjustments[0].reason === 'ทดลอง' && o.br.adjustments[0].amount === -1000);
    t('ไม่แก้ snapshot เดิมทับ (สร้างใหม่)', o.orig.lines.length === 1 && o.orig.totals.cost === 30000);
    t('Back Office: แถวหมวด bo + แผนก', o.bo.lines[0].group === 'bo' && o.bo.lines[0].dept === 'D04 · HR' && o.bo.totals.cost === 1300 && o.bo.totals.profit === -1300, o.bo);
    t('อาร์เรย์ Postgres', o.arr[0] === '{"a-1","b-2"}' && o.arr[1] === '{}', o.arr);
    t('แก้ไข: ไม่มีอะไรเปลี่ยน = 400', /^400/.test(o.same), o.same);
    t('แก้ไข: รหัสหัวข้อหมวด = 400', /^400 .*หัวข้อหมวด/.test(o.header), o.header);
    t('แก้ไข: รหัสรายได้ = 400', /^400/.test(o.revenue), o.revenue);
    t('แก้ไข: ยอด 0 = 400', /^400/.test(o.zero), o.zero);
    t('แก้ไข: Back Office ไม่เลือกแผนก = 400', /^400 .*แผนก/.test(o.boNoDept), o.boNoDept);
    t('แก้ไข: สาขาไม่มีจริง = 400', /^400 .*B9999/.test(o.badBranch), o.badBranch);
    t('แก้ไข: รหัส + ยอด + วันที่ใหม่ (บัญชีคู่เดิม)', o.edit.date === '2026-11-25' && o.edit.lines.length === 1 && o.edit.lines[0].account_code === '5303' && o.edit.lines[0].amount === 800 && o.edit.offset_account_id === 'cash' && o.edit.branch_code === 'B0001', o.edit);
    t('แก้ไข: ย้ายไป Back Office + แผนก', o.toBo.branch_code === '' && o.toBo.department_no === 'D04' && o.toBo.department === 'HR' && o.toBo.lines[0].account_code === '5301', o.toBo);
    t('แก้ไข: ย้ายสาขา', o.toBr.branch_code === 'B0002' && o.toBr.department_no === '', o.toBr);
    t('Staff ขอไม่ได้ (403)', /^403/.test(o.staff), o.staff);
    t('HR Controller ขอไม่ได้ (403)', /^403/.test(o.hrCtrl), o.hrCtrl);
    t('ต้องมีเหตุผล', /^400 .*เหตุผล/.test(o.noReason), o.noReason);
    t('ชนิดคำขอ: ลบ / แก้ไข เท่านั้น', /^400/.test(o.badKind), o.badKind);
    t('Finance Controller อนุมัติเองไม่ได้ (Owner เท่านั้น)', /^403 .*Owner/.test(o.ctrlDecide), o.ctrlDecide);
    t('ไม่อนุมัติต้องมีเหตุผล', /^400 .*เหตุผล/.test(o.rejNoNote), o.rejNoNote);
  }
}

// ---------- ซอร์ส ----------
const adj = rd('supabase/functions/finance-api/adjust.ts'), idx = rd('supabase/functions/finance-api/index.ts'), em = rd('supabase/functions/finance-api/exec-map.ts');
t('ใครขอได้: Owner + Finance Controller (verifier) · อนุมัติ = Owner', /REQUESTERS = \["owner", "verifier"\]/.test(adj) && /if \(u.role !== "owner"\) fail\(403, "อนุมัติการลบ/.test(adj));
t('Owner ขอ = ทำทันที · Controller = รออนุมัติ + แจ้งเตือน Owner', /status: "approved", \.\.\.res/.test(adj) && /notifyOwner\(tx, row, doc\)/.test(adj));
t('ลบ = กลับรายการลงวันที่เดิม (ไม่ลบข้อมูล) + เอกสาร "กลับรายการ" + ภาษีที่ยังไม่ยื่น = ปรับปรุง + 50 ทวิ ยกเลิก',
  /reverseEntry\(tx, u, j\.id, ymd\(j\.journal_date\), tag\)/.test(adj) && /status = 'reversed'/.test(adj) && /tax_transactions set status = 'adjusted'.*status <> 'filed'/.test(adj) && /wht_certificates set status = 'voided'/.test(adj) && !/delete from finance/.test(adj));
t('แก้ไข = ปรับปรุง 2 ใบ (ยอดเดิม − วันที่/สาขาเดิม · ยอดใหม่ +)', /date: before\.date, st: before/.test(adj) && /date: after\.date, st: after/.test(adj));
t('ภาษียื่นแล้ว = ห้าม', /status = 'filed'/.test(adj) && /ยื่นแบบแล้ว/.test(adj));
t('เดือนที่ปิดงบแล้ว = อัปเดต snapshot เดือนนั้น', /pnl_months where .*status = 'closed' for update/.test(adj) && /patchSnapshot\(/.test(adj));
t('คำขอเปลี่ยนไปก่อนอนุมัติ = ให้ขอใหม่', /เปลี่ยนไปหลังยื่นคำขอ/.test(adj));
t('finance-api ลงทะเบียน adjust.list / request / decide / cancel', /"adjust\.list": ADJ\.listAdjust/.test(idx) && /"adjust\.request": ADJ\.requestAdjust, "adjust\.decide": ADJ\.decideAdjust, "adjust\.cancel": ADJ\.cancelAdjust/.test(idx));
t('Executive Access: ทุก action ผูกเมนู (อนุมัติ = เมนู approvals)', ['adjust.list', 'adjust.request', 'adjust.cancel', 'adjust.decide'].every(a => em.includes('"' + a + '"')) && /"adjust\.decide": F\("approvals"\)/.test(em));
const mig = rd('supabase/migrations/20261219_expense_adjustments.sql');
t('ตาราง expense_adjustments ปิดสิทธิ์ anon/authenticated · คำขอค้างได้เรื่องเดียว', /revoke all on finance\.expense_adjustments from anon, authenticated/.test(mig) && /expense_adjustments_one_pending .* where status = 'pending'/.test(mig));
t('ที่มาสมุดรายวันใหม่ "adjust" + ประวัติ "adjusted"', /'sales', 'adjust'\]/.test(mig) && /'recalled', 'adjusted'\]/.test(mig));
const pnl = rd('supabase/functions/finance-api/pnl.ts'), cat = rd('supabase/functions/finance-api/expense-categories.ts');
t('P&L: แถวปรับปรุงแยก + เลขที่ + เหตุผล · สาขาของรายการปรับปรุงเอง', /adj\.adj_id, adj\.adj_kind, adj\.adj_reason, adj\.adj_doc/.test(pnl) && /when je\.source_type = 'adjust' then coalesce\(je\.branch_code, ''\)/.test(pnl) && /group by 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13/.test(pnl));
t('รายงานค่าใช้จ่ายตามหมวด: แถวปรับปรุง + เหตุผล', /adj\.adj_reason/.test(cat) && /when je\.source_type = 'adjust'/.test(cat));
const pm = rd('js/pnl-month.js');
t('หน้า P&L: แถว "ปรับปรุง (ลบ/แก้ไข)" แยกจากรายการเดิม พร้อมเหตุผล', /adj: 'ปรับปรุง \(ลบ\/แก้ไข\)'/.test(pm) && /adjKey\(r\)/.test(pm) && /adjLabel\(r\)/.test(pm) && /x\.adj \? 'adj'/.test(pm));
const core = rd('modules/finance/js/fin-core.js'), ui = rd('modules/finance/js/fin-adjust.js');
t('หน้าจอ: โมดูล fin-adjust ลงทะเบียน + ปุ่มในหน้าเอกสาร / เบิก–เคลียร์ / รออนุมัติ', /'js\/fin-adjust\.js\?v=[\d.]+': \['adjust'\]/.test(core) && /F\.adjust\.mount\(el, d\)/.test(rd('modules/finance/js/fin-pages-docs.js'))
  && /F\.adjust\.mount\(el, r\.document\)/.test(rd('modules/finance/js/fin-pages-flow.js')) && /F\.adjust\.queue\(el\)/.test(rd('modules/finance/js/fin-pages-main.js')));
t('หน้าจอ: แก้ได้ทุกอย่าง (วันที่ · สาขา/แผนก · รหัส · ยอด) + เหตุผลบังคับ', /name="date"/.test(ui) && /name="unit"/.test(ui) && /name="dept"/.test(ui) && /name="code"/.test(ui) && /name="amt"/.test(ui) && /name="reason"[^>]*required/.test(ui));
t('ชื่อที่มาสมุดรายวัน "adjust" เป็นภาษาไทย', /adjust: 'ปรับปรุง/.test(core));
console.log(`ผ่าน ${ok} / ${ok + bad}`);
process.exit(bad ? 1 : 0);
