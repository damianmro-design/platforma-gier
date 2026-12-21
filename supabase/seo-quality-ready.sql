create function zagraj_seo_private.mark_ready(p_slug text,p_revision integer,p_checks jsonb) returns void language plpgsql security invoker set search_path='' as $$
declare a public.zagraj_seo_articles%rowtype; q public.zagraj_seo_publication_queue%rowtype;
begin
 select * into a from public.zagraj_seo_articles where slug=p_slug for update;
 if not found or a.revision<>p_revision or a.draft_state<>'submitted' then raise exception 'ARTICLE_REVISION_CONFLICT'; end if;
 select * into q from public.zagraj_seo_publication_queue where article_slug=p_slug for update;
 if not found or q.expected_revision<>p_revision or q.status<>'planned' then raise exception 'QUEUE_NOT_PLANNED'; end if;
 if p_checks is null or not (p_checks @> '{"format":true,"facts":true,"links":true,"originality":true,"seasonality":true,"rights":true,"search_intent":true}'::jsonb) then raise exception 'QUALITY_EVIDENCE_REQUIRED'; end if;
 insert into public.zagraj_seo_quality_evidence(article_slug,revision,checks) values(p_slug,p_revision,p_checks) on conflict(article_slug,revision) do update set checks=excluded.checks,verified_at=now();
 update public.zagraj_seo_publication_queue set status='ready',quality_checked_at=now(),next_attempt_at=null,attempts=0,last_error=null,updated_at=now() where article_slug=p_slug;
end $$;
revoke all on function zagraj_seo_private.mark_ready(text,integer,jsonb) from public,anon,authenticated,service_role;