-- Payroll ดูอย่างเดียว (11 ธ.ค. 2569): บันทึกทุกครั้งที่ดึงอัตราค่าจ้างผ่านสิทธิ์ที่ Owner อนุมัติ (staff-request-api?action=payroll-view)
-- ใช้ผ่าน Edge Function เท่านั้น — ปิดสิทธิ์ anon/authenticated
create table if not exists public.salary_grant_views (
  id bigserial primary key,
  at timestamptz not null default now(),
  user_id text not null,
  request_no text,
  emp_count int not null default 0,
  month text
);
create index if not exists salary_grant_views_user_idx on public.salary_grant_views (user_id, at desc);
alter table public.salary_grant_views enable row level security;
revoke all on public.salary_grant_views from anon, authenticated;
revoke all on sequence public.salary_grant_views_id_seq from anon, authenticated;
