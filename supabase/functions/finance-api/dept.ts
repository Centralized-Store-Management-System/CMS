// รหัสแผนก (14 ธ.ค. 2569 · เจ้าของร้าน): ทุกแผนกมีรหัสถาวร D01, D02 … (public.org_departments.dept_no · ฐานข้อมูลรันเลขให้เอง)
// เอกสาร/สมุดรายวัน Finance เก็บรหัสแผนก (department_no) — เปลี่ยนชื่อแผนกแล้วงบไม่แตกเป็นสองแผนก
// D00 = ผู้บริหาร (Owner · ไม่มีแถวในตาราง) · รายการเก่าที่ลงบัญชีแล้ว (แก้ไม่ได้) ไม่มีรหัส → เทียบจากชื่อตอนอ่าน
import { Tx } from "./util.ts";

export const EXEC_NO = "D00", EXEC_NAME = "ผู้บริหาร", NO_DEPT = "ไม่ระบุแผนก";
export type DeptCatalog = { names: Record<string, string>; byName: Record<string, string>; byId: Record<string, string> };

export async function deptCatalog(sql: Tx): Promise<DeptCatalog> {
  const rows = await sql`select id::text as id, coalesce(dept_no, '') as dept_no, name, department_code, status from public.org_departments order by status = 'active', dept_no`;
  const c: DeptCatalog = { names: { [EXEC_NO]: EXEC_NAME }, byName: { [EXEC_NAME]: EXEC_NO }, byId: {} };
  for (const r of rows as Record<string, string>[]) {   // active ทีหลัง = ชื่อซ้ำให้แผนกที่ใช้งานอยู่ชนะ
    if (!r.dept_no) continue;
    c.names[r.dept_no] = r.name; c.byId[r.id] = r.dept_no;
    c.byName[r.name] = r.dept_no; c.byName[String(r.department_code || "").toUpperCase()] = r.dept_no;
  }
  return c;
}
/** รหัสแผนกของรายการ: ที่เก็บไว้ ถ้าไม่มี = เทียบจากชื่อ ณ ตอนบันทึก */
export function deptNoOf(c: DeptCatalog, no: unknown, name: unknown): string {
  const n = String(no || "").trim(); if (n) return n;
  const s = String(name || "").trim(); if (!s) return "";
  return c.byName[s] || c.byName[s.toUpperCase()] || "";
}
/** ชื่อแผนกปัจจุบันของรหัส */
export const deptName = (c: DeptCatalog, no: string) => (no && c.names[no]) || NO_DEPT;
