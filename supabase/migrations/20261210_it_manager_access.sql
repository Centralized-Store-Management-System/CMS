-- ระบบ IT (แอป Owner) สำหรับ Role Manager ของแผนก IT (เจ้าของร้านกำหนด 10 ธ.ค. 2569)
-- ตัดสินจากข้อมูลจริงทุกครั้ง: บัญชีผู้ใช้ (ไม่ปิด) → พนักงาน (ไม่ลาออก) → ตำแหน่ง (Active) → แผนก IT (รหัสขึ้นต้น IT) + Role Manager (level Management)
-- ผูกกับ Role ไม่ผูกกับคน: ย้ายตำแหน่ง / ลาออก / ปิดบัญชี = สิทธิ์หายทันที · Edge Function ของระบบ IT เรียกฟังก์ชันนี้ (ไม่เชื่อหน้าเว็บ)
-- ตำแหน่งจับคู่แบบเดียวกับ private.iam_propagate (positionId → positionCode → ชื่อ)
create or replace function private.it_access(p_uid text)
returns text language sql stable security definer set search_path = '' as $$
  select case when exists (
    select 1
    from backoffice.rows ur
    join backoffice.rows er on er.sheet = 'พนักงาน' and er.r > 2 and er.vals->>0 = ur.vals->>4 and coalesce(er.vals->>13, '') <> 'ลาออก'
    join lateral (
      select x.* from public.hr_positions x
      where x.status = 'active' and (x.id::text = er.vals->>38
         or (coalesce(er.vals->>38, '') = '' and (x.position_code = er.vals->>39 or (coalesce(er.vals->>39, '') = '' and x.name_th = er.vals->>12))))
      limit 1) p on true
    join public.org_departments d on d.id = p.department_id and d.status = 'active'
    where ur.sheet = 'ผู้ใช้ระบบ (Users)' and ur.r > 2 and coalesce(p_uid, '') <> '' and ur.vals->>0 = p_uid
      and coalesce(ur.vals->>8, '') <> 'disabled'
      and p.level = 'Management' and upper(d.department_code) like 'IT%'
  ) then 'it' end
$$;
revoke all on function private.it_access(text) from public, anon, authenticated;
comment on function private.it_access(text) is 'ระบบ IT: คืน it ถ้าบัญชีนี้เป็น Role Manager ของแผนก IT (ใช้ใน Edge Function it-monitor / it-intelligence-network / it-ai-ops / it-ops-*)';
