-- CMS Central Notifications + Web Push
-- Custom CMS sessions are validated by staff-request-api; browser clients never receive table privileges.
create table if not exists public.cms_notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_ref text not null,
  event_key text not null,
  event_type text not null,
  title text not null,
  body text not null,
  href text not null default './index.html#notifications',
  created_at timestamptz not null default now(),
  read_at timestamptz,
  constraint cms_notifications_recipient_event_uq unique (recipient_ref, event_key)
);

create index if not exists cms_notifications_recipient_created_idx
  on public.cms_notifications (recipient_ref, created_at desc);
create index if not exists cms_notifications_unread_idx
  on public.cms_notifications (recipient_ref, created_at desc)
  where read_at is null;

create table if not exists public.cms_push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  recipient_ref text not null,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  user_agent text,
  app_scope text not null default 'backoffice',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint cms_push_endpoint_https_chk check (endpoint like 'https://%')
);

create index if not exists cms_push_subscriptions_recipient_active_idx
  on public.cms_push_subscriptions (recipient_ref, is_active);

alter table public.cms_notifications enable row level security;
alter table public.cms_push_subscriptions enable row level security;

-- All reads/writes go through the authenticated CMS Edge Function (custom CMS session).
-- Do not grant anon/authenticated access or create a permissive client policy.
revoke all on public.cms_notifications from anon, authenticated;
revoke all on public.cms_push_subscriptions from anon, authenticated;
