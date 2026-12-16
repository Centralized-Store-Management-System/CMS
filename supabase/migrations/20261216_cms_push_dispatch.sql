-- แจ้งเตือนบนหน้าจอล็อก (Web Push) ต่อจาก 20261216_cms_notifications.sql (16 ธ.ค. 2569 · เจ้าของร้าน)
-- ผู้บริหาร (Owner · Finance Controller): คำขอที่รออนุมัติ · พนักงาน: อนุมัติ / ไม่อนุมัติ / ส่งกลับ + ค่าใช้จ่ายเกินกำหนดเคลียร์ (7 วัน)
-- ทุกแหล่งเขียนลง public.cms_notifications (pushed_at ว่าง) → staff-request-api?action=push-dispatch ส่ง Push (cron ทุกนาที เฉพาะตอนมีของค้าง)
-- หน้าจอล็อกห้ามมีชื่อพนักงาน เหตุผล ยอดเงิน — มีแค่เลขที่เอกสาร

alter table public.cms_notifications add column if not exists pushed_at timestamptz;
update public.cms_notifications set pushed_at = created_at where pushed_at is null;   -- ของเดิม (ทดสอบ) ไม่ส่งซ้ำ
create index if not exists cms_notifications_unpushed_idx on public.cms_notifications (created_at) where pushed_at is null;

-- กุญแจ VAPID ที่ระบบสร้างเอง (staff-request-api · ใช้เมื่อไม่ได้ตั้ง Edge Function secret) — schema private ไม่มี API เข้าถึง
create table if not exists private.cms_push_vapid (
  id integer primary key check (id = 1),
  public_key text not null,
  private_key text not null,
  subject text not null,
  created_at timestamptz not null default now()
);
revoke all on private.cms_push_vapid from public, anon, authenticated;

create table if not exists public.cms_notify_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.cms_notify_settings enable row level security;
revoke all on public.cms_notify_settings from anon, authenticated;
insert into public.cms_notify_settings (key, value) values ('clear_overdue_days', '7'::jsonb) on conflict (key) do nothing;

-- คนเดียวกันมีได้หลายรหัส: บัญชีผู้ใช้ (u:) · พนักงานในแอปลงเวลา (e:) · รหัสพนักงาน (c: จาก Finance) → ส่งให้ทุกรหัส
-- (1 เครื่องผูก 1 รหัส เพราะ endpoint ไม่ซ้ำ → ไม่ได้ Push ซ้ำ)
create or replace function private.cms_person_refs(p_ref text)
returns setof text language plpgsql stable security definer set search_path = '' as $function$
declare v_emp text := ''; v_uid text := '';
begin
  if coalesce(p_ref, '') = '' then return; end if;
  return next p_ref;
  if p_ref = 'owner' then return; end if;
  if p_ref like 'u:%' then
    v_uid := substr(p_ref, 3);
    select coalesce(r.vals->>4, '') into v_emp from backoffice.rows r where r.sheet = 'ผู้ใช้ระบบ (Users)' and r.r > 2 and r.vals->>0 = v_uid limit 1;
  elsif p_ref like 'e:%' then
    v_emp := substr(p_ref, 3);
  elsif p_ref like 'c:%' then
    select coalesce(r.vals->>0, '') into v_emp from backoffice.rows r where r.sheet = 'พนักงาน' and r.r > 2 and lower(r.vals->>1) = lower(substr(p_ref, 3)) limit 1;
  end if;
  if coalesce(v_emp, '') <> '' then
    if p_ref <> 'e:' || v_emp then return next 'e:' || v_emp; end if;
    if v_uid = '' then
      select coalesce(r.vals->>0, '') into v_uid from backoffice.rows r where r.sheet = 'ผู้ใช้ระบบ (Users)' and r.r > 2 and r.vals->>4 = v_emp
        and coalesce(r.vals->>8, '') <> 'disabled' limit 1;
      if coalesce(v_uid, '') <> '' and p_ref <> 'u:' || v_uid then return next 'u:' || v_uid; end if;
    end if;
  end if;
end $function$;

-- เขียนแจ้งเตือน 1 เรื่องให้ทุกรหัสของคนนั้น · href ของแอปลงเวลา = clock.html
create or replace function private.cms_notify(p_ref text, p_key text, p_type text, p_title text, p_body text, p_href text)
returns integer language plpgsql security definer set search_path = '' as $function$
declare v_ref text; n integer := 0; k integer;
begin
  for v_ref in select distinct x from private.cms_person_refs(p_ref) x loop
    insert into public.cms_notifications (recipient_ref, event_key, event_type, title, body, href)
    values (v_ref, p_key, p_type, left(p_title, 120), left(p_body, 240),
      case when v_ref like 'e:%' then './clock.html#notifications' else coalesce(nullif(p_href, ''), './index.html#notifications') end)
    on conflict (recipient_ref, event_key) do nothing;
    get diagnostics k = row_count; n := n + k;
  end loop;
  return n;
end $function$;

-- Finance เบิก–เคลียร์: ทุกขั้นบันทึก finance.approval_events → แจ้งคนที่ต้องทำต่อ / ผู้เบิก
create or replace function private.cms_notify_finance()
returns trigger language plpgsql security definer set search_path = '' as $function$
declare d record; v_kind text; v_no text; v_href text; v_who text; v_req text; v_key text;
begin
  begin
    if new.entity_type = 'document' then
      select x.id, x.company_id, x.document_number, x.document_type, x.created_by, x.expense_kind into d from finance.documents x where x.id = new.entity_id;
    elsif new.entity_type = 'expense_clearance' then
      select x.id, x.company_id, x.document_number, x.document_type, x.created_by, x.expense_kind into d
        from finance.expense_clearances c join finance.documents x on x.id = c.document_id where c.id = new.entity_id;
    else return new; end if;
    if d.id is null or d.document_type not in ('expense', 'bill', 'payment_voucher') then return new; end if;
    v_kind := case when d.expense_kind = 'travel' then 'คำขออนุมัติเดินทาง' else 'คำขอเบิก' end;
    v_no := coalesce(d.document_number, '');
    v_href := './index.html#fin/expflow/' || d.id::text;
    v_req := coalesce(d.created_by, '');
    v_key := 'fin:' || new.id::text;
    -- งานรออนุมัติ (ผู้บริหาร)
    if new.entity_type = 'document' and new.action = 'submitted' then
      if new.actor_ref <> 'owner' then perform private.cms_notify('owner', v_key, 'approval_request', v_kind || 'ใหม่ รออนุมัติ', 'เลขที่ ' || v_no, v_href); end if;
    elsif new.entity_type = 'expense_clearance' and new.action = 'submitted' then
      if exists (select 1 from finance.user_roles r where r.company_id = d.company_id and r.role_code = 'verifier' and r.is_active) then
        for v_who in select r.cms_actor_ref from finance.user_roles r where r.company_id = d.company_id and r.role_code = 'verifier' and r.is_active and r.cms_actor_ref <> new.actor_ref loop
          perform private.cms_notify(v_who, v_key, 'approval_request', 'เคลียร์ค่าใช้จ่ายรอตรวจ', 'เลขที่ ' || v_no, v_href);
        end loop;
      elsif new.actor_ref <> 'owner' then
        perform private.cms_notify('owner', v_key, 'approval_request', 'เคลียร์ค่าใช้จ่ายรอตรวจ', 'เลขที่ ' || v_no, v_href);
      end if;
    elsif new.entity_type = 'expense_clearance' and new.action in ('owner_approved', 'resubmitted_to_verifier') then
      if new.actor_ref <> 'owner' then perform private.cms_notify('owner', v_key, 'approval_request', 'เคลียร์ผ่านการตรวจ รอปิดงาน', 'เลขที่ ' || v_no, v_href); end if;
    -- ผลการพิจารณา (ผู้เบิก)
    elsif new.action in ('approved', 'returned', 'rejected', 'verified', 'verifier_returned') and v_req <> '' and v_req <> new.actor_ref then
      perform private.cms_notify(v_req, v_key, 'request_status',
        case
          when new.entity_type = 'document' and new.action = 'approved' then v_kind || 'ได้รับอนุมัติ'
          when new.entity_type = 'document' and new.action = 'returned' then v_kind || 'ถูกส่งกลับให้แก้ไข'
          when new.entity_type = 'document' and new.action = 'rejected' then v_kind || 'ไม่ได้รับอนุมัติ'
          when new.action = 'verified' then 'ปิดงานเคลียร์แล้ว'
          when new.action = 'rejected' then 'เคลียร์ค่าใช้จ่ายไม่ได้รับอนุมัติ'
          else 'เคลียร์ค่าใช้จ่ายถูกส่งกลับให้แก้ไข' end,
        'เลขที่ ' || v_no || case when new.entity_type = 'document' and new.action = 'approved' then ' · จ่ายแล้วเคลียร์ภายในกำหนด' else '' end,
        v_href);
    end if;
  exception when others then
    raise warning 'cms_notify_finance: %', sqlerrm;   -- แจ้งเตือนพลาดต้องไม่ทำให้งานบัญชีล้ม
  end;
  return new;
end $function$;

drop trigger if exists cms_notify_finance on finance.approval_events;
create trigger cms_notify_finance after insert on finance.approval_events for each row execute function private.cms_notify_finance();

-- ค่าใช้จ่ายเกินกำหนดเคลียร์: อนุมัติแล้วเกิน N วัน (ค่าเริ่ม 7 · cms_notify_settings.clear_overdue_days) ยังไม่ส่งเคลียร์ → เตือนผู้เบิกวันละครั้ง
create or replace function private.cms_notify_overdue()
returns integer language plpgsql security definer set search_path = '' as $function$
declare v_days integer; r record; n integer := 0;
begin
  select coalesce((value #>> '{}')::integer, 7) into v_days from public.cms_notify_settings where key = 'clear_overdue_days';
  v_days := greatest(1, coalesce(v_days, 7));
  for r in
    select x.id, x.document_number, x.created_by, x.expense_kind, ap.at
    from finance.documents x
    join lateral (select max(e.created_at) as at from finance.approval_events e where e.entity_type = 'document' and e.entity_id = x.id and e.action = 'approved') ap on true
    left join finance.expense_clearances c on c.document_id = x.id
    where x.status = 'approved' and x.document_type in ('expense', 'payment_voucher') and coalesce(x.created_by, '') <> ''
      and ap.at < now() - make_interval(days => v_days)
      and (c.id is null or c.status in ('draft', 'returned'))
  loop
    n := n + private.cms_notify(r.created_by, 'overdue:' || r.id::text || ':' || to_char(now() at time zone 'Asia/Bangkok', 'YYYY-MM-DD'), 'request_status',
      'ค่าใช้จ่ายเกินกำหนดเคลียร์',
      'เลขที่ ' || coalesce(r.document_number, '') || ' อนุมัติเกิน ' || v_days || ' วันแล้ว กรุณาส่งเคลียร์',
      './index.html#fin/expflow/' || r.id::text);
  end loop;
  return n;
end $function$;

-- ส่ง Push ที่ค้าง: เรียก Edge Function เฉพาะตอนมีของ (ประหยัดโควตา) · กุญแจ cron เดิมของระบบ (ห้ามแสดง)
create or replace function private.cms_push_tick()
returns void language plpgsql security definer set search_path = '' as $function$
begin
  if exists (select 1 from public.cms_notifications where pushed_at is null and created_at > now() - interval '1 hour') then
    perform net.http_post(
      url := 'https://ytxbnqosenolojifeikf.supabase.co/functions/v1/staff-request-api?action=push-dispatch',
      body := jsonb_build_object('k', (select v from backoffice.kv where ns = 'props' and k = 'CRON_KEY')),
      headers := '{"content-type":"application/json"}'::jsonb,
      timeout_milliseconds := 30000);
  end if;
end $function$;

revoke all on function private.cms_person_refs(text), private.cms_notify(text, text, text, text, text, text), private.cms_notify_overdue(), private.cms_push_tick() from public, anon, authenticated;

select cron.unschedule(jobid) from cron.job where jobname in ('cms-push-dispatch', 'cms-notify-overdue');
select cron.schedule('cms-push-dispatch', '* * * * *', 'select private.cms_push_tick()');
select cron.schedule('cms-notify-overdue', '7 2 * * *', 'select private.cms_notify_overdue()');   -- 09:07 น. เวลาไทย
