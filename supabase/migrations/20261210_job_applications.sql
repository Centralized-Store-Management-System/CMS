-- ใบสมัครงานออนไลน์ (10 ธ.ค. 2569): ผู้สมัครกรอกเองที่ apply.html → recruit-api
-- · ใบสมัครเต็ม (การศึกษา ประสบการณ์ ฯลฯ) = public.job_applications (อ่าน/เขียนผ่าน Edge Function เท่านั้น · RLS ไม่มี policy)
-- · สรุป 1 แถวลงชีต "ผู้สมัคร" (id เดียวกัน) → HR › Recruitment เห็นทันที ใช้ขั้นตอนเดิม (นัดสัมภาษณ์ / รับเข้าทำงาน)
-- · รูป / เรซูเม่ = bucket job-applications (private)
create table if not exists public.job_applications (
  id text primary key,
  created_at timestamptz not null default now(),
  branch text not null default '',
  position text not null default '',
  data jsonb not null default '{}'::jsonb,
  photo_path text,
  resume_path text,
  consent_version text not null,
  consent_at timestamptz not null default now(),
  ip_hash text not null default ''
);
alter table public.job_applications enable row level security;
create index if not exists job_applications_ip_idx on public.job_applications (ip_hash, created_at desc);
revoke all on public.job_applications from anon, authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('job-applications', 'job-applications', false, 6291456, array['image/jpeg','image/png','image/webp','application/pdf'])
on conflict (id) do nothing;

-- เพิ่มผู้สมัคร 1 แถวในชีต "ผู้สมัคร" ตามหัวคอลัมน์แถว 2 (ไม่ผูกลำดับคอลัมน์) + bump ver/nrows ให้หน้าเว็บโหลดใหม่
create or replace function private.applicant_insert(p jsonb) returns text language plpgsql security definer set search_path = '' as $$
declare s record; hdr jsonb; v jsonb := '[]'::jsonb; k text; nr int;
begin
  select sh.book, sh.name into s from backoffice.sheets sh where sh.name = 'ผู้สมัคร' limit 1;
  if s.book is null then raise exception 'ไม่พบชีตผู้สมัคร'; end if;
  select r.vals into hdr from backoffice.rows r where r.book = s.book and r.sheet = s.name and r.r = 2;
  for k in select jsonb_array_elements_text(hdr) loop v := v || to_jsonb(coalesce(p->>k, '')); end loop;
  perform pg_advisory_xact_lock(hashtext('applicant_insert'));
  select coalesce(max(r.r), 2) + 1 into nr from backoffice.rows r where r.book = s.book and r.sheet = s.name;
  insert into backoffice.rows (book, sheet, r, vals) values (s.book, s.name, nr, v);
  update backoffice.sheets set ver = ver + 1, nrows = greatest(nrows, nr), updated_at = now() where book = s.book and name = s.name;
  return p->>'id';
end $$;
revoke all on function private.applicant_insert(jsonb) from public, anon, authenticated;
