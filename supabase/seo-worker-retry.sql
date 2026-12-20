-- Review-only; apply after worker design and publish migrations.
alter table public.zagraj_seo_publication_queue add column next_attempt_at timestamptz;
create or replace function zagraj_seo_private.run_publication_tick() returns integer
language plpgsql security invoker set search_path='' as $$
declare candidate text; candidate_revision integer; candidate_at timestamptz; cap integer; week_start timestamptz; week_end timestamptz; errcode_text text;
begin
 if not pg_try_advisory_xact_lock(726104,1) then return 0; end if;
 select articles_per_week into cap from public.zagraj_seo_automation_settings where singleton and enabled for share;
 if not found then return 0; end if;
 week_start:=date_trunc('week',now() at time zone 'Europe/Warsaw') at time zone 'Europe/Warsaw';
 week_end:=(date_trunc('week',now() at time zone 'Europe/Warsaw')+interval '7 days') at time zone 'Europe/Warsaw';
 if (select count(*) from public.zagraj_seo_worker_log where created_at>=week_start and created_at<week_end)>=cap then return 0; end if;
 select q.article_slug,q.expected_revision,q.scheduled_at into candidate,candidate_revision,candidate_at from public.zagraj_seo_publication_queue q
 join public.zagraj_seo_articles a on a.slug=q.article_slug
 where q.status='ready' and q.scheduled_at<=now() and coalesce(q.next_attempt_at,q.scheduled_at)<=now()
 and q.expected_revision=a.revision and a.draft_state='submitted' and q.attempts<3
 order by q.scheduled_at,q.article_slug limit 1;
 if not found then return 0; end if;
 begin
 perform zagraj_seo_private.publish_due(candidate);
 return 1;
 exception when others then
 get stacked diagnostics errcode_text=returned_sqlstate;
 update public.zagraj_seo_publication_queue q set attempts=q.attempts+1,
 status=case when errcode_text in ('40001','40P01','55P03') and q.attempts+1<3 then 'ready' else 'failed' end,
 next_attempt_at=case when errcode_text in ('40001','40P01','55P03') and q.attempts+1<3 then now()+interval '30 minutes'*(q.attempts+1) else null end,
 last_error='SQLSTATE '||errcode_text,updated_at=now()
 where q.article_slug=candidate and q.expected_revision=candidate_revision and q.scheduled_at=candidate_at and q.status='ready' and exists(select 1 from public.zagraj_seo_articles a where a.slug=q.article_slug and a.revision=q.expected_revision and a.draft_state='submitted');
 return 0;
 end;
end $$;
revoke all on function zagraj_seo_private.run_publication_tick() from public,anon,authenticated,service_role;
