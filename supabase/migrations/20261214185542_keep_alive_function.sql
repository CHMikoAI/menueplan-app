-- The free Supabase project pauses after 7 days without requests. A daily Vercel Cron job
-- (vercel.json -> api/keep-alive.ts) calls this function with the publishable key, i.e. as
-- anon, who may not read any table. It touches no data and only answers true.

create function public.keep_alive()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select true;
$$;

revoke all on function public.keep_alive() from public, anon, authenticated;
grant execute on function public.keep_alive() to anon;
