-- REVIEW ONLY; apply after consolidated review.
begin;
create function public.zagraj_clear_friend_notices() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if TG_OP='DELETE' then
 delete from public.zagraj_notifications n
 where (n.recipient_id,n.actor_id) in ((old.user_a,old.user_b),(old.user_b,old.user_a))
 and n.kind in ('friend_request','friend_accepted');
 return old;
 end if;
 if old.status='pending' and new.status='accepted' then
 delete from public.zagraj_notifications n
 where n.recipient_id=case when new.requested_by=new.user_a then new.user_b else new.user_a end
 and n.actor_id=new.requested_by and n.kind='friend_request';
 end if;
 return new;
end $$;
create trigger zagraj_clear_friend_notices after delete or update of status on public.zagraj_friendships
for each row execute function public.zagraj_clear_friend_notices();
revoke all on function public.zagraj_clear_friend_notices() from public,anon,authenticated;
commit;
-- Block operation deletes friendship, invoking this cleanup.
-- Acceptance notification is retained; new requests create new notices.
-- Verify trigger ordering and concurrent changes in isolated database.
