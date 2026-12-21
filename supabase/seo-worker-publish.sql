-- Review-only migration; requires evidence and scheduler integration tests.
create table public.zagraj_seo_quality_evidence (
 article_slug text not null references public.zagraj_seo_articles(slug),
 revision integer not null check(revision>0),
 checks jsonb not null check(jsonb_typeof(checks)='object'),
 verified_at timestamptz not null default now(),
 primary key(article_slug,revision)
);
alter table public.zagraj_seo_quality_evidence enable row level security;
revoke all on public.zagraj_seo_quality_evidence from public,anon,authenticated,service_role;
create table public.zagraj_seo_worker_log (
 id bigint generated always as identity primary key,
 article_slug text not null,
 source_revision integer not null,
 published_revision integer not null,
 created_at timestamptz not null default now(),
 unique(article_slug,source_revision)
);
alter table public.zagraj_seo_worker_log enable row level security;
revoke all on public.zagraj_seo_worker_log from public,anon,authenticated,service_role;
create function zagraj_seo_private.publish_due(p_slug text) returns integer
language plpgsql security invoker set search_path='' as $$
declare a public.zagraj_seo_articles%rowtype; q public.zagraj_seo_publication_queue%rowtype; d jsonb; r integer; enabled_now boolean;
begin
 select enabled into enabled_now from public.zagraj_seo_automation_settings where singleton for share;
 if enabled_now is distinct from true then raise exception 'AUTOMATION_DISABLED'; end if;
 select * into a from public.zagraj_seo_articles where slug=p_slug for update;
 if not found then raise exception 'ARTICLE_NOT_FOUND'; end if;
 select * into q from public.zagraj_seo_publication_queue where article_slug=p_slug for update;
 if not found or q.status<>'ready' or q.scheduled_at>now() or q.quality_checked_at is null or q.expected_revision<>a.revision or a.draft_state<>'submitted' then raise exception 'NOT_READY'; end if;
 if not exists(select 1 from public.zagraj_seo_quality_evidence e where e.article_slug=p_slug and e.revision=a.revision and e.checks @> '{"format":true,"facts":true,"links":true,"originality":true,"seasonality":true,"rights":true,"search_intent":true}'::jsonb) then raise exception 'QUALITY_EVIDENCE_REQUIRED'; end if;
 d:=a.draft;
 if exists(select 1 from unnest(array['category_slug','title','description','body_markdown','seo_title']) k where jsonb_typeof(d->k) is distinct from 'string' or trim(d->>k)='') then raise exception 'INVALID_ARTICLE'; end if;
 insert into public.zagraj_seo_published(slug,category_slug,title,description,body_markdown,seo_title)
 values(p_slug,d->>'category_slug',trim(d->>'title'),trim(d->>'description'),d->>'body_markdown',trim(d->>'seo_title'))
 on conflict(slug) do update set category_slug=excluded.category_slug,title=excluded.title,description=excluded.description,body_markdown=excluded.body_markdown,seo_title=excluded.seo_title,updated_at=now();
 delete from public.zagraj_seo_article_games where article_slug=p_slug;
 if d ? 'game_slugs' then
 if jsonb_typeof(d->'game_slugs') is distinct from 'array' then raise exception 'INVALID_GAME_LINKS'; end if;
 if exists(select 1 from jsonb_array_elements(d->'game_slugs') v where jsonb_typeof(v)<>'string' or not exists(select 1 from public.zagraj_catalog_games g where g.slug=(v#>>'{}') and g.published->'isVisible'='true'::jsonb and g.published->>'status' in ('new','hit'))) then raise exception 'INVALID_GAME_LINKS'; end if;
 insert into public.zagraj_seo_article_games(article_slug,game_slug) select distinct p_slug,v from jsonb_array_elements_text(d->'game_slugs') v;
 end if;
 update public.zagraj_seo_articles set draft_state='published',revision=revision+1,updated_at=now() where slug=p_slug returning revision into r;
 insert into public.zagraj_seo_article_history(article_slug,revision,payload) values(p_slug,r,d);
 insert into public.zagraj_seo_worker_log(article_slug,source_revision,published_revision) values(p_slug,a.revision,r);
 update public.zagraj_seo_publication_queue set status='published',attempts=attempts+1,last_error=null,updated_at=now() where article_slug=p_slug;
 return r;
end $$;
revoke all on function zagraj_seo_private.publish_due(text) from public,anon,authenticated,service_role;
