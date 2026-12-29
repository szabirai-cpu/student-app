-- Reminder server for Subwise. Stores only what is needed to send a reminder:
-- the phone's push address, and for each reminder a time, a title and a short line.
-- No subscriptions list, prices history, allowance or notes are stored here.

create table if not exists public.push_devices (
  id uuid primary key default gen_random_uuid(),
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  time_zone text,
  created_at timestamptz not null default now(),
  last_seen timestamptz not null default now()
);

create table if not exists public.push_reminders (
  device_id uuid not null references public.push_devices(id) on delete cascade,
  id text not null,
  send_at timestamptz not null,
  title text not null,
  body text not null default '',
  url text not null default '/notifications',
  sent_at timestamptz,
  primary key (device_id, id)
);

create index if not exists push_reminders_due on public.push_reminders (send_at) where sent_at is null;

-- Only the server functions (service role) can read or write. No public access at all.
alter table public.push_devices enable row level security;
alter table public.push_reminders enable row level security;

-- Clean up reminders sent more than 30 days ago.
create or replace function public.push_cleanup() returns void language sql as $$
  delete from public.push_reminders where sent_at < now() - interval '30 days';
$$;
