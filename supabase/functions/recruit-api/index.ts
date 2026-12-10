// recruit-api — ใบสมัครงานออนไลน์ (10 ธ.ค. 2569)
// - GET  ?action=form   (สาธารณะ) สาขาที่เปิด + ตำแหน่งที่รับสมัคร (แผนกหน้าร้าน ระดับ Staff / Assistant) + ข้อความยินยอม PDPA
// - POST ?action=apply  (สาธารณะ) ส่งใบสมัคร → public.job_applications (ฉบับเต็ม) + ชีต "ผู้สมัคร" (สรุป) ผ่าน private.applicant_insert
//        กันสแปม: ช่องดักบอต · ต้องใช้เวลากรอก ≥ 8 วิ · จำกัด 3 ครั้ง/ชม. และ 6 ครั้ง/วัน ต่อเครือข่าย (เก็บแค่ค่า hash ไม่เก็บ IP)
// - POST ?action=detail (HR) ใบสมัครเต็ม + ลิงก์รูป/เรซูเม่ชั่วคราว 10 นาที — Owner / HR / Admin หรือผู้มีสิทธิ์ hr
// ไม่ถามเลขบัตรประชาชน / บัญชีธนาคาร / ศาสนา / สุขภาพ ตอนสมัคร (เก็บเท่าที่จำเป็น · ถามตอนรับเข้าทำงาน)
import postgres from "npm:postgres@3.4.5";
const DB_URL = Deno.env.get("SUPABASE_DB_URL") || "";
const SUPA = (Deno.env.get("SUPABASE_URL") || "").replace(/\/$/, "");
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const API = SUPA + "/functions/v1/backoffice";
const BUCKET = "job-applications";
const sql = DB_URL ? postgres(DB_URL, { max: 3, idle_timeout: 10, connect_timeout: 10 }) : null;
export const CONSENT_VERSION = "recruit-2026-12-10";
export const CONSENT_TEXT = "ข้าพเจ้ายินยอมให้ร้านเก็บและใช้ข้อมูลในใบสมัครนี้ เพื่อพิจารณารับเข้าทำงาน ติดต่อนัดสัมภาษณ์ และแจ้งผล เท่านั้น · ร้านไม่เปิดเผยข้อมูลแก่บุคคลภายนอก · ถ้าไม่ได้รับเข้าทำงาน ร้านจะลบข้อมูลภายใน 1 ปี · ข้าพเจ้าขอดู แก้ไข หรือให้ลบข้อมูลได้ โดยติดต่อร้านที่สมัคร";

class HttpError extends Error { status: number; constructor(status: number, message: string) { super(message); this.status = status; } }
const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type,x-cms-session", "access-control-allow-methods": "GET,POST,OPTIONS" };
const reply = (x: unknown, s = 200) => new Response(JSON.stringify(x), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...CORS } });
const clip = (v: unknown, n = 200) => String(v ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, n);
const today = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
const DATE = /^\d{4}-\d{2}-\d{2}$/;
export const TYPES = ["ประจำ", "พาร์ทไทม์"], EDU = ["ต่ำกว่า ม.3", "ม.3", "ม.6 / ปวช.", "ปวส. / อนุปริญญา", "ปริญญาตรี", "สูงกว่าปริญญาตรี"];
export const DAYS = ["จ", "อ", "พ", "พฤ", "ศ", "ส", "อา"], SHIFTS = ["เช้า", "บ่าย", "เย็น"];
export const SOURCES = ["หน้าร้าน", "LINE", "Facebook", "เพื่อนแนะนำ", "เว็บหางาน", "อื่นๆ"];

/** ตรวจ + ทำความสะอาดใบสมัคร (export ไว้ให้ชุดทดสอบ) */
export function cleanApplication(b: Record<string, any>, opts: { branches: string[]; positions: string[] }) {
  const f = (k: string, n = 200) => clip(b[k], n);
  const need = (cond: unknown, msg: string) => { if (!cond) throw new HttpError(400, msg); };
  const o: Record<string, any> = {
    position: f("position", 80), branch: f("branch", 20), type: f("type", 20),
    days: (Array.isArray(b.days) ? b.days : []).map(String).filter((d: string) => DAYS.includes(d)),
    shifts: (Array.isArray(b.shifts) ? b.shifts : []).map(String).filter((d: string) => SHIFTS.includes(d)),
    startDate: f("startDate", 10), expectedPay: f("expectedPay", 40),
    firstName: f("firstName", 60), lastName: f("lastName", 60), nickname: f("nickname", 30), birthDate: f("birthDate", 10),
    phone: f("phone", 20).replace(/[^\d+]/g, ""), lineId: f("lineId", 40), email: f("email", 80), address: f("address", 300),
    eduLevel: f("eduLevel", 40), eduSchool: f("eduSchool", 120), eduStatus: f("eduStatus", 20),
    experience: (Array.isArray(b.experience) ? b.experience : []).slice(0, 3).map((x: Record<string, unknown>) => ({
      company: clip(x?.company, 100), role: clip(x?.role, 60), period: clip(x?.period, 60), reason: clip(x?.reason, 150) })).filter((x: Record<string, string>) => x.company || x.role),
    barista: f("barista", 20), skills: f("skills", 300),
    emergencyName: f("emergencyName", 60), emergencyRelation: f("emergencyRelation", 30), emergencyPhone: f("emergencyPhone", 20).replace(/[^\d+]/g, ""),
    source: f("source", 30), note: f("note", 300),
  };
  need(opts.positions.includes(o.position), "เลือกตำแหน่งที่สมัคร");
  need(opts.branches.includes(o.branch), "เลือกสาขาที่สมัคร");
  need(TYPES.includes(o.type), "เลือกประเภทงาน (ประจำ / พาร์ทไทม์)");
  need(o.days.length, "เลือกวันที่ทำงานได้อย่างน้อย 1 วัน");
  need(o.firstName && o.lastName, "กรอกชื่อและนามสกุล");
  need(/^0\d{8,9}$/.test(o.phone), "กรอกเบอร์โทรให้ถูกต้อง (เช่น 0812345678)");
  need(!o.email || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(o.email), "อีเมลไม่ถูกต้อง");
  need(DATE.test(o.birthDate) && o.birthDate < today(), "กรอกวันเกิด");
  const age = (Date.parse(today()) - Date.parse(o.birthDate)) / (365.25 * 864e5);
  need(age >= 15, "ผู้สมัครต้องอายุ 15 ปีขึ้นไป (กฎหมายแรงงาน)");
  need(!o.startDate || DATE.test(o.startDate), "วันที่เริ่มงานได้ไม่ถูกต้อง");
  need(!o.eduLevel || EDU.includes(o.eduLevel), "วุฒิการศึกษาไม่ถูกต้อง");
  need(o.address, "กรอกที่อยู่ปัจจุบัน");
  need(o.emergencyName && /^0\d{8,9}$/.test(o.emergencyPhone), "กรอกผู้ติดต่อฉุกเฉินและเบอร์โทร");
  need(b.consent === true, "กรุณายินยอมให้เก็บข้อมูลเพื่อพิจารณารับสมัคร");
  need(b.truth === true, "กรุณายืนยันว่าข้อมูลเป็นความจริง");
  if (!SOURCES.includes(o.source)) o.source = "";
  o.under18 = age < 18;   // ลูกจ้างอายุต่ำกว่า 18 ปี มีข้อกำหนดเวลาทำงานเพิ่ม (พ.ร.บ.คุ้มครองแรงงาน) — แจ้ง HR
  return o;
}
/** สรุปลงชีตผู้สมัคร (ตามชื่อคอลัมน์ในชีต) */
export function applicantRow(id: string, o: Record<string, any>) {
  const avail = `${o.type} · ${o.days.join(" ")}${o.shifts.length ? " · " + o.shifts.join("/") : ""}${o.startDate ? " · เริ่มได้ " + o.startDate : ""}`;
  return { id, branch: o.branch, name: `${o.firstName} ${o.lastName}`.trim(), phone: o.phone, position: o.position, appliedDate: today(), source: "สมัครออนไลน์",
    status: "ใหม่", expectedPay: o.expectedPay, availability: avail.slice(0, 200), photo: "", note: o.under18 ? "อายุต่ำกว่า 18 ปี" : "", by: "สมัครออนไลน์", updatedAt: new Date().toISOString() };
}

async function formData() {
  const br = await sql!`select vals->>private.bo_col('สาขา','code') code, vals->>private.bo_col('สาขา','name') name, vals->>private.bo_col('สาขา','status') status
    from backoffice.rows where sheet = 'สาขา' and r > 2 and coalesce(vals->>0,'') <> ''`;
  let pos = await sql!`select p.name_th from public.hr_positions p join public.org_departments d on d.id = p.department_id and d.status = 'active'
    where p.status = 'active' and upper(d.department_code) like 'OPER%' and p.level in ('Staff','Supervisory') order by p.level desc, p.name_th`;
  if (!pos.length) pos = await sql!`select name_th from public.hr_positions where status = 'active' and level = 'Staff' order by name_th`;
  return { branches: br.filter(b => b.code && b.status !== "ปิด").map(b => ({ code: b.code, name: b.name || b.code })), positions: pos.map(p => p.name_th),
    types: TYPES, days: DAYS, shifts: SHIFTS, edu: EDU, sources: SOURCES, consent: { version: CONSENT_VERSION, text: CONSENT_TEXT } };
}
async function upload(path: string, dataUrl: string, maxBytes: number) {
  const m = /^data:(image\/jpeg|image\/png|image\/webp|application\/pdf);base64,([A-Za-z0-9+/=]+)$/.exec(String(dataUrl || ""));
  if (!m) throw new HttpError(400, "ไฟล์แนบต้องเป็นรูป (JPG/PNG) หรือ PDF");
  const bytes = Uint8Array.from(atob(m[2]), c => c.charCodeAt(0));
  if (bytes.length > maxBytes) throw new HttpError(400, "ไฟล์แนบใหญ่เกินไป");
  const r = await fetch(`${SUPA}/storage/v1/object/${BUCKET}/${path}`, { method: "POST", headers: { Authorization: "Bearer " + SERVICE, apikey: SERVICE, "content-type": m[1], "x-upsert": "true" }, body: bytes });
  if (!r.ok) throw new HttpError(500, "อัปโหลดไฟล์ไม่สำเร็จ");
  return path;
}
async function signed(path: string | null) {
  if (!path) return "";
  const r = await fetch(`${SUPA}/storage/v1/object/sign/${BUCKET}/${path}`, { method: "POST", headers: { Authorization: "Bearer " + SERVICE, apikey: SERVICE, "content-type": "application/json" }, body: JSON.stringify({ expiresIn: 600 }) });
  const j = await r.json().catch(() => ({}));
  return j.signedURL ? SUPA + "/storage/v1" + j.signedURL : "";
}
async function hrActor(token: string) {
  if (!token || token.length > 4096) throw new HttpError(401, "กรุณาเข้าสู่ระบบใหม่");
  const u = new URL(API); u.searchParams.set("action", "bootstrap"); u.searchParams.set("t", token); u.searchParams.set("callback", "_ra");
  const t = await (await fetch(u, { cache: "no-store" })).text();
  let p: any; try { p = JSON.parse(t); } catch { const a = t.indexOf("("), b = t.lastIndexOf(")"); p = a >= 0 && b > a ? JSON.parse(t.slice(a + 1, b)) : null; }
  const me = p && (p.data || p).me;
  if (!me) throw new HttpError(401, "กรุณาเข้าสู่ระบบใหม่");
  const perms = Array.isArray(me.perms) ? me.perms : String(me.perms || "").split(",");
  if (!["owner", "hr", "admin"].includes(me.role) && !perms.includes("hr")) throw new HttpError(403, "เฉพาะ HR / Owner");
  return me;
}
async function ipHash(req: Request) {
  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "x";
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("recruit|" + ip + "|" + SERVICE.slice(-12)));
  return [...new Uint8Array(d)].slice(0, 12).map(b => b.toString(16).padStart(2, "0")).join("");
}

if (!Deno.env.get("RA_TEST")) Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const act = new URL(req.url).searchParams.get("action") || "";
  try {
    if (!sql) throw new HttpError(503, "ระบบยังไม่พร้อม");
    if (act === "form" && req.method === "GET") return reply({ ok: true, ...(await formData()) });
    if (req.method !== "POST") throw new HttpError(405, "Method not allowed");
    const raw = await req.text();
    if (raw.length > 9_000_000) throw new HttpError(413, "ข้อมูลใหญ่เกินไป");
    const b = JSON.parse(raw || "{}");
    if (act === "apply") {
      if (b.website) return reply({ ok: true, no: "-" });                       // ช่องดักบอต: ตอบเหมือนสำเร็จ แต่ไม่บันทึก
      if (!(Number(b.elapsed) >= 8000)) throw new HttpError(400, "กรุณาตรวจข้อมูลอีกครั้งแล้วส่งใหม่");
      const ih = await ipHash(req);
      const [rl] = await sql`select count(*) filter (where created_at > now() - interval '1 hour')::int h, count(*)::int d from public.job_applications where ip_hash = ${ih} and created_at > now() - interval '1 day'`;
      if (rl.h >= 3 || rl.d >= 6) throw new HttpError(429, "ส่งใบสมัครหลายครั้งเกินไป กรุณาลองใหม่ภายหลัง หรือติดต่อร้านโดยตรง");
      const fd = await formData();
      const o = cleanApplication(b, { branches: fd.branches.map(x => x.code), positions: fd.positions });
      const id = "web" + crypto.randomUUID().replace(/-/g, "").slice(0, 13);
      const photo = b.photo ? await upload(`${id}/photo`, b.photo, 2_500_000) : null;
      const resume = b.resume ? await upload(`${id}/resume`, b.resume, 5_000_000) : null;
      await sql.begin(async (tx: any) => {
        await tx`insert into public.job_applications (id, branch, position, data, photo_path, resume_path, consent_version, ip_hash) values (${id}, ${o.branch}, ${o.position}, ${tx.json(o)}, ${photo}, ${resume}, ${CONSENT_VERSION}, ${ih})`;
        await tx`select private.applicant_insert(${tx.json(applicantRow(id, o))})`;
      });
      return reply({ ok: true, no: id.slice(-6).toUpperCase() });
    }
    if (act === "detail") {
      await hrActor(req.headers.get("x-cms-session") || "");
      const [r] = await sql`select id, created_at, branch, position, data, photo_path, resume_path, consent_version, consent_at from public.job_applications where id = ${String(b.id || "")}`;
      if (!r) throw new HttpError(404, "ไม่พบใบสมัครออนไลน์");
      return reply({ ok: true, app: { ...r, photo: await signed(r.photo_path), resume: await signed(r.resume_path), photo_path: undefined, resume_path: undefined } });
    }
    throw new HttpError(400, "ไม่รู้จักคำสั่ง");
  } catch (e) {
    const status = e instanceof HttpError ? e.status : 500;
    if (status === 500) console.error("recruit-api", e);
    return reply({ ok: false, error: status === 500 ? "ระบบขัดข้องชั่วคราว ลองอีกครั้ง" : (e as Error).message }, status);
  }
});
