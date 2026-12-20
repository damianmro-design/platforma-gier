-- REVIEW ONLY; requires notifications and block drafts.
begin;
create function public.zagraj_notification_list(p_before bigint default null,p_limit integer default 30)
returns table(id bigint,kind text,actor_name text,created_at timestamptz,read_at timestamptz)
language sql stable security definer set search_path='' as $$
 select n.id,n.kind,coalesce(p.display_name,'Gracz'),n.created_at,n.read_at
 from public.zagraj_notifications n left join public.player_profiles p on p.user_id=n.actor_id
 where n.recipient_id=auth.uid() and coalesce(auth.jwt()->>'is_anonymous','true')='false'
 and (p_before is null or n.id<p_before)
 and not exists(select 1 from public.zagadaj_blocks b where (b.blocker_id,b.blocked_id) in ((n.recipient_id,n.actor_id),(n.actor_id,n.recipient_id)))
 and (n.kind<>'friend_request' or exists(select 1 from public.zagraj_friendships f where f.user_a=least(n.recipient_id,n.actor_id) and f.user_b=greatest(n.recipient_id,n.actor_id) and f.status='pending' and f.requested_by=n.actor_id))
 order by n.id desc limit least(greatest(coalesce(p_limit,30),1),50)
$$;
create function public.zagraj_notification_count() returns bigint language sql stable security definer set search_path='' as $$
 select count(*) from public.zagraj_notifications n
 where n.recipient_id=auth.uid() and coalesce(auth.jwt()->>'is_anonymous','true')='false' and n.read_at is null
 and not exists(select 1 from public.zagadaj_blocks b where (b.blocker_id,b.blocked_id) in ((n.recipient_id,n.actor_id),(n.actor_id,n.recipient_id)))
 and (n.kind<>'friend_request' or exists(select 1 from public.zagraj_friendships f where f.user_a=least(n.recipient_id,n.actor_id) and f.user_b=greatest(n.recipient_id,n.actor_id) and f.status='pending' and f.requested_by=n.actor_id))
$$;
create function public.zagraj_notification_read_all(p_through bigint) returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or coalesce(auth.jwt()->>'is_anonymous','true')<>'false' or p_through is null then raise exception 'Not allowed'; end if;
 update public.zagraj_notifications set read_at=now() where recipient_id=auth.uid() and read_at is null and id<=p_through;
end $$;
revoke select on public.zagraj_notifications from authenticated;
revoke all on function public.zagraj_notification_list(bigint,integer),public.zagraj_notification_count(),public.zagraj_notification_read_all(bigint) from public,anon,authenticated;
grant execute on function public.zagraj_notification_list(bigint,integer),public.zagraj_notification_count(),public.zagraj_notification_read_all(bigint) to authenticated;
commit;
-- Test stale request re-creation, retention, count/feed parity and authorization.
