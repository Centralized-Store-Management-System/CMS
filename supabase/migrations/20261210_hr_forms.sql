-- แบบฟอร์มรับเข้าทำงาน (10 ธ.ค. 2569): ข้อมูลนายจ้างบนเอกสาร + ข้อบังคับเกี่ยวกับการทำงาน (มาตรา 108) พร้อมเวอร์ชัน
-- ใช้ผ่าน Edge Function hr-forms เท่านั้น (อ่าน: Owner / HR · แก้: Owner / HR Manager) — ไม่มี policy ให้ anon / authenticated
create table if not exists public.hr_form_settings (
  k text primary key check (k in ('employer', 'work_rules')),
  v jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  updated_by text not null default ''
);
create table if not exists public.hr_form_history (
  id bigint generated always as identity primary key,
  k text not null,
  version int not null default 0,
  v jsonb not null,
  at timestamptz not null default now(),
  by text not null default ''
);
create index if not exists hr_form_history_k_idx on public.hr_form_history (k, at desc);
alter table public.hr_form_settings enable row level security;
alter table public.hr_form_history enable row level security;
revoke all on public.hr_form_settings, public.hr_form_history from anon, authenticated;
