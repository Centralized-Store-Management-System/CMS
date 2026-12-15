-- เงินเดือน ช่วงจ่ายเงิน (15 ธ.ค. 2569 · เจ้าของร้าน): Owner อนุมัติ → Finance Controller จ่าย + หลักฐาน → HR Controller ยืนยัน → เสร็จ
-- 1 เดือน = 1 รายการ (ยกเลิกแล้วทำใหม่ได้) · ใช้ผ่าน finance-api เท่านั้น (payroll-pay.ts)
create table if not exists finance.payroll_payments (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references finance.companies(id),
  month text not null check (month ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
  status text not null default 'paid' check (status in ('paid', 'confirmed', 'cancelled')),
  amount numeric(14,2) not null check (amount > 0),
  payment_date date not null,
  account_id uuid not null references finance.chart_of_accounts(id),
  reference text not null,
  note text,
  journal_entry_id uuid references finance.journal_entries(id),
  paid_by text not null,
  paid_at timestamptz not null default now(),
  confirmed_by text,
  confirmed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists payroll_payments_live on finance.payroll_payments (company_id, month) where status <> 'cancelled';
alter table finance.payroll_payments enable row level security;
revoke all on finance.payroll_payments from anon, authenticated;
