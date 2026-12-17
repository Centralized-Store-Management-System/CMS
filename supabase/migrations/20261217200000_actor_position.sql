-- ตำแหน่งของผู้กระทำ (ป้าย "ตำแหน่ง_ชื่อ" ในประวัติขั้นตอนอนุมัติ · เจ้าของร้าน 17 ธ.ค. 2569)
-- u:<user id> → บัญชี → พนักงาน · e:<emp id> → พนักงาน · ชื่อตำแหน่งภาษาอังกฤษจาก hr_positions (ไม่มี = ชื่อตำแหน่งในพนักงาน) · owner/อื่น = null
create or replace function private.actor_position(p_ref text)
returns text language plpgsql stable security definer set search_path = '' as $$
declare emp text; uh jsonb; urow jsonb; i_emp int; er jsonb; nm text;
begin
  if p_ref is null then return null; end if;
  if p_ref like 'e:%' then emp := substr(p_ref, 3);
  elsif p_ref like 'u:%' then
    select b.vals into uh from backoffice.rows b where b.sheet = 'ผู้ใช้ระบบ (Users)' and b.r = 2 limit 1;
    select (o - 1)::int into i_emp from jsonb_array_elements_text(uh) with ordinality t(fld, o) where fld = 'empId' limit 1;
    select b.vals into urow from backoffice.rows b where b.sheet = 'ผู้ใช้ระบบ (Users)' and b.r > 2 and b.vals->>0 = substr(p_ref, 3) limit 1;
    emp := urow->>i_emp;
  else return null; end if;
  if coalesce(emp, '') = '' then return null; end if;
  select b.vals into er from backoffice.rows b where b.sheet = 'พนักงาน' and b.r > 2 and b.vals->>0 = emp limit 1;
  if er is null then return null; end if;
  select coalesce(nullif(p.name_en, ''), p.name_th) into nm from public.hr_positions p
   where p.id::text = er->>38 or (coalesce(er->>38, '') = '' and p.position_code = er->>39) limit 1;
  return coalesce(nm, nullif(er->>12, ''));
end $$;
revoke all on function private.actor_position(text) from public, anon, authenticated;
