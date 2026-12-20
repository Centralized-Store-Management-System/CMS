// theme-api — ค่าหน้าตาระบบ (Owner App › Theme · 18 ธ.ค. 2569 · เจ้าของร้าน) · ตอนนี้มี key `login_screen` (ภาพหน้าเข้าสู่ระบบหลัก)
// GET  ?key=<k>               ไม่ต้องเข้าระบบ · เฉพาะ key ที่ public ในทะเบียน → { config, version }
// GET  ?key=<k>&admin=1       Owner (x-cms-session) → ค่า + ผู้แก้ล่าสุด + ประวัติ 20 รายการ
// POST {key, config}          Owner → ตรวจค่าตาม registry.js แล้วบันทึก + audit
// POST {action:'upload', key:'login_mascot', id, pose, data}  Owner → อัปโหลดภาพ Mascot (assets.ts) → { url }
// POST {action:'upload', key:'unlock_screen', id, pose:iphone|android|ipad_p|ipad_l, data}  Owner → วอลเปเปอร์หน้าปลดล็อก → { url }
// ตาราง public.theme_settings (1 key = 1 แถว) / public.theme_settings_audit — ใช้ผ่านฟังก์ชันนี้เท่านั้น (RLS ไม่มี policy)
// ระบบใหม่: เพิ่ม key ใน registry.js (ไม่ต้องแก้ไฟล์นี้ / ไม่ต้องสร้างตารางใหม่)
import postgres from "npm:postgres@3.4.5";
import { THEMES, isKey } from "./registry.js";
import { AssetError, sweepMascot, sweepUnlock, uploadMascot, uploadUnlock } from "./assets.ts";   // ภาพ Mascot ที่ Owner อัปโหลด (20 ธ.ค. 2569)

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
  const u = new URL(BACKOFFICE_URL); u.searchParams.set("action", "bootstrap"); u.searchParams.set("t", token); u.searchParams.set("callback", "_theme_auth"); u.searchParams.set("_", String(Date.now()));
  const r = await fetch(u, { cache: "no-store" });
  if (!r.ok) throw new HttpError(401, "Session หมดอายุ กรุณาเข้าสู่ระบบ Owner ใหม่");
  const p = parseJsonp(await r.text()); const boot = p.data || p;
  if (!boot.me || boot.me.role !== "owner") throw new HttpError(403, "เฉพาะ Owner เท่านั้น");
  return String(boot.me.name || boot.me.code || "owner");
}
function keyOf(k: unknown) { if (!isKey(k)) throw new HttpError(400, "ไม่รู้จักค่าหน้าตานี้"); return k as string; }
async function current(key: string) {
  const t = THEMES[key as keyof typeof THEMES];
  const [row] = await sql!`select config, updated_by, updated_at, version from public.theme_settings where key = ${key}`;
  return row ? { ...row, config: t.clean(row.config) } : { config: t.defaults, updated_by: null, updated_at: null, version: 0 };
}
Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin") || "";
  if (origin && !ORIGINS.has(origin)) return reply({ ok: false, error: "origin_not_allowed" }, 403);
  if (req.method === "OPTIONS") return new Response("ok", { headers: { ...cors(origin), "vary": "Origin" } });
  try {
    if (!sql || !SUPABASE_URL) throw new HttpError(503, "Theme ยังไม่พร้อม");
    const url = new URL(req.url);
    if (req.method === "GET" && url.searchParams.get("admin") !== "1") {
      const key = keyOf(url.searchParams.get("key"));
      if (!THEMES[key as keyof typeof THEMES].public) throw new HttpError(403, "ค่านี้ต้องเข้าระบบ Owner");
      const c = await current(key);
      return reply({ ok: true, key, config: c.config, version: c.version }, 200, origin, "public, max-age=60");
    }
    if (req.method !== "GET" && req.method !== "POST") throw new HttpError(405, "Method not allowed");
    const actor = await requireOwner(req.headers.get("x-cms-session") || "");
    if (req.method === "GET") {
      const key = keyOf(url.searchParams.get("key"));
      const c = await current(key);
      const audit = await sql`select actor, created_at, after_state from public.theme_settings_audit where key = ${key} order by created_at desc limit 20`;
      return reply({ ok: true, key, ...c, audit }, 200, origin);
    }
    const body = await req.json().catch(() => ({}));
    if (body.action === "upload") {
      if (body.key !== "login_mascot" && body.key !== "unlock_screen") throw new HttpError(400, "อัปโหลดได้เฉพาะ Mascot / วอลเปเปอร์หน้าปลดล็อก");
      try { return reply({ ok: true, ...(await (body.key === "unlock_screen" ? uploadUnlock(body) : uploadMascot(body))) }, 200, origin); }
      catch (e) { if (e instanceof AssetError) throw new HttpError(e.status, e.message); throw e; }
    }
    const key = keyOf(body.key);
    let config;
    try { config = THEMES[key as keyof typeof THEMES].clean(body.config, true); } catch (e) { throw new HttpError(400, (e as Error).message); }
    const saved = await sql.begin(async (tx) => {
      const [before] = await tx`select config from public.theme_settings where key = ${key} for update`;
      const [row] = await tx`insert into public.theme_settings (key, config, updated_by, updated_at, version)
        values (${key}, ${tx.json(config)}, ${actor}, now(), 1)
        on conflict (key) do update set config = excluded.config, updated_by = excluded.updated_by, updated_at = now(), version = public.theme_settings.version + 1
        returning config, updated_by, updated_at, version`;
      await tx`insert into public.theme_settings_audit (key, before_state, after_state, actor) values (${key}, ${tx.json(before ? before.config : null)}, ${tx.json(config)}, ${actor})`;
      return row;
    });
    if (key === "login_mascot") await sweepMascot(saved.config);   // ลบภาพที่ไม่ใช้แล้ว (ไม่ทำให้การบันทึกล้ม)
    if (key === "unlock_screen") await sweepUnlock(saved.config);   // วอลเปเปอร์ที่ไม่ใช้แล้ว (20 ธ.ค. 2569)
    return reply({ ok: true, key, ...saved, notice: "บันทึกแล้ว · หน้าที่เกี่ยวข้องจะเปลี่ยนภายใน 1–2 นาที" }, 200, origin);
  } catch (e) {
    const status = e instanceof HttpError ? e.status : 500;
    if (!(e instanceof HttpError)) console.error("theme-api", e);
    return reply({ ok: false, error: e instanceof HttpError ? e.message : "Theme เกิดข้อผิดพลาด" }, status, origin);
  }
});
