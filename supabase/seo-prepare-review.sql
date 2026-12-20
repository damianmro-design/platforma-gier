create function zagraj_seo_private.prepare_review(p_slug text,p_revision integer,p_at timestamptz) returns integer language plpgsql security invoker set search_path='' as $$
declare r integer;
begin
 if p_at is null or p_at<=now() then raise exception 'INVALID_SCHEDULE'; end if;
 update public.zagraj_seo_articles set draft_state='submitted',revision=revision+1,updated_at=now() where slug=p_slug and revision=p_revision and draft_state='draft' returning revision into r;
 if not found then raise exception 'ARTICLE_REVISION_CONFLICT'; end if;
 insert into public.zagraj_seo_publication_queue(article_slug,expected_revision,scheduled_at,status) values(p_slug,r,p_at,'planned') on conflict(article_slug) do update set expected_revision=excluded.expected_revision,scheduled_at=excluded.scheduled_at,status='planned',quality_checked_at=null,attempts=0,next_attempt_at=null,last_error=null,updated_at=now() where public.zagraj_seo_publication_queue.status in ('planned','cancelled','failed','stale');
 if not found then raise exception 'QUEUE_CONFLICT'; end if;
 insert into public.zagraj_admin_audit(actor_id,action,target_type,target_id,after_state) values(null,'seo.worker.prepare_review','article',p_slug,jsonb_build_object('revision',r,'scheduled_at',p_at));
 return r;
end $$;
revoke all on function zagraj_seo_private.prepare_review(text,integer,timestamptz) from public,anon,authenticated,service_role;