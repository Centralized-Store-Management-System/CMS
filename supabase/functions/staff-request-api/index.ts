// staff-request-api — Staff Request: คำขอของพนักงานที่ต้องผ่านลำดับผู้อนุมัติ (ตาราง public.staff_requests / staff_request_flows)
// - เข้าได้ 2 แบบ: บัญชีหลังร้าน (x-cms-kind: user → backoffice?action=bootstrap) · แอปพนักงาน/ลงเวลา (x-cms-kind: staff → action=my)
// - ลำดับอนุมัติ = staff_request_flows.steps (แก้ได้ที่ Approval Flow) · สำเนาไว้ในคำขอตอนยื่น
// - ผู้อนุมัติแต่ละขั้น: role ตรง + สาขาอยู่ในขอบเขต (scope: branch = สาขาผู้ขอ · to_branch = สาขาปลายทาง · all) · Owner อนุมัติแทนได้ทุกขั้น
// - ขั้นที่ผู้ขอเป็นผู้อนุมัติเอง = ข้ามอัตโนมัติ · อนุมัติครบแล้วฐานข้อมูลทำผลให้ (private.sr_apply_due ในรอบทุกนาที)
// - ตั้งค่า (Approval Flow / All Requests): Owner · Admin (IT) · หรือผู้ที่มีสิทธิ์ 'reqadmin'
import postgres from "npm:postgres@3.4.5";
import webpush from "npm:web-push@3.6.7";
import { ExecDenied, execGate } from "../_shared/exec-gate.ts";
const DB_URL = Deno.env.get("SUPABASE_DB_URL") || "";
const SUPA = (Deno.env.get("SUPABASE_URL") || "").replace(/\/$/, "");
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const API = SUPA + "/functions/v1/backoffice";
const BUCKET = "staff-requests";
const sql = DB_URL ? postgres(DB_URL, { max: 4, idle_timeout: 10, connect_timeout: 10 }) : null;
const ORIGINS = new Set([
  "https://centralized-store-management.github.io",
  "https://centralized-store-management-system.github.io",
  ...String(Deno.env.get("HR_TEST_ORIGINS") || "").split(",").map(s => s.trim()).filter(Boolean),
]);
class HttpError extends Error { status: number; constructor(status: number, message: string) { super(message); this.status = status; } }
const cors = (o: string): Record<string, string> => o ? { "access-control-allow-origin": o, "access-control-allow-headers": "content-type,x-cms-session,x-cms-kind", "access-control-allow-methods": "GET,POST,OPTIONS", "vary": "Origin" } : {};
const reply = (x: unknown, s = 200, o = "") => new Response(JSON.stringify(x), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...cors(o) } });
function jsonp(t: string) { try { return JSON.parse(t); } catch { const a = t.indexOf("("), b = t.lastIndexOf(")"); if (a < 0 || b <= a) throw new HttpError(401, "Session ไม่ถูกต้อง"); return JSON.parse(t.slice(a + 1, b)); } }
const UUID = /^[0-9a-f-]{36}$/i, DATE = /^\d{4}-\d{2}-\d{2}$/;
const ROLES = ["manager", "hr", "hr_mgr", "verifier", "dir_hr", "dir_fin", "owner", "admin"], SCOPES = ["branch", "to_branch", "all", "done"];
const PROFILE_KEYS = ["phone", "address", "bank", "bankAcct", "emergency", "email", "nickname", "firstName", "lastName", "nameEn"];
const today = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
const PV = "payroll_view", PV_DAYS = 7;
const plusDays = (d: string, n: number) => new Date(Date.parse(d + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);
const clip = (v: unknown, n = 500) => String(v ?? "").trim().slice(0, n);

type Actor = { kind: string; ref: string; name: string; pos?: string; role: string; uid: string; empId: string; branch: string; access: string[] | "*"; perms: string[]; admin: boolean; hrMgr?: boolean; dir?: string; dirHeld?: string[] };
// คำขอเรื่องเงินเดือน (10 ธ.ค. 2569): ยื่นได้เฉพาะ HR · อนุมัติ HR Manager → Owner · ข้อมูลเงินเดือนเห็นเฉพาะผู้ขอ/ผู้อนุมัติ/Owner (ไม่เปิดให้ IT / reqadmin)
const SAL_TYPES = ["salary_adjust", "salary_view", "salary_export"], isSal = (t: string) => SAL_TYPES.includes(t);
const PAY_TYPES = ["monthly", "daily", "hourly"];
// HR Manager = Role Manager ของแผนก HR (private.hr_mgr) — กลุ่มระบบ hr เหมือนกับ HR Staff จึงต้องดูจากตำแหน่ง
async function withHrMgr(a: Actor): Promise<Actor> {
  if (a.role !== "owner") { try { const [p] = await sql!`select private.actor_position(${a.ref}) as p`; a.pos = String((p && p.p) || ""); } catch (_) { /* ป้ายตำแหน่งไม่มี = ชื่ออย่างเดียว */ } } if (a.role === "hr" && a.empId) { const [r] = await sql!`select private.hr_mgr(${a.empId}) as m`; a.hrMgr = !!(r && r.m); } return withDir(a); }
// Controller (15 ธ.ค. 2569): กลุ่มระบบ verifier + ตำแหน่งในแผนก Finance / HR (private.director_of) → ขั้น dir_fin / dir_hr
async function withDir(a: Actor): Promise<Actor> { if (a.role === "verifier" && a.empId) { const [r] = await sql!`select private.director_of(${a.empId}) as d`; a.dir = String((r && r.d) || ""); } if (a.role === "owner") a.dirHeld = await dirHolders(); return a; }
// ฝ่ายที่มี Controller ใช้งานอยู่ (16 ธ.ค. 2569 · เจ้าของร้าน): มีคนถือตำแหน่ง = ขั้นของ Controller ฝ่ายนั้น Owner กดแทนไม่ได้
// ยังไม่มีคนถือ = Owner อนุมัติแทนได้เหมือนเดิม (งานไม่ค้าง)
async function dirHolders(): Promise<string[]> {
  const out = new Set<string>();
  for (const u of await sheetRows("ผู้ใช้ระบบ (Users)")) {
    const st = String(u.status || "").trim().toLowerCase(), emp = String(u.empId || "");
    if (String(u.role || "").trim().toLowerCase() !== "verifier" || !emp || ["disabled", "inactive", "ลาออก", "ปิด"].includes(st)) continue;
    const [r] = await sql!`select private.director_of(${emp}) as d`;
    if (r && r.d) out.add(String(r.d));
  }
  return [...out];
}
const DIR_STEP: Record<string, string> = { dir_hr: "hr", dir_fin: "fin" };
// งานของ HR (ยื่นแทน · คำขอเงินเดือน · พิมพ์หนังสือรับรอง): HR หรือ HR Controller (15 ธ.ค. 2569: ยังไม่มีพนักงาน HR — HR Controller ทำเอง)
const hrDoer = (a: Actor) => a.role === "hr" || (a.role === "verifier" && a.dir === "hr");
/** ผู้กระทำอยู่ในขั้นนี้ได้ไหม (ไม่นับขอบเขตสาขา) */
const roleMatch = (a: Actor, s: Step) => DIR_STEP[s.role] ? a.role === "verifier" && a.dir === DIR_STEP[s.role] : s.role === "hr_mgr" ? a.role === "hr" && !!a.hrMgr : s.role === a.role;

async function boCall(action: string, token: string) {
  const u = new URL(API); u.searchParams.set("action", action); u.searchParams.set("t", token); u.searchParams.set("callback", "_sr_auth");
  const r = await fetch(u, { cache: "no-store" });
  if (!r.ok) throw new HttpError(401, "Session หมดอายุ");
  const p = jsonp(await r.text());
  if (p && p.ok === false) throw new HttpError(401, p.error || "กรุณาเข้าสู่ระบบใหม่");
  return p.data || p;
}
// แถวชีตเป็น object ตามชื่อฟิลด์แถว 2
async function sheetRows(sheet: string, where = "", args: unknown[] = []) {
  const head = await sql!`select vals from backoffice.rows where sheet = ${sheet} and r = 2 limit 1`;
  const keys: string[] = head[0]?.vals || [];
  const rows = await sql!.unsafe(`select vals from backoffice.rows where sheet = $1 and r > 2 and coalesce(vals->>0,'') <> '' ${where}`, [sheet, ...args] as never[]) as unknown as Array<{ vals: string[] }>;
  return rows.map(r => Object.fromEntries(keys.map((k, i) => [k, r.vals[i] ?? ""])));
}
const splitList = (s: string) => String(s || "").split(",").map(x => x.trim()).filter(Boolean);

async function actor(req: Request): Promise<Actor> {
  const token = req.headers.get("x-cms-session") || "", kind = req.headers.get("x-cms-kind") === "staff" ? "staff" : "user";
  if (!token || token.length > 4096) throw new HttpError(401, "กรุณาเข้าสู่ระบบใหม่");
  if (kind === "user") {
    const d = await boCall("bootstrap", token), me = d.me;
    if (!me) throw new HttpError(401, "ไม่พบผู้ใช้");
    // เก็บรายการสิทธิ์ของเซิร์ฟเวอร์ไว้ใช้กับแอปพนักงาน (ไม่มี bootstrap)
    if (Array.isArray(d.permList) && d.permList.length) sql!`insert into public.staff_request_flows (type,label_en,label_th,grp,enabled,steps) values ('__perms','','','meta',false,${sql!.json(d.permList)}) on conflict (type) do update set steps = excluded.steps`.catch(() => {});
    const role = String(me.role || ""), uid = String(me.uid || "");
    const perms = (Array.isArray(me.perms) ? me.perms : splitList(me.perms)).map(String);
    let empId = "", branch = String(me.branch || ""), access: string[] | "*" = role === "owner" ? "*" : [];
    if (uid) {
      const u = (await sheetRows("ผู้ใช้ระบบ (Users)", "and vals->>0 = $2", [uid]))[0];
      if (u) {
        empId = u.empId; branch = u.branch || branch; const a = splitList(u.branchAccess); access = a.includes("*") ? "*" : [...new Set([u.branch, ...a].filter(Boolean))];
        // สิทธิ์ที่เซิร์ฟเวอร์ backoffice ไม่รู้จัก (reqadmin) อาจไม่มาใน bootstrap → อ่านจากช่องสิทธิ์ในฐานข้อมูลด้วย
        splitList(u.perms).forEach(x => { if (!perms.includes(x)) perms.push(x); });
      }
    }
    if (me.scope === "*" || role === "verifier") access = "*";
    return withHrMgr({ kind, ref: role === "owner" ? "owner" : "u:" + (uid || me.code), name: String(me.name || me.code || role), role, uid, empId, branch, access, perms, admin: role === "owner" || role === "admin" || perms.includes("reqadmin") });
  }
  const d = await boCall("my", token), emp = d.emp || d;
  const empId = String(emp.id || "");
  if (!empId) throw new HttpError(401, "ไม่พบข้อมูลพนักงาน");
  const e = (await sheetRows("พนักงาน", "and vals->>0 = $2", [empId]))[0] || {};
  const u = (await sheetRows("ผู้ใช้ระบบ (Users)", "and vals->>4 = $2 and coalesce(vals->>8,'') <> 'disabled'", [empId]))[0];
  const role = String(e.role || "staff");
  return withHrMgr({ kind, ref: "e:" + empId, name: String(e.nickname || e.firstName || emp.name || empId), role, uid: u ? u.id : "", empId, branch: String(e.branch || ""), access: [String(e.branch || "")], perms: [], admin: false });
}

type Step = { role: string; scope: string };
type Req = { id: string; no: string; type: string; emp_id: string; emp_name: string; user_id: string; requester_ref: string; branch: string; payload: Record<string, unknown>; attachments: Array<Record<string, unknown>>; chain: Step[]; step: number; status: string; history: unknown[]; apply_result: unknown; on_behalf_ref?: string; on_behalf_name?: string; apply_at: string | null; created_at: string; updated_at: string };
function inScope(a: Actor, b: string) { return a.access === "*" || (!!b && a.access.includes(b)); }
function canAct(a: Actor, r: Pick<Req, "branch" | "payload">, s: Step) {
  if (a.role === "owner") return !(DIR_STEP[s.role] && (a.dirHeld || []).includes(DIR_STEP[s.role]));   // ขั้น Controller ที่มีคนถือ = ของ Controller เท่านั้น
  if (s.role === "owner") return false;
  if (s.role === "hr_mgr") return a.role === "hr" && !!a.hrMgr;
  if (DIR_STEP[s.role]) return a.role === "verifier" && a.dir === DIR_STEP[s.role];
  if (s.role === "admin" ? a.role !== "admin" : a.role !== s.role) return false;
  if (s.scope === "branch") return inScope(a, r.branch);
  if (s.scope === "to_branch") return inScope(a, String(r.payload.toBranch || ""));
  return true;
}
const roleLabel: Record<string, string> = { manager: "Manager", hr: "HR", hr_mgr: "HR Manager", verifier: "Controller", dir_hr: "HR Controller", dir_fin: "Finance Controller", owner: "Owner", admin: "Admin (IT)" };
// scope "done" (15 ธ.ค. 2569) = ขั้นหลัง Owner อนุมัติ: ผู้ควบคุมดำเนินการตามที่อนุมัติ + ตรวจเอกสาร แล้วปิดเรื่อง (ทุกสาขา)
const stepLabel = (s: Step) => roleLabel[s.role] + (s.scope === "branch" ? " (สาขาผู้ขอ)" : s.scope === "to_branch" ? " (สาขาปลายทาง)" : s.scope === "done" ? " (ดำเนินการ + ตรวจเอกสาร)" : "");
// ป้าย "ตำแหน่ง_ชื่อ" ในประวัติ (เจ้าของร้าน 17 ธ.ค. 2569 · เช่น HR Controller_xxx) · a.pos จาก private.actor_position ตอนยืนยันตัวตน
const hist = (a: Actor | null, act: string, note = "", step = -1) => ({ at: new Date().toISOString(), by: a ? (a.pos ? a.pos + "_" : "") + a.name : "system", ref: a ? a.ref : "system", role: a ? a.role : "", act, note, step });
// ตรงขั้นแบบไม่นับสิทธิ์อนุมัติแทนของ Owner (ใช้ตัดสินการข้ามขั้น)
const exact = (a: Actor, r: Req, s: Step) => s.role === "owner" ? a.role === "owner" : (a.role !== "owner" && canAct(a, r, s));
// ข้ามขั้นที่ "ผู้กระทำ" เป็นผู้อนุมัติขั้นนั้นอยู่แล้ว (ผู้ขอ = ผู้อนุมัติขั้นนั้น / ผู้อนุมัติคนเดิมในขั้นถัดไป)
function skipOwn(r: Req, a: Actor, why: string) {
  while (r.step < r.chain.length && exact(a, r, r.chain[r.step])) {
    r.history.push(hist(a, "skipped", why === "requester" ? "ข้ามขั้น: ผู้ขอเป็นผู้อนุมัติขั้นนี้" : "อนุมัติต่อเนื่อง (ผู้อนุมัติคนเดียวกัน)", r.step));
    r.step++;
  }
}
type Flow = { type: string; label_en: string; label_th: string; grp: string; steps: Step[]; attach: string; attach_hint: string; enabled: boolean; allow: string[] | null };
async function flows(): Promise<Flow[]> { return await sql!`select type, label_en, label_th, grp, steps, attach, attach_hint, enabled, allow from public.staff_request_flows where grp <> 'meta' order by grp, type` as unknown as Flow[]; }
// รายการหน้าจอที่ขอได้ = สิทธิ์ของเซิร์ฟเวอร์ ตัดรายการ "เฉพาะ Owner" (ช่องที่ 3 = true เช่น dash / pnl / settings)
// เซิร์ฟเวอร์ไม่ให้สิทธิ์เหล่านี้กับบัญชีอื่นแม้อยู่ในช่องสิทธิ์ → ถ้าให้ขอได้ อนุมัติแล้วเมนูก็ไม่ขึ้น (เจอจริง 9 ธ.ค. 2569: ขอ P&L)
function catalogOf(raw: unknown): Array<[string, string]> {
  const list = ((Array.isArray(raw) ? raw : []) as Array<[string, string, boolean?]>).filter(p => Array.isArray(p) && !p[2]).map(p => [String(p[0]), String(p[1])] as [string, string]);
  const out: Array<[string, string]> = list.some(p => p[0] === "reqadmin") ? list : [...list, ["reqadmin", "Staff Request Settings"]];
  // Payroll ดูอย่างเดียว (11 ธ.ค. 2569): สิทธิ์แยกจาก payroll เดิม — ไม่ปิดงวด ไม่แก้ ไม่ export · ต้องผ่าน Owner · ไม่เกิน 7 วัน
  return out.some(p => p[0] === PV) ? out : [...out, [PV, "Payroll (ดูอย่างเดียว · Owner อนุมัติ · ไม่เกิน 7 วัน)"] as [string, string]];
}
async function permCatalog() { return catalogOf((await sql!`select steps from public.staff_request_flows where type = '__perms'`)[0]?.steps); }
// หน้าจอที่เปิดให้ขอ = รายการทั้งหมด ∩ ที่ Owner/IT เลือกไว้ใน Approval Flow ของ Access Request (ว่าง = ทุกรายการ)
async function requestable() {
  const all = await permCatalog(), f = (await sql!`select allow from public.staff_request_flows where type = 'access'`)[0];
  const allow = Array.isArray(f?.allow) ? f.allow as string[] : null;
  return allow ? all.filter(p => allow.includes(p[0])) : all;
}
async function branches() { return (await sheetRows("สาขา")).filter(b => String(b.status || "เปิด") !== "ปิด").map(b => ({ code: String(b.code || b.id), name: String(b.name || b.code) })); }

// ยื่นแทน: เรื่องที่ยื่นแทนได้ · ใครยื่นแทนใครได้ (Manager = ลูกน้องสาขาที่ดูแล · HR / Admin / Owner = ทุกคน)
const ON_BEHALF = ["resign", "transfer", "profile"];
const OB_REASON: Record<string, string> = { verbal: "พนักงานแจ้งด้วยวาจา", letter: "พนักงานส่งเอกสารมา", absent: "ขาดงานติดต่อกัน / ติดต่อไม่ได้" };
const canOnBehalf = (a: Actor) => (["manager", "hr", "admin", "owner"].includes(a.role) || hrDoer(a)) && a.kind === "user";
async function team(a: Actor) {
  if (!canOnBehalf(a)) return [];
  const all = await sheetRows("พนักงาน");
  return all.filter(e => e.status !== "ลาออก" && e.id !== a.empId && e.role !== "owner" && (a.role !== "manager" || (inScope(a, e.branch) && (e.role || "staff") === "staff")))
    .map(e => ({ id: e.id, name: String(e.nickname || e.firstName || e.code), code: e.code, branch: e.branch }));
}
function view(r: Req, a: Actor) {
  const mine = r.requester_ref === a.ref || (!!a.empId && r.emp_id === a.empId);
  const cur = r.status === "pending" ? r.chain[r.step] : null;
  return { ...r, mine, canAct: !!cur && canAct(a, r, cur) && (!mine || a.role === "owner"),
    chainLabels: r.chain.map(stepLabel), current: cur ? stepLabel(cur) : "",
    canCancel: r.requester_ref === a.ref && ["pending", "returned"].includes(r.status), canResubmit: r.requester_ref === a.ref && r.status === "returned",
    canReapply: a.admin && r.status === "approved" && !!r.apply_result, salaryReady: salReady(r, a),
    // สิทธิ์เพิ่มรายคนที่ได้จากคำขอนี้ (Access Request) · Owner ถอนได้ก่อนหมดอายุ
    canRevoke: a.role === "owner" && ((r as unknown as { grants?: Grant[] }).grants || []).some(g => g.status === "active") };
}
type Grant = { perm: string; status: string; expires_at: string | null; applied: boolean };
/** แนบสิทธิ์ที่ได้จากคำขอ (เฉพาะ Access Request) ให้แต่ละแถว */
async function withGrants(rows: Req[]): Promise<Req[]> {
  const ids = rows.filter(r => r.type === "access").map(r => r.id);
  if (!ids.length) return rows;
  const g = await sql!`select request_id, perm, status, expires_at::text, applied from public.iam_user_grants where request_id in ${sql!(ids)} order by created_at`;
  const by: Record<string, Grant[]> = {};
  (g as unknown as Array<Grant & { request_id: string }>).forEach(x => { (by[x.request_id] ||= []).push({ perm: x.perm, status: x.status, expires_at: x.expires_at, applied: x.applied }); });
  return rows.map(r => r.type === "access" ? { ...r, grants: by[r.id] || [] } as Req : r);
}
function salReady(r: Req, a: Actor) {
  const res = (r.apply_result || {}) as Record<string, unknown>;
  return ["salary_view", "salary_export"].includes(r.type) && r.status === "done" && (r.requester_ref === a.ref || a.role === "owner")
    && Date.parse(String(res.until || "")) > Date.now() && !(r.type === "salary_export" && res.used === true);
}
function visible(r: Req, a: Actor) {
  if (a.role === "verifier" && a.dir) return true;   // Controller ดูได้ทุกเรื่องเหมือน Owner (อนุมัติเฉพาะขั้นฝ่ายตัวเอง · ดูข้อมูลเงินเดือนจริงไม่ได้ — salReady)
  if (isSal(r.type)) return r.requester_ref === a.ref || a.role === "owner" || r.chain.some(s => canAct(a, r, s));
  if (a.admin || r.requester_ref === a.ref || (a.empId && r.emp_id === a.empId)) return true;
  return r.chain.some(s => canAct(a, r, s));
}

async function validate(type: string, p: Record<string, unknown>, a: Actor) {
  const o: Record<string, unknown> = { reason: clip(p.reason) };
  if (type === "access") {
    const cat = (await requestable()).map(x => x[0]);
    const asked = (Array.isArray(p.perms) ? p.perms : []).map(String);
    if (asked.some(x => !cat.includes(x))) throw new HttpError(400, "มีหน้าจอที่ไม่เปิดให้ขอ — ให้ Owner/IT กำหนดผ่านตำแหน่งแทน");
    const perms = asked.filter(x => !a.perms.includes(x));
    if (!perms.length) throw new HttpError(400, "เลือกหน้าจอที่ต้องการอย่างน้อย 1 รายการ (ที่ยังไม่มีสิทธิ์)");
    if (!a.uid && a.role !== "owner") throw new HttpError(400, "ยังไม่มีบัญชีหลังร้าน ให้ HR สร้างบัญชีก่อนขอสิทธิ์หน้าจอ");
    const until = clip(p.until, 10);
    if (until && (!DATE.test(until) || until < today())) throw new HttpError(400, "วันหมดอายุต้องเป็นวันนี้หรือหลังจากนี้");
    if (perms.includes(PV)) {   // ดูเงินเดือน: บังคับวันหมดอายุ ไม่เกิน 7 วัน + ลำดับอนุมัติต้องมี Owner
      if (!until || until > plusDays(today(), PV_DAYS)) throw new HttpError(400, `Payroll (ดูอย่างเดียว) ต้องระบุวันหมดอายุ ไม่เกิน ${PV_DAYS} วัน (ถึง ${plusDays(today(), PV_DAYS)})`);
      const st = ((await sql!`select steps from public.staff_request_flows where type = 'access'`)[0]?.steps || []) as Step[];
      if (!st.some(x => x.role === "owner")) throw new HttpError(400, "ลำดับอนุมัติ Access Request ต้องมีขั้น Owner จึงจะขอดูเงินเดือนได้ (ตั้งที่ Approval Flow)");
    }
    Object.assign(o, { perms, until });
  } else if (type === "cert" || type === "cert_salary") {
    Object.assign(o, { purpose: clip(p.purpose, 200), lang: p.lang === "en" ? "en" : "th", copies: Math.max(1, Math.min(5, Number(p.copies) || 1)) });
    if (!o.purpose) throw new HttpError(400, "ระบุวัตถุประสงค์ เช่น ยื่นกู้ธนาคาร / ขอวีซ่า");
  } else if (type === "profile") {
    const f = (p.fields && typeof p.fields === "object") ? p.fields as Record<string, unknown> : {};
    const fields = Object.fromEntries(PROFILE_KEYS.filter(k => k in f && clip(f[k], 300) !== "").map(k => [k, clip(f[k], 300)]));
    if (!Object.keys(fields).length) throw new HttpError(400, "กรอกข้อมูลที่ต้องการแก้อย่างน้อย 1 ช่อง");
    o.fields = fields;
  } else if (type === "transfer") {
    const to = clip(p.toBranch, 40), eff = clip(p.effectiveDate, 10);
    if (!(await branches()).some(b => b.code === to)) throw new HttpError(400, "เลือกสาขาปลายทาง");
    if (to === a.branch) throw new HttpError(400, "สาขาปลายทางต้องไม่ใช่สาขาเดิม");
    if (!DATE.test(eff) || eff < today()) throw new HttpError(400, "วันที่มีผลต้องเป็นวันนี้หรือหลังจากนี้");
    Object.assign(o, { toBranch: to, fromBranch: a.branch, effectiveDate: eff });
  } else if (isSal(type)) {
    if (!o.reason) throw new HttpError(400, "ระบุเหตุผล");
    const emps = (await sheetRows("พนักงาน")).filter(e => e.status !== "ลาออก" && e.role !== "owner");
    if (type === "salary_adjust") {
      const t = emps.find(e => e.id === clip(p.targetEmp, 60));
      if (!t) throw new HttpError(400, "เลือกพนักงานที่จะปรับเงินเดือน");
      if (t.id === a.empId) throw new HttpError(400, "ขอปรับเงินเดือนของตัวเองไม่ได้ — ให้หัวหน้าแผนกยื่นแทน");
      const rate = Math.round((Number(p.newRate) || 0) * 100) / 100, pt = clip(p.payType, 10), eff = clip(p.effectiveDate, 10);
      if (!(rate > 0 && rate <= 1e6)) throw new HttpError(400, "ใส่อัตราค่าจ้างใหม่ให้ถูกต้อง");
      if (pt && !PAY_TYPES.includes(pt)) throw new HttpError(400, "รูปแบบค่าจ้างไม่ถูกต้อง");
      if (!DATE.test(eff) || eff < today()) throw new HttpError(400, "วันที่มีผลต้องเป็นวันนี้หรือหลังจากนี้");
      Object.assign(o, { targetEmp: t.id, targetName: String(t.nickname || t.firstName || t.code), targetCode: String(t.code || ""), newRate: rate, payType: pt, effectiveDate: eff });
    } else {
      const all = p.targets === "all", ids = all ? [] : (Array.isArray(p.targets) ? p.targets : []).map(String).filter(id => emps.some(e => e.id === id)).slice(0, 300);
      if (!all && !ids.length) throw new HttpError(400, "เลือกพนักงานอย่างน้อย 1 คน หรือทั้งหมด");
      Object.assign(o, { targets: all ? "all" : ids, targetNames: all ? "ทุกคน" : ids.map(id => { const e = emps.find(x => x.id === id)!; return String(e.nickname || e.firstName || e.code); }).join(", ").slice(0, 500) });
    }
  } else if (type === "resign") {
    const last = clip(p.lastDay, 10);
    if (!DATE.test(last) || last < today()) throw new HttpError(400, "วันทำงานวันสุดท้ายต้องเป็นวันนี้หรือหลังจากนี้");
    if (!o.reason) throw new HttpError(400, "ระบุเหตุผลการลาออก");
    o.lastDay = last;
  }
  return o;
}
function cleanFiles(list: unknown, a: Actor) {
  const pre = "tmp/" + a.ref.replace(/[^a-zA-Z0-9_-]/g, "_") + "/";
  return (Array.isArray(list) ? list : []).slice(0, 5).map((f: Record<string, unknown>) => ({ path: String(f.path || ""), name: clip(f.name, 120), mime: clip(f.mime, 60), size: Number(f.size) || 0 }))
    .filter(f => f.path.startsWith(pre) || f.path.startsWith("req/"));
}
async function storage(method: string, path: string, body?: BodyInit, type?: string) {
  const r = await fetch(`${SUPA}/storage/v1/${path}`, { method, headers: { authorization: "Bearer " + SERVICE, apikey: SERVICE, ...(type ? { "content-type": type } : {}) }, body });
  if (!r.ok) throw new HttpError(502, "ที่เก็บไฟล์ผิดพลาด: " + (await r.text()).slice(0, 120));
  return r;
}
const newNo = () => "SR" + today().slice(2).replace(/-/g, "") + "-" + crypto.randomUUID().slice(0, 4).toUpperCase();
async function load(id: string): Promise<Req> {
  if (!UUID.test(id)) throw new HttpError(400, "รหัสคำขอไม่ถูกต้อง");
  const r = (await sql!`select * from public.staff_requests where id = ${id}`)[0] as unknown as Req;
  if (!r) throw new HttpError(404, "ไม่พบคำขอ");
  return r;
}
async function save(r: Req) {
  await sql!`update public.staff_requests set step = ${r.step}, status = ${r.status}, payload = ${sql!.json(r.payload as never)}, attachments = ${sql!.json(r.attachments as never)},
    history = ${sql!.json(r.history as never)}, apply_at = ${r.apply_at}, apply_result = ${r.apply_result === null ? null : sql!.json(r.apply_result as never)}, updated_at = now() where id = ${r.id}`;
}


// ---------------- CMS Notifications + Web Push ----------------
// ใช้ session ของ CMS เท่านั้น: ผู้เรียกอ่าน/แก้ได้เฉพาะ recipient_ref ของตัวเอง
type CmsPushSubscription = { endpoint: string; keys: { p256dh: string; auth: string } };
type CmsWebPushApi = {
  setVapidDetails(subject: string, publicKey: string, privateKey: string): void;
  sendNotification(subscription: CmsPushSubscription, payload?: string, options?: Record<string, unknown>): Promise<unknown>;
};
const cmsWebPush = ((webpush as unknown) as { default?: CmsWebPushApi } & CmsWebPushApi);
const pushLib: CmsWebPushApi = cmsWebPush.default || cmsWebPush;
// กุญแจ VAPID: ใช้ Edge Function secret ถ้าตั้ง · ไม่ตั้ง = ระบบสร้างเองครั้งแรกแล้วเก็บใน private.cms_push_vapid (ไม่ออกนอกเซิร์ฟเวอร์ · 16 ธ.ค. 2569)
const VAPID_SUBJECT = "https://centralized-store-management-system.github.io/CMS/";
let vapidCache: { enabled: boolean; publicKey: string; privateKey: string; subject: string } | null = null;
async function cmsPushConfig() {
  const publicKey = String(Deno.env.get("CMS_PUSH_VAPID_PUBLIC_KEY") || "").trim();
  const privateKey = String(Deno.env.get("CMS_PUSH_VAPID_PRIVATE_KEY") || "").trim();
  const subject = String(Deno.env.get("CMS_PUSH_VAPID_SUBJECT") || "").trim() || VAPID_SUBJECT;
  if (publicKey && privateKey) return { enabled: true, publicKey, privateKey, subject };
  if (vapidCache) return vapidCache;
  let rows = await sql!.unsafe("select public_key, private_key, subject from private.cms_push_vapid where id = 1") as unknown as Array<{ public_key: string; private_key: string; subject: string }>;
  if (!rows.length) {
    const k = (pushLib as unknown as { generateVAPIDKeys(): { publicKey: string; privateKey: string } }).generateVAPIDKeys();
    await sql!.unsafe("insert into private.cms_push_vapid (id, public_key, private_key, subject) values (1,$1,$2,$3) on conflict (id) do nothing", [k.publicKey, k.privateKey, VAPID_SUBJECT]);
    rows = await sql!.unsafe("select public_key, private_key, subject from private.cms_push_vapid where id = 1") as unknown as typeof rows;
  }
  const r = rows[0];
  vapidCache = { enabled: !!r, publicKey: r ? r.public_key : "", privateKey: r ? r.private_key : "", subject: (r && r.subject) || VAPID_SUBJECT };
  return vapidCache;
}
function notificationHref(ref: string) {
  if (ref === "owner") return "./index.html#notifications";   // Owner อนุมัติที่หลังร้าน (จัดการร้าน)
  if (ref.startsWith("e:")) return "./clock.html#notifications";
  return "./index.html#notifications";
}
function notificationCopy(r: Req, event: "new" | "approved" | "rejected" | "returned" | "pending") {
  // ห้ามส่งชื่อพนักงาน เหตุผล หรือรายละเอียดค่าจ้างไปยังหน้าจอล็อก
  const privateRequest = isSal(r.type);
  if (event === "new" || event === "pending") {
    return {
      event_type: "approval_request",
      title: "มีคำขอใหม่รอพิจารณา",
      body: privateRequest ? "มีรายการที่ต้องพิจารณาในระบบ โปรดเข้าสู่ระบบเพื่อตรวจสอบ" : "เลขที่ " + r.no + " · มีคำขอใหม่รอพิจารณา"
    };
  }
  const title = event === "approved" ? "คำขอได้รับการอนุมัติครบแล้ว"
    : event === "rejected" ? "คำขอไม่ได้รับการอนุมัติ"
    : event === "returned" ? "คำขอถูกส่งกลับให้แก้ไข"
    : "คำขอของคุณมีการอัปเดต";
  return {
    event_type: "request_status",
    title,
    body: privateRequest ? "สถานะคำขอมีการเปลี่ยนแปลง โปรดเข้าสู่ระบบเพื่อตรวจสอบ" : "เลขที่ " + r.no + " · " + title
  };
}
async function sendCmsPush(recipientRef: string, payload: { title: string; body: string; href: string }) {
  const cfg = await cmsPushConfig();
  if (!cfg.enabled) return { configured: false, subscriptions: 0, sent: 0, failed: 0 };
  const rows = await sql!.unsafe(
    "select id, endpoint, p256dh, auth from public.cms_push_subscriptions where recipient_ref = $1 and is_active = true",
    [recipientRef]
  ) as unknown as Array<{ id: string; endpoint: string; p256dh: string; auth: string }>;
  if (!rows.length) return { configured: true, subscriptions: 0, sent: 0, failed: 0 };
  pushLib.setVapidDetails(cfg.subject, cfg.publicKey, cfg.privateKey);
  let sent = 0, failed = 0;
  for (const sub of rows) {
    try {
      await pushLib.sendNotification(
        { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
        JSON.stringify({ title: payload.title, body: payload.body, url: payload.href }),
        { TTL: 3600, urgency: "high" }
      );
      sent++;
    } catch (err) {
      failed++;
      const status = Number((err as { statusCode?: number })?.statusCode || 0);
      if (status === 404 || status === 410) {
        await sql!.unsafe("update public.cms_push_subscriptions set is_active = false, updated_at = now() where id = $1", [sub.id]).catch(() => []);
      }
      console.warn("CMS Web Push delivery failed; status=" + status);
    }
  }
  return { configured: true, subscriptions: rows.length, sent, failed };
}
async function addCmsNotification(recipientRef: string, eventKey: string, copy: { event_type: string; title: string; body: string }, sendPush = true) {
  if (!recipientRef) return false;
  // เขียนให้ทุกรหัสของคนเดียวกัน (บัญชีผู้ใช้ u: · แอปลงเวลา e:) — private.cms_notify (migration 20261216_cms_push_dispatch.sql)
  const r = await sql!.unsafe("select private.cms_notify($1,$2,$3,$4,$5,$6) as n",
    [recipientRef, eventKey, copy.event_type, copy.title, copy.body, notificationHref(recipientRef)]) as unknown as Array<{ n: number }>;
  const n = Number(r[0]?.n || 0);
  if (n && sendPush) queueDispatch(); else if (n) await sql!.unsafe("update public.cms_notifications set pushed_at = now() where event_key = $1 and pushed_at is null", [eventKey]);
  return n > 0;
}
/** ส่ง Push ที่ค้าง (pushed_at ว่าง · ไม่เกิน 1 ชม.) — จองแถวก่อนส่ง กันส่งซ้ำเมื่อ cron กับคำขอทำงานพร้อมกัน */
async function dispatchPending() {
  const rows = await sql!.unsafe(`update public.cms_notifications set pushed_at = now() where id in (
      select id from public.cms_notifications where pushed_at is null and created_at > now() - interval '1 hour' order by created_at limit 200 for update skip locked)
    returning recipient_ref, title, body, href`) as unknown as Array<{ recipient_ref: string; title: string; body: string; href: string }>;
  let sent = 0, failed = 0;
  for (const r of rows) {
    const out = await sendCmsPush(r.recipient_ref, { title: r.title, body: r.body, href: r.href }).catch(() => ({ sent: 0, failed: 1 }));
    sent += out.sent; failed += out.failed;
  }
  return { notifications: rows.length, sent, failed };
}
function queueDispatch() {
  const task = dispatchPending().catch(err => console.warn("CMS push dispatch failed:", err instanceof Error ? err.message : String(err)));
  const edge = (globalThis as unknown as { EdgeRuntime?: { waitUntil?: (p: Promise<unknown>) => void } }).EdgeRuntime;
  if (edge && typeof edge.waitUntil === "function") edge.waitUntil(task);
}
function requestEventKey(r: Req, action: string) {
  const last = (r.history || []).length ? (r.history[r.history.length - 1] as { at?: string }) : {};
  return action + ":" + r.id + ":" + String(last.at || Date.now());
}
async function approverRecipients(r: Req): Promise<string[]> {
  if (r.status !== "pending" || !r.chain[r.step]) return [];
  const step = r.chain[r.step], refs = new Set<string>();
  const users = await sheetRows("ผู้ใช้ระบบ (Users)");
  for (const u of users) {
    const uid = String(u.id || ""), role = String(u.role || "").trim().toLowerCase();
    const status = String(u.status || "").trim().toLowerCase();
    if (!uid || ["disabled", "inactive", "ลาออก", "ปิด"].includes(status)) continue;
    const branch = String(u.branch || ""), scopes = [...new Set([branch, ...splitList(u.branchAccess)].filter(Boolean))];
    const access: string[] | "*" = scopes.includes("*") ? "*" : scopes;
    const candidate = await withHrMgr({
      kind: "user", ref: role === "owner" ? "owner" : "u:" + uid,
      name: String(u.name || role), role, uid, empId: String(u.empId || ""),
      branch, access, perms: splitList(u.perms),
      admin: role === "owner" || role === "admin" || splitList(u.perms).includes("reqadmin")
    });
    if (candidate.ref !== r.requester_ref && canAct(candidate, r, step)) refs.add(candidate.ref);
  }
  const employees = await sheetRows("พนักงาน");
  for (const e of employees) {
    const empId = String(e.id || ""), role = String(e.role || "staff").trim().toLowerCase();
    const status = String(e.status || "").trim().toLowerCase();
    if (!empId || status === "ลาออก" || status === "inactive") continue;
    const branch = String(e.branch || ""), scopes = [...new Set([branch, ...splitList(e.branchAccess)].filter(Boolean))];
    const access: string[] | "*" = scopes.includes("*") ? "*" : scopes;
    const candidate = await withHrMgr({
      kind: "staff", ref: "e:" + empId,
      name: String(e.nickname || e.firstName || e.code || empId),
      role, uid: "", empId, branch, access, perms: [], admin: false
    });
    if (candidate.ref !== r.requester_ref && canAct(candidate, r, step)) refs.add(candidate.ref);
  }
  return [...refs];
}
async function notifyCurrentApprovers(r: Req, eventKey: string) {
  if (r.status !== "pending") return;
  const targets = await approverRecipients(r), copy = notificationCopy(r, "new");
  await Promise.all(targets.map(ref => addCmsNotification(ref, eventKey, copy)));
}
async function notifyRequester(r: Req, eventKey: string, event: "approved" | "rejected" | "returned" | "pending") {
  await addCmsNotification(r.requester_ref, eventKey, notificationCopy(r, event));
}

async function handle(act: string, a: Actor, b: Record<string, unknown>, userAgent = "") {
  if (act === "notifications-list") {
    const limit = Math.max(1, Math.min(50, Number(b.limit) || 30));
    const rows = await sql!.unsafe(
      "select id::text, event_type, title, body, href, created_at, read_at from public.cms_notifications where recipient_ref = $1 order by created_at desc limit $2",
      [a.ref, limit]
    );
    const counts = await sql!.unsafe(
      "select count(*)::int as unread from public.cms_notifications where recipient_ref = $1 and read_at is null",
      [a.ref]
    ) as unknown as Array<{ unread: number }>;
    return { notifications: rows, unread: Number(counts[0]?.unread || 0) };
  }
  if (act === "notifications-read") {
    const id = clip(b.id, 40);
    const changed = id
      ? await sql!.unsafe("update public.cms_notifications set read_at = now() where recipient_ref = $1 and id::text = $2 and read_at is null returning id", [a.ref, id])
      : await sql!.unsafe("update public.cms_notifications set read_at = now() where recipient_ref = $1 and read_at is null returning id", [a.ref]);
    return { updated: changed.length };
  }
  if (act === "push-config") {
    const cfg = await cmsPushConfig();
    return { enabled: cfg.enabled, publicKey: cfg.enabled ? cfg.publicKey : "" };
  }
  if (act === "push-subscribe") {
    const sub = (b.subscription && typeof b.subscription === "object" ? b.subscription : {}) as Record<string, unknown>;
    const keys = (sub.keys && typeof sub.keys === "object" ? sub.keys : {}) as Record<string, unknown>;
    const endpoint = clip(sub.endpoint, 2048), p256dh = clip(keys.p256dh, 256), authKey = clip(keys.auth, 256);
    let endpointUrl: URL;
    try { endpointUrl = new URL(endpoint); } catch (_) { throw new HttpError(400, "Push endpoint ไม่ถูกต้อง"); }
    if (endpointUrl.protocol !== "https:" || !p256dh || !authKey) throw new HttpError(400, "Push subscription ไม่ครบหรือไม่ปลอดภัย");
    if (!(await cmsPushConfig()).enabled) throw new HttpError(503, "ระบบ Push ยังไม่ได้ตั้งค่า VAPID");
    const appScope = ["staff", "owner", "backoffice"].includes(String(b.appScope)) ? String(b.appScope) : "backoffice";
    await sql!.unsafe(
      "insert into public.cms_push_subscriptions (recipient_ref, endpoint, p256dh, auth, user_agent, app_scope, is_active, updated_at) values ($1,$2,$3,$4,$5,$6,true,now()) on conflict (endpoint) do update set recipient_ref = excluded.recipient_ref, p256dh = excluded.p256dh, auth = excluded.auth, user_agent = excluded.user_agent, app_scope = excluded.app_scope, is_active = true, updated_at = now()",
      [a.ref, endpoint, p256dh, authKey, clip(userAgent, 500), appScope]
    );
    return { subscribed: true };
  }
  if (act === "push-unsubscribe") {
    const endpoint = clip(b.endpoint, 2048);
    if (!endpoint) throw new HttpError(400, "ไม่พบ Push endpoint");
    const rows = await sql!.unsafe(
      "update public.cms_push_subscriptions set is_active = false, updated_at = now() where recipient_ref = $1 and endpoint = $2 returning id",
      [a.ref, endpoint]
    );
    return { unsubscribed: rows.length > 0 };
  }
  if (act === "notifications-test") {
    const eventKey = "test:" + crypto.randomUUID();
    const copy = { event_type: "test", title: "ทดสอบการแจ้งเตือน CMS", body: "หากเห็นข้อความนี้ ระบบส่งแจ้งเตือนถึงอุปกรณ์นี้แล้ว" };
    await addCmsNotification(a.ref, eventKey, copy, false);
    const push = await sendCmsPush(a.ref, { title: copy.title, body: copy.body, href: notificationHref(a.ref) });
    return { created: true, push };
  }

  // ชื่อที่แสดงของ Owner (บัญชีหลัก) — ใช้แทนคำว่า "Owner" ในขั้นตอนอนุมัติบนหน้าจอ (16 ธ.ค. 2569 · js/owner-name-label.js)
  // อ่านเฉพาะช่อง name ของ OWNER_PROFILE (ไม่ใช่กุญแจลับ)
  if (act === "owner-name") {
    const row = await sql!`select v from backoffice.kv where ns = 'props' and k = 'OWNER_PROFILE' limit 1`;
    let name = "";
    try { name = String(JSON.parse(String(row[0]?.v || "{}")).name || "").trim().slice(0, 40); } catch (_) { name = ""; }
    return { name: name && name !== "Owner" ? name : "" };
  }
  if (act === "meta") {
    const all = await sql!`select * from public.staff_requests where status = 'pending' order by updated_at`;
    const inbox = (all as unknown as Req[]).filter(r => r.requester_ref !== a.ref && !(a.empId && r.emp_id === a.empId) && canAct(a, r, r.chain[r.step]));
    const fl = await flows();
    // เมนูแยกตามเรื่อง: เห็นเรื่องที่ตัวเองอยู่ในลำดับอนุมัติ (Owner/IT/reqadmin เห็นทุกเรื่อง)
    const approverOf = fl.filter(f => (a.admin && (!isSal(f.type) || a.role === "owner")) || f.steps.some(s => roleMatch(a, s))).map(f => f.type);
    const salaryTargets = hrDoer(a) ? (await sheetRows("พนักงาน")).filter(e => e.status !== "ลาออก" && e.role !== "owner" && e.id !== a.empId).map(e => ({ id: e.id, name: String(e.nickname || e.firstName || e.code), code: e.code, branch: e.branch })) : [];
    return { me: { name: a.name, role: a.role, ref: a.ref, admin: a.admin, hasUser: !!a.uid, empId: a.empId, branch: a.branch, hrMgr: !!a.hrMgr, dir: a.dir || "", salaryOK: hrDoer(a) }, flows: fl, approverOf, salaryTargets,
      inbox: inbox.length, byType: Object.fromEntries(fl.map(f => [f.type, inbox.filter(r => r.type === f.type).length])),
      perms: await requestable(), allPerms: a.admin ? await permCatalog() : [], branches: await branches(), today: today(), team: await team(a), onBehalfTypes: ON_BEHALF, obReasons: OB_REASON };
  }
  if (act === "list") {
    const scope = String(b.scope || "inbox"), type = clip(b.type, 20);
    let rows: Req[];
    if (scope === "mine") rows = await sql!`select * from public.staff_requests where requester_ref = ${a.ref} or (${a.empId} <> '' and emp_id = ${a.empId}) order by created_at desc limit 200` as unknown as Req[];
    else rows = await sql!`select * from public.staff_requests where (${type} = '' or type = ${type}) order by (status = 'pending') desc, updated_at desc limit 500` as unknown as Req[];
    if (scope === "inbox") rows = rows.filter(r => r.status === "pending" && r.requester_ref !== a.ref && !(a.empId && r.emp_id === a.empId) && canAct(a, r, r.chain[r.step]));
    else if (scope === "all") { if (!a.admin) throw new HttpError(403, "เฉพาะ Owner / IT / ผู้มีสิทธิ์ตั้งค่า Staff Request"); rows = rows.filter(r => !isSal(r.type) || visible(r, a)); }
    else if (scope !== "mine") rows = rows.filter(r => visible(r, a));
    return { rows: (await withGrants(rows)).map(r => view(r, a)) };
  }
  if (act === "get") { const r = await load(String(b.id)); if (!visible(r, a)) throw new HttpError(403, "ไม่มีสิทธิ์ดูคำขอนี้"); return { row: view((await withGrants([r]))[0], a) }; }
  // Special Access: สิทธิ์เพิ่มรายคนที่ใช้งานอยู่ของผู้เรียก (แถบเมนู "Special Access" ในหลังร้าน)
  if (act === "my-grants") {
    if (!a.uid) return { grants: [] };
    const g = await sql!`select g.perm, g.expires_at::text, g.applied, r.no from public.iam_user_grants g left join public.staff_requests r on r.id = g.request_id
      where g.user_id = ${a.uid} and g.status = 'active' order by g.created_at`;
    return { grants: g };
  }
  // Payroll ดูอย่างเดียว: อ่านรูปแบบ/อัตราค่าจ้างของพนักงานสาขาตัวเอง (ข้อมูลเดิม อ่านอย่างเดียว) เฉพาะเมื่อมีสิทธิ์จากคำขอที่ Owner อนุมัติ
  // ตรวจทุกครั้งที่เรียก: สิทธิ์ active + ไม่หมดอายุ + คำขอมี Owner อนุมัติ · ไม่ส่งเลขบัญชี/บัตร · บันทึกทุกครั้ง (salary_grant_views)
  if (act === "payroll-view") {
    if (!a.uid) throw new HttpError(403, "ไม่มีสิทธิ์ดูเงินเดือน");
    const gs = await sql!`select g.request_id, g.expires_at::text, r.no, r.history from public.iam_user_grants g join public.staff_requests r on r.id = g.request_id
      where g.user_id = ${a.uid} and g.perm = ${PV} and g.status = 'active' and g.expires_at is not null and g.expires_at >= ${today()}::date order by g.expires_at desc`;
    const g = (gs as unknown as Array<{ request_id: string; expires_at: string; no: string; history: Array<{ act: string; role: string }> }>)
      .find(x => (x.history || []).some(h => h.act === "approved_step" && h.role === "owner"));
    if (!g) throw new HttpError(403, "ไม่มีสิทธิ์ดูเงินเดือน (ต้องเป็นสิทธิ์ที่ Owner อนุมัติ และยังไม่หมดอายุ)");
    const BO = ["hr", "admin", "owner", "verifier"];
    const emps = (await sheetRows("พนักงาน")).filter(e => !BO.includes(String(e.role || "").toLowerCase()) && !!e.branch && inScope(a, String(e.branch)))
      .map(e => ({ id: String(e.id), payType: String(e.payType || ""), rate: e.rate === "" ? "" : Number(e.rate) || 0, ssoEnrolled: e.ssoEnrolled }));
    await sql!`insert into public.salary_grant_views (user_id, request_no, emp_count, month) values (${a.uid}, ${g.no}, ${emps.length}, ${clip(b.month, 7)})`;
    return { until: g.expires_at, no: g.no, emps };
  }
  // Owner ถอนสิทธิ์ที่ได้จาก Access Request ก่อนหมดอายุ → iam-auto-sync เอาสิทธิ์ออกจากบัญชีภายใน 1 นาที
  if (act === "revoke-grant") {
    if (a.role !== "owner") throw new HttpError(403, "เฉพาะ Owner ถอนสิทธิ์ได้");
    const r = await load(String(b.id));
    if (r.type !== "access") throw new HttpError(409, "คำขอนี้ไม่ได้ให้สิทธิ์เพิ่ม");
    const gone = await sql!`update public.iam_user_grants set status = 'revoked' where request_id = ${r.id} and status = 'active' returning perm`;
    if (!gone.length) throw new HttpError(409, "ไม่มีสิทธิ์ที่ยังใช้งานอยู่จากคำขอนี้");
    r.history.push(hist(a, "grant_revoked", clip(b.note, 300) || (gone as unknown as Array<{ perm: string }>).map(x => x.perm).join(", ")));
    await save(r);
    return { row: view((await withGrants([r]))[0], a) };
  }
  if (act === "upload") {
    const name = clip(b.name, 120), mime = clip(b.mime, 60), data = String(b.data || "");
    if (!["application/pdf", "image/jpeg", "image/png", "image/webp"].includes(mime)) throw new HttpError(400, "แนบได้เฉพาะ PDF / รูปภาพ");
    const bin = Uint8Array.from(atob(data.replace(/^data:[^,]+,/, "")), c => c.charCodeAt(0));
    if (bin.length > 8 * 1024 * 1024) throw new HttpError(400, "ไฟล์ใหญ่เกิน 8 MB");
    const path = "tmp/" + a.ref.replace(/[^a-zA-Z0-9_-]/g, "_") + "/" + crypto.randomUUID() + "." + (mime === "application/pdf" ? "pdf" : mime.split("/")[1]);
    await storage("POST", `object/${BUCKET}/${path}`, bin, mime);
    return { file: { path, name, mime, size: bin.length } };
  }
  if (act === "file") {
    const r = await load(String(b.id)); if (!visible(r, a)) throw new HttpError(403, "ไม่มีสิทธิ์ดูไฟล์นี้");
    const f = r.attachments.find(x => x.path === b.path); if (!f) throw new HttpError(404, "ไม่พบไฟล์");
    const s = await (await storage("POST", `object/sign/${BUCKET}/${f.path}`, JSON.stringify({ expiresIn: 300 }), "application/json")).json();
    return { url: SUPA + "/storage/v1" + s.signedURL };
  }
  if (act === "submit") {
    const type = clip(b.type, 20);
    const f = (await sql!`select * from public.staff_request_flows where type = ${type} and enabled and grp <> 'meta'`)[0];
    if (!f) throw new HttpError(400, "ประเภทคำขอนี้ปิดอยู่");
    // ยื่นแทน: ผู้เป็นเจ้าของเรื่อง = พนักงานที่เลือก · ผู้ยื่นจริงเก็บใน on_behalf_*
    let subj: Actor = a, ob = "";
    const forEmp = clip(b.forEmp, 60);
    if (forEmp && forEmp !== a.empId) {
      if (!ON_BEHALF.includes(type)) throw new HttpError(400, "เรื่องนี้ต้องให้พนักงานยื่นเอง");
      const t = (await team(a)).find(x => x.id === forEmp);
      if (!t) throw new HttpError(403, a.role === "manager" ? "ยื่นแทนได้เฉพาะพนักงานในสาขาที่คุณดูแล" : "ไม่พบพนักงาน หรือคุณยื่นแทนไม่ได้");
      ob = clip(b.onBehalfReason, 20);
      if (!OB_REASON[ob]) throw new HttpError(400, "เลือกเหตุผลที่ยื่นแทน");
      if (!clip(b.onBehalfNote, 500)) throw new HttpError(400, "เขียนหมายเหตุการยื่นแทน (เช่น แจ้งเมื่อไร ติดต่อครั้งสุดท้ายเมื่อไร)");
      const u = (await sheetRows("ผู้ใช้ระบบ (Users)", "and vals->>4 = $2 and coalesce(vals->>8,'') <> 'disabled'", [t.id]))[0];
      subj = { ...a, ref: "e:" + t.id, name: t.name, empId: t.id, branch: t.branch, uid: u ? u.id : "", role: "staff", perms: [] };
    }
    if (!subj.empId && type !== "access") throw new HttpError(400, "บัญชีนี้ไม่ได้ผูกกับข้อมูลพนักงาน ขอได้เฉพาะสิทธิ์หน้าจอ");
    if (isSal(type) && (!hrDoer(a) || ob)) throw new HttpError(403, "คำขอเรื่องเงินเดือนยื่นได้เฉพาะ HR / HR Controller");
    const payload = await validate(type, (b.payload || {}) as Record<string, unknown>, subj);
    if (ob) Object.assign(payload, { onBehalfReason: ob, onBehalfNote: clip(b.onBehalfNote, 500) });
    const attachments = cleanFiles(b.attachments, a);
    // ขาดงาน/ติดต่อไม่ได้ = ไม่มีใบลาออกให้แนบ → ใช้หมายเหตุแทน
    if (f.attach === "required" && !attachments.length && ob !== "absent") throw new HttpError(400, "ต้องแนบเอกสาร: " + f.attach_hint);
    const dup = await sql!`select no from public.staff_requests where (requester_ref = ${subj.ref} or (${subj.empId} <> '' and emp_id = ${subj.empId})) and type = ${type} and status in ('pending','returned') limit 1`;
    if (dup.length && type !== "cert" && type !== "cert_salary" && !isSal(type)) throw new HttpError(409, `มีคำขอเรื่องนี้ค้างอยู่แล้ว (${dup[0].no})`);
    const r: Req = { id: crypto.randomUUID(), no: newNo(), type, emp_id: subj.empId, emp_name: subj.name, user_id: subj.uid, requester_ref: a.ref, branch: subj.branch, payload, attachments,
      chain: f.steps, step: 0, status: "pending", history: [hist(a, "submitted", ob ? `ยื่นแทน ${subj.name} · ${OB_REASON[ob]} · ${clip(b.onBehalfNote, 300)}` : "")], apply_result: null,
      apply_at: String(payload.effectiveDate || payload.lastDay || "") || null, created_at: "", updated_at: "", on_behalf_ref: ob ? a.ref : "", on_behalf_name: ob ? a.name : "" };
    skipOwn(r, a, "requester");
    if (r.step >= r.chain.length) { r.status = "approved"; r.history.push(hist(null, "approved", "ครบทุกขั้น")); }
    await sql!`insert into public.staff_requests (id,no,type,emp_id,emp_name,user_id,requester_ref,branch,payload,attachments,chain,step,status,history,apply_at,on_behalf_ref,on_behalf_name)
      values (${r.id},${r.no},${type},${r.emp_id},${r.emp_name},${r.user_id},${r.requester_ref},${r.branch},${sql!.json(payload as never)},${sql!.json(attachments as never)},${sql!.json(r.chain as never)},${r.step},${r.status},${sql!.json(r.history as never)},${r.apply_at},${r.on_behalf_ref || ""},${r.on_behalf_name || ""})`;
    if (r.status === "pending") await notifyCurrentApprovers(r, requestEventKey(r, "submitted"));
    else await notifyRequester(r, requestEventKey(r, "auto-approved"), "approved");
    return { row: view(r, a) };
  }
  if (act === "decide") {
    const r = await load(String(b.id)), d = String(b.decision || ""), note = clip(b.note, 500);
    if (r.status !== "pending") throw new HttpError(409, "คำขอนี้ไม่ได้รออนุมัติแล้ว");
    if ((r.requester_ref === a.ref || (!!a.empId && r.emp_id === a.empId)) && a.role !== "owner") throw new HttpError(403, "อนุมัติคำขอของตัวเองไม่ได้");
    if (!canAct(a, r, r.chain[r.step])) throw new HttpError(403, "ขั้นนี้ไม่ใช่ของคุณ (" + stepLabel(r.chain[r.step]) + ")");
    if (!["approve", "reject", "return"].includes(d)) throw new HttpError(400, "การตัดสินไม่ถูกต้อง");
    if (d !== "approve" && !note) throw new HttpError(400, "ระบุเหตุผลให้พนักงานทราบ");
    r.history.push(hist(a, d === "approve" ? "approved_step" : d === "reject" ? "rejected" : "returned", note, r.step));
    if (d === "reject") r.status = "rejected";
    else if (d === "return") r.status = "returned";
    else {
      r.step++; skipOwn(r, a, "approver");
      if (r.step >= r.chain.length) { r.status = "approved"; r.history.push(hist(null, "approved", "ครบทุกขั้น")); }
    }
    await save(r);
    const eventKey = requestEventKey(r, "decision");
    if (r.status === "pending") await notifyCurrentApprovers(r, eventKey);
    else await notifyRequester(r, eventKey, r.status === "approved" ? "approved" : r.status === "rejected" ? "rejected" : "returned");
    return { row: view(r, a) };
  }
  if (act === "cancel" || act === "resubmit") {
    const r = await load(String(b.id));
    if (r.requester_ref !== a.ref) throw new HttpError(403, "เฉพาะผู้ขอ");
    const pendingRecipients = act === "cancel" && r.status === "pending" ? await approverRecipients(r) : [];
    if (act === "cancel") { if (!["pending", "returned"].includes(r.status)) throw new HttpError(409, "ยกเลิกไม่ได้แล้ว"); r.status = "cancelled"; r.history.push(hist(a, "cancelled")); }
    else {
      if (r.status !== "returned") throw new HttpError(409, "ส่งใหม่ได้เฉพาะเรื่องที่ถูกส่งกลับให้แก้");
      const keep = { onBehalfReason: r.payload.onBehalfReason, onBehalfNote: r.payload.onBehalfNote };
      r.payload = await validate(r.type, (b.payload || r.payload) as Record<string, unknown>, { ...a, branch: r.branch, empId: r.emp_id, uid: r.user_id });
      if (keep.onBehalfReason) Object.assign(r.payload, keep);
      if (Array.isArray(b.attachments)) r.attachments = cleanFiles(b.attachments, a);
      r.apply_at = String(r.payload.effectiveDate || r.payload.lastDay || "") || null;
      r.status = "pending"; r.history.push(hist(a, "resubmitted", clip(b.note, 300)));
    }
    await save(r);
    if (act === "cancel" && pendingRecipients.length) {
      const copy = { event_type: "request_status", title: "คำขอถูกยกเลิก", body: isSal(r.type) ? "มีการเปลี่ยนแปลงรายการที่รอพิจารณา โปรดเข้าสู่ระบบเพื่อตรวจสอบ" : "เลขที่ " + r.no + " · คำขอถูกยกเลิก" };
      const eventKey = requestEventKey(r, "cancelled");
      await Promise.all(pendingRecipients.map(ref => addCmsNotification(ref, eventKey, copy)));
    }
    if (act === "resubmit") await notifyCurrentApprovers(r, requestEventKey(r, "resubmitted"));
    return { row: view(r, a) };
  }
  if (act === "reapply") {
    if (!a.admin) throw new HttpError(403, "เฉพาะ Owner / IT");
    const r = await load(String(b.id)); if (r.status !== "approved") throw new HttpError(409, "ไม่ใช่เรื่องที่รอทำผล");
    r.apply_result = null; r.history.push(hist(a, "reapply")); await save(r); return { row: view(r, a) };
  }
  if (act === "cert") {
    const r = await load(String(b.id));
    if (!["cert", "cert_salary"].includes(r.type) || r.status !== "done") throw new HttpError(409, "หนังสือรับรองยังไม่อนุมัติ");
    if (!(r.requester_ref === a.ref || a.admin || hrDoer(a))) throw new HttpError(403, "เฉพาะผู้ขอ / HR");
    const e = (await sheetRows("พนักงาน", "and vals->>0 = $2", [r.emp_id]))[0] || {};
    const set = Object.fromEntries((await sql!`select vals->>0 k, vals->>1 v from backoffice.rows where sheet = 'ตั้งค่า' and r > 2 and vals->>0 in ('shopName','companyName','companyAddress','companyTaxId','companyPhone')` as unknown as Array<{ k: string; v: string }>).map(x => [x.k, x.v]));
    const pos = e.positionId && UUID.test(e.positionId) ? (await sql!`select name_th, name_en from public.hr_positions where id = ${e.positionId}`)[0] : null;
    return { cert: { no: r.no, type: r.type, lang: r.payload.lang, purpose: r.payload.purpose, issuedAt: today(),
      name: `${e.firstName || ""} ${e.lastName || ""}`.trim() || r.emp_name, nameEn: e.nameEn || "", position: pos?.name_th || e.position || "", positionEn: pos?.name_en || "",
      startDate: e.startDate || "", endDate: e.status === "ลาออก" ? e.endDate : "", payType: r.type === "cert_salary" ? e.payType : "", rate: r.type === "cert_salary" && (r.requester_ref === a.ref || (!!a.empId && r.emp_id === a.empId) || a.role === "owner") ? e.rate : "",
      company: set.companyName || set.shopName || "Café Amazon", companyAddress: set.companyAddress || "", companyTaxId: set.companyTaxId || "", companyPhone: set.companyPhone || "",
      signedBy: (r.history as Array<{ act: string; by: string }>).filter(h => h.act === "approved_step").map(h => h.by).pop() || "" } };
  }
  if (act === "salary-data") {
    // ดู / export เงินเดือนหลังอนุมัติครบ: เฉพาะผู้ขอ (หรือ Owner) · ภายใน 24 ชม. · export ได้ครั้งเดียว · บันทึก audit ทุกครั้ง
    const r = await load(String(b.id));
    if (!["salary_view", "salary_export"].includes(r.type)) throw new HttpError(400, "ไม่ใช่คำขอดู/export เงินเดือน");
    if (!salReady(r, a)) throw new HttpError(403, r.status !== "done" ? "คำขอยังไม่อนุมัติครบ" : "หมดเวลา หรือใช้สิทธิ์ไปแล้ว — ยื่นคำขอใหม่");
    const ids = r.payload.targets === "all" ? null : (r.payload.targets as string[]);
    const rows = (await sheetRows("พนักงาน")).filter(e => e.status !== "ลาออก" && e.role !== "owner" && (!ids || ids.includes(e.id)))
      .map(e => ({ code: e.code, name: `${e.firstName || ""} ${e.lastName || ""}`.trim(), nickname: e.nickname, branch: e.branch, position: e.position, payType: e.payType, rate: e.rate }));
    if (r.type === "salary_export") { r.apply_result = { ...(r.apply_result as Record<string, unknown>), used: true }; r.history.push(hist(a, "exported", rows.length + " คน")); await save(r); }
    await sql!`insert into public.iam_audit_log(actor_ref, action_key, target_type, target_id, after_state) values (${a.ref}, ${r.type === "salary_export" ? "salary.export" : "salary.view"}, 'staff_request', ${r.no}, ${sql!.json({ count: rows.length } as never)})`.catch(() => {});
    return { rows, until: (r.apply_result as Record<string, unknown>).until, export: r.type === "salary_export" };
  }
  if (act === "flows-save") {
    if (!a.admin) throw new HttpError(403, "เฉพาะ Owner / IT / ผู้มีสิทธิ์ตั้งค่า Staff Request");
    const type = clip(b.type, 20), steps = (Array.isArray(b.steps) ? b.steps : []).slice(0, 5).map((s: Record<string, unknown>) => ({ role: String(s.role), scope: String(s.scope || "all") }));
    if (!steps.length || steps.some(s => !ROLES.includes(s.role) || !SCOPES.includes(s.scope))) throw new HttpError(400, "ลำดับอนุมัติไม่ถูกต้อง");
    if (steps.some(s => s.scope === "to_branch") && type !== "transfer") throw new HttpError(400, "สาขาปลายทาง ใช้ได้เฉพาะคำขอย้ายสาขา");
    const attach = ["none", "optional", "required"].includes(String(b.attach)) ? String(b.attach) : "none";
    const all = (await permCatalog()).map(p => p[0]);
    const allow = type === "access" && Array.isArray(b.allow) ? (b.allow as unknown[]).map(String).filter(x => all.includes(x)) : null;
    if (type === "access" && allow && !allow.length) throw new HttpError(400, "เปิดให้ขออย่างน้อย 1 หน้าจอ (หรือปิดเรื่องนี้แทน)");
    const n = await sql!`update public.staff_request_flows set steps = ${sql!.json(steps as never)}, attach = ${attach}, allow = ${allow === null ? sql!`allow` : sql!.json(allow as never)}, attach_hint = ${clip(b.attach_hint, 200)}, enabled = ${b.enabled !== false}, updated_by = ${a.name}, updated_at = now() where type = ${type} and grp <> 'meta' returning type`;
    if (!n.length) throw new HttpError(404, "ไม่พบประเภทคำขอ");
    await sql!`insert into public.iam_audit_log(actor_ref, action_key, target_type, target_id, after_state) values (${a.ref}, 'staff_request.flow_save', 'flow', ${type}, ${sql!.json({ steps, attach, allow } as never)})`.catch(() => {});
    return { flows: await flows() };
  }
  throw new HttpError(400, "ไม่รู้จักคำสั่ง");
}

export { execKeys, canAct, catalogOf, exact, skipOwn, stepLabel, visible, salReady, isSal, roleMatch, hrDoer, canOnBehalf };
export type { Actor, Req, Step };
// ชุดทดสอบ (tests/staff-request/flow_test.ts) ตั้ง SR_TEST=1 เพื่อ import ฟังก์ชันโดยไม่เปิดเซิร์ฟเวอร์
function timingSafeEq(a: string, b: string) { let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }
/** Executive Access: คำสั่ง → เมนู Staff Request ที่ต้องเปิด (null = คำสั่งพื้นฐานของทุกหน้า · ไม่ผูกเมนู) — ชุดทดสอบ exec_access_test */
const REQ = (...k: string[]) => k.map(x => "cms.req." + x);
function execKeys(act: string, b: Record<string, unknown>): string[] | null {
  switch (act) {
    case "meta": case "my-grants": case "owner-name": case "notifications-list": case "notifications-read": case "notifications-test":
    case "push-config": case "push-subscribe": case "push-unsubscribe": return null;
    case "list": { const sc = String(b.scope || "inbox"); return sc === "type" ? REQ("type") : sc === "mine" ? REQ("mine") : sc === "all" ? REQ("all") : REQ("inbox"); }
    case "get": case "file": return REQ("inbox", "type", "mine");
    case "decide": return REQ("inbox", "type");
    case "submit": case "upload": return REQ("new");
    case "cancel": case "resubmit": case "reapply": case "cert": case "salary-data": return REQ("mine");
    case "flows-save": return REQ("flow");
    case "revoke-grant": return REQ("all");
    case "payroll-view": return ["cms.pay"];
    default: return [];   // คำสั่งใหม่ที่ยังไม่ผูกเมนู = Controller ถูกปฏิเสธ (fail-closed) → เพิ่มที่นี่
  }
}

if (!Deno.env.get("SR_TEST")) Deno.serve(async (req) => {
  const origin = req.headers.get("origin") || "", o = ORIGINS.has(origin) ? origin : "";
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(o) });
  try {
    if (origin && !o) throw new HttpError(403, "origin ไม่ได้รับอนุญาต");
    if (!sql) throw new HttpError(500, "ยังไม่ได้ตั้งค่าฐานข้อมูล");
    const url = new URL(req.url), act = url.searchParams.get("action") || "meta";
    const body = req.method === "POST" ? await req.json().catch(() => ({})) : Object.fromEntries(url.searchParams);
    if (act === "push-dispatch") {   // pg_cron (private.cms_push_tick) · กุญแจ cron เดิมของระบบ
      const k = String((body as Record<string, unknown>).k || "");
      const row = await sql!`select v from backoffice.kv where ns = 'props' and k = 'CRON_KEY' limit 1`;
      const want = String(row[0]?.v || "");
      if (!want || k.length !== want.length || !timingSafeEq(k, want)) throw new HttpError(403, "forbidden");
      return reply({ ok: true, ...(await dispatchPending()) }, 200, o);
    }
    const a = await actor(req);
    // Executive Access ชั้นที่ 2 (17 ธ.ค. 2569): Controller ต้องได้เปิดเมนูของคำสั่งนี้ด้วย · ไม่เพิ่มสิทธิ์ (handle ตรวจสิทธิ์เดิมต่อ)
    if (a.kind === "user" && a.role === "verifier") { const k = execKeys(act, body as Record<string, unknown>); if (k !== null) await execGate(sql, a.ref, k); }
    return reply({ ok: true, ...(await handle(act, a, body, req.headers.get("user-agent") || "")) }, 200, o);
  } catch (e) {
    const s = e instanceof HttpError ? e.status : e instanceof ExecDenied ? 403 : 500;
    if (s === 500) console.error(e);
    return reply({ ok: false, error: e instanceof Error ? e.message : String(e) }, s, o);
  }
});
