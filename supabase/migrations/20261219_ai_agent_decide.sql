-- CMS Connect Claude: ปุ่ม อนุมัติ / ไม่อนุมัติ งานที่รอเจ้าของ (19 ธ.ค. 2569 · เจ้าของร้าน)
-- งานของ Claude ที่ status = pending_approval → Owner กดในหน้า CMS Connect Claude
--   อนุมัติ = status approved (+ หมายเหตุ เช่น เลือกรหัสบัญชี) → รอบทำงานถัดไปของ Claude หยิบไปทำ แล้วจดผลเป็นรายการใหม่
--   ไม่อนุมัติ = status rejected (ต้องมีเหตุผล) → Claude ห้ามทำ
--   ทุกการตัดสินใจจดเป็นรายการ source = owner
alter table public.ai_agent_activity add column if not exists decision_note text;
alter table public.ai_agent_activity add column if not exists decided_by text;
alter table public.ai_agent_activity add column if not exists decided_at timestamptz;
alter table public.ai_agent_activity drop constraint if exists ai_agent_activity_status_check;
alter table public.ai_agent_activity add constraint ai_agent_activity_status_check
  check (status in ('done', 'in_progress', 'pending_approval', 'approved', 'rejected', 'failed', 'blocked'));
alter table public.ai_agent_activity drop constraint if exists ai_agent_activity_source_check;
alter table public.ai_agent_activity add constraint ai_agent_activity_source_check
  check (source in ('claude', 'ddl', 'switch', 'deploy', 'owner'));
