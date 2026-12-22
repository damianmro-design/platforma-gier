-- REVIEW ONLY; apply after consolidated and rate-limit review migrations.
begin;
create index zagadaj_rate_events_expiry on public.zagadaj_rate_events(created_at);
create index zagadaj_typing_expiry on public.zagadaj_typing(expires_at);
create index zagadaj_activity_expiry on public.zagadaj_activity(seen_at);
create function public.zagadaj_cleanup_ephemeral() returns jsonb
language plpgsql security invoker set search_path='' as $$
declare rates integer; typing integer; activity integer;
begin
 delete from public.zagadaj_rate_events where ctid in(select ctid from public.zagadaj_rate_events where created_at<clock_timestamp()-interval '24 hours' limit 10000 for update skip locked);
 get diagnostics rates=row_count;
 delete from public.zagadaj_typing where ctid in(select ctid from public.zagadaj_typing where expires_at<clock_timestamp()-interval '1 hour' limit 10000 for update skip locked);
 get diagnostics typing=row_count;
 delete from public.zagadaj_activity where ctid in(select ctid from public.zagadaj_activity where seen_at<clock_timestamp()-interval '24 hours' limit 10000 for update skip locked);
 get diagnostics activity=row_count;
 return jsonb_build_object('rate_events',rates,'typing',typing,'activity',activity);
end $$;
revoke all on function public.zagadaj_cleanup_ephemeral() from public,anon,authenticated,service_role;
commit;
-- Owner-only manual invocation in isolated DB. Schedule hourly only after
-- verifying pg_cron availability, job owner, retention and execution plans.
-- Never delete messages, reports, friendships, settings or notifications here.
