// Executive Access — ชั้นที่ 2 (17 ธ.ค. 2569 · เจ้าของร้าน): Finance Controller / HR Controller ต้องได้เปิดเมนูของหน้าที่เรียก API นี้ด้วย
// deny-only: ใช้หลังผ่านสิทธิ์เดิมเท่านั้น ไม่เคยเพิ่มสิทธิ์ · ไม่ใช่ Controller = ผ่านเสมอ (ชั้นนี้ไม่เกี่ยว)
// ฝ่ายคำนวณที่ฐานข้อมูลจาก session จริง (private.exec_group_of) ไม่เชื่อค่าจากหน้าเว็บ
// ยังไม่ซิงก์ทะเบียน (exec_menu_meta.seeded ว่าง) = ยังไม่บังคับ (เปิดใช้ทีละขั้น · ไม่ล็อกใครออกตอน deploy)
// deno-lint-ignore no-explicit-any
type Sql = any;
export class ExecDenied extends Error { status = 403; constructor(m: string) { super(m); } }
export const EXEC_DENY_MSG = "เมนูนี้ยังไม่เปิดให้ตำแหน่งของคุณ — ให้ Owner เปิดที่ Owner App › Executive Access";

const cache = new Map<string, { at: number; v: { grp: string | null; on: boolean } }>();
const TTL = 15_000;

/** คืน { grp, keys } ของผู้ใช้ — grp null = ไม่ใช่ Controller / ยังไม่เปิดใช้ (keys null = ไม่จำกัด) */
export async function execAccessOf(sql: Sql, actorRef: string): Promise<{ grp: string | null; keys: Set<string> | null }> {
  const [r] = await sql`select private.exec_group_of(${actorRef}) as g, exists (select 1 from private.exec_menu_meta where k = 'seeded') as on`;
  const grp = r && r.g ? String(r.g) : null;
  if (!grp || !r.on) return { grp: null, keys: null };
  const [k] = await sql`select private.exec_allowed_keys(${grp}) as keys`;
  return { grp, keys: new Set<string>((k && k.keys) || []) };
}

/** ผ่านไหม: ต้องเปิดอย่างน้อย 1 เมนูในรายการ (หน้าเดียวกันอยู่ได้หลายที่) · keys ว่าง/undefined = action ไม่ผูกเมนู → ปฏิเสธ (fail-closed) */
export async function execGate(sql: Sql, actorRef: string, keys: string[] | undefined): Promise<void> {
  if (!actorRef || !actorRef.startsWith("u:")) return;   // Owner / พนักงานแอปลงเวลา = ไม่ใช่ Controller
  const ck = actorRef + "|" + (keys || []).join(",");
  const hit = cache.get(ck);
  if (hit && Date.now() - hit.at < TTL) { if (!hit.v.on) throw new ExecDenied(EXEC_DENY_MSG); return; }
  const a = await execAccessOf(sql, actorRef);
  const on = !a.grp || (!!keys && keys.length > 0 && keys.some(k => a.keys!.has(k)));
  cache.set(ck, { at: Date.now(), v: { grp: a.grp, on } });
  if (!on) throw new ExecDenied(EXEC_DENY_MSG);
}
