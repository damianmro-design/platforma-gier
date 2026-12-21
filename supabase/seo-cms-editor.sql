begin;
-- Initial owner-only workflow; delegated editor permissions follow separately.
create function public.zagraj_articles_save_draft(p_slug text,p_expected_revision integer,p_data jsonb)
returns integer language plpgsql security definer set search_path='' as $$
declare r integer;
begin
 if auth.uid() is null or not exists(select 1 from public.zagraj_admin_members where user_id=auth.uid() and active and role='owner') then raise exception 'OWNER_REQUIRED' using errcode='42501'; end if;
 if p_slug is null or p_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or length(p_slug)>120 or jsonb_typeof(p_data) is distinct from 'object' or octet_length(p_data::text)>200000 then raise exception 'INVALID_ARTICLE'; end if;
 if p_expected_revision=0 then
 insert into public.zagraj_seo_articles(slug,draft) values(p_slug,p_data) on conflict do nothing returning revision into r;
 else
 update public.zagraj_seo_articles set draft=p_data,draft_state='draft',revision=revision+1,updated_at=now() where slug=p_slug and revision=p_expected_revision returning revision into r;
 end if;
 if r is null then raise exception 'ARTICLE_REVISION_CONFLICT' using errcode='40001'; end if;
 insert into public.zagraj_admin_audit(actor_id,action,target_type,target_id,after_state) values(auth.uid(),'article.draft.save','article',p_slug,jsonb_build_object('revision',r));
 return r;
end $$;
create function public.zagraj_articles_submit(p_slug text,p_expected_revision integer)
returns integer language plpgsql security definer set search_path='' as $$
declare r integer;
begin
 if auth.uid() is null or not exists(select 1 from public.zagraj_admin_members where user_id=auth.uid() and active and role='owner') then raise exception 'OWNER_REQUIRED' using errcode='42501'; end if;
 update public.zagraj_seo_articles set draft_state='submitted',revision=revision+1,updated_at=now() where slug=p_slug and revision=p_expected_revision and draft_state='draft' returning revision into r;
 if r is null then raise exception 'ARTICLE_REVISION_CONFLICT' using errcode='40001'; end if;
 insert into public.zagraj_admin_audit(actor_id,action,target_type,target_id,after_state) values(auth.uid(),'article.submit','article',p_slug,jsonb_build_object('revision',r));
 return r;
end $$;
revoke all on function public.zagraj_articles_save_draft(text,integer,jsonb),public.zagraj_articles_submit(text,integer) from public,anon,authenticated;
grant execute on function public.zagraj_articles_save_draft(text,integer,jsonb),public.zagraj_articles_submit(text,integer) to authenticated;
commit;
