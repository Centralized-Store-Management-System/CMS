-- CMS Connect Claude (18 ธ.ค. 2569 · เจ้าของร้าน)
-- สวิตช์เปิด/ปิดการทำงานของ AI ผู้ดูแลระบบ (Claude) + บันทึกงานรายวัน + บันทึกการเปลี่ยนโครงสร้างฐานข้อมูลอัตโนมัติ
--   เปิด = Claude ทำงานได้เต็มรูปแบบ (วิเคราะห์ · แก้ · ทดสอบ · deploy ตามที่ได้รับมอบหมาย)
--   ปิด  = พักสิทธิ์ชั่วคราว: Claude ต้องหยุดเขียน/แก้/deploy/merge (อ่านอย่างเดียว) จนกว่า Owner จะเปิด
--          บังคับด้วย: ① ขั้นตอนของ Claude (AGENTS.md: ตรวจ private.ai_agent_enabled() ก่อนเขียนทุกครั้ง)
--                    ② GitHub Actions `ai-switch` ล้มทุก PR ที่มีงานของ Claude ขณะปิด → merge ไม่ได้
--                    ③ บันทึกอัตโนมัติ: ทุกการเปลี่ยนโครงสร้างฐานข้อมูลถูกจด (ปิดอยู่ = ติดธง + IT Monitor เตือน)
--   การตัดสิทธิ์ถาวร = ถอดการเชื่อมต่อ Supabase / GitHub ใน Claude (นอกระบบนี้)

create table if not exists public.ai_agent_state (
  id smallint primary key default 1 check (id = 1),
  enabled boolean not null default true,
  reason text,
  changed_by text,
  changed_at timestamptz not null default now()
);
insert into public.ai_agent_state (id, enabled, reason, changed_by) values (1, true, 'เริ่มใช้งาน CMS Connect Claude', 'owner') on conflict (id) do nothing;

create table if not exists public.ai_agent_activity (
  id bigserial primary key,
  at timestamptz not null default now(),
  day date not null default (now() at time zone 'Asia/Bangkok')::date,
  source text not null default 'claude' check (source in ('claude', 'ddl', 'switch', 'deploy')),
  kind text not null default 'note',          -- analyze · fix · feature · test · deploy · migration · data · approval · note
  title text not null,
  detail text,
  ref text,                                   -- ลิงก์ PR / เลข PR / ชื่อ migration / ชื่อฟังก์ชัน
  status text not null default 'done' check (status in ('done', 'in_progress', 'pending_approval', 'failed', 'blocked')),
  while_off boolean not null default false,   -- เกิดขึ้นขณะสวิตช์ปิด
  meta jsonb not null default '{}'::jsonb
);
create index if not exists ai_agent_activity_day_idx on public.ai_agent_activity (day desc, at desc);

alter table public.ai_agent_state enable row level security;
alter table public.ai_agent_activity enable row level security;
revoke all on public.ai_agent_state, public.ai_agent_activity from anon, authenticated;
revoke all on sequence public.ai_agent_activity_id_seq from anon, authenticated;

create or replace function private.ai_agent_enabled() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select enabled from public.ai_agent_state where id = 1), false)
$$;

-- Claude บันทึกงานของตัวเอง (เรียกผ่าน SQL ทุกครั้งที่ทำงานสำคัญ)
create or replace function private.ai_log(p_kind text, p_title text, p_detail text default null, p_ref text default null,
  p_status text default 'done', p_meta jsonb default '{}'::jsonb) returns bigint
language plpgsql security definer set search_path = '' as $$
declare v bigint;
begin
  insert into public.ai_agent_activity (source, kind, title, detail, ref, status, while_off, meta)
  values ('claude', left(coalesce(p_kind, 'note'), 30), left(p_title, 300), left(p_detail, 4000), left(p_ref, 300),
          coalesce(p_status, 'done'), not private.ai_agent_enabled(), coalesce(p_meta, '{}'::jsonb))
  returning id into v;
  return v;
end $$;

-- บันทึกการเปลี่ยนโครงสร้างฐานข้อมูลอัตโนมัติ (ทุกคน ทุกช่องทาง · ไม่ต้องพึ่งการรายงานของ Claude)
create or replace function private.ai_ddl_audit() returns event_trigger
language plpgsql security definer set search_path = '' as $$
declare r record; objs text[] := '{}'; tags text[] := '{}'; off boolean;
begin
  begin
    for r in select * from pg_event_trigger_ddl_commands() loop
      if r.schema_name is null or r.schema_name in ('public', 'private', 'finance', 'backoffice') then
        objs := objs || coalesce(r.object_identity, r.object_type);
        tags := tags || r.command_tag;
      end if;
    end loop;
    if array_length(objs, 1) is null then return; end if;
    off := not private.ai_agent_enabled();
    insert into public.ai_agent_activity (source, kind, title, detail, status, while_off, meta)
    values ('ddl', 'migration',
            'เปลี่ยนโครงสร้างฐานข้อมูล: ' || array_to_string((select array_agg(distinct t) from unnest(tags) t), ', '),
            array_to_string(objs[1:20], ' · ') || case when array_length(objs, 1) > 20 then ' … (+' || (array_length(objs, 1) - 20) || ')' else '' end,
            'done', off,
            jsonb_build_object('role', current_user, 'count', array_length(objs, 1)));
  exception when others then null;   -- บันทึกพลาดต้องไม่ทำให้งานจริงล้ม
  end;
end $$;
drop event trigger if exists ai_ddl_audit;
create event trigger ai_ddl_audit on ddl_command_end execute function private.ai_ddl_audit();

-- ข้อตรวจ IT Monitor: มีการเปลี่ยนแปลงขณะสวิตช์ปิด (24 ชม.)
create or replace function private.ai_agent_findings() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(x), '[]'::jsonb) from (
    select jsonb_build_object('level', 'warning', 'code', 'AI_WHILE_OFF',
      'title', 'มีการเปลี่ยนแปลงระบบขณะปิด CMS Connect Claude',
      'detail', count(*) || ' รายการใน 24 ชม. · ล่าสุด ' || to_char(max(at) at time zone 'Asia/Bangkok', 'DD/MM HH24:MI'),
      'action', 'ตรวจที่ Owner App › Connections › CMS Connect Claude') x
    from public.ai_agent_activity where while_off and source in ('claude', 'ddl', 'deploy') and at > now() - interval '24 hours'
    having count(*) > 0
  ) s
$$;

revoke all on function private.ai_agent_enabled(), private.ai_log(text, text, text, text, text, jsonb), private.ai_ddl_audit(), private.ai_agent_findings() from public, anon, authenticated;

-- ต่อข้อตรวจเข้า IT Monitor (แก้เฉพาะรายการ findings ของ iam_auto_cycle · คงส่วนอื่นตามฐานข้อมูลจริง)
do $$
declare d text := pg_get_functiondef('private.iam_auto_cycle'::regproc);
begin
  if position('private.ai_agent_findings()' in d) = 0 then
    d := replace(d, 'private.iam_cycle_findings()', 'private.iam_cycle_findings() || private.ai_agent_findings()');
    execute d;
  end if;
end $$;
