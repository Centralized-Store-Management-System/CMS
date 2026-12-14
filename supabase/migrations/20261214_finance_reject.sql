-- ไม่อนุมัติ (Reject) ในทุกลำดับอนุมัติของ Finance (14 ธ.ค. 2569 · เจ้าของร้าน)
-- เพิ่มสถานะ 'rejected' = ปิดเรื่องถาวร (ต่างจากส่งกลับ ที่แก้แล้วส่งใหม่ได้) · เอกสารใช้ 'voided' เดิม + approval_events 'rejected'
-- สมุดรายวัน 'rejected' ไม่ติดดัชนีกันซ้ำ journal_entries_source_key_live (นับเฉพาะ draft/pending_review/posted) → ส่งชุดใหม่ได้
alter table finance.expense_clearances drop constraint if exists expense_clearances_status_check;
alter table finance.expense_clearances add constraint expense_clearances_status_check
  check (status = any (array['draft','pending_owner_review','owner_approved','returned','verified','rejected']));
alter table finance.journal_entries drop constraint if exists journal_entries_status_check;
alter table finance.journal_entries add constraint journal_entries_status_check
  check (status = any (array['draft','pending_review','posted','reversed','rejected']));
alter table finance.tax_filings drop constraint if exists tax_filings_status_check;
alter table finance.tax_filings add constraint tax_filings_status_check
  check (status = any (array['preparing','review','approved','submitted','paid','amended','rejected']));
alter table finance.asset_disposals drop constraint if exists asset_disposals_status_check;
alter table finance.asset_disposals add constraint asset_disposals_status_check
  check (status = any (array['reported','checked','approved','returned','cancelled','rejected']));
