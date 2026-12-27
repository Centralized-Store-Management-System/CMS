-- รอบซิงก์สิทธิ์: ย้ายเวลาคำนวณข้อตรวจไม่ให้ชนงาน 5 นาที (27 ธ.ค. 2569 · Claude)
-- หลักฐาน: private.iam_cycle_log 24 ชม. = 288 รอบช้า (~3.2 วิ) ทุกรอบอยู่ที่นาทีหาร 5 ลงตัว (00, 05, 10 …)
--   ตรงกับ it-monitor-every-5-minutes + it-ops-orchestrator-every-5-minutes (*/5) ที่ทำงานพร้อมกัน · รันเอง (นาทีอื่น) = ~0.1–0.2 วิ
-- งานนี้: ข้อตรวจยังครบทุกตัว ลำดับเดิม ทุก ~5 นาทีเหมือนเดิม แต่ไปนาทีที่ 2, 7, 12 … แทน · รวมงาน 20261225 (parts) ไว้ด้วย
--   apply ไฟล์นี้ไฟล์เดียวพอ แม้ 20261225 ยังไม่ได้ apply (add column if not exists)

alter table private.iam_cycle_log add column if not exists parts jsonb;

create or replace function private.iam_auto_cycle()
 returns void
 language plpgsql
 set search_path to ''
as $function$
declare
  t0 timestamptz := clock_timestamp();
  t timestamptz;
  tp timestamptz;
  st jsonb := '{}'::jsonb;
  pt jsonb := '{}'::jsonb;
  acc jsonb;
  ms integer;
  due boolean;
  f text;
begin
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

  -- ข้อตรวจ: ทุก ~5 นาที หรือทันทีเมื่อรอบซิงก์เพิ่งเปลี่ยนข้อมูล
  -- เดิม: ครบ 270 วิ → ไปตรงนาทีที่หาร 5 ลงตัวทุกครั้ง ชนกับ it-monitor / it-ops-orchestrator (*/5) → ช้า ~3 วิ
  -- ใหม่: ทุก 5 นาทีที่นาที 2, 7, 12 … (ไม่ชน) · ไม่ได้คำนวณเกิน 9 นาที = คำนวณเลย (กันพลาด) · ข้อมูลเปลี่ยน = ทันทีเหมือนเดิม
  select s.findings_at is null
      or s.findings_at < now() - interval '9 minutes'
      or (extract(minute from now())::int % 5 = 2 and s.findings_at < now() - interval '60 seconds')
      or (s.last_change_at is not null and s.last_change_at > s.findings_at)
    into due from public.iam_sync_state s where s.id = 1;
  if coalesce(due, true) then
    t := clock_timestamp();
    begin
      -- ข้อตรวจครบทุกตัวเหมือนเดิม (ลำดับเดิม) · จับเวลาทีละตัว
      acc := '[]'::jsonb;
      tp := clock_timestamp(); acc := acc || private.iam_sweep();          pt := pt || jsonb_build_object('iam_sweep', round(extract(epoch from clock_timestamp() - tp) * 1000));
      tp := clock_timestamp(); acc := acc || private.sr_findings();        pt := pt || jsonb_build_object('sr_findings', round(extract(epoch from clock_timestamp() - tp) * 1000));
      tp := clock_timestamp(); acc := acc || private.ot_findings();        pt := pt || jsonb_build_object('ot_findings', round(extract(epoch from clock_timestamp() - tp) * 1000));
      tp := clock_timestamp(); acc := acc || private.org_findings();       pt := pt || jsonb_build_object('org_findings', round(extract(epoch from clock_timestamp() - tp) * 1000));
      tp := clock_timestamp(); acc := acc || private.security_findings();  pt := pt || jsonb_build_object('security_findings', round(extract(epoch from clock_timestamp() - tp) * 1000));
      tp := clock_timestamp(); acc := acc || private.finance_findings();   pt := pt || jsonb_build_object('finance_findings', round(extract(epoch from clock_timestamp() - tp) * 1000));
      tp := clock_timestamp(); acc := acc || private.iam_cycle_findings(); pt := pt || jsonb_build_object('iam_cycle_findings', round(extract(epoch from clock_timestamp() - tp) * 1000));
      tp := clock_timestamp(); acc := acc || private.ai_agent_findings();  pt := pt || jsonb_build_object('ai_agent_findings', round(extract(epoch from clock_timestamp() - tp) * 1000));
      tp := clock_timestamp();
      update public.iam_sync_state set findings = acc, findings_at = now() where id = 1;
      pt := pt || jsonb_build_object('save', round(extract(epoch from clock_timestamp() - tp) * 1000));
    exception when others then
      update public.iam_sync_state set findings = jsonb_build_array(jsonb_build_object('level','warning','code','IAM_SWEEP_ERROR','title','ตัวกวาดข้อมูลทำงานไม่สำเร็จ','detail',left(sqlerrm,300),'action','แจ้งผู้ดูแลระบบ')), findings_at = now() where id = 1;
    end;
    st := st || jsonb_build_object('findings', round(extract(epoch from clock_timestamp() - t) * 1000));
  end if;

  ms := round(extract(epoch from clock_timestamp() - t0) * 1000);
  begin
    update public.iam_sync_state set timings = st || jsonb_build_object('total', ms, 'at', now(), 'findings_run', coalesce(due, true)) where id = 1;
    if ms > 1000 then
      insert into private.iam_cycle_log (total_ms, steps, parts)
        select ms, coalesce(jsonb_object_agg(k, v), '{}'::jsonb), nullif(pt, '{}'::jsonb) from jsonb_each(st) e(k, v) where (v)::text::numeric > 500;
    end if;
    delete from private.iam_cycle_log where at < now() - interval '7 days';
  exception when others then null;
  end;
end
$function$;
