// Edge Function "backoffice": แทน Apps Script Web App ทั้งหมด (ที่อยู่ใหม่แทน .../exec)
// - GET ?action=...&callback=fn  → JSONP เหมือนเดิม (หน้าเว็บเปลี่ยนแค่ที่อยู่ API)
// - POST (หน้าเว็บ / LINE webhook / ฟอร์มหน้า LINE) → doPost เดิม
// - หน้า HTML (ยืนยันจากการ์ด LINE) → ส่งเป็น JSON ให้ line.html บน GitHub Pages แสดง (Supabase ไม่ให้ส่ง HTML ตรง)
// - ?__cron=1 (จาก pg_cron ทุกนาที) → รันงานตั้งเวลาเหมือน ScriptApp triggers
// สำเนาใน repo ตั้งแต่ 10 ธ.ค. 2569 (เดิม deploy ตรง v15) · deploy = import บรรทัดเดียวผ่าน jsDelivr ปัก commit SHA (เหมือนฟังก์ชันอื่น) · server/*.js ปัก commit ล่าสุดที่แก้ server/ (11 ธ.ค. 2569: 60c04ae)
// ความปลอดภัยรอบ 1 (10 ธ.ค. 2569):
//   · LINE webhook ตรวจลายเซ็น x-line-signature ด้วย LINE_CHANNEL_SECRETS (Edge Function secret · คั่น , ได้หลาย OA) — ผิด = ปฏิเสธ + บันทึก
//     ยังไม่ตั้ง secret = ทำงานเหมือนเดิม แต่บันทึกว่า "ยังไม่ตรวจ" ให้ IT Monitor เตือน
//   · เข้าระบบ (action=login) ผิด → บันทึก public.security_login_fails (เก็บแค่ hash เครือข่าย) · ผิด ≥ 20 ครั้ง/15 นาที จากเครือข่ายเดียว = บล็อกชั่วคราว
import postgres from 'npm:postgres@3.4.5';
import { compileGas, createRuntime, gasEvent } from 'https://cdn.jsdelivr.net/gh/centralized-store-management-system/cms@60c04ae23450fa8508491ca403e2c8f8b988d9b6/server/runtime.js';
import { pgStore } from 'https://cdn.jsdelivr.net/gh/centralized-store-management-system/cms@60c04ae23450fa8508491ca403e2c8f8b988d9b6/server/store-pg.js';
import { orderLink } from 'https://cdn.jsdelivr.net/gh/centralized-store-management-system/cms@60c04ae23450fa8508491ca403e2c8f8b988d9b6/server/order-link.js';
import { gunzipSync } from 'node:zlib';
import { Buffer } from 'node:buffer';
import { createDecipheriv } from 'node:crypto';
import { lineSigOk, parseSecrets, ipHash as ipHashOf, loginFailed, LOGIN_BLOCK } from './security.ts';
import { directorDeny } from './director-guard.ts';
import { ownerNameLine } from './owner-name-line.ts';
import { GAS_OVERLAY, GAS_OVERLAY_HR_CODE, GAS_OVERLAY_UNAME } from './gas-overlay.ts';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const FUNCTION_URL = SUPABASE_URL + '/functions/v1/backoffice';
const PAGE_URL = Deno.env.get('BO_PAGE_URL') || 'https://centralized-store-management-system.github.io/CMS/line.html';
const store = pgStore({
  postgres,
  dbUrl: Deno.env.get('SUPABASE_DB_URL')!,
  supabaseUrl: SUPABASE_URL,
  serviceKey: Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  resendKey: Deno.env.get('RESEND_API_KEY') || '',
  mailFrom: Deno.env.get('MAIL_FROM') || 'onboarding@resend.dev'
});
// การ์ด LINE แสดงชื่อเจ้าของร้านแทนคำว่า "Owner" (19 ธ.ค. 2569 · owner-name-line.ts) — ห่อ fetch ของ store (sendLine เรียกผ่านตัวนี้)
{
  const rawFetch = store.fetch.bind(store);
  const relabelOwner = ownerNameLine(async () => (await store.sql`select v from backoffice.kv where ns = 'props' and k = 'OWNER_PROFILE' limit 1`)[0]?.v);
  store.fetch = async (url: string, opts: any) => rawFetch(url, await relabelOwner(url, opts));
}
const OL = orderLink({ sql: store.sql, supabaseUrl: SUPABASE_URL, serviceKey: Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')! });
const ENV = { execUrl: FUNCTION_URL, supa: { functionUrl: FUNCTION_URL, pageUrl: PAGE_URL, publicBase: SUPABASE_URL + '/storage/v1/object/public/backoffice-public' } };

// โค้ดระบบ (.gs ทั้งหมด) = ไฟล์เข้ารหัส server/gas.enc ใน GitHub · ถอดด้วยกุญแจในฐานข้อมูล (CODE_KEY)
// ตรวจไฟล์ใหม่ทุก 60 วินาที (ETag) → อัปโค้ดขึ้น GitHub แล้วระบบใช้ฉบับใหม่เองภายใน 1 นาที ไม่ต้อง deploy ฟังก์ชัน
const CODE_URL = Deno.env.get('BO_CODE_URL') || 'https://raw.githubusercontent.com/centralized-store-management-system/cms/main/server/gas.enc';
let rt: ReturnType<typeof createRuntime> | null = null, etag = '', checkedAt = 0, loading: Promise<void> | null = null, codeKey: Buffer | null = null;
async function runtime() {
  if (rt && Date.now() - checkedAt < 60000) return rt;
  // มีโค้ดในเครื่องแล้ว: ใช้ตัวเดิมตอบทันที แล้วค่อยเช็กไฟล์ใหม่เบื้องหลัง (เดิมคำขอของพนักงานต้องรอเช็ก GitHub ทุก 1 นาที · 11 ธ.ค. 2569)
  if (rt) { if (!loading) { checkedAt = Date.now(); later(load()); } return rt; }
  await load();
  return rt!;
}
function load() {
  if (!loading) loading = (async () => {
    if (!codeKey) { const [k] = await store.sql`select v from backoffice.kv where ns = 'props' and k = 'CODE_KEY'`; codeKey = Buffer.from(k.v, 'base64'); }
    const res = await fetch(CODE_URL, { headers: rt && etag ? { 'If-None-Match': etag } : {} });
    checkedAt = Date.now();
    if (res.status === 304 && rt) return;
    if (!res.ok) { if (rt) return; throw new Error('โหลดโค้ดระบบไม่ได้ ' + res.status); }
    const b = Buffer.from((await res.text()).trim(), 'base64');
    const d = createDecipheriv('aes-256-gcm', codeKey, b.subarray(0, 12));
    d.setAuthTag(b.subarray(12, 28));
    const src = gunzipSync(Buffer.concat([d.update(b.subarray(28)), d.final()])).toString('utf8');
    rt = createRuntime({ factory: compileGas(src + '\n' + GAS_OVERLAY + '\n' + GAS_OVERLAY_HR_CODE + '\n' + GAS_OVERLAY_UNAME), store, env: ENV });   // โค้ดเสริม gas-overlay.ts (19 ธ.ค. 2569)
    etag = res.headers.get('etag') || '';
  })().finally(() => { loading = null; });
  return loading;
}

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'content-type, authorization, apikey, x-client-info', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS' };
const respond = (body: string, type: string, status = 200) => new Response(body, { status, headers: { ...CORS, 'content-type': type + '; charset=utf-8', 'cache-control': 'no-store' } });
declare const EdgeRuntime: { waitUntil(p: Promise<unknown>): void } | undefined;
const later = (p: Promise<unknown>) => { const q = p.catch(e => console.error('background', e)); try { EdgeRuntime?.waitUntil(q); } catch (_) { /* local */ } };

/* ---------- ความปลอดภัยรอบ 1 ---------- */
const LINE_SECRETS = parseSecrets(Deno.env.get('LINE_CHANNEL_SECRETS'));
let lineModeAt = 0;
async function lineUnverified() {   // บันทึกไม่เกินชั่วโมงละครั้ง
  if (Date.now() - lineModeAt < 3600e3) return; lineModeAt = Date.now();
  await store.sql`insert into public.security_state (k, v, at) values ('line_sig_mode', '{"mode":"unverified"}'::jsonb, now()) on conflict (k) do update set v = excluded.v, at = now()`;
}
const ipHash = (req: Request) => ipHashOf(req.headers.get('x-forwarded-for'), String(Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '').slice(-12));
async function loginBlocked(ih: string) {
  const [r] = await store.sql`select count(*)::int n from public.security_login_fails where ip_hash = ${ih} and at > now() - interval '15 minutes'`;
  return r.n >= LOGIN_BLOCK;
}
const jsonp = (cb: string | null, obj: unknown) => cb && /^[A-Za-z_$][\w$]*$/.test(cb) ? respond(cb + '(' + JSON.stringify(obj) + ')', 'application/javascript') : respond(JSON.stringify(obj), 'application/json');

/** งานตั้งเวลา: ถึงเวลาหรือยัง (เวลาไทย) */
function due(t: { fn: string; spec: Record<string, unknown>; last_run: string | null }, now: Date) {
  const s = t.spec || {}, last = t.last_run ? new Date(t.last_run) : null, sinceMin = last ? (now.getTime() - last.getTime()) / 60000 : Infinity;
  if (s.kind && s.kind !== 'CLOCK') return false;
  const th = new Date(now.getTime() + 7 * 3600000), day = th.toISOString().slice(0, 10), hour = th.getUTCHours();
  const lastDay = last ? new Date(last.getTime() + 7 * 3600000).toISOString().slice(0, 10) : '';
  if (s.at) return !last && now >= new Date(String(s.at));
  if (s.everyMinutes) return sinceMin >= Number(s.everyMinutes) - 0.2;
  if (s.everyHours) return sinceMin >= Number(s.everyHours) * 60 - 0.2;
  if (s.monthDay) return th.getUTCDate() === Number(s.monthDay) && hour >= Number(s.atHour || 0) && lastDay !== day;
  if (s.everyDays || s.atHour !== undefined) return hour >= Number(s.atHour || 0) && lastDay !== day && (!last || sinceMin >= 60);
  return false;
}
async function cron() {
  const rows = await store.sql`select id, fn, spec, last_run from backoffice.triggers order by fn`;
  const now = new Date(), done: string[] = [];
  for (const t of rows) {
    if (!due(t as never, now)) continue;
    await store.sql`update backoffice.triggers set last_run = now() where id = ${t.id}`;
    const r = await (await runtime()).run((g: { fn(n: string): (...a: unknown[]) => unknown }) => { const f = g.fn(t.fn); if (typeof f !== 'function') throw new Error('no function ' + t.fn); return f({}); });
    done.push(t.fn + (r.error ? ' ✗ ' + (r.error as Error).message : ''));
    if ((t.spec as Record<string, unknown>)?.at) await store.sql`delete from backoffice.triggers where id = ${t.id}`;
  }
  return done;
}

/** ระบบออเดอร์: ซิงก์ผู้ใช้เมื่อ Users / สิทธิ์ / พนักงาน เปลี่ยน (ตรวจทุกนาทีจาก cron) */
async function orderSync(force = false) {
  const [s] = await store.sql`select string_agg(name || ':' || ver, ',' order by name) sig from backoffice.sheets where name in ('ผู้ใช้ระบบ (Users)', 'ตั้งค่า', 'พนักงาน', 'สาขา')`;
  const [k] = await store.sql`select v from backoffice.kv where ns = 'props' and k = 'ORDER_SYNC_SIG'`;
  if (!force && k && k.v === s.sig) return null;
  const r = await (await runtime()).run((g: { fn(n: string): () => unknown }) => g.fn('orderSyncData_')());
  if (r.error) throw r.error;
  const d = r.value as { branches: never; users: never };
  const out: Record<string, unknown> = {};
  for (const [c, v] of Object.entries(await OL.syncBranches(d.branches))) out['สาขา ' + c] = v;   // สาขาก่อน (ผู้ใช้ผูกสาขา)
  Object.assign(out, await OL.syncAll(d.users));
  const errors = Object.entries(out).filter(([, v]) => String(v).startsWith('error')).map(([u, v]) => u + ': ' + String(v).slice(7));
  if (!errors.length) await setProp('ORDER_SYNC_SIG', s.sig);
  await setProp('ORDER_SYNC_LAST', JSON.stringify({ at: new Date().toISOString(), errors, changed: Object.entries(out).filter(([, v]) => !['same', 'skip'].includes(String(v))).map(([u, v]) => u + ' ' + v) }));
  return out;
}
const setProp = (k: string, v: string) => store.sql`insert into backoffice.kv (ns, k, v) values ('props', ${k}, ${v}) on conflict (ns, k) do update set v = excluded.v`;
/** ระบบ IT: ซิงก์ (ถ้ามีการสั่งจาก IT หรือข้อมูลเปลี่ยน) + เก็บผลตรวจระบบออเดอร์ทุกนาที */
async function orderTick(force: boolean) {
  const P: Record<string, string> = {};
  for (const x of await store.sql`select k, v from backoffice.kv where ns = 'props' and k in ('ORDER_SYNC_FORCE', 'ORDER_IT')`) P[x.k] = x.v;
  if (P.ORDER_SYNC_FORCE) { force = true; await store.sql`delete from backoffice.kv where ns = 'props' and k = 'ORDER_SYNC_FORCE'`; }
  let sync: unknown = null;
  try { sync = await orderSync(force); } catch (e) { sync = String((e as Error).message); await setProp('ORDER_SYNC_LAST', JSON.stringify({ at: new Date().toISOString(), errors: [String((e as Error).message).slice(0, 200)], changed: [] })); }
  let prev = null; try { prev = JSON.parse(P.ORDER_IT || 'null'); } catch (_) { /* */ }
  const h = await OL.health(prev);
  await setProp('ORDER_IT', JSON.stringify(h));
  return sync;
}
/** ระบบ IT: สุขภาพเซิร์ฟเวอร์ Supabase (58_ITPlus.gs อ่านจาก props SUPA_IT) — งานตั้งเวลา ฐานข้อมูล อีเมล ข้อผิดพลาดส่งออก */
async function supaHealth() {
  const [h] = await store.sql`select pg_database_size(current_database())::bigint db,
    (select count(*) from backoffice.outbox_errors where at > now() - interval '24 hours') err24,
    (select kind || ': ' || left(detail, 160) from backoffice.outbox_errors order by at desc limit 1) last_err,
    (select count(*) from backoffice.rows) nrows`;
  await setProp('SUPA_IT', JSON.stringify({ at: new Date().toISOString(), db: Number(h.db), err24: Number(h.err24), lastErr: h.last_err || '', rows: Number(h.nrows), mail: !!Deno.env.get('RESEND_API_KEY'), fn: 'backoffice' }));
}
/** คำขอที่ยังส่งไป Google เดิม แล้ว Apps Script ส่งต่อมา (?__via=google) — ให้ระบบ IT รู้ว่ายังมีเครื่อง/ลิงก์เก่า */
async function legacyLog(action: string) {
  const one = JSON.stringify([{ at: new Date().toISOString(), action: action.slice(0, 40) }]);
  await store.sql`insert into backoffice.kv (ns, k, v) values ('props', 'LEGACY_LOG', ${one}) on conflict (ns, k) do update set v = jsonb_path_query_array(${one}::text::jsonb || backoffice.kv.v::jsonb, '$[0 to 59]')::text`.catch((x: Error) => console.error('legacyLog', x.message));
}
async function ssoLog(e: Record<string, unknown>) {
  const one = JSON.stringify([{ at: new Date().toISOString(), ...e }]);
  await store.sql`insert into backoffice.kv (ns, k, v) values ('props', 'ORDER_SSO_LOG', ${one}) on conflict (ns, k) do update set v = jsonb_path_query_array(${one}::text::jsonb || backoffice.kv.v::jsonb, '$[0 to 39]')::text`.catch((x: Error) => console.error('ssoLog', x.message));
}

/** รับข้อมูลจาก Apps Script (53_Export.gs) — เขียนลงฐานข้อมูลตรง ไม่ผ่านตัวรัน */
async function importStep(o: Record<string, any>) {
  const sql = store.sql;
  if (o.step === 'begin') {
    const keep = ['IMPORT_KEY', 'CRON_KEY', 'CODE_KEY'];
    for (const [k, v] of Object.entries(o.props || {})) if (!keep.includes(k)) await sql`insert into backoffice.kv (ns, k, v) values ('props', ${k}, ${String(v)}) on conflict (ns, k) do update set v = excluded.v`;
    await sql`delete from backoffice.kv where ns = 'cache'`;
    return { props: Object.keys(o.props || {}).length };
  }
  if (o.step === 'book') {
    const b = o.book, ver = Date.now();
    await sql.begin(async (tx: any) => {
      await tx`insert into backoffice.books (id, name) values (${b.id}, ${b.name}) on conflict (id) do update set name = excluded.name`;
      await tx`delete from backoffice.sheets where book = ${b.id}`;
      for (const sh of b.sheets) {
        await tx`insert into backoffice.sheets (book, name, ord, ver, nrows) values (${b.id}, ${sh.name}, ${sh.ord}, ${ver}, ${sh.rows.length})`;
        const rows = sh.rows.map((v: string[], i: number) => [i + 1, v]).filter((x: [number, string[]]) => x[1].length);
        for (let i = 0; i < rows.length; i += 2000) await tx`insert into backoffice.rows (book, sheet, r, vals) select ${b.id}, ${sh.name}, (x->>0)::int, x->1 from jsonb_array_elements(${JSON.stringify(rows.slice(i, i + 2000))}::text::jsonb) x`;
      }
    });
    return { book: b.name, sheets: b.sheets.length };
  }
  if (o.step === 'folders') { for (const f of o.folders || []) await sql`insert into backoffice.folders (id, name, parent) values (${f.id}, ${f.name}, ${f.parent || null}) on conflict (id) do update set name = excluded.name, parent = excluded.parent`; return { folders: (o.folders || []).length }; }
  if (o.step === 'files') {
    const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    for (const f of o.files || []) {
      const bytes = Buffer.from(f.b64, 'base64'), bucket = f.shared ? 'backoffice-public' : 'backoffice';
      const r = await fetch(`${SUPABASE_URL}/storage/v1/object/${bucket}/f/${f.id}`, { method: 'POST', headers: { Authorization: 'Bearer ' + key, apikey: key, 'content-type': f.mime || 'application/octet-stream', 'x-upsert': 'true', 'cache-control': 'max-age=31536000' }, body: bytes });
      if (!r.ok) throw new Error('upload ' + f.name + ' ' + r.status + ' ' + (await r.text()).slice(0, 120));
      await sql`insert into backoffice.files (id, folder, name, mime, path, size, shared) values (${f.id}, ${f.folder || null}, ${f.name}, ${f.mime || null}, ${'f/' + f.id}, ${bytes.length}, ${!!f.shared}) on conflict (id) do update set folder = excluded.folder, name = excluded.name, size = excluded.size, shared = excluded.shared`;
    }
    return { files: (o.files || []).length };
  }
  if (o.step === 'done') {
    await sql`insert into backoffice.kv (ns, k, v) values ('props', 'IMPORTED_AT', ${new Date().toISOString() + ' ' + JSON.stringify(o.sum || {})}) on conflict (ns, k) do update set v = excluded.v`;
    const [c] = await sql`select (select count(*) from backoffice.books) books, (select count(*) from backoffice.sheets) sheets, (select count(*) from backoffice.rows) rows, (select count(*) from backoffice.files) files`;
    rt = null; etag = '';
    let triggers = '';
    try { const r = await (await runtime()).run((g: { fn(n: string): () => unknown }) => g.fn('supaInstallTriggers_')()); triggers = String(r.value || (r.error as Error)?.message || ''); } catch (e) { triggers = String((e as Error).message); }
    return { ...c, triggers };
  }
  throw new Error('unknown step');
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  const url = new URL(req.url);
  try {
    // งานตั้งเวลา (pg_cron) — ตรวจคีย์ที่เก็บในฐานข้อมูล
    if (url.searchParams.has('__import')) {
      const o = JSON.parse(await req.text() || '{}');
      const [k] = await store.sql`select v from backoffice.kv where ns = 'props' and k = 'IMPORT_KEY'`;
      if (!k || o.k !== k.v) return respond('{"ok":false,"error":"key"}', 'application/json', 403);
      return respond(JSON.stringify({ ok: true, ...(await importStep(o)) }), 'application/json');
    }
    if (url.searchParams.has('__cron')) {
      const body = await req.text();
      const [k] = await store.sql`select v from backoffice.kv where ns = 'props' and k = 'CRON_KEY'`;
      if (!k || JSON.parse(body || '{}').k !== k.v) return respond('{"ok":false}', 'application/json', 403);
      const ran = await cron();
      let paymentRetry: unknown = null;
      try {
        const pr = await fetch(SUPABASE_URL + '/functions/v1/payment-portal?__retry=1', {
          method: 'POST', headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ k: k.v }),
        });
        paymentRetry = await pr.json().catch(() => ({ http_status: pr.status }));
        if (!pr.ok) console.error('payment retry worker', pr.status, paymentRetry);
      } catch (e) { paymentRetry = String((e as Error).message); console.error('payment retry worker', paymentRetry); }
      let orders = null; try { orders = await orderTick(url.searchParams.get('__cron') === 'orders'); } catch (e) { orders = String((e as Error).message); }
      try { await supaHealth(); } catch (e) { console.error('supaHealth', (e as Error).message); }
      return respond(JSON.stringify({ ok: true, ran, orders }), 'application/json');
    }
    // เปิดระบบออเดอร์จากเมนูหลังร้าน: ตั๋วครั้งเดียว → เข้าระบบออเดอร์อัตโนมัติ
    if (url.searchParams.has('__order')) {
      let dest = OL.portal;
      try {
        const r = await (await runtime()).run((g: { fn(n: string): (t: string) => unknown }) => g.fn('orderTicketTake_')(url.searchParams.get('__order') || ''));
        if (r.error) throw r.error;
        const v = r.value as { page: string; user: never };
        dest = await OL.open(v.user, v.page);
        later(ssoLog({ ok: true, user: (v.user as { user?: string }).user || '', page: v.page }));
      } catch (e) { const m = String((e as Error).message || e).slice(0, 200); dest += '#sso_error=' + encodeURIComponent(m); later(ssoLog({ ok: false, err: m })); }
      return new Response(null, { status: 302, headers: { ...CORS, location: dest, 'cache-control': 'no-store' } });
    }
    if (url.searchParams.get('__via') === 'google') later(legacyLog(url.searchParams.get('action') || req.method));
    const body = req.method === 'POST' ? await req.text() : '';
    const e = gasEvent(req.url, req.method, body, req.headers.get('content-type') || '');
    const fmtPage = e.parameter.__fmt === 'page';
    // LINE webhook: ตรวจลายเซ็นก่อน (ถ้าตั้ง secret แล้ว) → ตอบ LINE ทันที (LINE รอแค่ ~1-2 วินาที) แล้วประมวลผลข้อความต่อเบื้องหลัง
    if (req.method === 'POST' && body.indexOf('"destination"') >= 0 && body.indexOf('"events"') >= 0) {
      if (LINE_SECRETS.length) {
        if (!lineSigOk(body, req.headers.get('x-line-signature') || '', LINE_SECRETS)) {
          later(store.sql`insert into public.security_events (kind, detail) values ('line_sig_fail', ${JSON.stringify({ ip: ipHash(req), len: body.length })}::text::jsonb)`);
          return respond('invalid signature', 'text/plain', 401);
        }
      } else later(lineUnverified());
      later((async () => { const R0 = await runtime(); const r0 = await R0.run((g: { fn(n: string): (e: unknown) => unknown }) => g.fn('doPost')(e)); if (r0.error) console.error('line webhook', r0.error); })());
      return respond('OK', 'text/plain');
    }
    if (url.searchParams.get('__ping') === '1') return respond(JSON.stringify({ ok: true, deno: Deno.version.deno, fn: typeof Function }), 'application/json');
    // อุ่นเครื่อง (pg_cron ทุกนาที): โหลดโค้ดระบบไว้ คำขอจริงของพนักงานจะได้ไม่ต้องรอโหลด 4–10 วิ · ไม่อ่าน/เขียนข้อมูล
    // + โหลดข้อมูลทุกแผ่นเข้าหน่วยความจำไว้ด้วย (คำขอแรกของพนักงานบนเครื่องใหม่เคยรอ 4–6 วิ)
    if (url.searchParams.get('__warm') === '1') {
      const t0 = Date.now(), cold = !rt, R = await runtime(); const codeMs = Date.now() - t0;
      let pre: unknown = null; try { pre = await (R as unknown as { preload?: () => Promise<unknown> }).preload?.(); } catch (x) { pre = String((x as Error).message).slice(0, 120); }
      return respond(JSON.stringify({ ok: true, cold, codeMs, pre, ms: Date.now() - t0 }), 'application/json');
    }
    // เข้าระบบ: เครือข่ายที่ใส่ผิดถี่ = บล็อกชั่วคราว (ไม่ผ่านตัวรันเลย)
    const isLogin = e.parameter.action === 'login';
    const ih = isLogin ? ipHash(req) : '';
    if (isLogin) { let blocked = false; try { blocked = await loginBlocked(ih); } catch (_) { /* ฐานข้อมูลช้า: ไม่บล็อก */ } if (blocked) return jsonp(url.searchParams.get('callback'), { ok: false, error: 'ใส่รหัสผิดหลายครั้งเกินไป กรุณารอ 15 นาทีแล้วลองใหม่' }); }
    // Director (verifier): ห้ามลบพนักงาน/สาขา/บัญชี + ห้ามระบบ IT — ตรวจ Role จาก session จริง (director-guard.ts)
    const dDeny = await directorDeny(e, body, req.method, async (t: string) => {
      const x = await (await runtime()).run((g: { fn(n: string): (t: string) => unknown }) => g.fn('session_')(t));
      if (x.error) throw x.error;
      return String((x.value as { role?: string } | null)?.role || '');
    });
    if (dDeny) return jsonp(url.searchParams.get('callback'), { ok: false, error: dDeny, code: 'DIRECTOR' });
    const T0 = Date.now(), cold = !rt;
    const R = await runtime();
    const r = await R.run((g: { fn(n: string): (e: unknown) => unknown }) => g.fn(req.method === 'POST' ? 'doPost' : 'doGet')(e));
    const ms = Date.now() - T0;   // คำขอช้า → บันทึกว่าช้าตรงไหน (ไม่มีข้อมูลผู้ใช้ มีแค่ชื่อคำสั่ง + เวลา)
    if (ms > 1500) console.warn('slow ' + JSON.stringify({ action: String(e.parameter.action || req.method).slice(0, 40), ms, cold, stats: (r as { stats?: unknown }).stats }));
    if (r.error) throw r.error;
    const out = r.value as { content?: string; mime?: string; html?: string; title?: string };
    if (out && out.html !== undefined) {
      if (fmtPage || req.method === 'POST') return respond(JSON.stringify({ html: out.html, title: out.title || '' }), 'application/json');
      return new Response(null, { status: 302, headers: { ...CORS, location: PAGE_URL + url.search } });
    }
    const content = out && out.content !== undefined ? out.content : JSON.stringify(out ?? null);
    if (isLogin && loginFailed(content)) later(store.sql`insert into public.security_login_fails (ip_hash, who, app) values (${ih}, ${String(e.parameter.code || '').slice(0, 60)}, ${String(e.parameter.from || '').slice(0, 30)})`);
    const job = /"job":"(j[0-9a-f]{32})"/.exec(content);
    if (job) later(R.run((g: { fn(n: string): (id: string) => unknown }) => g.fn('runJob_')(job[1])));   // ทำงานเบื้องหลังต่อทันที
    return respond(content, (out && out.mime) || 'application/json');
  } catch (err) {
    console.error(err);
    const msg = String((err as Error)?.message || err);
    const cb = url.searchParams.get('callback');
    const json = JSON.stringify({ ok: false, error: 'ระบบขัดข้องชั่วคราว ลองอีกครั้ง', detail: msg.slice(0, 300) });
    return cb && /^[A-Za-z_$][\w$]*$/.test(cb) ? respond(cb + '(' + json + ')', 'application/javascript') : respond(json, 'application/json', 500);
  }
});
