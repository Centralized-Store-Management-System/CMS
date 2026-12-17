// hr-forms — แบบฟอร์มรับเข้าทำงาน (10 ธ.ค. 2569)
// - GET  ?action=get   (Owner / HR) ข้อมูลนายจ้างบนเอกสาร + ข้อบังคับเกี่ยวกับการทำงาน (ฉบับล่าสุด) + canEdit
// - POST ?action=save  (Owner / HR Manager) { k: 'employer' | 'work_rules', v } · ข้อบังคับ = เพิ่มเลขเวอร์ชันทุกครั้ง + เก็บประวัติ
// ข้อมูลอยู่ใน public.hr_form_settings / hr_form_history (RLS ไม่มี policy — เข้าผ่านฟังก์ชันนี้เท่านั้น)
import postgres from "npm:postgres@3.4.5";
import { execGate } from "../_shared/exec-gate.ts";
const DB_URL = Deno.env.get("SUPABASE_DB_URL") || "";
const SUPA = (Deno.env.get("SUPABASE_URL") || "").replace(/\/$/, "");
const API = SUPA + "/functions/v1/backoffice";
const sql = DB_URL ? postgres(DB_URL, { max: 2, idle_timeout: 10, connect_timeout: 10 }) : null;

class HttpError extends Error { status: number; constructor(status: number, message: string) { super(message); this.status = status; } }
const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type,x-cms-session", "access-control-allow-methods": "GET,POST,OPTIONS" };
const reply = (x: unknown, s = 200) => new Response(JSON.stringify(x), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...CORS } });
const clip = (v: unknown, n = 200) => String(v ?? "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, " ").trim().slice(0, n);
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** ข้อมูลนายจ้างที่พิมพ์บนเอกสาร (export ไว้ให้ชุดทดสอบ) */
export function cleanEmployer(b: Record<string, unknown>) {
  const tax = clip(b.taxId, 20).replace(/\D/g, "");
  if (tax && tax.length !== 13) throw new HttpError(400, "เลขประจำตัวผู้เสียภาษีต้องมี 13 หลัก");
  return {
    legalName: clip(b.legalName, 150), address: clip(b.address, 400), taxId: tax, phone: clip(b.phone, 30).replace(/[^\d+-]/g, ""),
    signerName: clip(b.signerName, 100), signerTitle: clip(b.signerTitle, 60),
    payday: clip(b.payday, 120), payMethod: clip(b.payMethod, 120), probationDays: Math.max(0, Math.min(119, Math.round(b.probationDays === undefined || b.probationDays === "" || !Number.isFinite(Number(b.probationDays)) ? 119 : Number(b.probationDays)))),
  };
}
/** ข้อบังคับเกี่ยวกับการทำงาน (มาตรา 108: ต้องเป็นภาษาไทย) */
export function cleanRules(b: Record<string, unknown>, prevVersion = 0) {
  const text = String(b.text ?? "").replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").trim().slice(0, 40000);
  if (text.length < 200) throw new HttpError(400, "ข้อบังคับสั้นเกินไป — กด \"ร่างจากค่าที่ตั้งในระบบ\" แล้วแก้ต่อได้");
  if (!/[฀-๿]/.test(text)) throw new HttpError(400, "ข้อบังคับต้องเป็นภาษาไทย (พ.ร.บ.คุ้มครองแรงงาน มาตรา 108)");
  const effective = clip(b.effective, 10);
  if (effective && !DATE.test(effective)) throw new HttpError(400, "วันที่มีผลไม่ถูกต้อง");
  return { text, effective, title: clip(b.title, 120) || "ข้อบังคับเกี่ยวกับการทำงาน", version: prevVersion + 1 };
}
// Executive Access ชั้นที่ 2 (17 ธ.ค. 2569): Controller ต้องได้เปิดเมนูนี้ด้วย · ไม่เพิ่มสิทธิ์
async function execCheck(ref: string, role: string, keys: string[]) {
  if (role !== "verifier" || !sql) return;
  try { await execGate(sql, ref, keys); } catch (x) { throw new HttpError(403, (x as Error).message); }
}
async function actor(token: string) {
  if (!token || token.length > 4096) throw new HttpError(401, "กรุณาเข้าสู่ระบบใหม่");
  // ใช้ action=me (ข้อมูลผู้ใช้อย่างเดียว) แทน bootstrap (สร้างข้อมูลทั้งระบบ) — เดิมเปิดแผงเอกสารพนักงานช้า 4–6 วิ (11 ธ.ค. 2569)
  const u = new URL(API); u.searchParams.set("action", "me"); u.searchParams.set("t", token); u.searchParams.set("callback", "_hf");
  const t = await (await fetch(u, { cache: "no-store" })).text();
  let p: any; try { p = JSON.parse(t); } catch { const a = t.indexOf("("), b = t.lastIndexOf(")"); try { p = a >= 0 && b > a ? JSON.parse(t.slice(a + 1, b)) : null; } catch { p = null; } }
  const d = p && p.ok !== false ? (p.data || p) : null, me = d && (d.me || (d.role ? d : null));   // me = ข้อมูลผู้ใช้โดยตรง · รองรับรูปแบบ bootstrap เดิมด้วย
  if (!me) throw new HttpError(401, "กรุณาเข้าสู่ระบบใหม่");
  const perms = Array.isArray(me.perms) ? me.perms : String(me.perms || "").split(",");
  if (me.role !== "owner" && !perms.includes("hr")) throw new HttpError(403, "เฉพาะ HR / Owner");
  await execCheck("u:" + String(me.uid || ""), String(me.role), ["cms.hr.emp"]);
  let canEdit = me.role === "owner";
  if (!canEdit && me.empId) { const [r] = await sql!`select private.hr_mgr(${String(me.empId)}) ok`; canEdit = !!r?.ok; }
  return { me, canEdit };
}

if (!Deno.env.get("HF_TEST")) Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    if (!sql) throw new HttpError(500, "ยังไม่ได้ตั้งค่าฐานข้อมูล");
    const url = new URL(req.url), action = url.searchParams.get("action") || "get";
    const { me, canEdit } = await actor(req.headers.get("x-cms-session") || "");
    if (req.method === "GET" && action === "get") {
      const rows = await sql`select k, v, updated_at, updated_by from public.hr_form_settings`;
      const by: Record<string, any> = {}; for (const r of rows) by[r.k] = { ...r.v, updatedAt: r.updated_at, updatedBy: r.updated_by };
      return reply({ ok: true, employer: by.employer || {}, rules: by.work_rules || null, canEdit });
    }
    if (req.method === "POST" && action === "save") {
      if (!canEdit) throw new HttpError(403, "แก้ได้เฉพาะ Owner / HR Manager");
      const b = await req.json().catch(() => ({}));
      const who = clip(me.name || me.code, 60);
      let v: Record<string, unknown>;
      if (b.k === "employer") v = cleanEmployer(b.v || {});
      else if (b.k === "work_rules") { const [cur] = await sql`select (v->>'version')::int ver from public.hr_form_settings where k = 'work_rules'`; v = cleanRules(b.v || {}, cur?.ver || 0); }
      else throw new HttpError(400, "ไม่รู้จักรายการ");
      await sql.begin(async (tx: any) => {
        await tx`insert into public.hr_form_settings (k, v, updated_at, updated_by) values (${b.k}, ${tx.json(v)}, now(), ${who}) on conflict (k) do update set v = excluded.v, updated_at = now(), updated_by = excluded.updated_by`;
        await tx`insert into public.hr_form_history (k, version, v, by) values (${b.k}, ${Number(v.version) || 0}, ${tx.json(v)}, ${who})`;
      });
      return reply({ ok: true, v });
    }
    throw new HttpError(400, "ไม่รู้จักคำสั่ง");
  } catch (e) {
    const s = e instanceof HttpError ? e.status : 500;
    if (s === 500) console.error(e);
    return reply({ ok: false, error: s === 500 ? "ระบบขัดข้อง ลองใหม่อีกครั้ง" : (e as Error).message }, s);
  }
});
