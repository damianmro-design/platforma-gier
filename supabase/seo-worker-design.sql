-- Review-only worker foundation. Do not schedule or grant execution to API roles.
-- Publication transaction must be implemented and tested before enabling automation.
create schema if not exists zagraj_seo_private;
revoke all on schema zagraj_seo_private from public,anon,authenticated,service_role;
create function zagraj_seo_private.next_due_article()
returns setof public.zagraj_seo_publication_queue
language sql security invoker set search_path='' as $$
 select q.* from public.zagraj_seo_publication_queue q
 join public.zagraj_seo_articles a on a.slug=q.article_slug
 where q.status='ready' and q.scheduled_at<=now()
 and q.quality_checked_at is not null
 and a.revision=q.expected_revision and a.draft_state='submitted'
 and exists(select 1 from public.zagraj_seo_automation_settings s where s.singleton and s.enabled)
 order by q.scheduled_at,q.article_slug
 limit 1 for update of q skip locked;
$$;
revoke all on function zagraj_seo_private.next_due_article() from public,anon,authenticated,service_role;
-- Caller must hold settings and article locks and revalidate all evidence in the
-- same transaction as snapshot, history, audit and queue updates.
-- Never call the owner MFA RPC with synthetic JWT claims.
