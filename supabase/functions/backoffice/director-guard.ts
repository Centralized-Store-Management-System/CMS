// Controller (กลุ่มระบบ verifier · 15 ธ.ค. 2569 · เจ้าของร้านกำหนด): สิทธิ์เกือบเท่า Owner แต่
//   - ห้ามลบพนักงาน / สาขา / บัญชีผู้ใช้
//   - ห้ามเข้าระบบ IT (คำสั่ง it · adminFix)
// ตรวจก่อนส่งเข้าตัวรันโค้ดหลัก (โค้ดหลักเข้ารหัส แก้ไม่ได้) · Owner ทำได้ตามเดิม · Role อื่นไม่ยุ่ง (ให้โค้ดหลักตัดสินเหมือนเดิม)
type Ev = { parameter: Record<string, string> };
type Run = (token: string) => Promise<string>;   // คืน Role ของ session ('' = ไม่รู้ / session ผิด)

export const NO_REMOVE = ['employees', 'branches', 'users'];
export const DENY_REMOVE = 'Controller ลบพนักงาน สาขา หรือบัญชีผู้ใช้ไม่ได้ — ให้ Owner เป็นผู้ลบ';
export const DENY_IT = 'Controller เข้าระบบ IT ไม่ได้ — ให้ Owner หรือ IT Manager ทำ';

/** คำขอนี้ต้องตรวจไหม → { token, msg } | null (อ่านอย่างเดียว ไม่แตะฐานข้อมูล) */
export function needsCheck(e: Ev, body: string, method: string): { token: string; msg: string } | null {
  const p = e.parameter || {};
  let w: Record<string, unknown> | null = null, token = '';
  try {
    if (method === 'POST' && body && body.indexOf('"destination"') < 0) { w = JSON.parse(body); token = String((w as { t?: unknown }).t || ''); }
    else if (p.action === 'write' && p.p) { w = JSON.parse(p.p); token = String(p.t || ''); }
  } catch (_) { w = null; }
  if (p.action === 'it') return { token: String(p.t || ''), msg: DENY_IT };
  if (!w || !token) return null;
  if (w.op === 'adminFix') return { token, msg: DENY_IT };
  if (w.op === 'remove' && NO_REMOVE.includes(String(w.table || ''))) return { token, msg: DENY_REMOVE };
  return null;
}

/** คืนข้อความปฏิเสธ ('' = ผ่าน) — ตรวจ Role จาก session จริงด้วยตัวรันโค้ดหลัก */
export async function directorDeny(e: Ev, body: string, method: string, roleOf: Run): Promise<string> {
  const c = needsCheck(e, body, method);
  if (!c || !c.token) return '';
  let role = '';
  try { role = await roleOf(c.token); } catch (_) { return ''; }   // session ผิด: ให้โค้ดหลักตอบเหมือนเดิม
  return role === 'verifier' ? c.msg : '';
}
