-- INSIGHT-360 (19 ธ.ค. 2569 · เจ้าของร้านอนุมัติ): ข่าว Café Amazon / สินค้า / โปรโมชั่น / คู่แข่ง เป็นการ์ดรายวันในหลังร้าน (Owner)
-- ใช้ผ่าน Edge Function `insight-api` เท่านั้น (schema insight ไม่เปิดให้ anon/authenticated)
-- กันซ้ำ: url_hash (ลิงก์ข่าวที่ตัดพารามิเตอร์ติดตามแล้ว) ไม่ซ้ำ · หัวข่าวคล้ายกัน = ผูกกับข่าวหลัก (cluster_of) ไม่ขึ้นการ์ดใหม่
create schema if not exists insight;
revoke all on schema insight from public, anon, authenticated;

create table if not exists insight.runs (
  id bigserial primary key,
  day date not null default (now() at time zone 'Asia/Bangkok')::date,
  slot text not null default 'am' check (slot in ('am','pm','manual')),
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  fetched int not null default 0,          -- ข่าวที่ดึงมาทั้งหมดรอบนี้
  new_count int not null default 0,        -- ข่าวใหม่ที่ขึ้นการ์ด
  skipped int not null default 0,          -- ข่าวที่เคยเห็นแล้ว / ซ้ำ ไม่แสดง
  digest jsonb,                            -- {summary:[], todo:[]}
  hero jsonb,                              -- {item_id, image, art}
  ai_model text,
  error text
);
create index if not exists runs_day on insight.runs (day desc, id desc);

create table if not exists insight.items (
  id bigserial primary key,
  run_id bigint references insight.runs(id) on delete set null,
  url_hash text not null unique,
  url text not null,
  title text not null,
  title_norm text not null,
  source text,
  snippet text,
  image_url text,
  published_at timestamptz,
  fetched_at timestamptz not null default now(),
  query text,
  category text not null default 'other' check (category in ('amazon','product','promo','competitor','other')),
  impact text check (impact in ('high','mid','low')),
  summary text,
  promo_period text,
  cluster_of bigint references insight.items(id) on delete set null,
  sources text[] not null default '{}',
  hidden boolean not null default false
);
create index if not exists items_run on insight.items (run_id) where cluster_of is null;
create index if not exists items_recent on insight.items (fetched_at desc);

-- กุญแจเรียกรอบอัตโนมัติ (ห้ามแสดง/คัดลอกออก)
create table if not exists private.insight_cron (id int primary key default 1 check (id = 1), key text not null default encode(gen_random_bytes(24), 'hex'));
insert into private.insight_cron (id) values (1) on conflict do nothing;
revoke all on private.insight_cron from public, anon, authenticated;

create or replace function private.insight_tick(p_slot text default 'am')
returns bigint language sql security definer set search_path = '' as $$
  select net.http_post(
    url := 'https://ytxbnqosenolojifeikf.supabase.co/functions/v1/insight-api?action=run&slot=' || p_slot,
    headers := jsonb_build_object('content-type', 'application/json', 'x-insight-cron', (select key from private.insight_cron where id = 1)),
    body := '{}'::jsonb, timeout_milliseconds := 150000)
$$;
revoke all on function private.insight_tick(text) from public, anon, authenticated;

-- 06:03 และ 18:03 เวลาไทย (23:03 / 11:03 UTC)
select cron.unschedule(jobid) from cron.job where jobname in ('insight-am', 'insight-pm');
select cron.schedule('insight-am', '3 23 * * *', $$select private.insight_tick('am')$$);
select cron.schedule('insight-pm', '3 11 * * *', $$select private.insight_tick('pm')$$);

-- สถิติรอบ (แหล่งข่าว · ข่าวไม่ตรงเรื่อง · สถานะ AI) ไว้ตรวจปัญหา
alter table insight.runs add column if not exists notes jsonb;
