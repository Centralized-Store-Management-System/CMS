-- เรียกคืนคำขอ/เคลียร์ (16 ธ.ค. 2569 · recall.ts) บันทึก approval_events action 'recalled' — ข้อจำกัดเดิมไม่รับ → "ข้อมูลไม่ผ่านเงื่อนไขของระบบบัญชี"
-- เติม 'director_endorsed' ด้วย (ขั้นเห็นชอบเดิม · เลิกใช้แล้วแต่กันประวัติ)
alter table finance.approval_events drop constraint approval_events_action_check;
alter table finance.approval_events add constraint approval_events_action_check check (action = any (array['submitted','approved','rejected','returned','cancelled','posted','reversed','owner_approved','verified','verifier_returned','resubmitted_to_verifier','director_endorsed','recalled']));
