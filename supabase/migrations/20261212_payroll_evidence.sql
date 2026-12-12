-- เอกสารประกอบเงินเดือน (12 ธ.ค. 2569 · เจ้าของร้าน: "ลงเวลา + ตาราง OT + ผู้อนุมัติ ไว้ให้ Finance ตรวจสอบ/ดูย้อนหลัง")
-- เก็บสำเนา ณ ตอน HR กดส่งเงินเดือน (ตรงกับตัวเลขที่ส่งเข้า Finance แม้แก้ข้อมูลลงเวลาภายหลัง) · ส่งใหม่ = แทนที่
-- ไม่มีเงินรายคน (เงินเดือนเห็นตามกติกา Salary Privacy) · ไม่มีเลขบัตร / บัญชี / รูป / พิกัด
create table if not exists finance.payroll_evidence (
  company_id uuid not null references finance.companies(id),
  month text not null check (month ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
  data jsonb not null,
  sent_by text not null, sent_by_name text, sent_at timestamptz not null default now(),
  primary key (company_id, month)
);
alter table finance.payroll_evidence enable row level security;
revoke all on finance.payroll_evidence from public, anon, authenticated;
