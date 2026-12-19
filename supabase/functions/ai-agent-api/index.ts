// ai-agent-api — CMS Connect Claude (18 ธ.ค. 2569 · เจ้าของร้าน)
// สวิตช์เปิด/ปิดการทำงานของ Claude (AI ผู้ดูแลระบบ) + บันทึกงานรายวัน
// - GET  ?action=status                          (สาธารณะ) {enabled, changed_at} เท่านั้น — ให้ GitHub Actions `ai-switch` ตรวจก่อน merge
// - GET  ?action=admin&day=YYYY-MM-DD             (Owner) สถานะ + สรุป 30 วัน + งานของวันที่เลือก + งานรออนุมัติ
// - POST {action:"toggle", enabled, reason}       (Owner) เปิด/ปิด · จดลงบันทึกทุกครั้ง
// - POST {action:"decide", id, decision, note}    (Owner) อนุมัติ / ไม่อนุมัติ งานที่ Claude รอเจ้าของ (19 ธ.ค. 2569)
//        approved = รอบทำงานถัดไปของ Claude ทำให้ · rejected (ต้องมีเหตุผล) = ห้ามทำ · จดเป็นรายการ source owner
// ข้อมูล: public.ai_agent_state / ai_agent_activity (ผ่านฟังก์ชันนี้เท่านั้น · RLS ไม่มี policy)
import postgres from "npm:postgres@3.4.5";

const DB_URL = Deno.env.get("SUPABASE_DB_URL") || "";
const SUPA = (Deno.env.get("SUPABASE_URL") || "").replace(/\/$/, "");
const API = SUPA + "/functions/v1/backoffice";
const sql = DB_URL ? postgres(DB_URL, { max: 2, idle_timeout: 10, connect_timeout: 10 }) : null;

export class HttpError extends Error { status: number; constructor(status: number, message: string) { super(message); this.status = status; } }
const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type,x-cms-session", "access-control-allow-methods": "GET,POST,OPTIONS" };
const reply = (x: unknown, s = 200) => new Response(JSON.stringify(x), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...CORS } });

/** ตรวจคำขอเปิด/ปิด (export ให้ชุดทดสอบ) */
export function parseToggle(body: Record<string, unknown>) {
  if (typeof body.enabled !== "boolean") throw new HttpError(400, "ระบุ เปิด / ปิด");
  const reason = String(body.reason ?? "").trim().slice(0, 300);
  if (!body.enabled && !reason) throw new HttpError(400, "กรุณาระบุเหตุผลที่ปิด");
  return { enabled: body.enabled as boolean, reason };
}
/** ตรวจคำขอ อนุมัติ / ไม่อนุมัติ (export ให้ชุดทดสอบ) */
export function parseDecide(body: Record<string, unknown>) {
  const id = Number(body.id);
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(400, "ไม่พบรายการ");
  const decision = String(body.decision || "");
  if (decision !== "approved" && decision !== "rejected") throw new HttpError(400, "เลือก อนุมัติ หรือ ไม่อนุมัติ");
  const note = String(body.note ?? "").trim().slice(0, 500);
  if (decision === "rejected" && !note) throw new HttpError(400, "กรุณาระบุเหตุผลที่ไม่อนุมัติ");
  return { id, decision, note };
}
/** วันที่ที่ขอดู (ค่าเริ่ม = วันนี้ เวลาไทย) */
export function parseDay(v: string | null, now = new Date()) {
  const today = new Date(now.getTime() + 7 * 3600e3).toISOString().slice(0, 10);
  if (!v) return today;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || isNaN(Date.parse(v))) throw new HttpError(400, "วันที่ไม่ถูกต้อง");
  return v;
}

async function me(token: string) {
  if (!token || token.length > 4096) throw new HttpError(401, "กรุณาเข้าสู่ระบบใหม่");
  const u = new URL(API); u.searchParams.set("action", "me"); u.searchParams.set("t", token); u.searchParams.set("callback", "_ai");
  const t = await (await fetch(u, { cache: "no-store" })).text();
  const m = t.match(/^[^(]*\(([\s\S]*)\)\s*;?\s*$/);
  const p = JSON.parse(m ? m[1] : t);
  if (!p || p.ok === false) throw new HttpError(401, (p && p.error) || "กรุณาเข้าสู่ระบบใหม่");
  const d = p.data || p;
  return { role: String(d.role || ""), name: String(d.name || d.code || "") };
}
async function owner(req: Request) {
  const u = await me(req.headers.get("x-cms-session") || "");
  if (u.role !== "owner") throw new HttpError(403, "CMS Connect Claude ใช้ได้เฉพาะ Owner");
  return u;
}

async function admin(day: string) {
  const db = sql!;
  const [state] = await db`select enabled, reason, changed_by, changed_at from public.ai_agent_state where id = 1`;
  const days = await db`select day::text, count(*)::int n,
      count(*) filter (where source = 'claude')::int claude, count(*) filter (where source = 'ddl')::int ddl,
      count(*) filter (where source = 'deploy')::int deploy, count(*) filter (where source = 'switch')::int switch,
      count(*) filter (where status = 'pending_approval')::int pending, count(*) filter (where while_off)::int while_off
    from public.ai_agent_activity where day > (now() at time zone 'Asia/Bangkok')::date - 30 group by day order by day desc`;
  const items = await db`select id, at, source, kind, title, detail, ref, status, while_off, meta, decision_note from public.ai_agent_activity
    where day = ${day}::date order by at desc limit 500`;
  const pending = await db`select id, at, day::text, kind, title, detail, ref, status from public.ai_agent_activity
    where status = 'pending_approval' and source = 'claude' order by at desc limit 50`;
  const decided = await db`select id, at, day::text, kind, title, detail, ref, status, decision_note, decided_by, decided_at from public.ai_agent_activity
    where status in ('approved', 'rejected') and source = 'claude' and decided_at > now() - interval '14 days' order by decided_at desc limit 30`;
  return { state, day, days, items, pending, decided };
}

async function toggle(body: Record<string, unknown>, who: string) {
  const t = parseToggle(body);
  return await sql!.begin(async (tx) => {
    const [prev] = await tx`select enabled from public.ai_agent_state where id = 1 for update`;
    const [st] = await tx`update public.ai_agent_state set enabled = ${t.enabled}, reason = ${t.reason || null}, changed_by = ${who}, changed_at = now()
      where id = 1 returning enabled, reason, changed_by, changed_at`;
    if (!prev || prev.enabled !== t.enabled) {
      await tx`insert into public.ai_agent_activity (source, kind, title, detail, status, meta)
        values ('switch', 'switch', ${t.enabled ? "Owner เปิด CMS Connect Claude" : "Owner ปิด CMS Connect Claude (พักสิทธิ์ชั่วคราว)"}, ${t.reason || null}, 'done', ${tx.json({ by: who })})`;
    }
    return st;
  });
}

async function decide(body: Record<string, unknown>, who: string) {
  const d = parseDecide(body);
  return await sql!.begin(async (tx) => {
    const [row] = await tx`select id, title, ref, status, source from public.ai_agent_activity where id = ${d.id} for update`;
    if (!row || row.source !== "claude") throw new HttpError(404, "ไม่พบรายการ");
    if (row.status !== "pending_approval") throw new HttpError(409, "รายการนี้ตัดสินใจไปแล้ว");
    const [out] = await tx`update public.ai_agent_activity set status = ${d.decision}, decision_note = ${d.note || null}, decided_by = ${who}, decided_at = now()
      where id = ${d.id} returning id, status, decision_note, decided_at`;
    await tx`insert into public.ai_agent_activity (source, kind, title, detail, ref, status, meta)
      values ('owner', 'approval', ${(d.decision === "approved" ? "Owner อนุมัติ: " : "Owner ไม่อนุมัติ: ") + row.title}, ${d.note || null}, ${row.ref}, 'done', ${tx.json({ item: d.id, by: who })})`;
    return out;
  });
}

if (!Deno.env.get("AI_TEST")) Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  try {
    if (!sql) throw new HttpError(503, "ยังไม่ได้ตั้งค่าฐานข้อมูล");
    const url = new URL(req.url);
    const body = req.method === "POST" ? await req.json().catch(() => ({})) as Record<string, unknown> : {};
    const action = String(url.searchParams.get("action") || body.action || "");
    if (action === "status") {
      const [s] = await sql`select enabled, changed_at from public.ai_agent_state where id = 1`;
      return reply({ ok: true, data: { enabled: !!(s && s.enabled), changed_at: s ? s.changed_at : null } });
    }
    const u = await owner(req);
    if (action === "admin" && req.method === "GET") return reply({ ok: true, data: await admin(parseDay(url.searchParams.get("day"))) });
    if (action === "decide" && req.method === "POST") return reply({ ok: true, data: await decide(body, u.name || "owner") });
    if (action === "toggle" && req.method === "POST") return reply({ ok: true, data: await toggle(body, u.name || "owner") });
    throw new HttpError(400, "ไม่รู้จักคำสั่ง");
  } catch (e) {
    const s = e instanceof HttpError ? e.status : 500;
    if (s === 500) console.error("ai-agent-api", (e as Error).message);
    return reply({ ok: false, error: s === 500 ? "ระบบขัดข้อง ลองใหม่อีกครั้ง" : (e as Error).message }, s);
  }
});
