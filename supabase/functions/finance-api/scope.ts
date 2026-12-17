/* ขอบเขตการเห็นเอกสารการเงิน — ใครเห็นเอกสารของใคร
 *
 * กติกาที่เจ้าของร้านกำหนด (8 ธ.ค. 2569 — อย่าเปลี่ยนโดยไม่ถาม):
 *   Owner                    → เห็นทุกแผนกทุกสาขา
 *   ตำแหน่ง Accounting       → เห็นทุกแผนกทุกสาขา (ตำแหน่งใน CMS ไม่ใช่ role ของ Finance)
 *   แผนก Finance ทั้งแผนก    → เห็นทุกแผนกทุกสาขา (เจ้าของร้านกำหนด 11 ธ.ค. 2569: Finance + Owner ดึงรายงานได้ทุกที่)
 *                              ยกเว้น Final Verifier (อยู่แผนก Finance แต่เห็นเฉพาะรายการที่รอตรวจ ตามกติกาเดิม)
 *   Final Verifier           → เห็นเฉพาะรายการที่ "รอเขาอนุมัติ" เท่านั้น
 *   พนักงานสาขา              → เห็นเฉพาะสาขาตัวเอง (Manager ตลาดทวีสมาน ไม่เห็นของ Lotus Krabi)
 *   Back office (ไม่ประจำสาขา) → เห็นเฉพาะแผนกตัวเอง (HR เห็นของ HR)
 *   หาข้อมูลไม่ได้            → เห็นเฉพาะเอกสารของตัวเอง (แคบไว้ก่อน)
 *
 * ทำไมอ่านจาก backoffice.rows ไม่ใช่ public.staff:
 *   public.staff มีเฉพาะคนที่มีสิทธิ์ orders/catalog — คน Back office อย่าง HR ไม่อยู่ในนั้น
 *   แหล่งความจริงของ "ตำแหน่ง → แผนก" และ "สาขาประจำ" คือชีตของ CMS + public.hr_positions
 *
 * ขอบเขตนี้ใช้ "คู่กับ" เงื่อนไขเดิม (role staff เห็นเฉพาะของตัวเอง) แบบ AND เสมอ
 * คือทำให้แคบลงได้อย่างเดียว ไม่ทำให้ใครเห็นมากกว่าเดิม
 */
import { db, Tx } from "./util.ts";
import { User } from "./auth.ts";

export type DocScope =
  | { kind: "all" }
  | { kind: "verify" }
  | { kind: "branch"; code: string }
  | { kind: "dept"; dept: string; no: string }
  | { kind: "self" };

/** ตำแหน่งที่ดูได้ทุกแผนก (รหัสตำแหน่งใน public.hr_positions) */
const SEE_ALL_POSITIONS = ["ACCOUNTING"];
/** แผนกที่ดูได้ทุกแผนกทุกสาขา (public.hr_positions.department) */
const SEE_ALL_DEPTS = ["Finance"];
/** ตำแหน่งที่อยู่แผนก Finance แต่ไม่ได้เห็นทั้งหมด */
const NOT_ALL_POSITIONS = ["FINAL_VERIFIER"];

const TTL = 60_000;
const cache = new Map<string, { at: number; v: DocScope }>();

/** ตำแหน่งและสาขาของผู้ใช้คนนี้ใน CMS — ชีตผู้ใช้ → ชีตพนักงาน → hr_positions */
async function cmsProfile(sql: Tx, actorRef: string) {
  const [row] = await sql`
    select nullif(trim(coalesce(usr.vals->>5, '')), '')  as user_branch,
           nullif(trim(coalesce(emp.vals->>3, '')), '')  as emp_branch,
           nullif(trim(coalesce(emp.vals->>39, '')), '') as position_code,
           nullif(trim(coalesce(od.name, pos.department, '')), '') as department,
           nullif(trim(coalesce(od.dept_no, '')), '') as dept_no
    from backoffice.rows usr
    left join backoffice.rows emp
      on emp.sheet = 'พนักงาน' and emp.r > 2
     and (emp.vals->>0) = nullif(trim(coalesce(usr.vals->>4, '')), '')
    left join public.hr_positions pos
      on pos.position_code = nullif(trim(coalesce(emp.vals->>39, '')), '')
    left join public.org_departments od on od.id = pos.department_id
    where usr.sheet = 'ผู้ใช้ระบบ (Users)' and usr.r > 2
      and 'u:' || (usr.vals->>0) = ${actorRef}
    limit 1`;
  return row || null;
}

/** แผนกของผู้ใช้ตอนนี้ (ประทับลงเอกสารตอนสร้าง · คอลัมน์ department) · Owner = ผู้บริหาร */
export async function actorDept(sql: Tx, u: User): Promise<string | null> {
  if (u.actorRef === "owner") return "ผู้บริหาร";
  try { const p = await cmsProfile(sql, u.actorRef); return (p?.department || null) as string | null; }
  catch (_) { return null; }
}

/** รหัสแผนกของผู้ใช้ตอนนี้ (ประทับลงเอกสาร · department_no) · Owner = D00 ผู้บริหาร */
export async function actorDeptNo(sql: Tx, u: User): Promise<string | null> {
  if (u.actorRef === "owner") return "D00";
  try { const p = await cmsProfile(sql, u.actorRef); return (p?.dept_no || null) as string | null; }
  catch (_) { return null; }
}

/** สาขาของผู้ใช้ตอนนี้ (ใช้ประทับลงเอกสารตอนสร้าง) · Owner / Back Office = null (ไม่สังกัดสาขา) */
export async function actorBranch(sql: Tx, u: User): Promise<string | null> {
  if (u.actorRef === "owner") return null;
  // Controller (กลุ่มระบบ verifier · 17 ธ.ค. 2569): ผู้บริหาร = Back Office ไม่สังกัดสาขา (ค่าใช้จ่ายเข้าแผนก ไม่เข้า P&L สาขา)
  // แม้บัญชีจะมีสาขาหลักติดอยู่ (เดิม EXP-202612-0025 ของ Finance Controller ถูกประทับ B0001)
  if (u.cmsRole === "verifier") return null;
  try { const p = await cmsProfile(sql, u.actorRef); return (p?.user_branch || p?.emp_branch || null) as string | null; }
  catch (_) { return null; }
}

export async function docScope(sql: Tx, u: User): Promise<DocScope> {
  if (u.actorRef === "owner") return { kind: "all" };
  const cacheKey = u.actorRef + ":" + u.role;
  const hit = cache.get(cacheKey);
  if (hit && Date.now() - hit.at < TTL) return hit.v;

  let v: DocScope = { kind: "self" };
  // HR Controller (viewer) ใช้เมนูเบิก–เคลียร์เฉพาะรายการของตนเอง ไม่ใช้ scope ตามแผนก
  if (u.role === "viewer") {
    cache.set(cacheKey, { at: Date.now(), v });
    return v;
  }
  try {
    const p = await cmsProfile(sql, u.actorRef);
    const branch = (p?.user_branch || p?.emp_branch || "") as string;
    const dept = (p?.department || "") as string;
    const pos = String(p?.position_code || "");
    // Finance Controller (verifier · 16 ธ.ค. 2569): ตรวจเคลียร์ขั้น 4 + อ่าน Finance ได้ทุกหน้า → เห็นทุกสาขา (เดิมเห็นเฉพาะขั้นปิดงาน = งานตรวจไม่ขึ้น)
    if (u.role === "verifier") v = { kind: "all" };
    else if (NOT_ALL_POSITIONS.includes(pos)) v = { kind: "verify" };   // ตรวจก่อน: Final Verifier อยู่แผนก Finance
    else if (p && (SEE_ALL_POSITIONS.includes(pos) || SEE_ALL_DEPTS.includes(dept))) v = { kind: "all" };
    else if (branch) v = { kind: "branch", code: branch };
    else if (dept) v = { kind: "dept", dept, no: String(p?.dept_no || "") };
  } catch (_) {
    // อ่านโปรไฟล์ไม่ได้ → คงไว้ที่ self (แคบที่สุด) ดีกว่าเปิดให้เห็นเกิน
  }
  cache.set(cacheKey, { at: Date.now(), v });
  return v;
}

/** เงื่อนไข where สำหรับตารางเอกสาร — ต้องใช้ชื่อย่อ d */
export function scopeWhere(sql: Tx, u: User, s: DocScope, branchOnly = false) {
  if (s.kind === "all") return sql`true`;
  if (s.kind === "self") return sql`d.created_by = ${u.actorRef}`;
  // รอผู้ตรวจสุดท้าย = เอกสารอนุมัติแล้ว และการเคลียร์ผ่าน Owner แล้ว (ตรงกับ stageOf() ใน expense-flow.ts)
  if (s.kind === "verify") {
    return sql`(d.created_by = ${u.actorRef} or (d.status = 'approved' and exists (
      select 1 from finance.expense_clearances ec
      where ec.document_id = d.id and ec.status = 'owner_approved')))`;
  }
  if (s.kind === "branch") {
    // สาขาของเอกสาร = ที่ประทับไว้ตอนสร้างเท่านั้น (11 ธ.ค. 2569)
    // เดิมถอยไปดู "สาขาปัจจุบันของผู้สร้าง" → ย้ายสาขาคนแล้วเอกสารเก่าย้ายตามไปด้วย (ผิด)
    // เอกสารที่ตัวเองสร้างยังเห็นได้ (ต้องเคลียร์ต่อแม้ย้ายสาขาแล้ว) ยกเว้นตอนรวมยอดของสาขา (branchOnly)
    if (branchOnly) return sql`d.branch_code = ${s.code}`;
    return sql`(d.created_by = ${u.actorRef} or d.branch_code = ${s.code})`;
  }
  // แผนกของเอกสาร = ที่ประทับไว้ (department) · ใบเก่าที่ไม่มีจึงดูแผนกของผู้สร้าง
  // รหัสแผนกก่อน (เปลี่ยนชื่อแผนกแล้วยังเห็นของเดิม) · ใบเก่าที่ไม่มีรหัสเทียบจากชื่อ
  return sql`(d.created_by = ${u.actorRef} or (${s.no} <> '' and d.department_no = ${s.no}) or (d.department_no is null and d.department = ${s.dept}) or (d.department is null and exists (
    select 1 from backoffice.rows ur
    left join backoffice.rows ue
      on ue.sheet = 'พนักงาน' and ue.r > 2
     and (ue.vals->>0) = nullif(trim(coalesce(ur.vals->>4, '')), '')
    left join public.hr_positions pp
      on pp.position_code = nullif(trim(coalesce(ue.vals->>39, '')), '')
    where ur.sheet = 'ผู้ใช้ระบบ (Users)' and ur.r > 2
      and 'u:' || (ur.vals->>0) = d.created_by
      and pp.department = ${s.dept})))`;
}

/** คำอธิบายขอบเขตสำหรับแสดงในหน้าเว็บ (หน้า Export บอกผู้ใช้ว่ากำลังดูของใครอยู่) */
export function scopeLabel(s: DocScope) {
  if (s.kind === "all") return "ทุกแผนกทุกสาขา";
  if (s.kind === "verify") return "เฉพาะรายการที่รอคุณตรวจอนุมัติ";
  if (s.kind === "branch") return "เฉพาะสาขา " + s.code;
  if (s.kind === "dept") return "Back Office · แผนก " + s.dept;
  return "เฉพาะเอกสารที่คุณสร้าง";
}

/* สาขา / แผนกของสมุดรายวัน (11 ธ.ค. 2569 · ทุกหน้าจอเอกสาร Finance ต้องบอกสาขา หรือ Back Office · แผนก)
 * ต้นทาง = เอกสารที่สร้างรายการนี้ (ตรง หรือผ่านรายการรับ/จ่าย) · รายการที่บันทึกเอง (ไม่มีต้นทาง) = แผนกของผู้บันทึก
 * ใช้คู่กัน: ตาราง journal_entries ต้องใช้ชื่อย่อ je */
export function jeUnitJoin(sql: Tx) {
  return sql`left join finance.payments jsp on jsp.id = je.source_payment_id
    left join finance.documents jsd on jsd.id = coalesce(je.source_document_id, jsp.document_id,
      -- กลับรายการ: ใช้เอกสารของรายการเดิม (สาขา/แผนกเดียวกัน) ไม่งั้นยอดติดลบไปตกที่ Back Office (บั๊ก 17 ธ.ค. 2569)
      (select coalesce(o.source_document_id, op.document_id) from finance.journal_entries o left join finance.payments op on op.id = o.source_payment_id where o.id = je.reversal_of))`;
}
export function jeUnitCols(sql: Tx) {
  // สมุดรายวันที่ระบบสร้าง (เงินเดือน / วัตถุดิบ / ตัดจำหน่าย / ยอดขาย) มีสาขา/แผนกในตัวเอง (12 ธ.ค. 2569)
  return sql`coalesce(jsd.branch_code, je.branch_code, '') as branch_code,
    coalesce(jsd.department, je.department, case when je.created_by = 'owner' then 'ผู้บริหาร' else (
      select nullif(trim(pos.department), '') from backoffice.rows usr
      join backoffice.rows emp on emp.sheet = 'พนักงาน' and emp.r > 2 and (emp.vals->>0) = nullif(trim(usr.vals->>4), '')
      join public.hr_positions pos on pos.position_code = nullif(trim(emp.vals->>39), '')
      where usr.sheet = 'ผู้ใช้ระบบ (Users)' and usr.r > 2 and 'u:' || (usr.vals->>0) = je.created_by limit 1) end, '') as department,
    jsd.document_number as source_document_number`;
}

export function clearScopeCache() { cache.clear(); }
export const _db = db;
