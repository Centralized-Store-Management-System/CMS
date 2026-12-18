# ประวัติงานตั้งเวลาถูกลบเป็นรอบ (cron.job_run_details โต ~10,000 แถว/วัน · 18 ธ.ค. 2569)
import re
R = []
def ok(n, c, x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ') + n, '' if c else x)
m = open('supabase/migrations/20261219_cron_history_prune.sql', encoding='utf-8').read()
ok('ลบเฉพาะประวัติเก่ากว่ากำหนด (ค่าเริ่ม 7 วัน)', "p_keep interval default interval '7 days'" in m and 'delete from cron.job_run_details where coalesce(end_time, start_time) < now() - p_keep' in m)
ok('ฟังก์ชัน security definer + search_path ว่าง + ปิดสิทธิ์ anon/authenticated', "security definer set search_path = ''" in m and 'revoke all on function private.cron_history_prune(interval) from public, anon, authenticated' in m)
ok('ตั้งเวลาวันละครั้ง + รันซ้ำได้ไม่ซ้อน (unschedule ก่อน)', re.search(r"cron\.schedule\('cron-history-prune', '\d+ \d+ \* \* \*'", m) and "cron.unschedule(jobid) from cron.job where jobname = 'cron-history-prune'" in m)
ok('ไม่แตะตารางอื่น', m.count('delete from') == 1)
print(f'ผ่าน {sum(R)} / {len(R)}')
raise SystemExit(0 if all(R) else 1)
