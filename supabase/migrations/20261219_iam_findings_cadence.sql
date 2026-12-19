-- รอบซิงก์สิทธิ์: คำนวณข้อตรวจ (findings) ทุก ~5 นาที แทนทุกนาที (19 ธ.ค. 2569 · Claude รอบประจำวัน)
--
-- หลักฐาน (private.iam_cycle_log 18 ธ.ค.): รอบซิงก์ช้า > 1 วิ 10–22 ครั้ง/ชม. · ขั้นที่ช้าเกือบทั้งหมดคือ "findings"
--   (เฉลี่ย ~3–4 วิ · สูงสุด ~20 วิ) ขณะที่ขั้นซิงก์สิทธิ์จริง (propagate) ใช้ ~0.2 วิ
--   ข้อตรวจเป็นแค่รายงานให้ IT Monitor อ่าน (it-monitor ทำงานทุก 5 นาทีอยู่แล้ว) ไม่จำเป็นต้องคำนวณทุกนาที
--
-- กติกาใหม่: ซิงก์สิทธิ์ (propagate) + Staff Request ยังทำทุกนาทีเหมือนเดิม (ห้ามเปลี่ยน — "แก้ที่เดียวไปถึงทุกที่ใน 1 นาที")
--   ข้อตรวจคำนวณใหม่เมื่อ ① ยังไม่เคยมี ② เก่ากว่า 4.5 นาที ③ รอบซิงก์เพิ่งเปลี่ยนข้อมูล (last_change_at ใหม่กว่า findings_at)
--   รายการข้อตรวจ (ทุกตัว) และการจัดการ error คงเดิมทุกตัวอักษร
create or replace function private.iam_auto_cycle()
 returns void
 language plpgsql
 set search_path to ''
as $function$
declare
  t0 timestamptz := clock_timestamp();
  t timestamptz;
  st jsonb := '{}'::jsonb;
  ms integer;
  due boolean;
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
      update public.iam_sync_state set findings = private.iam_sweep() || private.sr_findings() || private.ot_findings() || private.org_findings() || private.security_findings() || private.finance_findings() || private.iam_cycle_findings() || private.ai_agent_findings(), findings_at = now() where id = 1;
    exception when others then
      update public.iam_sync_state set findings = jsonb_build_array(jsonb_build_object('level','warning','code','IAM_SWEEP_ERROR','title','ตัวกวาดข้อมูลทำงานไม่สำเร็จ','detail',left(sqlerrm,300),'action','แจ้งผู้ดูแลระบบ')), findings_at = now() where id = 1;
    end;
    st := st || jsonb_build_object('findings', round(extract(epoch from clock_timestamp() - t) * 1000));
  end if;

  ms := round(extract(epoch from clock_timestamp() - t0) * 1000);
  begin
    update public.iam_sync_state set timings = st || jsonb_build_object('total', ms, 'at', now(), 'findings_run', coalesce(due, true)) where id = 1;
    if ms > 1000 then
      insert into private.iam_cycle_log (total_ms, steps)
        select ms, coalesce(jsonb_object_agg(k, v), '{}'::jsonb) from jsonb_each(st) e(k, v) where (v)::text::numeric > 500;
    end if;
    delete from private.iam_cycle_log where at < now() - interval '7 days';
  exception when others then null;
  end;
end
$function$;
-- create or replace คงสิทธิ์เดิมของฟังก์ชัน (ไม่เปลี่ยนสิทธิ์ในงานนี้)
