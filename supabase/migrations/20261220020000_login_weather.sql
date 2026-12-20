-- ลูกเล่นสภาพอากาศหน้าเข้าสู่ระบบ + คำทักทาย AI (20 ธ.ค. 2569 · เจ้าของร้าน)
-- public.login_wx = ค่าแบบ key → jsonb (wx:<พื้นที่> · greet:<วัน> · here:<พิกัดปัด> · ban · status:*) ใช้ผ่าน Edge Function wx-api เท่านั้น
create table if not exists public.login_wx (
  k text primary key,
  v jsonb not null,
  at timestamptz not null default now()
);
alter table public.login_wx enable row level security;
revoke all on public.login_wx from anon, authenticated;

-- กุญแจเรียกรอบอัตโนมัติ (ห้ามแสดง/คัดลอกออก)
create table if not exists private.wx_cron (id int primary key default 1 check (id = 1), key text not null default encode(gen_random_bytes(24), 'hex'));
insert into private.wx_cron (id) values (1) on conflict do nothing;
revoke all on private.wx_cron from public, anon, authenticated;

create or replace function private.wx_tick()
returns bigint language sql security definer set search_path = '' as $$
  select net.http_post(
    url := 'https://ytxbnqosenolojifeikf.supabase.co/functions/v1/wx-api?action=tick',
    headers := jsonb_build_object('content-type', 'application/json', 'x-wx-cron', (select key from private.wx_cron where id = 1)),
    body := '{}'::jsonb, timeout_milliseconds := 120000)
$$;
revoke all on function private.wx_tick() from public, anon, authenticated;

-- ทุก 30 นาที (นาทีที่ 7 และ 37 · เลี่ยงชนงานอื่นที่นาที 0)
select cron.unschedule(jobid) from cron.job where jobname = 'login-wx';
select cron.schedule('login-wx', '7,37 * * * *', $$select private.wx_tick()$$);
