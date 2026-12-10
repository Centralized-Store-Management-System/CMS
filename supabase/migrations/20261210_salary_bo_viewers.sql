-- เงินเดือน Back Office เห็นเฉพาะ HR Manager + Owner (10 ธ.ค. 2569)
-- เซิร์ฟเวอร์ backoffice (73_SalaryPrivacy.gs) อ่านรายชื่อจาก props SALARY_BO_VIEWERS (รหัสพนักงาน คั่น ,)
-- ฐานข้อมูลเป็นคนตัดสินว่าใครเป็น HR Manager (private.hr_mgr = Role Manager ของแผนก HR) แล้วเขียนให้ทุกนาที — เขียนเฉพาะเมื่อเปลี่ยน
create or replace function private.salary_viewers_sync() returns text language plpgsql security definer set search_path = '' as $$
declare v text; cur text;
begin
  select coalesce(string_agg(er.vals->>0, ',' order by er.vals->>0), '') into v
    from backoffice.rows er where er.sheet = 'พนักงาน' and er.r > 2 and coalesce(er.vals->>0, '') <> '' and private.hr_mgr(er.vals->>0);
  select k.v into cur from backoffice.kv k where k.ns = 'props' and k.k = 'SALARY_BO_VIEWERS';
  if cur is distinct from v then
    insert into backoffice.kv (ns, k, v) values ('props', 'SALARY_BO_VIEWERS', v) on conflict (ns, k) do update set v = excluded.v;
  end if;
  return v;
end $$;
revoke all on function private.salary_viewers_sync() from public, anon, authenticated;
select private.salary_viewers_sync();
select cron.schedule('salary-bo-viewers', '* * * * *', 'select private.salary_viewers_sync()')
  where not exists (select 1 from cron.job where jobname = 'salary-bo-viewers');
