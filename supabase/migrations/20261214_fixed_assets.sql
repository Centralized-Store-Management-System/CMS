-- ทะเบียนสินทรัพย์ถาวร (Fixed Asset Management · 14 ธ.ค. 2569 · เจ้าของร้าน)
--  - เกณฑ์ขึ้นทะเบียน: ราคาต่อชิ้นก่อน VAT ≥ 3,000 บาท และใช้งานเกิน 1 ปี (ต่ำกว่านั้น = ค่าใช้จ่าย 5603)
--  - รหัสสินทรัพย์รันอัตโนมัติตามหมวด FA-EQ-0001 · ค่าเสื่อมเส้นตรงรายเดือน (เริ่มตามวันที่ใช้งานจริง) → รายการสิ้นเดือน Dr 5802 Cr 1590
--  - ตัดจำหน่าย (ชำรุด / สูญหาย / ขาย / ทดแทน): ผู้จัดการสาขาแจ้ง → Finance ตรวจ → Owner อนุมัติ → สมุดรายวันลงบัญชีอัตโนมัติ
--  - ซื้อทดแทน: ใบใหม่ผูกกับใบเดิมทั้งสองทาง (มาจากไหน · เมื่อไหร่ · ใครอนุมัติ) กำกับไว้เสมอ
--  - ของเดิมจากเงินลงทุนเปิดร้าน (ตัดจำหน่ายก้อนเดียว 5801 ต่อสาขา) ขึ้นทะเบียนได้แบบ "ของเดิม" — ไม่คิดค่าเสื่อมซ้ำ ไม่ลงบัญชีตอนตัดจำหน่าย
-- ใช้ผ่าน Edge Function finance-api เท่านั้น (ปิดสิทธิ์ anon/authenticated)

create table if not exists finance.asset_settings (
  company_id uuid primary key references finance.companies(id),
  cap_threshold numeric(14,2) not null default 3000 check (cap_threshold >= 0),
  salvage_value numeric(14,2) not null default 1 check (salvage_value >= 0),
  updated_by text, updated_at timestamptz default now()
);

create table if not exists finance.asset_categories (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references finance.companies(id),
  code text not null check (code ~ '^[A-Z]{2,5}$'),
  name text not null,
  useful_life_months integer not null check (useful_life_months between 12 and 600),
  is_active boolean not null default true,
  created_at timestamptz default now(),
  unique (company_id, code)
);

create table if not exists finance.fixed_assets (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references finance.companies(id),
  asset_code text not null,
  name text not null,
  category_id uuid not null references finance.asset_categories(id),
  branch_code text,                 -- สาขา · ว่าง = Back Office
  department_no text,               -- Back Office: รหัสแผนก
  serial_no text, location text, note text,
  acquired_date date not null,
  in_service_date date not null,
  cost numeric(14,2) not null check (cost >= 0),
  salvage_value numeric(14,2) not null default 1 check (salvage_value >= 0),
  useful_life_months integer not null check (useful_life_months between 12 and 600),
  source text not null default 'purchase' check (source in ('purchase', 'legacy')),   -- legacy = ของเดิมในเงินลงทุนเปิดร้าน (ไม่คิดค่าเสื่อมแยก)
  source_document_id uuid references finance.documents(id),
  capitalize_entry_key text,        -- ใบปรับปรุงย้ายจากค่าใช้จ่ายเป็นสินทรัพย์ (fa-cap:<code>)
  replaces_asset_id uuid references finance.fixed_assets(id),
  status text not null default 'active' check (status in ('active', 'disposal_pending', 'disposed')),
  disposed_at date,
  created_by text not null, created_at timestamptz not null default now(),
  updated_by text, updated_at timestamptz,
  unique (company_id, asset_code)
);
create index if not exists fixed_assets_branch on finance.fixed_assets (company_id, branch_code, status);

-- ค่าเสื่อมรายเดือนต่อชิ้น (สร้างพร้อมรายการสิ้นเดือน · นับเข้าค่าเสื่อมสะสมเมื่อสมุดรายวัน source_key ลงบัญชีแล้ว)
create table if not exists finance.asset_depreciation (
  asset_id uuid not null references finance.fixed_assets(id) on delete cascade,
  month text not null check (month ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
  amount numeric(14,2) not null check (amount >= 0),
  source_key text not null,
  created_at timestamptz not null default now(),
  primary key (asset_id, month)
);

create table if not exists finance.asset_disposals (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references finance.companies(id),
  asset_id uuid not null references finance.fixed_assets(id),
  kind text not null check (kind in ('damaged', 'lost', 'sold', 'scrapped')),
  reason text not null,
  event_date date not null,
  proceeds numeric(14,2) not null default 0 check (proceeds >= 0),
  replace_needed boolean not null default false,
  replace_note text,
  files jsonb not null default '[]'::jsonb,
  status text not null default 'reported' check (status in ('reported', 'checked', 'approved', 'returned', 'cancelled')),
  reported_by text not null, reported_at timestamptz not null default now(),
  checked_by text, checked_at timestamptz, check_note text,
  approved_by text, approved_at timestamptz, approve_note text,
  returned_by text, returned_at timestamptz, return_note text,
  book_value numeric(14,2),         -- มูลค่าคงเหลือตอนอนุมัติ
  journal_entry_id uuid references finance.journal_entries(id),
  replacement_asset_id uuid references finance.fixed_assets(id)
);
create index if not exists asset_disposals_asset on finance.asset_disposals (asset_id, status);
create unique index if not exists asset_disposals_open on finance.asset_disposals (asset_id) where status in ('reported', 'checked');

alter table finance.asset_settings enable row level security;
alter table finance.asset_categories enable row level security;
alter table finance.fixed_assets enable row level security;
alter table finance.asset_depreciation enable row level security;
alter table finance.asset_disposals enable row level security;
revoke all on finance.asset_settings, finance.asset_categories, finance.fixed_assets, finance.asset_depreciation, finance.asset_disposals from anon, authenticated;

-- ค่าเริ่มต้นทุกบริษัท
insert into finance.asset_settings (company_id) select id from finance.companies on conflict do nothing;
insert into finance.asset_categories (company_id, code, name, useful_life_months)
select c.id, v.code, v.name, v.life from finance.companies c, (values
  ('EQ', 'เครื่องชงกาแฟ / อุปกรณ์ร้าน', 60), ('IT', 'คอมพิวเตอร์ / POS / อุปกรณ์ IT', 36), ('FUR', 'เฟอร์นิเจอร์ / ของตกแต่ง', 60),
  ('AC', 'เครื่องปรับอากาศ / ระบบไฟฟ้า', 60), ('REN', 'ปรับปรุงพื้นที่เช่า', 60), ('VEH', 'ยานพาหนะ', 60), ('OTH', 'สินทรัพย์อื่น', 60)
) as v(code, name, life)
on conflict (company_id, code) do nothing;

-- ผังบัญชี: ขาดทุน/กำไรจากตัดจำหน่ายสินทรัพย์
insert into finance.chart_of_accounts (company_id, account_code, account_name, account_type, pnl_group, allow_post, wht_type)
select c.id, '5803', 'ขาดทุนจากการตัดจำหน่ายสินทรัพย์', 'expense', 'amort', true, 'none' from finance.companies c
on conflict (company_id, account_code) do nothing;
insert into finance.chart_of_accounts (company_id, account_code, account_name, account_type, pnl_group, allow_post)
select c.id, '4101', 'กำไรจากการขายสินทรัพย์', 'revenue', 'rev_other', true from finance.companies c
on conflict (company_id, account_code) do nothing;
update finance.chart_of_accounts set parent_id = (select p.id from finance.chart_of_accounts p where p.company_id = chart_of_accounts.company_id and p.account_code = '5800')
where account_code = '5803' and parent_id is null;
