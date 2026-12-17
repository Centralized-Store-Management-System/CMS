-- Executive Access Management (17 ธ.ค. 2569 · เจ้าของร้าน · ต่อจาก docs/EXECUTIVE_ACCESS_ARCHITECTURE_AUDIT.md)
-- สิทธิ์เข้าเมนูของ Finance Controller / HR Controller แยกจากสิทธิ์พนักงาน (Employee Access เดิมไม่แตะ)
-- ชั้นที่ 2 แบบ "ตัดออกอย่างเดียว" (deny-only): ต้องผ่านสิทธิ์เดิม (ชั้นที่ 1) AND เมนูนี้เปิด · ไม่เพิ่ม action ใด ๆ
-- ทะเบียนเมนูมาจากซอร์ส (tools/exec-menu-registry.mjs → exec-access-api ซิงก์เข้าตารางนี้) · เมนูใหม่ = ไม่มีแถว grant = ปิด + NEW
-- พื้นที่ป้องกัน (protected) เปิดไม่ได้เสมอ · เมนูที่ Controller ใช้ทำขั้นอนุมัติของตัวเอง (critical) ปิดไม่ได้ (กันงานค้างถาวร)

create table if not exists private.exec_menu_registry (
  key text primary key,
  parent text,
  level int not null default 1,
  label text not null default '',
  module text not null default '',
  route text not null default '',
  perms text[] not null default '{}',
  protected boolean not null default false,
  critical text[] not null default '{}',
  first_seen timestamptz not null default now(),
  last_seen timestamptz not null default now(),
  removed_at timestamptz
);

create table if not exists private.exec_menu_grants (
  grp text not null check (grp in ('fin', 'hr')),
  key text not null,
  enabled boolean not null default false,
  reviewed_by text,
  reviewed_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (grp, key)
);

create table if not exists private.exec_menu_audit (
  id bigserial primary key,
  at timestamptz not null default now(),
  actor text not null,
  grp text not null,
  key text not null,
  old_enabled boolean,
  new_enabled boolean,
  registry_version text,
  note text
);

create table if not exists private.exec_menu_meta (k text primary key, v text not null, updated_at timestamptz not null default now());

revoke all on private.exec_menu_registry, private.exec_menu_grants, private.exec_menu_audit, private.exec_menu_meta from public, anon, authenticated;

-- ฝ่ายของผู้ใช้ (fin | hr | null) จาก session จริงฝั่งเซิร์ฟเวอร์: u:<id> → บัญชี (Role verifier · ใช้งานอยู่) → พนักงาน → private.director_of
create or replace function private.exec_group_of(actor_ref text)
returns text language plpgsql stable security definer set search_path = '' as $$
declare h jsonb; urow jsonb; i_role int; i_emp int; i_st int; uid text;
begin
  if actor_ref is null or actor_ref not like 'u:%' then return null; end if;
  uid := substr(actor_ref, 3);
  select b.vals into h from backoffice.rows b where b.sheet = 'ผู้ใช้ระบบ (Users)' and b.r = 2 limit 1;
  if h is null then return null; end if;
  select (o - 1)::int into i_role from jsonb_array_elements_text(h) with ordinality t(fld, o) where fld = 'role' limit 1;
  select (o - 1)::int into i_emp from jsonb_array_elements_text(h) with ordinality t(fld, o) where fld = 'empId' limit 1;
  select (o - 1)::int into i_st from jsonb_array_elements_text(h) with ordinality t(fld, o) where fld = 'status' limit 1;
  select b.vals into urow from backoffice.rows b where b.sheet = 'ผู้ใช้ระบบ (Users)' and b.r > 2 and b.vals->>0 = uid limit 1;
  if urow is null or lower(coalesce(urow->>i_role, '')) <> 'verifier' then return null; end if;
  if lower(coalesce(urow->>i_st, '')) in ('disabled', 'inactive', 'ลาออก', 'ปิด') then return null; end if;
  if coalesce(urow->>i_emp, '') = '' then return null; end if;
  return private.director_of(urow->>i_emp);
end $$;

-- เปิดเมนูนี้ให้ฝ่ายนี้ไหม: เมนูต้องอยู่ในทะเบียน · ไม่ใช่พื้นที่ป้องกัน · ตัวเองและทุกชั้นแม่เปิดอยู่ (แม่ปิด = ลูกปิดทั้งหมด)
create or replace function private.exec_allowed(p_grp text, p_key text)
returns boolean language plpgsql stable security definer set search_path = '' as $$
declare k text := p_key; n int := 0; reg record; ok boolean;
begin
  if p_grp is null then return true; end if;   -- ไม่ใช่ Controller = ชั้นนี้ไม่เกี่ยว
  while k is not null loop
    n := n + 1; if n > 10 then return false; end if;
    select * into reg from private.exec_menu_registry where key = k and removed_at is null;
    if not found or reg.protected then return false; end if;
    select enabled into ok from private.exec_menu_grants where grp = p_grp and key = k;
    if not coalesce(ok, false) then return false; end if;
    k := reg.parent;
  end loop;
  return true;
end $$;

create or replace function private.exec_allowed_keys(p_grp text)
returns text[] language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(key order by key), '{}') from private.exec_menu_registry
   where removed_at is null and private.exec_allowed(p_grp, key);
$$;

-- งานอนุมัติที่รอ Controller ฝ่ายนี้อยู่ (นับอย่างเดียว · ไม่อ่านรายละเอียด) — แสดงใน Owner UI และใช้กันปิดเมนูระหว่างมีงานค้าง
create or replace function private.exec_pending(p_grp text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare sr int := 0; clr int := 0;
begin
  select count(*) into sr from public.staff_requests s
   where s.status = 'pending' and (s.chain -> s.step ->> 'role') = 'dir_' || p_grp;
  if p_grp = 'fin' then
    select count(*) into clr from finance.expense_clearances where status = 'pending_owner_review';
  end if;
  return jsonb_build_object('staff_requests', sr, 'clearances', clr);
end $$;

-- ซิงก์ทะเบียนจากซอร์ส: เพิ่ม/อัปเดตเมนู · เมนูที่หายจากซอร์ส = removed_at · ครั้งแรก = ตั้งค่าเริ่มตามที่ Controller เห็นอยู่ตอนนี้ (ไม่มีใครเสียสิทธิ์ตอนเปิดใช้)
create or replace function private.exec_menu_sync(p_items jsonb, p_version text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare seeded text; cur text; added int := 0; g text; pos_perms text[]; it jsonb; is_new boolean;
begin
  select v into cur from private.exec_menu_meta where k = 'registry_version';
  if cur is not distinct from p_version then return jsonb_build_object('changed', false, 'version', p_version); end if;
  for it in select * from jsonb_array_elements(p_items) loop
    insert into private.exec_menu_registry (key, parent, level, label, module, route, perms, protected, critical, last_seen, removed_at)
    values (it->>'key', nullif(it->>'parent', ''), coalesce((it->>'level')::int, 1), coalesce(it->>'label', ''), coalesce(it->>'module', ''), coalesce(it->>'route', ''),
            coalesce(array(select jsonb_array_elements_text(it->'perms')), '{}'), coalesce((it->>'protected')::boolean, false),
            coalesce(array(select jsonb_array_elements_text(it->'critical')), '{}'), now(), null)
    on conflict (key) do update set parent = excluded.parent, level = excluded.level, label = excluded.label, module = excluded.module, route = excluded.route,
      perms = excluded.perms, protected = excluded.protected, critical = excluded.critical, last_seen = now(), removed_at = null
    returning (xmax = 0) into is_new;
    if is_new then added := added + 1; end if;
  end loop;
  update private.exec_menu_registry set removed_at = now()
   where removed_at is null and key not in (select x->>'key' from jsonb_array_elements(p_items) x);
  -- เมนูจำเป็นต่อการอนุมัติ: เปิดไว้เสมอสำหรับฝ่ายที่ต้องใช้ (ปิดไม่ได้)
  insert into private.exec_menu_grants (grp, key, enabled, reviewed_by, reviewed_at)
  select c, r.key, true, 'system', now() from private.exec_menu_registry r, unnest(r.critical) c
   where r.removed_at is null on conflict (grp, key) do update set enabled = true, updated_at = now() where private.exec_menu_grants.enabled = false;
  select v into seeded from private.exec_menu_meta where k = 'seeded';
  if seeded is null then
    -- ค่าเริ่มต้นครั้งแรก = เห็นเท่าที่เห็นอยู่ตอนนี้ตามสิทธิ์ตำแหน่ง (DIR_FIN / DIR_HR) — เมนูที่ต้องใช้สิทธิ์ที่ตำแหน่งไม่มี = ปิด
    foreach g in array array['fin', 'hr'] loop
      select coalesce(array(select x from unnest(c.permission_codes) x where x not like 'role:%'), '{}') into pos_perms
        from public.it_position_permissions c join public.hr_positions p on p.id = c.position_id
       where p.position_code = case g when 'fin' then 'DIR_FIN' else 'DIR_HR' end and c.application_key = 'cms' and c.status = 'active' limit 1;
      pos_perms := coalesce(pos_perms, '{}') || array['dash', 'pnl'];   -- Controller ดู Dashboard / P&L ได้ (74_ControllerAccess.gs · ดูอย่างเดียว)
      insert into private.exec_menu_grants (grp, key, enabled, reviewed_by, reviewed_at)
      select g, r.key,
             not r.protected and (cardinality(r.perms) = 0 or '*' = any(r.perms) or exists (select 1 from unnest(r.perms) q where q like 'fin:%') or r.perms && pos_perms),
             'system:seed', now()
        from private.exec_menu_registry r where r.removed_at is null
      on conflict (grp, key) do nothing;
    end loop;
    insert into private.exec_menu_meta (k, v) values ('seeded', now()::text) on conflict (k) do nothing;
  end if;
  insert into private.exec_menu_meta (k, v, updated_at) values ('registry_version', p_version, now())
  on conflict (k) do update set v = excluded.v, updated_at = now();
  perform private.exec_access_props_sync();
  return jsonb_build_object('changed', true, 'version', p_version, 'added', added);
end $$;

-- ส่งสิทธิ์ที่เหลือหลังตัดตามเมนูให้เซิร์ฟเวอร์หลังร้าน (backoffice · 75_ExecAccess.gs อ่าน props EXEC_ACCESS)
-- รูปแบบ {"<user id>": {"g":"fin","perms":[...]}} · perms = สิทธิ์ที่เมนูที่เปิดอยู่ใช้ (ตัดสิทธิ์ของเมนูที่ปิดออก · ไม่เพิ่มสิทธิ์)
create or replace function private.exec_access_props_sync()
returns text language plpgsql security definer set search_path = '' as $$
declare v text; cur text; h jsonb; i_role int;
begin
  select b.vals into h from backoffice.rows b where b.sheet = 'ผู้ใช้ระบบ (Users)' and b.r = 2 limit 1;
  select (o - 1)::int into i_role from jsonb_array_elements_text(h) with ordinality t(fld, o) where fld = 'role' limit 1;
  with u as (
    select r.vals->>0 as uid, private.exec_group_of('u:' || (r.vals->>0)) as g
      from backoffice.rows r where r.sheet = 'ผู้ใช้ระบบ (Users)' and r.r > 2 and lower(coalesce(r.vals->>i_role, '')) = 'verifier'
  ), a as (
    select u.uid, u.g, coalesce((select array_agg(distinct p order by p) from private.exec_menu_registry m, unnest(m.perms) p
                                  where m.removed_at is null and p not like 'fin:%' and p <> '*' and private.exec_allowed(u.g, m.key)), '{}') as perms
      from u where u.g is not null
  )
  select coalesce(jsonb_object_agg(uid, jsonb_build_object('g', g, 'perms', to_jsonb(perms)))::text, '{}') into v from a;
  if not exists (select 1 from private.exec_menu_meta where k = 'seeded') then v := '{}'; end if;   -- ยังไม่ซิงก์ทะเบียน = ยังไม่บังคับ
  select k.v into cur from backoffice.kv k where k.ns = 'props' and k.k = 'EXEC_ACCESS';
  if cur is distinct from v then
    insert into backoffice.kv (ns, k, v) values ('props', 'EXEC_ACCESS', v) on conflict (ns, k) do update set v = excluded.v;
  end if;
  return v;
end $$;

revoke all on function private.exec_group_of(text), private.exec_allowed(text, text), private.exec_allowed_keys(text), private.exec_pending(text),
  private.exec_menu_sync(jsonb, text), private.exec_access_props_sync() from public, anon, authenticated;

-- ผู้ถือตำแหน่งเปลี่ยน (ตั้ง Controller ใหม่ / ลาออก) → สิทธิ์หลังร้านตามทันในนาทีถัดไป
do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('exec-access-props', '* * * * *', 'select private.exec_access_props_sync()');
  end if;
end $$;
