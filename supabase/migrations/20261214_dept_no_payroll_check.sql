-- รหัสแผนกถาวร + ขั้น Finance ตรวจเงินเดือนก่อน Owner (14 ธ.ค. 2569 · เจ้าของร้าน)
-- 1) แผนกมี "รหัสแผนก" รันเลขเอง D01, D02 … (ห้ามเปลี่ยน) · เอกสาร/สมุดรายวัน Finance อ้างรหัส ไม่ใช่ชื่อ → เปลี่ยนชื่อแผนกไม่กระทบงบ
--    D00 = ผู้บริหาร (Owner · ไม่มีแถวในตาราง) · เปลี่ยนชื่อแผนก = ชื่อในตำแหน่งงาน (hr_positions.department) เปลี่ยนตาม
-- 2) เงินเดือน: HR ส่ง → Finance ตรวจ (checked_by) → Owner อนุมัติลงบัญชี → P&L

-- ---------- 1. รหัสแผนก ----------
alter table public.org_departments add column if not exists dept_no text;
with o as (
  select id, row_number() over (order by created_at, department_code) as n
  from public.org_departments where coalesce(dept_no, '') = ''
), base as (select coalesce(max(nullif(regexp_replace(dept_no, '\D', '', 'g'), '')::int), 0) as b from public.org_departments)
update public.org_departments d set dept_no = 'D' || lpad((base.b + o.n)::text, 2, '0')
from o, base where o.id = d.id;
create unique index if not exists org_departments_dept_no_key on public.org_departments (dept_no);

create or replace function private.org_dept_no_assign() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    if coalesce(new.dept_no, '') = '' then
      perform pg_advisory_xact_lock(hashtext('org_dept_no'));
      select 'D' || lpad((coalesce(max(nullif(regexp_replace(dept_no, '\D', '', 'g'), '')::int), 0) + 1)::text, 2, '0')
        into new.dept_no from public.org_departments;
    end if;
  elsif old.dept_no is not null and new.dept_no is distinct from old.dept_no then
    new.dept_no := old.dept_no;   -- รหัสแผนกห้ามเปลี่ยน
  end if;
  return new;
end $$;
drop trigger if exists org_departments_dept_no on public.org_departments;
create trigger org_departments_dept_no before insert or update on public.org_departments
  for each row execute function private.org_dept_no_assign();

-- เปลี่ยนชื่อแผนก → ชื่อในตำแหน่งงานเปลี่ยนตาม (เดิมไม่ตาม = ต้นเหตุข้อมูลเพี้ยน)
create or replace function private.org_dept_rename() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.name is distinct from old.name then
    update public.hr_positions set department = new.name where department_id = new.id and department is distinct from new.name;
  end if;
  return new;
end $$;
drop trigger if exists org_departments_rename on public.org_departments;
create trigger org_departments_rename after update of name on public.org_departments
  for each row execute function private.org_dept_rename();

-- ชื่อแผนก (ณ ตอนนั้น) → รหัสแผนก · ใช้เติมข้อมูลเดิม
create or replace function private.dept_no_of(p_name text) returns text
language sql stable security definer set search_path = '' as $$
  select case when nullif(trim(p_name), '') is null then null
              when trim(p_name) = 'ผู้บริหาร' then 'D00'
              else (select d.dept_no from public.org_departments d
                     where d.name = trim(p_name) or upper(d.department_code) = upper(trim(p_name))
                     order by d.status = 'active' desc limit 1) end
$$;
revoke all on function private.dept_no_of(text) from public, anon, authenticated;

-- ---------- 2. Finance อ้างรหัสแผนก ----------
alter table finance.documents add column if not exists department_no text;
alter table finance.journal_entries add column if not exists department_no text;
-- เติมรหัสให้เฉพาะรายการที่ยังไม่ล็อก (ลงบัญชีแล้ว = แก้ไม่ได้ตามกติกาบัญชี · finance-api เทียบชื่อ→รหัสตอนอ่านแทน)
update finance.documents set department_no = private.dept_no_of(department)
  where department_no is null and department is not null and status not in ('posted', 'paid', 'submitted', 'closed', 'reversed');
update finance.journal_entries set department_no = private.dept_no_of(department)
  where department_no is null and department is not null and status not in ('posted', 'paid', 'submitted', 'closed', 'reversed');
create index if not exists documents_department_no_idx on finance.documents (company_id, department_no);

-- ---------- 3. ขั้น Finance ตรวจ (เงินเดือน) ----------
alter table finance.journal_entries add column if not exists checked_by text;
alter table finance.journal_entries add column if not exists checked_at timestamptz;
