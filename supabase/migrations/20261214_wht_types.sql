-- ประเภทหัก ณ ที่จ่ายผูกกับรหัสค่าใช้จ่าย + ประวัติแก้ไขหนังสือรับรอง 50 ทวิ (14 ธ.ค. 2569 · เจ้าของร้าน)
-- "ติ๊กตามหมวด ล้อไปกับค่าใช้จ่ายของบริษัทที่มีอยู่ และในอนาคตที่จะมีเพิ่ม · สามารถ Edit ได้ เพราะบางครั้งข้อมูลผิด"
-- รายการประเภทตรงกับ supabase/functions/finance-api/wht-types.ts (WHT_TYPES)

alter table finance.chart_of_accounts add column if not exists wht_type text;
do $$ begin
  alter table finance.chart_of_accounts add constraint chart_of_accounts_wht_type_chk check (wht_type is null or wht_type in
    ('none','transport','insurance','interest','advertising','service','hire','professional','commission','royalty','promotion','rent','prize','dividend'));
exception when duplicate_object then null; end $$;
comment on column finance.chart_of_accounts.wht_type is 'ประเภทหัก ณ ที่จ่ายของรหัสค่าใช้จ่ายนี้ (null = ยังไม่ระบุ · none = ไม่ต้องหัก) — ใช้เติมอัตรา/ข้อในใบ 50 ทวิ ให้อัตโนมัติ';

-- ค่าเริ่มต้นสำหรับรหัสที่มีอยู่ (Owner แก้ได้ที่ Finance › ผังบัญชี) · ตั้งเฉพาะที่ยังว่าง
update finance.chart_of_accounts a set wht_type = v.t
from (values
  ('5201','rent'), ('5202','service'), ('5203','insurance'), ('5401','royalty'), ('5402','advertising'), ('5403','rent'),
  ('5501','advertising'), ('5601','service'), ('5604','service'), ('5605','service'), ('5108','service'), ('5109','service'),
  ('5701','service'), ('5901','transport'), ('5903','professional'), ('5905','service'),
  -- ไม่ต้องหัก: ซื้อสินค้า/วัตถุดิบ · เงินเดือน (ภ.ง.ด.1 แยก) · น้ำไฟ (หน่วยงานรัฐ) · ค่าธรรมเนียมธนาคาร · ภาษี/ใบอนุญาต · ตัดจำหน่าย
  ('5001','none'), ('5002','none'), ('5003','none'), ('5004','none'), ('5005','none'), ('5006','none'),
  ('5101','none'), ('5102','none'), ('5103','none'), ('5104','none'), ('5105','none'), ('5107','none'),
  ('5301','none'), ('5302','none'), ('5702','none'), ('5703','none'), ('5801','none'), ('5802','none'), ('5902','none')
) as v(code, t)
where a.account_code = v.code and a.account_type = 'expense' and a.wht_type is null;

-- หนังสือรับรอง: แก้ไขในใบเดิม (เลขที่เดิม) เก็บฉบับก่อนหน้าทุกครั้ง
alter table finance.wht_certificates add column if not exists revision integer not null default 1;
alter table finance.wht_certificates add column if not exists revisions jsonb not null default '[]'::jsonb;
alter table finance.wht_certificates add column if not exists edit_reason text;
