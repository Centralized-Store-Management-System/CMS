-- HR Controller เห็นเงินเดือนทุกคน (19 ธ.ค. 2569 · เจ้าของร้าน)
-- เขียน props SALARY_ALL_VIEWERS = รหัสพนักงานที่ถือตำแหน่ง HR Controller (private.director_of = 'hr')
-- เซิร์ฟเวอร์ backoffice อ่านใน supabase/functions/backoffice/gas-overlay.ts · หน้าเว็บอ่านธง S.me.salaryAll (js/salary-privacy.js)
-- SALARY_BO_VIEWERS เดิม (HR Manager + Controller ทั้ง 2 ฝ่าย) ไม่เปลี่ยน
create or replace function private.salary_viewers_sync()
returns text language plpgsql security definer set search_path = '' as $function$
declare v text; cur text; a text; cur_a text;
begin
  select coalesce(string_agg(er.vals->>0, ',' order by er.vals->>0), '') into v
    from backoffice.rows er where er.sheet = 'พนักงาน' and er.r > 2 and coalesce(er.vals->>0, '') <> ''
      and (private.hr_mgr(er.vals->>0) or private.director_of(er.vals->>0) is not null);
  select k.v into cur from backoffice.kv k where k.ns = 'props' and k.k = 'SALARY_BO_VIEWERS';
  if cur is distinct from v then
    insert into backoffice.kv (ns, k, v) values ('props', 'SALARY_BO_VIEWERS', v) on conflict (ns, k) do update set v = excluded.v;
  end if;
  select coalesce(string_agg(er.vals->>0, ',' order by er.vals->>0), '') into a
    from backoffice.rows er where er.sheet = 'พนักงาน' and er.r > 2 and coalesce(er.vals->>0, '') <> ''
      and coalesce(er.vals->>13, '') <> 'ลาออก' and private.director_of(er.vals->>0) = 'hr';
  select k.v into cur_a from backoffice.kv k where k.ns = 'props' and k.k = 'SALARY_ALL_VIEWERS';
  if cur_a is distinct from a then
    insert into backoffice.kv (ns, k, v) values ('props', 'SALARY_ALL_VIEWERS', a) on conflict (ns, k) do update set v = excluded.v;
  end if;
  return v;
end $function$;
revoke all on function private.salary_viewers_sync() from public, anon, authenticated;
select private.salary_viewers_sync();
