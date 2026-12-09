-- โครงสร้างองค์กร: ทุกแผนกต้องมีตำแหน่งระดับ Manager และ Staff · ทุกตำแหน่งต้องมีแผนก + Role (Manager / Assistant Manager / Staff)
-- (เจ้าของร้านกำหนด 9 ธ.ค. 2569: Role = ระดับในแผนก แยกจากชื่อตำแหน่ง) → ข้อตรวจใน IT Monitor ทุกนาที
-- ตำแหน่งที่ตั้ง Role ระบบเป็น verifier (Final Verifier) เป็นตำแหน่งพิเศษ ไม่ต้องอยู่ในระดับ
create or replace function private.org_findings()
returns jsonb language sql stable set search_path = '' as $$
  with pos as (
    select p.id, p.name_th, p.department_id, p.level,
      exists (select 1 from public.it_position_permissions x where x.position_id = p.id and x.application_key = 'cms' and x.status = 'active' and 'role:verifier' = any(x.permission_codes)) as special
    from public.hr_positions p where p.status = 'active'
  ), dep as (
    select d.name,
      exists (select 1 from pos where pos.department_id = d.id and pos.level = 'Management') as has_mgr,
      exists (select 1 from pos where pos.department_id = d.id and pos.level = 'Staff') as has_staff
    from public.org_departments d where d.status = 'active'
  ), noroles as (
    select name_th from pos where not special and (department_id is null or coalesce(level, '') not in ('Management', 'Supervisory', 'Staff'))
  )
  select coalesce(jsonb_agg(f), '[]'::jsonb) from (
    select jsonb_build_object('level', 'warning', 'code', 'ORG_DEPT_INCOMPLETE', 'title', 'แผนกยังไม่มีตำแหน่งครบทั้ง Manager และ Staff',
      'detail', string_agg(name || ' (ขาด ' || concat_ws(' + ', case when not has_mgr then 'Manager' end, case when not has_staff then 'Staff' end) || ')', ', ' order by name),
      'action', 'สร้างตำแหน่งที่ HR › Positions แล้วเลือกแผนก + Role · สิทธิ์ตั้งที่ Settings › Permissions › Role') f
    from dep where not (has_mgr and has_staff) having count(*) > 0
    union all
    select jsonb_build_object('level', 'warning', 'code', 'ORG_POSITION_NO_ROLE', 'title', 'ตำแหน่งที่ยังไม่ระบุแผนก หรือ Role (Manager / Assistant Manager / Staff)',
      'detail', count(*) || ' ตำแหน่ง: ' || string_agg(name_th, ', ' order by name_th),
      'action', 'แก้ที่ HR › Positions → เลือกแผนก + Role ไม่งั้นสิทธิ์ตาม Role ของแผนกจะไม่ถูกใช้') f
    from noroles having count(*) > 0
  ) x
$$;

create or replace function private.iam_auto_cycle()
returns void language plpgsql set search_path = '' as $$
begin
  begin
    perform private.iam_propagate(true);
  exception when others then
    update public.iam_sync_state set last_run_at = now(), last_error = sqlerrm where id = 1;
  end;
  begin
    perform private.sr_apply_due();
    perform private.sr_grants_sync();
    perform private.sr_housekeep();
  exception when others then
    update public.iam_sync_state set last_error = 'staff-request: ' || sqlerrm where id = 1;
  end;
  begin
    update public.iam_sync_state set findings = private.iam_sweep() || private.sr_findings() || private.ot_findings() || private.org_findings(), findings_at = now() where id = 1;
  exception when others then
    update public.iam_sync_state set findings = jsonb_build_array(jsonb_build_object('level','warning','code','IAM_SWEEP_ERROR','title','ตัวกวาดข้อมูลทำงานไม่สำเร็จ','detail',left(sqlerrm,300),'action','แจ้งผู้ดูแลระบบ')), findings_at = now() where id = 1;
  end;
end $$;
