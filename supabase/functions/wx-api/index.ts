// wx-api — อากาศ + คำทักทายของหน้าเข้าสู่ระบบ (Owner App › Theme › Weather Effects · 20 ธ.ค. 2569 · เจ้าของร้าน)
// - GET  ?action=now&region=south          สาธารณะ → { wx: {kind,cond,t,temp,at,region}|null, greet: {slot:[ข้อความ]}, day }
// - GET  ?action=here&lat=..&lon=..        สาธารณะ → อากาศตรงที่เครื่องอยู่ (ปัดพิกัด ~10 กม. · ไม่บันทึกว่าใครอยู่ไหน)
// - POST ?action=tick                      pg_cron ทุก 30 นาที (header x-wx-cron) → ดึงอากาศ + ให้ AI แต่งคำทักทายช่วงนี้/ช่วงถัดไป (ถ้ายังไม่มี)
// - GET  ?action=admin                     Owner → คำทักทายวันนี้ · คำที่ลบ · สถานะการเชื่อมต่อ
// - POST {action:"ban", text}              Owner → ลบคำนี้ + ไม่ใช้อีก
// - POST {action:"regen", slot}            Owner → แต่งช่วงนี้ใหม่ (ไม่เกิน 1 ครั้ง / 5 นาที)
// อากาศจากกรมอุตุนิยมวิทยา (secret TMD_TOKEN · ไม่ตั้ง = ไม่มีอากาศจริง หน้าเว็บใช้เทศกาล/ฤดูกาล) · AI = Cloudflare (CF_ACCOUNT_ID / CF_AI_TOKEN)
// ข้อมูลอยู่ public.login_wx (ผ่านฟังก์ชันนี้เท่านั้น) · ส่ง AI เฉพาะ ช่วงเวลา/อากาศ/วัน/เทศกาล — ไม่มีชื่อพนักงานหรือข้อมูลร้าน
import postgres from "npm:postgres@3.4.5";
import * as L from "./logic.js";

const DB_URL = Deno.env.get("SUPABASE_DB_URL") || "";
const SUPA = (Deno.env.get("SUPABASE_URL") || "").replace(/\/$/, "");
const TMD_TOKEN = Deno.env.get("TMD_TOKEN") || "";
const CF_ACCOUNT_ID = Deno.env.get("CF_ACCOUNT_ID") || "", CF_AI_TOKEN = Deno.env.get("CF_AI_TOKEN") || "";
const CF_MODEL = Deno.env.get("CF_AI_MODEL") || "@cf/openai/gpt-oss-120b";
const sql = DB_URL ? postgres(DB_URL, { max: 3, idle_timeout: 10, connect_timeout: 10 }) : null;

class HttpError extends Error { status: number; constructor(s: number, m: string) { super(m); this.status = s; } }
const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type,x-cms-session", "access-control-allow-methods": "GET,POST,OPTIONS", "access-control-max-age": "600" };
const reply = (x: unknown, s = 200, cache = "no-store") => new Response(JSON.stringify(x), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": cache, ...CORS } });

async function getKv(k: string) { const r = await sql!`select v, at from public.login_wx where k = ${k}`; return r[0] || null; }
async function setKv(k: string, v: unknown) { await sql!`insert into public.login_wx (k, v, at) values (${k}, ${sql!.json(v as any)}, now()) on conflict (k) do update set v = excluded.v, at = now()`; }

function parseJsonp(t: string) { const s = t.trim(); try { return JSON.parse(s); } catch (_) { /* */ } const a = s.indexOf("("), b = s.lastIndexOf(")"); try { return JSON.parse(s.slice(a + 1, b)); } catch (_) { throw new HttpError(401, "กรุณาเข้าสู่ระบบ Owner ใหม่"); } }
async function requireOwner(req: Request) {
  const t = req.headers.get("x-cms-session") || "";
  if (!t || t.length > 4096) throw new HttpError(401, "กรุณาเข้าสู่ระบบ Owner ใหม่");
  const u = new URL(SUPA + "/functions/v1/backoffice"); u.searchParams.set("action", "bootstrap"); u.searchParams.set("t", t); u.searchParams.set("callback", "_wx"); u.searchParams.set("_", String(Date.now()));
  const r = await fetch(u, { cache: "no-store" });
  if (!r.ok) throw new HttpError(401, "Session หมดอายุ กรุณาเข้าสู่ระบบ Owner ใหม่");
  const p = parseJsonp(await r.text()); const boot = p.data || p;
  if (!boot.me || boot.me.role !== "owner") throw new HttpError(403, "เฉพาะ Owner เท่านั้น");
}

/** อากาศของ 1 จุด (กรมอุตุฯ) */
async function tmdPoint(lat: number, lon: number, day: string, hour: number) {
  if (!TMD_TOKEN) return null;
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 8000);
  try {
    const r = await fetch(L.tmdUrl(lat, lon, day, hour), { signal: ctl.signal, headers: { accept: "application/json", authorization: "Bearer " + TMD_TOKEN } });
    if (!r.ok) return { err: "กรมอุตุฯ ตอบ " + r.status };
    return L.parseTmd(await r.json());
  } catch (e) { return { err: "กรมอุตุฯ ขัดข้อง: " + String(e).slice(0, 80) }; } finally { clearTimeout(to); }
}
async function regionWx(region: string) {
  const R = (L.REGIONS as any)[region]; if (!R) return null;
  const t = L.bkk(), got: any[] = [];
  let err = "";
  for (const [a, b] of R.pts) { const x: any = await tmdPoint(a, b, t.day, t.hour); if (x && x.err) err = x.err; else if (x) got.push(x); }
  if (!got.length) return err ? { err } : null;
  const kinds = got.map((g) => L.kindOf(g.cond, g.tc, t.hour)), kind = L.mergeKinds(kinds);
  const lead = got[kinds.indexOf(kind)] || got[0];
  const temps = got.map((g) => g.tc).filter((x) => x != null);
  return { kind, cond: lead.cond, t: (L.COND_TH as any)[lead.cond] || "", temp: temps.length ? Math.round(temps.reduce((s, x) => s + x, 0) / temps.length) : null, region, name: R.name, at: new Date().toISOString() };
}

async function askAI(input: string) {
  if (!CF_ACCOUNT_ID || !CF_AI_TOKEN) return { err: "ยังไม่ได้ตั้งค่า AI" };
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 60000);
  try {
    const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(CF_ACCOUNT_ID)}/ai/v1/responses`, {
      method: "POST", signal: ctl.signal, headers: { authorization: "Bearer " + CF_AI_TOKEN, "content-type": "application/json" },
      body: JSON.stringify({ model: CF_MODEL, input: [{ role: "system", content: L.AI_RULES }, { role: "user", content: input }], reasoning: { effort: "low" }, max_output_tokens: 1500 }),
    });
    if (!r.ok) return { err: "AI ตอบ " + r.status };
    const o = await r.json(); const d = o && o.result && !o.output ? o.result : o;
    if (typeof d.output_text === "string" && d.output_text.trim()) return { text: d.output_text };
    const msgs = (d.output || []).filter((x: any) => x && x.type !== "reasoning");
    return { text: msgs.flatMap((x: any) => (x.content || []).map((c: any) => c.text || "")).join("\n") || (d.choices?.[0]?.message?.content ?? "") };
  } catch (e) { return { err: "AI ขัดข้อง: " + String(e).slice(0, 80) }; } finally { clearTimeout(to); }
}

async function settings() {
  try { const r = await sql!`select config from public.theme_settings where key = 'login_weather'`; return (r[0] && r[0].config) || {}; } catch (_) { return {}; }
}
async function banList(): Promise<string[]> { const r = await getKv("ban"); return Array.isArray(r?.v) ? r!.v : []; }

/** แต่งคำทักทายของช่วงหนึ่ง (บันทึกใน greet:<วัน>) */
async function compose(day: string, slot: string, kind: string, fest: string, dow: number, regionName: string, force = false) {
  const key = "greet:" + day, cur = (await getKv(key))?.v || { slots: {} };
  if (!force && cur.slots?.[slot]?.lines?.length) return { skipped: true };
  const ai: any = await askAI(L.aiPrompt({ slot, kind, fest, dow, region: regionName }));
  if (ai.err) { await setKv("status:ai", { err: ai.err, at: new Date().toISOString() }); return { err: ai.err }; }
  const lines = L.parseLines(ai.text, await banList());
  if (lines.length < 2) { await setKv("status:ai", { err: "AI แต่งไม่ผ่านการตรวจ", at: new Date().toISOString() }); return { err: "AI แต่งไม่ผ่านการตรวจ" }; }
  const fresh = (await getKv(key))?.v || { slots: {} };
  fresh.slots = fresh.slots || {}; fresh.slots[slot] = { kind, fest, lines, at: new Date().toISOString() };
  await setKv(key, fresh); await setKv("status:ai", { ok: true, at: new Date().toISOString() });
  return { lines };
}

async function tick() {
  const cfg: any = await settings();
  const region = (L.REGIONS as any)[cfg.region] ? cfg.region : "south";
  const notes: any = { region };
  // 1) อากาศของพื้นที่ที่ Owner เลือก
  let wx: any = null;
  if (TMD_TOKEN) {
    wx = await regionWx(region);
    if (wx && !wx.err) await setKv("wx:" + region, wx);
    await setKv("status:tmd", wx && wx.err ? { err: wx.err, at: new Date().toISOString() } : { ok: !!wx, at: new Date().toISOString() });
    notes.wx = wx && (wx.err || wx.kind);
  } else notes.wx = "ยังไม่ได้ตั้งรหัสกรมอุตุฯ";
  if (!wx || wx.err) { const old = await getKv("wx:" + region); if (old && Date.now() - new Date(old.at).getTime() < 3 * 3600e3) wx = old.v; else wx = null; }
  // 2) คำทักทายช่วงนี้ + ช่วงถัดไป (ถ้ายังไม่มี)
  if (cfg.ai !== false) {
    const t = L.bkk(), fest = L.festOf(t.y, t.m, t.d);
    const now = L.slotOf(t.hour), next = L.SLOTS[(L.SLOTS.indexOf(now) + 1) % L.SLOTS.length];
    const kindNow = wx?.kind || "", name = (L.REGIONS as any)[region].name;
    notes.greet = await compose(t.day, now, kindNow, fest, t.dow, name);
    if (next !== "morning") notes.next = await compose(t.day, next, kindNow, fest, t.dow, name);   // ช่วงเช้าของวันพรุ่งนี้แต่งตอนเช้า
  }
  await sql!`delete from public.login_wx where (k like 'here:%' and at < now() - interval '1 day') or (k like 'greet:%' and at < now() - interval '3 days')`;
  return notes;
}

async function now(region: string) {
  const r = (L.REGIONS as any)[region] ? region : "south";
  const t = L.bkk();
  const [w, g] = await Promise.all([getKv("wx:" + r), getKv("greet:" + t.day)]);
  const wx = w && Date.now() - new Date(w.at).getTime() < 3 * 3600e3 ? w.v : null;   // เก่ากว่า 3 ชม. = ไม่แสดง (ใช้เทศกาล/ฤดูกาลแทน)
  const greet: Record<string, string[]> = {};
  for (const s of L.SLOTS) { const x = g?.v?.slots?.[s]; if (x?.lines?.length) greet[s] = x.lines; }
  return { ok: true, day: t.day, wx, greet };
}

async function here(lat: unknown, lon: unknown) {
  const c = L.roundCoord(lat, lon); if (!c) throw new HttpError(400, "ตำแหน่งอยู่นอกประเทศไทย");
  if (!TMD_TOKEN) throw new HttpError(503, "ยังไม่ได้เชื่อมข้อมูลอากาศ");
  const key = "here:" + c[0] + "," + c[1], old = await getKv(key);
  if (old && Date.now() - new Date(old.at).getTime() < 30 * 60e3) return { ok: true, wx: old.v };
  const t = L.bkk(), x: any = await tmdPoint(c[0], c[1], t.day, t.hour);
  if (!x || x.err) throw new HttpError(502, "ดึงอากาศไม่สำเร็จ ลองใหม่ภายหลัง");
  const wx = { kind: L.kindOf(x.cond, x.tc, t.hour), cond: x.cond, t: (L.COND_TH as any)[x.cond] || "", temp: x.tc, at: new Date().toISOString() };
  await setKv(key, wx);
  return { ok: true, wx };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  try {
    if (!sql) throw new HttpError(500, "ยังไม่ได้ตั้งค่าฐานข้อมูล");
    const u = new URL(req.url), action = u.searchParams.get("action") || "";
    if (req.method === "GET" && action === "now") return reply(await now(u.searchParams.get("region") || "south"), 200, "public, max-age=120");
    if (req.method === "GET" && action === "here") return reply(await here(u.searchParams.get("lat"), u.searchParams.get("lon")), 200, "public, max-age=600");
    if (req.method === "POST" && action === "tick") {
      const key = req.headers.get("x-wx-cron") || "";
      const r = await sql`select key from private.wx_cron where id = 1`;
      if (!key || !r[0] || key !== r[0].key) throw new HttpError(403, "ไม่อนุญาต");
      return reply({ ok: true, notes: await tick() });
    }
    if (req.method === "GET" && action === "admin") {
      await requireOwner(req);
      const t = L.bkk(), cfg: any = await settings(), region = (L.REGIONS as any)[cfg.region] ? cfg.region : "south";
      const [g, w, ban, sa, st] = await Promise.all([getKv("greet:" + t.day), getKv("wx:" + region), banList(), getKv("status:ai"), getKv("status:tmd")]);
      return reply({ ok: true, day: t.day, slot: L.slotOf(t.hour), slots: g?.v?.slots || {}, wx: w ? { ...w.v, at: w.at } : null, ban,
        status: { tmd: !!TMD_TOKEN, ai: !!(CF_ACCOUNT_ID && CF_AI_TOKEN), aiLast: sa?.v || null, tmdLast: st?.v || null } });
    }
    if (req.method === "POST") {
      const body = await req.json().catch(() => ({}));
      await requireOwner(req);
      if (body.action === "ban") {
        const text = String(body.text || "").replace(/\s+/g, " ").trim().slice(0, 80);
        if (!text) throw new HttpError(400, "ไม่มีข้อความ");
        const ban = await banList(); if (!ban.includes(text)) ban.unshift(text);
        await setKv("ban", ban.slice(0, 300));
        for (const row of await sql`select k, v from public.login_wx where k like 'greet:%'`) {
          let changed = false; for (const s of Object.keys(row.v?.slots || {})) { const L0 = row.v.slots[s].lines || []; const L1 = L0.filter((x: string) => x !== text); if (L1.length !== L0.length) { row.v.slots[s].lines = L1; changed = true; } }
          if (changed) await setKv(row.k, row.v);
        }
        return reply({ ok: true, notice: "ลบคำนี้แล้ว จะไม่ใช้อีก" });
      }
      if (body.action === "regen") {
        const last = await getKv("status:regen");
        if (last && Date.now() - new Date(last.at).getTime() < 5 * 60e3) throw new HttpError(429, "เพิ่งแต่งใหม่ไป รออีกสักครู่");
        await setKv("status:regen", { at: new Date().toISOString() });
        const t = L.bkk(), slot = L.SLOTS.includes(body.slot) ? body.slot : L.slotOf(t.hour);
        const cfg: any = await settings(), region = (L.REGIONS as any)[cfg.region] ? cfg.region : "south";
        const w = await getKv("wx:" + region);
        const r: any = await compose(t.day, slot, w?.v?.kind || "", L.festOf(t.y, t.m, t.d), t.dow, (L.REGIONS as any)[region].name, true);
        if (r.err) throw new HttpError(502, r.err);
        return reply({ ok: true, lines: r.lines, notice: "แต่งคำทักทายใหม่แล้ว" });
      }
    }
    throw new HttpError(400, "ไม่รู้จักคำสั่ง");
  } catch (e) {
    const s = e instanceof HttpError ? e.status : 500;
    return reply({ ok: false, error: e instanceof HttpError ? e.message : "เซิร์ฟเวอร์ขัดข้อง" }, s);
  }
});
