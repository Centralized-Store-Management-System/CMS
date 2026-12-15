-- ใบเสร็จที่ใช้เบิก/เคลียร์ ต้องมีอายุไม่เกินกำหนด (เจ้าของร้านกำหนด 15 ธ.ค. 2569 · ค่าเริ่ม 30 วัน)
-- ใช้เตือนในหน้าเคลียร์/ตรวจเท่านั้น ไม่บล็อก · แยกจากกำหนดขอคืนภาษีซื้อ (input_vat_claim_months)
alter table finance.company_tax_profiles
  add column if not exists receipt_max_age_days int not null default 30
  check (receipt_max_age_days between 1 and 365);
