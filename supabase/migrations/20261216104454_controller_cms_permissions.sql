-- Finance Controller (DIR_FIN) สิทธิ์หลังร้าน (16 ธ.ค. 2569 · เจ้าของร้าน)
-- Controller เทียบ Owner เฉพาะงาน Finance ของตนเอง · สิทธิ์ระบบ/Staff Request/HR และอนุมัติเวลา = เจ้าของระบบตามบทบาทเดิม
-- เอาสิทธิ์ที่ไม่ใช่ขอบเขต Finance ออกจากตำแหน่ง DIR_FIN เท่านั้น:
--   admin / reqadmin       = ดูแลระบบและตั้งค่า Staff Request / Approval Flow
--   approve_time / schedule_edit = อนุมัติเวลาและแก้ตารางงาน (ขอบเขต HR)
-- คงสิทธิ์ Finance และสิทธิ์งานทั่วไปที่เจ้าของกำหนดไว้ เช่น hr, payroll, approve_stock,
-- time, schedule_view, stock, sales, orders และ catalog ตาม permission_codes ปัจจุบัน

update public.it_position_permissions c
   set permission_codes = array(
         select x
           from unnest(c.permission_codes) with ordinality t(x, o)
          where x not in ('admin', 'reqadmin', 'approve_time', 'schedule_edit')
          order by o
       ),
       version = coalesce(c.version, 0) + 1,
       updated_at = now()
  from public.hr_positions p
 where p.id = c.position_id
   and p.position_code = 'DIR_FIN'
   and c.application_key = 'cms'
   and c.status = 'active'
   and c.permission_codes && array['admin', 'reqadmin', 'approve_time', 'schedule_edit']::text[];

-- IAM Template เป็นแหล่งสิทธิ์ที่ private.iam_propagate นำไปเขียนให้บัญชีผู้ใช้ (backoffice Users)
-- ต้องถอนจาก Template ด้วย ไม่เช่นนั้นรอบ Auto-propagate จะนำสิทธิ์เดิมกลับมาอีก
update private.iam_templates t
   set perms = array_to_string(array(
         select btrim(x)
           from unnest(string_to_array(coalesce(t.perms, ''), ',')) with ordinality p(x, o)
          where btrim(x) <> ''
            and btrim(x) not in ('admin', 'reqadmin', 'approve_time', 'schedule_edit')
          order by o
       ), ',')
 where t.position_code = 'DIR_FIN'
   and t.status = 'active'
   and exists (
     select 1
       from unnest(string_to_array(coalesce(t.perms, ''), ',')) as p(x)
      where btrim(x) in ('admin', 'reqadmin', 'approve_time', 'schedule_edit')
   );
