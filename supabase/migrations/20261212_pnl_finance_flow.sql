-- กำไรขาดทุนอ่านจาก Finance ทั้งหมด (12 ธ.ค. 2569 · เจ้าของร้าน: "รายจ่ายต้องมาจากขา Finance หลังอนุมัติ")
-- 1) รหัสรายจ่ายครบสำหรับร้านกาแฟ  2) บัญชีค้างจ่ายเงินเดือน  3) สมุดรายวันจากระบบ (เงินเดือน / วัตถุดิบ / ตัดจำหน่าย / ยอดขาย) มีสาขา
-- 4) บิลประจำเดือน: Owner ตั้งบิลต้นแบบ → ทุกต้นเดือนระบบสร้างบิลใหม่ "รออนุมัติ" ให้ (ไม่แก้เอกสารเดิม)

-- 1) รหัสเพิ่ม (รหัสเดิมไม่เปลี่ยน)
with c as (select id from finance.companies),
v(code, name, typ, parent, grp) as (values
  ('5004','บรรจุภัณฑ์ (แก้ว ฝา หลอด ถุง)','expense','5000','cogs_extra'),
  ('5005','น้ำแข็ง','expense','5000','cogs_extra'),
  ('5006','ส่วนต่างจากการตรวจนับสต็อก','expense','5000','cogs'),
  ('5107','ค่าจ้างรายวัน / พาร์ทไทม์','expense','5100','salary'),
  ('5108','ค่าฝึกอบรมพนักงาน','expense','5100','welfare'),
  ('5109','ค่าจัดหาพนักงาน','expense','5100','welfare'),
  ('5203','ค่าประกันภัยร้าน','expense','5200','occupancy'),
  ('5304','ค่าแก๊ส','expense','5300','occupancy'),
  ('5603','อุปกรณ์ชิ้นเล็ก (ไม่เป็นทรัพย์สิน)','expense','5600','operating'),
  ('5604','ทำความสะอาด / กำจัดแมลง','expense','5600','operating'),
  ('5605','สัญญาบำรุงรักษา','expense','5600','operating'),
  ('5802','ค่าเสื่อมราคาอุปกรณ์','expense','5800','amort'),
  ('5903','ค่าทำบัญชี / ที่ปรึกษา','expense','5900','operating'),
  ('5904','เครื่องเขียน / สำนักงาน','expense','5900','operating'),
  ('5905','ค่าซอฟต์แวร์ / ระบบ','expense','5900','operating'),
  ('2201','เงินเดือนค้างจ่าย','liability','2200',null),
  ('2202','ประกันสังคมค้างจ่าย','liability','2200',null),
  ('2203','ภาษีเงินได้พนักงานค้างจ่าย','liability','2200',null),
  ('2204','รายการหักพนักงานค้างจ่าย','liability','2200',null))
insert into finance.chart_of_accounts (company_id, account_code, account_name, account_type, parent_id, pnl_group)
select c.id, v.code, v.name, v.typ, p.id, v.grp
from c cross join v
left join finance.chart_of_accounts p on p.company_id = c.id and p.account_code = v.parent
on conflict (company_id, account_code) do update set pnl_group = excluded.pnl_group;
-- วัตถุดิบเข้าสต็อกต้องลง 1200 (สินทรัพย์) ไม่ใช่ค่าใช้จ่าย — กันนับซ้ำกับต้นทุนจากสต็อก
update finance.chart_of_accounts set description = 'ซื้อวัตถุดิบเข้าสต็อก (ต้นทุนเข้างบตอนเบิกใช้)' where account_code = '1200' and description is null;
update finance.chart_of_accounts set description = 'เฉพาะของที่ไม่ได้ลงสต็อก' where account_code = '5003' and description is null;

-- 2) สมุดรายวันจากระบบ: ที่มาใหม่ + สาขา/แผนก + กุญแจกันสร้างซ้ำ
alter table finance.journal_entries drop constraint if exists journal_entries_source_type_check;
alter table finance.journal_entries add constraint journal_entries_source_type_check check (source_type = any (array[
  'manual','document','payment','reversal','tax','opening','expense_clearance','payroll','stock','amort','sales']));
alter table finance.journal_entries add column if not exists branch_code text;
alter table finance.journal_entries add column if not exists department text;
alter table finance.journal_entries add column if not exists source_key text;
create unique index if not exists journal_entries_source_key_live
  on finance.journal_entries (company_id, source_key) where source_key is not null and status in ('draft','pending_review','posted');

-- 3) บิลประจำเดือน
create table if not exists finance.recurring_templates (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references finance.companies(id),
  document_id uuid not null references finance.documents(id),
  active boolean not null default true,
  created_by text not null, created_at timestamptz not null default now(),
  stopped_by text, stopped_at timestamptz,
  unique (document_id)
);
create table if not exists finance.recurring_runs (
  template_id uuid not null references finance.recurring_templates(id),
  month text not null check (month ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
  document_id uuid not null references finance.documents(id),
  created_at timestamptz not null default now(),
  primary key (template_id, month)
);
alter table finance.recurring_templates enable row level security;
alter table finance.recurring_runs enable row level security;
revoke all on finance.recurring_templates, finance.recurring_runs from public, anon, authenticated;

-- สร้างบิลของเดือนปัจจุบันจากบิลต้นแบบที่เปิดอยู่ (สถานะ "รออนุมัติ" · Owner อนุมัติแล้วจึงลงบัญชี)
create or replace function private.fin_recurring_run()
returns integer language plpgsql security definer set search_path = '' as $$
declare
  t record; m text; k text; y int; mo int; dd date; n bigint; pfx text; new_id uuid; made int := 0;
begin
  m := to_char((now() at time zone 'Asia/Bangkok')::date, 'YYYY-MM');
  y := split_part(m, '-', 1)::int; mo := split_part(m, '-', 2)::int; k := replace(m, '-', '');
  for t in
    select rt.id as tid, d.* from finance.recurring_templates rt join finance.documents d on d.id = rt.document_id
    where rt.active and d.status in ('approved', 'posted') and to_char(d.document_date, 'YYYY-MM') < m
      and not exists (select 1 from finance.recurring_runs r where r.template_id = rt.id and r.month = m)
  loop
    dd := make_date(y, mo, 1) + (least(extract(day from t.document_date)::int,
            extract(day from (make_date(y, mo, 1) + interval '1 month - 1 day'))::int) - 1);
    insert into finance.document_sequences (company_id, document_type, prefix, date_pattern, next_number, padding, reset_frequency, last_reset_key)
      values (t.company_id, t.document_type, case t.document_type when 'bill' then 'BIL' when 'expense' then 'EXP' when 'payment_voucher' then 'PV' else 'DOC' end, 'YYYYMM', 2, 4, 'monthly', k)
      on conflict (company_id, document_type) do update set
        next_number = case when finance.document_sequences.last_reset_key = k then finance.document_sequences.next_number + 1 else 2 end,
        last_reset_key = k
      returning next_number - 1, prefix into n, pfx;
    insert into finance.documents (company_id, document_type, document_number, document_date, partner_id, status, currency_code,
        subtotal, discount_total, vat_total, wht_total, grand_total, reference, notes, branch_code, department, created_by, submitted_by)
      values (t.company_id, t.document_type, pfx || '-' || k || '-' || lpad(n::text, 4, '0'), dd, t.partner_id, 'pending_review', t.currency_code,
        t.subtotal, t.discount_total, t.vat_total, t.wht_total, t.grand_total, t.reference,
        left('บิลประจำเดือน (สร้างอัตโนมัติจาก ' || t.document_number || ')' || coalesce(' · ' || t.notes, ''), 2000),
        t.branch_code, t.department, 'system', 'system')
      returning id into new_id;
    insert into finance.document_lines (document_id, line_no, description, quantity, unit_price, discount_amount, tax_code, vat_rate, vat_amount, wht_type, wht_rate, wht_amount, account_code, line_total)
      select new_id, line_no, description, quantity, unit_price, discount_amount, tax_code, vat_rate, vat_amount, wht_type, wht_rate, wht_amount, account_code, line_total
      from finance.document_lines where document_id = t.id;
    insert into finance.recurring_runs (template_id, month, document_id) values (t.tid, m, new_id);
    insert into finance.approval_events (company_id, entity_type, entity_id, action, actor_ref, note, request_id)
      values (t.company_id, 'document', new_id, 'submitted', 'system', 'บิลประจำเดือน ' || m, 'recurring:' || m);
    insert into finance.audit_events (company_id, actor_ref, action, entity_type, entity_id, after_data, request_id)
      values (t.company_id, 'system', 'create', 'document', new_id::text, jsonb_build_object('recurring_of', t.document_number, 'month', m), 'recurring:' || m);
    made := made + 1;
  end loop;
  return made;
end $$;
revoke all on function private.fin_recurring_run() from public, anon, authenticated;

select cron.unschedule(jobid) from cron.job where jobname = 'finance-recurring-bills';
select cron.schedule('finance-recurring-bills', '7 17,23 * * *', 'select private.fin_recurring_run()');   -- 00:07 และ 06:07 เวลาไทย
