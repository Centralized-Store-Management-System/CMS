-- วิเคราะห์ค่าใช้จ่ายด้วย AI อัตโนมัติทุกวัน (14 ธ.ค. 2569 · เจ้าของร้าน: "ไม่ต้องกดให้ AI วิเคราะห์")
-- pg_cron → finance-api ?action=cost-insights.cron · กุญแจสุ่มอยู่ใน private.fin_cron (ห้ามแสดง/คัดลอกออก)
create table if not exists private.fin_cron (
  id int primary key default 1 check (id = 1),
  key text not null default md5(random()::text || clock_timestamp()::text) || md5(random()::text || clock_timestamp()::text)
);
insert into private.fin_cron (id) values (1) on conflict (id) do nothing;
revoke all on private.fin_cron from public, anon, authenticated;

create or replace function private.fin_ai_insights_tick() returns bigint
language sql security definer set search_path = '' as $$
  select net.http_post(
    url := 'https://ytxbnqosenolojifeikf.supabase.co/functions/v1/finance-api?action=cost-insights.cron',
    headers := jsonb_build_object('content-type', 'application/json', 'x-fin-cron', (select key from private.fin_cron where id = 1)),
    body := '{}'::jsonb, timeout_milliseconds := 150000)
$$;
revoke all on function private.fin_ai_insights_tick() from public, anon, authenticated;

select cron.unschedule('finance-ai-insights') where exists (select 1 from cron.job where jobname = 'finance-ai-insights');
select cron.schedule('finance-ai-insights', '13 22 * * *', 'select private.fin_ai_insights_tick()');   -- 05:13 เวลาไทยทุกวัน
