-- ซิงก์อัตโนมัติฝั่งเซิร์ฟเวอร์: แก้ที่ต้นทางที่เดียว แล้วข้อมูลปลายทางตามเองทุกนาที (ไม่ต้องรอคนเปิดหน้าเว็บ)
-- เจ้าของร้านขอ (9 ธ.ค. 2569): แก้ทีละเมนูไม่ได้ ระบบต้องกวาดและแก้เองทั้งหมด เริ่มตั้งแต่ HR รับพนักงานใหม่
--
-- ต้นทาง → ปลายทาง (ลำดับความสำคัญ: ตำแหน่ง > ข้อมูลพนักงาน > บัญชีผู้ใช้)
--   ตำแหน่ง (it_position_permissions: role:/สิทธิ์เมนู/ขอบเขต) → Role พนักงาน, Role + สิทธิ์เมนู + "ดูแลสาขา *" ของบัญชีผู้ใช้
--   พนักงาน (Role ถ้าตำแหน่งไม่ได้ตั้ง Role, สาขาประจำ, ลาออก) → บัญชีผู้ใช้ (Role, สาขาหลัก, ปิดบัญชี)
--   ตำแหน่ง/Role → บทบาท Finance (finance.user_roles) — กติกาเดียวกับ hr-position-api action sync-finance
--   บัญชีผู้ใช้ → ระบบออเดอร์ (public.staff) ทำต่อโดย backoffice-tick (server/order-link.js) อยู่แล้ว
-- กติกาเดียวกับหน้าเว็บ js/hr-position-perms.js (wantEmp / wantUser / finItems) — หน้าเว็บยังทำงานได้ (ซ้ำกันไม่เสียหาย)
--
-- เขียนแถวชีต (backoffice.rows) ตรง: ทำในธุรกรรมเดียว + เพิ่ม sheets.ver ตามกติกา AGENTS.md
-- (เซิร์ฟเวอร์ backoffice ตรวจ ver ก่อนเขียน → ไม่มีการเขียนทับกัน ถ้าชนกันรอบถัดไปจะทำซ้ำให้เอง)
-- คอลัมน์ชีต: พนักงาน 0 id · 2 Role · 3 สาขาประจำ · 7 ชื่อเล่น · 12 ตำแหน่ง · 13 สถานะ · 38 positionId · 39 positionCode
--            ผู้ใช้ระบบ 0 id · 2 ชื่อที่แสดง · 3 Role · 4 ผูกพนักงาน · 5 สาขาหลัก · 6 ดูแลสาขา · 7 สิทธิ์เฉพาะคน · 8 สถานะ · 9 PIN

create table if not exists public.iam_sync_state (
  id int primary key default 1 check (id = 1),
  last_run_at timestamptz,
  last_change_at timestamptz,
  last_result jsonb not null default '{}'::jsonb,
  last_error text,
  findings jsonb not null default '[]'::jsonb,
  findings_at timestamptz
);
alter table public.iam_sync_state enable row level security;   -- อ่านผ่าน Edge Function (service role) เท่านั้น
insert into public.iam_sync_state (id) values (1) on conflict do nothing;

-- ใส่ค่าลงช่องที่ idx ของแถวชีต (เติม '' ให้ถึงตำแหน่งก่อน — jsonb_set ต่อท้ายแทนถ้า index เกินความยาว)
create or replace function private.bo_cell(v jsonb, idx int, val text) returns jsonb
language plpgsql immutable set search_path = '' as $$
declare n int := jsonb_array_length(v);
begin
  while n <= idx loop v := v || '[""]'::jsonb; n := n + 1; end loop;
  return jsonb_set(v, array[idx::text], to_jsonb(coalesce(val, '')));
end $$;

-- แม่แบบของตำแหน่ง (ตรงกับ tmplOf ใน hr-position-api)
create or replace view private.iam_templates as
select p.id::text as pid, p.position_code, p.name_th, p.status,
  (select substr(x, 6) from unnest(c.permission_codes) x where x like 'role:%' limit 1) as role,
  (select coalesce(string_agg(x, ',' order by o), '') from unnest(c.permission_codes) with ordinality as t(x, o) where x not like 'role:%') as perms,
  (c.position_id is not null) as has_cms,
  coalesce(c.branch_scope, 'assigned') as scope,
  (select substr(x, 6) from unnest(f.permission_codes) x where x like 'role:%' limit 1) as fin_role
from public.hr_positions p
left join public.it_position_permissions c on c.position_id = p.id and c.application_key = 'cms' and c.status = 'active'
left join public.it_position_permissions f on f.position_id = p.id and f.application_key = 'finance' and f.status = 'active';

create or replace function private.iam_propagate(p_apply boolean default true) returns jsonb
language plpgsql set search_path = '' as $$
declare
  res jsonb := '{}'::jsonb; changes jsonb := '[]'::jsonb;
  e record; u record; t record; c record; old record;
  want text; v jsonb; books_touched text[] := '{}';
  ne int := 0; nu int := 0; ng int := 0; nup int := 0; nrv int := 0;
  fin_role text; src text; nm text; gb text; urole text;
  emp_roles constant text[] := array['staff','manager','hr','verifier'];
  fin_basic constant text[] := array['staff','manager','approver','viewer'];
begin
  if not pg_try_advisory_xact_lock(771926052) then return jsonb_build_object('skipped', 'previous run still active'); end if;

  -- 1) Role ของพนักงาน ← Role ของตำแหน่ง
  for e in
    select r.book, r.r, r.vals, r.vals->>1 as code, coalesce(nullif(r.vals->>7, ''), r.vals->>1) as nick, r.vals->>2 as role, tp.role as trole
    from backoffice.rows r
    join lateral (select * from private.iam_templates x where x.status = 'active' and (x.pid = r.vals->>38 or (coalesce(r.vals->>38, '') = '' and (x.position_code = r.vals->>39 or (coalesce(r.vals->>39, '') = '' and x.name_th = r.vals->>12)))) limit 1) tp on true
    where r.sheet = 'พนักงาน' and r.r > 2 and coalesce(r.vals->>0, '') <> '' and coalesce(r.vals->>13, '') <> 'ลาออก'
      and coalesce(r.vals->>2, '') <> 'owner' and tp.role = any(emp_roles) and coalesce(r.vals->>2, '') <> tp.role
  loop
    ne := ne + 1;
    changes := changes || jsonb_build_object('what', 'emp_role', 'who', e.nick, 'from', e.role, 'to', e.trole);
    if p_apply then
      update backoffice.rows set vals = private.bo_cell(vals, 2, e.trole) where book = e.book and sheet = 'พนักงาน' and r = e.r;
      books_touched := array_append(books_touched, e.book || '|พนักงาน');
    end if;
  end loop;

  -- 2) บัญชีผู้ใช้ ← พนักงาน + ตำแหน่ง
  for u in
    select ur.book, ur.r, ur.vals, ur.vals->>0 as uid, coalesce(nullif(er.vals->>7, ''), ur.vals->>2) as nick,
      ur.vals->>3 as role, coalesce(ur.vals->>5, '') as branch, coalesce(ur.vals->>6, '') as access, coalesce(ur.vals->>7, '') as perms, coalesce(ur.vals->>8, '') as status,
      er.vals->>2 as erole, coalesce(er.vals->>3, '') as ebranch, coalesce(er.vals->>13, '') as estatus,
      tp.role as trole, tp.perms as tperms, tp.has_cms, tp.scope
    from backoffice.rows ur
    join backoffice.rows er on er.sheet = 'พนักงาน' and er.r > 2 and er.vals->>0 = ur.vals->>4
    left join lateral (select * from private.iam_templates x where x.status = 'active' and (x.pid = er.vals->>38 or (coalesce(er.vals->>38, '') = '' and (x.position_code = er.vals->>39 or (coalesce(er.vals->>39, '') = '' and x.name_th = er.vals->>12)))) limit 1) tp on true
    where ur.sheet = 'ผู้ใช้ระบบ (Users)' and ur.r > 2 and coalesce(ur.vals->>0, '') <> '' and coalesce(ur.vals->>4, '') <> ''
      and coalesce(ur.vals->>3, '') <> 'owner'
  loop
    v := u.vals;
    if u.estatus = 'ลาออก' then
      -- ลาออก → ปิดบัญชี (ระบบออเดอร์ปิดตามในรอบซิงก์ถัดไป) · กลับมาทำงานใหม่ให้ HR เปิดเอง
      if u.status <> 'disabled' then
        v := private.bo_cell(v, 8, 'disabled');
        changes := changes || jsonb_build_object('what', 'user_disabled', 'who', u.nick, 'from', u.status, 'to', 'disabled');
      end if;
    elsif u.status <> 'disabled' then
      -- Role: ตำแหน่งตั้ง Role ไว้ → ตามตำแหน่ง · ไม่ได้ตั้ง → ตาม Role ในข้อมูลพนักงาน
      want := coalesce(nullif(case when u.has_cms then u.trole end, ''), nullif(u.erole, ''), u.role);
      if want <> 'owner' and coalesce(u.role, '') <> want then
        v := private.bo_cell(v, 3, want);
        changes := changes || jsonb_build_object('what', 'user_role', 'who', u.nick, 'from', u.role, 'to', want);
      end if;
      -- สิทธิ์เมนู ← ตำแหน่ง (เทียบแบบเรียงแล้ว เหมือนหน้าเว็บ)
      if u.has_cms and (select coalesce(string_agg(x, ',' order by x), '') from unnest(string_to_array(u.perms, ',')) x where x <> '')
                     <> (select coalesce(string_agg(x, ',' order by x), '') from unnest(string_to_array(u.tperms, ',')) x where x <> '') then
        v := private.bo_cell(v, 7, u.tperms);
        changes := changes || jsonb_build_object('what', 'user_perms', 'who', u.nick, 'from', u.perms, 'to', u.tperms);
      end if;
      -- ขอบเขต "ทุกสาขา" ← ตำแหน่ง (ไม่เพิกถอนสาขาที่ตั้งรายคน — เหมือนหน้าเว็บ)
      if u.has_cms and u.scope = 'all' and not ('*' = any(string_to_array(replace(u.access, ' ', ''), ','))) then
        v := private.bo_cell(v, 6, '*');
        changes := changes || jsonb_build_object('what', 'user_scope', 'who', u.nick, 'from', u.access, 'to', '*');
      end if;
      -- สาขาหลักของบัญชี ← สาขาประจำของพนักงาน
      if u.branch <> u.ebranch then
        v := private.bo_cell(v, 5, u.ebranch);
        changes := changes || jsonb_build_object('what', 'user_branch', 'who', u.nick, 'from', u.branch, 'to', u.ebranch);
      end if;
    end if;
    if v <> u.vals then
      nu := nu + 1;
      if p_apply then
        update backoffice.rows set vals = v where book = u.book and sheet = 'ผู้ใช้ระบบ (Users)' and r = u.r;
        books_touched := array_append(books_touched, u.book || '|ผู้ใช้ระบบ (Users)');
      end if;
    end if;
  end loop;

  -- 3) บทบาท Finance ← ตำแหน่ง / Role (กติกาเดียวกับ hr-position-api sync-finance)
  for u in
    select ur.vals->>0 as uid, left(coalesce(nullif(ur.vals->>2, ''), ur.vals->>1, ''), 120) as name,
      ur.vals->>3 as role, coalesce(ur.vals->>8, '') as status, coalesce(er.vals->>13, '') as estatus,
      tp.position_code, tp.fin_role, er.vals->>2 as erole, tp.role as trole, tp.has_cms
    from backoffice.rows ur
    join backoffice.rows er on er.sheet = 'พนักงาน' and er.r > 2 and er.vals->>0 = ur.vals->>4
    left join lateral (select * from private.iam_templates x where x.status = 'active' and (x.pid = er.vals->>38 or (coalesce(er.vals->>38, '') = '' and (x.position_code = er.vals->>39 or (coalesce(er.vals->>39, '') = '' and x.name_th = er.vals->>12)))) limit 1) tp on true
    where ur.sheet = 'ผู้ใช้ระบบ (Users)' and ur.r > 2 and coalesce(ur.vals->>0, '') <> '' and coalesce(ur.vals->>4, '') <> ''
      and coalesce(ur.vals->>3, '') <> 'owner' and ur.vals->>0 ~ '^[A-Za-z0-9_.-]{1,80}$'
  loop
    urole := coalesce(nullif(case when u.has_cms then u.trole end, ''), nullif(u.erole, ''), u.role);
    fin_role := ''; src := '';
    if u.status <> 'disabled' and u.estatus <> 'ลาออก' then
      if u.position_code is not null and coalesce(u.fin_role, '') <> '' then fin_role := u.fin_role; src := 'position:' || u.position_code; end if;
      if fin_role = '' and urole = 'verifier' then fin_role := 'verifier'; src := 'role:verifier'; end if;
    end if;
    for c in select id from finance.companies where status = 'active' loop
      select role_code, is_active, coalesce(granted_by, '') as gb into old from finance.user_roles where company_id = c.id and cms_actor_ref = 'u:' || u.uid;
      gb := coalesce(old.gb, '');
      if fin_role <> '' then
        if old is null or old.role_code is null then
          ng := ng + 1; changes := changes || jsonb_build_object('what', 'fin_grant', 'who', u.name, 'to', fin_role);
          if p_apply then insert into finance.user_roles(company_id, cms_actor_ref, role_code, is_active, display_name, granted_by) values (c.id, 'u:' || u.uid, fin_role, true, u.name, src); end if;
        elsif (gb like 'position:%' or gb like 'role:%') and (old.role_code <> fin_role or not old.is_active or gb <> src) then
          nup := nup + 1; changes := changes || jsonb_build_object('what', 'fin_update', 'who', u.name, 'from', old.role_code, 'to', fin_role);
          if p_apply then update finance.user_roles set role_code = fin_role, is_active = true, granted_by = src, updated_at = now() where company_id = c.id and cms_actor_ref = 'u:' || u.uid; end if;
        end if;
      elsif old.role_code is not null and old.is_active and ((gb like 'position:%' or gb like 'role:%') or u.status = 'disabled' or u.estatus = 'ลาออก') then
        -- ไม่มีสิทธิ์ตามตำแหน่งแล้ว (แถวอัตโนมัติ) หรือบัญชีถูกปิด/ลาออก (ทุกแถว) → ปิดสิทธิ์ Finance
        nrv := nrv + 1; changes := changes || jsonb_build_object('what', 'fin_revoke', 'who', u.name, 'from', old.role_code);
        if p_apply then update finance.user_roles set is_active = false, updated_at = now() where company_id = c.id and cms_actor_ref = 'u:' || u.uid; end if;
      end if;
    end loop;
  end loop;

  -- เพิ่มเวอร์ชันของชีตที่แก้ (เซิร์ฟเวอร์ backoffice จะโหลดใหม่)
  if p_apply and array_length(books_touched, 1) > 0 then
    update backoffice.sheets s set ver = ver + 1, updated_at = now()
    where (s.book || '|' || s.name) = any(books_touched);
  end if;

  res := jsonb_build_object('emp_roles', ne, 'users', nu, 'fin_granted', ng, 'fin_updated', nup, 'fin_revoked', nrv, 'changes', changes, 'applied', p_apply);
  if p_apply then
    if jsonb_array_length(changes) > 0 then
      insert into public.iam_audit_log(actor_ref, action_key, target_type, target_id, after_state)
      values ('system:auto-sync', 'iam.auto_propagate', 'batch', to_char(now(), 'YYYYMMDDHH24MISS'), res);
      update public.iam_sync_state set last_change_at = now(), last_result = res where id = 1;
    end if;
    update public.iam_sync_state set last_run_at = now(), last_error = null where id = 1;
  end if;
  return res;
end $$;
-- ตัวกวาดข้อมูลข้ามระบบ: สิ่งที่แก้อัตโนมัติไม่ได้ (ต้องให้คนตัดสิน) → ขึ้นใน Owner › IT Monitor
create or replace function private.iam_sweep() returns jsonb
language plpgsql set search_path = '' as $$
declare f jsonb := '[]'::jsonb; rec record; sync record;
begin
  -- พนักงานที่ทำงานอยู่
  drop table if exists _e;
  create temp table _e on commit drop as
    select r.vals->>0 id, r.vals->>1 code, coalesce(nullif(r.vals->>7,''), r.vals->>5, r.vals->>1) nick, coalesce(r.vals->>2,'') role, coalesce(r.vals->>3,'') branch,
      coalesce(r.vals->>12,'') pos, coalesce(r.vals->>13,'') st, coalesce(r.vals->>38,'') pid, coalesce(r.vals->>39,'') pcode,
      (select x.pid from private.iam_templates x where x.status='active' and (x.pid = r.vals->>38 or (coalesce(r.vals->>38,'')='' and (x.position_code = r.vals->>39 or (coalesce(r.vals->>39,'')='' and x.name_th = r.vals->>12)))) limit 1) tpid
    from backoffice.rows r where r.sheet='พนักงาน' and r.r > 2 and coalesce(r.vals->>0,'') <> '';
  drop table if exists _u;
  create temp table _u on commit drop as
    select r.vals->>0 id, coalesce(r.vals->>1,'') uname, coalesce(r.vals->>3,'') role, coalesce(r.vals->>4,'') emp, coalesce(r.vals->>7,'') perms,
      coalesce(r.vals->>8,'') st, coalesce(r.vals->>9,'') <> '' as has_pin
    from backoffice.rows r where r.sheet='ผู้ใช้ระบบ (Users)' and r.r > 2 and coalesce(r.vals->>0,'') <> '';

  for rec in select string_agg(nick, ', ') n, count(*) c from _e e where st <> 'ลาออก' and role <> 'owner' and not exists (select 1 from _u u where u.emp = e.id) having count(*) > 0 loop
    f := f || jsonb_build_object('level','warning','code','IAM_NO_ACCOUNT','title','พนักงานยังไม่มีบัญชีเข้าระบบ '||rec.c||' คน','detail',rec.n,'action','HR › พนักงาน › เปิดบัญชี (ระบบสร้างให้อัตโนมัติเมื่อบันทึกพนักงาน — ถ้ายังไม่มีแปลว่าบันทึกไม่สำเร็จ)');
  end loop;
  for rec in select string_agg(nick || coalesce(' ('||nullif(pos,'')||')',''), ', ') n, count(*) c from _e where st <> 'ลาออก' and role not in ('owner','verifier') and tpid is null having count(*) > 0 loop
    f := f || jsonb_build_object('level','warning','code','IAM_NO_POSITION','title','พนักงานยังไม่ได้ผูกตำแหน่งในทะเบียน '||rec.c||' คน','detail',rec.n,'action','HR › พนักงาน › เลือกตำแหน่ง — Role และสิทธิ์จะตั้งให้เองตามตำแหน่ง');
  end loop;
  for rec in select string_agg(distinct x.name_th, ', ') n, count(distinct x.pid) c from _e e join private.iam_templates x on x.pid = e.tpid where e.st <> 'ลาออก' and not x.has_cms having count(*) > 0 loop
    f := f || jsonb_build_object('level','warning','code','IAM_POSITION_NO_TEMPLATE','title','ตำแหน่งที่มีคนอยู่แต่ยังไม่ตั้งสิทธิ์ '||rec.c||' ตำแหน่ง','detail',rec.n,'action','HR › Positions › แก้ไข — ตั้ง Role และสิทธิ์เมนู');
  end loop;
  for rec in select string_agg(uname, ', ') n, count(*) c from _u u where emp <> '' and not exists (select 1 from _e e where e.id = u.emp) having count(*) > 0 loop
    f := f || jsonb_build_object('level','warning','code','IAM_ORPHAN_ACCOUNT','title','บัญชีผูกกับพนักงานที่ไม่มีอยู่ '||rec.c||' บัญชี','detail',rec.n,'action','Settings › Users — ผูกพนักงานใหม่หรือปิดบัญชี');
  end loop;
  -- ระบบออเดอร์ (Line-Order): บัญชีถูกปิด/ลาออก แต่ยังเข้าระบบออเดอร์ได้ = ความเสี่ยง
  for rec in select string_agg(coalesce(e.nick,u.uname), ', ') n, count(*) c from public.staff s join _u u on s.cms_ref = 'u:'||u.id left join _e e on e.id = u.emp
             where s.is_active and (u.st = 'disabled' or e.st = 'ลาออก') having count(*) > 0 loop
    f := f || jsonb_build_object('level','critical','code','IAM_ORDER_STILL_ACTIVE','title','บัญชีที่ปิดแล้วยังใช้ระบบออเดอร์ได้ '||rec.c||' คน','detail',rec.n,'action','รอซิงก์รอบถัดไป (ทุกนาที) — ถ้าค้างเกิน 5 นาที กด "ซิงก์ใหม่" ที่ Connections › Order System');
  end loop;
  for rec in select string_agg(coalesce(e.nick,u.uname), ', ') n, count(*) c from _u u left join _e e on e.id = u.emp
             where u.st <> 'disabled' and u.has_pin and u.role <> 'owner' and (string_to_array(u.perms, ',') && array['orders','catalog'])
               and coalesce(e.st,'') <> 'ลาออก' and not exists (select 1 from public.staff s where s.cms_ref = 'u:'||u.id and s.is_active) having count(*) > 0 loop
    f := f || jsonb_build_object('level','warning','code','IAM_ORDER_MISSING','title','มีสิทธิ์ระบบออเดอร์แต่ยังเข้าไม่ได้ '||rec.c||' คน','detail',rec.n,'action','รอซิงก์รอบถัดไป — ถ้าค้าง กด "ซิงก์ใหม่" ที่ Connections › Order System');
  end loop;
  -- สาขา / กลุ่มพนักงาน (กติกาเดียวกับ js/role-groups.js)
  for rec in select string_agg(nick||' ('||branch||')', ', ') n, count(*) c from _e e where st <> 'ลาออก' and branch <> ''
             and not exists (select 1 from backoffice.rows b where b.sheet = 'สาขา' and b.r > 2 and b.vals->>1 = e.branch) having count(*) > 0 loop
    f := f || jsonb_build_object('level','warning','code','IAM_BAD_BRANCH','title','พนักงานอยู่สาขาที่ไม่มีในระบบ '||rec.c||' คน','detail',rec.n,'action','HR › พนักงาน — แก้สาขาประจำ');
  end loop;
  for rec in select string_agg(nick, ', ') n, count(*) c from _e where st <> 'ลาออก' and role in ('manager','staff') and branch = '' having count(*) > 0 loop
    f := f || jsonb_build_object('level','warning','code','IAM_BRANCH_ROLE_NO_BRANCH','title','พนักงานสาขาที่ยังไม่มีสาขาประจำ '||rec.c||' คน','detail',rec.n,'action','HR › พนักงาน — ใส่สาขาประจำ (ไม่งั้น Manager สาขาจะไม่เห็นคนนี้)');
  end loop;
  for rec in select string_agg(nick||' ('||branch||')', ', ') n, count(*) c from _e where st <> 'ลาออก' and role in ('owner','verifier','hr','admin') and branch <> '' having count(*) > 0 loop
    f := f || jsonb_build_object('level','info','code','IAM_BO_WITH_BRANCH','title','Back Office / ผู้บริหารที่ตั้งสาขาประจำไว้ '||rec.c||' คน','detail',rec.n,'action','คนกลุ่มนี้ไม่ควรมีสาขาประจำ — ไปช่วยสาขาให้ใช้ตารางงาน');
  end loop;
  for rec in select string_agg(nick||' ('||role||')', ', ') n, count(*) c from _e where st <> 'ลาออก' and role <> '' and role not in ('owner','verifier','admin','hr','manager','staff') having count(*) > 0 loop
    f := f || jsonb_build_object('level','warning','code','IAM_UNKNOWN_ROLE','title','Role ที่ระบบไม่รู้จัก '||rec.c||' คน','detail',rec.n,'action','เพิ่ม Role ใน ROLE_GROUP (js/role-groups.js) หรือเปลี่ยน Role ของพนักงาน');
  end loop;
  for rec in select string_agg(code, ', ') n, count(*) c from (select lower(code) code from _e where code <> '' group by 1 having count(*) > 1) d having count(*) > 0 loop
    f := f || jsonb_build_object('level','critical','code','IAM_DUP_CODE','title','รหัสพนักงานซ้ำ '||rec.c||' รหัส','detail',rec.n,'action','HR › พนักงาน — แก้รหัสให้ไม่ซ้ำ');
  end loop;
  -- ตัวซิงก์อัตโนมัติยังทำงานอยู่ไหม
  select * into sync from public.iam_sync_state where id = 1;
  if sync.last_error is not null then
    f := f || jsonb_build_object('level','critical','code','IAM_SYNC_ERROR','title','ตัวซิงก์สิทธิ์อัตโนมัติทำงานไม่สำเร็จ','detail',left(sync.last_error,300),'action','แจ้งผู้ดูแลระบบ — ระหว่างนี้แก้สิทธิ์แล้วจะยังไม่ไปถึงทุกที่');
  end if;
  return f;
end $$;

-- รอบอัตโนมัติ (pg_cron ทุกนาที): ซิงก์ก่อน แล้วกวาด · ผิดพลาดไม่หยุด cron แต่เก็บข้อความไว้ให้ IT Monitor
create or replace function private.iam_auto_cycle() returns void
language plpgsql set search_path = '' as $$
begin
  begin
    perform private.iam_propagate(true);
  exception when others then
    update public.iam_sync_state set last_run_at = now(), last_error = sqlerrm where id = 1;
  end;
  begin
    update public.iam_sync_state set findings = private.iam_sweep(), findings_at = now() where id = 1;
  exception when others then
    update public.iam_sync_state set findings = jsonb_build_array(jsonb_build_object('level','warning','code','IAM_SWEEP_ERROR','title','ตัวกวาดข้อมูลทำงานไม่สำเร็จ','detail',left(sqlerrm,300),'action','แจ้งผู้ดูแลระบบ')), findings_at = now() where id = 1;
  end;
end $$;
