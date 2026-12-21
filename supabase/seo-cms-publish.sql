begin;
create function public.zagraj_articles_publish(p_slug text,p_expected_revision integer)
returns integer language plpgsql security definer set search_path='' as $$
declare a public.zagraj_seo_articles%rowtype; d jsonb; r integer;
begin
 if auth.uid() is null or not exists(select 1 from public.zagraj_admin_members where user_id=auth.uid() and active and role='owner') or coalesce(auth.jwt()->>'aal','')<>'aal2' then raise exception 'OWNER_MFA_REQUIRED' using errcode='42501'; end if;
 select * into a from public.zagraj_seo_articles where slug=p_slug for update;
 if not found or a.revision is distinct from p_expected_revision or a.draft_state<>'submitted' then raise exception 'ARTICLE_REVISION_CONFLICT' using errcode='40001'; end if;
 d:=a.draft;
 if exists(select 1 from unnest(array['category_slug','title','description','body_markdown','seo_title']) k where jsonb_typeof(d->k) is distinct from 'string') then raise exception 'INVALID_ARTICLE'; end if;
 insert into public.zagraj_seo_published(slug,category_slug,title,description,body_markdown,seo_title)
 values(p_slug,d->>'category_slug',trim(d->>'title'),trim(d->>'description'),d->>'body_markdown',trim(d->>'seo_title'))
 on conflict(slug) do update set category_slug=excluded.category_slug,title=excluded.title,description=excluded.description,body_markdown=excluded.body_markdown,seo_title=excluded.seo_title,updated_at=now();
 delete from public.zagraj_seo_article_games where article_slug=p_slug;
 if d ? 'game_slugs' then
 if jsonb_typeof(d->'game_slugs') is distinct from 'array' then raise exception 'INVALID_GAME_LINKS'; end if;
 insert into public.zagraj_seo_article_games(article_slug,game_slug) select distinct p_slug,v from jsonb_array_elements_text(d->'game_slugs') v;
 end if;
 update public.zagraj_seo_articles set draft_state='published',revision=revision+1,updated_at=now() where slug=p_slug returning revision into r;
 insert into public.zagraj_seo_article_history(article_slug,revision,payload) values(p_slug,r,d);
 insert into public.zagraj_admin_audit(actor_id,action,target_type,target_id,after_state) values(auth.uid(),'article.publish','article',p_slug,jsonb_build_object('revision',r));
 return r;
end $$;
create function public.zagraj_articles_unpublish(p_slug text,p_expected_revision integer)
returns integer language plpgsql security definer set search_path='' as $$
declare r integer;
begin
 if auth.uid() is null or not exists(select 1 from public.zagraj_admin_members where user_id=auth.uid() and active and role='owner') or coalesce(auth.jwt()->>'aal','')<>'aal2' then raise exception 'OWNER_MFA_REQUIRED' using errcode='42501'; end if;
 update public.zagraj_seo_articles set draft_state='draft',revision=revision+1,updated_at=now() where slug=p_slug and revision=p_expected_revision returning revision into r;
 if r is null then raise exception 'ARTICLE_REVISION_CONFLICT' using errcode='40001'; end if;
 delete from public.zagraj_seo_published where slug=p_slug;
 insert into public.zagraj_admin_audit(actor_id,action,target_type,target_id,after_state) values(auth.uid(),'article.unpublish','article',p_slug,jsonb_build_object('revision',r));
 return r;
end $$;
revoke all on function public.zagraj_articles_publish(text,integer),public.zagraj_articles_unpublish(text,integer) from public,anon,authenticated;
grant execute on function public.zagraj_articles_publish(text,integer),public.zagraj_articles_unpublish(text,integer) to authenticated;
commit;
