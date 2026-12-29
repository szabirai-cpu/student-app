-- Run once in the Supabase SQL editor after deploying the functions (see docs/push-setup.md).
-- Replace YOUR-PROJECT-REF and YOUR-CRON-SECRET first.
create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule('subwise-send-due', '*/5 * * * *', $$
  select net.http_post(
    url := 'https://YOUR-PROJECT-REF.supabase.co/functions/v1/send-due',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', 'YOUR-CRON-SECRET'),
    body := '{}'::jsonb
  );
$$);
