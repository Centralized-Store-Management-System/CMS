-- ใบกำกับภาษีของเอกสารรายจ่าย (14 ธ.ค. 2569 · เจ้าของร้าน)
-- ชนิด: full = ใบกำกับภาษีเต็มรูป (ขอคืนภาษีซื้อได้) · abbreviated = ใบกำกับอย่างย่อ · none = ไม่มีใบกำกับ
--   abbreviated / none = ภาษีในบิลรวมเป็นค่าใช้จ่ายเต็มจำนวน ไม่นับเป็นภาษีซื้อ
-- null = ยังไม่ระบุ (เอกสารเก่าที่ลงบัญชีแล้ว คงไว้ตามเดิม · เคลียร์ใหม่ที่มี VAT ต้องระบุก่อนปิดงาน)
-- กรอกตอนผู้เบิกเคลียร์ · Owner / ผู้อนุมัติ / ฝ่ายบัญชี แก้ได้จนกว่าจะปิดงาน (ลงบัญชีแล้วล็อกตาม guard เดิม)
alter table finance.documents
  add column if not exists tax_invoice_type text,
  add column if not exists tax_invoice_no text,
  add column if not exists tax_invoice_date date,
  add column if not exists tax_invoice_by text,
  add column if not exists tax_invoice_at timestamptz;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'documents_tax_invoice_type_chk') then
    alter table finance.documents add constraint documents_tax_invoice_type_chk
      check (tax_invoice_type is null or tax_invoice_type in ('full', 'abbreviated', 'none'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'documents_tax_invoice_no_len') then
    alter table finance.documents add constraint documents_tax_invoice_no_len
      check (tax_invoice_no is null or char_length(tax_invoice_no) <= 40);
  end if;
end $$;

comment on column finance.documents.tax_invoice_type is 'full = ใบกำกับเต็มรูป (ขอคืนภาษีซื้อได้) · abbreviated = อย่างย่อ · none = ไม่มี · null = ยังไม่ระบุ';
