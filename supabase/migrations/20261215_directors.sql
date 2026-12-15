-- ผู้บริหารสูงสุดตามฝ่าย (Director) 2 ตำแหน่ง · 15 ธ.ค. 2569 · เจ้าของร้านกำหนด
--   Finance & Accounting Director (แทนตำแหน่ง Final Verifier เดิม) · Human Resources Director (ใหม่)
--   กลุ่มระบบ = verifier (ผู้บริหาร: ไม่อยู่ในตาราง/ลงเวลา/เงินเดือน · เห็นทุกสาขา) — ฝ่ายแยกด้วยแผนกของตำแหน่ง
--   ลำดับอนุมัติ: เรื่องคน/เงินเดือน/สิทธิ์ → HR Director → Owner · เอกสาร Finance ขั้นตรวจสุดท้าย → Finance Director → Owner
--   ไม่ให้สิทธิ์ IT (users/admin/settings) · ห้ามลบพนักงาน/สาขา/บัญชี (ตรวจที่ Edge Function backoffice)

-- 1) ฝ่ายของ Director: 'fin' | 'hr' | null — จากตำแหน่งที่กลุ่มระบบ verifier + รหัสแผนก
create or replace function private.director_of(p_emp text)
returns text language sql stable security definer set search_path = '' as $$
  select case when upper(d.department_code) like 'FIN%' then 'fin' when upper(d.department_code) like 'HR%' then 'hr' end
  from backoffice.rows er
  join lateral (select x.* from private.iam_templates x where x.status = 'active' and (x.pid = er.vals->>38
       or (coalesce(er.vals->>38, '') = '' and (x.position_code = er.vals->>39 or (coalesce(er.vals->>39, '') = '' and x.name_th = er.vals->>12)))) limit 1) tp on true
  join public.hr_positions p on p.id::text = tp.pid
  join public.org_departments d on d.id = p.department_id and d.status = 'active'
  where er.sheet = 'พนักงาน' and er.r > 2 and coalesce(p_emp, '') <> '' and er.vals->>0 = p_emp
    and coalesce(er.vals->>13, '') <> 'ลาออก' and tp.role = 'verifier'
  limit 1
$$;
revoke all on function private.director_of(text) from public, anon, authenticated;

-- 2) ตำแหน่ง: Final Verifier → Finance & Accounting Director (ไม่มีคนถืออยู่ · เปลี่ยนรหัสได้) + HR Director ใหม่
update public.hr_positions set position_code = 'DIR_FIN', name_th = 'Finance & Accounting Director', name_en = 'Finance & Accounting Director',
  level = 'Executive', description = 'ผู้บริหารสูงสุดฝ่ายการเงินและบัญชี · ตรวจเอกสารฝ่าย Finance ก่อนส่ง Owner',
  version = version + 1, updated_by = 'Owner (ผ่าน Claude)', updated_at = now()
where position_code = 'FINAL_VERIFIER';

insert into public.hr_positions (position_code, name_th, name_en, department, department_id, level, description, status, created_by, updated_by)
select 'DIR_HR', 'Human Resources Director', 'Human Resources Director', d.name, d.id, 'Executive',
  'ผู้บริหารสูงสุดฝ่ายบุคคล · ตรวจเรื่องพนักงาน เงินเดือน สิทธิ์ ก่อนส่ง Owner', 'active', 'Owner (ผ่าน Claude)', 'Owner (ผ่าน Claude)'
from public.org_departments d where d.department_code = 'HR'
on conflict (position_code) do nothing;

-- 3) สิทธิ์ตามตำแหน่ง (Owner ปรับได้ที่ Settings › Permissions แท็บ Role)
--    เจ้าของร้าน (15 ธ.ค. 2569 ค่ำ): ทั้ง 2 คนดูได้ทุกอย่างเหมือน Owner ยกเว้น IT และการลบ
--    → หลังร้านทุกสิทธิ์ที่ไม่ใช่ IT (ไม่มี users / admin / settings / reqadmin · dash / pnl เซิร์ฟเวอร์หลักล็อกให้ Owner เท่านั้น)
--    Finance: Finance Director = verifier (ตรวจขั้นสุดท้าย + ตรวจเงินเดือน) · HR Director = viewer (ดูทั้งบริษัท ไม่อนุมัติ)
--    อนุมัติยังแยกฝ่าย: ขั้น dir_hr / dir_fin
update public.it_position_permissions c set permission_codes = array['role:verifier','hr','payroll','approve_time','approve_stock','time','schedule_edit','schedule_view','stock','sales','orders','catalog'], branch_scope = 'all',
  version = coalesce(c.version, 0) + 1, updated_by = 'Owner (ผ่าน Claude)', updated_at = now()
from public.hr_positions p where p.id = c.position_id and p.position_code = 'DIR_FIN' and c.application_key = 'cms';

insert into public.it_position_permissions (position_id, application_key, permission_codes, branch_scope, status, updated_by)
select p.id, a.k, a.codes, 'all', 'active', 'Owner (ผ่าน Claude)'
from public.hr_positions p,
  (values ('cms', array['role:verifier','hr','payroll','approve_time','approve_stock','time','schedule_edit','schedule_view','stock','sales','orders','catalog']), ('finance', array['role:viewer'])) a(k, codes)
where p.position_code = 'DIR_HR'
  and not exists (select 1 from public.it_position_permissions x where x.position_id = p.id and x.application_key = a.k);

-- 4) iam_propagate: บทบาท Finance "verifier" อัตโนมัติจาก Role ให้เฉพาะคนที่ไม่มีตำแหน่ง (เดิมให้ทุก verifier → HR Director จะได้ Finance ด้วย)
do $$
declare d text; m text := 'if fin_role = '''' and urole = ''verifier'' then';
begin
  d := pg_get_functiondef('private.iam_propagate'::regproc);
  if position('and u.position_code is null then' in d) > 0 then return; end if;   -- รันซ้ำ: แก้ไปแล้ว
  if position(m in d) = 0 then raise exception 'iam_propagate: ไม่พบจุดแก้ (fallback verifier)'; end if;
  d := replace(d, m, 'if fin_role = '''' and urole = ''verifier'' and u.position_code is null then');
  execute d;
end $$;

-- 5) เห็นเงินเดือน Back Office: HR Manager + Director ทั้ง 2 ฝ่าย (+ Owner + เจ้าตัว · ตัดสินที่เซิร์ฟเวอร์ 73_SalaryPrivacy)
create or replace function private.salary_viewers_sync()
returns text language plpgsql security definer set search_path = '' as $function$
declare v text; cur text;
begin
  select coalesce(string_agg(er.vals->>0, ',' order by er.vals->>0), '') into v
    from backoffice.rows er where er.sheet = 'พนักงาน' and er.r > 2 and coalesce(er.vals->>0, '') <> ''
      and (private.hr_mgr(er.vals->>0) or private.director_of(er.vals->>0) is not null);
  select k.v into cur from backoffice.kv k where k.ns = 'props' and k.k = 'SALARY_BO_VIEWERS';
  if cur is distinct from v then
    insert into backoffice.kv (ns, k, v) values ('props', 'SALARY_BO_VIEWERS', v) on conflict (ns, k) do update set v = excluded.v;
  end if;
  return v;
end $function$;

-- 6) ลำดับอนุมัติ Staff Request: ขั้น HR Manager / Final Verifier → HR Director · จบที่ Owner ตามเดิม
update public.staff_request_flows set steps = '[{"role":"manager","scope":"branch"},{"role":"dir_hr","scope":"all"},{"role":"owner","scope":"all"}]'::jsonb where type = 'access';
update public.staff_request_flows set steps = '[{"role":"manager","scope":"branch"},{"role":"hr","scope":"all"},{"role":"dir_hr","scope":"all"},{"role":"owner","scope":"all"}]'::jsonb where type = 'resign';
update public.staff_request_flows set steps = '[{"role":"manager","scope":"branch"},{"role":"manager","scope":"to_branch"},{"role":"hr","scope":"all"},{"role":"dir_hr","scope":"all"},{"role":"owner","scope":"all"}]'::jsonb where type = 'transfer';
update public.staff_request_flows set steps = '[{"role":"hr","scope":"all"},{"role":"dir_hr","scope":"all"}]'::jsonb where type = 'cert_salary';
update public.staff_request_flows set steps = '[{"role":"dir_hr","scope":"all"},{"role":"owner","scope":"all"}]'::jsonb where type in ('salary_adjust', 'salary_view', 'salary_export');
