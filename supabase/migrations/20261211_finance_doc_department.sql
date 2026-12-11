-- เอกสารการเงิน: ประทับแผนกของผู้สร้าง (department) ตอนสร้าง (11 ธ.ค. 2569)
-- เจ้าของเลิกใช้คำว่า "ส่วนกลาง" → เอกสารที่ไม่สังกัดสาขาแสดงเป็น "Back Office · <แผนก>"
-- ประทับไว้ในเอกสาร (เหมือน branch_code) ไม่เดาจากแผนกปัจจุบันของผู้สร้าง → ย้ายแผนกทีหลัง เอกสารไม่ย้ายตาม
-- Owner = 'ผู้บริหาร' (สังกัดผู้บริหาร ตาม AGENTS.md) · ใบเก่า = แผนกปัจจุบันของผู้สร้าง (ยังไม่มีประวัติย้ายแผนก)
-- เปลี่ยนเฉพาะคอลัมน์ใหม่ (ไม่แตะยอดเงิน/สถานะ) · เอกสารที่ลงบัญชีแล้วถูกล็อก → ปิด guard ชั่วคราวในทรานแซกชันนี้เท่านั้น + audit

alter table finance.documents add column if not exists department text;

create temp table _fin_dept_fix on commit drop as
select d.id, d.company_id,
  case when d.created_by = 'owner' then 'ผู้บริหาร' else (
    select nullif(trim(pos.department), '') from backoffice.rows usr
    join backoffice.rows emp on emp.sheet = 'พนักงาน' and emp.r > 2 and (emp.vals->>0) = nullif(trim(usr.vals->>4), '')
    join public.hr_positions pos on pos.position_code = nullif(trim(emp.vals->>39), '')
    where usr.sheet = 'ผู้ใช้ระบบ (Users)' and usr.r > 2 and 'u:' || (usr.vals->>0) = d.created_by limit 1) end as department
from finance.documents d
where d.department is null;

delete from _fin_dept_fix where department is null;

alter table finance.documents disable trigger trg_documents_guard_posted;
update finance.documents d set department = f.department from _fin_dept_fix f where d.id = f.id and d.department is null;
alter table finance.documents enable trigger trg_documents_guard_posted;

insert into finance.audit_events (company_id, actor_ref, action, entity_type, entity_id, before_data, after_data, request_id)
select company_id, 'system', 'backfill_department', 'document', id::text, jsonb_build_object('department', null),
       jsonb_build_object('department', department, 'why', 'แผนกของผู้สร้าง (คอลัมน์ใหม่)'), 'migration:20261211_finance_doc_department'
from _fin_dept_fix;
