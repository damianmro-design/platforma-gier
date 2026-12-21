-- Automatic editorial bridge. Applied in production on 2026-12-21.
-- Validates a committed JSON article, records quality evidence and queues it
-- in the next Monday, Wednesday or Friday slot without bypassing weekly caps.

CREATE OR REPLACE FUNCTION zagraj_seo_private.next_editorial_slot()
 RETURNS timestamp with time zone
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  v_now_local timestamp := timezone('Europe/Warsaw',now());
  v_candidate_local timestamp;
  v_week_start timestamp;
  v_week_load integer;
  v_limit integer;
  v_offset integer;
begin
  select articles_per_week into strict v_limit
  from public.zagraj_seo_automation_settings where singleton;

  if extract(isodow from v_now_local) in (1,3,5) then
    v_week_start := date_trunc('week',v_now_local);
    select
      (select count(*) from public.zagraj_seo_published p
       where timezone('Europe/Warsaw',p.published_at)>=v_week_start
         and timezone('Europe/Warsaw',p.published_at)<v_week_start+interval '1 week')
      +
      (select count(*) from public.zagraj_seo_publication_queue q
       where q.status not in ('published','cancelled','failed','stale')
         and timezone('Europe/Warsaw',q.scheduled_at)>=v_week_start
         and timezone('Europe/Warsaw',q.scheduled_at)<v_week_start+interval '1 week')
    into v_week_load;
    if v_week_load < v_limit and not exists (
      select 1 from public.zagraj_seo_publication_queue q
      where q.status not in ('published','cancelled','failed','stale')
        and timezone('Europe/Warsaw',q.scheduled_at)::date=v_now_local::date
    ) then return now()+interval '1 minute'; end if;
  end if;

  for v_offset in 0..35 loop
    v_candidate_local := date_trunc('day',v_now_local)
      + make_interval(days=>v_offset) + interval '9 hours';
    if v_candidate_local > v_now_local+interval '1 minute'
      and extract(isodow from v_candidate_local) in (1,3,5)
    then
      v_week_start := date_trunc('week',v_candidate_local);
      select
        (select count(*) from public.zagraj_seo_published p
         where timezone('Europe/Warsaw',p.published_at)>=v_week_start
           and timezone('Europe/Warsaw',p.published_at)<v_week_start+interval '1 week')
        +
        (select count(*) from public.zagraj_seo_publication_queue q
         where q.status not in ('published','cancelled','failed','stale')
           and timezone('Europe/Warsaw',q.scheduled_at)>=v_week_start
           and timezone('Europe/Warsaw',q.scheduled_at)<v_week_start+interval '1 week')
      into v_week_load;
      if v_week_load < v_limit and not exists (
        select 1 from public.zagraj_seo_publication_queue q
        where q.status not in ('published','cancelled','failed','stale')
          and timezone('Europe/Warsaw',q.scheduled_at)::date=v_candidate_local::date
      ) then return v_candidate_local at time zone 'Europe/Warsaw'; end if;
    end if;
  end loop;
  raise exception 'NO_EDITORIAL_SLOT_AVAILABLE';
end
$function$


revoke all on function zagraj_seo_private.next_editorial_slot()
from public,anon,authenticated,service_role;

CREATE OR REPLACE FUNCTION zagraj_seo_private.ingest_verified_article(p_article jsonb, p_checks jsonb, p_source jsonb)
 RETURNS integer
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  v_slug text;
  v_draft jsonb;
  v_revision integer;
  v_word_count integer;
  v_game_count integer;
  v_scheduled_at timestamptz;
begin
  if jsonb_typeof(p_article) is distinct from 'object' then
    raise exception 'INVALID_ARTICLE';
  end if;
  if exists (
    select 1 from jsonb_object_keys(p_article) k
    where k not in ('slug','title','description','seo_title','category_slug','body_markdown','game_slugs')
  ) then raise exception 'INVALID_FIELDS'; end if;

  v_slug := trim(p_article->>'slug');
  if v_slug is null or length(v_slug)>120 or v_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' then
    raise exception 'INVALID_SLUG';
  end if;
  if exists (
    select 1 from (values
      ('title',180),('description',180),('seo_title',70),
      ('category_slug',120),('body_markdown',100000)
    ) v(k,n)
    where jsonb_typeof(p_article->v.k) is distinct from 'string'
      or length(trim(p_article->>v.k)) not between 1 and v.n
  ) then raise exception 'INVALID_FIELDS'; end if;
  if octet_length(p_article::text)>200000 then raise exception 'ARTICLE_TOO_LARGE'; end if;
  if not exists (
    select 1 from public.zagraj_seo_categories where slug=p_article->>'category_slug'
  ) then raise exception 'INVALID_CATEGORY'; end if;

  if jsonb_typeof(p_article->'game_slugs') is distinct from 'array'
    or jsonb_array_length(p_article->'game_slugs') not between 1 and 100
  then raise exception 'INVALID_GAMES'; end if;
  if exists (
    select 1
    from jsonb_array_elements(p_article->'game_slugs') v
    where jsonb_typeof(v)<>'string'
       or (v#>>'{}') !~ '^[a-z0-9]+(-[a-z0-9]+)*$'
  ) then raise exception 'INVALID_GAMES'; end if;
  select count(distinct v#>>'{}') into v_game_count
  from jsonb_array_elements(p_article->'game_slugs') v;
  if v_game_count <> jsonb_array_length(p_article->'game_slugs') then
    raise exception 'DUPLICATE_GAMES';
  end if;
  if exists (
    select 1
    from jsonb_array_elements_text(p_article->'game_slugs') s(slug)
    where not exists (
      select 1
      from jsonb_array_elements(public.zagraj_catalog_public()::jsonb) g
      where g->>'slug'=s.slug
        and g->>'isVisible'='true'
        and g->>'status' in ('new','hit')
        and length(trim(g->>'title'))>0
        and strpos(lower(p_article->>'body_markdown'),lower(g->>'title'))>0
        and (
          (g->>'external'='true' and g->>'href' ~ '^https://[a-zA-Z0-9.-]+(/|$)')
          or (coalesce(g->>'external','false')<>'true' and g->>'href'='/gry/'||s.slug)
        )
    )
  ) then raise exception 'INVALID_GAME_LINKS'; end if;

  select count(*) into v_word_count
  from regexp_split_to_table(trim(p_article->>'body_markdown'), E'\\s+') w
  where w<>'';
  if v_word_count < 250 then raise exception 'ARTICLE_TOO_SHORT'; end if;
  if p_article->>'body_markdown' !~ E'(^|\\n)##[[:space:]]+[^[:space:]]' then
    raise exception 'MISSING_SECTIONS';
  end if;
  if p_article->>'body_markdown' ~* '<\\/?(script|iframe|object|embed|style|a)([[:space:]>])'
    or p_article->>'body_markdown' ~ E'\\[[^]]+\\]\\([^)]+\\)'
  then raise exception 'UNSUPPORTED_LINK_OR_HTML'; end if;

  if exists (
    select 1 from public.zagraj_seo_articles
    where slug=v_slug
       or lower(trim(draft->>'title'))=lower(trim(p_article->>'title'))
       or lower(regexp_replace(draft->>'body_markdown','[[:space:]]+',' ','g'))
          =lower(regexp_replace(p_article->>'body_markdown','[[:space:]]+',' ','g'))
  ) then raise exception 'ARTICLE_ALREADY_EXISTS'; end if;

  if p_checks is null
    or not (p_checks @> '{"format":true,"facts":true,"links":true,"originality":true,"seasonality":true,"rights":true,"search_intent":true}'::jsonb)
    or jsonb_typeof(p_checks->'evidence') is distinct from 'object'
    or jsonb_typeof(p_checks->'evidence'->'checked_urls') is distinct from 'array'
    or jsonb_array_length(p_checks->'evidence'->'checked_urls') < v_game_count
    or length(trim(coalesce(p_checks->'evidence'->>'topic_overlap',''))) < 20
    or length(trim(coalesce(p_checks->'evidence'->>'search_intent',''))) < 20
    or length(trim(coalesce(p_checks->'evidence'->>'originality',''))) < 20
    or length(trim(coalesce(p_checks->'evidence'->>'rights',''))) < 20
  then raise exception 'QUALITY_EVIDENCE_REQUIRED'; end if;

  if jsonb_typeof(p_source) is distinct from 'object'
    or coalesce(p_source->>'commit_url','') !~ '^https://github.com/damianmro-design/platforma-gier/commit/[0-9a-f]{40}$'
    or coalesce(p_source->>'file_path','') !~ '^content/seo/drafts/[a-z0-9]+(-[a-z0-9]+)*[.]json$'
  then raise exception 'INVALID_SOURCE'; end if;

  v_scheduled_at := zagraj_seo_private.next_editorial_slot();
  v_draft := p_article - 'slug';
  insert into public.zagraj_seo_articles(slug,draft,draft_state,revision)
  values(v_slug,v_draft,'draft',1);

  insert into public.zagraj_admin_audit(actor_id,action,target_type,target_id,after_state)
  values(null,'seo.automation.ingest','article',v_slug,
    jsonb_build_object('revision',1,'source',p_source,'word_count',v_word_count,'game_count',v_game_count));

  v_revision := zagraj_seo_private.prepare_review(v_slug,1,v_scheduled_at);
  perform zagraj_seo_private.mark_ready(v_slug,v_revision,p_checks);
  return v_revision;
end
$function$


revoke all on function zagraj_seo_private.ingest_verified_article(jsonb,jsonb,jsonb)
from public,anon,authenticated,service_role;
