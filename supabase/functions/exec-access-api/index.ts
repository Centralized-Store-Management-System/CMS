// exec-access-api — Executive Access Management (17 ธ.ค. 2569 · เจ้าของร้าน)
// สิทธิ์เข้าเมนูของ Finance Controller / HR Controller แยกจากสิทธิ์พนักงาน · Owner เป็นผู้กำหนด
// - GET  ?action=my                (ทุกคน) ฝ่าย + เมนูที่เปิด → หน้าเว็บกรองเมนู/หน้า (เซิร์ฟเวอร์แต่ละตัวตรวจซ้ำเอง)
// - GET  ?action=admin             (Owner) ทะเบียนเมนู + ค่าของ 2 ฝ่าย + NEW + งานอนุมัติที่รออยู่
// - POST {action:"save", grp, changes:[{key, enabled}]}  (Owner) · พื้นที่ป้องกันเปิดไม่ได้ · เมนูจำเป็นต่อการอนุมัติปิดไม่ได้
// ทุกครั้งที่เรียก: ซิงก์ทะเบียนจากซอร์ส (registry.ts) — เมนูใหม่ = ไม่มีแถว = ปิด + NEW
import postgres from "npm:postgres@3.4.5";
import { REGISTRY, REGISTRY_VERSION, type MenuItem } from "./registry.ts";

const DB_URL = Deno.env.get("SUPABASE_DB_URL") || "";
const SUPA = (Deno.env.get("SUPABASE_URL") || "").replace(/\/$/, "");
const API = SUPA + "/functions/v1/backoffice";
const sql = DB_URL ? postgres(DB_URL, { max: 2, idle_timeout: 10, connect_timeout: 10 }) : null;

class HttpError extends Error { status: number; constructor(status: number, message: string) { super(message); this.status = status; } }
const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type,x-cms-session", "access-control-allow-methods": "GET,POST,OPTIONS" };
const reply = (x: unknown, s = 200) => new Response(JSON.stringify(x), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...CORS } });
const GROUPS = ["fin", "hr"] as const;

/** ตรวจคำขอบันทึกของ Owner (export ไว้ให้ชุดทดสอบ) — คืนรายการที่จะเขียน หรือโยน 400/409 */
export function planSave(reg: MenuItem[], grp: string, changes: Array<{ key: unknown; enabled: unknown }>, pending: { staff_requests: number; clearances: number }) {
  if (!GROUPS.includes(grp as typeof GROUPS[number])) throw new HttpError(400, "ฝ่ายไม่ถูกต้อง");
  if (!Array.isArray(changes) || !changes.length || changes.length > 200) throw new HttpError(400, "ไม่มีรายการที่จะบันทึก");
  const by = new Map(reg.map(x => [x.key, x]));
  const out: Array<{ key: string; enabled: boolean }> = [];
  for (const c of changes) {
    const key = String(c.key || ""), en = c.enabled === true;
    const it = by.get(key);
    if (!it) throw new HttpError(400, "ไม่พบเมนู " + key);
    if (it.protected && en) throw new HttpError(400, `"${it.label}" เป็นพื้นที่ระบบ (IT · ตั้งค่า · ผู้ใช้ · สิทธิ์ · ความปลอดภัย · Approval Flow) — Controller เปิดไม่ได้`);
    if (!en && it.critical.includes(grp)) {
      const n = pending.staff_requests + pending.clearances;
      throw new HttpError(409, `"${it.label}" จำเป็นต่อขั้นอนุมัติของ Controller (Owner อนุมัติแทนไม่ได้เมื่อมีผู้ถือตำแหน่ง) จึงปิดไม่ได้` + (n ? ` · ตอนนี้มีงานรออยู่ ${n} รายการ` : ""));
    }
    out.push({ key, enabled: en });
  }
  return out;
}

async function me(token: string) {
  if (!token || token.length > 4096) throw new HttpError(401, "กรุณาเข้าสู่ระบบใหม่");
  const u = new URL(API); u.searchParams.set("action", "me"); u.searchParams.set("t", token); u.searchParams.set("callback", "_xa");
  const t = await (await fetch(u, { cache: "no-store" })).text();
  const m = t.match(/^[^(]*\(([\s\S]*)\)\s*;?\s*$/);
  const p = JSON.parse(m ? m[1] : t);
  if (!p || p.ok === false) throw new HttpError(401, (p && p.error) || "กรุณาเข้าสู่ระบบใหม่");
  const d = p.data || p;
  const role = String(d.role || ""), uid = String(d.uid || "");
  return { role, ref: role === "owner" ? "owner" : "u:" + (uid || d.code) };
}

async function sync() {
  await sql!`select private.exec_menu_sync(${sql!.json(REGISTRY as never)}, ${REGISTRY_VERSION})`;
}

if (!Deno.env.get("XA_TEST")) Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  try {
    if (!sql) throw new HttpError(503, "ยังไม่ได้ตั้งค่าฐานข้อมูล");
    const url = new URL(req.url);
    const body = req.method === "POST" ? await req.json().catch(() => ({})) : {};
    const action = String(url.searchParams.get("action") || body.action || "my");
    const a = await me(req.headers.get("x-cms-session") || "");
    await sync();
    if (action === "my") {
      const [r] = await sql`select private.exec_group_of(${a.ref}) as g`;
      const grp = r && r.g ? String(r.g) : null;
      if (!grp) return reply({ ok: true, data: { grp: null, keys: null, version: REGISTRY_VERSION } });
      const [k] = await sql`select private.exec_allowed_keys(${grp}) as keys`;
      return reply({ ok: true, data: { grp, keys: (k && k.keys) || [], version: REGISTRY_VERSION, routes: REGISTRY.map(x => [x.key, x.route]) } });
    }
    if (a.role !== "owner") throw new HttpError(403, "เฉพาะ Owner");
    if (action === "admin") {
      const reg = await sql`select key, parent, level, label, module, route, perms, protected, critical, first_seen from private.exec_menu_registry where removed_at is null`;
      const grants = await sql`select grp, key, enabled, reviewed_by, reviewed_at from private.exec_menu_grants`;
      const [seed] = await sql`select v from private.exec_menu_meta where k = 'seeded'`;
      const pend: Record<string, unknown> = {}, holders: Record<string, number> = {};
      for (const g of GROUPS) {
        const [p] = await sql`select private.exec_pending(${g}) as p`; pend[g] = p.p;
        const [h] = await sql`select count(*)::int as n from (select private.exec_group_of('u:' || (vals->>0)) as g from backoffice.rows where sheet = 'ผู้ใช้ระบบ (Users)' and r > 2) x where x.g = ${g}`;
        holders[g] = h.n;
      }
      const order = new Map(REGISTRY.map((x, i) => [x.key, i]));
      reg.sort((x, y) => (order.get(String(x.key)) ?? 9999) - (order.get(String(y.key)) ?? 9999));
      return reply({ ok: true, data: { version: REGISTRY_VERSION, seeded: seed ? seed.v : null, registry: reg, grants, pending: pend, holders } });
    }
    if (action === "save" && req.method === "POST") {
      const grp = String(body.grp || "");
      const [p] = await sql`select private.exec_pending(${grp}) as p`;
      const plan = planSave(REGISTRY, grp, body.changes, p.p || { staff_requests: 0, clearances: 0 });
      await sql.begin(async (tx: typeof sql) => {
        for (const c of plan) {
          const [old] = await tx`select enabled from private.exec_menu_grants where grp = ${grp} and key = ${c.key} for update`;
          await tx`insert into private.exec_menu_grants (grp, key, enabled, reviewed_by, reviewed_at, updated_at) values (${grp}, ${c.key}, ${c.enabled}, ${a.ref}, now(), now())
                   on conflict (grp, key) do update set enabled = excluded.enabled, reviewed_by = excluded.reviewed_by, reviewed_at = now(), updated_at = now()`;
          if (!old || old.enabled !== c.enabled) await tx`insert into private.exec_menu_audit (actor, grp, key, old_enabled, new_enabled, registry_version) values (${a.ref}, ${grp}, ${c.key}, ${old ? old.enabled : null}, ${c.enabled}, ${REGISTRY_VERSION})`;
        }
      });
      await sql`select private.exec_access_props_sync()`;
      return reply({ ok: true, data: { saved: plan.length } });
    }
    throw new HttpError(400, "action ไม่ถูกต้อง");
  } catch (e) {
    const he = e instanceof HttpError ? e : null;
    if (!he) console.error("exec-access-api", e);
    return reply({ ok: false, error: he ? he.message : "ระบบขัดข้องชั่วคราว" }, he ? he.status : 500);
  }
});
