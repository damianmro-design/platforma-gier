-- Review and test before applying. Provision machine membership separately.
create schema if not exists zagraj_seo_bot_private;
revoke all on schema zagraj_seo_bot_private from public,anon,authenticated,service_role;
grant usage on schema zagraj_seo_bot_private to authenticated;
create function zagraj_seo_bot_private.insert_draft(p_slug text,p_data jsonb)
returns integer language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or not exists(select 1 from public.zagraj_admin_members where user_id=auth.uid() and active and 'articles.generate'=any(permissions)) then raise exception 'FORBIDDEN' using errcode='42501'; end if;
 if p_slug is null or length(p_slug)>120 or p_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or jsonb_typeof(p_data) is distinct from 'object' or octet_length(p_data::text)>200000 then raise exception 'INVALID_ARTICLE'; end if;
 if exists(select 1 from jsonb_object_keys(p_data) k where k not in ('title','description','seo_title','category_slug','body_markdown','game_slugs')) then raise exception 'INVALID_FIELDS'; end if;
 if exists(select 1 from (values ('title',180),('description',180),('seo_title',70),('category_slug',120),('body_markdown',100000)) v(k,n) where jsonb_typeof(p_data->k) is distinct from 'string' or length(trim(p_data->>k)) not between 1 and n) then raise exception 'INVALID_FIELDS'; end if;
 if not exists(select 1 from public.zagraj_seo_categories where slug=p_data->>'category_slug') then raise exception 'INVALID_CATEGORY'; end if;
 if jsonb_typeof(p_data->'game_slugs') is distinct from 'array' then raise exception 'INVALID_GAMES'; end if;
 if jsonb_array_length(p_data->'game_slugs')>100 then raise exception 'INVALID_GAMES'; end if;
 if exists(select 1 from jsonb_array_elements(p_data->'game_slugs') v where jsonb_typeof(v)<>'string' or not exists(select 1 from public.zagraj_catalog_games g where g.slug=(v#>>'{}') and g.published->'isVisible'='true'::jsonb and g.published->>'status' in ('new','hit'))) then raise exception 'INVALID_GAMES'; end if;
 insert into public.zagraj_seo_articles(slug,draft,draft_state,revision) values(p_slug,p_data,'draft',1) on conflict(slug) do nothing;
 if not found then raise exception 'ARTICLE_REVISION_CONFLICT' using errcode='40001'; end if;
 insert into public.zagraj_admin_audit(actor_id,action,target_type,target_id,after_state) values(auth.uid(),'seo.bot.insert','article',p_slug,jsonb_build_object('revision',1));
 return 1;
end $$;
revoke all on function zagraj_seo_bot_private.insert_draft(text,jsonb) from public,anon,authenticated,service_role;
grant execute on function zagraj_seo_bot_private.insert_draft(text,jsonb) to authenticated;
create function public.zagraj_seo_bot_insert(p_slug text,p_data jsonb)
returns integer language sql security invoker set search_path='' as $bot$
 select zagraj_seo_bot_private.insert_draft(p_slug,p_data);
$bot$;
revoke all on function public.zagraj_seo_bot_insert(text,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.zagraj_seo_bot_insert(text,jsonb) to authenticated;
