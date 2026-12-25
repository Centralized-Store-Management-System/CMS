-- รอบซิงก์สิทธิ์: จับเวลาข้อตรวจ (findings) ทีละตัว (25 ธ.ค. 2569 · Claude)
-- ปัญหา: ในงานตั้งเวลา ขั้นข้อตรวจใช้ ~3 วิ ทุกรอบ (IT Monitor ขึ้น IAM_CYCLE_SLOW) แต่รันเองทั้งชุด ~0.1–0.2 วิ
-- งานนี้ไม่เปลี่ยนการทำงาน: ลำดับ/เงื่อนไข/ข้อตรวจเหมือนเดิมทุกข้อ · เพิ่มแค่เวลาของข้อตรวจแต่ละตัว
-- เก็บในคอลัมน์ใหม่ private.iam_cycle_log.parts (เฉพาะรอบที่ช้า > 1 วิ เหมือนเดิม) เพื่อหาว่าตัวไหนช้า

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
  select s.findings_at is null
      or s.findings_at < now() - interval '270 seconds'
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
