-- Log in Screen (Owner App › Theme › Log in Screen · 18 ธ.ค. 2569 · เจ้าของร้าน)
-- ค่าภาพหน้าเข้าสู่ระบบหลัก: แถวเดียว (id = 1) · อ่าน/เขียนผ่าน Edge Function login-screen-api เท่านั้น
create table if not exists public.login_screen_settings (
  id smallint primary key default 1 check (id = 1),
  config jsonb not null default '{"mode":"fixed","design":"cup"}'::jsonb,
  updated_by text,
  updated_at timestamptz not null default now(),
  version integer not null default 1
);
insert into public.login_screen_settings (id) values (1) on conflict (id) do nothing;

create table if not exists public.login_screen_audit (
  id bigserial primary key,
  before_state jsonb,
  after_state jsonb,
  actor text,
  created_at timestamptz not null default now()
);

alter table public.login_screen_settings enable row level security;
alter table public.login_screen_audit enable row level security;
revoke all on public.login_screen_settings from anon, authenticated;
revoke all on public.login_screen_audit from anon, authenticated;
revoke all on sequence public.login_screen_audit_id_seq from anon, authenticated;
