-- 15 ธ.ค. 2569 (เจ้าของร้าน)
-- 1) ใบเสร็จหลายใบในการเคลียร์ 1 ครั้ง: finance.expense_receipts (ผ่าน finance-api เท่านั้น)
-- 2) คำขออนุมัติการเดินทาง: documents.expense_kind ('general' | 'travel') + documents.travel (จุดหมาย วันที่ วัตถุประสงค์ ผู้เดินทาง)
-- 3) กำหนดเดือนขอคืนภาษีซื้อ (ตั้งได้ · ค่าเริ่ม 6 เดือนนับจากเดือนของใบกำกับ — ให้นักบัญชียืนยัน)
create table if not exists finance.expense_receipts (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references finance.companies(id),
  document_id uuid not null references finance.documents(id) on delete cascade,
  line_no int not null,
  receipt_type text not null check (receipt_type in ('full', 'abbreviated', 'none')),
  vendor_name text,
  partner_id uuid references finance.partners(id),
  tax_invoice_no text check (tax_invoice_no is null or char_length(tax_invoice_no) <= 40),
  receipt_date date,
  amount numeric(14,2) not null check (amount > 0),
  vat_rate numeric(5,2) not null default 0,
  base_amount numeric(14,2) not null,
  vat_amount numeric(14,2) not null default 0,
  claimable boolean not null default false,
  account_code text not null,
  file_id uuid references finance.document_files(id),
  created_by text,
  created_at timestamptz not null default now(),
  unique (document_id, line_no)
);
create index if not exists expense_receipts_doc on finance.expense_receipts (document_id);
create index if not exists expense_receipts_inv on finance.expense_receipts (company_id, partner_id, upper(trim(tax_invoice_no))) where tax_invoice_no is not null;
alter table finance.expense_receipts enable row level security;
revoke all on finance.expense_receipts from anon, authenticated;

alter table finance.documents add column if not exists expense_kind text not null default 'general';
alter table finance.documents add column if not exists travel jsonb;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'documents_expense_kind_chk') then
    alter table finance.documents add constraint documents_expense_kind_chk check (expense_kind in ('general', 'travel'));
  end if;
end $$;
comment on column finance.documents.expense_kind is 'general = ค่าใช้จ่ายทั่วไป · travel = คำขออนุมัติการเดินทาง (แยกรายงาน)';
comment on column finance.documents.travel is '{destination, start_date, end_date, purpose, travelers}';

alter table finance.company_tax_profiles add column if not exists input_vat_claim_months int not null default 6;
