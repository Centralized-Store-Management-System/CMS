-- ความเชื่อมโยงเมนูใหม่ (9 ธ.ค. 2569): Staff Request ↔ พนักงาน · OT ↔ เวลางานจริง — ทำงานในรอบ iam-auto-sync ทุกนาที
-- 1) ทะเบียนแอป: Staff Request ใต้ HR (AI Intelligence Network)
insert into public.iam_applications (application_key, display_name, owner_key, status, integration_version, metadata)
values ('staff_request', 'Staff Request', 'system-seed', 'draft', 1, '{"route":"index.html#req","source":"js/staff-request.js","api":"staff-request-api"}'::jsonb)
on conflict (application_key) do nothing;

-- 2) คำขอที่ค้างของพนักงานที่ลาออกแล้ว / ถูกลบออกจาก HR → ยกเลิกให้เอง (ไม่ค้างในกล่องอนุมัติ)
create or replace function private.sr_housekeep() returns jsonb
language plpgsql set search_path = '' as $$
declare n int;
begin
  with gone as (
    select q.id, case when e.r is null then 'ไม่พบพนักงานใน HR (ถูกลบ)' else 'พนักงานลาออกแล้ว' end as why
    from public.staff_requests q
    left join backoffice.rows e on e.sheet = 'พนักงาน' and e.r > 2 and e.vals->>0 = q.emp_id
    where q.status in ('pending','returned') and q.emp_id <> '' and q.type <> 'resign'
      and (e.r is null or coalesce(e.vals->>private.bo_col('พนักงาน','status'), '') = 'ลาออก')
  )
  update public.staff_requests q set status = 'cancelled', updated_at = now(),
    history = q.history || jsonb_build_array(jsonb_build_object('at', now(), 'by', 'system', 'act', 'cancelled', 'note', 'ยกเลิกอัตโนมัติ: ' || g.why))
  from gone g where g.id = q.id;
  get diagnostics n = row_count;
  return jsonb_build_object('cancelled', n);
end $$;

-- 3) OT ที่อนุมัติแล้ว (45 วันล่าสุด) ต้องตรงกับเวลางานจริง: มีเวลาเข้า-ออก · ไม่เลยเวลาออก · ไม่ทับกะตามตาราง
create or replace function private.ot_findings() returns jsonb
language sql stable set search_path = '' as $$
  with ot as (
    select o.vals->>private.bo_col('คำขอ OT','empId') emp, o.vals->>private.bo_col('คำขอ OT','date') d,
      o.vals->>private.bo_col('คำขอ OT','startTime') s, o.vals->>private.bo_col('คำขอ OT','endTime') e
    from backoffice.rows o
    where o.sheet = 'คำขอ OT' and o.r > 2 and o.vals->>private.bo_col('คำขอ OT','status') = 'อนุมัติ'
      and o.vals->>private.bo_col('คำขอ OT','date') >= to_char(private.bkk_today() - 45, 'YYYY-MM-DD')
      and o.vals->>private.bo_col('คำขอ OT','date') <= to_char(private.bkk_today(), 'YYYY-MM-DD')
  ), j as (
    select ot.*, a.vals->>private.bo_col('ลงเวลา','inTime') ain, a.vals->>private.bo_col('ลงเวลา','outTime') aout,
      a.vals->>private.bo_col('ลงเวลา','planStart') ps, a.vals->>private.bo_col('ลงเวลา','planEnd') pe,
      coalesce(nullif(en.vals->>7, ''), en.vals->>5, ot.emp) nick
    from ot
    left join backoffice.rows a on a.sheet = 'ลงเวลา' and a.r > 2 and a.vals->>private.bo_col('ลงเวลา','empId') = ot.emp and a.vals->>private.bo_col('ลงเวลา','date') = ot.d and coalesce(a.vals->>private.bo_col('ลงเวลา','inTime'), '') <> ''
    left join backoffice.rows en on en.sheet = 'พนักงาน' and en.r > 2 and en.vals->>0 = ot.emp
  ), m as (
    select *, (split_part(s, ':', 1)::int * 60 + split_part(s, ':', 2)::int) sm,
      (split_part(e, ':', 1)::int * 60 + split_part(e, ':', 2)::int) em,
      case when aout ~ '^\d{1,2}:\d{2}' then split_part(aout, ':', 1)::int * 60 + left(split_part(aout, ':', 2), 2)::int end om,
      case when ps ~ '^\d{1,2}:\d{2}' and pe ~ '^\d{1,2}:\d{2}' then split_part(ps, ':', 1)::int * 60 + left(split_part(ps, ':', 2), 2)::int end psm,
      case when pe ~ '^\d{1,2}:\d{2}' then split_part(pe, ':', 1)::int * 60 + left(split_part(pe, ':', 2), 2)::int end pem
    from j where s ~ '^\d{1,2}:\d{2}$' and e ~ '^\d{1,2}:\d{2}$'
  ), bad as (
    select nick, d, case when ain is null and d < to_char(private.bkk_today(), 'YYYY-MM-DD') then 'ไม่มีเวลาเข้า-ออก'
                         when om is not null and em > om + 5 and em > sm then 'OT เลยเวลาออกงาน ' || aout
                         when psm is not null and pem is not null and sm < pem and em > psm and em > sm then 'OT ทับกะ ' || ps || '–' || pe end why
    from m
  )
  select coalesce(jsonb_agg(f), '[]'::jsonb) from (
    select jsonb_build_object('level','warning','code','OT_WORKTIME_MISMATCH','title','OT ที่อนุมัติแล้วไม่ตรงกับเวลางานจริง',
      'detail', count(*) || ' รายการ: ' || string_agg(nick || ' ' || d || ' (' || why || ')', ', ' order by d desc),
      'action','ตรวจที่ Payroll › Manage OT แล้วแก้ไข / ลบรายการที่ผิด') f
    from bad where why is not null having count(*) > 0
  ) x
$$;

-- 4) ต่อเข้ารอบทุกนาที: ทำความสะอาดคำขอ + ข้อตรวจ OT ขึ้น IT Monitor
do $mig$
declare d text;
begin
  d := pg_get_functiondef('private.iam_auto_cycle()'::regprocedure);
  if position('sr_housekeep' in d) = 0 then
    d := replace(d, 'perform private.sr_grants_sync();', 'perform private.sr_grants_sync();' || E'\n    perform private.sr_housekeep();');
  end if;
  if position('ot_findings' in d) = 0 then
    d := replace(d, 'private.iam_sweep() || private.sr_findings()', 'private.iam_sweep() || private.sr_findings() || private.ot_findings()');
  end if;
  if position('sr_housekeep' in d) = 0 or position('ot_findings' in d) = 0 then raise exception 'iam_auto_cycle: แทรกไม่สำเร็จ'; end if;
  execute d;
end $mig$;
