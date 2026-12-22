-- REVIEW ONLY; requires unread and presence drafts.
begin;
create or replace function public.zagadaj_unread_count() returns bigint
language sql stable security definer set search_path='' as $$
 select count(*)
 from public.zagadaj_messages m
 join public.zagadaj_conversations c on c.id=m.conversation_id
 left join public.zagadaj_read_state r on r.conversation_id=c.id and r.user_id=auth.uid()
 where auth.uid() in(c.user_a,c.user_b)
 and coalesce(auth.jwt()->>'is_anonymous','true')='false'
 and m.sender_id<>auth.uid() and m.id>coalesce(r.last_read_id,0)
 and not exists(select 1 from public.zagadaj_blocks b where (b.blocker_id,b.blocked_id) in ((c.user_a,c.user_b),(c.user_b,c.user_a)))
 and not exists(select 1 from public.zagadaj_mutes t where t.user_id=auth.uid() and t.conversation_id=c.id)
$$;
revoke all on function public.zagadaj_unread_count() from public,anon,authenticated;
grant execute on function public.zagadaj_unread_count() to authenticated;
commit;
-- Muting suppresses the navigation badge, not message delivery or inbox history.
-- Do not duplicate message events in the general notification feed.
-- Verify badge/inbox semantics, mark-read races and account switching before release.
