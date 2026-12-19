-- ประวัติงานตั้งเวลา (cron.job_run_details) ไม่เคยถูกลบตั้งแต่ 19 พ.ย. 2569 (18 ธ.ค. 2569)
-- หลักฐาน: 110,845 แถว · 38 MB ≈ 40% ของฐานข้อมูล (97 MB) · เพิ่มวันละ ~10,000 แถว (งานทุกนาที 7 งาน)
--   คำค้นสุขภาพระบบใน it-monitor / backoffice (backoffice_cron_last_at · failures_24h) สแกนทั้งตาราง ~200 ms ต่อครั้ง
-- แก้: งานตั้งเวลาลบประวัติเก่ากว่า 7 วัน ทุกวัน 03:41 (เวลาไทย 10:41 · ไม่ชนงานอื่น) — ข้อตรวจในระบบดูย้อนหลังแค่ 24 ชม.
-- ต้องได้รับอนุมัติก่อนรัน (ลบข้อมูลบน Production · เป็นแค่ประวัติการรันงาน ไม่ใช่ข้อมูลธุรกิจ)
create or replace function private.cron_history_prune(p_keep interval default interval '7 days')
returns integer language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  delete from cron.job_run_details where coalesce(end_time, start_time) < now() - p_keep;
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function private.cron_history_prune(interval) from public, anon, authenticated;

select cron.unschedule(jobid) from cron.job where jobname = 'cron-history-prune';
select cron.schedule('cron-history-prune', '41 3 * * *', $$select private.cron_history_prune()$$);
