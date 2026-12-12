-- รหัสรายจ่ายกลาง + หมวดในหน้ากำไรขาดทุน + เก็บข้อมูลปิดเดือนกำไรขาดทุน (12 ธ.ค. 2569 · เจ้าของร้าน)
-- รหัส = บัญชีย่อย 4 หลักในผังบัญชี Finance ใช้ชุดเดียวกันทุกระบบ (ใบเบิก · บิล · รายจ่ายหลังร้าน · หน้ากำไรขาดทุน)
-- pnl_group บอกว่าบัญชีอยู่หมวดไหนของหน้ากำไรขาดทุน · allow_post = เลือกใช้ในเอกสารใหม่ได้ (บัญชีหัวข้อที่มีบัญชีย่อย = false)

alter table finance.chart_of_accounts add column if not exists pnl_group text;
alter table finance.chart_of_accounts add column if not exists allow_post boolean not null default true;
do $$ begin
  alter table finance.chart_of_accounts add constraint chart_of_accounts_pnl_group_chk check (pnl_group is null or pnl_group in
    ('rev_store','rev_delivery','rev_other','salary','welfare','occupancy','cogs','cogs_extra','franchise','selling','operating','amort'));
exception when duplicate_object then null; end $$;

-- บัญชีย่อย (ทุกบริษัท) · parent = บัญชีหัวข้อเดิม
with c as (select id from finance.companies),
v(code, name, typ, parent, grp) as (values
  ('4010','ยอดขายหน้าร้าน','revenue','4000','rev_store'),
  ('4020','ยอดขายเดลิเวอรี่','revenue','4000','rev_delivery'),
  ('5001','วัตถุดิบที่เบิกใช้','expense','5000','cogs'),
  ('5002','ของเสีย / หมดอายุ','expense','5000','cogs'),
  ('5003','ซื้อวัตถุดิบด่วน (นอกระบบสต็อก)','expense','5000','cogs_extra'),
  ('5101','เงินเดือนพื้นฐาน','expense','5100','salary'),
  ('5102','ค่าล่วงเวลา (OT)','expense','5100','salary'),
  ('5103','ค่าทำงานวันหยุด','expense','5100','salary'),
  ('5104','เบี้ยขยัน / โบนัส / เงินได้อื่น','expense','5100','salary'),
  ('5105','ประกันสังคมส่วนนายจ้าง','expense','5100','salary'),
  ('5106','สวัสดิการพนักงาน (ชุดฟอร์ม อาหาร)','expense','5100','welfare'),
  ('5201','ค่าเช่าพื้นที่','expense','5200','occupancy'),
  ('5202','ค่าบริการพื้นที่ (CAM)','expense','5200','occupancy'),
  ('5301','ค่าไฟฟ้า','expense','5300','occupancy'),
  ('5302','ค่าน้ำประปา','expense','5300','occupancy'),
  ('5303','ค่าอินเทอร์เน็ต / โทรศัพท์','expense','5300','occupancy'),
  ('5401','ค่า Royalty','expense','5400','franchise'),
  ('5402','ค่าการตลาดแฟรนไชส์','expense','5400','franchise'),
  ('5403','ค่าเช่าเครื่อง POS','expense','5400','franchise'),
  ('5501','การตลาดของร้าน','expense','5500','selling'),
  ('5601','ซ่อมบำรุงเครื่อง','expense','5600','operating'),
  ('5602','วัสดุสิ้นเปลือง','expense','5600','operating'),
  ('5701','ค่า GP เดลิเวอรี่','expense','5700','selling'),
  ('5702','ค่าธรรมเนียมบัตร / QR','expense','5700','selling'),
  ('5703','ค่าธรรมเนียมธนาคาร','expense','5700','selling'),
  ('5801','ตัดจำหน่ายเงินลงทุนเปิดร้าน','expense','5800','amort'),
  ('5901','ค่าขนส่ง / เดินทาง','expense','5900','operating'),
  ('5902','ภาษี / ใบอนุญาต','expense','5900','operating'))
insert into finance.chart_of_accounts (company_id, account_code, account_name, account_type, parent_id, pnl_group)
select c.id, v.code, v.name, v.typ, p.id, v.grp
from c cross join v
left join finance.chart_of_accounts p on p.company_id = c.id and p.account_code = v.parent
on conflict (company_id, account_code) do update set pnl_group = excluded.pnl_group;

-- บัญชีหัวข้อเดิม: หมวด + ปิดการเลือกในเอกสารใหม่ (เอกสารเก่าที่ใช้อยู่ไม่กระทบ)
update finance.chart_of_accounts set pnl_group = g.grp, allow_post = g.post
from (values ('4000','rev_store',true), ('4100','rev_other',true),
  ('5000','cogs',false), ('5100','salary',false), ('5200','occupancy',false), ('5300','occupancy',false),
  ('5400','franchise',false), ('5500','selling',false), ('5600','operating',false), ('5700','selling',false),
  ('5800','amort',false), ('5900','operating',true)) g(code, grp, post)
where account_code = g.code;
update finance.chart_of_accounts set account_name = 'ค่าใช้จ่ายอื่น (ระบุเหตุผล)' where account_code = '5900' and account_name = 'ค่าใช้จ่ายอื่น';

-- ข้อมูลกำไรขาดทุนรายเดือนต่อสาขา: รายรับที่โอนจากปิดยอดรายวัน · รายได้อื่น · ค่าใช้จ่ายกรอกเอง · ปิดเดือน (snapshot ล็อก)
create table if not exists finance.pnl_months (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references finance.companies(id),
  month text not null check (month ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
  branch_code text not null check (length(branch_code) between 1 and 20),
  other_income numeric(14,2) not null default 0 check (other_income >= 0),
  manual jsonb not null default '{}'::jsonb,
  status text not null default 'open' check (status in ('open','closed')),
  snapshot jsonb,
  closed_by text, closed_at timestamptz,
  updated_by text, updated_at timestamptz not null default now(),
  unique (company_id, month, branch_code)
);
alter table finance.pnl_months enable row level security;
revoke all on finance.pnl_months from public, anon, authenticated;
