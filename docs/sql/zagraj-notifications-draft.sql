-- REVIEW ONLY; requires friendship and block drafts.
begin;
create table public.zagraj_notifications(
 id bigint generated always as identity primary key,
 recipient_id uuid not null references auth.users(id) on delete cascade,
 actor_id uuid references auth.users(id) on delete cascade,
 kind text not null check(kind in ('friend_request','friend_accepted')),
 created_at timestamptz not null default now(),
 read_at timestamptz
);
create index zagraj_notifications_recipient on public.zagraj_notifications(recipient_id,id desc);
alter table public.zagraj_notifications enable row level security;
revoke all on public.zagraj_notifications from public,anon,authenticated;
grant select on public.zagraj_notifications to authenticated;
create policy notification_owner on public.zagraj_notifications for select to authenticated using(recipient_id=auth.uid() and coalesce(auth.jwt()->>'is_anonymous','true')='false');
create function public.zagraj_notify_friend() returns trigger language plpgsql security definer set search_path='' as $$
declare recipient uuid; actor uuid; event_kind text;
begin
 if TG_OP='INSERT' then
 actor:=new.requested_by; recipient:=case when actor=new.user_a then new.user_b else new.user_a end; event_kind:='friend_request';
 elsif old.status='pending' and new.status='accepted' then
 recipient:=new.requested_by; actor:=case when recipient=new.user_a then new.user_b else new.user_a end; event_kind:='friend_accepted';
 else return new; end if;
 insert into public.zagraj_notifications(recipient_id,actor_id,kind) values(recipient,actor,event_kind);
 return new;
end $$;
create trigger zagraj_friend_notification after insert or update of status on public.zagraj_friendships for each row execute function public.zagraj_notify_friend();
create function public.zagraj_notification_read(p_id bigint) returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or coalesce(auth.jwt()->>'is_anonymous','true')<>'false' then raise exception 'Not allowed'; end if;
 update public.zagraj_notifications set read_at=coalesce(read_at,now()) where id=p_id and recipient_id=auth.uid();
end $$;
revoke all on function public.zagraj_notify_friend(),public.zagraj_notification_read(bigint) from public,anon,authenticated;
grant execute on function public.zagraj_notification_read(bigint) to authenticated;
commit;
-- Release gates: durable friendship request rate limit, suppress stale/blocked
-- notifications, retention, actor display RPC, unread count, UI and authorization tests.
-- Future game/XP/badge producers must be server-authorized; no generic client insert.
