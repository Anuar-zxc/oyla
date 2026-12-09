-- Monthly AI spend for the budget guard (service role only)
create or replace function public.ai_spend_month()
returns numeric language sql stable security definer set search_path = '' as $$
  select coalesce(sum(cost_usd), 0)
  from public.ai_usage
  where created_at >= date_trunc('month', now() at time zone 'Asia/Almaty') at time zone 'Asia/Almaty'
$$;
revoke execute on function public.ai_spend_month() from public, anon, authenticated;
grant execute on function public.ai_spend_month() to service_role;

insert into private.app_config (key, value) values
  ('site_url', 'https://oyla.vercel.app'),
  ('model_fast', 'claude-haiku-5-5'),
  ('model_smart', 'claude-sonnet-5-5'),
  ('weekly_max_children', '30')
on conflict (key) do nothing;

-- The hourly job now lives in the `telegram` function (cron requests carry x-cron-secret)
select cron.unschedule('oyla-hourly');
select cron.schedule(
  'oyla-hourly',
  '7 * * * *',
  $$
  select net.http_post(
    url := 'https://xwtsspsbwqmtksuzziba.supabase.co/functions/v1/telegram',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select value from private.app_config where key = 'cron_secret')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 55000
  );
  $$
);
