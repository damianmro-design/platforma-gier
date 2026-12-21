create or replace function zagraj_seo_private.check_game_links()
returns trigger language plpgsql security invoker set search_path = '' as $$
declare
 d jsonb;
 catalog jsonb;
begin
 select draft into strict d from public.zagraj_seo_articles
 where slug=new.article_slug and revision=new.expected_revision;
 catalog:=public.zagraj_catalog_public()::jsonb;
 if coalesce(jsonb_array_length(d->'game_slugs'),0)=0 or exists (
  select 1 from jsonb_array_elements_text(d->'game_slugs') s(slug)
  where not exists (
   select 1 from jsonb_array_elements(catalog) g
   where g->>'slug'=s.slug and g->>'isVisible'='true' and g->>'status'<>'soon'
    and (case when g->>'external'='true' then g->>'href' ~ '^https://[a-zA-Z0-9.-]+(/|$)'
         else g->>'href'='/gry/'||s.slug end)
    and length(trim(g->>'title'))>0
    and strpos(lower(d->>'body_markdown'),lower(g->>'title'))>0
  )
 ) then raise exception 'SEO_GAME_LINK_INVALID'; end if;
 return new;
end $$;
drop trigger if exists seo_game_link_check on public.zagraj_seo_publication_queue;
create trigger seo_game_link_check before insert or update of status on public.zagraj_seo_publication_queue
for each row when (new.status='ready')
execute function zagraj_seo_private.check_game_links();