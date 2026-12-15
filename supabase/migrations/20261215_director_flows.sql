-- ลำดับอนุมัติตามโครงสร้างจริง (15 ธ.ค. 2569 · เจ้าของร้าน): ตอนนี้มีแค่พนักงานหน้าร้าน + Director 2 คน + Owner — Director ทำงานเองและอนุมัติ
--   HR (Staff Request):  Staff / Manager ยื่น → HR Controller → Owner → HR Controller ดำเนินการ (เดิมมีขั้น Manager สาขา / HR ซึ่งไม่มีคนทำ → ค้าง)
--   Finance (เบิก–เคลียร์): Staff / Manager ขอเบิก → Finance Director เห็นชอบ → Owner อนุมัติ → เคลียร์ → Finance Director ตรวจ → Owner ปิดงาน (finance-api/director-flow.ts)
--   เงินเดือน: HR Director ส่ง (Payroll) → Finance Director ตรวจ → Owner อนุมัติลงบัญชี (ของเดิม · ไม่ต้องแก้)
-- Owner แก้ลำดับได้เองที่ Staff Request › Settings › Approval Flow

-- เจ้าของร้าน (15 ธ.ค. 2569 22:14): HR Controller ตรวจ → Owner อนุมัติ → HR Controller ดำเนินการ + ตรวจเอกสาร → เสร็จ (scope "done")
update public.staff_request_flows set steps = '[{"role":"dir_hr","scope":"all"},{"role":"owner","scope":"all"},{"role":"dir_hr","scope":"done"}]'::jsonb
 where type in ('access', 'resign', 'transfer', 'profile', 'cert', 'cert_salary', 'salary_adjust', 'salary_view', 'salary_export');

-- ชื่อตำแหน่ง (เจ้าของร้าน 15 ธ.ค. 2569 22:14): Director → Controller · รหัส DIR_FIN / DIR_HR เดิม (ไม่เปลี่ยน)
update public.hr_positions set name_th = 'Finance Controller', name_en = 'Finance Controller', version = version + 1, updated_by = 'Owner (ผ่าน Claude)', updated_at = now()
 where position_code = 'DIR_FIN' and name_th <> 'Finance Controller';
update public.hr_positions set name_th = 'HR Controller', name_en = 'HR Controller', version = version + 1, updated_by = 'Owner (ผ่าน Claude)', updated_at = now()
 where position_code = 'DIR_HR' and name_th <> 'HR Controller';
-- ชื่อตำแหน่งที่เก็บในแถวพนักงาน (คอลัมน์ 12 · ใช้แสดงผล) ให้ตรงกับทะเบียน + เพิ่ม ver ให้หน้าจอโหลดใหม่
with p as (select id::text pid, name_th from public.hr_positions where position_code in ('DIR_FIN', 'DIR_HR')),
u as (update backoffice.rows r set vals = private.bo_cell(r.vals, 12, p.name_th) from p
      where r.sheet = 'พนักงาน' and r.r > 2 and r.vals->>38 = p.pid and coalesce(r.vals->>12, '') <> p.name_th returning r.book)
update backoffice.sheets s set ver = ver + 1, updated_at = now() where s.name = 'พนักงาน' and s.book in (select book from u);

-- HR Director = ผู้บริหารฝ่ายบุคคล: นับเป็น HR Manager ด้วย (แก้ข้อบังคับ/ข้อมูลนายจ้างใน hr-forms · เห็นเงินเดือน Back Office)
create or replace function private.hr_mgr(p_emp text)
returns boolean language sql stable security definer set search_path = '' as $function$
  select exists (select 1 from backoffice.rows er
    join lateral (select x.* from public.hr_positions x where x.status='active' and (x.id::text=er.vals->>38 or (coalesce(er.vals->>38,'')='' and (x.position_code=er.vals->>39 or (coalesce(er.vals->>39,'')='' and x.name_th=er.vals->>12)))) limit 1) p on true
    join public.org_departments d on d.id=p.department_id and d.status='active'
    where er.sheet='พนักงาน' and er.r>2 and coalesce(p_emp,'')<>'' and er.vals->>0=p_emp and coalesce(er.vals->>13,'')<>'ลาออก'
      and p.level='Management' and upper(d.department_code) like 'HR%')
  or coalesce(private.director_of(p_emp), '') = 'hr'
$function$;
