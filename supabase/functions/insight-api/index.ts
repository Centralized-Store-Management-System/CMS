// insight-api — INSIGHT-360 ข่าวประจำวัน (19 ธ.ค. 2569 · เจ้าของร้านอนุมัติ)
// - POST ?action=run&slot=am|pm   (pg_cron · header x-insight-cron) ดึงข่าว → กันซ้ำ → AI สรุป → บันทึกรอบ
// - GET  ?action=day[&day=YYYY-MM-DD]   (Owner · x-cms-session) การ์ดของวัน + วันที่มีข่าว
// - GET  ?action=search&q=…             (Owner) ค้นข่าวเก่า
// - POST {action:"hide", id}            (Owner) ปุ่ม "ไม่เกี่ยว"
// - POST {action:"run"}                 (Owner) สั่งดึงข่าวทันที (ไม่เกิน 1 ครั้ง / 10 นาที)
// ส่ง AI เฉพาะหัวข่าว/ย่อหน้าแรกของข่าวสาธารณะ ไม่มีข้อมูลร้าน · ข้อมูลอยู่ schema insight (ผ่านฟังก์ชันนี้เท่านั้น)
import postgres from "npm:postgres@3.4.5";
import * as L from "./logic.js";

const DB_URL = Deno.env.get("SUPABASE_DB_URL") || "";
const SUPA = (Deno.env.get("SUPABASE_URL") || "").replace(/\/$/, "");
const BACKOFFICE = SUPA + "/functions/v1/backoffice";
const CF_ACCOUNT_ID = Deno.env.get("CF_ACCOUNT_ID") || "", CF_AI_TOKEN = Deno.env.get("CF_AI_TOKEN") || "";
const CF_MODEL = Deno.env.get("CF_AI_MODEL") || "@cf/openai/gpt-oss-120b";
const sql = DB_URL ? postgres(DB_URL, { max: 3, idle_timeout: 10, connect_timeout: 10 }) : null;
const UA = "Mozilla/5.0 (compatible; INSIGHT-360/1.0)";

class HttpError extends Error { status: number; constructor(s: number, m: string) { super(m); this.status = s; } }
const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type,x-cms-session", "access-control-allow-methods": "GET,POST,OPTIONS" };
const reply = (x: unknown, s = 200) => new Response(JSON.stringify(x), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...CORS } });
const bkkDay = (d = new Date()) => new Date(d.getTime() + 7 * 3600e3).toISOString().slice(0, 10);

async function owner(req: Request) {
  const t = req.headers.get("x-cms-session") || "";
  if (!t || t.length > 4096) throw new HttpError(401, "กรุณาเข้าสู่ระบบใหม่");
  const u = new URL(BACKOFFICE); u.searchParams.set("action", "me"); u.searchParams.set("t", t); u.searchParams.set("callback", "_ins");
  const txt = await (await fetch(u, { cache: "no-store" })).text();
  const m = txt.match(/^[^(]*\(([\s\S]*)\)\s*;?\s*$/);
  let p: any; try { p = JSON.parse(m ? m[1] : txt); } catch (_) { throw new HttpError(401, "กรุณาเข้าสู่ระบบใหม่"); }
  if (!p || p.ok === false) throw new HttpError(401, "กรุณาเข้าสู่ระบบใหม่");
  const d = p.data || p;
  if (d.role !== "owner") throw new HttpError(403, "INSIGHT-360 ใช้ได้เฉพาะ Owner");
}

async function get(url: string, ms = 8000, max = 600_000) {
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(url, { signal: ctl.signal, redirect: "follow", headers: { "user-agent": UA, "accept-language": "th-TH,th;q=0.9" } });
    if (!r.ok || !r.body) return { ok: false, url: r.url, text: "" };
    const rd = r.body.getReader(); const parts: Uint8Array[] = []; let n = 0;
    while (n < max) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; }
    try { rd.cancel(); } catch (_) { /* */ }
    const buf = new Uint8Array(n); let o = 0; for (const p of parts) { buf.set(p.subarray(0, Math.min(p.length, n - o)), o); o += p.length; if (o >= n) break; }
    return { ok: true, url: r.url, text: new TextDecoder().decode(buf) };
  } catch (_) { return { ok: false, url, text: "" }; } finally { clearTimeout(to); }
}
/** รูปปกของข่าว (og:image) — อ่านแค่ส่วนหัวของหน้า */
async function ogImage(url: string) {
  if (/(^|\.)google\.com\//.test(url.replace(/^https?:\/\//, ""))) return "";
  const r = await get(url, 6000, 180_000);
  const m = r.text.match(/<meta[^>]+(?:property|name)=["'](?:og:image|twitter:image)["'][^>]*>/i);
  const c = m && m[0].match(/content=["']([^"']+)["']/i);
  const v = c ? L.decode(c[1]).trim() : "";
  try { return v ? new URL(v, r.url || url).toString().replace(/^http:/, "https:") : ""; } catch (_) { return ""; }
}

async function askAI(input: string, notes: any) {
  if (!CF_ACCOUNT_ID || !CF_AI_TOKEN) { notes.ai = "ยังไม่ได้ตั้งค่า AI"; return null; }
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 90000);
  try {
    const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(CF_ACCOUNT_ID)}/ai/v1/responses`, {
      method: "POST", signal: ctl.signal, headers: { authorization: "Bearer " + CF_AI_TOKEN, "content-type": "application/json" },
      body: JSON.stringify({ model: CF_MODEL, input: [{ role: "system", content: L.AI_RULES }, { role: "user", content: input }], reasoning: { effort: "low" }, max_output_tokens: 4000 }),
    });
    if (!r.ok) { notes.ai = "AI ตอบ " + r.status + ": " + (await r.text()).slice(0, 160); return null; }
    const o = await r.json(); const d = o && o.result && !o.output ? o.result : o;
    if (typeof d.output_text === "string" && d.output_text.trim()) return d.output_text;
    const msgs = (d.output || []).filter((x: any) => x && x.type !== "reasoning");
    return msgs.flatMap((x: any) => (x.content || []).map((c: any) => c.text || "")).join("\n") || (d.choices?.[0]?.message?.content ?? "") || null;
  } catch (e) { notes.ai = "AI ขัดข้อง: " + String(e).slice(0, 120); return null; } finally { clearTimeout(to); }
}

async function run(slot: string) {
  const db = sql!;
  const [{ id: runId }] = await db`insert into insight.runs (slot) values (${["am", "pm", "manual"].includes(slot) ? slot : "manual"}) returning id`;
  try {
    // 1) ดึงข่าวทุกคำค้น ทั้ง Bing News (มีรูป + ลิงก์จริง) และ Google News
    const got: any[] = [], notes: any = { bing: 0, google: 0, bing_fail: 0, google_fail: 0, off_topic: 0, ai: "" };
    await Promise.all(L.QUERIES.flatMap((q: any) => [["bing", L.bingUrl(q.q)], ["google", L.googleUrl(q.q)]].map(async ([kind, url]) => {
      const r = await get(url as string); if (!r.ok) { notes[kind + "_fail"]++; return; }
      for (const it of L.parseRss(r.text, kind as string)) { notes[kind]++; if (L.relevant(it, q)) got.push({ ...it, query: q.q, cat: q.cat }); else notes.off_topic++; }
    })));
    // 2) กันซ้ำ: ลิงก์เคยเห็นแล้ว · ข่าวเก่า · หัวข่าวเรื่องเดียวกัน (ทั้งในรอบนี้และ 14 วันที่ผ่านมา)
    const now = Date.now(), byHash = new Map<string, any>();
    for (const it of got) { if (L.tooOld(it.published, now)) continue; const h = L.normUrl(it.url); if (!byHash.has(h)) byHash.set(h, { ...it, hash: h, norm: L.normTitle(it.title) }); }
    const hashes = [...byHash.keys()];
    const seen = new Set(hashes.length ? (await db`select url_hash from insight.items where url_hash = any(${hashes})`).map((r: any) => r.url_hash) : []);
    const recent: any[] = await db`select id, title_norm from insight.items where cluster_of is null and fetched_at > now() - interval '14 days'`;
    const fresh: any[] = [], dupOf: any[] = [];
    let skipped = got.length - byHash.size;
    for (const it of byHash.values()) {
      if (seen.has(it.hash)) { skipped++; continue; }
      const old = L.findCluster(it.norm, recent);
      if (old) { dupOf.push({ ...it, lead: old }); skipped++; continue; }
      const mine = L.findCluster(it.norm, fresh.map((f, i) => ({ id: i, title_norm: f.norm })));
      if (mine !== null) { fresh[mine].sources.add(it.source); if (!fresh[mine].image && it.image) fresh[mine].image = it.image; dupOf.push({ ...it, lead: null, leadObj: fresh[mine] }); continue; }
      fresh.push({ ...it, sources: new Set([it.source].filter(Boolean)) });
    }
    fresh.sort((a, b) => (Date.parse(b.published || "") || 0) - (Date.parse(a.published || "") || 0));
    const pick = fresh.slice(0, 40);
    // 3) รูปปกข่าวที่ยังไม่มีรูป (สูงสุด 12 ข่าว)
    await Promise.all(pick.filter((x) => !x.image).slice(0, 12).map(async (x) => { x.image = await ogImage(x.url); }));
    // 4) AI จัดหมวด + สรุป (ไม่สำเร็จ = จัดหมวดจากคำในหัวข่าว · ย่อหน้าแรกเป็นสรุป)
    let ai: any = null, model: string | null = null;
    if (pick.length) {
      const input = JSON.stringify(pick.map((x, i) => ({ i, title: x.title, source: x.source, text: x.snippet.slice(0, 280) })));
      const t = await askAI(input, notes); ai = t ? L.parseAi(t, pick.length) : null; if (ai) model = CF_MODEL; else if (t) notes.ai = "แปลงผลไม่ได้: " + t.slice(0, 120);
    }
    const byI = new Map((ai?.items || []).map((x: any) => [x.i, x]));
    // 5) บันทึก
    const ids: number[] = [];
    let added = 0;
    for (let i = 0; i < pick.length; i++) {
      const x = pick[i], a: any = byI.get(i) || {};
      const hidden = a.relevant === false;
      const [row] = await db`insert into insight.items (run_id, url_hash, url, title, title_norm, source, snippet, image_url, published_at, query, category, impact, summary, promo_period, sources, hidden)
        values (${runId}, ${x.hash}, ${x.url}, ${x.title}, ${x.norm}, ${x.source || null}, ${x.snippet || null}, ${x.image || null}, ${x.published}, ${x.query},
          ${a.category || L.guessCategory(x.title, x.cat)}, ${a.impact || null}, ${a.summary || x.snippet.slice(0, 200) || null}, ${a.promo_period || null}, ${[...x.sources]}, ${hidden})
        on conflict (url_hash) do nothing returning id`;
      ids[i] = row?.id; x.id = row?.id; if (row && !hidden) added++;
    }
    for (const d of dupOf) {
      const lead = d.lead ?? d.leadObj?.id; if (!lead) continue;
      await db`insert into insight.items (run_id, url_hash, url, title, title_norm, source, published_at, query, category, cluster_of, hidden)
        values (${runId}, ${d.hash}, ${d.url}, ${d.title}, ${d.norm}, ${d.source || null}, ${d.published}, ${d.query}, ${L.guessCategory(d.title, d.cat)}, ${lead}, true) on conflict (url_hash) do nothing`;
      if (d.source) await db`update insight.items set sources = array_append(sources, ${d.source}) where id = ${lead} and not (${d.source} = any(sources))`;
    }
    const shown = pick.map((x, i) => ({ id: ids[i], image_url: x.image, category: (byI.get(i) as any)?.category || L.guessCategory(x.title, x.cat) })).filter((x) => x.id);
    const day = bkkDay();
    const hero = L.pickHero(day, shown);
    const digest = ai && (ai.summary.length || ai.todo.length) ? { summary: ai.summary, todo: ai.todo } : null;
    await db`update insight.runs set finished_at = now(), fetched = ${got.length}, new_count = ${added}, skipped = ${skipped}, digest = ${digest ? db.json(digest) : null}, hero = ${db.json(hero)}, ai_model = ${model}, notes = ${db.json(notes)} where id = ${runId}`;
    return { run: runId, fetched: got.length, new: added, skipped, ai: !!ai };
  } catch (e) {
    await db`update insight.runs set finished_at = now(), error = ${String((e as Error).message || e).slice(0, 300)} where id = ${runId}`;
    throw e;
  }
}

const COLS = "id, run_id, url, title, source, sources, snippet, image_url, published_at, fetched_at, category, impact, summary, promo_period";
async function dayView(day: string) {
  const db = sql!;
  const runs = await db`select id, slot, started_at, finished_at, fetched, new_count, skipped, digest, hero, error from insight.runs where day = ${day}::date order by id`;
  const ids = runs.map((r: any) => r.id);
  const items = ids.length ? await db.unsafe(`select ${COLS} from insight.items where run_id = any($1) and cluster_of is null and not hidden order by case impact when 'high' then 0 when 'mid' then 1 else 2 end, published_at desc nulls last`, [ids]) : [];
  const days = await db`select day::text, sum(new_count)::int n from insight.runs where day > ${day}::date - 60 and day <= ${day}::date group by day order by day desc`;
  return { day, runs, items, days };
}
async function search(q: string) {
  const s = q.trim().slice(0, 80); if (s.length < 2) throw new HttpError(400, "พิมพ์อย่างน้อย 2 ตัวอักษร");
  return { items: await sql!.unsafe(`select ${COLS} from insight.items where cluster_of is null and not hidden and (title ilike $1 or summary ilike $1) order by fetched_at desc limit 60`, ["%" + s.replace(/[%_\\]/g, "\\$&") + "%"]) };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  try {
    if (!sql) throw new HttpError(503, "ยังไม่ได้ตั้งค่าฐานข้อมูล");
    const url = new URL(req.url);
    const body = req.method === "POST" ? await req.json().catch(() => ({})) : {};
    const action = String(url.searchParams.get("action") || body.action || "");
    const cron = req.headers.get("x-insight-cron");
    if (cron) {
      const [k] = await sql`select key from private.insight_cron where id = 1`;
      if (!k || cron !== k.key) throw new HttpError(401, "กุญแจไม่ถูกต้อง");
      if (action === "run") return reply({ ok: true, data: await run(url.searchParams.get("slot") || "am") });
      throw new HttpError(400, "ไม่รู้จักคำสั่ง");
    }
    await owner(req);
    if (action === "day") {
      const d = url.searchParams.get("day") || bkkDay();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) throw new HttpError(400, "วันที่ไม่ถูกต้อง");
      return reply({ ok: true, data: await dayView(d) });
    }
    if (action === "search") return reply({ ok: true, data: await search(url.searchParams.get("q") || "") });
    if (action === "hide" && req.method === "POST") {
      const id = Number(body.id); if (!Number.isInteger(id) || id <= 0) throw new HttpError(400, "ไม่พบข่าว");
      await sql`update insight.items set hidden = true where id = ${id}`; return reply({ ok: true });
    }
    if (action === "run" && req.method === "POST") {
      const [r] = await sql`select count(*)::int n from insight.runs where started_at > now() - interval '10 minutes'`;
      if (r.n) throw new HttpError(429, "เพิ่งดึงข่าวไป รอสัก 10 นาทีแล้วลองใหม่");
      return reply({ ok: true, data: await run("manual") });
    }
    throw new HttpError(400, "ไม่รู้จักคำสั่ง");
  } catch (e) {
    const s = e instanceof HttpError ? e.status : 500;
    if (s === 500) console.error("insight-api", e);
    return reply({ ok: false, error: e instanceof HttpError ? e.message : "เกิดข้อผิดพลาด ลองใหม่อีกครั้ง" }, s);
  }
});
