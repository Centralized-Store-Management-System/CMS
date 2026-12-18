// Log in Screen (Owner App › Theme › Log in Screen · 18 ธ.ค. 2569 · เจ้าของร้าน)
// GET  (ไม่ต้องเข้าระบบ) → ค่าที่หน้าเข้าสู่ระบบ (js/login-hero.js) ใช้เลือกภาพ · ไม่มีข้อมูลลับ
// GET  ?admin=1 + x-cms-session (Owner) → ค่า + ผู้แก้ล่าสุด + ประวัติ 20 รายการ
// POST + x-cms-session (Owner) {config} → บันทึก (ตรวจค่าที่ config.js) + audit
// ตาราง public.login_screen_settings (แถวเดียว) / public.login_screen_audit — ใช้ผ่านฟังก์ชันนี้เท่านั้น (RLS ไม่มี policy)
import postgres from "npm:postgres@3.4.5";
import { cleanConfig, DEFAULT_CONFIG } from "./config.js";

const SUPABASE_URL = (Deno.env.get("SUPABASE_URL") || "").replace(/\/$/, "");
const DB_URL = Deno.env.get("SUPABASE_DB_URL") || "";
const sql = DB_URL ? postgres(DB_URL, { max: 3, idle_timeout: 10, connect_timeout: 10 }) : null;
const BACKOFFICE_URL = SUPABASE_URL + "/functions/v1/backoffice";
const ORIGINS = new Set(["https://centralized-store-management.github.io", "https://centralized-store-management-system.github.io"]);
class HttpError extends Error { status: number; constructor(status: number, message: string) { super(message); this.status = status; } }
const cors = (origin: string): Record<string, string> => origin ? { "access-control-allow-origin": origin, "access-control-allow-headers": "content-type, x-cms-session", "access-control-allow-methods": "GET, POST, OPTIONS", "access-control-max-age": "600" } : {};
const reply = (body: unknown, status = 200, origin = "", cache = "no-store, private") => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": cache, "vary": "Origin", ...cors(origin) } });
function parseJsonp(text: string) { const t = text.trim(); try { return JSON.parse(t); } catch (_) { /* */ } const a = t.indexOf("("), b = t.lastIndexOf(")"); if (a < 0 || b <= a) throw new HttpError(401, "ยืนยันบัญชี Owner ไม่สำเร็จ"); try { return JSON.parse(t.slice(a + 1, b)); } catch (_) { throw new HttpError(401, "ยืนยันบัญชี Owner ไม่สำเร็จ"); } }
async function requireOwner(token: string) {
  if (!token || token.length > 4096) throw new HttpError(401, "กรุณาเข้าสู่ระบบ Owner ใหม่");
  const u = new URL(BACKOFFICE_URL); u.searchParams.set("action", "bootstrap"); u.searchParams.set("t", token); u.searchParams.set("callback", "_login_screen_auth"); u.searchParams.set("_", String(Date.now()));
  const r = await fetch(u, { cache: "no-store" });
  if (!r.ok) throw new HttpError(401, "Session หมดอายุ กรุณาเข้าสู่ระบบ Owner ใหม่");
  const p = parseJsonp(await r.text()); const boot = p.data || p;
  if (!boot.me || boot.me.role !== "owner") throw new HttpError(403, "เฉพาะ Owner เท่านั้น");
  return String(boot.me.name || boot.me.code || "owner");
}
async function current() {
  const [row] = await sql!`select config, updated_by, updated_at, version from public.login_screen_settings where id = 1`;
  return row ? { ...row, config: cleanConfig(row.config) } : { config: DEFAULT_CONFIG, updated_by: null, updated_at: null, version: 0 };
}
Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin") || "";
  if (origin && !ORIGINS.has(origin)) return reply({ ok: false, error: "origin_not_allowed" }, 403);
  if (req.method === "OPTIONS") return new Response("ok", { headers: { ...cors(origin), "vary": "Origin" } });
  try {
    if (!sql || !SUPABASE_URL) throw new HttpError(503, "Log in Screen ยังไม่พร้อม");
    const url = new URL(req.url);
    if (req.method === "GET" && url.searchParams.get("admin") !== "1") {
      const c = await current();
      return reply({ ok: true, config: c.config, version: c.version }, 200, origin, "public, max-age=60");
    }
    if (req.method !== "GET" && req.method !== "POST") throw new HttpError(405, "Method not allowed");
    const actor = await requireOwner(req.headers.get("x-cms-session") || "");
    if (req.method === "GET") {
      const c = await current();
      const audit = await sql`select actor, created_at, after_state from public.login_screen_audit order by created_at desc limit 20`;
      return reply({ ok: true, ...c, audit }, 200, origin);
    }
    const body = await req.json().catch(() => ({}));
    let config;
    try { config = cleanConfig(body.config, true); } catch (e) { throw new HttpError(400, (e as Error).message); }
    const saved = await sql.begin(async (tx) => {
      const [before] = await tx`select config from public.login_screen_settings where id = 1 for update`;
      const [row] = await tx`insert into public.login_screen_settings (id, config, updated_by, updated_at, version)
        values (1, ${tx.json(config)}, ${actor}, now(), 1)
        on conflict (id) do update set config = excluded.config, updated_by = excluded.updated_by, updated_at = now(), version = public.login_screen_settings.version + 1
        returning config, updated_by, updated_at, version`;
      await tx`insert into public.login_screen_audit (before_state, after_state, actor) values (${tx.json(before ? before.config : null)}, ${tx.json(config)}, ${actor})`;
      return row;
    });
    return reply({ ok: true, ...saved, notice: "บันทึกแล้ว · หน้าเข้าสู่ระบบจะเปลี่ยนภายใน 1–2 นาที" }, 200, origin);
  } catch (e) {
    const status = e instanceof HttpError ? e.status : 500;
    if (!(e instanceof HttpError)) console.error("login-screen-api", e);
    return reply({ ok: false, error: e instanceof HttpError ? e.message : "Log in Screen เกิดข้อผิดพลาด" }, status, origin);
  }
});
