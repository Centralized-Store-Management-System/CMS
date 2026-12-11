-- เอกสารการเงิน: ประทับสาขา (branch_code) ให้เอกสารเก่าที่ยังว่าง (11 ธ.ค. 2569)
-- ปัญหา: ฟอร์มขอเบิกไม่ส่งสาขา → branch_code ว่างทุกใบ → ระบบเดาสาขาจาก "สาขาปัจจุบันของผู้สร้าง"
--        ย้ายสาขาพนักงานแล้ว เอกสารเก่าย้ายตามไปด้วย (เช่น ย้าย Pae B0001 → B0002 เอกสารเดิมของ B0001 ไปโผล่ที่ B0002)
-- แก้: สาขา ณ ตอนสร้าง = ถ้ามีคำขอย้ายสาขา (Staff Request transfer) ที่มีผล "หลัง" สร้างเอกสาร → สาขาเดิมก่อนย้าย
--      ไม่มี → สาขาปัจจุบัน · Owner / Back office (ไม่สังกัดสาขา) = ว่าง = ส่วนกลาง
-- เปลี่ยนเฉพาะคอลัมน์ branch_code ของแถวที่ยังว่าง (ไม่แตะยอดเงิน/สถานะ) · บันทึก audit ทุกใบ
-- เอกสารที่ลงบัญชีแล้วถูกล็อกด้วย trg_documents_guard_posted → ปิดชั่วคราวในทรานแซกชันนี้เท่านั้น

create temp table _fin_branch_fix on commit drop as
with prof as (
  select 'u:' || (usr.vals->>0) as ref, nullif(trim(usr.vals->>4), '') as emp_id,
         coalesce(nullif(trim(usr.vals->>5), ''), nullif(trim(emp.vals->>3), '')) as cur
  from backoffice.rows usr
  left join backoffice.rows emp on emp.sheet = 'พนักงาน' and emp.r > 2 and (emp.vals->>0) = nullif(trim(usr.vals->>4), '')
  where usr.sheet = 'ผู้ใช้ระบบ (Users)' and usr.r > 2
)
select d.id, d.company_id, coalesce((
    select nullif(sr.branch, '') from public.staff_requests sr
    where sr.type = 'transfer' and sr.status = 'done' and sr.emp_id = p.emp_id and sr.applied_at > d.created_at
    order by sr.applied_at limit 1), p.cur) as branch
from finance.documents d
join prof p on p.ref = d.created_by
where nullif(d.branch_code, '') is null;

delete from _fin_branch_fix where branch is null;

alter table finance.documents disable trigger trg_documents_guard_posted;
update finance.documents d set branch_code = f.branch from _fin_branch_fix f where d.id = f.id and nullif(d.branch_code, '') is null;
alter table finance.documents enable trigger trg_documents_guard_posted;

insert into finance.audit_events (company_id, actor_ref, action, entity_type, entity_id, before_data, after_data, request_id)
select company_id, 'system', 'backfill_branch', 'document', id::text, jsonb_build_object('branch_code', null),
       jsonb_build_object('branch_code', branch, 'why', 'สาขา ณ ตอนสร้างเอกสาร (เดิมว่าง)'), 'migration:20261211_finance_doc_branch_backfill'
from _fin_branch_fix;
