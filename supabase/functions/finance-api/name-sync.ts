// ชื่อผู้ใช้ใน Finance ตามชื่อล่าสุดของ CMS (16 ธ.ค. 2569 · เจ้าของร้าน: ชื่อ/ตำแหน่งยังเปลี่ยนได้ภายหลัง)
// เดิม finance.user_roles.display_name เก็บครั้งเดียวตอนเข้า Finance ครั้งแรก → เปลี่ยนชื่อใน CMS แล้ว Finance ยังขึ้นชื่อเก่า
// ทุกหน้าใน Finance ดึงชื่อจาก display_name จุดเดียว (ผู้สร้าง · ผู้อนุมัติ · ประวัติ) → อัปเดตที่นี่แล้วรายการเก่าขึ้นชื่อใหม่ด้วย
import { Tx } from "./util.ts";

/** ชื่อจาก CMS ที่ใช้ได้ (ตัดช่องว่าง · ยาวไม่เกิน 120) — ว่าง = ไม่เปลี่ยน */
export function cmsName(me: { name?: unknown }) {
  return String(me && me.name || "").trim().slice(0, 120);
}

/** อัปเดตเมื่อชื่อต่างจากที่เก็บ (ส่วนใหญ่ไม่ต้องเขียน) · พลาด = ใช้ชื่อเดิม ไม่ทำให้เข้า Finance ไม่ได้ */
export async function syncDisplayName(sql: Tx, actorRef: string, stored: unknown, me: { name?: unknown }) {
  const nm = cmsName(me);
  if (!nm || nm === String(stored || "")) return String(stored || "");
  try {
    await sql`update finance.user_roles set display_name = ${nm}, updated_at = now() where cms_actor_ref = ${actorRef} and display_name is distinct from ${nm}`;
  } catch (_) { return String(stored || nm); }
  return nm;
}
