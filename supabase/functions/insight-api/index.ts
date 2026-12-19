// insight-api — INSIGHT-360 ข่าวประจำวัน (19 ธ.ค. 2569 · เจ้าของร้านอนุมัติ)
// - POST ?action=run&slot=am|pm   (pg_cron · header x-insight-cron) ดึงข่าว → กันซ้ำ → AI สรุป → บันทึกรอบ
// - GET  ?action=day[&day=YYYY-MM-DD]   (Owner · x-cms-session) การ์ดของวัน + วันที่มีข่าว
// - GET  ?action=search&q=…             (Owner) ค้นข่าวเก่า
// - POST {action:"hide", id}            (Owner) ปุ่ม "ไม่เกี่ยว"
// - POST {action:"run"}                 (Owner) สั่งดึงข่าวทันที (ไม่เกิน 1 ครั้ง / 10 นาที)
// - GET  ?action=settings · POST {action:"gemini", key|clear}  (Owner) เชื่อม Gemini (ค้น Google) — กุญแจไม่ส่งกลับหน้าเว็บ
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

/** ลิงก์จริงของข่าว Google News (หน้า Google → batchexecute) · ไม่ได้ = ลิงก์เดิม */
async function realUrl(url: string) {
  const id = L.googleId(url); if (!id) return url;
  const pg = await get("https://news.google.com/rss/articles/" + id, 7000, 400_000);
  const sg = pg.text.match(/data-n-a-sg="([^"]+)"/), ts = pg.text.match(/data-n-a-ts="([^"]+)"/);
  if (!sg || !ts) return url;
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 7000);
  try {
    const r = await fetch("https://news.google.com/_/DotsSplashUi/data/batchexecute", { method: "POST", signal: ctl.signal,
      headers: { "content-type": "application/x-www-form-urlencoded;charset=UTF-8", "user-agent": UA }, body: L.googleDecodeBody(id, ts[1], sg[1]) });
    const u = r.ok ? L.googleDecodeParse(await r.text()) : "";
    return u || url;
  } catch (_) { return url; } finally { clearTimeout(to); }
}
/** ให้ Gemini ค้น Google หาข่าว (ถ้าเจ้าของร้านใส่กุญแจไว้) */
async function geminiNews(notes: any) {
  const [st] = await sql!`select gemini_key, gemini_model from private.insight_settings where id = 1`;
  if (!st || !st.gemini_key) return [];
  let r: any = { ok: false, error: "" };
  for (const m of [st.gemini_model, ...L.GEMINI_MODELS.filter((x: string) => x !== st.gemini_model)]) {   // รุ่นที่ตั้งไว้ใช้ไม่ได้ → ลองรุ่นถัดไป
    r = await geminiCall(st.gemini_key, m, L.geminiPrompt(bkkDay()), true);
    if (r.ok) { notes.gemini_model = m; break; }
  }
  if (!r.ok) { notes.gemini = L.explainGemini(r.error); return []; }
  const items = L.parseGemini(r.data);
  await pool(items.filter((x: any) => L.isRedirect(x.url)), 5, async (x: any) => { const g = await get(x.url, 7000, 20_000); x.url = g.url && !L.isRedirect(g.url) ? g.url : x.url; });
  notes.gemini = items.length;
  return items.filter((x: any) => !L.isRedirect(x.url));
}
async function geminiCall(key: string, model: string, text: string, search: boolean) {
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 60000);
  try {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, { method: "POST", signal: ctl.signal,
      headers: { "content-type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({ contents: [{ role: "user", parts: [{ text }] }], ...(search ? { tools: [{ google_search: {} }] } : {}) }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return { ok: false, error: "Gemini ตอบ " + r.status + ": " + String((j as any)?.error?.message || "").slice(0, 160) };
    return { ok: true, data: j };
  } catch (e) { return { ok: false, error: "Gemini ขัดข้อง: " + String(e).slice(0, 100) }; } finally { clearTimeout(to); }
}

async function pool<T>(list: T[], n: number, fn: (x: T) => Promise<void>) {
  const q = [...list]; await Promise.all(Array.from({ length: n }, async () => { while (q.length) await fn(q.shift() as T); }));
}

async function askAI(input: string, notes: any, rules: string = L.AI_RULES) {
  if (!CF_ACCOUNT_ID || !CF_AI_TOKEN) { notes.ai = "ยังไม่ได้ตั้งค่า AI"; return null; }
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 90000);
  try {
    const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(CF_ACCOUNT_ID)}/ai/v1/responses`, {
      method: "POST", signal: ctl.signal, headers: { authorization: "Bearer " + CF_AI_TOKEN, "content-type": "application/json" },
      body: JSON.stringify({ model: CF_MODEL, input: [{ role: "system", content: rules }, { role: "user", content: input }], reasoning: { effort: "low" }, max_output_tokens: 4000 }),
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
    for (const it of await geminiNews(notes)) got.push({ ...it, query: "Gemini", cat: it.cat || L.guessCategory(it.title, "other") });   // Gemini ค้น Google (ถ้าเชื่อมไว้)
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
      if (mine !== null) {
        const f = fresh[mine]; f.sources.add(it.source); if (!f.image && it.image) f.image = it.image;
        if (L.isGoogle(f.url) && !L.isGoogle(it.url)) { f.googleUrl = f.url; f.url = it.url; }   // ใช้ลิงก์จริงแทนลิงก์ Google
        dupOf.push({ ...it, lead: null, leadObj: f }); continue;
      }
      fresh.push({ ...it, sources: new Set([it.source].filter(Boolean)) });
    }
    fresh.sort((a, b) => (Date.parse(b.published || "") || 0) - (Date.parse(a.published || "") || 0));
    const capped = L.capPerSource(fresh), pick = capped.slice(0, 40);
    const extra = fresh.filter((x) => !pick.includes(x));   // เกินโควตาต่อสำนัก/ต่อรอบ → เก็บแบบซ่อน ไม่ขึ้นการ์ด ไม่กลับมาอีก
    skipped += fresh.length - capped.length;
    // 3) ลิงก์จริงของข่าว Google + รูปปกข่าว (og:image)
    await pool(pick.filter((x) => L.isGoogle(x.url)).slice(0, 30), 6, async (x) => { x.url = await realUrl(x.url); });
    await pool(pick.filter((x) => !x.image && !L.isGoogle(x.url)).slice(0, 30), 6, async (x) => { x.image = await ogImage(x.url); });
    notes.images = pick.filter((x) => x.image).length; notes.google_unresolved = pick.filter((x) => L.isGoogle(x.url)).length;
    // 4) AI จัดหมวด + สรุป (ไม่สำเร็จ = จัดหมวดจากคำในหัวข่าว · ย่อหน้าแรกเป็นสรุป)
    let ai: any = null, model: string | null = null;
    if (pick.length) {
      const input = JSON.stringify(pick.map((x, i) => ({ i, title: x.title, source: x.source, text: x.snippet.slice(0, 280) })));
      const t = await askAI(input, notes); ai = t ? L.parseAi(t, pick.length) : null; if (ai) model = CF_MODEL; else if (t) notes.ai = "แปลงผลไม่ได้: " + t.slice(0, 120);
    }
    const byI = new Map((ai?.items || []).map((x: any) => [x.i, x]));
    // 5) บันทึก
    const ids: number[] = [];
    let added = 0, learned = 0, important = 0;
    // เรียนรู้จากปุ่ม "ไม่เกี่ยว" (60 วัน): หัวข่าวคล้ายข่าวที่เจ้าของซ่อน · สำนักที่ถูกซ่อนบ่อยและไม่เคยถูกเก็บไว้
    const hid = await db`select title_norm, lower(trim(coalesce(source, ''))) src from insight.items where hidden_by = 'owner' and fetched_at > now() - interval '60 days'`;
    const kept = new Set((await db`select distinct lower(trim(coalesce(source, ''))) src from insight.items where not hidden and cluster_of is null and fetched_at > now() - interval '60 days'`).map((r: any) => r.src));
    const cnt = new Map<string, number>(); for (const h of hid) if (h.src) cnt.set(h.src, (cnt.get(h.src) || 0) + 1);
    const blocked = new Set([...cnt].filter(([k, n]) => n >= L.LEARN_SOURCE && !kept.has(k)).map(([k]) => k));
    const hiddenTitles = hid.map((h: any) => h.title_norm);
    for (let i = 0; i < pick.length; i++) {
      const x = pick[i], a: any = byI.get(i) || {};
      const lead = a.same_as != null ? ids[a.same_as] : null;   // AI บอกว่าเป็นเหตุการณ์เดียวกับข่าวก่อนหน้า
      if (lead) { dupOf.push({ ...x, lead }); skipped++; continue; }
      const why = a.relevant === false ? "ai" : L.learnHide(x, hiddenTitles, blocked) ? "learn" : null;
      const hidden = !!why; if (why === "learn") learned++;
      const [row] = await db`insert into insight.items (run_id, url_hash, url, title, title_norm, source, snippet, image_url, published_at, query, category, impact, summary, promo_period, sources, hidden, hidden_by)
        values (${runId}, ${x.hash}, ${x.url}, ${x.title}, ${x.norm}, ${x.source || null}, ${x.snippet || null}, ${x.image || null}, ${x.published}, ${x.query},
          ${a.category || L.guessCategory(x.title, x.cat)}, ${a.impact || null}, ${a.summary || x.snippet.slice(0, 200) || null}, ${a.promo_period || null}, ${[...x.sources]}, ${hidden}, ${why})
        on conflict (url_hash) do nothing returning id`;
      ids[i] = row?.id; x.id = row?.id; if (row && !hidden) added++;
      if (row && !hidden && a.impact === "high" && (a.category || L.guessCategory(x.title, x.cat)) === "amazon") important++;
    }
    for (const x of extra) await db`insert into insight.items (run_id, url_hash, url, title, title_norm, source, published_at, query, category, hidden)
      values (${runId}, ${x.hash}, ${x.url}, ${x.title}, ${x.norm}, ${x.source || null}, ${x.published}, ${x.query}, ${L.guessCategory(x.title, x.cat)}, true) on conflict (url_hash) do nothing`;   // hidden_by ว่าง = เกินโควตา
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
    notes.learned = learned;
    if (important) {   // แจ้งเตือน Owner (หน้าจอล็อกไม่มีหัวข่าว) · พลาดต้องไม่ทำให้รอบล้ม
      const t = L.alertText(important);
      try { await db`select private.cms_notify('owner', ${"insight:" + runId}, 'insight', ${t.title}, ${t.body}, './index.html#insight')`; notes.alert = important; } catch (e) { notes.alert = "แจ้งเตือนไม่สำเร็จ"; }
    }
    await db`update insight.runs set finished_at = now(), fetched = ${got.length}, new_count = ${added}, skipped = ${skipped}, digest = ${digest ? db.json(digest) : null}, hero = ${db.json(hero)}, ai_model = ${model}, notes = ${db.json(notes)} where id = ${runId}`;
    return { run: runId, fetched: got.length, new: added, skipped, ai: !!ai };
  } catch (e) {
    await db`update insight.runs set finished_at = now(), error = ${String((e as Error).message || e).slice(0, 300)} where id = ${runId}`;
    throw e;
  }
}

async function weekly(force = false) {
  const db = sql!, ws = L.weekStart(bkkDay());
  if (!force) { const [w] = await db`select id from insight.weekly where week_start = ${ws}::date and data is not null`; if (w) return { week_start: ws, skipped: true }; }
  const rows = await db`select i.category, i.title, coalesce(i.summary, '') summary, coalesce(i.source, '') source, coalesce(i.promo_period, '') promo from insight.items i join insight.runs r on r.id = i.run_id
    where r.day >= ${ws}::date - 7 and not i.hidden and i.cluster_of is null order by case i.impact when 'high' then 0 when 'mid' then 1 else 2 end limit 80`;
  const notes: any = {};
  const t = rows.length ? await askAI(JSON.stringify(rows.map((r: any) => ({ c: r.category, t: r.title.slice(0, 160), s: r.summary.slice(0, 160), src: r.source, p: r.promo || undefined }))), notes, L.WEEKLY_RULES) : null;
  const data = t ? L.parseWeekly(t) : null;
  await db`insert into insight.weekly (week_start, items, data, ai_model) values (${ws}::date, ${rows.length}, ${data ? db.json(data) : null}, ${data ? CF_MODEL : null})
    on conflict (week_start) do update set created_at = now(), items = excluded.items, data = coalesce(excluded.data, insight.weekly.data), ai_model = coalesce(excluded.ai_model, insight.weekly.ai_model)`;
  return { week_start: ws, items: rows.length, ok: !!data, note: notes.ai || null };
}

const COLS = "id, run_id, url, title, source, sources, snippet, image_url, published_at, fetched_at, category, impact, summary, promo_period";
async function dayView(day: string) {
  const db = sql!;
  const runs = await db`select id, slot, started_at, finished_at, fetched, new_count, skipped, digest, hero, error from insight.runs where day = ${day}::date order by id`;
  const ids = runs.map((r: any) => r.id);
  const items = ids.length ? await db.unsafe(`select ${COLS} from insight.items where run_id = any($1) and cluster_of is null and not hidden order by case impact when 'high' then 0 when 'mid' then 1 else 2 end, published_at desc nulls last`, [ids]) : [];
  const days = await db`select day::text, sum(new_count)::int n from insight.runs where day > ${day}::date - 60 and day <= ${day}::date group by day order by day desc`;
  // ข่าว 7 วันก่อนหน้า (ไม่ใช่ข่าวใหม่) ไว้เติมช่องว่างบนหน้าจอ — หน้าเว็บติดป้าย "ข่าวก่อนหน้า" + วันที่
  const recent = await db.unsafe(`select ${COLS.split(", ").map((c) => "i." + c).join(", ")}, r.day::text as day from insight.items i join insight.runs r on r.id = i.run_id
    where r.day < $1::date and r.day >= $1::date - 7 and i.cluster_of is null and not i.hidden
    order by (i.image_url is null), case i.impact when 'high' then 0 when 'mid' then 1 else 2 end, i.published_at desc nulls last limit 40`, [day]);
  // สรุปประจำสัปดาห์ล่าสุด (ไม่เกิน 13 วัน) + ปฏิทินโปร 30 วัน
  const [wk] = await db`select week_start::text, created_at, items, data from insight.weekly where data is not null and week_start <= ${day}::date and week_start > ${day}::date - 14 order by week_start desc limit 1`;
  const promos = await db.unsafe(`select i.id, i.title, i.url, i.source, i.promo_period, r.day::text as day from insight.items i join insight.runs r on r.id = i.run_id
    where i.category = 'promo' and not i.hidden and i.cluster_of is null and r.day <= $1::date and r.day > $1::date - 30 order by r.day desc, i.id desc limit 20`, [day]);
  return { day, runs, items, days, recent, weekly: wk || null, promos };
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
      if (action === "weekly") return reply({ ok: true, data: await weekly() });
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
      await sql`update insight.items set hidden = true, hidden_by = 'owner' where id = ${id}`; return reply({ ok: true });
    }
    if (action === "weekly" && req.method === "POST") {   // Owner กดสรุปสัปดาห์นี้ใหม่ (ไม่เกิน 1 ครั้ง / ชั่วโมง)
      const [w] = await sql`select created_at > now() - interval '1 hour' as recent from insight.weekly where week_start = ${L.weekStart(bkkDay())}::date`;
      if (w?.recent) throw new HttpError(429, "เพิ่งสรุปไปไม่ถึงชั่วโมง ลองใหม่ภายหลัง");
      return reply({ ok: true, data: await weekly(true) });
    }
    if (action === "settings") {
      const [st] = await sql`select gemini_key is not null as gemini, gemini_model, updated_at, updated_by, last_error, last_ok_at from private.insight_settings where id = 1`;
      const [last] = await sql`select notes->'gemini' as gemini from insight.runs where notes ? 'gemini' order by id desc limit 1`;
      return reply({ ok: true, data: { gemini: !!st?.gemini, model: st?.gemini_model, updated_at: st?.updated_at, updated_by: st?.updated_by, last_error: st?.last_error || null, last_ok_at: st?.last_ok_at || null, last: last?.gemini ?? null } });
    }
    if (action === "gemini" && req.method === "POST") {
      if (body.clear) { await sql`update private.insight_settings set gemini_key = null, last_error = null, updated_at = now(), updated_by = 'owner' where id = 1`; return reply({ ok: true, data: { gemini: false } }); }
      const key = String(body.key || "").trim().replace(/^["']|["']$/g, "");
      if (!L.geminiKeyOk(key)) throw new HttpError(400, "กุญแจไม่ถูกรูปแบบ — คัดลอกมาให้ครบทั้งชุด ไม่มีช่องว่าง");
      let ok = "", err = "";
      for (const m of L.GEMINI_MODELS) {   // ลองทีละรุ่น ใช้รุ่นแรกที่ตอบได้ (ทดสอบแบบค้น Google ด้วย)
        const t = await geminiCall(key, m, "ค้นหาข่าวกาแฟล่าสุด 1 ข่าว ตอบสั้นๆ", true);
        if (t.ok) { ok = m; break; }
        err = L.scrubKey(t.error, key);
        if (/API key not valid|API_KEY_INVALID|PERMISSION_DENIED/i.test(err)) break;   // กุญแจผิด ไม่ต้องลองรุ่นอื่น
      }
      if (!ok) {
        const th = L.explainGemini(err) + " (Google: " + err.slice(0, 120) + ")";
        await sql`update private.insight_settings set last_error = ${th}, updated_at = now() where id = 1`;
        throw new HttpError(400, "ทดสอบกุญแจไม่ผ่าน — " + L.explainGemini(err));
      }
      await sql`update private.insight_settings set gemini_key = ${key}, gemini_model = ${ok}, last_error = null, last_ok_at = now(), updated_at = now(), updated_by = 'owner' where id = 1`;
      return reply({ ok: true, data: { gemini: true, model: ok } });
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
