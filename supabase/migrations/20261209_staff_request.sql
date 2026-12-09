-- Staff Request: คำขอของพนักงานที่ต้องผ่านลำดับผู้อนุมัติ (เจ้าของร้านกำหนด 9 ธ.ค. 2569)
-- ประเภท: access (ขอสิทธิ์หน้าจอ) · cert (หนังสือรับรองการทำงาน ไม่มียอดเงินเดือน) · cert_salary (มียอดเงินเดือน)
--        profile (แก้ข้อมูลส่วนตัว) · transfer (ย้ายสาขา) · resign (แจ้งลาออก)
-- ลำดับอนุมัติเก็บใน staff_request_flows (แก้ได้ที่ Staff Request › Approval Flow) — ไม่เขียนตายตัวในโค้ด
-- อนุมัติครบ → private.sr_apply_due() ทำผลให้เองในรอบซิงก์ทุกนาที (ย้ายสาขา/ลาออก ทำในวันที่มีผล)
-- สิทธิ์เพิ่มรายคน (iam_user_grants): ซิงก์สิทธิ์ตามตำแหน่ง (iam_propagate) รวมสิทธิ์นี้ด้วย ไม่ลบทิ้ง · หมดอายุ = ถอนเอง
-- เข้าถึงผ่าน Edge Function staff-request-api (service role) เท่านั้น — RLS เปิด ไม่มี policy

create table if not exists public.staff_request_flows (
  type text primary key,
  label_en text not null,
  label_th text not null,
  grp text not null default 'docs',               -- docs | access (หมวดในเมนู)
  steps jsonb not null default '[]'::jsonb,       -- [{role:'manager'|'hr'|'verifier'|'owner'|'admin', scope:'branch'|'to_branch'|'all'}]
  attach text not null default 'none',            -- none | optional | required
  attach_hint text not null default '',
  enabled boolean not null default true,
  updated_by text,
  updated_at timestamptz not null default now()
);
alter table public.staff_request_flows enable row level security;

insert into public.staff_request_flows (type, label_en, label_th, grp, steps, attach, attach_hint) values
  ('access',      'Access Request',            'ขอสิทธิ์หน้าจอ',                    'access', '[{"role":"manager","scope":"branch"},{"role":"owner","scope":"all"}]', 'none', ''),
  ('cert',        'Employment Certificate',    'หนังสือรับรองการทำงาน',              'docs',   '[{"role":"hr","scope":"all"}]', 'none', ''),
  ('cert_salary', 'Salary Certificate',        'หนังสือรับรองเงินเดือน',              'docs',   '[{"role":"hr","scope":"all"},{"role":"verifier","scope":"all"}]', 'none', ''),
  ('profile',     'Personal Info Update',      'แก้ข้อมูลส่วนตัว',                   'docs',   '[{"role":"hr","scope":"all"}]', 'optional', 'เปลี่ยนบัญชีธนาคาร: แนบหน้าสมุดบัญชี · เปลี่ยนชื่อ: แนบใบเปลี่ยนชื่อ'),
  ('transfer',    'Branch Transfer',           'ย้ายสาขา',                           'access', '[{"role":"manager","scope":"branch"},{"role":"manager","scope":"to_branch"},{"role":"hr","scope":"all"}]', 'none', ''),
  ('resign',      'Resignation',               'แจ้งลาออก',                          'access', '[{"role":"manager","scope":"branch"},{"role":"hr","scope":"all"},{"role":"owner","scope":"all"}]', 'required', 'แนบใบลาออกที่เซ็นแล้ว (รูปถ่ายหรือ PDF)')
on conflict (type) do nothing;

create table if not exists public.staff_requests (
  id uuid primary key default gen_random_uuid(),
  no text unique not null,
  type text not null references public.staff_request_flows(type),
  emp_id text not null default '',
  emp_name text not null default '',
  user_id text not null default '',                 -- บัญชีหลังร้านของผู้ขอ (ถ้ามี)
  requester_ref text not null default '',           -- owner | u:<id> | e:<empId>
  branch text not null default '',
  payload jsonb not null default '{}'::jsonb,
  attachments jsonb not null default '[]'::jsonb,   -- [{path,name,mime,size}]
  chain jsonb not null default '[]'::jsonb,         -- สำเนาลำดับตอนยื่น (แก้ flow ทีหลังไม่กระทบเรื่องที่ยื่นแล้ว)
  step int not null default 0,
  status text not null default 'pending' check (status in ('pending','returned','approved','rejected','cancelled','done')),
  apply_at date,
  applied_at timestamptz,
  apply_result jsonb,
  history jsonb not null default '[]'::jsonb,       -- [{at,by,role,act,note,step}]
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists staff_requests_status_idx on public.staff_requests (status, type);
create index if not exists staff_requests_emp_idx on public.staff_requests (emp_id, created_at desc);
alter table public.staff_requests enable row level security;

create table if not exists public.iam_user_grants (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  perm text not null,
  request_id uuid references public.staff_requests(id),
  granted_by text not null default '',
  expires_at date,
  status text not null default 'active' check (status in ('active','expired','revoked')),
  applied boolean not null default false,           -- ใส่ลงช่องสิทธิ์ของบัญชีที่ไม่มีแม่แบบตำแหน่งแล้ว
  created_at timestamptz not null default now()
);
create index if not exists iam_user_grants_user_idx on public.iam_user_grants (user_id, status);
alter table public.iam_user_grants enable row level security;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('staff-requests', 'staff-requests', false, 10485760, array['application/pdf','image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

-- วันนี้ตามเวลาไทย
create or replace function private.bkk_today() returns date language sql stable set search_path = '' as
$$ select (now() at time zone 'Asia/Bangkok')::date $$;

-- สิทธิ์ของแม่แบบตำแหน่ง ∪ สิทธิ์เพิ่มรายคนที่ยังไม่หมดอายุ (ใช้ใน iam_propagate)
create or replace function private.sr_with_grants(p_perms text, p_uid text) returns text
language sql stable set search_path = '' as $$
  select coalesce(string_agg(distinct x, ',' order by x), '')
  from (
    select trim(x) as x from unnest(string_to_array(coalesce(p_perms, ''), ',')) x
    union
    select g.perm from public.iam_user_grants g
    where g.user_id = p_uid and g.status = 'active' and (g.expires_at is null or g.expires_at >= private.bkk_today())
  ) s where x <> ''
$$;

-- สิทธิ์เริ่มต้นของ Role (ตั้งค่า › perms) — ใช้เมื่อช่องสิทธิ์ของบัญชีว่าง (= ตาม Role)
create or replace function private.sr_role_default(p_role text) returns text
language sql stable set search_path = '' as $$
  select coalesce((
    select string_agg(x, ',') from jsonb_array_elements_text(
      (select (vals->>1)::jsonb -> p_role from backoffice.rows where sheet = 'ตั้งค่า' and vals->>0 = 'perms' limit 1)) x), '')
$$;

-- ดัชนีคอลัมน์จากแถวชื่อฟิลด์ (แถว 2) ของชีต — ไม่เขียนเลขคอลัมน์ตายตัว
create or replace function private.bo_col(p_sheet text, p_key text) returns int
language sql stable set search_path = '' as $$
  select (o - 1)::int from backoffice.rows r, jsonb_array_elements_text(r.vals) with ordinality t(k, o)
  where r.sheet = p_sheet and r.r = 2 and k = p_key limit 1
$$;

-- ซิงก์สิทธิ์เพิ่มรายคน สำหรับบัญชีที่ตำแหน่งไม่ได้กำหนดสิทธิ์ (iam_propagate ไม่แตะ) + หมดอายุ = ถอน
create or replace function private.sr_grants_sync() returns jsonb
language plpgsql set search_path = '' as $$
declare u record; cur text; base text; n int := 0; touched text[] := '{}';
begin
  update public.iam_user_grants set status = 'expired' where status = 'active' and expires_at is not null and expires_at < private.bkk_today();
  -- ลาออก/ปิดบัญชี → ถอนสิทธิ์เพิ่มรายคนทั้งหมด (กลับมาทำงานใหม่ต้องขอใหม่)
  update public.iam_user_grants set status = 'revoked' where status = 'active' and user_id in (
    select ur.vals->>0 from backoffice.rows ur left join backoffice.rows er on er.sheet = 'พนักงาน' and er.r > 2 and er.vals->>0 = ur.vals->>4
    where ur.sheet = 'ผู้ใช้ระบบ (Users)' and ur.r > 2 and (coalesce(ur.vals->>8, '') = 'disabled' or coalesce(er.vals->>13, '') = 'ลาออก'));
  for u in
    select ur.book, ur.r, ur.vals, ur.vals->>0 as uid, coalesce(ur.vals->>3, '') as role, coalesce(ur.vals->>7, '') as perms,
      coalesce(tp.has_cms, false) as has_cms
    from backoffice.rows ur
    left join backoffice.rows er on er.sheet = 'พนักงาน' and er.r > 2 and er.vals->>0 = ur.vals->>4
    left join lateral (select * from private.iam_templates x where x.status = 'active' and (x.pid = er.vals->>38 or (coalesce(er.vals->>38, '') = '' and (x.position_code = er.vals->>39 or (coalesce(er.vals->>39, '') = '' and x.name_th = er.vals->>12)))) limit 1) tp on true
    where ur.sheet = 'ผู้ใช้ระบบ (Users)' and ur.r > 2 and coalesce(ur.vals->>0, '') <> '' and coalesce(ur.vals->>3, '') <> 'owner'
      and exists (select 1 from public.iam_user_grants x where x.user_id = ur.vals->>0 and ((x.status = 'active' and not x.applied) or (x.status <> 'active' and x.applied)))
  loop
    if u.has_cms then   -- iam_propagate รวมให้แล้ว
      update public.iam_user_grants set applied = (status = 'active') where user_id = u.uid;
      continue;
    end if;
    base := case when u.perms = '' then private.sr_role_default(u.role) else u.perms end;
    cur := base;
    -- เพิ่มที่ยังไม่ได้ใส่
    select coalesce(string_agg(distinct x, ',' order by x), '') into cur from (
      select trim(x) x from unnest(string_to_array(cur, ',')) x
      union select perm from public.iam_user_grants where user_id = u.uid and status = 'active') s where x <> '';
    -- ถอนที่หมดอายุ/ยกเลิก (ยกเว้นสิทธิ์ที่ Role มีอยู่แล้ว หรือมีสิทธิ์เพิ่มอื่นที่ยังใช้อยู่)
    select coalesce(string_agg(x, ',' order by x), '') into cur from unnest(string_to_array(cur, ',')) x
    where x <> '' and not (x in (select perm from public.iam_user_grants where user_id = u.uid and status <> 'active' and applied)
      and x not in (select trim(y) from unnest(string_to_array(private.sr_role_default(u.role), ',')) y)
      and x not in (select perm from public.iam_user_grants where user_id = u.uid and status = 'active'));
    -- เหลือเท่าสิทธิ์ของ Role = กลับเป็น "ว่าง (ตาม Role)" เหมือนเดิม
    if cur = (select coalesce(string_agg(trim(y), ',' order by trim(y)), '') from unnest(string_to_array(private.sr_role_default(u.role), ',')) y where trim(y) <> '') then cur := ''; end if;
    if cur <> u.perms then
      update backoffice.rows set vals = private.bo_cell(vals, 7, cur) where book = u.book and sheet = 'ผู้ใช้ระบบ (Users)' and r = u.r;
      touched := array_append(touched, u.book || '|ผู้ใช้ระบบ (Users)'); n := n + 1;
    end if;
    update public.iam_user_grants set applied = (status = 'active') where user_id = u.uid;
  end loop;
  if array_length(touched, 1) > 0 then
    update backoffice.sheets s set ver = ver + 1, updated_at = now() where (s.book || '|' || s.name) = any(touched);
  end if;
  return jsonb_build_object('users', n);
end $$;

-- ทำผลของคำขอที่อนุมัติครบ (ถึงวันที่มีผลแล้ว)
create or replace function private.sr_apply_due() returns jsonb
language plpgsql set search_path = '' as $$
declare q record; e record; v jsonb; k text; idx int; res jsonb; n int := 0; touched text[] := '{}';
  profile_keys constant text[] := array['phone','address','bank','bankAcct','emergency','email','nickname','firstName','lastName','nameEn'];
begin
  for q in select * from public.staff_requests
           where status = 'approved' and applied_at is null and apply_result is null
             -- ลาออก: ทำผล "หลัง" วันทำงานวันสุดท้าย (วันสุดท้ายยังลงเวลาได้) · เรื่องอื่น: ตั้งแต่วันที่มีผล
             and (apply_at is null or (type <> 'resign' and apply_at <= private.bkk_today()) or (type = 'resign' and apply_at < private.bkk_today()))
           order by created_at for update skip locked
  loop
    res := '{}'::jsonb;
    select r.book, r.r, r.vals into e from backoffice.rows r where r.sheet = 'พนักงาน' and r.r > 2 and r.vals->>0 = q.emp_id limit 1;
    if q.type = 'access' then
      if q.user_id = '' then res := jsonb_build_object('ok', false, 'msg', 'ผู้ขอยังไม่มีบัญชีหลังร้าน');
      else
        insert into public.iam_user_grants (user_id, perm, request_id, granted_by, expires_at)
        select q.user_id, p, q.id, 'request:' || q.no, nullif(q.payload->>'until', '')::date
        from jsonb_array_elements_text(coalesce(q.payload->'perms', '[]'::jsonb)) p
        where not exists (select 1 from public.iam_user_grants g where g.user_id = q.user_id and g.perm = p and g.status = 'active');
        res := jsonb_build_object('ok', true, 'msg', 'เพิ่มสิทธิ์แล้ว', 'perms', q.payload->'perms', 'until', q.payload->>'until');
      end if;
    elsif e.r is null and q.type in ('transfer','resign','profile') then
      res := jsonb_build_object('ok', false, 'msg', 'ไม่พบข้อมูลพนักงาน');
    elsif q.type = 'transfer' then
      v := private.bo_cell(e.vals, private.bo_col('พนักงาน', 'branch'), q.payload->>'toBranch');
      update backoffice.rows set vals = v where book = e.book and sheet = 'พนักงาน' and r = e.r;
      touched := array_append(touched, e.book || '|พนักงาน');
      res := jsonb_build_object('ok', true, 'msg', 'ย้ายสาขาแล้ว', 'from', e.vals->>private.bo_col('พนักงาน', 'branch'), 'to', q.payload->>'toBranch');
    elsif q.type = 'resign' then
      v := private.bo_cell(e.vals, private.bo_col('พนักงาน', 'status'), 'ลาออก');
      v := private.bo_cell(v, private.bo_col('พนักงาน', 'endDate'), q.payload->>'lastDay');
      update backoffice.rows set vals = v where book = e.book and sheet = 'พนักงาน' and r = e.r;
      touched := array_append(touched, e.book || '|พนักงาน');
      res := jsonb_build_object('ok', true, 'msg', 'บันทึกลาออกแล้ว บัญชีถูกปิดในรอบซิงก์ถัดไป', 'lastDay', q.payload->>'lastDay');
    elsif q.type = 'profile' then
      v := e.vals;
      for k in select jsonb_object_keys(coalesce(q.payload->'fields', '{}'::jsonb)) loop
        if k = any(profile_keys) then
          idx := private.bo_col('พนักงาน', k);
          if idx is not null then v := private.bo_cell(v, idx, q.payload->'fields'->>k); end if;
        end if;
      end loop;
      update backoffice.rows set vals = v where book = e.book and sheet = 'พนักงาน' and r = e.r;
      touched := array_append(touched, e.book || '|พนักงาน');
      res := jsonb_build_object('ok', true, 'msg', 'แก้ข้อมูลพนักงานแล้ว', 'fields', (select jsonb_agg(x) from jsonb_object_keys(q.payload->'fields') x));
    else
      res := jsonb_build_object('ok', true, 'msg', 'ออกหนังสือรับรองได้แล้ว');
    end if;
    update public.staff_requests set status = case when (res->>'ok')::boolean then 'done' else 'approved' end,
      applied_at = case when (res->>'ok')::boolean then now() end, apply_result = res, updated_at = now(),
      history = history || jsonb_build_array(jsonb_build_object('at', now(), 'by', 'system', 'act', case when (res->>'ok')::boolean then 'applied' else 'apply_failed' end, 'note', res->>'msg'))
    where id = q.id;
    n := n + 1;
  end loop;
  if array_length(touched, 1) > 0 then
    update backoffice.sheets s set ver = ver + 1, updated_at = now() where (s.book || '|' || s.name) = any(touched);
  end if;
  return jsonb_build_object('applied', n);
end $$;

-- iam_propagate: สิทธิ์ตามแม่แบบตำแหน่ง → รวมสิทธิ์เพิ่มรายคนด้วย (แก้จุดเดียว: tp.perms → sr_with_grants)
do $mig$
declare d text; n int;
begin
  d := pg_get_functiondef('private.iam_propagate(boolean)'::regprocedure);
  if position('sr_with_grants' in d) > 0 then return; end if;
  n := (length(d) - length(replace(d, 'tp.perms as tperms', ''))) / length('tp.perms as tperms');
  if n <> 1 then raise exception 'iam_propagate: พบ tp.perms as tperms % ครั้ง (ต้อง 1)', n; end if;
  execute replace(d, 'tp.perms as tperms', 'private.sr_with_grants(tp.perms, ur.vals->>0) as tperms');
end $mig$;

-- ข้อตรวจของ Staff Request (ขึ้นใน Owner › IT Monitor ร่วมกับตัวกวาด)
create or replace function private.sr_findings() returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(f), '[]'::jsonb) from (
    select jsonb_build_object('level','warning','code','SR_STUCK','title','Staff Request ค้างเกิน 48 ชม.',
      'detail', count(*) || ' เรื่อง: ' || string_agg(no, ', ' order by updated_at), 'action','เตือนผู้อนุมัติในขั้นปัจจุบัน (Staff Request › Pending My Approval)') f
    from public.staff_requests where status = 'pending' and updated_at < now() - interval '48 hours' having count(*) > 0
    union all
    select jsonb_build_object('level','error','code','SR_APPLY_FAILED','title','Staff Request อนุมัติแล้วแต่ทำผลไม่สำเร็จ',
      'detail', count(*) || ' เรื่อง: ' || string_agg(no || ' (' || coalesce(apply_result->>'msg','') || ')', ', '), 'action','ตรวจข้อมูลพนักงาน/บัญชี แล้วกด Apply again ในหน้าเรื่องนั้น')
    from public.staff_requests where status = 'approved' and apply_result is not null and not coalesce((apply_result->>'ok')::boolean, false) having count(*) > 0
    union all
    select jsonb_build_object('level','error','code','SR_CYCLE_ERROR','title','รอบทำผล Staff Request ผิดพลาด','detail', left(last_error, 300),'action','แจ้งผู้ดูแลระบบ')
    from public.iam_sync_state where id = 1 and last_error like 'staff-request:%'
  ) x
$$;

-- รอบทุกนาที: ซิงก์สิทธิ์ → ทำผลคำขอ → สิทธิ์เพิ่มรายคน → ตัวกวาด
create or replace function private.iam_auto_cycle() returns void
language plpgsql set search_path = '' as $$
begin
  begin
    perform private.iam_propagate(true);
  exception when others then
    update public.iam_sync_state set last_run_at = now(), last_error = sqlerrm where id = 1;
  end;
  begin
    perform private.sr_apply_due();
    perform private.sr_grants_sync();
  exception when others then
    update public.iam_sync_state set last_error = 'staff-request: ' || sqlerrm where id = 1;
  end;
  begin
    update public.iam_sync_state set findings = private.iam_sweep() || private.sr_findings(), findings_at = now() where id = 1;
  exception when others then
    update public.iam_sync_state set findings = jsonb_build_array(jsonb_build_object('level','warning','code','IAM_SWEEP_ERROR','title','ตัวกวาดข้อมูลทำงานไม่สำเร็จ','detail',left(sqlerrm,300),'action','แจ้งผู้ดูแลระบบ')), findings_at = now() where id = 1;
  end;
end $$;

-- ยื่นแทน (เพิ่ม 9 ธ.ค. 2569): Manager (ลูกน้องสาขาตัวเอง) / HR / Admin / Owner ยื่นเรื่องลาออก ย้ายสาขา แก้ข้อมูล แทนพนักงานได้
-- requester_ref = ผู้ยื่นจริง (ยกเลิก/แก้ส่งใหม่ได้) · emp_id = พนักงานเจ้าของเรื่อง (เห็นใน My Requests ของตัวเอง)
alter table public.staff_requests add column if not exists on_behalf_ref text not null default '';
alter table public.staff_requests add column if not exists on_behalf_name text not null default '';
create index if not exists staff_requests_req_idx on public.staff_requests (requester_ref, created_at desc);

-- Access Request: Owner/IT เลือกเองว่าหน้าจอไหน "เปิดให้ขอ" (ค่าเริ่มต้นไม่รวมสิทธิ์ระดับระบบ users / admin / reqadmin — ให้ผ่านตำแหน่งโดย Owner/IT เท่านั้น)
alter table public.staff_request_flows add column if not exists allow jsonb;
update public.staff_request_flows set allow = '["hr","payroll","approve_time","approve_stock","time","schedule_edit","schedule_view","stock","sales","orders","catalog"]'::jsonb
where type = 'access' and allow is null;
