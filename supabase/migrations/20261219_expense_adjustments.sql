-- ขอลบ / ขอแก้ไข รายการค่าใช้จ่ายที่ลงบัญชีแล้ว (19 ธ.ค. 2569 · เจ้าของร้าน)
--   Finance Controller ขอ → Owner อนุมัติ · Owner ทำเองได้ (อนุมัติในตัว)
--   ลงในเดือนเดิมของรายการ · เดือนที่ปิดงบแล้ว = อัปเดตงบเดือนนั้น (snapshot) ด้วยแถว "ปรับปรุง" + เหตุผล
--   ไม่ลบข้อมูลจริง: ลบ = กลับรายการทั้งเอกสาร · แก้ไข = สมุดรายวันปรับปรุง 2 ใบ (ยกเลิกของเดิม − / ลงของใหม่ +)
-- ใช้ผ่าน finance-api (adjust.ts) เท่านั้น

alter table finance.journal_entries drop constraint if exists journal_entries_source_type_check;
alter table finance.journal_entries add constraint journal_entries_source_type_check check (source_type = any (array[
  'manual', 'document', 'payment', 'reversal', 'tax', 'opening', 'expense_clearance', 'payroll', 'stock', 'amort', 'sales', 'adjust']));

create table if not exists finance.expense_adjustments (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references finance.companies(id),
  document_id uuid not null references finance.documents(id) on delete restrict,
  kind text not null check (kind in ('delete', 'edit')),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'cancelled')),
  reason text not null check (length(reason) between 3 and 500),
  before jsonb not null default '{}'::jsonb,    -- รายการเดิม {date, branch_code, department, department_no, lines:[{account_code, account_name, amount}]}
  after jsonb,                                  -- แก้ไข: รายการใหม่ (รูปเดียวกัน) · ลบ = null
  requested_by text not null,
  requested_name text,
  requested_at timestamptz not null default now(),
  decided_by text,
  decided_at timestamptz,
  decision_note text,
  journal_ids uuid[] not null default '{}',     -- สมุดรายวันที่ระบบสร้างตอนอนุมัติ (ใช้แสดงเหตุผลใน P&L / รายงาน)
  snapshot_months text[] not null default '{}'  -- งบเดือนที่ปิดแล้วที่ถูกปรับ (month:unit)
);
create index if not exists expense_adjustments_doc on finance.expense_adjustments (document_id, requested_at desc);
create index if not exists expense_adjustments_pending on finance.expense_adjustments (company_id) where status = 'pending';
create index if not exists expense_adjustments_journals on finance.expense_adjustments using gin (journal_ids);
-- คำขอค้างได้เรื่องเดียวต่อเอกสาร
create unique index if not exists expense_adjustments_one_pending on finance.expense_adjustments (document_id) where status = 'pending';

alter table finance.expense_adjustments enable row level security;
revoke all on finance.expense_adjustments from anon, authenticated;

-- รายการทดลองที่กลับรายการไปเมื่อเช้า (19 ธ.ค. 2569 · CMS Connect Claude #7) → บันทึกเป็นการลบที่อนุมัติแล้ว ให้ P&L แสดงเหตุผล
insert into finance.expense_adjustments (company_id, document_id, kind, status, reason, before, requested_by, requested_name, requested_at, decided_by, decided_at, decision_note, journal_ids)
select d.company_id, d.id, 'delete', 'approved', 'ข้อมูลทดลองระบบ', jsonb_build_object('document_number', d.document_number),
  'ai:claude', 'Claude', '2026-12-19T01:00:00Z', 'owner', '2026-12-19T00:55:09Z', 'เจ้าของร้านอนุมัติผ่าน CMS Connect Claude #7',
  array(select r.id from finance.journal_entries r join finance.journal_entries o on o.id = r.reversal_of
        left join finance.payments p on p.id = o.source_payment_id
        where r.created_by = 'ai:claude' and r.source_type = 'reversal' and coalesce(o.source_document_id, p.document_id) = d.id)
from finance.documents d
where d.document_number in ('EXP-202611-0001', 'EXP-202611-0002', 'EXP-202612-0001') and d.status = 'reversed'
  and not exists (select 1 from finance.expense_adjustments x where x.document_id = d.id);
-- การจ่ายเงิน 1,500 บาท (31 ต.ค.) ไม่มีเอกสาร — แสดงเหตุผลจากคำอธิบายสมุดรายวันกลับรายการแทน

-- ประวัติเอกสาร: "แก้ไขรายการ" (adjusted)
alter table finance.approval_events drop constraint if exists approval_events_action_check;
alter table finance.approval_events add constraint approval_events_action_check check (action = any (array[
  'submitted', 'approved', 'rejected', 'returned', 'cancelled', 'posted', 'reversed', 'owner_approved', 'verified', 'verifier_returned',
  'resubmitted_to_verifier', 'director_endorsed', 'recalled', 'adjusted']));
