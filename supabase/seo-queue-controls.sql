create function public.zagraj_seo_queue_schedule(p_slug text,p_revision integer,p_at timestamptz) returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or coalesce(auth.jwt()->>'aal','') <> 'aal2' or not exists(select 1 from public.zagraj_admin_members where user_id=auth.uid() and active and role='owner') then raise exception 'FORBIDDEN' using errcode='42501'; end if;
 if p_at is null or p_at<=now() then raise exception 'INVALID_DATE'; end if;
 perform 1 from public.zagraj_seo_articles where slug=p_slug and revision=p_revision and draft_state='submitted' for update;
 if not found then raise exception 'ARTICLE_NOT_READY'; end if;
 insert into public.zagraj_seo_publication_queue(article_slug,expected_revision,scheduled_at) values(p_slug,p_revision,p_at)
 on conflict(article_slug) do update set expected_revision=excluded.expected_revision,scheduled_at=excluded.scheduled_at,status='planned',quality_checked_at=null,attempts=0,last_error=null,updated_at=now() where zagraj_seo_publication_queue.status<>'processing';
 if not found then raise exception 'QUEUE_BUSY'; end if;
 insert into public.zagraj_admin_audit(actor_id,action,target_type,target_id,after_state) values(auth.uid(),'seo.schedule','article',p_slug,jsonb_build_object('revision',p_revision,'scheduled_at',p_at));
end $$;
create function public.zagraj_seo_queue_cancel(p_slug text) returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or coalesce(auth.jwt()->>'aal','') <> 'aal2' or not exists(select 1 from public.zagraj_admin_members where user_id=auth.uid() and active and role='owner') then raise exception 'FORBIDDEN' using errcode='42501'; end if;
 update public.zagraj_seo_publication_queue set status='cancelled',updated_at=now() where article_slug=p_slug and status in ('planned','ready','failed','stale');
 if not found then raise exception 'QUEUE_NOT_CANCELLABLE'; end if;
 insert into public.zagraj_admin_audit(actor_id,action,target_type,target_id) values(auth.uid(),'seo.cancel','article',p_slug);
end $$;
create function public.zagraj_seo_queue_list() returns setof public.zagraj_seo_publication_queue language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or not exists(select 1 from public.zagraj_admin_members where user_id=auth.uid() and active and (role='owner' or 'articles.read'=any(permissions))) then raise exception 'FORBIDDEN' using errcode='42501'; end if;
 return query select * from public.zagraj_seo_publication_queue order by scheduled_at;
end $$;
revoke all on function public.zagraj_seo_queue_schedule(text,integer,timestamptz),public.zagraj_seo_queue_cancel(text),public.zagraj_seo_queue_list() from public,anon,authenticated,service_role;
grant execute on function public.zagraj_seo_queue_schedule(text,integer,timestamptz),public.zagraj_seo_queue_cancel(text),public.zagraj_seo_queue_list() to authenticated;
