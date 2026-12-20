-- REVIEW ONLY. Requires previous zaGADAj SQL drafts.
begin;
create function public.zagadaj_unread_count() returns bigint
language sql stable security definer set search_path='' as $$
 select count(*)
 from public.zagadaj_conversations c
 join public.zagadaj_messages m on m.conversation_id=c.id
 left join public.zagadaj_read_state r on r.conversation_id=c.id and r.user_id=auth.uid()
 where auth.uid() is not null
 and coalesce(auth.jwt()->>'is_anonymous','true')='false'
 and auth.uid() in(c.user_a,c.user_b)
 and m.sender_id<>auth.uid()
 and m.id>coalesce(r.last_read_id,0)
 and not exists(select 1 from public.zagadaj_blocks b where (b.blocker_id,b.blocked_id) in ((c.user_a,c.user_b),(c.user_b,c.user_a)))
$$;
revoke all on function public.zagadaj_unread_count() from public,anon,authenticated;
grant execute on function public.zagadaj_unread_count() to authenticated;
commit;
-- Count excludes blocked conversations. Align inbox behavior before release.
