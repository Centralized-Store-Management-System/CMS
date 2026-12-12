-- รอบซิงก์สิทธิ์ทุกนาที (iam_auto_cycle): จับเวลาทีละขั้น + กันค้างนาน (12 ธ.ค. 2569)
-- อาการ: ปกติรอบละ ~0.3 วิ (แต่ละขั้นรวมกัน ~0.1 วิ) แต่วันละ ~120 รอบเกิน 2 วิ บางรอบ 15–19 วิ
--   = รอคิวล็อกแถวกับงานอื่นที่เขียนชีตพร้อมกัน (เช่น backoffice-cron ต้นนาที) ไม่ใช่คำนวณช้า
--   ระหว่างรอ รอบนี้ถือล็อกแถวที่เขียนไปแล้ว → คนที่บันทึกแถวเดียวกันต้องรอตามไปด้วย
-- แก้: 1) lock_timeout 3 วิ ต่อรอบ — รอไม่ได้ก็ข้ามขั้นนั้น (แต่ละขั้นอยู่ใน begin/exception เดิม) นาทีถัดไปทำใหม่เอง
--      2) จับเวลาทีละขั้น → public.iam_sync_state.timings (รอบล่าสุด) + private.iam_cycle_log (เฉพาะรอบ > 1 วิ · เก็บ 7 วัน)
--      3) ข้อตรวจ IAM_CYCLE_SLOW ใน IT Monitor เมื่อช้าบ่อย
-- ขั้นตอน/ลำดับ/การจัดการ error เหมือนเดิมทุกอย่าง (ดู 20261209_iam_auto_propagate.sql, 20261210_security_r1.sql)

alter table public.iam_sync_state add column if not exists timings jsonb;

create table if not exists private.iam_cycle_log (
  at timestamptz not null default now(),
  total_ms integer not null,
  steps jsonb not null
);
create index if not exists iam_cycle_log_at on private.iam_cycle_log (at);
revoke all on private.iam_cycle_log from public, anon, authenticated;

create or replace function private.iam_cycle_findings()
returns jsonb
language sql
stable
set search_path = ''
as $$
  select case when count(*) >= 10 then jsonb_build_array(jsonb_build_object(
    'level', 'warning', 'code', 'IAM_CYCLE_SLOW',
    'title', 'รอบซิงก์สิทธิ์ช้าบ่อย (' || count(*) || ' ครั้งใน 1 ชม.)',
    'detail', 'ช้าสุด ' || round(max(total_ms) / 1000.0, 1) || ' วิ · ขั้นที่ช้า: ' || coalesce((
      select string_agg(k, ', ') from (select distinct jsonb_object_keys(steps) k from private.iam_cycle_log l2
        where l2.at > now() - interval '1 hour') x), '-'),
    'action', 'ดูตาราง private.iam_cycle_log ว่าขั้นไหนช้า แล้วแจ้งผู้ดูแลระบบ'))
  else '[]'::jsonb end
  from private.iam_cycle_log where at > now() - interval '1 hour'
$$;

create or replace function private.iam_auto_cycle()
returns void
language plpgsql
set search_path = ''
as $$
declare
  t0 timestamptz := clock_timestamp();
  t timestamptz;
  st jsonb := '{}'::jsonb;
  ms integer;
begin
  -- รอคิวล็อกได้ไม่เกิน 3 วิ ต่อคำสั่ง (เฉพาะรอบนี้) — รอไม่ได้ = ขั้นนั้นข้ามไป นาทีหน้าทำใหม่
  perform set_config('lock_timeout', '3s', true);

  t := clock_timestamp();
  begin
    perform private.iam_propagate(true);
  exception when others then
    update public.iam_sync_state set last_run_at = now(), last_error = sqlerrm where id = 1;
  end;
  st := st || jsonb_build_object('propagate', round(extract(epoch from clock_timestamp() - t) * 1000));

  t := clock_timestamp();
  begin
    perform private.sr_apply_due();
    perform private.sr_grants_sync();
    perform private.sr_housekeep();
  exception when others then
    update public.iam_sync_state set last_error = 'staff-request: ' || sqlerrm where id = 1;
  end;
  st := st || jsonb_build_object('staff_request', round(extract(epoch from clock_timestamp() - t) * 1000));

  t := clock_timestamp();
  begin
    update public.iam_sync_state set findings = private.iam_sweep() || private.sr_findings() || private.ot_findings() || private.org_findings() || private.security_findings() || private.iam_cycle_findings(), findings_at = now() where id = 1;
  exception when others then
    update public.iam_sync_state set findings = jsonb_build_array(jsonb_build_object('level','warning','code','IAM_SWEEP_ERROR','title','ตัวกวาดข้อมูลทำงานไม่สำเร็จ','detail',left(sqlerrm,300),'action','แจ้งผู้ดูแลระบบ')), findings_at = now() where id = 1;
  end;
  st := st || jsonb_build_object('findings', round(extract(epoch from clock_timestamp() - t) * 1000));

  ms := round(extract(epoch from clock_timestamp() - t0) * 1000);
  begin
    update public.iam_sync_state set timings = st || jsonb_build_object('total', ms, 'at', now()) where id = 1;
    if ms > 1000 then
      insert into private.iam_cycle_log (total_ms, steps)
        select ms, coalesce(jsonb_object_agg(k, v), '{}'::jsonb) from jsonb_each(st) e(k, v) where (v)::text::numeric > 500;
    end if;
    delete from private.iam_cycle_log where at < now() - interval '7 days';
  exception when others then null;   -- จับเวลาพลาดไม่ทำให้รอบซิงก์ล้ม
  end;
end
$$;
