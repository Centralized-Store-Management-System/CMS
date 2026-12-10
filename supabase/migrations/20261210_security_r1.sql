-- ความปลอดภัยรอบ 1 (10 ธ.ค. 2569 · เจ้าของอนุมัติ)
-- 3) ถอนสิทธิ์เขียน/อ่านที่ค้างให้ anon / authenticated บนตารางของ CMS ที่ไม่มี policy (RLS กันอยู่แล้ว — ถอนเพื่อกันอีกชั้น)
-- 4) เฝ้าระวัง: ล็อกอินผิดถี่ · บัญชีสิทธิ์สูงเปลี่ยน · ลายเซ็น LINE ผิด · ตารางเปิดสิทธิ์ให้คนนอก · ใบสมัครถี่ผิดปกติ · งานตั้งเวลาล้ม
--    → private.security_findings() ต่อท้ายตัวกวาดใน iam_auto_cycle → แสดงใน Owner › IT Monitor

-- ---------- 3) ถอนสิทธิ์ ----------
revoke all on public.iam_sync_receipts, public.iam_sync_state, public.iam_user_grants, public.staff_position_history,
  public.staff_request_flows, public.staff_requests from anon, authenticated;
revoke all on public.staff_push_subscriptions from anon;   -- authenticated มี policy ของ Line-Order (staff manage own push subscriptions) — คงไว้

-- ---------- 4) ตารางเก็บเหตุการณ์ (เขียนโดยเซิร์ฟเวอร์เท่านั้น) ----------
create table if not exists public.security_login_fails (
  id bigserial primary key, at timestamptz not null default now(), ip_hash text not null default '', who text not null default '', app text not null default ''
);
create index if not exists security_login_fails_at_idx on public.security_login_fails (at desc);
create table if not exists public.security_events (
  id bigserial primary key, at timestamptz not null default now(), kind text not null, detail jsonb not null default '{}'::jsonb
);
create index if not exists security_events_kind_at_idx on public.security_events (kind, at desc);
create table if not exists public.security_state (k text primary key, v jsonb not null default '{}'::jsonb, at timestamptz not null default now());
alter table public.security_login_fails enable row level security;
alter table public.security_events enable row level security;
alter table public.security_state enable row level security;
revoke all on public.security_login_fails, public.security_events, public.security_state from anon, authenticated;

-- บัญชีสิทธิ์สูง (Admin / จัดการผู้ใช้ / ตั้งค่าระบบ) ตอนนี้ — ใช้เทียบกับรอบก่อน
create or replace function private.security_priv_users() returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(u.vals->>0, jsonb_build_object(
      'user', u.vals->>private.bo_col('ผู้ใช้ระบบ (Users)','username'),
      'role', u.vals->>private.bo_col('ผู้ใช้ระบบ (Users)','role'),
      'perms', (select string_agg(x, ',' order by x) from unnest(string_to_array(coalesce(u.vals->>private.bo_col('ผู้ใช้ระบบ (Users)','perms'),''), ',')) x where x in ('admin','users','settings')))), '{}'::jsonb)
  from backoffice.rows u
  where u.sheet = 'ผู้ใช้ระบบ (Users)' and u.r > 2 and coalesce(u.vals->>0,'') <> ''
    and coalesce(u.vals->>private.bo_col('ผู้ใช้ระบบ (Users)','status'),'') <> 'disabled'
    and (u.vals->>private.bo_col('ผู้ใช้ระบบ (Users)','role') in ('admin','owner')
      or exists (select 1 from unnest(string_to_array(coalesce(u.vals->>private.bo_col('ผู้ใช้ระบบ (Users)','perms'),''), ',')) x where x in ('admin','users','settings')))
$$;

create or replace function private.security_findings() returns jsonb language plpgsql security definer set search_path = '' as $$
declare out jsonb := '[]'::jsonb; cur jsonb; prev jsonb; d text; n int; uk text;
begin
  -- ก) ล็อกอินผิดถี่ (บันทึกโดย Edge Function backoffice) — 15 นาทีล่าสุด
  select string_agg(format('เครือข่าย %s… ผิด %s ครั้ง', left(ip_hash, 6), c), ' · ') into d
    from (select ip_hash, count(*) c from public.security_login_fails where at > now() - interval '15 minutes' group by ip_hash having count(*) >= 10 order by 2 desc limit 5) x;
  if d is not null then out := out || jsonb_build_array(jsonb_build_object('level','danger','code','SEC_LOGIN_BRUTE','title','มีการเดารหัสเข้าระบบ (ใส่ผิดถี่ผิดปกติ)','detail',d,'action','ระบบบล็อกการเข้าระบบจากเครือข่ายนั้นชั่วคราวแล้ว · ถ้าไม่ใช่พนักงานลืมรหัส ให้เปลี่ยน PIN ของบัญชีที่ถูกเดา')); end if;
  select string_agg(format('%s ผิด %s ครั้ง', who, c), ' · ') into d
    from (select who, count(*) c from public.security_login_fails where at > now() - interval '1 hour' and who <> '' group by who having count(*) >= 8 order by 2 desc limit 5) x;
  if d is not null then out := out || jsonb_build_array(jsonb_build_object('level','warning','code','SEC_LOGIN_TARGET','title','บัญชีถูกลองใส่รหัสผิดหลายครั้ง','detail',d,'action','ถามเจ้าของบัญชีว่าลืมรหัสหรือไม่ · ถ้าไม่ใช่ ให้เปลี่ยน PIN')); end if;

  -- ข) บัญชีสิทธิ์สูงเปลี่ยน (เพิ่ม / ถูกให้สิทธิ์ Admin / ถอน) — เก็บเป็นเหตุการณ์ แสดง 24 ชม.
  cur := private.security_priv_users();
  select s.v into prev from public.security_state s where s.k = 'priv_users';
  if prev is null then
    insert into public.security_state (k, v) values ('priv_users', cur);
  elsif prev <> cur then
    for uk in select jsonb_object_keys(cur) loop
      if not prev ? uk then insert into public.security_events (kind, detail) values ('priv_added', cur->uk);
      elsif prev->uk <> cur->uk then insert into public.security_events (kind, detail) values ('priv_changed', jsonb_build_object('before', prev->uk, 'after', cur->uk)); end if;
    end loop;
    for uk in select jsonb_object_keys(prev) loop
      if not cur ? uk then insert into public.security_events (kind, detail) values ('priv_removed', prev->uk); end if;
    end loop;
    update public.security_state s set v = cur, at = now() where s.k = 'priv_users';
  end if;
  select string_agg(case kind when 'priv_added' then 'เพิ่ม ' || (detail->>'user') || ' (' || coalesce(detail->>'role','') || ')'
                              when 'priv_removed' then 'ถอน ' || (detail->>'user')
                              else 'เปลี่ยน ' || (detail->'after'->>'user') || ' → ' || coalesce(detail->'after'->>'role','') || coalesce(' ' || nullif(detail->'after'->>'perms',''), '') end, ' · ' order by at desc)
    into d from public.security_events where kind like 'priv_%' and at > now() - interval '24 hours';
  if d is not null then out := out || jsonb_build_array(jsonb_build_object('level','warning','code','SEC_PRIV_CHANGE','title','บัญชีสิทธิ์สูง (Admin / จัดการผู้ใช้ / ตั้งค่า) เปลี่ยนใน 24 ชม.','detail',d,'action','ถ้าไม่ได้ตั้งใจเปลี่ยน ให้ปิดบัญชีนั้นทันทีที่ User Management แล้วแจ้งผู้ดูแลระบบ')); end if;

  -- ค) ลายเซ็น LINE (Edge Function backoffice ตรวจ) — ผิด = มีคนปลอมข้อความ LINE
  select count(*) into n from public.security_events where kind = 'line_sig_fail' and at > now() - interval '24 hours';
  if n > 0 then out := out || jsonb_build_array(jsonb_build_object('level','danger','code','SEC_LINE_FORGED','title','มีข้อความปลอมอ้างว่ามาจาก LINE','detail',n || ' ครั้งใน 24 ชม. (ระบบปฏิเสธแล้ว)','action','ถ้าเพิ่งเปลี่ยน Channel Secret ให้อัปเดตค่าในระบบ · ถ้าไม่ใช่ แปลว่ามีคนพยายามเจาะ')); end if;
  if exists (select 1 from public.security_state s where s.k = 'line_sig_mode' and s.v->>'mode' = 'unverified' and s.at > now() - interval '2 days') then
    out := out || jsonb_build_array(jsonb_build_object('level','warning','code','SEC_LINE_UNVERIFIED','title','ยังไม่ได้ตั้ง LINE Channel Secret — ระบบยังตรวจไม่ได้ว่าข้อความ LINE มาจาก LINE จริง','detail','ข้อความ LINE ล่าสุดเข้ามาโดยไม่ได้ตรวจลายเซ็น','action','ใส่ Channel Secret ของ LINE OA (LINE Developers › Basic settings) ที่ Supabase › Edge Functions › Secrets ชื่อ LINE_CHANNEL_SECRETS'));
  end if;

  -- ง) ตารางเปิดสิทธิ์เขียนให้คนนอก (anon) โดยไม่มี policy คุม
  select string_agg(distinct g.table_schema || '.' || g.table_name, ', ') into d
    from information_schema.role_table_grants g
    where g.grantee = 'anon' and g.privilege_type in ('INSERT','UPDATE','DELETE') and g.table_schema in ('public','finance')
      and not exists (select 1 from pg_policies p where p.schemaname = g.table_schema and p.tablename = g.table_name and ('anon' = any(p.roles) or 'public' = any(p.roles)));
  if d is not null then out := out || jsonb_build_array(jsonb_build_object('level','warning','code','SEC_TABLE_GRANT','title','ตารางเปิดสิทธิ์เขียนให้คนนอก (ยังถูก RLS กันอยู่)','detail',d,'action','ถอนสิทธิ์ด้วย revoke ... from anon (ดู migration 20261210_security_r1.sql)')); end if;

  -- จ) ใบสมัครงานถี่ผิดปกติ (สแปม)
  select count(*) into n from public.job_applications where created_at > now() - interval '1 hour';
  if n >= 15 then out := out || jsonb_build_array(jsonb_build_object('level','warning','code','SEC_APPLY_SPAM','title','ใบสมัครงานเข้ามาถี่ผิดปกติ','detail',n || ' ใบใน 1 ชม.','action','ตรวจ HR › Recruitment ว่าเป็นสแปมหรือไม่')); end if;

  -- ฉ) งานตั้งเวลาล้ม
  select string_agg(distinct j.jobname, ', ') into d from cron.job_run_details r join cron.job j using (jobid)
    where r.status = 'failed' and r.start_time > now() - interval '1 hour';
  if d is not null then out := out || jsonb_build_array(jsonb_build_object('level','warning','code','SEC_CRON_FAIL','title','งานตั้งเวลาทำงานไม่สำเร็จในชั่วโมงที่ผ่านมา','detail',d,'action','ดูรายละเอียดที่ Supabase › Integrations › Cron')); end if;

  -- เก็บกวาด: เก็บประวัติ 90 วัน
  delete from public.security_login_fails where at < now() - interval '90 days';
  delete from public.security_events where at < now() - interval '90 days';
  return out;
end $$;
revoke all on function private.security_findings() from public, anon, authenticated;
revoke all on function private.security_priv_users() from public, anon, authenticated;

-- ต่อท้ายตัวกวาดใน iam_auto_cycle (ไม่แตะส่วนอื่น)
do $mig$
declare d text;
begin
  d := pg_get_functiondef('private.iam_auto_cycle'::regproc);
  if position('security_findings' in d) > 0 then return; end if;
  d := replace(d, '|| private.org_findings(),', '|| private.org_findings() || private.security_findings(),');
  if position('security_findings' in d) = 0 then raise exception 'iam_auto_cycle: แทรกไม่สำเร็จ'; end if;
  execute d;
end $mig$;
