-- Activation runbook, not an automatically applied migration.
-- Install pg_cron only after verifying worker integration.
-- Do not run next_due_article() first: it locks queue before article,
-- whereas publish_due() locks article before queue.
create function zagraj_seo_private.run_publication_tick() returns integer
language plpgsql security invoker set search_path='' as $$
declare candidate text; published_count integer:=0;
begin
 if not pg_try_advisory_xact_lock(726104,1) then return 0; end if;
 if not exists(select 1 from public.zagraj_seo_automation_settings where singleton and enabled) then return 0; end if;
 for candidate in select q.article_slug from public.zagraj_seo_publication_queue q
 join public.zagraj_seo_articles a on a.slug=q.article_slug
 where q.status='ready' and q.scheduled_at<=now() and q.expected_revision=a.revision and a.draft_state='submitted'
 order by q.scheduled_at,q.article_slug limit 1
 loop
 perform zagraj_seo_private.publish_due(candidate);
 published_count:=published_count+1;
 end loop;
 return published_count;
end $$;
revoke all on function zagraj_seo_private.run_publication_tick() from public,anon,authenticated,service_role;
-- After end-to-end tests, separately activate:
-- create extension if not exists pg_cron;
-- select cron.schedule('zagraj-seo-publication','*/15 * * * *','select zagraj_seo_private.run_publication_tick()');
-- Pause by disabling automation settings; remove job via cron.unschedule.
-- Inspect cron.job_run_details for errors. Retry/backoff and weekly cap are pending.
