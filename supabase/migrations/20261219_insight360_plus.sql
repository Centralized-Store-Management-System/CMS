-- INSIGHT-360 รอบรวม (19 ธ.ค. 2569 · เจ้าของร้าน "มีอย่างอื่นไหม จัดรวบมาเลย")
-- 1) สรุปประจำสัปดาห์ (แนวโน้ม + วิเคราะห์ธุรกิจ) ทุกวันจันทร์ 06:33  2) เรียนรู้จากปุ่ม "ไม่เกี่ยว" (hidden_by)
create table if not exists insight.weekly (
  id bigserial primary key,
  week_start date not null unique,
  created_at timestamptz not null default now(),
  items int not null default 0,
  data jsonb,
  ai_model text
);
alter table insight.items add column if not exists hidden_by text check (hidden_by in ('owner', 'ai', 'learn', 'cap'));
create index if not exists items_owner_hidden on insight.items (fetched_at desc) where hidden_by = 'owner';

create or replace function private.insight_weekly_tick()
returns bigint language sql security definer set search_path = '' as $$
  select net.http_post(
    url := 'https://ytxbnqosenolojifeikf.supabase.co/functions/v1/insight-api?action=weekly',
    headers := jsonb_build_object('content-type', 'application/json', 'x-insight-cron', (select key from private.insight_cron where id = 1)),
    body := '{}'::jsonb, timeout_milliseconds := 150000)
$$;
revoke all on function private.insight_weekly_tick() from public, anon, authenticated;
select cron.unschedule(jobid) from cron.job where jobname = 'insight-weekly';
select cron.schedule('insight-weekly', '33 23 * * 0', $$select private.insight_weekly_tick()$$);   -- จันทร์ 06:33 เวลาไทย
