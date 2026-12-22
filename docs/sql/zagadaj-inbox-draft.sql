-- REVIEW ONLY. Requires foundation, operations and privacy drafts.
begin;
create function public.zagadaj_search(p_query text)
returns table(user_id uuid,display_name text,avatar text)
language sql stable security definer set search_path='' as $$
 select p.user_id,p.display_name,p.avatar
 from public.player_profiles p join public.zagadaj_settings s on s.user_id=p.user_id
 where auth.uid() is not null and coalesce(auth.jwt()->>'is_anonymous','true')='false'
 and p.user_id<>auth.uid() and s.contact_mode='everyone'
 and char_length(btrim(p_query)) between 3 and 80
 and strpos(lower(p.display_name),lower(btrim(p_query)))>0
 and not exists(select 1 from public.zagadaj_blocks b where (b.blocker_id=auth.uid() and b.blocked_id=p.user_id) or (b.blocked_id=auth.uid() and b.blocker_id=p.user_id))
 order by p.display_name,p.user_id limit 20
$$;
create function public.zagadaj_inbox(p_limit integer default 30,p_offset integer default 0)
returns table(conversation_id uuid,other_id uuid,display_name text,avatar text,last_message_id bigint,last_body text,last_at timestamptz,unread_count bigint)
language sql stable security definer set search_path='' as $$
 select c.id,other.id,coalesce(p.display_name,'Gracz'),p.avatar,m.id,m.body,m.created_at,
 (select count(*) from public.zagadaj_messages u where u.conversation_id=c.id and u.sender_id<>auth.uid() and u.id>coalesce(r.last_read_id,0))
 from public.zagadaj_conversations c
 cross join lateral (select case when c.user_a=auth.uid() then c.user_b else c.user_a end as id) other
 left join public.player_profiles p on p.user_id=other.id
 left join lateral (select z.id,z.body,z.created_at from public.zagadaj_messages z where z.conversation_id=c.id order by z.id desc limit 1) m on true
 left join public.zagadaj_read_state r on r.conversation_id=c.id and r.user_id=auth.uid()
 where auth.uid() is not null and coalesce(auth.jwt()->>'is_anonymous','true')='false' and auth.uid() in(c.user_a,c.user_b)
 order by coalesce(m.created_at,c.created_at) desc,c.id
 limit least(greatest(coalesce(p_limit,30),1),50) offset least(greatest(coalesce(p_offset,0),0),10000)
$$;
revoke all on function public.zagadaj_search(text),public.zagadaj_inbox(integer,integer) from public,anon,authenticated;
grant execute on function public.zagadaj_search(text),public.zagadaj_inbox(integer,integer) to authenticated;
commit;
-- Search requires explicit contact opt-in; no email addresses returned.
-- Pending: search throttling, cursor pagination at scale, verify avatar types,
-- authorization tests and query plans. Existing blocked conversations remain visible.
