-- ภาษีขายจากยอดขายหน้าร้าน (15 ธ.ค. 2569)
-- เดิม: สมุดรายวันยอดขายสิ้นเดือน (source_type = 'sales') ลง Cr 2100 ภาษีขาย แต่ไม่มีแถวใน tax_transactions
--   → รายงานภาษีขาย + ภ.พ.30 ไม่มียอดขายหน้าร้าน (ภาษีขายค้างในบัญชี 2100)
-- ใหม่: ลงบัญชียอดขายแล้ว (posted) → สร้างแถวภาษีขาย 1 แถว/สมุดรายวัน (ผูก journal_entry_id · ไม่มีเอกสาร)
--   กลับรายการ (reversed) ก่อนยื่น → ลบแถวที่ยังไม่ยื่น · ยื่นแล้วคงไว้ (ต้องยกเลิกการอนุมัติแบบก่อน)
alter table finance.tax_transactions alter column document_id drop not null;
alter table finance.tax_transactions add column if not exists journal_entry_id uuid references finance.journal_entries(id) on delete restrict;
alter table finance.tax_transactions drop constraint if exists tax_transactions_source_check;
alter table finance.tax_transactions add constraint tax_transactions_source_check check (document_id is not null or journal_entry_id is not null);
create unique index if not exists tax_transactions_journal_uq on finance.tax_transactions (journal_entry_id, tax_type) where journal_entry_id is not null;

create or replace function finance.sales_vat_sync(p_journal uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare je record; v_vat numeric; v_base numeric;
begin
  select id, company_id, status, source_type, journal_date into je from finance.journal_entries where id = p_journal;
  if not found or je.source_type is distinct from 'sales' then return; end if;
  if je.status = 'posted' then
    select coalesce(sum(case when a.system_key = 'vat_output' then l.credit - l.debit end), 0),
           coalesce(sum(case when a.account_type = 'revenue' then l.credit - l.debit end), 0)
      into v_vat, v_base
      from finance.journal_lines l join finance.chart_of_accounts a on a.id = l.account_id
      where l.journal_entry_id = je.id;
    if round(v_vat, 2) <> 0 then
      insert into finance.tax_transactions (company_id, document_id, journal_entry_id, tax_type, tax_period, tax_base, tax_rate, tax_amount, counterparty_id, tax_form_code, status)
      values (je.company_id, null, je.id, 'vat_output', to_char(je.journal_date, 'YYYY-MM'), round(v_base, 2),
              case when v_base <> 0 then round(v_vat * 100 / v_base) else 7 end, round(v_vat, 2), null, 'PP30', 'reviewed')
      on conflict (journal_entry_id, tax_type) where journal_entry_id is not null do nothing;
    end if;
  elsif je.status in ('reversed', 'voided', 'rejected', 'draft', 'pending_review') then
    delete from finance.tax_transactions where journal_entry_id = je.id and status in ('unreviewed', 'reviewed')
      and id not in (select source_tax_transaction_id from finance.tax_filing_lines where source_tax_transaction_id is not null);
  end if;
end $$;

create or replace function finance.trg_sales_vat() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.source_type = 'sales' then perform finance.sales_vat_sync(new.id); end if;
  return null;
end $$;

-- รันตอน commit (บรรทัดสมุดรายวันครบแล้ว)
drop trigger if exists trg_journal_entries_sales_vat on finance.journal_entries;
create constraint trigger trg_journal_entries_sales_vat after insert or update of status on finance.journal_entries
  deferrable initially deferred for each row execute function finance.trg_sales_vat();

revoke all on function finance.sales_vat_sync(uuid) from public, anon, authenticated;
revoke all on function finance.trg_sales_vat() from public, anon, authenticated;

-- ยอดขายที่ลงบัญชีไปแล้ว
select finance.sales_vat_sync(id) from finance.journal_entries where source_type = 'sales' and status = 'posted';
