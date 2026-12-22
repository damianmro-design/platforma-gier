-- REVIEW ONLY; requires inbox, friendship and friend privacy drafts.
begin;
create or replace function public.zagadaj_search(p_query text)
returns table(user_id uuid,display_name text,avatar text)
language sql stable security definer set search_path='' as $$
 select p.user_id,p.display_name,p.avatar
 from public.player_profiles p join public.zagadaj_settings s on s.user_id=p.user_id
 where auth.uid() is not null and coalesce(auth.jwt()->>'is_anonymous','true')='false'
 and p.user_id<>auth.uid()
 and (s.contact_mode='everyone' or (s.contact_mode='friends' and exists(
 select 1 from public.zagraj_friendships f where f.user_a=least(auth.uid(),p.user_id) and f.user_b=greatest(auth.uid(),p.user_id) and f.status='accepted')))
 and char_length(btrim(p_query)) between 3 and 80
 and strpos(lower(p.display_name),lower(btrim(p_query)))>0
 and not exists(select 1 from public.zagadaj_blocks b where (b.blocker_id=auth.uid() and b.blocked_id=p.user_id) or (b.blocked_id=auth.uid() and b.blocker_id=p.user_id))
 order by p.display_name,p.user_id limit 20
$$;
commit;
-- Messaging discovery only; separate opt-in friend discovery is still needed.
-- Existing friends remain available via friend list even if contact is disabled.
