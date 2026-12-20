// ภาพของ Theme ที่ Owner อัปโหลด (20 ธ.ค. 2569 · Mascot 20 แบบ) → Storage bucket theme-assets (public read · เขียนผ่านฟังก์ชันนี้เท่านั้น)
// อัปโหลด: ตรวจชนิดจากไบต์จริง (GIF / WebP / PNG ไม่เชื่อนามสกุล) · ≤ 3 MB · ชื่อไฟล์ = รหัส-ท่า-แฮช (เปลี่ยนภาพ = ลิงก์ใหม่ ไม่ติดแคชเก่า)
// เก็บกวาด: หลังบันทึกค่า ลบไฟล์ใน mascot/ ที่ค่าไม่ใช้แล้วและเก่ากว่า 6 ชม. (ไฟล์ที่เพิ่งอัปโหลดรอบันทึกไม่ถูกลบ)
import { ASSET_BASE, ID_RE, usedFiles } from "./login-mascot.js";
import { ASSET_BASE as UNLOCK_BASE, DEVICES, UP_ID_RE, usedFiles as unlockUsed } from "./unlock-screen.js";   // วอลเปเปอร์หน้าปลดล็อก (20 ธ.ค. 2569)

const SUPABASE_URL = (Deno.env.get("SUPABASE_URL") || "").replace(/\/$/, "");
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const BUCKET = "theme-assets";
export const MAX_BYTES = 3 * 1024 * 1024;

export class AssetError extends Error { status: number; constructor(status: number, m: string) { super(m); this.status = status; } }
const auth = () => ({ authorization: "Bearer " + SERVICE, apikey: SERVICE });

export function sniff(b: Uint8Array): { ext: string; type: string } | null {
  const s = (i: number, n: number) => String.fromCharCode(...b.slice(i, i + n));
  if (b.length > 12 && (s(0, 6) === "GIF89a" || s(0, 6) === "GIF87a")) return { ext: "gif", type: "image/gif" };
  if (b.length > 12 && s(0, 4) === "RIFF" && s(8, 4) === "WEBP") return { ext: "webp", type: "image/webp" };
  if (b.length > 8 && b[0] === 0x89 && s(1, 3) === "PNG") return { ext: "png", type: "image/png" };
  if (b.length > 4 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { ext: "jpg", type: "image/jpeg" };   // วอลเปเปอร์เท่านั้น (Mascot ไม่รับ)
  return null;
}
function b64(data: string): Uint8Array {
  const t = String(data || "").replace(/^data:[^,]*,/, "");
  if (t.length > Math.ceil(MAX_BYTES * 4 / 3) + 8) throw new AssetError(413, "ไฟล์ใหญ่เกิน 3 MB");
  try { const bin = atob(t); const out = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i); return out; }
  catch (_) { throw new AssetError(400, "อ่านไฟล์ไม่ได้"); }
}
export async function uploadMascot(body: Record<string, unknown>) {
  if (!SERVICE || !SUPABASE_URL) throw new AssetError(503, "ที่เก็บภาพยังไม่พร้อม");
  const id = String(body.id || ""), pose = String(body.pose || "");
  if (!ID_RE.test(id)) throw new AssetError(400, "รหัส Mascot ไม่ถูกต้อง");
  if (pose !== "idle" && pose !== "cheer") throw new AssetError(400, "ท่าไม่ถูกต้อง");
  const bytes = b64(String(body.data || ""));
  if (!bytes.length) throw new AssetError(400, "ไม่มีไฟล์");
  if (bytes.length > MAX_BYTES) throw new AssetError(413, "ไฟล์ใหญ่เกิน 3 MB");
  const kind = sniff(bytes);
  if (!kind || kind.ext === "jpg") throw new AssetError(415, "รองรับเฉพาะ GIF / WebP / PNG");
  const hash = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))).map((x) => x.toString(16).padStart(2, "0")).join("").slice(0, 12);
  const file = `${id}-${pose}-${hash}.${kind.ext}`;
  const r = await fetch(`${SUPABASE_URL}/storage/v1/object/${BUCKET}/mascot/${file}`, { method: "POST", headers: { ...auth(), "content-type": kind.type, "x-upsert": "true", "cache-control": "31536000" }, body: bytes });
  if (!r.ok) { console.error("theme-api upload", r.status, (await r.text()).slice(0, 200)); throw new AssetError(502, "อัปโหลดไม่สำเร็จ ลองใหม่อีกครั้ง"); }
  return { url: ASSET_BASE + file, type: kind.type, bytes: bytes.length };
}
/** วอลเปเปอร์หน้าปลดล็อก (Owner App › Theme › Unlock Screen): id = ชุดรูป · pose = อุปกรณ์ · JPG / PNG / WebP ≤ 3 MB (หน้าเว็บย่อ/ครอปให้ก่อน) */
export async function uploadUnlock(body: Record<string, unknown>) {
  if (!SERVICE || !SUPABASE_URL) throw new AssetError(503, "ที่เก็บภาพยังไม่พร้อม");
  const id = String(body.id || ""), pose = String(body.pose || "");
  if (!UP_ID_RE.test(id)) throw new AssetError(400, "รหัสชุดรูปไม่ถูกต้อง");
  if (!DEVICES.includes(pose)) throw new AssetError(400, "อุปกรณ์ไม่ถูกต้อง");
  const bytes = b64(String(body.data || ""));
  if (!bytes.length) throw new AssetError(400, "ไม่มีไฟล์");
  if (bytes.length > MAX_BYTES) throw new AssetError(413, "ไฟล์ใหญ่เกิน 3 MB");
  const kind = sniff(bytes);
  if (!kind || kind.ext === "gif") throw new AssetError(415, "รองรับเฉพาะ JPG / PNG / WebP");
  const hash = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))).map((x) => x.toString(16).padStart(2, "0")).join("").slice(0, 12);
  const file = `${id}-${pose}-${hash}.${kind.ext}`;
  const r = await fetch(`${SUPABASE_URL}/storage/v1/object/${BUCKET}/unlock/${file}`, { method: "POST", headers: { ...auth(), "content-type": kind.type, "x-upsert": "true", "cache-control": "31536000" }, body: bytes });
  if (!r.ok) { console.error("theme-api upload unlock", r.status, (await r.text()).slice(0, 200)); throw new AssetError(502, "อัปโหลดไม่สำเร็จ ลองใหม่อีกครั้ง"); }
  return { url: UNLOCK_BASE + file, type: kind.type, bytes: bytes.length };
}
export async function sweepUnlock(config: unknown) { return sweepFolder("unlock/", unlockUsed(config)); }
export async function sweepMascot(config: unknown) { return sweepFolder("mascot/", usedFiles(config)); }
async function sweepFolder(prefix: string, keep: Set<string>) {
  if (!SERVICE || !SUPABASE_URL) return 0;
  try {
    const r = await fetch(`${SUPABASE_URL}/storage/v1/object/list/${BUCKET}`, { method: "POST", headers: { ...auth(), "content-type": "application/json" }, body: JSON.stringify({ prefix, limit: 1000 }) });
    if (!r.ok) return 0;
    const list = (await r.json()) as Array<{ name: string; created_at?: string }>;
    const old = Date.now() - 6 * 3600e3;
    const drop = list.filter((o) => o.name && !keep.has(o.name) && (!o.created_at || Date.parse(o.created_at) < old)).map((o) => prefix + o.name);
    if (!drop.length) return 0;
    await fetch(`${SUPABASE_URL}/storage/v1/object/${BUCKET}`, { method: "DELETE", headers: { ...auth(), "content-type": "application/json" }, body: JSON.stringify({ prefixes: drop }) });
    return drop.length;
  } catch (e) { console.error("theme-api sweep", e); return 0; }
}
