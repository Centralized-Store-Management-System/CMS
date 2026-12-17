-- คำขอเดินทาง (17 ธ.ค. 2569 · เจ้าของร้าน): แนบ "เอกสารประกอบประชุม" ตอนขอเบิกได้ → ชนิดไฟล์ใหม่ 'meeting'
alter table finance.document_files drop constraint if exists document_files_file_category_check;
alter table finance.document_files add constraint document_files_file_category_check
  check (file_category = any (array['payment_evidence','receipt_invoice','tax_invoice','wht_document','supporting','refund_evidence','quotation','meeting']));
