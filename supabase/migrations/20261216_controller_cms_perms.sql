-- Finance Controller (DIR_FIN) สิทธิ์หลังร้าน (16 ธ.ค. 2569 · เจ้าของร้าน)
-- Controller 2 ฝ่าย = เทียบ Owner เฉพาะฝ่ายตัวเอง · ตั้งค่า/สิทธิ์/Approval Flow/IT = Owner คนเดียว
-- เอาออก: admin (System Admin = งาน IT) · reqadmin (ตั้งค่า Staff Request / Approval Flow)
--         approve_time · schedule_edit (งานจัดการ HR = HR Controller) — Finance Controller ยังดูพนักงาน/เวลา/ตารางได้
update public.it_position_permissions c
   set permission_codes = array(select x from unnest(c.permission_codes) with ordinality t(x, o)
                                 where x not in ('admin', 'reqadmin', 'approve_time', 'schedule_edit') order by o),
       version = coalesce(c.version, 0) + 1, updated_at = now()
  from public.hr_positions p
 where p.id = c.position_id and p.position_code = 'DIR_FIN'
   and c.application_key = 'cms' and c.status = 'active';
