-- ค่าหน้าตาระบบ (Owner App › Theme · 18 ธ.ค. 2569 · เจ้าของร้าน) — ทำเผื่อ Theme ของระบบอื่น: 1 key = 1 แถว
-- key แรก: login_screen (ภาพหน้าเข้าสู่ระบบหลัก) · key ที่ใช้ได้กำหนดใน supabase/functions/theme-api/registry.js
-- อ่าน/เขียนผ่าน Edge Function theme-api เท่านั้น (RLS เปิด · ไม่มี policy · ปิดสิทธิ์ anon/authenticated)
create table if not exists public.theme_settings (
  key text primary key check (key ~ '^[a-z][a-z0-9_]{1,40}$'),
  config jsonb not null default '{}'::jsonb,
  updated_by text,
  updated_at timestamptz not null default now(),
  version integer not null default 1
);
create table if not exists public.theme_settings_audit (
  id bigserial primary key,
  key text not null,
  before_state jsonb,
  after_state jsonb,
  actor text,
  created_at timestamptz not null default now()
);
create index if not exists theme_settings_audit_key_at on public.theme_settings_audit (key, created_at desc);

alter table public.theme_settings enable row level security;
alter table public.theme_settings_audit enable row level security;
revoke all on public.theme_settings from anon, authenticated;
revoke all on public.theme_settings_audit from anon, authenticated;
revoke all on sequence public.theme_settings_audit_id_seq from anon, authenticated;
